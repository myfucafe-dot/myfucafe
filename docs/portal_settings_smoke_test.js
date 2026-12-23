const {chromium}=require('playwright');
const SCR='/home/claude/work/shots/';
const prods=[
 {id:'p1',code:'CM03',name:'Matcha Calm - M',price:99,track_stock:false,stock_qty:0,active:true,category_id:'c1'},
 {id:'p2',code:'SP03',name:'Blue Ocean Soda - M',price:79,track_stock:false,stock_qty:0,active:true,category_id:'c2'},
 {id:'p3',code:'CC01',name:'Choco Chill - M',price:89,track_stock:true,stock_qty:0,active:true,category_id:'c1'}];
const cats=[{id:'c1',name:'Chocolate and Matcha'},{id:'c2',name:'Sparkling'}];
const sale={id:'s1',receipt_no:'MF261222-001-ABC',created_at:new Date().toISOString(),order_type:'DINE-IN',table_name:'',subtotal:178,discount_amount:0,total:178,payment_method:'CASH',amount_received:200,change_given:22,status:'completed'};
const calls=[];let writes=[];const content={pos_types:'DINE-IN,TAKE-OUT'};let settingsRow={id:1,store_name:'MYFU Café',address:'Calamba',phone:'',receipt_footer:'Thank you!'};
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
   if(path.startsWith('/rest/v1/profiles'))return one([{id:'u1',role:'owner',active:true,full_name:'Test Cashier'}]);
   if(path.startsWith('/rest/v1/products')){if(m==='POST'||m==='PATCH'){writes.push([m,path+u.search,JSON.stringify(body).slice(0,400)]);return J([])}return J(prods)}
   if(path.startsWith('/rest/v1/categories')){if(m==='POST'||m==='PATCH'){writes.push([m,path+u.search,JSON.stringify(body)]);return J([])}return J(cats)}
   if(path.startsWith('/rest/v1/sales'))return J([sale]);
   if(path.startsWith('/rest/v1/sale_items'))return J([{name:'Matcha Calm - M',qty:1,line_total:99},{name:'Blue Ocean Soda - M',qty:1,line_total:79}]);
   if(path.startsWith('/rest/v1/settings')){if(m==='PATCH'){Object.assign(settingsRow,body);writes.push(['PATCH settings',JSON.stringify(body)]);return J([])}return one([settingsRow])}
   if(path.startsWith('/rest/v1/notification')||path.startsWith('/rest/v1/store_status'))return J([]);
   if(path.startsWith('/rest/v1/site_content')){if(m==='POST'){(body||[]).forEach(x=>content[x.key]=x.value);writes.push(['UPSERT content',JSON.stringify(body)]);return J([])}return J(Object.entries(content).map(([key,value])=>({key,value})))}
   if(path.startsWith('/rest/v1/rpc/')){const fn=path.split('/').pop();calls.push([fn,JSON.stringify(body)]);
    if(fn==='find_order')return J(body.p_order_no.toUpperCase()==='ON261223-91DA9'&&body.p_phone.replace(/\D/g,'').endsWith('9171234567')?'11111111-2222-3333-4444-555555555555':null);
    if(fn==='track_order')return J({order_no:'ON261223-91DA9',status:'preparing',payment_status:'pending',payment_method:'CASH',order_type:'PICK-UP',total:79,items:[{name:'Blue Ocean Soda - M',qty:1,line_total:79}]});
    if(fn==='complete_sale'){if(body.p_discount_pct>0)return J({code:'42501',message:'manager authorization required for this discount'},403);return J('s1')}
    if(fn==='authorize_discount')return J({ok:true,authorization_id:'a1'});
    if(fn==='complete_sale_authorized')return J('s1');
    if(fn==='send_to_kitchen')return J(1);return J(null)}
   return J([]);
  });
  const U='http://127.0.0.1:8123/index.html';
  // ---- customer: tracking portal (signed out)
  const pub=await ctx.newPage();
  await pub.route('**/api/**',async r=>{const path=new URL(r.request().url()).pathname.replace(/^\/api/,'');let body=null;try{body=JSON.parse(r.request().postData()||'null')}catch(e){}const J=o=>r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(o)});
   if(path.startsWith('/rest/v1/rpc/find_order'))return J(body.p_order_no.toUpperCase()==='ON261223-91DA9'&&body.p_phone.replace(/\D/g,'').endsWith('9171234567')?'11111111-2222-3333-4444-555555555555':null);
   if(path.startsWith('/rest/v1/rpc/track_order'))return J({order_no:'ON261223-91DA9',status:'preparing',payment_status:'pending',payment_method:'CASH',order_type:'PICK-UP',total:79,items:[{name:'Blue Ocean Soda - M',qty:1,line_total:79}]});
   if(path.startsWith('/rest/v1/products'))return J(prods);if(path.startsWith('/rest/v1/store_status'))return J({id:1,accepting_orders:true});return J([])});
  await pub.goto(U+'#/track');await pub.waitForSelector('#tg');
  console.log(tag,'nav has Track order:',(await pub.locator('nav a, header a').allInnerTexts()).some(t=>/Track order/i.test(t)),'| create-account card:',await pub.locator('a[href="#/register"]').count()>0);
  await pub.fill('#to','ON261223-00000');await pub.fill('#tp','0917 123 4567');await pub.click('#tg');await pub.waitForTimeout(400);console.log(tag,'wrong order ->',await pub.locator('#te').innerText());
  await pub.fill('#to','on261223-91da9');await pub.fill('#tp','+63 917 123 4567');await pub.click('#tg');await pub.waitForTimeout(900);
  console.log(tag,'right order -> url:',pub.url().replace(U,''),'| shows:',(await pub.locator('#trk').innerText()).replace(/\n/g,' ').slice(0,70));
  await pub.goto(U+'#/track');await pub.waitForSelector('#tg');console.log(tag,'recent orders listed:',await pub.locator('a[href^="#/track/"]').count());
  await pub.goto(U+'#/login');await pub.waitForSelector('#go');console.log(tag,'forgot link on login:',await pub.locator('a[href="#/reset"]').count());
  await pub.goto(U+'#/reset');await pub.fill('#e','nobody@example.com');await pub.click('#go');await pub.waitForTimeout(500);console.log(tag,'reset page msg:',(await pub.locator('#er').innerText()).slice(0,60)||'(none)');
  await pub.goto(U+'#/newpass');await pub.waitForTimeout(400);console.log(tag,'newpass w/o session:',(await pub.locator('#npw').innerText()).slice(0,60).replace(/\n/g,' '));
  await pub.close();
  // ---- owner: settings
  await p.goto(U+'#/login');await p.fill('#e','owner1');await p.fill('#pw','password123');await p.click('button.btn');await p.waitForTimeout(1200);
  await p.goto(U+'#/staff/pos');await p.waitForSelector('#pc');
  console.log(tag,'POS order types (types limited to DINE-IN,TAKE-OUT):',(await p.locator('[data-ot]').allInnerTexts()).join(','),'| methods:',(await p.locator('[data-pm]').allInnerTexts()).join(','));
  await p.goto(U+'#/staff/settings');await p.waitForSelector('#b2');
  console.log(tag,'settings sections:',(await p.locator('.card h3').allInnerTexts()).join(' | '));
  await p.click('[data-pre="1"]');await p.waitForTimeout(200);console.log(tag,'theme preview --g:',await p.evaluate(()=>document.documentElement.style.getPropertyValue('--g')));
  await p.screenshot({path:SCR+tag+'_settings.png',fullPage:true});
  await p.fill('#p_c','100, abc');await p.click('#b3');await p.waitForTimeout(300);console.log(tag,'bad quick cash ->',await p.locator('#e3').innerText());
  await p.fill('#p_c','50, 100, 200');await p.uncheck('[data-k="pm"][value="CARD"]');await p.uncheck('#p_t');await p.check('#p_r');await p.click('#b3');await p.waitForTimeout(500);
  console.log(tag,'pos saved:',writes.filter(w=>w[0]==='UPSERT content').slice(-1)[0][1].replace(/"updated_at":"[^"]*"/g,'').slice(0,260));
  await p.fill('#t_p','#ffffff');await p.evaluate(()=>{document.getElementById('t_p').dispatchEvent(new Event('input'))});await p.click('#b2');await p.waitForTimeout(300);console.log(tag,'too-light color ->',await p.locator('#e2').innerText());
  await p.click('[data-pre="1"]');await p.click('#b2');await p.waitForTimeout(400);
  await p.fill('#s_p','0917 000 1111');await p.click('#b1');await p.waitForTimeout(400);console.log(tag,'business patch:',writes.filter(w=>w[0]==='PATCH settings').slice(-1)[0][1]);
  await p.goto(U+'#/staff/pos');await p.waitForSelector('#pc');await p.reload();await p.waitForSelector('#pc');
  console.log(tag,'POS after settings -> methods:',(await p.locator('[data-pm]').allInnerTexts()).join(','),'| quick cash:',(await p.locator('[data-qc]').allInnerTexts()).join(','),'| table input visible:',await p.locator('#pt').isVisible(),'| theme --g after reload:',await p.evaluate(()=>document.documentElement.style.getPropertyValue('--g')));
  console.log(tag,'audit:',[...new Set(calls.filter(c=>c[0]==='audit_staff_action').map(c=>JSON.parse(c[1]).p_event))].join(','));
  console.log(tag,'pageerrors:',errs.length?errs:'none');await ctx.close()};
 await run({width:1280,height:800},'desktop');await run({width:390,height:800},'phone');await b.close()})();
