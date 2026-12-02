import { BadRequestException, Body, Controller, ForbiddenException, Get, NotFoundException, Param, Post, Query, Req, UseGuards } from '@nestjs/common';
import { InjectConnection } from '@nestjs/mongoose';
import { ApiBearerAuth } from '@nestjs/swagger';
import { ClientSession, Connection, Types } from 'mongoose';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { OwnerConfirmation, owners, StaffActor } from '../auth/owner-confirmation.service';
import { choice, fields, line, whole } from './store-settings';

const transitions: Record<string, string[]> = {
  requested: ['authorise', 'decline'],
  authorised: ['receive', 'decline'],
  received: ['inspect'],
  inspected: ['approveRefund', 'close'],
  refund_approved: ['recordTestRefund'],
};
type Request = { user: StaffActor };
const oid = (id: string) => {
  if (!Types.ObjectId.isValid(id)) throw new BadRequestException('Invalid record reference.');
  return new Types.ObjectId(id);
};

@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller()
export class ReturnsController {
  constructor(@InjectConnection() private readonly db: Connection, private readonly owner: OwnerConfirmation) {}

  private permit(req: Request) {
    if (![...owners, 'STORE_MANAGER', 'ORDER_MANAGER'].includes(req.user.role)) throw new ForbiddenException();
  }

  @Get('admin/returns')
  async list(@Req() req: Request, @Query('dataset') dataset: string, @Query('page') page: string) {
    this.permit(req);
    const filter = dataset === 'sandbox' ? { sandbox: true } : { sandbox: { $ne: true } };
    const index = Math.min(10000, Math.max(1, Math.trunc(Number(page)) || 1));
    const returns = this.db.collection('order_returns');
    const [items, total] = await Promise.all([
      returns.find(filter).sort({ updatedAt: -1, _id: -1 }).skip((index - 1) * 25).limit(25).toArray(),
      returns.countDocuments(filter),
    ]);
    return { items, total, page: index };
  }

  @Post('orders/:id/returns')
  request(@Req() req: Request, @Param('id') id: string, @Body() body: unknown) {
    return this.open(id, body, req.user.sub, req.user.sub);
  }

  @Post('admin/orders/:id/returns')
  staffRequest(@Req() req: Request, @Param('id') id: string, @Body() body: unknown) {
    this.permit(req);
    return this.open(id, body, req.user.sub);
  }

  private async audit(session: ClientSession, actor: string, orderId: string, returnId: string, action: string, reason: string, details: object = {}) {
    const createdAt = new Date();
    await this.db.collection('order_events').insertOne({ orderId, actor, action, createdAt }, { session });
    await this.db.collection('audit_logs').insertOne({ kind: 'returns', recordId: returnId, orderId, actor, action, reason, createdAt, ...details }, { session });
  }

  private async open(id: string, body: unknown, actor: string, customerId?: string) {
    const data = fields(body, ['productId', 'quantity', 'reason', 'type']);
    const type = choice(data.type, ['return', 'cancel'] as const, 'request type');
    const productId = line(data.productId, 'product reference', 60, type === 'return');
    const quantity = type === 'return' ? whole(data.quantity, 'quantity', 1) : 0;
    const reason = line(data.reason, 'reason', 500);
    const session = await this.db.startSession();
    try {
      let result: { status: string; id?: string } | undefined;
      await session.withTransaction(async () => {
        const orders = this.db.collection('orders');
        const order = await orders.findOne({ _id: oid(id), ...(customerId ? { customerId } : {}) }, { session });
        if (!order) throw new NotFoundException('Order not found.');
        if (type === 'cancel' ? !['pending','processing'].includes(order.status) : !['dispatched','delivered','fulfilled'].includes(order.status)) {
          throw new BadRequestException('This request is unavailable for the current order state. Contact Customer Care if you need help.');
        }
        const returns = this.db.collection('order_returns');
        const cases = await returns.find({ orderId: id, status: { $ne: 'declined' }, type }, { session }).toArray();
        const item = (order.lines || []).find((entry: { productId: string; name: string; qty: number }) => entry.productId === productId);
        if (type === 'return' && (!item || quantity + cases.filter(row => row.productId === productId).reduce((sum, row) => sum + row.quantity, 0) > item.qty)) {
          throw new BadRequestException('The requested quantity exceeds the remaining units on the order.');
        }
        if (type === 'cancel' && cases.length) throw new BadRequestException('A cancellation request already exists.');
        // Touch the order to serialize competing requests for overlapping items.
        await orders.updateOne({ _id: order._id }, { $inc: { returnRevision: 1 } }, { session });
        const now = new Date();
        const created = await returns.insertOne({ orderId: id, reference: order.reference, customerId: order.customerId,
          productId, productName: item?.name ?? '', quantity, type, reason,
          sandbox: order.sandbox === true, status: 'requested', createdAt: now, updatedAt: now,
        }, { session });
        await this.audit(session, actor, id, String(created.insertedId), type + '_requested', reason);
        result = { id: String(created.insertedId), status: 'requested' };
      });
      return result;
    } finally { await session.endSession(); }
  }

  @Post('admin/returns/:id/action')
  async act(@Req() req: Request, @Param('id') id: string, @Body() body: unknown) {
    this.permit(req);
    const data = fields(body, ['action','reason','disposition','amountPence','reference','password']);
    const action = choice(data.action, ['authorise','decline','receive','inspect','close','approveRefund','recordTestRefund'], 'action');
    const reason = line(data.reason, 'action reason', 500, true);
    if (['approveRefund','recordTestRefund'].includes(action)) await this.owner.confirm(req.user, data.password);
    const session = await this.db.startSession();
    try {
      let result: { status: string; id?: string } | undefined;
      await session.withTransaction(async () => {
        const cases = this.db.collection('order_returns');
        const item = await cases.findOne({ _id: oid(id) }, { session });
        if (!item) throw new NotFoundException('Return case not found.');
        const orders = this.db.collection('orders');
        const order = await orders.findOne({ _id: oid(item.orderId) }, { session });
        if (!order) throw new NotFoundException('Order not found.');
        const allowed = item.type === 'cancel' ? item.status === 'requested' ? ['decline','close'] : [] : transitions[item.status] || [];
        if (!allowed.includes(action)) throw new BadRequestException('This action is unavailable for the current request state.');
        const now = new Date();
        const states = { authorise: 'authorised', decline: 'declined', receive: 'received', inspect: 'inspected', close: 'closed', approveRefund: 'refund_approved', recordTestRefund: 'sandbox_refund_recorded' };
        const changes: Record<string, unknown> = { updatedAt: now, status: states[action] };
        if (item.type === 'cancel' && action === 'close' && order.status !== 'cancelled') throw new BadRequestException('Cancel the order from Orders before closing this request.');
        if (action === 'inspect') {
          const disposition = choice(data.disposition, ['quarantine', 'damaged', 'sellable'], 'inventory disposition');
          const product = await this.db.collection('products').findOne({ _id: oid(item.productId) }, { session });
          if (disposition === 'sellable' && (!product || product.deletedAt || product.status === 'archived')) throw new BadRequestException('Archived or missing products cannot return to sellable stock.');
          if (product) await this.db.collection('products').updateOne({ _id: product._id }, { $inc: { [disposition === 'sellable' ? 'stock' : disposition]: item.quantity } }, { session });
          changes.disposition = disposition;
          await this.db.collection('inventory_events').insertOne({ productId: item.productId, orderId: item.orderId, delta: disposition === 'sellable' ? item.quantity : 0, units: item.quantity, disposition, reason, actor: req.user.sub, createdAt: now }, { session });
        }
        if (action === 'approveRefund') {
          const amount = whole(data.amountPence, 'refund amount', 1);
          if (!['paid','sandbox_confirmed','sandbox_collected'].includes(order.paymentStatus)) throw new BadRequestException('No confirmed payment is available to refund.');
          const authorised = Number(order.returnRefundApprovedPence || 0);
          const available = Math.max(0, order.totalPence - Number(order.refundedPence || 0) - authorised);
          if (amount > available) throw new BadRequestException('The refund exceeds the remaining confirmed order total.');
          await orders.updateOne({ _id: order._id }, { $inc: { returnRefundApprovedPence: amount } }, { session });
          changes.refundPence = amount;
        }
        if (action === 'recordTestRefund') {
          if (order.sandbox !== true) throw new BadRequestException('Live settlement requires an authorised payment integration.');
          changes.settlementReference = line(data.reference, 'sandbox settlement reference', 120, true);
          await orders.updateOne({ _id: order._id }, { $inc: { sandboxRefundedPence: item.refundPence } }, { session });
        }
        await cases.updateOne({ _id: item._id }, { $set: changes }, { session });
        await this.audit(session, req.user.sub, item.orderId, id, 'return_' + states[action], reason, { previous: item.status, next: changes.status });
        result = { status: states[action] };
      });
      return result;
    } finally { await session.endSession(); }
  }
}
