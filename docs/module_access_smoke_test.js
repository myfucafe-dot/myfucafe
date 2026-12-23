const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();
for(const role of ['cashier','owner']){
const p=await (await b.newContext({viewport:{width:1280,height:900}})).newPage();const errs=[],calls=[];p.on('pageerror',e=>errs.push(e.message));const now=new Date();
await p.route('**/api/**',async r=>{const u=new URL(r.request().url()),path=u.pathname.replace(/^\/api/,''),acc=r.request().headers()['accept']||'';let body=null;try{body=JSON.parse(r.request().postData()||'null')}catch(e){}
const J=o=>r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(o)});const one=a=>acc.includes('vnd.pgrst.object')?J(a[0]||null):J(a);
const user={id:'u1',aud:'authenticated',role:'authenticated',email:'m@x.invalid',app_metadata:{},user_metadata:{},created_at:now.toISOString()};
if(path.startsWith('/auth/v1/token')){const exp=Math.floor(Date.now()/1000)+3600;return J({access_token:'x.'+Buffer.from(JSON.stringify({sub:'u1',exp})).toString('base64url')+'.y',token_type:'bearer',expires_in:3600,expires_at:exp,refresh_token:'r',user})}
if(path.startsWith('/auth/v1/user'))return J(user);
if(path.startsWith('/rest/v1/profiles'))return one([{id:'u1',role,active:true,full_name:'T'}]);
if(path.startsWith('/rest/v1/module_access'))return J(role==='cashier'?[{role:'cashier',module:'menu'}]:[{role:'cashier',module:'menu',allowed:false}]);
if(path.startsWith('/rest/v1/settings'))return one([{store_name:'MYFU',address:'x'}]);
if(path.startsWith('/rest/v1/rpc/')){calls.push(path.split('/').pop()+JSON.stringify(body));return J(null)}
return J([]);});
await p.goto('http://127.0.0.1:8123/index.html#/login');await p.fill('#e','o@x.com');await p.fill('#pw','password123');await p.click('button.btn');await p.waitForTimeout(1000);
if(role==='cashier'){await p.goto('http://127.0.0.1:8123/index.html#/staff/menu');await p.waitForTimeout(800);const nav=await p.locator('.side .nb').allInnerTexts();console.log('cashier nav:',nav.join(', '),'| Menu hidden:',!nav.includes('Menu'),'| url view:',await p.evaluate(()=>document.querySelector('.ph2 h1')&&document.querySelector('.ph2 h1').textContent))}
else{await p.goto('http://127.0.0.1:8123/index.html#/staff/settings');await p.waitForTimeout(1000);console.log('owner matrix boxes:',await p.locator('[data-ma]').count(),'| menu/cashier unchecked:',!(await p.locator('[data-ma="cashier:menu"]').isChecked()));
 await p.locator('[data-ma="manager:reports"]').uncheck();await p.waitForTimeout(300);
 await p.fill('#c_o','08:00');await p.fill('#c_c','20:00');await p.fill('#c_w','Hi!');await p.click('#b4');await p.waitForTimeout(500);console.log('rpc:',calls.filter(c=>/set_module|audit/.test(c)).join(' | '));
 await p.fill('#c_c','');await p.click('#b4');await p.waitForTimeout(300);console.log('half-set error:',await p.locator('#e4').innerText())}
console.log(role,'errors:',errs.length?errs:'none')}
await b.close()})();
