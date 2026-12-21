const {chromium}=require('playwright');
const SCR='/home/claude/work/shots/';
const prods=[
 {id:'p1',code:'CM03',name:'Matcha Calm - M',price:99,track_stock:false,stock_qty:0,active:true,category_id:'c1'},
 {id:'p2',code:'SP03',name:'Blue Ocean Soda - M',price:79,track_stock:false,stock_qty:0,active:true,category_id:'c2'},
 {id:'p3',code:'CC01',name:'Choco Chill - M',price:89,track_stock:true,stock_qty:0,active:true,category_id:'c1'}];
const cats=[{id:'c1',name:'Chocolate and Matcha'},{id:'c2',name:'Sparkling'}];
const sale={id:'s1',receipt_no:'MF261222-001-ABC',created_at:new Date().toISOString(),order_type:'DINE-IN',table_name:'',subtotal:178,discount_amount:0,total:178,payment_method:'CASH',amount_received:200,change_given:22,status:'completed'};
const calls=[];
(async()=>{
 const b=await chromium.launch();
 const run=async(vp,tag)=>{
  const ctx=await b.newContext({viewport:vp});const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
  let needAuth=true;
  await p.route('**/api/**',async r=>{
   const u=new URL(r.request().url()),path=u.pathname.replace(/^\/api/,''),m=r.request().method(),acc=r.request().headers()['accept']||'';
   let body=null;try{body=JSON.parse(r.request().postData()||'null')}catch(e){}
   const J=(o,s=200)=>r.fulfill({status:s,contentType:'application/json',body:JSON.stringify(o)});
   const one=a=>acc.includes('vnd.pgrst.object')?J(a[0]||null):J(a);
   const user={id:'u1',aud:'authenticated',role:'authenticated',email:'tcash1@staff.myfu.invalid',app_metadata:{},user_metadata:{},created_at:new Date().toISOString()};
   if(path.startsWith('/auth/v1/token')){calls.push(['login',body.email]);const exp=Math.floor(Date.now()/1000)+3600;const jwt='x.'+Buffer.from(JSON.stringify({sub:'u1',exp,role:'authenticated'})).toString('base64url')+'.y';return J({access_token:jwt,token_type:'bearer',expires_in:3600,expires_at:exp,refresh_token:'r',user})}
   if(path.startsWith('/auth/v1/user'))return J(user);
   if(path.startsWith('/rest/v1/profiles'))return one([{id:'u1',role:'cashier',active:true,full_name:'Test Cashier'}]);
   if(path.startsWith('/rest/v1/products'))return J(prods);
   if(path.startsWith('/rest/v1/categories'))return J(cats);
   if(path.startsWith('/rest/v1/sales'))return J([sale]);
   if(path.startsWith('/rest/v1/sale_items'))return J([{name:'Matcha Calm - M',qty:1,line_total:99},{name:'Blue Ocean Soda - M',qty:1,line_total:79}]);
   if(path.startsWith('/rest/v1/settings'))return one([{store_name:'MYFU Café',address:'Calamba',receipt_footer:'Thank you!'}]);
   if(path.startsWith('/rest/v1/notification')||path.startsWith('/rest/v1/store_status')||path.startsWith('/rest/v1/site_content'))return J([]);
   if(path.startsWith('/rest/v1/rpc/')){const fn=path.split('/').pop();calls.push([fn,JSON.stringify(body)]);
    if(fn==='complete_sale'){if(body.p_discount_pct>0)return J({code:'42501',message:'manager authorization required for this discount'},403);return J('s1')}
    if(fn==='authorize_discount')return J({ok:true,authorization_id:'a1'});
    if(fn==='complete_sale_authorized')return J('s1');
    if(fn==='send_to_kitchen')return J(1);return J(null)}
   return J([]);
  });
  await p.goto('http://127.0.0.1:8123/index.html#/login');await p.fill('#e','TCash1');await p.fill('#pw','password123');await p.click('#e ~ button, button.btn');await p.waitForTimeout(1200);
  console.log(tag,'hash after login:',await p.evaluate(()=>location.hash));
  console.log(tag,'nav items:',(await p.locator(vp.width>900?'.side .nb span':'.bar a span, .bar button span').allInnerTexts()).join(' | '));
  await p.screenshot({path:SCR+tag+'_1_pos.png'});
  await p.click('[data-c="c1"]');console.log(tag,'tiles after category:',await p.locator('#pg .tile').count());
  await p.click('[data-c=""]');await p.click('#pg .tile >> nth=0');await p.click('#pg .tile >> nth=1');
  console.log(tag,'total:',await p.locator('#tt').innerText(),'| out-of-stock disabled:',await p.locator('#pg .tile[disabled]').count());
  await p.click('[data-qc="200"]');console.log(tag,'change:',await p.locator('#tc').innerText());
  await p.screenshot({path:SCR+tag+'_2_cart.png',fullPage:false});
  await p.click('#pay');await p.waitForTimeout(600);console.log(tag,'receipt modal:',await p.locator('#rcpt').count());
  await p.screenshot({path:SCR+tag+'_3_receipt.png'});await p.click('#rx');
  // discount path
  await p.click('#pg .tile >> nth=0');await p.fill('#pd','10');await p.dispatchEvent('#pd','change');await p.click('#pay');await p.waitForTimeout(500);
  console.log(tag,'manager modal:',await p.locator('#au').count());
  await p.fill('#au','mgr1');await p.fill('#ap','1234');await p.fill('#ar','loyal customer');await p.click('#ao');await p.waitForTimeout(700);
  console.log(tag,'receipt after auth:',await p.locator('#rcpt').count());
  console.log(tag,'pageerrors:',errs.length?errs:'none');await ctx.close()};
 await run({width:1280,height:800},'desktop');
 await run({width:390,height:800},'phone');
 console.log(calls.map(c=>c[0]+' '+(c[1]||'').slice(0,110)).join('\n'));
 await b.close()})();
