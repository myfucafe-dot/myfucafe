const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const ctx=await b.newContext();const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
let release;const gate=new Promise(r=>release=r);
await p.route('**/api/**',async r=>{await gate;r.fulfill({status:200,contentType:'application/json',body:'[]'})});
p.goto('http://127.0.0.1:8123/index.html#/').catch(()=>{});await p.waitForSelector('#splash');console.log('splash shown while loading:',await p.locator('#splash').isVisible());
release();await p.waitForTimeout(1200);console.log('splash gone after load:',await p.locator('#splash').count()===0);
await p.reload();await p.waitForTimeout(500);console.log('not shown again this session:',await p.locator('#splash').count()===0,'errors:',errs.length?errs:'none');await b.close()})();
