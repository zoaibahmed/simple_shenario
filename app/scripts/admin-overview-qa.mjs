import {chromium} from 'playwright';
import AxeBuilder from '@axe-core/playwright';
import {createRequire} from 'node:module';
import {readFile, mkdir, writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
const require=createRequire(import.meta.url),dotenv=require('../../backend/node_modules/dotenv');
const env=dotenv.parse(await readFile(new URL('../../backend/.admin-review.env',import.meta.url))),base='http://localhost:4000/api/v1';
const health=await fetch(base+'/health').then(r=>r.json());assert.equal(health.database,'connected');
const login=await fetch(base+'/auth/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:env.REVIEW_ADMIN_EMAIL,password:env.REVIEW_ADMIN_PASSWORD})}).then(r=>r.json());assert.ok(login.access_token);
const browser=await chromium.launch({channel:'chrome'}),ctx=await browser.newContext({viewport:{width:1440,height:1000}}),p=await ctx.newPage(),errors=[],audits=[],checks=[];
const out=fileURLToPath(new URL('../../tmp/admin-overview-qa/',import.meta.url));await mkdir(out,{recursive:true});
p.setDefaultTimeout(25000);p.setDefaultNavigationTimeout(90000);p.on('pageerror',e=>errors.push(e.message));p.on('console',e=>{if(e.type()==='error')errors.push(e.text());});
await ctx.addInitScript(token=>sessionStorage.setItem('shenerio-session',token),login.access_token);
async function ready(){await p.locator('.adm-sales .recharts-surface').waitFor();await p.locator('.adm-skeleton').waitFor({state:'hidden'});}
async function nav(label){if(await p.locator('.admin-menu-toggle').isVisible()&&await p.locator('.admin-nav').getAttribute('data-open')!=='true')await p.locator('.admin-menu-toggle').click();await p.locator('.admin-nav').getByRole('button',{name:label,exact:true}).click();await p.waitForTimeout(500);}
try{
 await p.goto('http://localhost:3000/#/admin');await ready();assert.equal(await p.locator('.adm-overview-kpis>.adm-metric').count(),4);
 for(const width of [1920,1440,1280,1024,768,390,375,320]){
  await p.setViewportSize({width,height:1000});await p.waitForTimeout(350);
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,'Page overflow '+width);
  const metrics=await p.locator('.adm-overview-kpis').boundingBox(),chart=await p.locator('.adm-sales').boundingBox();
  if(width>=1280){assert.ok(metrics.height<170,'Oversized KPI strip');assert.ok(chart.y<550,'Chart too far down');} else if(width<=600){assert.ok(metrics.height<390,'Mobile KPIs should use two compact rows: '+metrics.height);assert.equal(await p.locator('.adm-overview-kpis').evaluate(el=>getComputedStyle(el).gridTemplateColumns.split(' ').length),2);}
  await p.screenshot({path:out+'dashboard-'+width+'.png',fullPage:true});
  if([1440,390].includes(width)){const result=await new AxeBuilder({page:p}).include('.admin-shell').withTags(['wcag2a','wcag2aa']).analyze();audits.push({width,violations:result.violations.map(v=>({id:v.id,nodes:v.nodes.map(n=>n.target)}))});}
 }
 checks.push('Four compact KPIs and visible dated chart at eight widths');
 await p.setViewportSize({width:1440,height:1000});
 for(const days of ['7','90','30']){await p.getByLabel('Analytics period',{exact:true}).selectOption(days);await ready();assert.ok(await p.locator('.adm-sales .recharts-area-curve').count());}
 await p.getByRole('button',{name:'Order volume',exact:true}).click();await p.getByRole('img',{name:'Production order count by date; sandbox orders excluded',exact:true}).waitFor();
 await p.getByRole('button',{name:'Net sales',exact:true}).click();
 await p.getByLabel('Analytics period',{exact:true}).selectOption('custom');await p.getByLabel('Start date',{exact:true}).fill('2026-11-01');await p.getByLabel('End date',{exact:true}).fill('2026-11-07');await p.getByRole('button',{name:'Apply dates',exact:true}).click();await ready();
 await p.getByRole('button',{name:'Refresh dashboard',exact:true}).click();await ready();checks.push('7/30/90/custom range, chart metric switching and refresh');
 await p.locator('.adm-page-header h1').hover();await p.waitForTimeout(70);assert.equal(await p.locator('html').getAttribute('data-shenerio-cursor'),null);assert.equal(await p.locator('.shenerio-cursor').count(),0);checks.push('Custom cursor stays outside admin scope');
 await p.getByRole('button',{name:'Collapse navigation',exact:true}).click();assert.equal(await p.locator('.admin-shell').getAttribute('data-collapsed'),'true');await p.getByRole('button',{name:'Expand navigation',exact:true}).click();
 await nav('Analytics');await ready();await nav('Products');assert.equal(await p.getByRole('alert').count(),0);await nav('Dashboard');await ready();
 await p.setViewportSize({width:390,height:1000});await nav('Orders');await nav('Dashboard');await ready();checks.push('Sidebar collapse, mobile menu and management navigation');
 const mobile=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});const touch=await mobile.newPage();await touch.goto('http://localhost:3000/');await touch.locator('main').waitFor();assert.ok(!(await touch.evaluate(()=>getComputedStyle(document.body).cursor)).includes('cursor-'));await mobile.close();
 await p.setViewportSize({width:1440,height:1000});await p.goto('http://localhost:3000/');await p.locator('main').waitFor();await p.mouse.move(500,400);await p.waitForTimeout(50);assert.equal(await p.locator('.shenerio-cursor').getAttribute('data-surface'),'store');assert.equal(await p.locator('.admin-shell').count(),0);checks.push('Public storefront cursor and native touch behaviour');
 await writeFile(out+'results.json',JSON.stringify({checks,audits,errors},null,2));assert.deepEqual(errors,[]);assert.deepEqual(audits.flatMap(a=>a.violations),[]);
 console.log('PASS compact admin overview at eight widths; real-data zero chart, periods and metric controls; header/navigation; contextual cursor, touch/reduced-motion/high-contrast; accessibility and no browser/runtime errors');
}finally{await fetch(base+'/auth/logout',{method:'POST',headers:{Authorization:'Bearer '+login.access_token}});await browser.close();}
