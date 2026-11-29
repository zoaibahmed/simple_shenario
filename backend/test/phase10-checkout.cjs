const assert=require('node:assert/strict'),crypto=require('node:crypto'),m=require('mongoose'),bcrypt=require('bcrypt'),auth=require('./verified-auth-helper.cjs');
const base=auth.base();
async function call(path,method='GET',body,token,cart){await auth.prepare(path,body);const r=await fetch(base+'/'+path,{method,headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{}),...(cart?{'x-cart-token':cart}:{})},body:body?JSON.stringify(body):undefined});return auth.finish(path,{status:r.status,body:await r.json()});}
(async()=>{
  assert.ok(process.env.MONGODB_URI?.startsWith('mongodb://127.0.0.1'));
  assert.equal((await fetch(base+'/health').then(r=>r.json())).isolatedTest,true);
  await m.connect(process.env.MONGODB_URI);const db=m.connection,id=crypto.randomUUID(),password='Synthetic secure password '+id,users=[];let productId,shippingId,promotionId;
  try{
    const email='p10-owner-'+id+'@example.invalid',owner=await db.collection('users').insertOne({email,password:await bcrypt.hash(password,12),role:'SUPER_ADMIN',name:'Synthetic Phase 10 owner',createdAt:new Date()});users.push(String(owner.insertedId));
    const admin=(await call('auth/login','POST',{email,password})).body.access_token;assert.ok(admin);
    const customerEmail='p10-customer-'+id+'@example.invalid',customer=(await call('auth/register','POST',{email:customerEmail,password,name:'Synthetic customer'})).body.access_token;assert.ok(customer);
    const profile=(await call('users/me','GET',null,customer)).body;users.push(String(profile._id));
    const created=await call('admin/products','POST',{name:'Synthetic Phase 10 serum',sku:'P10-'+id,slug:'p10-'+id,image:'/assets/serum-main.jpeg',pricePence:2600,status:'published'},admin);assert.equal(created.status,201);productId=String(created.body._id||created.body.id);assert.ok(m.Types.ObjectId.isValid(productId));
    assert.equal((await call('admin/products/'+productId+'/stock','POST',{delta:10,reason:'Isolated Phase 10 inventory fixture'},admin)).status,201);
    const shipping=await call('admin/manage/shipping','POST',{name:'Synthetic QA UK delivery',countries:'GB',amountPence:500,minimumPence:5000,status:'approved'},admin);shippingId=shipping.body.insertedId;
    const promotion=await call('admin/manage/promotions','POST',{name:'Synthetic QA discount',code:'P10-'+id,text:'Private QA only',discountPercent:10,minimumPence:0,startsAt:new Date(Date.now()-60000).toISOString(),endsAt:new Date(Date.now()+3600000).toISOString(),status:'approved'},admin);promotionId=promotion.body.insertedId;
    assert.equal((await call('admin/checkout-settings','POST',{enabled:true,countries:[],feePence:200,minimumPence:1000,maximumPence:10000},admin)).status,400);
    assert.equal((await call('admin/checkout-settings','POST',{enabled:true,countries:['GB'],feePence:200,minimumPence:1000,maximumPence:10000},customer)).status,403);
    let cart;
    async function bag(qty){cart=(await call('carts','POST',{})).body.token;assert.equal((await call('cart/items','POST',{productId,qty},null,cart)).status,201);assert.equal((await call('cart/claim','POST',{},customer,cart)).status,201);}
    const details={email:customerEmail,country:'GB',deliveryAddress:{name:'Synthetic customer',line1:'QA test address',city:'London',postalCode:'QA1 1QA',country:'GB'},paymentMethod:'sandbox_cod'};
    const stock=async()=> (await db.collection('products').findOne({_id:new m.Types.ObjectId(productId)})).stock;
    await bag(2);
    await call('admin/checkout-settings','POST',{enabled:false,countries:[],feePence:0,minimumPence:0,maximumPence:null},admin);
    assert.equal((await call('checkout/options')).body.liveCardAvailable,false);
    const disabled=await call('checkout','POST',{...details,idempotencyKey:crypto.randomUUID()},customer,cart);assert.equal(disabled.status,400);assert.equal(await stock(),10);
    assert.equal((await call('admin/checkout-settings','POST',{enabled:true,countries:['GB'],feePence:200,minimumPence:1000,maximumPence:10000},admin)).status,201);
    for(const limits of [{minimumPence:6000,maximumPence:10000},{minimumPence:0,maximumPence:5000}]){await call('admin/checkout-settings','POST',{enabled:true,countries:['GB'],feePence:200,...limits},admin);const blocked=(await call('checkout/quote','POST',{country:'GB',paymentMethod:'sandbox_cod'},customer,cart)).body;assert.equal(blocked.paymentMethods.cod.eligible,false);assert.equal(blocked.canPlace,false);assert.equal((await call('checkout','POST',{...details,idempotencyKey:crypto.randomUUID()},customer,cart)).status,400);assert.equal(await stock(),10);}
    await call('admin/checkout-settings','POST',{enabled:true,countries:['GB'],feePence:200,minimumPence:1000,maximumPence:10000},admin);
    const quote=(await call('checkout/quote','POST',{country:'GB',paymentMethod:'sandbox_cod'},customer,cart)).body;
    assert.equal(quote.totalPence,5400);assert.equal(quote.shippingPence,0);assert.equal(quote.paymentFeePence,200);assert.equal(quote.paymentMethods.cod.eligible,true);
    const discounted=(await call('checkout/quote','POST',{country:'GB',paymentMethod:'sandbox_cod',discountCode:'P10-'+id},customer,cart)).body;assert.equal(discounted.discountPence,520);assert.equal(discounted.totalPence,4880);
    const blocked=(await call('checkout/quote','POST',{country:'US',paymentMethod:'sandbox_cod'},customer,cart)).body;assert.equal(blocked.paymentMethods.cod.eligible,false);assert.equal(blocked.canPlace,false);
    for(const invalid of [{...details,country:'US',deliveryAddress:{...details.deliveryAddress,country:'US'}},{...details,expectedTotalPence:1},{...details,cardNumber:'not-card-data'},{...details,shippingMethod:'missing-service'}])assert.equal((await call('checkout','POST',{...invalid,idempotencyKey:crypto.randomUUID()},customer,cart)).status,400);
    assert.equal(await stock(),10);
    const key=crypto.randomUUID(),requests=await Promise.all([call('checkout','POST',{...details,idempotencyKey:key,expectedTotalPence:quote.totalPence},customer,cart),call('checkout','POST',{...details,idempotencyKey:key,expectedTotalPence:quote.totalPence},customer,cart)]);
    assert.deepEqual(requests.map(r=>r.status),[201,201]);assert.equal(requests[0].body._id,requests[1].body._id);const order=requests[0].body;
    assert.equal(order.paymentMethod,'CASH_ON_DELIVERY');assert.equal(order.paymentStatus,'pending');assert.equal(order.sandbox,true);assert.equal(await stock(),8);
    assert.equal(await db.collection('orders').countDocuments({customerId:profile._id}),1);
    assert.ok((await call('orders','GET',null,customer)).body.some(o=>o._id===order._id));
    const listing=await call('admin/order-management?method=CASH_ON_DELIVERY&q='+encodeURIComponent(order.reference),'GET',null,admin);assert.equal(listing.body.total,1);
    assert.equal((await call('admin/order-management','GET',null,customer)).status,403);
    assert.equal((await call('admin/order-management/'+order._id,'PATCH',{paymentStatus:'paid'},admin)).status,400);
    assert.equal((await call('admin/order-management/'+order._id,'PATCH',{status:'processing'},admin)).status,200);
    assert.equal((await call('admin/order-management/'+order._id,'PATCH',{status:'fulfilled',notes:'Synthetic fulfilment review',trackingReference:'QA-TRACK'},admin)).status,200);
    const customerHistory=(await call('orders','GET',null,customer)).body.find(record=>record._id===order._id);assert.equal(customerHistory.notes,undefined);assert.equal(customerHistory.idempotencyKey,undefined);
    assert.equal((await call('admin/order-management/'+order._id+'/collection','POST',{reference:'QA-COLLECTION'},admin)).body.status,'sandbox_collected');
    assert.equal((await call('admin/order-management/'+order._id,'PATCH',{status:'cancelled'},admin)).status,400);
    const analytics=(await call('admin/analytics?days=30','GET',null,admin)).body;assert.equal(analytics.salesPence,0);assert.equal(analytics.paidOrders,0);
    await bag(1);
    const failed=await call('checkout','POST',{...details,paymentMethod:'sandbox',paymentToken:'sandbox_declined',idempotencyKey:crypto.randomUUID()},customer,cart);assert.equal(failed.status,400);assert.equal(await stock(),8);
    const cod=(await call('checkout','POST',{...details,paymentToken:'sandbox_declined',idempotencyKey:crypto.randomUUID()},customer,cart)).body;assert.ok(cod._id);assert.equal(cod.paymentStatus,'pending');assert.equal(await stock(),7);
    const cancellations=await Promise.all([call('admin/manage/orders/'+cod._id,'PATCH',{status:'cancelled'},admin),call('admin/manage/orders/'+cod._id,'PATCH',{status:'cancelled'},admin)]);assert.deepEqual(cancellations.map(r=>r.status),[200,200]);assert.equal(await stock(),8);
    assert.equal((await call('admin/order-management?from=invalid','GET',null,admin)).status,400);
    console.log('PASS Phase 10: product/inventory API, configurable COD limits/fees/countries, authoritative delivery/discount totals, raw-field rejection, duplicate checkout protection, unpaid COD persistence, inventory deduction, admin/customer history, collection and fulfilment, sandbox revenue exclusion, decline rollback, card-to-COD switching and concurrent cancellation restoration');
  }finally{
    if(productId){await db.collection('products').deleteOne({_id:new m.Types.ObjectId(productId)});await db.collection('inventory_events').deleteMany({productId});}
    for(const id of [shippingId,promotionId].filter(Boolean))for(const collection of ['shipping','promotions'])await db.collection(collection).deleteOne({_id:new m.Types.ObjectId(id)});
    await db.collection('commerce_settings').deleteOne({_id:'checkout'});
    for(const userId of users){for(const collection of ['orders','sessions','otp_challenges','account_carts'])await db.collection(collection).deleteMany({$or:[{customerId:userId},{userId}]});await db.collection('users').deleteOne({_id:new m.Types.ObjectId(userId)});}
    await m.disconnect();
  }
})().catch(e=>{console.error(e.message);process.exitCode=1});
