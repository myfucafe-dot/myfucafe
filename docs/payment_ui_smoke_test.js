const {chromium}=require('playwright');
const TOK='11111111-2222-3333-4444-555555555555';
const prods=[{id:'1',code:'SP03',name:'Blue Ocean Soda - M',price:79,category_id:'c',active:true}];
(async()=>{const b=await chromium.launch();
for(const mode of ['ok','notconfigured','gateway']){
 const ctx=await b.newContext({viewport:{width:1100,height:800}});const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));let placed=null,payCalls=0;
 await p.route('https://checkout.paymongo.com/**',r=>r.fulfill({status:200,contentType:'text/html',body:'<h1>PAYMONGO PAGE</h1>'}));
 await p.route('**/api/**',async r=>{const u=new URL(r.request().url());const path=u.pathname.replace(/^\/api/,'');const J=(o,s=200)=>r.fulfill({status:s,contentType:'application/json',body:JSON.stringify(o)});
  if(path.startsWith('/functions/v1/create-payment')){const body=JSON.parse(r.request().postData()||'{}');payCalls++;
    if(mode==='notconfigured')return J({error:'not_configured'},503);
    if(body.token==='probe')return J({error:'Bad request'},400);
    if(mode==='gateway')return J({error:'gateway'},502);
    return J({checkout_url:'https://checkout.paymongo.com/cs_test'})}
  if(path.startsWith('/rest/v1/rpc/place_order')){placed=JSON.parse(r.request().postData());return J({order_no:'ON1',token:TOK,total:79})}
  if(path.startsWith('/rest/v1/rpc/track_order'))return J({order_no:'ON1',status:'received',payment_status:'pending',payment_method:'GCASH',order_type:'PICK-UP',total:79,items:[{name:'Blue Ocean Soda - M',qty:1,line_total:79}]});
  if(path.startsWith('/rest/v1/products'))return J(prods);if(path.startsWith('/rest/v1/store_status'))return J({id:1,accepting_orders:true});return J([]);});
 await p.addInitScript(()=>localStorage.setItem('myfu_cart',JSON.stringify([{code:'SP03',name:'Blue Ocean Soda (Medium)',price:79,qty:1}])));
 await p.goto('http://127.0.0.1:8123/index.html#/cart');await p.waitForSelector('#place');await p.waitForTimeout(600);
 const opts=await p.locator('#o_m option').allInnerTexts();console.log(mode,'options:',opts.join(' | '),'| selected:',await p.locator('#o_m').inputValue());
 await p.fill('#o_n','Test');await p.fill('#o_p','09171234567');await p.click('#place');await p.waitForTimeout(1200);
 console.log(mode,'p_method sent:',placed&&placed.p_method,'| url:',p.url().replace('http://127.0.0.1:8123/index.html',''),'| body:',(await p.locator('body').innerText()).slice(0,60).replace(/\n/g,' '));
 if(mode!=='ok'){const t=await p.locator('#paynow').count();console.log(mode,'pay button on track:',t,'| message:',(await p.locator('#pe').innerText().catch(()=>''))||'(none)');
   if(mode==='gateway'){await p.click('#paynow');await p.waitForTimeout(500);console.log(mode,'after click msg:',await p.locator('#pe').innerText())}}
 console.log(mode,'errors:',errs.length?errs:'none');await ctx.close()}
await b.close()})();
