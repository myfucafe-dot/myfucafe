/* Leave, internal messenger and customer support screens. Uses the helpers in index.html. */
(()=>{
const APPROVE=['owner','admin','manager'],SUPPORT=['owner','admin','manager','cashier'];
VIEWS.push(['leave','Leave','appr',STAFF],['messages','Messages','staff',STAFF],['support','Customer chat','store',SUPPORT],['news','Announcements','appr',STAFF]);
GROUP.leave=GROUP.messages='Team';GROUP.support='Sell';GROUP.news='Team';
const me=()=>S.user.id;
const names=async()=>Object.fromEntries((await call(sb.rpc('chat_directory'))).map(p=>[p.id,p]));
const empty=t=>'<div class="empty card">'+t+'</div>';
const bubble=(m,who,mine)=>'<div style="margin:8px 0;text-align:'+(mine?'right':'left')+'"><small style="color:var(--mute)">'+esc(who)+' · '+mdate(m.created_at)+(m.internal?' · internal note':'')+'</small><div class="card" style="display:inline-block;max-width:85%;padding:8px 12px;white-space:pre-wrap;text-align:left;overflow-wrap:anywhere'+(m.internal?';border-style:dashed':'')+'">'+esc(m.body)+'</div></div>';
const composer=extra=>'<textarea id="cm" rows="2" maxlength="2000" aria-label="Message" placeholder="Type a message"></textarea>'+(extra||'')+'<div class="row" style="margin-top:8px"><span></span><button class="btn" id="cs">Send</button></div>';
function onSend(fn){$('#cs').onclick=async()=>{const t=$('#cm').value.trim();if(!t)return;$('#cs').disabled=true;try{await fn(t);$('#cm').value=''}catch(x){toast(x.message)}$('#cs').disabled=false}}
/* Refresh only the message list so typing is not lost. */
async function stream(el,load){let last='';const draw=async()=>{const h=await load();if(h!==last){last=h;el.innerHTML=h;el.scrollTop=el.scrollHeight}};await draw();clearInterval(poll);poll=setInterval(()=>draw().catch(()=>{}),5000);return draw}
const pane='<div id="ml" style="max-height:50vh;overflow:auto;margin-bottom:10px"></div>';

V.leave=async box=>{
 const boss=APPROVE.includes(role());
 const[l,n]=await Promise.all([call(sb.from('leave_applications').select('*').order('created_at',{ascending:false}).limit(100)),names()]);
 $('#pa').innerHTML='<button class="btn" id="nl">Apply for leave</button>';
 box.innerHTML=l.length?l.map(a=>'<div class="card" style="padding:14px 18px;margin-bottom:10px"><div class="row"><b>'+esc((n[a.user_id]||{}).full_name||'Staff')+' · '+hz(a.leave_type)+'</b><span class="tag '+(a.status==='approved'?'ok':a.status==='rejected'?'bad':'warn')+'">'+hz(a.status)+'</span></div><div>'+esc(a.date_from)+' to '+esc(a.date_to)+'</div><div style="color:var(--mute)">'+esc(a.reason)+(a.decision_note?' · '+esc(a.decision_note):'')+'</div>'+(boss&&a.status==='pending'&&a.user_id!==me()?'<p><button class="btn sm" data-ok="'+a.id+'">Approve</button> <button class="btn sm alt" data-no="'+a.id+'">Reject</button></p>':'')+'</div>').join(''):empty('No leave applications yet.');
 $('#nl').onclick=()=>form('Apply for leave',[{l:'Type',o:['vacation','sick','emergency','unpaid','other'].map(t=>[t,hz(t)])},{l:'From',t:'date'},{l:'To',t:'date'},{l:'Reason'}],'Submit',async([t,f,to,why])=>{await call(sb.rpc('request_leave',{p_type:t,p_from:f||null,p_to:to||null,p_reason:why}));document.querySelector('.modal').remove();toast('Leave submitted');V.leave(box)});
 box.querySelectorAll('[data-ok],[data-no]').forEach(b=>b.onclick=()=>{const yes=!!b.dataset.ok;form(yes?'Approve leave':'Reject leave',[{l:'Note (optional)'}],'Confirm',async([note])=>{await call(sb.rpc('decide_leave',{p_id:b.dataset.ok||b.dataset.no,p_approve:yes,p_note:note}));document.querySelector('.modal').remove();V.leave(box)})});
};

V.messages=async box=>{
 const n=await names(),[cs,ms]=await Promise.all([call(sb.from('conversations').select('*').order('created_at',{ascending:false})),call(sb.from('conversation_members').select('*'))]);
 const label=c=>c.title||ms.filter(m=>m.conversation_id===c.id&&m.user_id!==me()).map(m=>(n[m.user_id]||{}).full_name||'Staff').join(', ');
 $('#pa').innerHTML='<button class="btn" id="nc">New chat</button>';
 const list=()=>{clearInterval(poll);box.innerHTML=cs.length?cs.map(c=>'<button class="card line" style="width:100%;text-align:left;padding:14px 18px;margin-bottom:10px" data-c="'+c.id+'"><b>'+esc(label(c))+'</b></button>').join(''):empty('No conversations yet.');box.querySelectorAll('[data-c]').forEach(b=>b.onclick=()=>open(b.dataset.c))};
 async function open(id){const c=cs.find(x=>x.id===id);box.innerHTML='<button class="btn sm alt" id="bk">Back</button><h3>'+esc(c?label(c):'Chat')+'</h3>'+pane+composer();$('#bk').onclick=list;
  const draw=await stream($('#ml'),async()=>(await call(sb.from('messages').select('*').eq('conversation_id',id).order('id',{ascending:false}).limit(100))).reverse().map(m=>bubble(m,(n[m.sender_id]||{}).full_name||'Staff',m.sender_id===me())).join('')||empty('Say hello.'));
  call(sb.rpc('mark_conversation_read',{p_conv:id})).catch(()=>{});
  onSend(async t=>{await call(sb.rpc('send_message',{p_conv:id,p_body:t}));await draw()})}
 $('#nc').onclick=()=>{const staff=Object.values(n).filter(p=>p.is_staff&&p.id!==me()),m=document.createElement('div');m.className='modal';
  m.innerHTML='<div style="max-height:90vh;overflow:auto;width:min(440px,100%)"><h3 style="font-size:26px">New chat</h3><p class="sub">Pick one person for a direct message, or several for a group.</p>'+(staff.length?staff.map(p=>'<label class="row" style="justify-content:flex-start;gap:8px;margin-top:6px"><input type="checkbox" style="width:auto;min-height:0" data-p="'+p.id+'"> '+esc(p.full_name||p.role)+' <small style="color:var(--mute)">'+esc(hz(p.role))+'</small></label>').join(''):'<div class="empty">No other staff yet.</div>')+'<label for="gt">Group name (optional)</label><input id="gt" maxlength="80"><div class="err" id="ge"></div><div class="row" style="margin-top:12px"><button class="btn alt" id="gx">Cancel</button><button class="btn" id="gs">Start</button></div></div>';
  document.body.appendChild(m);$('#gx',m).onclick=()=>m.remove();
  $('#gs',m).onclick=async()=>{const ids=[...m.querySelectorAll('[data-p]:checked')].map(i=>i.dataset.p);if(!ids.length){$('#ge',m).textContent='Choose at least one person.';return}try{await call(sb.rpc('start_conversation',{p_members:ids,p_title:$('#gt',m).value}));m.remove();V.messages(box)}catch(x){$('#ge',m).textContent=x.message}}};
 list();
};

V.support=async box=>{
 const list=async()=>{clearInterval(poll);const n=await names(),cs=await call(sb.from('support_conversations').select('*').order('created_at',{ascending:false}).limit(100));
  box.innerHTML=cs.length?cs.map(c=>'<button class="card line" style="width:100%;text-align:left;padding:14px 18px;margin-bottom:10px" data-c="'+c.id+'"><div style="flex:1"><b>'+esc((n[c.customer_id]||{}).full_name||c.guest_name||'Customer')+(c.guest_token?' (guest)':'')+'</b><div style="color:var(--mute)">'+mdate(c.created_at)+'</div></div><span class="tag">'+hz(c.status)+'</span></button>').join(''):empty('No customer chats yet.');
  box.querySelectorAll('[data-c]').forEach(b=>b.onclick=()=>open(cs.find(c=>c.id===b.dataset.c),n))};
 async function open(c,n){const done=['resolved','closed'].includes(c.status);
  box.innerHTML='<button class="btn sm alt" id="bk">Back</button> <button class="btn sm alt" id="am">Assign to me</button> <button class="btn sm" id="rs">Mark resolved</button>'+pane+(done?'':composer('<label><input type="checkbox" id="in" style="width:auto;min-height:0"> Internal note (customer cannot see)</label>'));
  $('#bk').onclick=list;
  const up=(s,a,msg)=>async()=>{try{await call(sb.rpc('support_update',{p_conv:c.id,p_status:s,p_assignee:a}));toast(msg);if(s)list()}catch(x){toast(x.message)}};
  $('#am').onclick=up(null,me(),'Assigned to you');$('#rs').onclick=up('resolved',null,'Resolved');
  const draw=await stream($('#ml'),async()=>(await call(sb.from('support_messages').select('*').eq('conversation_id',c.id).order('id').limit(300))).map(m=>bubble(m,(m.is_ai?'AI assistant':((n[m.sender_id]||{}).full_name||(m.from_staff?'Staff':'Customer'))),m.from_staff)).join(''));
  if(!done)onSend(async t=>{await call(sb.rpc('support_send',{p_conv:c.id,p_body:t,p_internal:$('#in').checked}));await draw()})}
 await list();
};

V.news=async box=>{
 const[l,ak]=await Promise.all([call(sb.from('announcements').select('*').order('created_at',{ascending:false}).limit(50)),call(sb.from('announcement_acks').select('*').eq('user_id',me()))]);
 const seen=new Set(ak.map(a=>a.announcement_id));
 if(APPROVE.includes(role())){$('#pa').innerHTML='<button class="btn" id="na">Post announcement</button>';$('#na').onclick=()=>form('Post announcement',[{l:'Title'},{l:'Message'},{l:'Must acknowledge?',o:[['','No'],['1','Yes']]}],'Post',async([t,b,m])=>{await call(sb.rpc('post_announcement',{p_title:t,p_body:b,p_mandatory:!!m}));document.querySelector('.modal').remove();V.news(box)})}
 box.innerHTML=l.length?l.map(a=>'<div class="card" style="padding:14px 18px;margin-bottom:10px"><b>'+esc(a.title)+'</b><div style="white-space:pre-wrap">'+esc(a.body)+'</div><small style="color:var(--mute)">'+mdate(a.created_at)+(seen.has(a.id)?' · acknowledged':'')+'</small>'+(a.mandatory&&!seen.has(a.id)?'<p><button class="btn sm" data-a="'+a.id+'">I have read this</button></p>':'')+'</div>').join(''):empty('No announcements yet.');
 box.querySelectorAll('[data-a]').forEach(b=>b.onclick=async()=>{try{await call(sb.rpc('ack_announcement',{p_id:b.dataset.a}));V.news(box)}catch(x){toast(x.message)}});
};

/* Show unacknowledged mandatory announcements once a staff member is signed in. */
let asked=null;
async function prompt_(){
 if(!isStaff()||asked===me()||!location.hash.startsWith('#/staff'))return;asked=me();
 const[l,ak]=await Promise.all([call(sb.from('announcements').select('*').eq('mandatory',true).order('created_at',{ascending:false}).limit(20)),call(sb.from('announcement_acks').select('*').eq('user_id',me()))]);
 const todo=l.filter(a=>!ak.some(k=>k.announcement_id===a.id));
 const next=()=>{const a=todo.shift();if(!a)return;const m=document.createElement('div');m.className='modal';
  m.innerHTML='<div style="max-height:90vh;overflow:auto"><h3 style="font-size:26px">'+esc(a.title)+'</h3><p style="white-space:pre-wrap">'+esc(a.body)+'</p><button class="btn" id="ok">I have read this</button></div>';
  document.body.appendChild(m);$('#ok',m).onclick=async()=>{try{await call(sb.rpc('ack_announcement',{p_id:a.id}));m.remove();next()}catch(x){toast(x.message)}}};
 next();
}
setInterval(()=>prompt_().catch(()=>{asked=null}),1500);


/* Support hours come from Settings > Customer chat. Times are Asia/Manila. */
function supportNote(){const c=S.content||{},o=c.support_open,cl=c.support_close;let open=true;
 if(o&&cl){const n=new Date(new Date().toLocaleString('en-US',{timeZone:'Asia/Manila'})),m=n.getHours()*60+n.getMinutes(),f=t=>{const[h,mm]=t.split(':').map(Number);return h*60+mm};open=f(o)<=f(cl)?(m>=f(o)&&m<f(cl)):(m>=f(o)||m<f(cl))}
 const hrs=o&&cl?' Support hours: '+o+' to '+cl+' (Philippine time).':'';
 return open?(c.support_welcome||'Send us a message. Our team replies here as soon as they can.')+hrs:(c.support_offline||'We are closed now. Leave a message and we will reply when we open.')+hrs}
/* Customer side: floating button for signed-in customers. */
const fab=document.createElement('button');fab.className='btn';fab.textContent='Chat with MYFU';fab.style.display='none';
fab.style.cssText='position:fixed;right:14px;bottom:calc(76px + env(safe-area-inset-bottom));z-index:30;box-shadow:0 6px 18px rgba(0,0,0,.2)';document.body.appendChild(fab);
let timer;
const fast=d=>{let n=0;const b=setInterval(()=>{d().catch(()=>{});if(++n>=28)clearInterval(b)},1500)};
const askAI=tok=>{try{sb.functions.invoke('support-ai',{body:tok?{token:tok}:{}}).catch(()=>{})}catch(e){}};
const PK='myfu_support_prefs',DEF={show:true,auto:true,scroll:true,checkout:true,payment:true,restore:6};
const prefs=()=>{try{return Object.assign({},DEF,JSON.parse(localStorage.getItem(PK)||'{}'))}catch(e){return Object.assign({},DEF)}};
const savePrefs=o=>{try{localStorage.setItem(PK,JSON.stringify(o))}catch(e){}};
let lastScroll=0;addEventListener('scroll',()=>{lastScroll=Date.now()},{passive:true});
fab.style.transition='opacity .25s ease,transform .25s ease';
const sync=()=>{const page=location.hash.split('/')[1]||'';const staff=S.profile&&S.profile.active&&S.profile.role!=='customer';
 if(staff||['kiosk','staff','stafflogin','login'].includes(page)){fab.style.display='none';return}
 const P=prefs();let hide=!P.show;
 if(!hide&&P.auto){
  if(P.scroll&&Date.now()-lastScroll<P.restore*1000)hide=true;
  if(P.checkout&&page==='cart')hide=true;
  if(P.payment&&page==='track')hide=true;
  if(document.querySelector('.modal'))hide=true;
 }
 fab.style.display=hide?'none':'';
 if(page==='account'&&!document.getElementById('sprefs')){const mine=document.getElementById('mine');if(mine)mine.insertAdjacentHTML('afterend',prefsCard(P))}};
const prefsCard=P=>'<div class="card" id="sprefs" style="padding:18px 20px;margin-top:22px"><h3 style="font-size:26px">Customer support</h3><p class="sub">Need help? Chat with us any time, even if the floating button is hidden.</p><p><button class="btn" id="sp-open" type="button">Chat with support</button></p><h4 style="margin:14px 0 6px">Support button</h4>'+[['show','Show the floating support button'],['auto','Hide it automatically when it gets in the way'],['scroll','Hide while I scroll'],['checkout','Hide during checkout'],['payment','Hide while a payment is being processed']].map(x=>'<label style="display:flex;gap:10px;align-items:center;margin:6px 0;font-weight:500"><input type="checkbox" data-sp="'+x[0]+'" style="width:auto;min-height:0"'+(P[x[0]]?' checked':'')+'> '+x[1]+'</label>').join('')+'<label for="sp-rs" style="margin-top:8px">Bring it back after (seconds without scrolling)</label><select id="sp-rs">'+[3,6,10,20,30].map(n=>'<option value="'+n+'"'+(P.restore===n?' selected':'')+'>'+n+'</option>').join('')+'</select></div>';
addEventListener('change',e=>{const t=e.target;if(!t||!t.closest)return;const c=t.closest('[data-sp]'),r=t.closest('#sp-rs');if(!c&&!r)return;const P=prefs();if(c)P[c.dataset.sp]=c.checked;if(r)P.restore=+r.value||6;savePrefs(P);sync()});
addEventListener('click',e=>{if(e.target.closest&&e.target.closest('#sp-open'))fab.onclick()});
setInterval(()=>{if(!document.hidden)sync()},1000);
fab.onclick=async()=>{
 if(!(S.profile&&S.profile.active&&S.profile.role==='customer'))return guestChat();
 const m=document.createElement('div');m.className='modal';
 m.innerHTML='<div style="width:min(440px,100%);max-height:90vh;overflow:auto"><div class="row"><h3 style="font-size:26px">MYFU Support</h3><button class="btn sm alt" id="cx">Close</button></div><p style="color:var(--mute)">'+esc(supportNote())+'</p>'+pane+composer()+'</div>';
 document.body.appendChild(m);
 const close=()=>{clearInterval(timer);m.remove()};$('#cx',m).onclick=close;
 let id=null,last='';
 const draw=async()=>{if(!m.isConnected)return clearInterval(timer);const c=await call(sb.from('support_conversations').select('*').order('created_at',{ascending:false}).limit(1));
  const ms=c[0]?await call(sb.from('support_messages').select('*').eq('conversation_id',c[0].id).order('id').limit(300)):[];
  id=c[0]&&['open','pending'].includes(c[0].status)?c[0].id:null;
  const h=ms.map(x=>bubble(x,x.from_staff?(x.is_ai?'MYFU assistant (AI)':'MYFU team'):'You',!x.from_staff)).join('')+(c[0]&&!id?'<p style="color:var(--mute)">This chat was resolved. Send a message to start a new one.</p>':'');
  if(h!==last){last=h;$('#ml',m).innerHTML=h;$('#ml',m).scrollTop=1e9}};
 onSend(async t=>{await call(sb.rpc('support_send',{p_conv:id,p_body:t,p_internal:false}));await draw();askAI(null);fast(draw)});
 try{await draw()}catch(x){toast(x.message)}timer=setInterval(()=>draw().catch(()=>{}),5000);
};

/* Guests: no account needed. A secret token in this browser identifies the chat. */
function guestChat(){
 const K='myfu_guest_chat';let tok=null,nm='';try{const x=JSON.parse(localStorage.getItem(K)||'null');if(x){tok=x.t;nm=x.n||''}}catch(e){}
 const m=document.createElement('div');m.className='modal';
 m.innerHTML='<div style="width:min(440px,100%);max-height:90vh;overflow:auto"><div class="row"><h3 style="font-size:26px">MYFU Support</h3><button class="btn sm alt" id="cx">Close</button></div><p style="color:var(--mute)">'+esc(supportNote())+' No account needed.</p>'+(tok?'':'<label>Your name<input id="gn" maxlength="60" autocomplete="name" value="'+esc(nm)+'"></label>')+pane+composer()+'</div>';
 document.body.appendChild(m);let t2;const close=()=>{clearInterval(t2);m.remove()};$('#cx',m).onclick=close;
 let last='',done=false;
 const draw=async()=>{if(!m.isConnected)return clearInterval(t2);if(!tok)return;const j=await call(sb.rpc('guest_chat_read',{p_token:tok}));
  if(!j){try{localStorage.removeItem(K)}catch(e){}tok=null;return}
  done=['resolved','closed'].includes(j.status);
  const h=j.messages.map(x=>bubble(x,x.from_staff?(x.is_ai?'MYFU assistant (AI)':'MYFU team'):'You',!x.from_staff)).join('')+(done?'<p style="color:var(--mute)">This chat was resolved. Send a message to start a new one.</p>':'');
  if(h!==last){last=h;$('#ml',m).innerHTML=h;$('#ml',m).scrollTop=1e9}};
 onSend(async t=>{const name=($('#gn',m)||{}).value||nm;const r=await call(sb.rpc('guest_chat_send',{p_token:done?null:tok,p_name:name,p_body:t}));tok=r;nm=name;try{localStorage.setItem(K,JSON.stringify({t:tok,n:nm}))}catch(e){}const g=$('#gn',m);if(g)g.closest('label').remove();done=false;await draw();askAI(tok);fast(draw)});
 draw().catch(()=>{});t2=setInterval(()=>draw().catch(()=>{}),5000);
}
})();
