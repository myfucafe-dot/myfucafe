const {chromium}=require('playwright');
const SCR='/home/claude/work/shots/';
const prods=[
 {id:'p1',code:'CM03',name:'Matcha Calm - M',price:99,track_stock:false,stock_qty:0,active:true,category_id:'c1'},
 {id:'p2',code:'SP03',name:'Blue Ocean Soda - M',price:79,track_stock:false,stock_qty:0,active:true,category_id:'c2'},
 {id:'p3',code:'CC01',name:'Choco Chill - M',price:89,track_stock:true,stock_qty:0,active:true,category_id:'c1'}];
const cats=[{id:'c1',name:'Chocolate and Matcha'},{id:'c2',name:'Sparkling'}];
const sale={id:'s1',receipt_no:'MF261222-001-ABC',created_at:new Date().toISOString(),order_type:'DINE-IN',table_name:'',subtotal:178,discount_amount:0,total:178,payment_method:'CASH',amount_received:200,change_given:22,status:'completed'};
const calls=[];let writes=[];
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
   if(path.startsWith('/rest/v1/settings'))return one([{store_name:'MYFU Café',address:'Calamba',receipt_footer:'Thank you!'}]);
   if(path.startsWith('/rest/v1/notification')||path.startsWith('/rest/v1/store_status')||path.startsWith('/rest/v1/site_content'))return J([]);
   if(path.startsWith('/rest/v1/rpc/')){const fn=path.split('/').pop();calls.push([fn,JSON.stringify(body)]);
    if(fn==='complete_sale'){if(body.p_discount_pct>0)return J({code:'42501',message:'manager authorization required for this discount'},403);return J('s1')}
    if(fn==='authorize_discount')return J({ok:true,authorization_id:'a1'});
    if(fn==='complete_sale_authorized')return J('s1');
    if(fn==='send_to_kitchen')return J(1);return J(null)}
   return J([]);
  });
  await p.goto('http://127.0.0.1:8123/index.html#/login');await p.fill('#e','owner1');await p.fill('#pw','password123');await p.click('button.btn');await p.waitForTimeout(1200);
  await p.goto('http://127.0.0.1:8123/index.html#/staff/menu');await p.waitForSelector('#ma');
  console.log(tag,'buttons:',(await p.locator('#pa button').allInnerTexts()).join(' | '),'| rows:',await p.locator('tbody tr').count(),'| edit buttons:',await p.locator('[data-ed]').count());
  await p.click('#ma');await p.waitForSelector('#pe_n');
  await p.fill('#pe_n','Caramel Cloud');await p.check('#pe_z');
  console.log(tag,'size inputs visible:',await p.locator('#pe_sz').isVisible(),'| single price hidden:',!(await p.locator('#pe_one').isVisible()));
  await p.fill('#pe_zs','69');await p.fill('#pe_zl','109');
  const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==','base64');
  await p.setInputFiles('#pe_f',{name:'x.png',mimeType:'image/png',buffer:png});await p.waitForTimeout(400);
  console.log(tag,'photo preview shown:',await p.locator('#pe_i img').count());
  await p.screenshot({path:SCR+tag+'_menu_add.png'});
  await p.click('#pe_ok');await p.waitForTimeout(600);
  const w=writes.find(x=>x[0]==='POST'&&x[1].includes('products'));const rows=w?JSON.parse(w[2].length<400?w[2]:'[]'):null;
  console.log(tag,'insert:',w?w[2].replace(/data:image[^"]*/g,'<img>').slice(0,330):'NONE');
  console.log(tag,'audit call:',calls.filter(c=>c[0]==='audit_staff_action').map(c=>c[1]).join(' ; '));
  await p.click('[data-ed="p2"]');await p.waitForSelector('#pe_n');
  console.log(tag,'edit prefilled:',await p.inputValue('#pe_n'),'|',await p.inputValue('#pe_p'),'| stock input disabled:',await p.locator('#pe_q').isDisabled());
  await p.fill('#pe_n','Blue Ocean Soda - M');await p.fill('#pe_p','85');await p.click('#pe_ok');await p.waitForTimeout(500);
  const pw=writes.filter(x=>x[0]==='PATCH'&&x[1].includes('products'));console.log(tag,'patch:',pw.length?pw[pw.length-1][2].replace(/data:image[^"]*/g,'<img>'):'NONE');
  await p.click('#pa #mc');await p.waitForSelector('#nc');await p.fill('#nc','Pastries');await p.click('#cs');await p.waitForTimeout(500);
  console.log(tag,'category insert:',writes.filter(x=>x[0]==='POST'&&x[1].includes('categories')).map(x=>x[2]).join(''));
  await p.click('#ma');await p.waitForSelector('#pe_n');await p.click('#pe_ok');await p.waitForTimeout(200);console.log(tag,'empty-name error:',await p.locator('#pe_e').innerText());
  console.log(tag,'pageerrors:',errs.length?errs:'none');await ctx.close()};
 await run({width:1280,height:800},'desktop');await run({width:390,height:800},'phone');await b.close()})();
