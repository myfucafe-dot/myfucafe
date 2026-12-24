const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();
for(const [vat,permit] of [['NON-VAT',''],['VAT','FP-TEST-123']]){
const p=await (await b.newContext({viewport:{width:900,height:900}})).newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));const now=new Date();
await p.route('**/api/**',async r=>{const u=new URL(r.request().url()),path=u.pathname.replace(/^\/api/,''),acc=r.request().headers()['accept']||'';
const J=o=>r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(o)});const one=a=>acc.includes('vnd.pgrst.object')?J(a[0]||null):J(a);
const user={id:'u1',aud:'authenticated',role:'authenticated',email:'m@x.invalid',app_metadata:{},user_metadata:{},created_at:now.toISOString()};
if(path.startsWith('/auth/v1/token')){const exp=Math.floor(Date.now()/1000)+3600;return J({access_token:'x.'+Buffer.from(JSON.stringify({sub:'u1',exp})).toString('base64url')+'.y',token_type:'bearer',expires_in:3600,expires_at:exp,refresh_token:'r',user})}
if(path.startsWith('/auth/v1/user'))return J(user);
if(path.startsWith('/rest/v1/profiles'))return one([{id:'u1',role:'cashier',active:true,full_name:'Maria S.'}]);
if(path.startsWith('/rest/v1/sales'))return one([{id:'s1',receipt_no:'0001-0045892',created_at:now.toISOString(),cashier_id:'u1',order_type:'Dine-in',subtotal:400,discount_pct:0,discount_amount:0,total:400,payment_method:'CASH',amount_received:500,change_given:100}]);
if(path.startsWith('/rest/v1/sale_items'))return J([{qty:2,name:'Iced Latte',line_total:280},{qty:1,name:'Butter Croissant',line_total:120}]);
if(path.startsWith('/rest/v1/settings'))return one([{store_name:'MYFU Café',address:'Calamba, Laguna',phone:'0917',receipt_footer:'Thank you!',tin:permit?'000-000-000-00000':'',vat_status:vat,bir_permit_no:permit,bir_min:'',bir_serial:''}]);
return J([]);});
await p.goto('http://127.0.0.1:8123/index.html#/login');await p.fill('#e','o@x.com');await p.fill('#pw','password123');await p.click('button.btn');await p.waitForTimeout(1000);
await p.goto('http://127.0.0.1:8123/index.html#/staff/pos');await p.waitForTimeout(1500);
await p.evaluate(()=>receipt('s1'));await p.waitForSelector('#rcpt');
const t=await p.locator('#rcpt').innerText();console.log('---',vat,permit||'(no permit)','errors:',errs.length?errs:'none');console.log(t.replace(/\n\n/g,'\n').slice(0,900));
await p.locator('#rcpt').screenshot({path:'/home/claude/work/shots/receipt_'+vat+'.png'});}
await b.close()})();
