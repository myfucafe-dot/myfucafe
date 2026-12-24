const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();let fails=0;const ok=(n,c,x='')=>{console.log((c?'PASS ':'FAIL ')+n+(x?'  '+x:''));if(!c)fails++};
const ads=[{id:'a1',title:'Iced Latte today',caption:'Cold, smooth, made fresh in Calamba.',cta:'Order online',ends_on:'2026-12-31',product:{id:'p1',name:'Iced Latte',price:120,image:null}}];
async function run(list){const p=await (await b.newContext({viewport:{width:1100,height:800}})).newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route('**/api/**',r=>{const u=r.request().url();r.fulfill({status:200,contentType:'application/json',body:u.includes('rpc/site_ads')?JSON.stringify(list):'[]'})});
await p.goto('http://127.0.0.1:8123/index.html#/');await p.waitForTimeout(700);await p.click('#spskip').catch(()=>{});await p.waitForTimeout(1500);return{p,errs}}
let {p,errs}=await run(ads);
ok('home shows live ad',await p.locator('#siteads').count()===1&&/Iced Latte today/.test(await p.locator('#siteads').innerText()));
ok('shows real price',/120\.00/.test(await p.locator('#siteads').innerText()));
await p.goto('http://127.0.0.1:8123/index.html#/promos');await p.waitForTimeout(800);
ok('promos shows ad, no empty text',await p.locator('#siteads').count()===1&&!/No promotions right now/.test(await p.locator('body').innerText()));
ok('no page errors',errs.length===0,errs.join(';'));
({p,errs}=await run([]));
ok('no ads -> no section on home',await p.locator('#siteads').count()===0);
await p.goto('http://127.0.0.1:8123/index.html#/promos');await p.waitForTimeout(800);
ok('no ads -> promos empty text',/No promotions right now/.test(await p.locator('body').innerText()));
ok('no page errors (empty)',errs.length===0,errs.join(';'));
console.log(fails?fails+' FAILED':'ALL PASSED');await b.close()})();
