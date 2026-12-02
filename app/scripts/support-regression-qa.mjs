import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
const baseline=process.argv.includes('--baseline'),errors=[],warnings=[],checks=[];
const browser=await chromium.launch({channel:'chrome'}),ctx=await browser.newContext({viewport:{width:1440,height:1000}}),p=await ctx.newPage();
p.setDefaultTimeout(20000);p.setDefaultNavigationTimeout(90000);
const messages=[{sender:'customer',text:'Synthetic initial enquiry',at:new Date().toISOString()}];let reads=0,sends=0,delayed=false;
await ctx.route(/\/api\/v1\/chat(?:\/|\?|$)/,async route=>{
 const path=new URL(route.request().url()).pathname,method=route.request().method();
 if(method==='POST'&&path.endsWith('/chat'))return route.fulfill({status:201,json:{id:'browser-only-regression',token:'browser-only-fixture-token'}});
 if(method==='POST'&&path.endsWith('/messages')){sends++;messages.push({sender:'customer',text:route.request().postDataJSON().message,at:new Date().toISOString()});return route.fulfill({status:201,json:{ok:true}});}
 reads++;if(delayed)await new Promise(resolve=>setTimeout(resolve,700));
 await route.fulfill({json:{messages:[...messages],staffAvailability:'online'}}).catch(()=>{});
});
p.on('pageerror',e=>errors.push(e.message));p.on('console',e=>{if(e.type()==='error')errors.push(e.text());if(e.type()==='warning')warnings.push(e.text());});
async function open(){await p.getByRole('button',{name:'Open Customer Care',exact:true}).click();await p.getByLabel('Full name',{exact:true}).fill('Synthetic regression test');await p.getByLabel('Country / region',{exact:true}).fill('GB');await p.getByLabel('Email or telephone',{exact:true}).fill('regression@example.invalid');await p.getByLabel('Enquiry message',{exact:true}).fill('Browser test only; intercepted and never sent to staff.');await p.getByRole('button',{name:/Continue to Customer Care/}).click();}
async function close(){await p.getByRole('button',{name:'Close Customer Care',exact:true}).click();await p.getByRole('log',{name:'Customer Care conversation'}).waitFor({state:'hidden'});}
try{
 await p.goto('http://localhost:3000/');await p.locator('main').waitFor();await open();
 if(baseline){await p.waitForTimeout(1000);assert.ok(errors.some(text=>text.includes('destroy is not a function')));console.log('REPRODUCED SupportConversation Promise cleanup warning and destroy-is-not-a-function crash');}
 else{
  await p.getByRole('log',{name:'Customer Care conversation'}).getByText('Synthetic initial enquiry').waitFor();
  await p.getByLabel('Your message',{exact:true}).fill('Synthetic second message');await p.getByRole('button',{name:'Send message',exact:true}).click();await p.getByRole('log').getByText('Synthetic second message').waitFor();assert.equal(sends,1);checks.push('Strict Mode mount, message loading, sending and scroll effect rerun');
  messages.push({sender:'staff',text:'Synthetic staff response',at:new Date().toISOString()});await p.getByRole('log').getByText('Synthetic staff response').waitFor();checks.push('Polling refresh and message auto-scroll');
  await close();const afterClose=reads;await p.waitForTimeout(5300);assert.equal(reads,afterClose);checks.push('Polling stops on close');
  await p.setViewportSize({width:390,height:844});await open();await p.getByRole('log').getByText('Synthetic second message').waitFor();assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);await close();checks.push('Mobile reopen, persisted response display and close');
  delayed=true;await open();await p.getByRole('log').waitFor();await close();await p.waitForTimeout(900);checks.push('Closing while a request is in flight');
  await p.setViewportSize({width:1440,height:1000});await p.goto('http://localhost:3000/#/product/lumiclear-target-serum');await p.reload();await p.locator('main').waitFor();assert.equal(await p.locator('link[rel=preload][as=image]').count(),0);await p.waitForTimeout(6500);
  await p.goto('http://localhost:3000/');await p.reload();await p.locator('.homepage-hero img').first().waitFor();const preload=await p.locator('link[rel=preload][as=image]').evaluateAll(nodes=>nodes.map(n=>({as:n.as,images:n.imageSrcset,sizes:n.imageSizes})));assert.equal(preload.length,1);assert.equal(preload[0].as,'image');assert.equal(preload[0].sizes,'100vw');assert.ok(preload[0].images.includes('hero-still-1-768.webp'));await p.waitForTimeout(6500);checks.push('Correct homepage-only responsive image preload and clean direct product entry');
  assert.deepEqual(errors,[]);assert.deepEqual(warnings.filter(text=>/preload|useEffect|cleanup/i.test(text)),[]);
  console.log('PASS customer chat mount/send/poll/close/reopen, mobile and interrupted requests; route-appropriate preload; no cleanup/runtime or unused-preload warnings');
 }
 const out=fileURLToPath(new URL('../../tmp/support-regression-qa/',import.meta.url));await mkdir(out,{recursive:true});await writeFile(out+(baseline?'baseline':'results')+'.json',JSON.stringify({mode:baseline?'baseline reproduction':'fixed',checks,errors,warnings,storage:'All chat requests intercepted in this browser; no merchant/customer records created'},null,2));
}catch(error){console.error('Chat regression diagnostics:',JSON.stringify({reads,sends,errors,warnings}));throw error;}finally{await browser.close();}
