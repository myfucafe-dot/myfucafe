const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();
for(const [vp,tag] of [[{width:1280,height:800},'desktop'],[{width:390,height:800},'phone']]){
const p=await (await b.newContext({viewport:vp})).newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));const now=new Date();const rpc=[];
const themes=[{id:'t1',slug:'christmas',name:'Christmas',starts_on:'2026-12-01',ends_on:'2027-01-02',active:true,priority:10,color1:'#b42318',color2:'#1f7a4d',banner:'Merry Christmas from MYFU Café',version:2},{id:'t2',slug:'summer',name:'Summer',starts_on:'2027-03-15',ends_on:'2027-05-31',active:false,priority:5,color1:'#e0a94a',color2:'#2f7a55',banner:'',version:1}];
await p.route('**/api/**',async r=>{const u=new URL(r.request().url()),path=u.pathname.replace(/^\/api/,''),acc=r.request().headers()['accept']||'';let body=null;try{body=JSON.parse(r.request().postData()||'null')}catch(e){}
const J=o=>r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(o)});const one=a=>acc.includes('vnd.pgrst.object')?J(a[0]||null):J(a);
const user={id:'u1',aud:'authenticated',role:'authenticated',email:'o@x.invalid',app_metadata:{},user_metadata:{},created_at:now.toISOString()};
if(path.endsWith('/rpc/current_theme'))return J(themes[0]?{slug:'christmas',name:'Christmas',color1:'#b42318',color2:'#1f7a4d',banner:'Merry Christmas from MYFU Café',version:2}:null);
if(/\/rpc\/(save_theme|set_theme_override|delete_theme)$/.test(path)){rpc.push(path.split('/').pop()+JSON.stringify(body));return J(null)}
if(path.startsWith('/auth/v1/token')){const exp=Math.floor(Date.now()/1000)+3600;return J({access_token:'x.'+Buffer.from(JSON.stringify({sub:'u1',exp})).toString('base64url')+'.y',token_type:'bearer',expires_in:3600,expires_at:exp,refresh_token:'r',user})}
if(path.startsWith('/auth/v1/user'))return J(user);
if(path.startsWith('/rest/v1/profiles'))return one([{id:'u1',role:'owner',active:true,full_name:'Test Owner'}]);
if(path.startsWith('/rest/v1/seasonal_themes'))return J(themes);
if(path.startsWith('/rest/v1/settings'))return one([{id:1,store_name:'MYFU Café',address:'',phone:'',receipt_footer:'',tin:'',vat_status:'NON-VAT',bir_permit_no:'',bir_min:'',bir_serial:''}]);
return J([]);});
await p.goto('http://127.0.0.1:8123/index.html#/');await p.waitForSelector('#seasonbar',{timeout:15000}).catch(()=>{});
console.log(tag,'customer banner:',await p.locator('#seasonbar').count()?await p.locator('#seasonbar').innerText():'NONE','| data-season:',await p.evaluate(()=>document.documentElement.dataset.season));
await p.click('#spskip').catch(()=>{});await p.waitForTimeout(900);await p.screenshot({path:'/home/claude/work/shots/season_'+tag+'.png'});
await p.goto('http://127.0.0.1:8123/index.html#/login');await p.waitForTimeout(600);await p.fill('#e','o@x.com');await p.fill('#pw','password123');await p.click('button.btn');await p.waitForTimeout(1000);
await p.goto('http://127.0.0.1:8123/index.html#/staff/settings');await p.waitForSelector('#seasoncard',{timeout:15000}).catch(()=>{});
console.log('  staff page banner (expect 0):',await p.locator('#seasonbar').count(),'| owner card:',await p.locator('#seasoncard').count(),'| theme rows:',await p.locator('[data-th]').count());
if(tag==='desktop'){await p.locator('[data-th="t2"] [data-f="a"]').check();await p.locator('[data-th="t2"] [data-thsave]').click();await p.waitForTimeout(500);
await p.selectOption('#th_ov','none');await p.click('#th_ovs');await p.waitForTimeout(500);
await p.click('#th_new');await p.waitForTimeout(500);console.log('  rpc calls:',rpc.map(x=>x.slice(0,130)));}
console.log('  errors:',errs.length?errs:'none')}
await b.close()})();
