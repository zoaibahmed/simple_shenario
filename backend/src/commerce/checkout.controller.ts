import { BagService } from "./bag.service";
import { ApiBearerAuth } from "@nestjs/swagger";
import { CheckoutPolicyService, CheckoutSelection } from "./checkout-policy.service";
import {
  Body,
  Controller,
  Get,
  Post,
  Headers,
  Req,
  UseGuards,
  BadRequestException,
  ForbiddenException,
} from "@nestjs/common";
import { InjectConnection } from "@nestjs/mongoose";
import { Connection, Types } from "mongoose";
import { randomUUID } from "crypto";
import { SandboxPaymentAdapter } from "./payments.service";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { StoreSettingsService } from './store-settings.service';
import { fields, line } from './store-settings';
import { CheckoutAccessGuard } from './checkout-access.guard';
@Controller()
export class CheckoutController {
  constructor(
    @InjectConnection() private db: Connection,
    private payment: SandboxPaymentAdapter,
    private bags: BagService,
    private policy: CheckoutPolicyService,
    private store: StoreSettingsService,
  ) {}
  private publicOrder(order:any){const visible={...order};delete visible.notes;delete visible.idempotencyKey;delete visible.collection;return visible;}
  @Get("checkout/delivery-availability") deliveryAvailability() {
    return this.policy.deliveryAvailability();
  }
  @Post("carts") create() {
    return this.bags.create();
  }
  @Get("cart") get(
    @Headers("x-cart-token") token: string,
    @Headers("authorization") authorization?: string,
  ) {
    return this.bags.get(token, authorization);
  }
  @ApiBearerAuth() @UseGuards(JwtAuthGuard) @Post("cart/claim") claim(
    @Req() req: any,
    @Headers("x-cart-token") token: string,
  ) {
    return this.bags.claim(token, req.user.sub, req.headers.authorization);
  }
  @Post("cart/items") item(
    @Headers("x-cart-token") token: string,
    @Body() body: { productId: string; qty: number; mode?: string },
    @Headers("authorization") authorization?: string,
  ) {
    return this.bags.item(token, body, authorization);
  }
  @Post("checkout/quote") async quote(
    @Headers("x-cart-token") token:string,
    @Body()body:CheckoutSelection,
    @Headers("authorization")authorization?:string,
  ) {
    const cart=await this.get(token,authorization);
    return this.policy.price(cart.lines,body);
  }
  @ApiBearerAuth() @UseGuards(CheckoutAccessGuard) @Post("checkout") async checkout(
    @Req() request: any,
    @Headers("x-cart-token") token: string,
    @Body()
    body: {
      email: string;
      address: string;
      country: string;
      idempotencyKey: string;
      paymentMethod: string;
      discountCode?: string;
      deliveryAddress?: Record<string,string>;
      billingAddress?: Record<string,string>;
      orderNote?: string;
      acknowledgedTerms?: number;
      shippingMethod?: string;
      paymentToken?: string;
      expectedTotalPence?: number;
    },
  ) {
    if(!body||typeof body!=="object"||Array.isArray(body)||Object.keys(body).some(key=>!["email","address","country","idempotencyKey","paymentMethod","discountCode","deliveryAddress","billingAddress","orderNote","shippingMethod","paymentToken","expectedTotalPence","acknowledgedTerms"].includes(key)))throw new BadRequestException("Unsupported checkout fields. Payment card details are not accepted by this API.");
    body.country=this.policy.country(body.country);
    if(body.deliveryAddress){
      const address=body.deliveryAddress;
      if(typeof address!=="object"||Array.isArray(address)||Object.keys(address).some(key=>!["name","line1","line2","city","postalCode","country","phone"].includes(key)))throw new BadRequestException("Check the delivery address");
      for(const field of ["name","line1","city","postalCode","country"])if(typeof address[field]!=="string"||!address[field].trim()||address[field].length>200)throw new BadRequestException("Complete your name, street address, city, postcode and country");
      for(const value of Object.values(address))if(typeof value!=="string"||value.length>200)throw new BadRequestException("Check the delivery address");
      if(this.policy.country(address.country)!==body.country)throw new BadRequestException("Delivery countries do not match");
      body.address=[address.name,address.line1,address.line2,address.city,address.postalCode,body.country].filter(Boolean).join("\n");
    }
    if(body.expectedTotalPence!==undefined&&(!Number.isSafeInteger(body.expectedTotalPence)||body.expectedTotalPence<0))throw new BadRequestException("Review your order total");
    for (const key of [
      "email",
      "address",
      "country",
      "idempotencyKey",
      "paymentMethod",
    ] as const) {
      if (
        typeof body[key] !== "string" ||
        !body[key].trim() ||
        body[key].length > (key === "address" ? 2000 : 254)
      )
        throw new BadRequestException("Complete the checkout fields");
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email))
      throw new BadRequestException("Enter a valid contact email");
    if (process.env.ENABLE_SANDBOX_CHECKOUT !== "true")
      throw new ForbiddenException("Sandbox checkout is disabled");
    if (
      !["sandbox","sandbox_cod","CASH_ON_DELIVERY"].includes(body.paymentMethod) ||
      !body.email ||
      !body.address ||
      !body.country ||
      !body.idempotencyKey ||
      body.address.length > 2000
    )
      throw new BadRequestException("Complete the sandbox checkout details");
    const accountId = request.user?.sub as string | undefined;
    const guestBag = accountId ? undefined : await this.bags.resolve(token);
    const customerId = accountId || 'guest:' + guestBag!.id;
    const existing = await this.db.collection("orders").findOne({
      customerId,
      idempotencyKey: body.idempotencyKey,
    });
    if (existing) return this.publicOrder(existing);
    const session = await this.db.startSession();
    let order: any;
    try {
      await session.withTransaction(async () => {
        const previous=await this.db.collection("orders").findOne({customerId,idempotencyKey:body.idempotencyKey},{session});
        if(previous){order=previous;return;}
        const bag = await this.bags.resolve(
          token,
          request.headers.authorization,
          session,
        );
        const cart = { _id: bag.id, lines: bag.lines };
        if (!cart?.lines.length)
          throw new BadRequestException("Your bag is empty");
        let totalPence = 0;
        const lines = [];
        const { value: preferences } = await this.store.get('checkout', session);
        if (accountId && !preferences.accountCheckout) throw new ForbiddenException('Account checkout is currently unavailable.');
        if (!accountId && !preferences.guestCheckout) throw new ForbiddenException('Sign in to place an order.');
        let acceptedTerms: {revision:number;acceptedAt:Date}|undefined;
        if (preferences.requireTerms) {
          const terms = await this.db.collection<any>('store_policies').findOne({_id:'terms'},{session});
          if (!terms) throw new BadRequestException('Checkout terms are temporarily unavailable.');
          if (body.acknowledgedTerms !== terms.revision) throw new BadRequestException('Refresh checkout and agree to the current terms before placing an order.');
          acceptedTerms = {revision:terms.revision,acceptedAt:new Date()};
        }
        if (preferences.requirePhone && !body.deliveryAddress?.phone?.trim()) throw new BadRequestException('Enter a contact telephone number.');
        const orderNote = body.orderNote === undefined ? '' : line(body.orderNote, 'order note', 500);
        if (orderNote && !preferences.orderNotes) throw new BadRequestException('Order notes are disabled.');
        let billingAddress: Record<string, string> | undefined;
        if (body.billingAddress !== undefined) {
          if (!preferences.separateBilling) throw new BadRequestException('Use the delivery address as the billing address.');
          const billing = fields(body.billingAddress, ['name','line1','city','postalCode','country']);
          billingAddress = Object.fromEntries(Object.entries(billing).map(([key, value]) => [key, line(value, 'billing ' + key, 200, true)]));
          if (Object.keys(billingAddress).length !== 5 || !['GB','BD'].includes(billingAddress.country)) throw new BadRequestException('Complete the billing address.');
        }
        // Central delivery settings opt in to the reservation lifecycle. Older test orders already deducted stock.
        const reserve = (await this.store.get('delivery', session)).revision > 0;
        for (const line of cart.lines) {
          const result = await this.db.collection("products").findOneAndUpdate(
            {
              _id: new Types.ObjectId(line.productId),
              status: "published",
              $expr: {
                $gte: [{ $subtract: ["$stock", reserve ? { $ifNull: ["$reserved", 0] } : { $max:[{ $ifNull: ["$reserved", 0] }, { $sum:{ $map:{input:{$objectToArray:{$ifNull:['$stockByLocation',{}]}},as:'location',in:'$$location.v'} } }] }] }, line.qty],
              },
            },
            { $inc: reserve ? { reserved: line.qty } : { stock: -line.qty } },
            { returnDocument: "after", session },
          );
          const product = result.value;
          if (!product)
            throw new BadRequestException("Stock changed; review your bag");
          lines.push({
            ...line,
            name: product.name,
            pricePence: product.pricePence,
            image: product.image || "",
            weightGrams: product.weightGrams ?? null,
          });
          totalPence += product.pricePence * line.qty;
          await this.db.collection("inventory_events").insertOne(
            {
              productId: line.productId,
              delta: reserve ? 0 : -line.qty,
              ...(reserve ? { reservedDelta: line.qty } : {}),
              reason: reserve ? 'Order stock reserved' : 'sandbox order',
              createdAt: new Date(),
            },
            { session },
          );
        }
        const quote=await this.policy.price(lines,{...body,postalCode:body.deliveryAddress?.postalCode},session,true);
        if(body.expectedTotalPence!==undefined&&body.expectedTotalPence!==quote.totalPence)throw new BadRequestException("Your total changed. Review the updated order summary before placing your order.");
        const cod=["sandbox_cod","CASH_ON_DELIVERY"].includes(body.paymentMethod);
        const payment=cod?await this.payment.cashOnDelivery(quote.totalPence):await this.payment.confirm(quote.totalPence,body.paymentToken);
        order={
          payment,paymentMethod:cod?"CASH_ON_DELIVERY":"sandbox",
          reference:(cod?"TEST-COD-":"TEST-")+randomUUID().slice(0,8).toUpperCase(),
          customerId, ...(accountId ? {} : { guest:true }),email:body.email.trim(),address:body.address,country:body.country,
          ...(body.deliveryAddress?{deliveryAddress:body.deliveryAddress}:{}),
          ...(billingAddress ? { billingAddress } : {}),
          ...(orderNote ? { orderNote } : {}),
          ...(acceptedTerms ? { acceptedTerms } : {}),
          ...(reserve ? { stockDisposition: 'reserved' } : {}),
          lines,subtotalPence:totalPence,totalPence:quote.totalPence,shippingPence:quote.shippingPence,
          discountPence:quote.discountPence,paymentFeePence:quote.paymentFeePence,taxPence:quote.taxPence,
          taxConfigured:false,currency:"GBP",shippingMethod:quote.shippingMethod,shippingDescription:quote.shippingDescription,
          sandbox:true,paymentStatus:payment.status,status:"pending",idempotencyKey:body.idempotencyKey,createdAt:new Date(),
        };
        const result = await this.db
          .collection("orders")
          .insertOne(order, { session });
        order._id = result.insertedId;
        await this.db.collection("order_events").insertOne({orderId:String(order._id),action:cod?"sandbox_cod_order_placed":"sandbox_order_placed",actor:accountId||'guest',createdAt:order.createdAt},{session});
        await this.db
          .collection<any>(bag.collection)
          .updateOne({ _id: cart._id }, { $set: { lines: [] } }, { session });
      });
      return this.publicOrder(order);
    } catch(error) {
      if((error as {code?:number}).code===11000){
        const accepted=await this.db.collection("orders").findOne({customerId,idempotencyKey:body.idempotencyKey});
        if(accepted)return this.publicOrder(accepted);
      }
      throw error;
    } finally {
      await session.endSession();
    }
  }
  @ApiBearerAuth() @UseGuards(JwtAuthGuard) @Get("orders") orders(
    @Req() request: any,
  ) {
    return this.db
      .collection("orders")
      .find({ customerId: request.user.sub }, { projection: { notes:0, idempotencyKey:0, collection:0 } })
      .sort({ createdAt: -1 })
      .limit(50)
      .toArray();
  }
  @ApiBearerAuth() @UseGuards(JwtAuthGuard) @Get("admin/orders") adminOrders(
    @Req() request: any,
  ) {
    if (
      !["ADMIN", "SUPER_ADMIN", "ORDER_MANAGER", "STORE_MANAGER"].includes(
        request.user.role,
      )
    )
      throw new ForbiddenException();
    return this.db
      .collection("orders")
      .find({})
      .sort({ createdAt: -1 })
      .limit(50)
      .toArray();
  }
}
