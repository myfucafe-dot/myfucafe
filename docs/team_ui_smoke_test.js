const {chromium}=require('playwright');
const rep={shift:'SHF-20261222-01',business_date:'2026-12-22',opened_at:new Date().toISOString(),closed_at:new Date().toISOString(),opened_by:'Mgr',closed_by:'Mgr',opening_cash:1000,sales:{count:2,total:178,discounts:0},by_payment:{CASH:178},by_cashier:[{name:'Cash',count:2,total:178}],voids:{count:0,total:0},cash_in:0,cash_out:0,cash_sales:178,cash_refunds_prior_sales:0,expected_cash:1178,actual_cash:1178,variance:0,open_kitchen_tickets:0,pending_approvals:0,notes:'',basis:'calc'};
(async()=>{const b=await chromium.launch();
 for(const [vp,tag] of [[{width:1280,height:800},'desktop'],[{width:390,height:800},'phone']]){
 const p=await (await b.newContext({viewport:vp})).newPage();const errs=[],calls=[];p.on('pageerror',e=>errs.push(e.message));
 let last='time_in',closed=false;
 await p.route('**/api/**',async r=>{const u=new URL(r.request().url()),path=u.pathname.replace(/^\/api/,''),acc=r.request().headers()['accept']||'';let body=null;try{body=JSON.parse(r.request().postData()||'null')}catch(e){}
  const J=(o,s=200)=>r.fulfill({status:s,contentType:'application/json',body:JSON.stringify(o)});const one=a=>acc.includes('vnd.pgrst.object')?J(a[0]||null):J(a);
  const user={id:'u1',aud:'authenticated',role:'authenticated',email:'m@staff.myfu.invalid',app_metadata:{},user_metadata:{},created_at:new Date().toISOString()};
  if(path.startsWith('/auth/v1/token')){const exp=Math.floor(Date.now()/1000)+3600;return J({access_token:'x.'+Buffer.from(JSON.stringify({sub:'u1',exp})).toString('base64url')+'.y',token_type:'bearer',expires_in:3600,expires_at:exp,refresh_token:'r',user})}
  if(path.startsWith('/auth/v1/user'))return J(user);
  if(path.startsWith('/rest/v1/profiles'))return one([{id:'u1',role:'manager',active:true,full_name:'Test Manager'}]);
  if(path.startsWith('/rest/v1/attendance_events'))return J([{id:'e1',event_type:last,occurred_at:new Date().toISOString(),source:'punch'}]);
  if(path.startsWith('/rest/v1/attendance_corrections'))return J([{id:'c1',ref_no:'MYFU-ATT-1',user_name:'Juan Cashier',event_type:'time_out',proposed_at:new Date().toISOString(),reason:'forgot',status:'pending',created_at:new Date().toISOString()}]);
  if(path.startsWith('/rest/v1/shifts'))return J(closed?[{id:'s1',ref_no:rep.shift,status:'closed',closed_at:rep.closed_at,expected_cash:1178,actual_cash:1178,variance:0,report:rep}]:[{id:'s1',ref_no:rep.shift,status:'open',opened_at:new Date().toISOString(),opening_cash:1000}]);
  if(path.startsWith('/rest/v1/sales'))return J([{total:99,payment_method:'CASH'},{total:79,payment_method:'CASH'}]);
  if(path.startsWith('/rest/v1/rpc/')){const fn=path.split('/').pop();calls.push(fn);
   if(fn==='attendance_summary')return J([{name:'Juan',role:'cashier',days:2,worked_hours:7.5,break_minutes:30,open_sessions:0,corrections:1}]);
   if(fn==='attendance_punch'){last=body.p_event;return J('2026-12-22T00:00:00Z')}
   if(fn==='close_shift'){closed=true;return J(rep)}
   return J(null)}
  return J([]);});
 await p.goto('http://127.0.0.1:8123/index.html#/login');await p.fill('#e','mgr@x.com');await p.fill('#pw','password123');await p.click('button.btn');await p.waitForTimeout(1000);
 await p.goto('http://127.0.0.1:8123/index.html#/staff/attendance');await p.waitForTimeout(800);
 const dis=await p.locator('[data-pu]').evaluateAll(x=>x.map(e=>e.dataset.pu+':'+(e.disabled?'off':'on')));console.log(tag,'punch buttons (last=time_in):',dis.join(' '));
 await p.click('[data-pu="break_out"]');await p.waitForTimeout(500);
 console.log(tag,'after break_out:',(await p.locator('[data-pu]').evaluateAll(x=>x.map(e=>e.dataset.pu+':'+(e.disabled?'off':'on')))).join(' '));
 console.log(tag,'team rows:',await p.locator('text=Juan').count(),'| pending corr:',await p.locator('[data-ap]').count());
 await p.screenshot({path:'/home/claude/work/shots/'+tag+'_att.png'});
 await p.goto('http://127.0.0.1:8123/index.html#/staff/shifts');await p.waitForTimeout(800);
 console.log(tag,'close btn:',await p.locator('#cs').count());
 await p.click('#cs');await p.fill('#f0','1178');await p.click('#fo');await p.waitForTimeout(800);
 console.log(tag,'report modal:',await p.locator('#srp').count(),'| text has Variance:',(await p.locator('#srp').innerText()).includes('Variance'));
 await p.screenshot({path:'/home/claude/work/shots/'+tag+'_shift.png'});
 console.log(tag,'rpcs:',calls.join(','),'| errors:',errs.length?errs:'none');}
 await b.close()})();
