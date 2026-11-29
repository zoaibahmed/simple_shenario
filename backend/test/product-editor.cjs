const assert=require('node:assert/strict'),crypto=require('node:crypto'),m=require('mongoose'),bcrypt=require('bcrypt'),auth=require('./verified-auth-helper.cjs');
const base=auth.base();
async function call(path,method='GET',body,token){await auth.prepare(path,body);const r=await fetch(base+'/'+path,{method,headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:body?JSON.stringify(body):undefined});return auth.finish(path,{status:r.status,body:await r.json()});}
(async()=>{
 assert.ok(process.env.MONGODB_URI?.startsWith('mongodb://127.0.0.1'));assert.equal((await fetch(base+'/health').then(r=>r.json())).isolatedTest,true);await m.connect(process.env.MONGODB_URI);const db=m.connection,run=crypto.randomUUID(),email='product-editor-'+run+'@example.invalid',password='Synthetic product test '+run;let id,ownerId,customerId,orderId;
 try{
  ownerId=(await db.collection('users').insertOne({name:'Synthetic product editor',email,password:await bcrypt.hash(password,12),role:'SUPER_ADMIN',createdAt:new Date()})).insertedId;
  const token=(await call('auth/login','POST',{email,password})).body.access_token;assert.ok(token);
  const customer=(await call('auth/register','POST',{name:'Synthetic customer',email:'product-customer-'+run+'@example.invalid',password})).body.access_token;customerId=(await call('users/me','GET',null,customer)).body._id;
  const details={name:'Synthetic product editor fixture',sku:'PE-'+run,slug:'pe-'+run,pricePence:2600,image:'/assets/serum-main.jpeg',status:'published',stock:7};
  assert.equal((await call('admin/products','POST',details,customer)).status,403);
  const created=await call('admin/products','POST',details,token);assert.equal(created.status,201);id=created.body._id;assert.equal(created.body.stock,7);assert.equal(await db.collection('inventory_events').countDocuments({productId:id,delta:7}),1);
  const stock=async()=> (await db.collection('products').findOne({_id:new m.Types.ObjectId(id)})).stock;
  assert.equal((await call('admin/products/'+id,'PATCH',{stock:8},token)).status,400);
  assert.equal((await call('admin/products/'+id,'PATCH',{stock:8,expectedStock:7},token)).status,400);
  assert.equal((await call('admin/products/'+id,'PATCH',{stock:8,expectedStock:7,stockReason:'Synthetic stock count',image:'https://example.invalid/photo.jpg'},token)).status,200);assert.equal(await stock(),8);
  for(const value of [-1,1.5,'4'])assert.equal((await call('admin/products/'+id,'PATCH',{stock:value,expectedStock:8,stockReason:'Invalid test'},token)).status,400);
  assert.equal((await call('admin/products/'+id,'PATCH',{name:'',stock:0,expectedStock:8,stockReason:'Should not apply'},token)).status,400);assert.equal(await stock(),8);
  assert.equal((await call('admin/products/'+id,'PATCH',{stock:9,expectedStock:7,stockReason:'Stale test',name:'Must not overwrite'},token)).status,409);assert.equal(await stock(),8);assert.equal((await db.collection('products').findOne({_id:new m.Types.ObjectId(id)})).name,details.name);
  const results=await Promise.all([5,6].map(stock=>call('admin/products/'+id,'PATCH',{stock,expectedStock:8,stockReason:'Synthetic concurrent count'},token)));assert.deepEqual(results.map(r=>r.status).sort(),[200,409]);const counted=await stock();assert.ok([5,6].includes(counted));
  await db.collection('products').updateOne({_id:new m.Types.ObjectId(id)},{$set:{reserved:2}});assert.equal((await call('admin/products/'+id,'PATCH',{stock:1,expectedStock:counted,stockReason:'Reserved test'},token)).status,400);assert.equal((await call('admin/products/'+id,'DELETE',undefined,token)).status,400);
  await db.collection('products').updateOne({_id:new m.Types.ObjectId(id)},{$set:{reserved:0}});
  assert.equal((await call('admin/products/'+id,'PATCH',{stock:0,expectedStock:counted,stockReason:'Synthetic sold-out state'},token)).status,200);assert.equal(await stock(),0);
  assert.equal((await call('admin/products/'+id,'PATCH',{image:'javascript:alert(1)'},token)).status,400);
  assert.equal((await call('admin/products/'+id,'DELETE',undefined,customer)).status,403);
  orderId=(await db.collection('orders').insertOne({reference:'SYNTHETIC-RECORD',customerId,idempotencyKey:run,sandbox:true,createdAt:new Date(),lines:[{productId:id,name:details.name,qty:1,pricePence:2600}]})).insertedId;
  assert.equal((await call('admin/products/'+id,'DELETE',undefined,token)).status,200);assert.equal((await call('admin/products/'+id,'DELETE',undefined,token)).status,200);
  assert.equal((await call('products/'+id)).status,404);assert.equal((await call('admin/products?q='+encodeURIComponent(details.sku),'GET',undefined,token)).body.total,0);assert.equal((await call('admin/products/'+id,'PATCH',{name:'Restore attempt'},token)).status,404);assert.equal((await call('admin/products/'+id+'/stock','POST',{delta:1,reason:'Deleted product'},token)).status,400);
  assert.ok(await db.collection('products').findOne({_id:new m.Types.ObjectId(id),deletedAt:{$exists:true}}));assert.ok(await db.collection('orders').findOne({_id:orderId}));assert.equal(await db.collection('audit_logs').countDocuments({recordId:id,action:'product_deleted'}),1);
  console.log('PASS product creation with opening stock, edit/zero stock, inventory history, stock reasons, reserved-stock rules, stale/concurrent edit protection, image links, permissions, idempotent deletion and preserved order records');
 }finally{if(id){await db.collection('products').deleteOne({_id:new m.Types.ObjectId(id)});await db.collection('inventory_events').deleteMany({productId:id});await db.collection('audit_logs').deleteMany({recordId:id});}if(orderId)await db.collection('orders').deleteOne({_id:orderId});for(const uid of [ownerId,customerId].filter(Boolean)){await db.collection('users').deleteOne({_id:new m.Types.ObjectId(String(uid))});await db.collection('sessions').deleteMany({userId:String(uid)});}await m.disconnect();}
})().catch(e=>{console.error(e.message);process.exitCode=1});
