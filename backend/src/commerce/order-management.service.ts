import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { InjectConnection } from '@nestjs/mongoose';
import { Connection, Types } from 'mongoose';
import { StoreSettingsService } from './store-settings.service';
import { trackingLink } from './store-settings';
import { OrderNotifications } from './order-notifications.service';

@Injectable()
export class OrderManagementService {
  constructor(@InjectConnection() private db: Connection, private readonly settings: StoreSettingsService, private readonly notifications: OrderNotifications) {}
  private id(id: string) {
    if (!Types.ObjectId.isValid(id)) throw new BadRequestException('Invalid order reference');
    return new Types.ObjectId(id);
  }
  async list(query: Record<string,string>) {
    if(Object.values(query).some(value=>typeof value!=="string"))throw new BadRequestException("Use valid order filters");
    const base: any = query.dataset === 'sandbox' ? {sandbox:true} : query.dataset === 'production' ? {sandbox:{$ne:true}} : {};
    const filter: any = {...base};
    const tab = query.tab || 'all';
    if (tab === 'awaiting_payment') {filter.paymentStatus={$in:['pending','unpaid','failed']};filter.status={$ne:'cancelled'};}
    else if (tab === 'to_fulfil') filter.status={$in:['pending','processing']};
    else if (tab === 'fulfilled') filter.status={$in:['fulfilled','delivered']};
    else if (tab === 'cancelled') filter.status=tab;
    else if (tab !== 'all') throw new BadRequestException('Invalid order filter');
    if (query.payment) filter.paymentStatus=query.payment.slice(0,40);
    if (query.fulfilment) filter.status=query.fulfilment.slice(0,40);
    if (query.method) filter.paymentMethod=query.method.slice(0,40);
    if (query.q?.trim()) {
      const pattern=query.q.trim().slice(0,160).replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
      filter.$or=['reference','email','deliveryAddress.name'].map(key=>({[key]:{$regex:pattern,$options:'i'}}));
    }
    if (query.from || query.to) {
      filter.createdAt={};
      for (const key of ['from','to']) if (query[key]) {
        const value=query[key], date=new Date(value+'T00:00:00Z');
        if (!/^\d{4}-\d{2}-\d{2}$/.test(value)||!Number.isFinite(+date)||date.toISOString().slice(0,10)!==value) throw new BadRequestException('Choose a valid date range');
        const boundary=new Date(+date+(key==='to'?86400000:0));
        const zone=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/London',timeZoneName:'shortOffset'}).formatToParts(boundary).find(p=>p.type==='timeZoneName')?.value||'GMT';
        filter.createdAt[key==='from'?'$gte':'$lt']=new Date(+boundary-Number(zone.replace('GMT','')||0)*3600000);
      }
      if (filter.createdAt.$gte && filter.createdAt.$lt && filter.createdAt.$gte >= filter.createdAt.$lt) throw new BadRequestException('End date must follow start date');
    }
    const page=Math.max(1,Math.min(100000,Math.floor(Number(query.page)||1))),limit=20;
    const sorts: Record<string,any>={newest:{createdAt:-1,_id:-1},oldest:{createdAt:1,_id:1},total_high:{totalPence:-1,_id:-1},total_low:{totalPence:1,_id:1}};
    const collection=this.db.collection('orders');
    const [items,total,all,awaitingPayment,toFulfil,fulfilled,cancelled,sandbox]=await Promise.all([
      collection.find(filter).sort(sorts[query.sort]||sorts.newest).skip((page-1)*limit).limit(limit).toArray(),collection.countDocuments(filter),
      collection.countDocuments(base),collection.countDocuments({...base,paymentStatus:{$in:['pending','unpaid','failed']},status:{$ne:'cancelled'}}),
      collection.countDocuments({...base,status:{$in:['pending','processing']}}),collection.countDocuments({...base,status:{$in:['fulfilled','delivered']}}),collection.countDocuments({...base,status:'cancelled'}),collection.countDocuments({...base,sandbox:true}),
    ]);
    return {items,total,page,limit,metrics:{all,awaitingPayment,toFulfil,fulfilled,cancelled,sandbox},dataset:process.env.QA_DATASET==='true'?'isolated-test':'development'};
  }
  async detail(id: string) {
    const order=await this.db.collection('orders').findOne({_id:this.id(id)});
    if(!order) throw new NotFoundException('Order not found');
    const products=await this.db.collection('products').find({_id:{$in:(order.lines||[]).filter((l:any)=>Types.ObjectId.isValid(l.productId)).map((l:any)=>this.id(l.productId))}}).toArray();
    const events=await this.db.collection('order_events').find({orderId:id}).sort({createdAt:-1}).limit(50).toArray();
    return {...order,lines:(order.lines||[]).map((line:any)=>({...line,image:line.image||products.find(p=>String(p._id)===line.productId)?.image||''})),events};
  }
  async update(id:string,body:Record<string,unknown>,actor:string) {
    const allowed=['status','notes','trackingReference','trackingUrl','courierId','warehouseId'];
    if(!body||Array.isArray(body)||!Object.keys(body).length||Object.keys(body).some(key=>!allowed.includes(key))) throw new BadRequestException('Use the permitted order actions');
    for(const [key,value] of Object.entries(body)) if(typeof value!=='string'||value.length>(key==='notes'?4000:500)) throw new BadRequestException('Check the order details');
    if(body.trackingUrl&&!/^https:\/\//.test(String(body.trackingUrl))) throw new BadRequestException('Use an HTTPS carrier tracking link');
    if(body.status&&!['pending','processing','fulfilled','dispatched','delivered','cancelled'].includes(String(body.status))) throw new BadRequestException('Invalid fulfilment status');
    const session=await this.db.startSession();
    try {
      await session.withTransaction(async()=>{
        const order=await this.db.collection('orders').findOne({_id:this.id(id)},{session});
        if(!order)throw new NotFoundException('Order not found');
        const target=String(body.status||order.status), changed=target!==order.status;
        const managed=order.stockDisposition!==undefined;
        const transitions:Record<string,string[]>={pending:['processing','cancelled'],processing:[managed?'dispatched':'fulfilled','cancelled'],dispatched:['delivered'],fulfilled:[],cancelled:[],delivered:[]};
        if(changed&&!transitions[order.status]?.includes(target))throw new BadRequestException('This order cannot move to that status');
        const cod=(order.paymentMethod||order.payment?.method)==='CASH_ON_DELIVERY';
        if(changed&&['fulfilled','dispatched'].includes(target)&&!cod&&!['paid','sandbox_confirmed'].includes(order.paymentStatus))throw new BadRequestException('Payment must be confirmed before fulfilment');
        const trackingReference=String(body.trackingReference??order.trackingReference??'').trim();
        const courierId=String(body.courierId??order.courierId??'');
        const warehouseId=String(body.warehouseId??order.warehouseId??'');
        const changes={...body};
        if(body.courierId!==undefined||body.warehouseId!==undefined||changed&&target==='dispatched'){
          const options=await this.settings.dispatchOptions(order.country,session);
          const courier=options.couriers.find(item=>item.id===courierId);
          const warehouse=options.locations.find(item=>item.id===warehouseId);
          if(courierId&&!courier||warehouseId&&!warehouse)throw new BadRequestException('Choose an active courier and location serving this destination.');
          if(target==='dispatched'&&(!courier||!warehouse||!trackingReference))throw new BadRequestException('Assign a courier, dispatch location and tracking reference before dispatching.');
          changes.courierName=courier?.name||'';
          changes.warehouseName=warehouse?.name||'';
          if(courier?.trackingTemplate&&trackingReference)changes.trackingUrl=trackingLink(courier.trackingTemplate,trackingReference);
        }
        if(changed&&target==='dispatched'){
          for(const item of order.lines||[]){
            const productId=this.id(item.productId);
            const product=await this.db.collection('products').findOne({_id:productId},{session});
            const locationStock=product?.stockByLocation as Record<string,number>|undefined;
            const allocated=locationStock&&Object.values(locationStock).some(count=>count>0);
            if(allocated&&(locationStock[warehouseId]||0)<item.qty)throw new BadRequestException('This dispatch location does not hold enough units. Review the stock allocation.');
            const result=await this.db.collection('products').updateOne({_id:productId,stock:{$gte:item.qty},reserved:{$gte:item.qty}},{$inc:{stock:-item.qty,reserved:-item.qty,...(allocated?{['stockByLocation.'+warehouseId]:-item.qty}:{})}},{session});
            if(!result.matchedCount)throw new BadRequestException('This order has an inventory discrepancy. Review the stock before dispatch.');
            await this.db.collection('inventory_events').insertOne({productId:item.productId,delta:-item.qty,reservedDelta:-item.qty,reason:'Reserved stock dispatched',actor,orderId:id,createdAt:new Date()},{session});
          }
          changes.stockDisposition='dispatched';
        }
        if(changed&&target==='cancelled'){
          if(order.sandbox!==true&&(!cod||!['pending','unpaid'].includes(order.paymentStatus)))throw new BadRequestException('This cancellation requires a verified payment-provider workflow');
          for(const line of order.lines||[]){
            const reserve=order.stockDisposition==='reserved';
            const result=await this.db.collection('products').updateOne({_id:this.id(line.productId),...(reserve?{reserved:{$gte:line.qty}}:{})},{$inc:reserve?{reserved:-line.qty}:{stock:line.qty}},{session});
            if(!result.matchedCount)throw new BadRequestException('This order has an inventory discrepancy. Review the stock before cancellation.');
            await this.db.collection('inventory_events').insertOne({productId:line.productId,delta:reserve?0:line.qty,...(reserve?{reservedDelta:-line.qty}:{}),reason:order.sandbox?'sandbox cancellation':'unpaid COD cancellation',actor,orderId:id,createdAt:new Date()},{session});
          }
          if(managed)changes.stockDisposition='released';
        }
        const now=new Date();
        await this.db.collection('orders').updateOne({_id:order._id},{$set:{...changes,updatedAt:now,...(changed&&target==='cancelled'?{cancelledAt:now}:{}),...(changed&&target==='dispatched'?{dispatchedAt:now}:{}),...(changed&&target==='delivered'?{deliveredAt:now}:{})}},{session});
        if(changed||Object.keys(body).some(key=>key!=='status')){
          const action=changed?'order_'+target:body.notes!==undefined?'internal_note_updated':'shipping_information_updated';
          await this.db.collection('order_events').insertOne({orderId:id,action,actor,createdAt:now},{session});
          await this.db.collection('audit_logs').insertOne({actor,action,kind:'orders',recordId:id,createdAt:now},{session});
        }
        if(changed&&(target==='dispatched'||target==='delivered'||target==='cancelled')){
          await this.notifications.enqueue({ _id: order._id, sandbox: order.sandbox }, target, session);
        }
      });
      return {status:'saved'};
    } finally {await session.endSession();}
  }
  async collect(id:string,reference:unknown,actor:string){
    if(typeof reference!=='string'||reference.trim().length<3||reference.length>120)throw new BadRequestException('Enter a collection or reconciliation reference');
    const session=await this.db.startSession();
    try{await session.withTransaction(async()=>{
      const order=await this.db.collection('orders').findOne({_id:this.id(id)},{session});
      if(!order)throw new NotFoundException('Order not found');
      if((order.paymentMethod||order.payment?.method)!=='CASH_ON_DELIVERY'||order.status==='cancelled')throw new BadRequestException('This order is not eligible for COD collection');
      if(order.sandbox!==true)throw new BadRequestException('Live COD reconciliation awaits merchant activation');
      if(order.paymentStatus==='sandbox_collected')return;
      if(!['pending','unpaid'].includes(order.paymentStatus))throw new BadRequestException('Collection has already been recorded');
      const now=new Date();
      await this.db.collection('orders').updateOne({_id:order._id},{$set:{paymentStatus:'sandbox_collected',collection:{reference:reference.trim(),actor,createdAt:now,sandbox:true},updatedAt:now}},{session});
      await this.db.collection('order_events').insertOne({orderId:id,action:'sandbox_cod_collection_recorded',actor,createdAt:now},{session});
      await this.db.collection('audit_logs').insertOne({actor,action:'sandbox_cod_collection_recorded',kind:'orders',recordId:id,createdAt:now},{session});
    });return {status:'sandbox_collected'};}finally{await session.endSession();}
  }
}
