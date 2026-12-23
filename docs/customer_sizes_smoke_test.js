const {chromium}=require('playwright');
const cats=[{id:'c1',name:'Iced Coffee',sort_order:1},{id:'c2',name:'Sparkling',sort_order:2}];
const mk=(code,name,price,c)=>({id:code,code,name,price,category_id:c,active:true,image:null});
const prods=[mk('SP04','Blue Ocean Soda - L',99,'c2'),mk('SP03','Blue Ocean Soda - M',79,'c2'),mk('SP02','Blue Ocean Soda - S',59,'c2'),mk('IC1','Comfort Latte',140,'c1')];
(async()=>{const b=await chromium.launch();
for(const [tag,vp] of [['d',{width:1280,height:800}],['m',{width:390,height:800}]]){
 const ctx=await b.newContext({viewport:vp});const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.route('**/api/**',async r=>{const path=new URL(r.request().url()).pathname.replace(/^\/api/,'');const J=o=>r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(o)});
  if(path.startsWith('/rest/v1/products'))return J(prods);if(path.startsWith('/rest/v1/categories'))return J(cats);
  if(path.startsWith('/rest/v1/store_status'))return J({id:1,accepting_orders:true,hours:''});return J([]);});
 await p.goto('http://127.0.0.1:8123/index.html#/menu');await p.waitForSelector('.pcard');
 console.log(tag,'cards:',(await p.locator('.pcard .nm').allInnerTexts()).join(' | '),'| prices:',(await p.locator('.pcard .pr').allInnerTexts()).join(' | '));
 await p.click('.pcard[data-open="Blue Ocean Soda"]');await p.waitForSelector('.dsheet');
 console.log(tag,'sizes:',(await p.locator('.szb').allInnerTexts()).join(' | ').replace(/\n/g,' '),'| default on:',await p.locator('.szb.on b').innerText());
 await p.screenshot({path:'shots/'+tag+'_sheet.png'});
 await p.click('[data-sz="SP04"]');await p.click('[data-d="1"]');console.log(tag,'add btn:',await p.locator('.dadd').innerText());
 await p.click('.dadd');await p.waitForTimeout(300);console.log(tag,'sheet closed:',await p.locator('.dsheet').count()===0,'| badge:',await p.locator('.cartbtn b').innerText(),'| bar:',(await p.locator('.cbar').innerText()).replace(/\n/g,' '));
 await p.click('.pcard[data-open="Comfort Latte"]');await p.waitForSelector('.dsheet');console.log(tag,'single-size sizes:',await p.locator('.szb').count());await p.keyboard.press('Escape');console.log(tag,'esc closes:',await p.locator('.dsheet').count()===0);
 await p.goto('http://127.0.0.1:8123/index.html#/cart');await p.waitForSelector('.line');console.log(tag,'cart:',(await p.locator('.line').allInnerTexts()).join(' / ').replace(/\n/g,' '));
 console.log(tag,'errors:',errs.length?errs:'none');await ctx.close()}
await b.close()})();
