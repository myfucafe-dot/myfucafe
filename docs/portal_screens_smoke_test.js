const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();
for(const [vp,tag] of [[{width:1280,height:800},'desktop'],[{width:390,height:800},'phone']]){
const p=await (await b.newContext({viewport:vp})).newPage();const errs=[],calls=[];p.on('pageerror',e=>errs.push(e.message));const now=new Date().toISOString();
await p.route('**/api/**',async r=>{const u=new URL(r.request().url()),path=u.pathname.replace(/^\/api/,''),acc=r.request().headers()['accept']||'';let body=null;try{body=JSON.parse(r.request().postData()||'null')}catch(e){}
const J=(o,s=200)=>r.fulfill({status:s,contentType:'application/json',body:JSON.stringify(o)});const one=a=>acc.includes('vnd.pgrst.object')?J(a[0]||null):J(a);
const user={id:'u1',aud:'authenticated',role:'authenticated',email:'m@staff.myfu.invalid',app_metadata:{},user_metadata:{},created_at:now};
if(path.startsWith('/auth/v1/token')){const exp=Math.floor(Date.now()/1000)+3600;return J({access_token:'x.'+Buffer.from(JSON.stringify({sub:'u1',exp})).toString('base64url')+'.y',token_type:'bearer',expires_in:3600,expires_at:exp,refresh_token:'r',user})}
if(path.startsWith('/auth/v1/user'))return J(user);
if(path.startsWith('/rest/v1/profiles'))return one([{id:'u1',role:'owner',active:true,full_name:'Test Owner'}]);
if(path.startsWith('/rest/v1/leave_applications'))return J([{id:'l1',user_id:'u2',leave_type:'sick',date_from:'2026-12-30',date_to:'2026-12-31',reason:'Fever',status:'pending',created_at:now}]);
if(path.startsWith('/rest/v1/conversations'))return J([{id:'c1',title:'Shift swap',created_at:now}]);
if(path.startsWith('/rest/v1/conversation_members'))return J([{conversation_id:'c1',user_id:'u1'},{conversation_id:'c1',user_id:'u2'}]);
if(path.startsWith('/rest/v1/messages'))return J([{id:1,conversation_id:'c1',sender_id:'u2',body:'Can we swap?',created_at:now}]);
if(path.startsWith('/rest/v1/support_conversations'))return J([{id:'s1',customer_id:'u3',status:'open',created_at:now}]);
if(path.startsWith('/rest/v1/support_messages'))return J([{id:1,conversation_id:'s1',sender_id:'u3',from_staff:false,internal:false,body:'Where is my order?',created_at:now}]);
if(path.startsWith('/rest/v1/announcements'))return J([{id:'a1',title:'New menu',body:'Hello team',mandatory:false,created_at:now}]);
if(path.startsWith('/rest/v1/rpc/')){const fn=path.split('/').pop();calls.push(fn);if(fn==='chat_directory')return J([{id:'u1',full_name:'Test Owner',role:'owner',is_staff:true},{id:'u2',full_name:'Juan Cashier',role:'cashier',is_staff:true},{id:'u3',full_name:'Maria Customer',role:'customer',is_staff:false}]);return J(null)}
return J([]);});
await p.goto('http://127.0.0.1:8123/index.html#/login');await p.fill('#e','o@x.com');await p.fill('#pw','password123');await p.click('button.btn');await p.waitForTimeout(1000);
for(const v of ['leave','messages','support','news']){await p.goto('http://127.0.0.1:8123/index.html#/staff/'+v);await p.waitForTimeout(900);
 console.log(tag,v,'|',(await p.locator('#v, main, body').first().innerText()).replace(/\s+/g,' ').slice(0,0),'has:',['Fever','Can we swap','Where is my order','New menu'].filter(t=>0).length,
  await p.locator('text=/Fever|Shift swap|Maria Customer|New menu/').count());
 await p.screenshot({path:'/home/claude/work/shots/'+tag+'_'+v+'.png'})}
await p.goto('http://127.0.0.1:8123/index.html#/staff/leave');await p.waitForTimeout(600);await p.click('[data-ok]');await p.waitForTimeout(300);await p.locator('.modal button.btn:not(.alt)').last().click();await p.waitForTimeout(500);
console.log(tag,'rpc calls:',calls.filter(c=>c!=='chat_directory').join(','),'| errors:',errs.length?errs:'none')}
await b.close()})();
