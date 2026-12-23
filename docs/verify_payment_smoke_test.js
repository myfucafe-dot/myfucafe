const {chromium}=require('playwright');const TOK='11111111-2222-3333-4444-555555555555';
(async()=>{const b=await chromium.launch();for(const mode of ['paid','pending']){
const p=await b.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));let paid=false,v=0;
await p.route('**/api/**',async r=>{const path=new URL(r.request().url()).pathname.replace(/^\/api/,'');const J=(o,s=200)=>r.fulfill({status:s,contentType:'application/json',body:JSON.stringify(o)});
if(path.startsWith('/functions/v1/create-payment'))return J({error:'Bad request'},400);
if(path.startsWith('/functions/v1/verify-payment')){v++;if(mode==='paid')paid=true;return J({status:paid?'paid':'pending'})}
if(path.startsWith('/rest/v1/rpc/track_order'))return J({order_no:'ON1',status:'received',payment_status:paid?'paid':'pending',payment_method:'GCASH',order_type:'PICK-UP',total:79,items:[{name:'X',qty:1,line_total:79}]});
return J([]);});
await p.goto('http://127.0.0.1:8123/index.html#/track/'+TOK);await p.waitForTimeout(1500);
console.log(mode,'verify calls',v,'| text paid:',/Payment received/.test(await p.locator('body').innerText()),'| btn:',await p.locator('#chkpay').count());
if(mode==='pending'){await p.click('#chkpay');await p.waitForTimeout(600);console.log('msg:',await p.locator('#pe').innerText())}
console.log('errors',errs.length?errs:'none');await p.close()}await b.close()})();
