const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();
for(const [vp,tag] of [[{width:1280,height:800},'desktop'],[{width:390,height:800},'phone']]){
const p=await (await b.newContext({viewport:vp})).newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));const now=new Date();
await p.route('**/api/**',async r=>{const u=new URL(r.request().url()),path=u.pathname.replace(/^\/api/,''),acc=r.request().headers()['accept']||'';
const J=o=>r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(o)});const one=a=>acc.includes('vnd.pgrst.object')?J(a[0]||null):J(a);
const user={id:'u1',aud:'authenticated',role:'authenticated',email:'m@x.invalid',app_metadata:{},user_metadata:{},created_at:now.toISOString()};
if(path.startsWith('/auth/v1/token')){const exp=Math.floor(Date.now()/1000)+3600;return J({access_token:'x.'+Buffer.from(JSON.stringify({sub:'u1',exp})).toString('base64url')+'.y',token_type:'bearer',expires_in:3600,expires_at:exp,refresh_token:'r',user})}
if(path.startsWith('/auth/v1/user'))return J(user);
if(path.startsWith('/rest/v1/profiles'))return one([{id:'u1',role:'manager',active:true,full_name:'Test Manager'}]);
if(path.startsWith('/rest/v1/notifications'))return J([{id:1,title:'A',body:'',created_at:now.toISOString()},{id:2,title:'B',body:'',created_at:now.toISOString()},{id:3,title:'C',body:'',created_at:now.toISOString()}]);
if(path.startsWith('/rest/v1/notification_reads'))return J([{notification_id:3}]);
return J([]);});
await p.goto('http://127.0.0.1:8123/index.html#/login');await p.fill('#e','o@x.com');await p.fill('#pw','password123');await p.click('button.btn');await p.waitForTimeout(1000);
await p.goto('http://127.0.0.1:8123/index.html#/staff/orders');await p.waitForTimeout(2200);
const t1=await p.locator('#clk').innerText();await p.waitForTimeout(1500);const t2=await p.locator('#clk').innerText();
console.log(tag,'bell:',await p.locator('#bellc').innerText(),'visible',await p.locator('#bellc').isVisible(),'| clock ticks:',t1!==t2,t2,'| conn:',await p.locator('#conn').getAttribute('class'),'| footer:',(await p.locator('.sfoot').innerText()).replace(/\n/g,' '),'| errors:',errs.length?errs:'none');
await p.screenshot({path:'/home/claude/work/shots/bell_'+tag+'.png'})}
await b.close()})();
