/* Global seasonal UI/UX engine.
   One approved theme (from current_theme()) is turned into: colour tokens, glass/button/radius tokens,
   a banner, and optional real animations (snow, lights, ornaments, sparkles, steam, reveal, hover, glow).
   Every animation has its own on/off switch per theme. Nothing blocks clicks (pointer-events:none).
   Reduced-motion users get the colours and static decorations only. */
(()=>{
const ANIMS=['snow','lights','ornaments','sparkles','steam','reveal','hover','banner','glow','transition'];
const HEXR=/^#[0-9a-fA-F]{6}$/;
const hasS=()=>typeof S!=='undefined';
const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const small=()=>innerWidth<640;
const rgb=h=>{const n=parseInt(h.slice(1),16);return[n>>16&255,n>>8&255,n&255]};
const lum=h=>{const f=v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)};const[r,g,b]=rgb(h);return .2126*f(r)+.7152*f(g)+.0722*f(b)};
const rgba=(h,a)=>{const[r,g,b]=rgb(h);return'rgba('+r+','+g+','+b+','+a+')'};
const ratio=(a,b)=>{const x=lum(a),y=lum(b),hi=Math.max(x,y),lo=Math.min(x,y);return(hi+.05)/(lo+.05)};
// readable pair: primary dark enough for white text, accent light enough for dark text
function tokens(t){let[a,b]=lum(t.color1)<=lum(t.color2)?[t.color1,t.color2]:[t.color2,t.color1];
 for(let i=0;i<6&&lum(a)>.14;i++)a=mixc(a,0,.22);
 for(let i=0;i<8&&lum(b)<.28;i++)b=mixc(b,255,.2);
 return{primary:a,accent:b}}
const st={sig:'',raf:0,io:null,mo:null,canvas:null,ctx:null,flakes:[],sparks:[],last:0};
const area=()=>{const p=(location.hash||'#/').split('/'),r=p[1]||'',sub=p[2]||'';
 if(r==='kiosk')return'kiosk';
 if(r==='staff')return['pos','kitchen'].includes(sub)?'work':'staff';
 return'site'};
// ---- CSS (injected once) ----
function css(){if(document.getElementById('seasoncss'))return;const s=document.createElement('style');s.id='seasoncss';s.textContent=`
#fx{position:fixed;inset:0;z-index:30;pointer-events:none;overflow:hidden}#fx canvas{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
#fxtop{position:absolute;left:0;right:0;top:0;height:0;z-index:26;pointer-events:none}
#seasonbar{position:relative;overflow:hidden;transition:opacity .5s ease,transform .5s ease}
#seasonbar.sw{opacity:0;transform:translateY(-6px)}
html[data-fx-banner] #seasonbar::after{content:'';position:absolute;inset:0;background:linear-gradient(100deg,transparent 30%,rgba(255,255,255,.35) 50%,transparent 70%);transform:translateX(-120%);animation:sbsweep 5.5s ease-in-out infinite}
@keyframes sbsweep{0%,55%{transform:translateX(-120%)}100%{transform:translateX(120%)}}
#fxlights{display:flex;justify-content:space-between;align-items:flex-start;height:20px;padding:0 6px;position:relative;z-index:26;pointer-events:none;overflow:hidden;background:linear-gradient(var(--sc1,transparent),transparent)}
#fxlights::before{content:'';position:absolute;left:0;right:0;top:2px;height:8px;border-top:2px solid rgba(0,0,0,.35);border-radius:50%/100% 100% 0 0}
#fxlights i{display:block;width:7px;height:11px;border-radius:50% 50% 45% 45%;margin-top:6px;position:relative;background:var(--bc);box-shadow:0 0 8px 2px var(--bc);animation:twk 1.8s ease-in-out infinite;animation-delay:var(--d)}
@keyframes twk{0%,100%{opacity:1;filter:brightness(1.15)}50%{opacity:.35;filter:brightness(.7)}}
.fxorn{position:absolute;top:0;width:var(--w);transform-origin:50% 0;animation:swing var(--t) ease-in-out infinite alternate;animation-delay:var(--d)}
.fxorn svg{display:block;width:100%;height:auto;overflow:visible;animation:orbspin calc(var(--t)*3) linear infinite}
@keyframes swing{from{transform:rotate(-7deg)}to{transform:rotate(7deg)}}
@keyframes orbspin{0%,100%{transform:rotateY(0)}50%{transform:rotateY(18deg)}}
.im.steamy{position:relative}.im.steamy::before,.im.steamy::after{content:'';position:absolute;left:46%;bottom:36%;width:16px;height:46px;border-radius:50%;background:radial-gradient(closest-side,rgba(255,255,255,.75),transparent);filter:blur(5px);opacity:0;pointer-events:none;animation:steam 3.4s ease-in infinite}
.im.steamy::after{left:56%;animation-delay:1.6s;width:12px}
@keyframes steam{0%{opacity:0;transform:translateY(10px) scaleX(.8)}25%{opacity:.7}100%{opacity:0;transform:translateY(-46px) scaleX(1.7)}}
.rv{opacity:0;transform:translateY(24px);transition:opacity .75s ease,transform .75s cubic-bezier(.2,.7,.2,1)}.rv.in{opacity:1;transform:none}
html[data-fx-hover] .pcard:hover{box-shadow:0 18px 40px rgba(0,0,0,.18),0 0 0 2px var(--gold)}
html[data-fx-hover] .btn:hover{box-shadow:0 8px 22px rgba(0,0,0,.22),0 0 14px var(--gold)}
html[data-fx-glow] .hero .btn:not(.alt),html[data-fx-glow] .tag.gold{animation:glowp 2.8s ease-in-out infinite}
@keyframes glowp{0%,100%{box-shadow:0 0 0 0 rgba(200,162,77,0),0 6px 16px rgba(18,53,36,.22)}50%{box-shadow:0 0 18px 4px var(--sglow,rgba(200,162,77,.55)),0 6px 16px rgba(18,53,36,.22)}}
html.fx-switch *,html.fx-switch *::before,html.fx-switch *::after{transition:background-color .7s ease,color .7s ease,border-color .7s ease,fill .7s ease,box-shadow .7s ease!important}
@media(prefers-reduced-motion:reduce){#fxlights i,.fxorn,.fxorn svg,.im.steamy::before,.im.steamy::after,#seasonbar::after,html[data-fx-glow] .hero .btn,html[data-fx-glow] .tag.gold{animation:none!important}.im.steamy::before,.im.steamy::after{display:none}.rv{opacity:1;transform:none;transition:none}html.fx-switch *{transition:none!important}}
`;document.head.appendChild(s)}
// ---- decorations ----
const el=(tag,id)=>{let e=document.getElementById(id);if(!e){e=document.createElement(tag);e.id=id;e.setAttribute('aria-hidden','true')}return e};
function bauble(c1,c2,id){return'<svg viewBox="0 0 40 70" xmlns="http://www.w3.org/2000/svg"><line x1="20" y1="0" x2="20" y2="'+(id%2?24:34)+'" stroke="rgba(0,0,0,.4)" stroke-width="1.2"/><rect x="15" y="'+(id%2?22:32)+'" width="10" height="6" rx="1.5" fill="#d9b44a"/><circle cx="20" cy="'+(id%2?46:56)+'" r="16" fill="url(#g'+id+')"/><ellipse cx="14" cy="'+(id%2?40:50)+'" rx="4" ry="6" fill="rgba(255,255,255,.45)" transform="rotate(-25 14 '+(id%2?40:50)+')"/><defs><radialGradient id="g'+id+'" cx="35%" cy="30%"><stop offset="0" stop-color="'+c2+'"/><stop offset="1" stop-color="'+c1+'"/></radialGradient></defs></svg>'}
function layers(t,a,on){
 const show=a==='site'||(a==='staff'&&t.style&&t.style.decor_staff);
 const an=t.anims||{};
 // top strip: lights + ornaments, in document flow at the top of the page
 let lights=document.getElementById('fxlights'),top=document.getElementById('fxtop');
 const wantLights=show&&an.lights,wantOrn=show&&an.ornaments;
 if(wantLights){if(!lights){lights=el('div','fxlights');const n=small()?14:30,cols=['#ff4d4d','#ffd54a','#4dd37a','#5aa9ff'];lights.innerHTML=Array.from({length:n},(_,i)=>'<i style="--bc:'+cols[i%4]+';--d:'+((i*.37)%1.8).toFixed(2)+'s;margin-top:'+(6+Math.round(Math.sin(i/n*Math.PI*6)*3+3))+'px"></i>').join('');const bar=document.getElementById('seasonbar');(bar?bar.after.bind(bar):document.body.prepend.bind(document.body))(lights)}}
 else if(lights)lights.remove();
 if(wantOrn){if(!top){top=el('div','fxtop');document.body.prepend(top)}
  const key=small()+'|'+t.color1+t.color2;if(top.dataset.k!==key){top.dataset.k=key;const sm=small(),pos=sm?[[8,0],[86,1]]:[[1,0],[4.5,1],[93,0],[96,1]],cs=[[t.color1,'#fff'],[t.color2,'#fff'],['#d9b44a','#fff6d0'],[t.color1,'#fff']];top.innerHTML=pos.map((p,i)=>'<div class="fxorn" style="left:'+p[0]+'%;--w:'+(sm?20:34+i%2*8)+'px;--t:'+(2.6+i*.5)+'s;--d:-'+(i*.7)+'s">'+bauble(cs[i][0],cs[i][1],i+(p[1]?1:0)+10*i)+'</div>').join('')}}
 else if(top)top.remove();
 // fixed canvas layer
 const wantCanvas=show&&(an.snow||an.sparkles)&&!reduced();
 let fx=document.getElementById('fx');
 if(wantCanvas){if(!fx){fx=el('div','fx');const c=document.createElement('canvas');fx.appendChild(c);document.body.appendChild(fx);st.canvas=c;st.ctx=c.getContext('2d');size();}
  st.snow=!!an.snow;st.spark=!!an.sparkles;st.gold=t.color1;st.gold2=lum(t.color1)>lum(t.color2)?t.color1:t.color2;if(!st.raf){st.last=0;st.raf=requestAnimationFrame(loop)}}
 else{if(fx)fx.remove();cancelAnimationFrame(st.raf);st.raf=0;st.flakes=[];st.sparks=[]}
}
function size(){if(!st.canvas)return;const d=Math.min(devicePixelRatio||1,1.5);st.canvas.width=innerWidth*d;st.canvas.height=innerHeight*d;st.d=d;st.flakes=[];st.sparks=[]}
addEventListener('resize',()=>{clearTimeout(st.rz);st.rz=setTimeout(()=>{size();if(hasS()&&S.season)layers(S.season,area())},250)});
function mkFlake(top){const sm=small();return{x:Math.random()*innerWidth,y:top?-10:Math.random()*innerHeight,r:(sm?1:1.2)+Math.random()*(sm?2:3),vy:.5+Math.random()*1.1,ph:Math.random()*6.28,sw:.3+Math.random()*.8,rot:Math.random()*6.28,rs:(Math.random()-.5)*.03,a:.55+Math.random()*.4}}
function mkSpark(){return{x:Math.random()*innerWidth,y:Math.random()*innerHeight,r:1.5+Math.random()*2.5,ph:Math.random()*6.28,sp:.015+Math.random()*.03,vy:-.08-Math.random()*.2}}
function loop(ts){st.raf=requestAnimationFrame(loop);if(document.hidden)return;const gap=small()?1000/30:1000/45;if(ts-st.last<gap)return;st.last=ts;
 const c=st.ctx,d=st.d||1;if(!c)return;c.setTransform(d,0,0,d,0,0);c.clearRect(0,0,innerWidth,innerHeight);
 if(st.snow){const N=small()?28:60;while(st.flakes.length<N)st.flakes.push(mkFlake(false));
  c.fillStyle='#fff';c.shadowColor='rgba(255,255,255,.6)';c.shadowBlur=3;
  for(const f of st.flakes){f.y+=f.vy;f.ph+=.012*f.sw;f.x+=Math.sin(f.ph)*.5;f.rot+=f.rs;if(f.y>innerHeight+10){Object.assign(f,mkFlake(true))}
   c.globalAlpha=f.a;if(f.r>2.6){c.save();c.translate(f.x,f.y);c.rotate(f.rot);c.lineWidth=1;c.strokeStyle='#fff';c.beginPath();for(let k=0;k<3;k++){const a=k*Math.PI/3;c.moveTo(Math.cos(a)*f.r*1.6,Math.sin(a)*f.r*1.6);c.lineTo(-Math.cos(a)*f.r*1.6,-Math.sin(a)*f.r*1.6)}c.stroke();c.restore()}else{c.beginPath();c.arc(f.x,f.y,f.r,0,6.283);c.fill()}}}
 if(st.spark){const N=small()?8:16;while(st.sparks.length<N)st.sparks.push(mkSpark());c.shadowBlur=10;c.shadowColor='#f6d56b';c.fillStyle='#f6d56b';
  for(const p of st.sparks){p.ph+=p.sp;p.y+=p.vy;if(p.y<-10){p.y=innerHeight+10;p.x=Math.random()*innerWidth}const a=(Math.sin(p.ph)+1)/2;c.globalAlpha=a*.9;const r=p.r*(.6+a*.6);c.beginPath();c.moveTo(p.x,p.y-r*2);c.quadraticCurveTo(p.x,p.y,p.x+r*2,p.y);c.quadraticCurveTo(p.x,p.y,p.x,p.y+r*2);c.quadraticCurveTo(p.x,p.y,p.x-r*2,p.y);c.quadraticCurveTo(p.x,p.y,p.x,p.y-r*2);c.fill()}}
 c.globalAlpha=1;c.shadowBlur=0}
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&hasS())poll()});
// ---- scroll reveal + steam (idempotent scan) ----
const COFFEE=/coffee|latte|americano|espresso|cappuccino|mocha|macchiato|brew|flat white|cortado/i;
function scan(){const t=hasS()&&S.season;if(!t)return;const an=t.anims||{},a=area();
 if(an.steam&&a==='site')document.querySelectorAll('.pcard').forEach(c=>{if(c.dataset.stm)return;c.dataset.stm='1';const n=c.querySelector('.nm'),im=c.querySelector('.im');if(n&&im&&COFFEE.test(n.textContent))im.classList.add('steamy')});
 if(an.reveal&&a==='site'&&!reduced()&&'IntersectionObserver' in window){if(!st.io)st.io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){const n=e.target;st.io.unobserve(n);n.classList.add('in');setTimeout(()=>{n.classList.remove('rv','in')},900)}}),{threshold:.08,rootMargin:'0px 0px -6% 0px'});
  document.querySelectorAll('.pcard,main section,.step').forEach(n=>{if(n.dataset.rv)return;n.dataset.rv='1';const r=n.getBoundingClientRect();n.classList.add('rv');st.io.observe(n)})}}
function watch(){if(st.mo)return;let tm;st.mo=new MutationObserver(()=>{clearTimeout(tm);tm=setTimeout(scan,120)});st.mo.observe(document.body,{childList:true,subtree:true})}
// ---- main apply ----
function clear(){const r=document.documentElement;['--gl-a','--gl-b','--rc','--sc1','--sc2','--sct','--bub1','--bub2','--splash','--sglow'].forEach(k=>r.style.removeProperty(k));ANIMS.forEach(k=>r.removeAttribute('data-fx-'+k));r.removeAttribute('data-season');r.removeAttribute('data-sbtn');
 ['seasonbar','fxlights','fxtop','fx'].forEach(id=>{const e=document.getElementById(id);if(e)e.remove()});document.querySelectorAll('.steamy').forEach(e=>e.classList.remove('steamy'));document.querySelectorAll('[data-stm]').forEach(e=>delete e.dataset.stm);cancelAnimationFrame(st.raf);st.raf=0;try{localStorage.removeItem('myfu_season_cache')}catch(e){}
 if(window.applyTheme)applyTheme()}
window.applySeason=function(force){css();watch();const t=hasS()&&S.season,a=area(),r=document.documentElement;
 if(!t||a==='kiosk'||!HEXR.test(t.color1)||!HEXR.test(t.color2)){if(st.sig!==''||force){st.sig='';clear()}return}
 const sig=[t.slug,t.version,JSON.stringify(t.anims),JSON.stringify(t.style),a,small()].join('|');
 if(sig===st.sig){scan();return}
 const changed=st.sig&&st.sig.split('|').slice(0,4).join('|')!==sig.split('|').slice(0,4).join('|'),an=t.anims||{},sy=t.style||{};
 if(changed&&an.transition&&!reduced()){r.classList.add('fx-switch');setTimeout(()=>r.classList.remove('fx-switch'),1000)}
 st.sig=sig;const k=tokens(t);document.querySelectorAll('.steamy').forEach(e=>e.classList.remove('steamy'));document.querySelectorAll('[data-stm]').forEach(e=>delete e.dataset.stm);
 if(window.paint)paint(k.primary,k.accent);
 r.dataset.season=t.slug;
 r.style.setProperty('--sc1',t.color1);r.style.setProperty('--sc2',t.color2);r.style.setProperty('--sct',(lum(t.color1)+lum(t.color2))/2>.35?'#1a2a21':'#fff');
 r.style.setProperty('--bub1',rgba(t.color1,.38));r.style.setProperty('--bub2',rgba(t.color2,.34));r.style.setProperty('--sglow',rgba(k.accent,.6));r.style.setProperty('--splash',mixc(k.primary,0,.15));
 const G={light:['48%','10px'],normal:['62%','16px'],strong:['78%','24px']}[sy.glass]||['62%','16px'];r.style.setProperty('--gl-a',G[0]);r.style.setProperty('--gl-b',G[1]);r.style.setProperty('--rc',sy.radius==='soft'?'14px':'22px');
 r.dataset.sbtn=sy.buttons==='solid'?'solid':'gradient';
 ANIMS.forEach(n=>{if(an[n]&&!reduced())r.setAttribute('data-fx-'+n,'');else r.removeAttribute('data-fx-'+n)});
 // banner (customer pages only)
 let bar=document.getElementById('seasonbar');
 if(t.banner&&a==='site'){if(!bar){bar=document.createElement('div');bar.id='seasonbar';bar.setAttribute('role','note');document.body.prepend(bar)}
  if(bar.textContent!==t.banner){if(changed&&an.banner&&!reduced()){bar.classList.add('sw');setTimeout(()=>{bar.textContent=t.banner;bar.classList.remove('sw')},450)}else bar.textContent=t.banner}}
 else if(bar)bar.remove();
 layers(t,a);scan();
 try{localStorage.setItem('myfu_season_cache',JSON.stringify(t))}catch(e){}};
// ---- live switching without reload ----
async function poll(){try{const r=await sb.rpc('current_theme');const n=r.data||null,o=S.season;const key=x=>x?x.slug+'|'+x.version+'|'+JSON.stringify(x.anims)+JSON.stringify(x.style)+x.banner+x.color1+x.color2:'';if(key(n)!==key(o)){S.season=n;applySeason(true)}}catch(e){}}
setInterval(()=>{if(!document.hidden)poll()},300000);
addEventListener('hashchange',()=>{if(hasS()&&window.applySeason)setTimeout(applySeason,0)});
// first paint: use the last known theme so the splash and page do not flash the old colours
try{const c=JSON.parse(localStorage.getItem('myfu_season_cache')||'null');if(c&&hasS()){S.season=c;applySeason()}}catch(e){}
})();
