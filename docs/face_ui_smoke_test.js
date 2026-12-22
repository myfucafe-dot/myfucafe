const {chromium}=require('playwright');const http=require('http'),fs=require('fs'),path=require('path');
const ROOT='/home/claude/myfucafe/apps/site/public',SCR='/home/claude/work/shots/',VID=process.env.VID||'/tmp/claude-0/-home-claude/4d15ab7c-3f5f-5f90-9a60-706fd60f47f7/scratchpad/face.y4m';
const hdr={};fs.readFileSync(ROOT+'/_headers','utf8').split('\n').slice(1).forEach(l=>{const m=l.match(/^\s+([\w-]+):\s*(.*)$/);if(m)hdr[m[1]]=m[2]});
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.bin':'application/octet-stream','.jpg':'image/jpeg','.svg':'image/svg+xml'};
const srv=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p==='/')p='/index.html';const f=path.join(ROOT,p);if(!f.startsWith(ROOT)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end()}r.writeHead(200,{...hdr,'Content-Type':MIME[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r)}).listen(8130);
const store={tpl:{},calls:[]};
const dist=(a,b)=>Math.sqrt(a.reduce((s,x,i)=>s+(x-b[i])**2,0));
const best=d=>{let b=null;for(const [u,ts] of Object.entries(store.tpl)){const m=Math.min(...ts.map(t=>dist(t,d)));if(!b||m<b.d)b={u,d:m}}return b};
async function mk(b,who){
 const ctx=await b.newContext({viewport:{width:1100,height:800},permissions:['camera']});const p=await ctx.newPage();const errs=[],csp=[];
 p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{const t=m.text();if(/Content Security Policy|Refused to/i.test(t))csp.push(t.slice(0,160))});
 const prof={mgr:{id:'umgr',role:'manager',active:true,full_name:'Test Manager'},kiosk:{id:'uk',role:'kitchen',active:true,full_name:'Counter Kiosk'}}[who];
 await p.route('**/api/**',async r=>{const u=new URL(r.request().url()),path=u.pathname.replace(/^\/api/,''),acc=r.request().headers()['accept']||'';let body=null;try{body=JSON.parse(r.request().postData()||'null')}catch(e){}
  const J=(o,s=200)=>r.fulfill({status:s,contentType:'application/json',body:JSON.stringify(o)});
  const user={id:prof.id,aud:'authenticated',role:'authenticated',email:who+'@staff.myfu.invalid',app_metadata:{},user_metadata:{},created_at:new Date().toISOString()};
  if(path.startsWith('/auth/v1/token')){const exp=Math.floor(Date.now()/1000)+3600;return J({access_token:'x.'+Buffer.from(JSON.stringify({sub:prof.id,exp,role:'authenticated'})).toString('base64url')+'.y',token_type:'bearer',expires_in:3600,expires_at:exp,refresh_token:'r',user})}
  if(path.startsWith('/auth/v1/user'))return J(user);
  if(path.startsWith('/rest/v1/profiles'))return acc.includes('vnd.pgrst.object')?J(prof):J([prof]);
  if(path.startsWith('/rest/v1/settings'))return J({face_retention_days:60});
  if(path.startsWith('/rest/v1/site_content'))return J(process.env.LIVEOFF?[{key:'face_liveness',value:'off'}]:[]);
  if(path.startsWith('/rest/v1/rpc/')){const fn=path.split('/').pop();store.calls.push([who,fn]);
   if(fn==='face_roster')return J([{id:'ua',name:'Alice Test',username:'alice',role:'cashier',samples:(store.tpl.ua||[]).length,consented_at:new Date().toISOString(),withdrawn_at:null,kiosk:false},{id:'uk',name:'Counter Kiosk',username:'kiosk1',role:'kitchen',samples:0,kiosk:true}]);
   if(fn==='enroll_face'){store.enroll=body;store.tpl[body.p_user]=body.p_descriptors;return J(body.p_descriptors.length)}
   if(fn==='kiosk_ready')return J(who==='kiosk');
   if(fn==='kiosk_identify'){store.ident=body;const m=best(body.p_desc);store.lastDist=m&&m.d;if(m&&m.d<=.45)return J({matched:true,user_id:m.u,name:'Alice Test',next:['time_in'],distance:m.d});return J({matched:false})}
   if(fn==='kiosk_punch'){store.punch=body;const m=best(body.p_desc);if(!m||m.d>.45)return J({code:'P0001',message:'Face not recognised'},400);return J({name:'Alice Test',event:body.p_event,at:new Date().toISOString()})}
   if(fn==='kiosk_request_manual'){store.manual=body;return J('MYFU-ATT-TEST-0001')}
   if(fn==='kiosk_log')return J({punches:[],attempts:[]});
   return J(null)}
  return J([]);});
 return {ctx,p,errs,csp}}
(async()=>{const b=await chromium.launch({args:['--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream','--use-file-for-fake-video-capture='+VID]});
 const T=Date.now();const lap=s=>console.log(((Date.now()-T)/1000).toFixed(1)+'s',s);
 // ---- manager enrols
 let {ctx,p,errs,csp}=await mk(b,'mgr');
 await p.goto('http://127.0.0.1:8130/#/login');await p.fill('#e','mgr');await p.fill('#pw','password123');await p.click('#go');await p.waitForTimeout(800);
 await p.goto('http://127.0.0.1:8130/#/staff/faces');await p.waitForSelector('[data-en]');lap('roster visible; rows='+await p.locator('.tbl tbody tr').first().innerText().then(t=>t.replace(/\s+/g,' ')));
 await p.click('[data-en="ua"]');await p.waitForSelector('#fc');await p.check('#fc');
 await p.waitForFunction(()=>/Look straight/.test(document.querySelector('#fn')?.textContent||'')||document.querySelector('#fe')?.textContent,{timeout:60000});
 lap('camera/models: '+(await p.locator('#fn').innerText())+' | err='+await p.locator('#fe').innerText());
 for(let i=0;i<3;i++){await p.click('#fg');await p.waitForFunction(n=>new RegExp('captured: '+n).test(document.querySelector('#fn')?.textContent||'')||document.querySelector('#fe')?.textContent,i+1,{timeout:60000});await p.waitForTimeout(400);lap('sample '+(i+1)+': '+await p.locator('#fn').innerText()+' '+await p.locator('#fe').innerText());if(await p.locator('#fe').innerText())break}
 await p.screenshot({path:SCR+'face_enroll.png'});
 if(await p.locator('#fs:visible').count()){await p.click('#fs');await p.waitForTimeout(800)}
 lap('enroll_face sent: '+(store.enroll?store.enroll.p_descriptors.length+' samples, lengths '+store.enroll.p_descriptors.map(d=>d.length).join(',')+', notice '+store.enroll.p_notice:'NO'));
 await p.screenshot({path:SCR+'face_roster.png'});lap('errors '+JSON.stringify(errs)+' csp '+JSON.stringify(csp));await ctx.close();
 const bk=process.env.VID2?await chromium.launch({args:['--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream','--use-file-for-fake-video-capture='+process.env.VID2]}):b;
 // ---- kiosk recognises
 ({ctx,p,errs,csp}=await mk(bk,'kiosk'));
 await p.goto('http://127.0.0.1:8130/#/kiosk');await p.fill('#ku','kiosk1');await p.fill('#kp','password123');await p.click('#kg');
 const iv=process.env.DEBUG?setInterval(async()=>{try{console.log('   ..',await p.locator('#km').innerText(),'|',await p.locator('#ks').innerText(),'|',await p.getAttribute('#kf','class'))}catch(e){}},2500):0;
 await p.waitForFunction(()=>/Hello,|not recognised|Could not confirm|cannot start/i.test(document.querySelector('#km')?.textContent||''),{timeout:60000});clearInterval(iv);
 lap('kiosk says: '+await p.locator('#km').innerText()+' | '+await p.locator('#ks').innerText()+' | dist='+(store.lastDist&&store.lastDist.toFixed(3)));
 await p.screenshot({path:SCR+'face_kiosk_match.png'});
 await p.screenshot({path:SCR+'face_kiosk_countdown.png'});lap('countdown text: '+await p.locator('#ks').innerText()+' | frame='+await p.getAttribute('#kf','class'));
 if((await p.locator('#km').innerText()).startsWith('Hello')){await p.waitForFunction(()=>/recorded|Not saved/.test(document.querySelector('#km')?.textContent||''),{timeout:15000});lap('AUTO punch (no tap): frame='+await p.getAttribute('#kf','class')+' | ');lap('after punch: '+await p.locator('#km').innerText()+' | '+await p.locator('#ks').innerText()+' | photo bytes='+(store.punch?store.punch.p_photo.length:0)+' prefix='+(store.punch?store.punch.p_photo.slice(0,23):''));await p.screenshot({path:SCR+'face_kiosk_done.png'})}
 lap('errors '+JSON.stringify(errs)+' csp '+JSON.stringify(csp));await ctx.close();
 if(process.env.SKIP3){await b.close();srv.close();return}
 // ---- kiosk does not recognise -> manual request
 store.tpl={};({ctx,p,errs,csp}=await mk(bk,'kiosk'));
 await p.goto('http://127.0.0.1:8130/#/kiosk');await p.fill('#ku','kiosk1');await p.fill('#kp','password123');await p.click('#kg');
 await p.waitForFunction(()=>/Hello,|not recognised|Could not confirm|cannot start/i.test(document.querySelector('#km')?.textContent||''),{timeout:90000});
 lap('unenrolled kiosk says: '+await p.locator('#km').innerText());
 lap('manual request button on kiosk: '+await p.locator('#kmn').count()+' | name list: '+await p.locator('#mu').count()+' | buttons: '+(await p.locator('#kb button').allInnerTexts()).join(' / '));await p.screenshot({path:SCR+'face_kiosk_nomatch.png'})
 lap('errors '+JSON.stringify(errs)+' csp '+JSON.stringify(csp));await ctx.close();await b.close();srv.close()})().catch(e=>{console.log('FAIL',e.message);process.exit(1)});
