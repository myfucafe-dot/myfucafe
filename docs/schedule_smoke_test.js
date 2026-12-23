const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();
for(const [role,vp] of [['owner',{width:1280,height:800}],['cashier',{width:390,height:800}]]){
const p=await (await b.newContext({viewport:vp})).newPage();const errs=[],calls=[];p.on('pageerror',e=>errs.push(e.message));const now=new Date();
const d=new Date();d.setHours(12);const ymd=x=>x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');
await p.route('**/api/**',async r=>{const u=new URL(r.request().url()),path=u.pathname.replace(/^\/api/,''),acc=r.request().headers()['accept']||'';let body=null;try{body=JSON.parse(r.request().postData()||'null')}catch(e){}
const J=o=>r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(o)});const one=a=>acc.includes('vnd.pgrst.object')?J(a[0]||null):J(a);
const user={id:'u1',aud:'authenticated',role:'authenticated',email:'m@x.invalid',app_metadata:{},user_metadata:{},created_at:now.toISOString()};
if(path.startsWith('/auth/v1/token')){const exp=Math.floor(Date.now()/1000)+3600;return J({access_token:'x.'+Buffer.from(JSON.stringify({sub:'u1',exp})).toString('base64url')+'.y',token_type:'bearer',expires_in:3600,expires_at:exp,refresh_token:'r',user})}
if(path.startsWith('/auth/v1/user'))return J(user);
if(path.startsWith('/rest/v1/profiles'))return one([{id:'u1',role,active:true,full_name:'Tester'}]);
if(path.startsWith('/rest/v1/work_schedules'))return J([{id:'w1',user_id:'u2',work_date:ymd(d),start_time:'08:00:00',end_time:'16:00:00',note:'Opening'},{id:'w2',user_id:'u1',work_date:ymd(d),start_time:'10:00:00',end_time:'18:00:00',note:null}]);
if(path.startsWith('/rest/v1/rpc/')){const fn=path.split('/').pop();calls.push(fn+(body&&body.p_start!==undefined?JSON.stringify(body):''));if(fn==='chat_directory')return J([{id:'u1',full_name:'Tester',role,is_staff:true},{id:'u2',full_name:'Juan Cashier',role:'cashier',is_staff:true}]);return J(null)}
return J([]);});
await p.goto('http://127.0.0.1:8123/index.html#/login');await p.fill('#e','o@x.com');await p.fill('#pw','password123');await p.click('button.btn');await p.waitForTimeout(1000);
await p.goto('http://127.0.0.1:8123/index.html#/staff/schedule');await p.waitForTimeout(900);
console.log(role,'cells:',await p.locator('[data-u]').count(),'| text has 8-4:',/8 AM-4 PM|8:00 AM to 4:00 PM|10 AM to 6 PM|10:00 AM to 6:00 PM/.test(await p.locator('body').innerText()));
if(role==='owner'){await p.locator('[data-u="u2"]').nth(1).click();await p.waitForTimeout(300);await p.fill('#f1','07:30');await p.locator('.modal button.btn:not(.alt)').last().click();await p.waitForTimeout(500);console.log('save rpc:',calls.filter(c=>c.startsWith('set_schedule')).join('|'))}
await p.click('#sn');await p.waitForTimeout(500);console.log(role,'next week ok; errors:',errs.length?errs:'none');await p.screenshot({path:'/home/claude/work/shots/sched_'+role+'.png'});}
await b.close()})();
