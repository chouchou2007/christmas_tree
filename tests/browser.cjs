const { chromium }=require('playwright');
const {pathToFileURL}=require('url');
const path=require('path');
const assert=require('node:assert/strict');

const file=process.env.TREE_FILE||path.join(__dirname,'..','index.html');
const url=pathToFileURL(path.resolve(file)).href;

async function launch(){
 const browser=await chromium.launch({channel:process.env.TEST_CHANNEL||'chrome',headless:true,args:['--enable-unsafe-swiftshader','--disable-background-networking']});
 const context=await browser.newContext({acceptDownloads:true,viewport:{width:1280,height:800},offline:true});
 const errors=[];
 const open=async (target=url)=>{
  const page=await context.newPage();
  page.on("request", r=>{if(/^https?:/.test(r.url()))errors.push("Unexpected network request")});
  page.setDefaultTimeout(8000);
  page.on('pageerror',e=>{errors.push(e.message);console.error('ERROR',e.message)});
  page.on('console',m=>{if(['error','warning'].includes(m.type())){console.log(m.type(),m.text().slice(0,180));if(m.type()==='error')errors.push(m.text().slice(0,180))}});
  await page.goto(target);
  assert.equal(page.url(),target);
  assert.match(await page.title(),/星光圣诞树/);
  await page.evaluate(()=>ready);
  assert.equal(await page.locator('#warning').textContent(),'');
  assert(await page.locator('#stage #art').isVisible());
  return page;
 };
 return {browser,open,errors,context};
}
module.exports={launch,url};
