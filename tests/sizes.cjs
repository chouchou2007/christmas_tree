const {launch}=require('./browser.cjs');
const assert=require('node:assert/strict');
(async()=>{
 const {browser,open,errors}=await launch();
 try{
  const p=await open();
  await p.locator('#manageBtn').click();
  const problems=[];
  for(let [w,h] of [[1280,800],[1366,768],[1920,1080],[390,844],[360,740],[320,568],[720,380],[1024,600],[480,320],[740,500]]){
   await p.setViewportSize({width:w,height:h});
   const metrics=await p.evaluate(()=>{
    const btns=Array.from(grid.children),b=btns[0].getBoundingClientRect(),below=btns.find(el=>el.getBoundingClientRect().top>b.top+2);
    const gap=below?below.getBoundingClientRect().top-b.bottom:0;
    const clipped=[...manager.querySelectorAll('button:not(.thumb)')].filter(b=>{const r=b.getBoundingClientRect();return r.left<0||r.right>innerWidth||r.top<0||r.bottom>innerHeight}).map(b=>b.id);
    return {rowGap:gap.toFixed(1),scrollableHeight:grid.scrollHeight-grid.clientHeight,clipped};
   });
   console.log(w,h,metrics);if(metrics.clipped.length||+metrics.rowGap<5)problems.push({w,h,metrics});
  }
  await p.setViewportSize({width:1280,height:800});
  await p.locator('#previewPhoto').click();await p.keyboard.press('ArrowRight');await p.keyboard.press('Escape');
  if(await p.locator('#grid [aria-pressed=true]').getAttribute('data-number')!=='2')problems.push('the preview did not select the last seen photo');
  assert.deepEqual(errors,[]);assert.deepEqual(problems,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e.message.slice(0,420));process.exitCode=1});
