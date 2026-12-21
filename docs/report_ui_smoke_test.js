const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();
 for(const [vp,tag] of [[{width:1280,height:800},'desktop'],[{width:390,height:800},'phone']]){
 const ctx=await b.newContext({viewport:vp,acceptDownloads:true});const p=await ctx.newPage();const errs=[],calls=[];p.on('pageerror',e=>errs.push(e.message));
 await p.route('**/api/**',async r=>{const u=new URL(r.request().url()),path=u.pathname.replace(/^\/api/,''),acc=r.request().headers()['accept']||'';let body=null;try{body=JSON.parse(r.request().postData()||'null')}catch(e){}
  const J=(o,s=200)=>r.fulfill({status:s,contentType:'application/json',body:JSON.stringify(o)});const one=a=>acc.includes('vnd.pgrst.object')?J(a[0]||null):J(a);
  const user={id:'u1',aud:'authenticated',role:'authenticated',email:'o@x.com',app_metadata:{},user_metadata:{},created_at:new Date().toISOString()};
  if(path.startsWith('/auth/v1/token')){const exp=Math.floor(Date.now()/1000)+3600;return J({access_token:'x.'+Buffer.from(JSON.stringify({sub:'u1',exp})).toString('base64url')+'.y',token_type:'bearer',expires_in:3600,expires_at:exp,refresh_token:'r',user})}
  if(path.startsWith('/auth/v1/user'))return J(user);
  if(path.startsWith('/rest/v1/profiles'))return one([{id:'u1',role:'owner',active:true,full_name:'Owner'}]);
  if(path.startsWith('/rest/v1/site_content')){if(r.request().method()!=='GET'){calls.push('upsert '+JSON.stringify(body).slice(0,90));return J([])}return J([{key:'tagline',value:'hello'},{key:'promo_title',value:'Opening promo'},{key:'promo_body',value:'Free cookie with any drink'}])}
  if(path.startsWith('/rest/v1/sales'))return J([{id:'s1',receipt_no:'MF-1',created_at:new Date().toISOString(),order_type:'DINE-IN',payment_method:'CASH',discount_amount:0,total:99,status:'completed'},{id:'s2',receipt_no:'MF-2, "x"',created_at:new Date().toISOString(),order_type:'TAKE-OUT',payment_method:'GCASH',discount_amount:5,total:79,status:'completed'}]);
  if(path.startsWith('/rest/v1/rpc/')){const fn=path.split('/').pop();calls.push(fn);
   if(fn==='sales_report')return J({totals:{orders:2,net:178,discounts:5},by_product:[{name:'Matcha',qty:1,net:99},{name:'Soda',qty:1,net:79}],by_category:[],by_employee:[],by_payment:[],by_hour:[]});
   return J(null)}
  return J([]);});
 await p.goto('http://127.0.0.1:8123/index.html#/login');await p.fill('#e','o@x.com');await p.fill('#pw','password123');await p.click('button.btn');await p.waitForTimeout(900);
 await p.goto('http://127.0.0.1:8123/index.html#/staff/rcenter');await p.waitForTimeout(900);
 console.log(tag,'rows:',await p.locator('#dt tbody tr').count());
 await p.fill('#rq','soda');console.log(tag,'after search:',await p.locator('#dt tbody tr').count());await p.fill('#rq','');
 await p.click('#dt th[data-s="net"]');console.log(tag,'first row after sort asc:',(await p.locator('#dt tbody tr >> nth=0').innerText()).replace(/\s+/g,' '));
 const [dl]=await Promise.all([p.waitForEvent('download'),p.click('#rcsv')]);const fs=require('fs');await dl.saveAs('/home/claude/work/shots/'+tag+'.csv');console.log(tag,'csv:',dl.suggestedFilename(),'|',fs.readFileSync('/home/claude/work/shots/'+tag+'.csv','utf8').split('\n').slice(0,3).join(' // ').replace(/\r/g,''));
 const [pop]=await Promise.all([ctx.waitForEvent('page'),p.click('#rpr')]);console.log(tag,'print window opened:',(await pop.content()).includes('MYFU Café — Sales summary'));await pop.close();
 await p.click('[data-t="tx"]');await p.waitForTimeout(700);console.log(tag,'tx rows:',await p.locator('#dt tbody tr').count());await p.click('#dt tbody tr >> nth=0');await p.waitForTimeout(500);console.log(tag,'drill-down receipt modal:',await p.locator('#rcpt').count());
 await p.goto('http://127.0.0.1:8123/index.html#/staff/website');await p.waitForTimeout(700);await p.fill('#w_tagline','New tagline');await p.click('#ws');await p.waitForTimeout(600);
 await p.goto('http://127.0.0.1:8123/index.html#/promos');await p.waitForTimeout(500);console.log(tag,'promos page:',(await p.locator('#app').innerText()).includes('Free cookie'));
 for(const h of ['#/privacy','#/terms']){await p.goto('http://127.0.0.1:8123/index.html'+h);await p.waitForTimeout(300);console.log(tag,h,(await p.locator('#app h1').first().innerText()))}
 await p.goto('http://127.0.0.1:8123/index.html#/staff/approvals');await p.waitForTimeout(600);console.log(tag,'approvals inbox kpis:',await p.locator('.kpis .kpi').count());
 await p.screenshot({path:'/home/claude/work/shots/'+tag+'_rc.png'});
 console.log(tag,'calls:',calls.join(', '),'| errors:',errs.length?errs:'none');await ctx.close()}
 await b.close()})();
