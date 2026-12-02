import {chromium} from 'playwright';
import AxeBuilder from '@axe-core/playwright';
import {createRequire} from 'node:module';
import {randomUUID} from 'node:crypto';
import {mkdir, writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
const require = createRequire(import.meta.url), m = require('../../backend/node_modules/mongoose'), bcrypt = require('../../backend/node_modules/bcrypt'), auth = require('../../backend/test/verified-auth-helper.cjs');
const base = 'http://localhost:4001/api/v1', uri = 'mongodb://127.0.0.1:47017/shenario?replicaSet=authqa';
assert.equal((await fetch(base + '/health').then(r => r.json())).isolatedTest, true);
process.env.MONGODB_URI = uri;
await m.connect(uri);
const db = m.connection, run = randomUUID(), name = 'Synthetic refinement ' + run.slice(0, 6), password = 'Synthetic secure review ' + run, email = 'refine-' + run + '@example.invalid';
const out = fileURLToPath(new URL('../../tmp/admin-refinement/after/', import.meta.url));
await mkdir(out, {recursive: true});
async function call(path, method = 'GET', body, token, cart) {
  await auth.prepare(path, body);
  const r = await fetch(base + '/' + path, {method, headers: {'Content-Type': 'application/json', ...(token ? {Authorization: 'Bearer ' + token} : {}), ...(cart ? {'x-cart-token': cart} : {})}, body: body ? JSON.stringify(body) : undefined});
  return auth.finish(path, {status: r.status, body: await r.json()});
}
await db.collection('users').insertOne({name, email, password: await bcrypt.hash(password, 12), role: 'SUPER_ADMIN', createdAt: new Date()});
const admin = (await call('auth/login', 'POST', {email, password})).body.access_token;
assert.ok(admin);
const browser = await chromium.launch({channel: 'chrome'}), ctx = await browser.newContext({viewport: {width: 1440, height: 1050}, timezoneId: 'Asia/Karachi'}), p = await ctx.newPage();
const errors = [], audits = [], responsive = [], checks = [];
p.setDefaultTimeout(25000); p.setDefaultNavigationTimeout(90000);
p.on('pageerror', e => errors.push(e.message));
p.on('console', e => {if (e.type() === 'error') errors.push(e.text());});
await ctx.addInitScript(target => {const original = window.fetch.bind(window); window.fetch = (input, init) => original(typeof input === 'string' && input.startsWith('http://localhost:4000/api/v1') ? input.replace('http://localhost:4000/api/v1', target) : input, init);}, base);
await ctx.addInitScript(token => sessionStorage.setItem('shenerio-session', token), admin);
async function nav(label) {
  if (await p.locator('.admin-menu-toggle').isVisible() && await p.locator('.admin-nav').getAttribute('data-open') !== 'true') await p.locator('.admin-menu-toggle').click();
  await p.locator('.admin-nav').getByRole('button', {name: label, exact: true}).click(); await p.waitForTimeout(700);
}
async function audit(selector, label) {const result = await new AxeBuilder({page: p}).include(selector).withTags(['wcag2a','wcag2aa']).analyze(); audits.push({label, violations: result.violations.map(v => ({id: v.id, impact: v.impact, nodes: v.nodes.map(n => n.target)}))});}
async function shot(label) {await p.evaluate(() => window.scrollTo({top: 0, behavior: 'instant'})); await p.waitForTimeout(150); await p.screenshot({path: out + label + '.png', fullPage: true});}
async function save() {const response = p.waitForResponse(r => r.url().includes('/admin/manage/') && ['POST','PATCH'].includes(r.request().method())); await p.getByRole('button', {name: 'Save changes', exact: true}).click(); assert.ok([200,201].includes((await response).status())); await p.getByText('Changes saved.', {exact: true}).waitFor();}
async function fill(label, value) {await p.getByLabel(label, {exact: true}).fill(value);}
try {
  await p.goto('http://localhost:3000/#/admin'); await p.locator('.admin-shell main h1').waitFor();
  assert.equal(await p.getByText('Development workspace', {exact: true}).count(), 0);
  assert.equal(await p.getByText('Private development', {exact: true}).count(), 0);
  await nav('Promotions'); await p.getByRole('button', {name: 'Create promotion', exact: true}).click();
  await fill('Promotion name', name + ' offer'); await fill('Discount code', 'PRIVATE-' + run.slice(0,6)); await fill('Discount (%)', '100');
  await p.getByText('This gives a full merchandise discount. Choose 10 for a 10% offer.', {exact: true}).waitFor();
  await fill('Minimum spend (GBP)', '10'); await fill('Starts', '20026-11-29T19:37'); await fill('Ends', '2027-02-01T01:00'); await fill('Popup message', 'Synthetic private draft, not a live offer.');
  await p.getByRole('button', {name: 'Save changes', exact: true}).click();
  await p.getByText('Enter a valid date and time with a four-digit year, for example 2026.', {exact: true}).waitFor();
  assert.equal(await p.getByText('Invalid time value', {exact: true}).count(), 0);
  await fill('Starts', '2026-11-29T19:37'); await fill('Ends', '2026-11-28T19:37'); await p.getByRole('button', {name: 'Save changes', exact: true}).click();
  await p.getByText('Choose an end date after the start date.', {exact: true}).waitFor();
  await fill('Ends', '2027-02-01T01:00'); await fill('Discount (%)', '10'); await shot('promotion-form-1440'); await audit('.admin-shell','Promotion form'); await save();
  const offer = await db.collection('promotions').findOne({name: name + ' offer'});
  assert.equal(offer.discountPercent, 10); assert.equal(offer.minimumPence, 1000); assert.equal(offer.status, 'draft'); assert.equal(offer.startsAt.toISOString(), '2026-11-29T14:37:00.000Z');
  await p.locator('.adm-domain-card').filter({hasText: name + ' offer'}).getByRole('button', {name: /Edit promotion/}).click();
  assert.equal(await p.getByLabel('Starts', {exact: true}).inputValue(), '2026-11-29T19:37'); await p.setViewportSize({width: 390,height: 950}); await shot('promotion-form-390');
  assert.equal(await p.evaluate(() => document.documentElement.scrollWidth > innerWidth), false); await audit('.admin-shell', 'Promotion form mobile');
  await p.setViewportSize({width: 1440,height: 1050}); await p.getByRole('button', {name: 'Cancel',exact: true}).click();
  checks.push('Five-digit year/range validation, full-discount warning, correct GBP/date persistence and re-open'); console.log('PASS promotion validation and form');
  await nav('Shipping'); await p.getByRole('button', {name: 'Add delivery service',exact: true}).click(); await fill('Delivery service',name + ' delivery');
  await p.getByLabel('United Kingdom',{exact:true}).check(); await p.getByLabel('South Korea',{exact:true}).check(); await fill('Delivery charge (GBP)','5'); await fill('Free delivery threshold (GBP)','50');
  await audit('.admin-shell','Shipping form'); await shot('shipping-form-1440'); await save(); assert.equal((await db.collection('shipping').findOne({name:name+' delivery'})).amountPence,500);
  await nav('Announcements'); await p.getByRole('button',{name:'Add announcement',exact:true}).click();
  for (const [label,value] of [['Internal name',name+' notice'],['Announcement','Synthetic announcement layout, private draft.'],['Destination link','/shop'],['Display order','2']]) await fill(label,value);
  await save(); checks.push('Shipping/country/rates and announcement forms');
  for (const item of [{page:'Reviews',action:'Add reviewed experience',kind:'reviews'}, {page:'Customer media',action:'Add customer media',kind:'media'}, {page:'Before & After',action:'Add comparison',kind:'comparisons'}]) {
    await nav(item.page); await p.getByRole('button',{name:item.action,exact:true}).click(); await fill('Customer attribution',name+' '+item.kind); await p.getByLabel('Related product',{exact:true}).selectOption('serum');
    if(item.kind==='reviews') await fill('Customer words','Synthetic moderation fixture only. Not a real customer review.');
    if(item.kind==='media') await fill('Photograph URL','/assets/serum-main.jpeg');
    if(item.kind==='comparisons') {await fill('Before photograph URL','/assets/serum-main.jpeg'); await fill('After photograph URL','/assets/cream-main.jpeg'); await fill('Original routine context','Synthetic product-image layout fixture, not customer results.');}
    await p.getByLabel('Publication status',{exact:true}).selectOption('approved'); await p.getByRole('button',{name:'Save changes',exact:true}).click(); await p.getByText('Add the publication permission reference.',{exact:true}).waitFor();
    await p.getByLabel('Publication status',{exact:true}).selectOption('draft'); await audit('.admin-shell',item.page+' editor'); await shot(item.kind+'-form-1440'); await save(); assert.equal((await db.collection(item.kind).findOne({name:name+' '+item.kind})).status,'draft');
  }
  checks.push('Review, photograph and comparison editors preserve permission/evidence gates'); console.log('PASS delivery, announcements and content forms');
  await nav('System settings'); await p.getByRole('button',{name:'Edit COD settings',exact:true}).click(); await p.getByLabel('Enable sandbox Cash on Delivery',{exact:true}).check(); await p.getByLabel('United Kingdom',{exact:true}).check();
  for(const [label,value] of [['COD fee (GBP)','2'],['Minimum order value (GBP)','10'],['Maximum order value (GBP, optional)','100']]) await fill(label,value);
  await audit('.adm-payment-drawer','Payment settings drawer'); await p.getByRole('button',{name:'Save checkout preferences',exact:true}).click(); await p.getByRole('button',{name:'Enable sandbox COD',exact:true}).click(); await p.getByText('Checkout preferences saved. Live payments remain inactive.',{exact:true}).waitFor();
  assert.equal((await call('checkout/options')).body.cashOnDelivery.enabled,true);
  await p.getByRole('button',{name:'Add preference',exact:true}).click(); await fill('Setting name',name+' preference'); await fill('Setting value','Synthetic private review value, no credentials.'); await save(); checks.push('Payment drawer/confirmation and preferences editor');
  await nav('Staff & permissions'); await p.getByRole('button',{name:'Add staff member',exact:true}).click(); await p.getByRole('button',{name:'Create staff account',exact:true}).click(); await p.getByText('Enter the staff member’s name, up to 120 characters.',{exact:true}).waitFor();
  const staffEmail='team-'+run+'@example.invalid'; await fill('Full name',name+' staff'); await fill('Email address',staffEmail); await fill('Temporary password',password); await p.getByLabel('Role',{exact:true}).selectOption('ADMIN'); await audit('.adm-staff-drawer','Staff form'); await shot('staff-form-1440');
  await p.getByRole('button',{name:'Create staff account',exact:true}).click(); await p.getByText('Staff account created. Share its credentials securely.',{exact:true}).waitFor(); assert.equal((await db.collection('users').findOne({email:staffEmail})).role,'ADMIN');
  await p.getByLabel('Role for '+staffEmail,{exact:true}).selectOption('CONTENT_MANAGER'); await p.getByRole('button',{name:'Update permissions',exact:true}).click(); await p.getByText('Staff permissions updated. Existing sessions were signed out.',{exact:true}).waitFor(); assert.equal((await db.collection('users').findOne({email:staffEmail})).role,'CONTENT_MANAGER');
  await nav('Audit logs'); await p.getByRole('textbox',{name:'Search records',exact:true}).fill(name); await p.waitForTimeout(600); await p.getByRole('combobox',{name:'Filter activity by area',exact:true}).selectOption('staff'); await p.waitForTimeout(600);
  assert.ok(await p.locator('.adm-audit-event').count()); await p.locator('.adm-audit-event').first().click(); await p.locator('.adm-record-drawer').getByText(name,{exact:true}).waitFor(); await audit('.adm-record-drawer','Audit drawer'); await p.keyboard.press('Escape');
  checks.push('Staff create/permission change and named searchable audit history'); console.log('PASS payments, staff and audit workflows');
  const serum=await db.collection('products').findOne({legacyId:'serum'}); await call('admin/products/'+serum._id+'/stock','POST',{delta:8,reason:'Synthetic browser inventory fixture'},admin); await nav('Inventory');
  const stockRow=p.getByRole('row').filter({has:p.getByText('Lumiclear Target Serum',{exact:true})}); await stockRow.getByRole('button',{name:'Adjust stock',exact:true}).click(); await fill('Quantity','2'); await fill('Reason for adjustment','Synthetic stock drawer verification'); await audit('.adm-stock-drawer','Stock drawer');
  await p.getByRole('button',{name:'Apply adjustment',exact:true}).click(); await p.getByText('Stock adjusted.',{exact:true}).waitFor(); assert.equal((await db.collection('products').findOne({_id:serum._id})).stock,serum.stock + 10);
  await stockRow.getByRole('button',{name:'History',exact:true}).click(); await p.getByText('Synthetic stock drawer verification',{exact:true}).first().waitFor(); await p.keyboard.press('Escape'); await p.getByLabel('Filter products by stock',{exact:true}).selectOption('out_of_stock'); await p.waitForTimeout(600); assert.equal(await p.getByText('Lumiclear Target Serum',{exact:true}).count(),0); await p.getByLabel('Filter products by stock',{exact:true}).selectOption('');
  checks.push('Stock adjustment/history drawers and server stock filters');
  const customer=(await call('auth/register','POST',{name:name+' customer',email:'customer-'+run+'@example.invalid',password})).body.access_token, cart=(await call('carts','POST',{})).body.token;
  await call('cart/items','POST',{productId:String(serum._id),qty:1},null,cart); await call('cart/claim','POST',{},customer,cart);
  assert.equal((await call('checkout','POST',{email:'customer-'+run+'@example.invalid',address:'Synthetic development address',country:'GB',idempotencyKey:run,paymentMethod:'sandbox',paymentToken:'sandbox_success'},customer,cart)).status,201);
  await call('contact','POST',{name:name+' enquiry',email:'customer-'+run+'@example.invalid',subject:'Synthetic refinement enquiry',message:'Synthetic support fixture only.'});
  await call('chat','POST',{name:name+' conversation',contact:'customer-'+run+'@example.invalid',country:'GB',message:'Synthetic conversation fixture only.'});
  await call('newsletter','POST',{email:'subscriber-'+run+'@example.invalid',consent:true});
  await nav('Contact enquiries'); await p.locator('.adm-conversation-list').getByRole('button').filter({hasText:name+' enquiry'}).click(); await p.getByRole('button',{name:'Mark resolved',exact:true}).click(); await p.getByText('Enquiry status updated.',{exact:true}).waitFor();
  await nav('Live chat'); await p.locator('.adm-conversation-list').getByRole('button').filter({hasText:name+' conversation'}).click(); await fill('Reply to customer','Synthetic staff response for development testing.'); await p.getByRole('button',{name:'Send reply',exact:true}).click(); await p.getByText('Reply sent.',{exact:true}).waitFor(); checks.push('Enquiry resolution and persisted support reply');
  const pages=['Dashboard','Products','Inventory','Orders','Customers','Promotions','Contact enquiries','Live chat','Newsletter','Reviews','Customer media','Before & After','Announcements','Analytics','Shipping','System settings','Staff & permissions','Audit logs'];
  for(const label of pages) {console.log('Reviewing '+label); await nav(label); await p.locator('.adm-loading').waitFor({state:'hidden'}).catch(()=>{}); assert.equal(await p.getByRole('alert').count(),0,label+' error'); await audit('.admin-shell',label); await shot(label.toLowerCase().replace(/[^a-z]+/g,'-')+'-1440');}
  for(const width of [1440,1280,1024,768,390,375]) {console.log('Checking all pages at '+width); await p.setViewportSize({width,height:1000}); for(const label of pages) {await nav(label); assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,label+' overflow '+width); responsive.push({label,width});} if(width===390) {await nav('Dashboard'); await shot('dashboard-390'); await audit('.admin-shell','Dashboard mobile'); await nav('Staff & permissions'); await shot('staff-390'); await nav('Audit logs'); await shot('audit-390');}}
  await p.emulateMedia({reducedMotion:'reduce'}); await nav('Promotions'); await p.locator('.adm-domain-card').filter({hasText:name+' offer'}).getByRole('button',{name:/Edit promotion/}).click(); assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false); await p.getByRole('button',{name:'Cancel',exact:true}).click();
  checks.push('Reduced-motion editing and navigation'); await writeFile(out+'results.json',JSON.stringify({dataset:'isolated synthetic development fixtures',checks,audits,responsive,errors},null,2)); assert.deepEqual(errors,[]); assert.deepEqual(audits.flatMap(a=>a.violations.map(v=>a.label+': '+v.id)),[]);
  console.log('PASS all admin forms/workflows, 18 screens at six widths, accessibility and no unexpected console/runtime errors');
} catch(error) {await shot('failure');console.error('Browser field labels:',await p.locator('label').allTextContents());console.error('Runtime findings:',errors);throw error;} finally {await call('auth/logout','POST',{},admin); await browser.close(); await m.disconnect();}
