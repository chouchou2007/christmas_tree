const {launch}=require('./browser.cjs');
const assert=require('node:assert/strict');
(async()=>{
 const {browser,open,errors}=await launch();
 try{
  const page=await open();
  const outcomes=await page.evaluate(()=>{
   const result=[];
   function verify(label,actual,expected){result.push({label,actual,expected,pass:expected===actual})}
   function palm(side,x,{tips=0,fist=false,score=.99,y=.57}={}){
    const p=Array.from({length:21},()=>({x,y}));
    p[0]={x,y:y+.105};
    for(let i=5;i<=17;i+=4){
      const offset=(i-11)*.009;
      for(let j=0;j<=3;j++)p[i+j]={x:x+offset+(j===3?tips:0), y:y-.055*j};
      if(fist)p[i+3]={x:x+offset,y:y+.045};
    }
    p[4]={x:x+.105,y:y+.025};
    return {side,p,score};
   }
   const left=(x,opts)=>palm('Left',x,opts),right=(opts)=>palm('Right',.23,opts);
   let now=4000;
   function feed(...hands){handSignals(hands,now);now+=50}
   function rest(n=9,x=.72){for(let i=0;i<n;i++)feed(right(),left(x))}
   function reset(){replay();finish();resetHand();now+=1000}
   reset();
   for(let i=0;i<80;i++)feed(right());
   verify('right alone spreads',expanded,true);verify('single right hand does not turn',targetYaw,0);
   rest(70);
   verify('open right + motionless left',targetYaw,0);
   for(let i=0;i<10;i++)feed(right({fist:true}));
   verify('right fist gathers',expanded,false);
   reset();rest();
   for(let i=0;i<5;i++)feed(right(),left(.72,{tips:(i+1)*.06}));
   verify('stationary wrist with moving fingertips',targetYaw,0);
   reset();rest();
   feed(right(),left(.70));feed(right());feed(right(),left(.5));feed(right(),left(.48));
   verify('lost left then re-detected elsewhere',targetYaw,0);
   reset();rest();
   for(let i=1;i<=5;i++)feed(right(),left(.72-i*.045,{score:.59}));
   verify('uncertain handedness',targetYaw,0);
   reset();rest();
   feed(right(),left(.70));feed(right(),left(.36));feed(right(),left(.32));
   verify('palm abruptly jumps between tracks',targetYaw,0);
   reset();rest();
   for(let i=1;i<=5;i++)feed(right(),left(.72-i*.045));
   verify('deliberate swipe when expanded',targetYaw,Math.PI/4);
   for(let i=1;i<=5;i++)feed(right(),left(.495+i*.045));
   rest(20);verify('one turn during return and rest',targetYaw,Math.PI/4);
   for(let i=1;i<=5;i++)feed(right(),left(.72+i*.04));
   verify('opposite swipe after rest',targetYaw,0);
   reset();rest();
   for(let i=0;i<70;i++)feed(right(),left(.72+Math.sin(i)*.009,{y:.57+Math.cos(i)*.015}));
   verify('camera jitter',targetYaw,0);
   reset();rest();for(let i=0;i<6;i++)feed(right(),left(.72,{y:.57-i*.045}));
   verify('vertical movement',targetYaw,0);
   reset();feed(right());now+=700;feed(right());
   verify('two isolated detections are not a held right hand',expanded,false);
   reset();frameAt(15,0,0);
   const target=painter.placed.find(v=>v.o.photo&&v.alpha>.8);
   const point=left(.55);
   point.p[8]={x:.5-(target.x/1600-.5)/1.56,y:.44+(target.y/900-.5)/1.4};
   point.p[4]={x:.85,y:.45};
   const pinch=structuredClone(point);pinch.p[4]={...pinch.p[8]};
   feed(point);feed(point);feed(pinch);
   verify('pinch previews the targeted picture',viewer.open&&viewIndex===target.index,true);
   for(let i=0;i<12;i++)feed();
   feed(pinch);verify('same pinch after tracking dropout keeps preview open',viewer.open,true);
   feed(point);feed(point);now+=500;feed(pinch);
   verify('release and pinch again closes preview',viewer.open,false);
   reset();rest();
   // Run the production WebGL shader for a visible star and read positions, not just JS yaw.
   const gl=document.createElement('canvas').getContext('webgl2'),program=gl.createProgram();
   for(const [type,src] of [[gl.VERTEX_SHADER,pointsVS],[gl.FRAGMENT_SHADER,pointsFS]]){
     let s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);
     if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
     gl.attachShader(program,s)
   }
   gl.transformFeedbackVaryings(program,['gl_Position'],gl.INTERLEAVED_ATTRIBS);
   gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
   gl.useProgram(program);
   const buf=gl.createBuffer();gl.bindBuffer(gl.TRANSFORM_FEEDBACK_BUFFER,buf);gl.bufferData(gl.TRANSFORM_FEEDBACK_BUFFER,16,gl.DYNAMIC_READ);gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER,0,buf);
   gl.enable(gl.RASTERIZER_DISCARD);
   gl.vertexAttrib4f(0,50,290,45,3);gl.vertexAttrib4f(1,1,1,1,1);gl.vertexAttrib4f(2,.4,.11,.7,4);
   function at(t,a){
     for(const [k,v] of Object.entries({t,yaw:a,progress:3,spread:+expanded,scale:1,snow:1}))gl.uniform1f(gl.getUniformLocation(program,k),v);
     gl.beginTransformFeedback(gl.POINTS);gl.drawArrays(gl.POINTS,0,1);gl.endTransformFeedback();
     const out=new Float32Array(4);gl.getBufferSubData(gl.TRANSFORM_FEEDBACK_BUFFER,0,out);
     if(gl.getError()!==0||out[3]!==1||Math.abs(out[0])>1)throw Error('star not visible');
     return Math.round((out[0]+1)*800*10)/10;
   }
   let x=at(16,0),later=at(36,0);
   verify('expanded star x after 20s (logical pixels)',later,x);
   verify('expanded star moves with a real turn',Math.abs(x-at(16,Math.PI/4))>1,true);
   return result;
  });
  console.table(outcomes);
  const count=await page.getByRole('button',{name:'管理照片',exact:true}).count();
  console.log('photo manager entry:',count);
  const slots=await page.evaluate(()=>[0,1,10,19,20,21,24,25].map(n=>[n,objects(null,n).filter(o=>o.photo).length]));
  console.table(slots);
  assert.deepEqual(errors,[]);
  assert.equal(outcomes.filter(r=>!r.pass).length,0);
  if(!process.env.MOTION_ONLY){
   assert.equal(count,1);
   for(let [n,slotsUsed] of slots)assert.equal(slotsUsed,Math.min(n,24));
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
