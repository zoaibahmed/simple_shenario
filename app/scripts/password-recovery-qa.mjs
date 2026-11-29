import {chromium} from 'playwright';
import AxeBuilder from '@axe-core/playwright';
import {createRequire} from 'node:module';
import {createHash,randomUUID} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
const require=createRequire(import.meta.url),m=require('../../backend/node_modules/mongoose'),{resetToken}=require('../../backend/test/reset-mail-helper.cjs');
const base='http://localhost:4001/api/v1';
assert.equal((await fetch(base+'/health').then(r=>r.json())).isolatedTest,true);
await m.connect('mongodb://127.0.0.1:47017/shenario?replicaSet=authqa');
const browser=await chromium.launch({channel:'chrome'}),context=await browser.newContext({viewport:{width:1440,height:1000}}),page=await context.newPage(),errors=[];
page.setDefaultNavigationTimeout(90000);page.setDefaultTimeout(15000);
page.on('pageerror',e=>errors.push(e.message));
page.on('console',e=>{if(e.type()==='error'&&!e.text().includes('400 (Bad Request)'))errors.push(e.text());});
await context.route('http://localhost:4000/api/v1/**',async route=>{const response=await route.fetch({url:route.request().url().replace('http://localhost:4000/api/v1',base)});await route.fulfill({response});});
const email='browser-reset-'+randomUUID()+'@example.invalid',password=randomUUID()+'old',newPassword=randomUUID()+'new';
async function post(url,body){const r=await fetch(base+url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});assert.equal(r.status,201);return r.json();}
async function codeFor(challenge){return (await readFile(fileURLToPath(new URL('../../tmp/auth-test-mail/'+createHash('sha256').update(challenge.challengeId).digest('hex')+'.eml',import.meta.url)),'utf8')).match(/Your verification code is: (\d{6})/)[1];}
try{
  const challenge=await post('/auth/register',{email,password,name:'Synthetic recovery browser QA'});
  const original=await post('/auth/otp/verify',{challengeId:challenge.challengeId,code:await codeFor(challenge)});
  await page.goto('http://localhost:3000/#/account');
  await page.getByRole('link',{name:'Forgot your password?'}).click();
  await page.getByRole('heading',{name:'A fresh start.'}).waitFor();
  await page.getByLabel('Email address',{exact:true}).fill(email);
  await page.getByRole('button',{name:'Send reset link'}).click();
  await page.getByRole('status').filter({hasText:'If this email is registered'}).waitFor();
  const token=await resetToken(m.connection,email);
  assert.equal((await new AxeBuilder({page}).include('.account-recovery').withTags(['wcag2a','wcag2aa']).analyze()).violations.length,0);
  // Reset in a browser with an existing session: success must clear local identity too.
  await page.evaluate(t=>sessionStorage.setItem('shenerio-session',t),original.access_token);
  await page.goto('http://localhost:3000/#/reset-password?token='+token);
  await page.reload();
  await page.getByLabel('New password',{exact:true}).fill(newPassword);
  await page.getByLabel('Confirm new password',{exact:true}).fill(newPassword+'wrong');
  await page.getByRole('button',{name:'Update password'}).click();
  await page.getByRole('alert').filter({hasText:'do not match'}).waitFor();
  for(const width of [1440,768,390]){
    await page.setViewportSize({width,height:900});
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'No page overflow at '+width);
    for(const name of ['New password','Confirm new password']){const field=page.getByLabel(name,{exact:true});await field.scrollIntoViewIfNeeded();assert.ok(await field.isVisible());}
  }
  assert.equal((await new AxeBuilder({page}).include('.account-recovery').withTags(['wcag2a','wcag2aa']).analyze()).violations.length,0);
  await page.getByLabel('Confirm new password',{exact:true}).fill(newPassword);
  await page.getByRole('button',{name:'Update password'}).click();
  await page.getByRole('status').filter({hasText:'Your password has been updated'}).waitFor();
  assert.equal(await page.evaluate(()=>sessionStorage.getItem('shenerio-session')),null);
  assert.equal(new URL(page.url().split('#')[0]).search,'');assert.equal(page.url().includes(token),false);
  await page.getByRole('link',{name:'Return to sign in'}).click();
  await page.getByLabel('Email',{exact:true}).fill(email);
  await page.getByLabel('Password',{exact:true}).fill(newPassword);
  await m.connection.collection('otp_controls').updateMany({},{$set:{nextAllowedAt:new Date(0)}});
  await page.locator('form').getByRole('button',{name:'Sign in',exact:true}).click();
  await page.getByLabel('Verification code',{exact:true}).waitFor();
  const next=await page.evaluate(()=>JSON.parse(sessionStorage.getItem('shenerio-pending-auth')));
  await page.getByLabel('Verification code',{exact:true}).fill(await codeFor(next));
  await page.getByRole('button',{name:'Verify & continue',exact:true}).click();
  await page.getByRole('button',{name:'Sign out',exact:true}).waitFor();
  await page.goto('http://localhost:3000/#/reset-password?token='+token);
  await page.getByLabel('New password',{exact:true}).fill(newPassword);
  await page.getByLabel('Confirm new password',{exact:true}).fill(newPassword);
  await page.getByRole('button',{name:'Update password'}).click();
  await page.getByRole('alert').filter({hasText:'invalid or expired'}).waitFor();
  await page.getByRole('link',{name:'Request a new reset link'}).click();
  await page.getByRole('heading',{name:'A fresh start.'}).waitFor();
  assert.deepEqual(errors,[]);
  console.log('PASS browser: dedicated recovery link, delivered reset email, mismatch feedback, reset success, local session cleanup, token removal, new-password OTP login, reused-link recovery, 1440/768/390 layouts, scoped WCAG A/AA checks and no unexpected browser errors');
}finally{
  const user=await m.connection.collection('users').findOne({email});
  if(user){for(const c of ['sessions','otp_challenges','password_resets'])await m.connection.collection(c).deleteMany({userId:String(user._id)});await m.connection.collection('users').deleteOne({_id:user._id});}
  await m.connection.collection('mail_outbox').deleteMany({to:email});
  await context.close();await browser.close();await m.disconnect();
}
