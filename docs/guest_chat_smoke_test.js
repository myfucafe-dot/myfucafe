const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await (await b.newContext({viewport:{width:390,height:800}})).newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
let msgs=[],sent=[];
await p.route('**/api/**',async r=>{const path=new URL(r.request().url()).pathname.replace(/^\/api/,'');let body=null;try{body=JSON.parse(r.request().postData()||'null')}catch(e){}
const J=o=>r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(o)});
if(path.endsWith('/guest_chat_send')){sent.push(body);msgs.push({from_staff:false,body:body.p_body,created_at:new Date().toISOString()});return J('aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee')}
if(path.endsWith('/guest_chat_read')){return J({status:'open',messages:msgs.concat(msgs.length?[{from_staff:true,body:'We open at 8am',created_at:new Date().toISOString()}]:[])})}
return J([]);});
await p.goto('http://127.0.0.1:8123/index.html#/');await p.waitForTimeout(1200);
console.log('fab visible (guest):',await p.locator('button:has-text("Chat with MYFU")').isVisible());
await p.click('button:has-text("Chat with MYFU")');await p.fill('#gn','Ana');await p.fill('#cm','Open today?');await p.click('#cs');await p.waitForTimeout(800);
const txt=await p.locator('.modal').innerText();console.log('sent:',JSON.stringify(sent),'| shows staff reply:',/We open at 8am/.test(txt),'| name box gone:',await p.locator('#gn').count()===0);
await p.screenshot({path:'/home/claude/work/shots/guest_chat.png'});
await p.click('#cx');await p.goto('http://127.0.0.1:8123/index.html#/stafflogin');await p.waitForTimeout(1300);console.log('fab on stafflogin hidden:',!(await p.locator('button:has-text("Chat with MYFU")').isVisible()));
console.log('errors:',errs.length?errs:'none');await b.close()})();
