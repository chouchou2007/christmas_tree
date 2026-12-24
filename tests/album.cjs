const {launch}=require('./browser.cjs');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');
const path=require('node:path'),os=require('node:os'),fs=require('node:fs');

(async()=>{
 const {browser,open,errors}=await launch();
 const folder=fs.mkdtempSync(path.join(os.tmpdir(),'holiday-test-'));
 try{
  const p=await open();
  const count=page=>page.evaluate(()=>painter.photos.length);
  const click=async id=>{
   await p.mouse.move(114,130);await p.mouse.move(116,131);
   await p.locator('#'+id).click()
  };
  const n=await count(p);
  console.log('Starting album size',n);
  const issues=[];
  if(n!==12)issues.push('Expected 12 seasonal sample photos on a fresh start');
  // Restore the examples to exercise import independently of the startup state.
  if(n!==12){await click('guide');await click('restore')}
  async function fixture(width,color){
   const b64=await p.evaluate(({width,color})=>{
    const canvas=document.createElement('canvas');canvas.width=width;canvas.height=80;
    const ctx=canvas.getContext('2d');ctx.fillStyle=color;ctx.fillRect(0,0,width,80);
    return canvas.toDataURL().split(',')[1]
   },{width,color});
   return {name:width+'.png',mimeType:'image/png',buffer:Buffer.from(b64,'base64')};
  }
  const blue=await fixture(160,'blue'),gold=await fixture(120,'gold'),red=await fixture(75,'red');
  const bad={name:'bad.png',mimeType:'image/png',buffer:Buffer.from('oops')};
  async function pick(id,files){
   const pending=p.waitForEvent('filechooser');await click(id);
   await (await pending).setFiles(files);
   await p.locator('#manager[open]').waitFor();
   await p.waitForFunction(()=>!document.querySelector('#addPhotos').disabled);
  }
  const cards=p.locator('#grid .thumb');
  await pick('importBtn',[blue,gold]);
  if(await cards.count()!==2)issues.push('First import left user photos behind the samples');
  await click('cancelPhotos');assert.equal(await count(p),12);
  await click('manageBtn');await pick('replaceAll',[blue,gold,bad]);assert.equal(await cards.count(),2);
  await pick('addPhotos',[red]);assert.equal(await cards.count(),3);
  await cards.nth(1).click();await click('deletePhoto');assert.equal(await cards.count(),2);
  await click('undoPhotos');assert.equal(await cards.count(),3);
  await click('moveEarlier');await click('previewPhoto');
  assert.equal(await p.locator('#picture canvas').evaluate(el=>el.width),120);
  await p.keyboard.press('ArrowRight');await p.keyboard.press('Escape');
  assert.equal(await cards.nth(1).getAttribute('aria-pressed'),'true');
  await pick('replacePhoto',[bad]);assert.equal(await cards.count(),3);
  await pick('replacePhoto',[red]);await click('deletePhoto');
  await cards.first().dragTo(cards.last());
  await click('applyPhotos');
  assert.deepEqual(await p.evaluate(()=>painter.photos.map(c=>c.width)),[75,120]);
  await pick('importBtn',[blue]);assert.equal(await cards.count(),3);
  const save=async name=>{
   const pending=p.waitForEvent('download',{timeout:30000});
   await click('savePhotos');
   const download=await pending, dest=path.join(folder,name+'.html');
   await download.saveAs(dest);assert.equal(await download.failure(),null);
   const html=fs.readFileSync(dest,'utf8');
   if(html.includes('src="assets/')){issues.push('Export still requires local asset files');return}
   const q=await open(pathToFileURL(dest).href);
   assert.equal(await q.locator('dialog[open]').count(),0);
   assert.equal(await q.locator('#grid .thumb').count(),0);
   const widths=await q.evaluate(()=>painter.photos.map(c=>c.width));
   assert.deepEqual(widths,name==='empty'?[]:[75,120,160]);
   assert.equal(await q.evaluate(()=>ASSETS.model.length>1000000),true);
   await q.close()
  };
  await save('edited');
  await click('manageBtn');await click('clearPhotos');await save('empty');
  await p.evaluate(()=>{yaw=targetYaw=Math.PI;finish()});
  await click('guide');await click('restore');
  await p.evaluate(()=>frameAt(15));
  if(!await p.evaluate(()=>painter.placed.some(p=>p.o.photo)))issues.push('Restoring samples left an empty back facing the user');
  assert.deepEqual(errors,[]);assert.deepEqual(issues,[]);
  console.log('PASS offline import, preview, edit, cancel, reorder, two portable exports, restore, no HTTP requests');
 }finally{await browser.close();fs.rmSync(folder,{recursive:true,force:true})}
})().catch(e=>{console.error(e);process.exitCode=1});
