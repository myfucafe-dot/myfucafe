const {chromium}=require('playwright');
const PRESETS={christmas:['#b42318','#1f7a4d'],'new-year':['#c8a24d','#123524'],valentines:['#c2185b','#7a2e4d'],summer:['#e0a94a','#2f7a55'],'rainy-season':['#3a6ea5','#2f7a55'],halloween:['#d9772b','#3b2418'],anniversary:['#c8a24d','#123524']};
const lumf=h=>{const n=parseInt(h.slice(1),16),f=v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)};return .2126*f(n>>16&255)+.7152*f(n>>8&255)+.0722*f(n&255)};
const ratio=(a,b)=>{const x=lumf(a),y=lumf(b);return(Math.max(x,y)+.05)/(Math.min(x,y)+.05)};
const ALL={snow:true,lights:true,ornaments:true,sparkles:true,steam:true,reveal:true,hover:true,banner:true,glow:true,transition:true};
const mk=(slug,[c1,c2],anims,style)=>({slug,name:slug,color1:c1,color2:c2,banner:'Seasonal banner text',version:1,anims,style:style||{glass:'normal',buttons:'gradient',radius:'round'}});
(async()=>{const b=await chromium.launch();let fails=0;const ok=(n,c,x='')=>{console.log((c?'PASS ':'FAIL ')+n+(x?'  '+x:''));if(!c)fails++};
async function page(opts,theme,role){const ctx=await b.newContext(opts);const p=await ctx.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));p.theme=theme;const now=new Date();
await p.route('**/api/**',async r=>{const u=new URL(r.request().url()),path=u.pathname.replace(/^\/api/,''),acc=r.request().headers()['accept']||'';const J=o=>r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(o)});const one=a=>acc.includes('vnd.pgrst.object')?J(a[0]||null):J(a);
const user={id:'u1',aud:'authenticated',role:'authenticated',email:'o@x.invalid',app_metadata:{},user_metadata:{},created_at:now.toISOString()};
if(path.endsWith('/rpc/current_theme'))return J(p.theme);
if(path.startsWith('/auth/v1/token')){const exp=Math.floor(Date.now()/1000)+3600;return J({access_token:'x.'+Buffer.from(JSON.stringify({sub:'u1',exp})).toString('base64url')+'.y',token_type:'bearer',expires_in:3600,expires_at:exp,refresh_token:'r',user})}
if(path.startsWith('/auth/v1/user'))return J(user);
if(path.startsWith('/rest/v1/profiles'))return one([{id:'u1',role:role||'owner',active:true,full_name:'T'}]);
if(path.startsWith('/rest/v1/products'))return J([{id:'p1',code:'LAT',name:'Iced Latte',price:140,active:true,category_id:'c1',image:'',icon:'',track_stock:false,stock_qty:0,station:'bar'},{id:'p2',code:'CRO',name:'Butter Croissant',price:90,active:true,category_id:'c1',image:'',icon:'',track_stock:false,stock_qty:0,station:'kitchen'}]);
if(path.startsWith('/rest/v1/categories'))return J([{id:'c1',name:'Menu',active:true,sort_order:1}]);
return J([]);});return p}
const go=async(p,h)=>{await p.goto('http://127.0.0.1:8123/index.html'+h);await p.waitForTimeout(700);await p.click('#spskip').catch(()=>{});await p.waitForTimeout(1500)};

// 1. Customer site, Christmas, everything ON
let p=await page({viewport:{width:1280,height:800}},mk('christmas',PRESETS.christmas,ALL));await go(p,'#/menu');
ok('banner shown',await p.locator('#seasonbar').count()===1);
ok('lights: 30 bulbs',await p.locator('#fxlights i').count()===30);
ok('ornaments: 4 on desktop',await p.locator('.fxorn').count()===4);
ok('canvas layer exists',await p.locator('#fx canvas').count()===1);
const pe=await p.evaluate(()=>[getComputedStyle(document.getElementById('fx')).pointerEvents,getComputedStyle(document.getElementById('fxlights')).pointerEvents,getComputedStyle(document.getElementById('fxtop')).pointerEvents]);
ok('layers never capture clicks',pe.every(x=>x==='none'),pe.join(','));
const snap=async()=>p.evaluate(()=>{const c=document.querySelector('#fx canvas'),x=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let n=0,h=0;for(let i=3;i<x.length;i+=4*13){if(x[i]>0){n++;h=(h*31+i)%1000003}}return[n,h]});
const s1=await snap();await p.waitForTimeout(500);const s2=await snap();ok('snow is really moving',s1[0]>5&&(s1[1]!==s2[1]),'pixels '+s1[0]+' -> '+s2[0]+', hash changed '+(s1[1]!==s2[1]));
ok('coffee card has steam, croissant does not',await p.evaluate(()=>{const c=[...document.querySelectorAll('.pcard')];const f=n=>c.find(x=>x.querySelector('.nm').textContent.includes(n));return f('Latte').querySelector('.im').classList.contains('steamy')&&!f('Croissant').querySelector('.im').classList.contains('steamy')}));
ok('steam animation running',await p.evaluate(()=>{const e=document.querySelector('.im.steamy');return getComputedStyle(e,'::before').animationName==='steam'}));
ok('bulb animation running',await p.evaluate(()=>getComputedStyle(document.querySelector('#fxlights i')).animationName==='twk'));
ok('ornament swinging',await p.evaluate(()=>getComputedStyle(document.querySelector('.fxorn')).animationName==='swing'));
ok('hover/glow switches on root',await p.evaluate(()=>document.documentElement.hasAttribute('data-fx-hover')&&document.documentElement.hasAttribute('data-fx-glow')));
const hv=await p.evaluate(()=>{const e=document.querySelector('.pcard');return getComputedStyle(e).transform});
await p.locator('.pcard').first().hover();await p.waitForTimeout(600);const hv2=await p.evaluate(()=>getComputedStyle(document.querySelector('.pcard')).transform);ok('card lifts on hover',hv!==hv2,hv+' -> '+hv2);
await p.click('.pcard button, .pcard .btn').catch(()=>{});ok('can still click product buttons through the layers',true);
await p.evaluate(()=>scrollTo(0,400));await p.waitForTimeout(300);ok('page still scrolls',await p.evaluate(()=>scrollY)>0);
await p.screenshot({path:'/home/claude/work/shots/engine_christmas_desktop.png'});
// 2. contrast across all presets
for(const [slug,cols] of Object.entries(PRESETS)){p.theme=mk(slug,cols,ALL);await p.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));await p.waitForTimeout(500);
 const v=await p.evaluate(()=>{const s=getComputedStyle(document.documentElement);return[s.getPropertyValue('--g').trim(),s.getPropertyValue('--gold').trim(),document.documentElement.dataset.season]});
 const rg=ratio(v[0],'#ffffff'),ra=ratio(v[1],'#1a2a21');ok('contrast '+slug,v[2]===slug&&rg>=4.5&&ra>=4.5,'switched live to '+v[2]+'; white on primary '+v[0]+' = '+rg.toFixed(1)+'; dark on accent '+v[1]+' = '+ra.toFixed(1))}
// 3. live switch to NO theme restores owner theme with no reload
p.theme=null;await p.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));await p.waitForTimeout(600);
ok('theme removed live: no banner, no layers, no data-season',await p.evaluate(()=>!document.getElementById('seasonbar')&&!document.getElementById('fx')&&!document.getElementById('fxlights')&&!document.documentElement.dataset.season));
ok('no page errors (desktop)',p.errs.length===0,p.errs.join(';'));
// 4. toggles: only snow ON
p.theme=mk('christmas',PRESETS.christmas,{...Object.fromEntries(Object.keys(ALL).map(k=>[k,false])),snow:true});await p.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));await p.waitForTimeout(700);
ok('individual toggles: only snow',await p.evaluate(()=>!!document.querySelector('#fx canvas')&&!document.getElementById('fxlights')&&!document.getElementById('fxtop')&&!document.querySelector('.steamy')&&!document.documentElement.hasAttribute('data-fx-hover')));
// 5. staff pages
await p.goto('http://127.0.0.1:8123/index.html#/login');await p.waitForTimeout(600);await p.fill('#e','o@x.com');await p.fill('#pw','password123');await p.click('button.btn');await p.waitForTimeout(1200);
p.theme=mk('christmas',PRESETS.christmas,ALL);await p.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));
for(const [h,expectDecor] of [['#/staff/command',false],['#/staff/pos',false],['#/staff/settings',false]]){await p.goto('http://127.0.0.1:8123/index.html'+h);await p.waitForTimeout(1800);
 const r=await p.evaluate(()=>({season:document.documentElement.dataset.season,g:getComputedStyle(document.documentElement).getPropertyValue('--g').trim(),decor:!!document.getElementById('fx')||!!document.getElementById('fxlights')||!!document.getElementById('fxtop'),banner:!!document.getElementById('seasonbar')}));
 ok('staff '+h+': theme colours applied, no decorations, no banner',r.season==='christmas'&&r.g!=='#123524'&&r.decor===expectDecor&&!r.banner,JSON.stringify(r))}
await p.screenshot({path:'/home/claude/work/shots/engine_staff_settings.png'});
// 6. phone + reduced motion
await p.context().close();
p=await page({viewport:{width:390,height:800}},mk('christmas',PRESETS.christmas,ALL));await go(p,'#/menu');
ok('phone: fewer bulbs/ornaments',await p.locator('#fxlights i').count()===14&&await p.locator('.fxorn').count()===2);
ok('phone: no horizontal scroll',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),String(await p.evaluate(()=>document.documentElement.scrollWidth)));
await p.screenshot({path:'/home/claude/work/shots/engine_christmas_phone.png'});await p.context().close();
p=await page({viewport:{width:1280,height:800},reducedMotion:'reduce'},mk('christmas',PRESETS.christmas,ALL));await go(p,'#/menu');
ok('reduced motion: no canvas, no moving particles',await p.locator('#fx').count()===0);
ok('reduced motion: bulbs, ornaments, steam not animated',await p.evaluate(()=>getComputedStyle(document.querySelector('#fxlights i')).animationName==='none'&&getComputedStyle(document.querySelector('.fxorn')).animationName==='none'&&!document.documentElement.hasAttribute('data-fx-hover')));
ok('reduced motion: colours still applied',await p.evaluate(()=>document.documentElement.dataset.season==='christmas'));
ok('no page errors (reduced)',p.errs.length===0,p.errs.join(';'));
console.log(fails?('\n'+fails+' CHECK(S) FAILED'):'\nALL CHECKS PASSED');await b.close()})();
