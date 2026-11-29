const assert=require('node:assert/strict'),crypto=require('node:crypto'),fs=require('node:fs'),path=require('node:path'),m=require('mongoose');
const {resetToken}=require('./reset-mail-helper.cjs');
const base=process.env.QA_API_URL||'http://localhost:4001/api/v1';
const hash=value=>crypto.createHash('sha256').update(value).digest('hex');
async function call(url,body,token){const r=await fetch(base+url,{method:body?'POST':'GET',headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:body?JSON.stringify(body):undefined});return{status:r.status,body:await r.json()};}
(async()=>{
  assert.ok(process.env.MONGODB_URI?.startsWith('mongodb://127.0.0.1'));
  assert.equal((await call('/health')).body.isolatedTest,true);
  await m.connect(process.env.MONGODB_URI);
  const email='reset-'+crypto.randomUUID()+'@example.invalid', password=crypto.randomBytes(20).toString('hex'),newPassword=crypto.randomBytes(20).toString('hex');
  const db=m.connection;
  let userId;
  try{
    const register=await call('/auth/register',{email,password,name:'Synthetic password reset QA'});
    assert.equal(register.status,201);
    const code=fs.readFileSync(path.resolve(__dirname,'../../tmp/auth-test-mail',hash(register.body.challengeId)+'.eml'),'utf8').match(/Your verification code is: (\d{6})/)[1];
    const verified=await call('/auth/otp/verify',{challengeId:register.body.challengeId,code});assert.equal(verified.status,201);
    const token=verified.body.access_token;
    const user=await db.collection('users').findOne({email});userId=String(user._id);
    const requests=await Promise.all([call('/auth/password-reset/request',{email:email.toUpperCase()}),call('/auth/password-reset/request',{email})]);
    const request=requests[0];assert.equal(request.status,201);assert.deepEqual(requests[1],request);
    const unknown=await call('/auth/password-reset/request',{email:'unknown-'+crypto.randomUUID()+'@example.invalid'});assert.deepEqual(unknown,request);
    const first=await resetToken(db,email);
    const delivered=await db.collection('mail_outbox').findOne({to:email,type:'password_reset'});
    assert.equal(delivered.token,undefined);assert.equal(delivered.payload,undefined);assert.ok(delivered.sentAt);
    const record=await db.collection('password_resets').findOne({userId,used:false});assert.equal(record.tokenHash,hash(first));assert.equal(record.token,undefined);
    assert.deepEqual(await call('/auth/password-reset/request',{email}),request);
    assert.equal(await db.collection('mail_outbox').countDocuments({to:email,type:'password_reset'}),1);
    assert.equal((await call('/auth/password-reset/request',{email:'invalid'})).status,400);
    assert.equal((await call('/auth/password-reset/confirm',{token:first,password:'short'})).status,400);
    assert.equal((await call('/auth/password-reset/confirm',{token:crypto.randomBytes(32).toString('hex'),password:newPassword})).status,400);
    // A newer request supersedes the first, without waiting through the cooldown in QA.
    await db.collection('password_reset_controls').updateMany({},{$set:{nextAllowedAt:new Date(0)}});
    await call('/auth/password-reset/request',{email});const second=await resetToken(db,email);
    assert.notEqual(first,second);
    assert.equal((await call('/auth/password-reset/confirm',{token:first,password:newPassword})).status,400);
    await db.collection('password_resets').updateOne({tokenHash:hash(second)},{$set:{expiresAt:new Date(0)}});
    assert.equal((await call('/auth/password-reset/confirm',{token:second,password:newPassword})).status,400);
    await db.collection('password_reset_controls').updateMany({},{$set:{nextAllowedAt:new Date(0)}});
    await call('/auth/password-reset/request',{email});const third=await resetToken(db,email);
    const pending=await db.collection('otp_challenges').insertOne({userId,status:'sent',tokenHash:hash(crypto.randomUUID())});
    const results=await Promise.all([call('/auth/password-reset/confirm',{token:third,password:newPassword}),call('/auth/password-reset/confirm',{token:third,password:newPassword})]);
    assert.deepEqual(results.map(r=>r.status).sort(),[201,400]);
    assert.equal((await call('/users/me',null,token)).status,401);
    assert.equal(await db.collection('sessions').countDocuments({userId}),0);
    assert.equal((await db.collection('otp_challenges').findOne({_id:pending.insertedId})).status,'cancelled');
    assert.equal((await call('/auth/login',{email,password})).status,401);
    await db.collection('otp_controls').updateMany({},{$set:{nextAllowedAt:new Date(0)}});
    const login=await call('/auth/login',{email,password:newPassword});assert.equal(login.status,201);assert.ok(login.body.challengeId);assert.equal(login.body.access_token,undefined);
    // Verify bounded SMTP retries and that queued capabilities are encrypted.
    require('dotenv').config({quiet:true});
    const {PasswordRecoveryService}=require('../dist/auth/password-recovery.service');
    const workerDb=await m.createConnection(process.env.MONGODB_URI,{dbName:'recovery_worker_qa'}).asPromise();
    try {
    await workerDb.collection('users').insertOne(user);
    let deliveries=0;
    const recovery=new PasswordRecoveryService(workerDb,{assertConfigured(){},async sendPasswordReset(){deliveries++;throw Error('Synthetic transport failure');}});
    await workerDb.collection('password_reset_controls').updateMany({},{$set:{nextAllowedAt:new Date(0)}});
    await recovery.request(email);await new Promise(r=>setTimeout(r,100));await recovery.drain();
    let job=await workerDb.collection('mail_outbox').findOne({to:email,status:'retry'});assert.ok(job);assert.equal(job.token,undefined);assert.ok(job.payload.data);assert.equal(job.payload.data.includes(third),false);
    for(let i=0;i<2;i++){await workerDb.collection('mail_outbox').updateOne({_id:job._id},{$set:{nextAttemptAt:new Date(0)}});await recovery.drain();}
    job=await workerDb.collection('mail_outbox').findOne({_id:job._id});assert.equal(job.status,'failed');assert.equal(job.payload,undefined);assert.equal(deliveries,3);
    const unavailable=new PasswordRecoveryService(workerDb,{assertConfigured(){throw Error('Not configured');}});
    for(const address of [email,'missing@example.invalid'])await assert.rejects(()=>unavailable.request(address),e=>e.getStatus()===503);
    } finally {await workerDb.dropDatabase();await workerDb.close();}
    console.log('PASS recovery: delivered email link, private tokens, generic responses, cooldown, validation, supersession, expiry, one-time concurrency, session/OTP invalidation, new-password OTP, bounded delivery retries and configuration failures');
  }finally{
    if(userId){for(const c of ['sessions','otp_challenges','password_resets'])await db.collection(c).deleteMany({userId});await db.collection('users').deleteOne({_id:new m.Types.ObjectId(userId)});}
    await db.collection('mail_outbox').deleteMany({to:email});await m.disconnect();
  }
})().catch(e=>{console.error(e.message);process.exitCode=1});
