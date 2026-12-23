const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();
for(const [vp,tag] of [[{width:1360,height:900},'desktop'],[{width:390,height:900},'phone']]){
const p=await (await b.newContext({viewport:vp})).newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));const now=new Date(),bd=new Date(Date.now()+8*36e5).toISOString().slice(0,10);
await p.route('**/api/**',async r=>{const u=new URL(r.request().url()),path=u.pathname.replace(/^\/api/,''),acc=r.request().headers()['accept']||'';
const J=o=>r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(o)});const one=a=>acc.includes('vnd.pgrst.object')?J(a[0]||null):J(a);
const user={id:'u1',aud:'authenticated',role:'authenticated',email:'m@x.invalid',app_metadata:{},user_metadata:{},created_at:now.toISOString()};
if(path.startsWith('/auth/v1/token')){const exp=Math.floor(Date.now()/1000)+3600;return J({access_token:'x.'+Buffer.from(JSON.stringify({sub:'u1',exp})).toString('base64url')+'.y',token_type:'bearer',expires_in:3600,expires_at:exp,refresh_token:'r',user})}
if(path.startsWith('/auth/v1/user'))return J(user);
if(path.startsWith('/rest/v1/profiles'))return one([{id:'u1',role:'owner',active:true,full_name:'Kian Luzon'}]);
if(path.startsWith('/rest/v1/sales'))return J([{total:180,status:'completed',business_date:bd,created_at:now.toISOString(),receipt_no:'R-001',payment_method:'CASH',discount_amount:0},{total:95,status:'completed',business_date:bd,created_at:now.toISOString(),receipt_no:'R-002',payment_method:'GCASH',discount_amount:0}]);
if(path.startsWith('/rest/v1/store_status'))return J([{accepting_orders:true}]);
if(path.startsWith('/rest/v1/settings'))return J([{store_name:'MYFU Café',address:'Calamba, Laguna'}]);
if(path.startsWith('/rest/v1/notifications'))return J([{title:'New order received',body:'#248',created_at:now.toISOString()}]);
if(path.startsWith('/rest/v1/rpc/system_health'))return J({app_version:'1',staff_active:3,audit_events:10,db_time:now.toISOString(),migrations:[]});
return J([]);});
await p.goto('http://127.0.0.1:8123/index.html#/login');await p.fill('#e','o@x.com');await p.fill('#pw','password123');await p.click('button.btn');await p.waitForTimeout(1000);
await p.goto('http://127.0.0.1:8123/index.html#/staff/command');await p.waitForTimeout(1200);
const t=await p.locator('.main').innerText();console.log(tag,'welcome:',/Kian/.test(t),'| sales ₱275:',/275/.test(t),'| recent R-001:',/R-001/.test(t),'| notif:',/New order received/.test(t),'| quick tiles:',await p.locator('.qt').count());
await p.click('#seg [data-m="7"]');await p.waitForTimeout(200);console.log(tag,'7d chart points:',await p.locator('#ch circle').count());
await p.click('#seg [data-m="30"]');await p.waitForTimeout(200);console.log(tag,'30d chart points:',await p.locator('#ch circle').count(),'errors:',errs.length?errs:'none');
await p.screenshot({path:'/home/claude/work/shots/dash_'+tag+'.png',fullPage:true})}
await b.close()})();
