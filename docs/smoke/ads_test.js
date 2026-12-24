const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();
for(const [vp,tag] of [[{width:1280,height:900},'desktop'],[{width:390,height:900},'phone']]){
const p=await (await b.newContext({viewport:vp})).newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));const now=new Date();const calls=[];let keyset=false;
const drafts=[{id:'d1',product_name:'Iced Latte',caption:'Cool down with an Iced Latte for PHP 140.00.',cta:'Order online at MYFU Café',status:'draft',source:'ai',created_at:now.toISOString()}];
await p.route('**/api/**',async r=>{const u=new URL(r.request().url()),path=u.pathname.replace(/^\/api/,''),acc=r.request().headers()['accept']||'';let body=null;try{body=JSON.parse(r.request().postData()||'null')}catch(e){}
const J=o=>r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(o)});const one=a=>acc.includes('vnd.pgrst.object')?J(a[0]||null):J(a);
const user={id:'u1',aud:'authenticated',role:'authenticated',email:'o@x.invalid',app_metadata:{},user_metadata:{},created_at:now.toISOString()};
if(path.includes('/functions/v1/ads-ai')){calls.push(body.action);if(body.action==='status')return J({key_present:false,enabled:true,paused:false,emergency_stop:false,mode:'manual',active:false,state:'blocked: ANTHROPIC_API_KEY is not set',last_success:null,last_error:null,scheduler:'not configured (drafts are generated when the Owner presses Generate)',counts:{draft:1},facebook:{connected:false,note:'No Meta Page access token. Nothing can be published.'},activity:[]});return J({status:'blocked',reason:'ANTHROPIC_API_KEY is not set in Supabase Secrets'})}
if(/\/rpc\/(save_ads_settings|review_ad_draft)$/.test(path)){calls.push(path.split('/').pop()+JSON.stringify(body).slice(0,90));return J(null)}
if(path.startsWith('/auth/v1/token')){const exp=Math.floor(Date.now()/1000)+3600;return J({access_token:'x.'+Buffer.from(JSON.stringify({sub:'u1',exp})).toString('base64url')+'.y',token_type:'bearer',expires_in:3600,expires_at:exp,refresh_token:'r',user})}
if(path.startsWith('/auth/v1/user'))return J(user);
if(path.startsWith('/rest/v1/profiles'))return one([{id:'u1',role:'owner',active:true,full_name:'Test Owner'}]);
if(path.startsWith('/rest/v1/ads_settings'))return one([{id:1,enabled:true,mode:'manual',frequency:'weekly',hours:'',objective:'',caption_style:'friendly',paused:false,emergency_stop:false}]);
if(path.startsWith('/rest/v1/ad_drafts'))return J(drafts);
return J([]);});
await p.goto('http://127.0.0.1:8123/index.html#/login');await p.waitForTimeout(500);await p.click('#spskip').catch(()=>{});await p.fill('#e','o@x.com');await p.fill('#pw','password123');await p.click('button.btn');await p.waitForTimeout(1000);
await p.goto('http://127.0.0.1:8123/index.html#/staff/ads');await p.waitForSelector('#adgen',{timeout:15000}).catch(()=>{});
const t=await p.locator('#adst').innerText().catch(()=>'(none)');console.log(tag,'status card:',t.replace(/\n+/g,' | ').slice(0,330));
if(tag==='desktop'){await p.click('#adgen');await p.waitForTimeout(700);console.log(' generate error shown:',await p.locator('#adge').innerText());
await p.click('[data-ar="d1:approve"]');await p.waitForTimeout(500);await p.click('#ad_sv');await p.waitForTimeout(500);console.log(' calls:',calls)}
await p.screenshot({path:'/home/claude/work/shots/ads_'+tag+'.png'});console.log(' errors:',errs.length?errs:'none')}
await b.close()})();
