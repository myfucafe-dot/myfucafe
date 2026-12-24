const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();
async function run(name,opts,act){const ctx=await b.newContext(opts);const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route('**/api/**',r=>r.fulfill({status:200,contentType:'application/json',body:'[]'}));
const t0=Date.now();await p.goto('http://127.0.0.1:8123/index.html#/');await p.waitForSelector('#splash',{state:'attached'}).catch(()=>{});
if(act)await act(p);
await p.waitForSelector('#splash',{state:'detached',timeout:20000}).catch(()=>{});console.log(name,'splash removed after',((Date.now()-t0)/1000).toFixed(1)+'s','status:',await p.locator('#spst').innerText().catch(()=>'(gone)'),'errors:',errs.length?errs:'none');
await p.reload();await p.waitForTimeout(600);console.log('  again same session ->',await p.locator('#splash').count()?'SHOWN':'not shown');await ctx.close()}
await run('normal',{},null);
await run('skip button',{},async p=>{await p.waitForTimeout(1200);await p.click('#spskip')});
await run('reduced motion',{reducedMotion:'reduce'},null);
await b.close()})();
