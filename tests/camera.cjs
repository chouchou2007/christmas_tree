const {chromium}=require('playwright');
const {url}=require('./browser.cjs');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:process.env.TEST_CHANNEL||'chrome',headless:true,args:['--enable-unsafe-swiftshader','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']});
 try{
  const p=await browser.newPage({viewport:{width:1024,height:680},offline:true});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  p.on('console',m=>{if(['error','warning'].includes(m.type()))console.log(m.type(),m.text().slice(0,130))});
  await p.goto(url);await p.evaluate(()=>ready);
  await p.locator('#cam').click();
  await p.waitForFunction(()=>handMode||camSession===null,null,{timeout:35000});
  console.log('Offline hand model:',await p.locator('#status').textContent(),await p.locator('#toast').textContent());
  assert(await p.evaluate(()=>handMode&&!!camSession.worker));
  await p.waitForFunction(()=>el('status').textContent.includes('手势已开启'),null,{timeout:15000});
  await p.mouse.move(200,220);await p.locator('#manageBtn').click();
  assert(await p.evaluate(()=>manager.open&&el('aim').hidden&&hand.trail.length===0));
  await p.keyboard.press('Escape');await p.mouse.move(210,230);await p.locator('#cam').click();
  assert(await p.evaluate(()=>!handMode&&!camSession&&el('status').hidden));
  console.log('PASS offline simulated camera, worker inference, pause for manager, shutdown');
  assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
