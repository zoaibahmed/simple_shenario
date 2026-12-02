import { Injectable } from '@nestjs/common';
import { InjectConnection } from '@nestjs/mongoose';
import { ClientSession, Connection, Types } from 'mongoose';
import nodemailer from 'nodemailer';
import { notificationEvents } from './store-settings';
import { StoreSettingsService } from './store-settings.service';

type Event = typeof notificationEvents[number];
const subject: Record<Event, string> = {
  placed: 'Order received', paymentConfirmed: 'Payment confirmed', dispatched: 'Order dispatched',
  delivered: 'Delivery confirmed', cancelled: 'Order cancelled', refundCompleted: 'Refund confirmed',
};
const address = /^[^\s@,<>]+@[^\s@,<>]+\.[^\s@,<>]+$/;

@Injectable()
export class OrderNotifications {
  private timer?: ReturnType<typeof setInterval>;
  private running = false;
  private transport?: ReturnType<typeof nodemailer.createTransport>;

  constructor(@InjectConnection() private readonly db: Connection, private readonly settings: StoreSettingsService) {}

  configured() {
    const env = process.env;
    return env.ORDER_MAIL_ENABLED === 'true' && env.QA_DATASET !== 'true' &&
      Boolean(env.SMTP_HOST && env.SMTP_USER && env.SMTP_APP_PASSWORD &&
      env.ORDER_MAIL_FROM && address.test(env.ORDER_MAIL_FROM)) &&
      ['true','false'].includes(env.SMTP_SECURE || '') &&
      Number.isInteger(Number(env.SMTP_PORT)) && Number(env.SMTP_PORT) > 0;
  }

  async onModuleInit() {
    const queue = this.db.collection('order_notification_jobs');
    await queue.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 });
    await queue.createIndex({ status: 1, createdAt: 1 });
    if (!this.configured()) return;
    const env = process.env;
    const secure = env.SMTP_SECURE === 'true';
    this.transport = nodemailer.createTransport({
      host: env.SMTP_HOST, port: Number(env.SMTP_PORT), secure, requireTLS: !secure,
      auth: { user: env.SMTP_USER, pass: env.SMTP_APP_PASSWORD },
      connectionTimeout: 8000, greetingTimeout: 8000, socketTimeout: 12000,
    });
    this.timer = setInterval(() => { void this.work().catch(() => { /* The next poll retries database access. */ }); }, 10000);
    this.timer.unref();
  }
  onModuleDestroy() { clearInterval(this.timer); this.transport?.close(); }

  async enqueue(order: { _id: unknown; sandbox?: boolean }, event: Event, session: ClientSession) {
    if (!this.configured() || order.sandbox !== false) return;
    const {value} = await this.settings.get('notifications', session);
    if (!value.events.includes(event)) return;
    const now = new Date();
    const orderId = String(order._id);
    await this.db.collection<any>('order_notification_jobs').updateOne(
      { _id: orderId + ':' + event },
      { $setOnInsert: { orderId, event, status: 'queued', createdAt: now, expiresAt: new Date(+now + 30 * 86400000) } },
      { session, upsert: true },
    );
  }

  private async work() {
    if (this.running || !this.transport || !this.configured()) return;
    this.running = true;
    const queue = this.db.collection('order_notification_jobs');
    try {
      const now = new Date();
      await queue.updateMany({ status: 'sending', startedAt: { $lt: new Date(+now - 600000) } }, { $set: { status: 'needs_review' } });
      await queue.updateMany({ status: 'queued', createdAt: { $lt: new Date(+now - 86400000) } }, { $set: { status: 'expired' } });
      const { value: job } = await queue.findOneAndUpdate(
        { status: 'queued' }, { $set: { status: 'sending', startedAt: now } }, { sort: { createdAt: 1 }, returnDocument: 'after' },
      );
      if (!job) return;
      const preferences = (await this.settings.get('notifications')).value;
      const event = job.event as Event;
      const order = await this.db.collection('orders').findOne({ _id: new Types.ObjectId(job.orderId), sandbox: false });
      let status = 'skipped';
      if (order && preferences.events.includes(event) && subject[event] && address.test(String(order.email))) {
        const reference = String(order.reference).replace(/[\r\n]/g,'').slice(0,100);
        const tracking = event === 'dispatched' && order.trackingReference ? '\nTracking reference: ' + order.trackingReference : '';
        try {
          const result = await this.transport.sendMail({
            from: { name: 'SHENERIO London', address: process.env.ORDER_MAIL_FROM! },
            to: order.email, replyTo: preferences.replyTo || undefined,
            subject: subject[event] + ' · ' + reference,
            text: 'SHENERIO London\n\n' + subject[event] + ' for order ' + reference + '.' + tracking +
              '\n\nSign in to your SHENERIO account to review your order.',
          });
          status = result.accepted.length ? 'accepted_by_mail_server' : 'rejected_by_mail_server';
        } catch {
          // SMTP errors can be ambiguous. An operator should check before retrying.
          status = 'needs_review';
        }
      }
      await queue.updateOne({ _id: job._id, status: 'sending' }, { $set: { status, updatedAt: new Date() } });
    } finally { this.running = false; }
  }
}
