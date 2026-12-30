/* Adapted from the original LAB-137 Crumb game's soot palette, body path, fur and eyes.
   The front and behind-glass views share a single character/position. */
(function(){
"use strict";
const palette=['#565b50','#353a34','#222824'];
function drawCrumb(ctx,x,y,size,time,opts={}){
 ctx.save();ctx.translate(x,y);ctx.scale(size*(opts.squash?1+opts.squash*.09:1),size*(opts.squash?1-opts.squash*.13:1));
 const walking=opts.walking, shadow=opts.silhouette, bounce=walking?Math.sin(time*8)*2:opts.celebrate?-Math.abs(Math.sin(time*8))*13:0;
 for(let i=0;i<4;i++){let xx=(i-1.5)*17,yy=walking?Math.sin(time*13+i*2)*4:0;ctx.strokeStyle=shadow?'#35484a':'#353733';ctx.lineWidth=5;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(xx,-9);ctx.quadraticCurveTo(xx-4,3,xx-7,yy+5);ctx.stroke();}
 ctx.translate(0,-29+bounce);if(opts.celebrate)ctx.rotate(Math.sin(time*7)*.18);
 const body=ctx.createRadialGradient(-14,-19,4,8,5,47);body.addColorStop(0,palette[0]);body.addColorStop(.45,palette[1]);body.addColorStop(1,palette[2]);ctx.fillStyle=shadow?'#344749':body;
 ctx.beginPath();for(let i=0;i<=120;i++){const a=i/120*Math.PI*2,r=36+Math.sin(i*2.71)*2.6+Math.cos(i*1.13)*2;const xx=Math.cos(a)*r,yy=Math.sin(a)*r*.9;i?ctx.lineTo(xx,yy):ctx.moveTo(xx,yy);}ctx.closePath();ctx.fill();
 ctx.lineWidth=.8;for(let i=0;i<78;i++){const a=i*2.399,r=34+Math.sin(i*5.1)*3,xx=Math.cos(a)*r,yy=Math.sin(a)*r*.9;ctx.strokeStyle=shadow?'#344749':i%3?palette[1]:palette[0]+'88';ctx.beginPath();ctx.moveTo(xx*.91,yy*.91);ctx.quadraticCurveTo(xx*1.12+Math.sin(i)*3,yy*1.1,xx*1.15,yy*1.15);ctx.stroke();}
 if(!shadow){
  const gaze=opts.peek?0:Math.sin(time*.85)*2.2,dy=opts.peek?2:0,closed=Math.sin(time*.9)>.998;
  for(const xx of [-12,12]){ctx.fillStyle='#d8bd75';ctx.beginPath();ctx.ellipse(xx+gaze*.2,-5,6,closed?.7:7.5,0,0,7);ctx.fill();if(!closed){ctx.fillStyle='#202824';ctx.beginPath();ctx.ellipse(xx+gaze,-4+dy,2.4,4.4,0,0,7);ctx.fill();ctx.fillStyle='#fff5cb';ctx.beginPath();ctx.arc(xx+gaze-1,-7+dy,1.2,0,7);ctx.fill();}}
  ctx.strokeStyle='#1b221d';ctx.lineWidth=1.7;ctx.beginPath();ctx.moveTo(-4,10);ctx.quadraticCurveTo(0,opts.celebrate?17:11,4,10);ctx.stroke();
 }
 ctx.restore();
}
// Switchback stairs, from the bottom toward the top. Each flight has seven treads.
const flights=[[[.12,.94],[.85,.68]],[[.85,.66],[.15,.39]],[[.15,.37],[.83,.10]]];
function drawStairs(ctx,size){
 ctx.save();ctx.scale(size,size);ctx.strokeStyle='#6a7c7f';ctx.lineWidth=.014;ctx.globalAlpha=.62;ctx.lineJoin='round';
 for(const [a,b] of flights){
  const steps=9;ctx.beginPath();ctx.moveTo(...a);
  for(let i=1;i<=steps;i++){let x=a[0]+(b[0]-a[0])*i/steps,y=a[1]+(b[1]-a[1])*i/steps;ctx.lineTo(x,a[1]+(b[1]-a[1])*(i-1)/steps);ctx.lineTo(x,y);}ctx.stroke();
  ctx.beginPath();ctx.moveTo(a[0],a[1]+.045);ctx.lineTo(b[0],b[1]+.045);ctx.stroke();
  ctx.globalAlpha=.32;ctx.beginPath();ctx.moveTo(a[0],a[1]-.115);ctx.lineTo(b[0],b[1]-.115);ctx.stroke();ctx.globalAlpha=.62;
  for(let i=0;i<=3;i++){let t=i/3,x=a[0]+(b[0]-a[0])*t,y=a[1]+(b[1]-a[1])*t;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x,y-.115);ctx.stroke();}
 }
 ctx.restore();
}
function interpolate(a,b,t){return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];}
function stairPoint(t){
 const phase=Math.max(0,Math.min(2.9999,t*3)),i=Math.floor(phase),u=phase-i;return interpolate(flights[i][0],flights[i][1],u);
}
/* Etching is a deterministic, physically subtle luminance texture, generated
   once per panel size rather than a repeating pattern or overlay photo. */
function etch(canvas,size,ratio){
 const d=Math.min(1200,Math.max(256,Math.round(size*ratio)));
 if(canvas.width===d&&canvas.height===d&&canvas.dataset.etched==='1')return;
 canvas.width=d;canvas.height=d;canvas.dataset.etched='1';
 const c=canvas.getContext('2d'),im=c.createImageData(d,d),pixels=im.data;
 let seed=912784;function rnd(){seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return (seed>>>0)/4294967296;}
 for(let y=0;y<d;y++)for(let x=0;x<d;x++){
  const k=(y*d+x)*4,rough=rnd(),fine=rnd();
  // Tiny high/low points mimic randomly etched microscopic facets.
  const value=Math.max(20,Math.min(235,Math.round(128+(rough-.5)*133+(fine-.5)*38)));
  pixels[k]=pixels[k+1]=pixels[k+2]=value;pixels[k+3]=Math.round(105+fine*65);
 }
 c.putImageData(im,0,0);
}
const SCALE_UP=1.15, BUTTON_IDS=['settings','hint','new','back'];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const mix=(a,b,u)=>a+(b-a)*u;
const smooth=u=>u*u*(3-2*u);
window.CrumbScene=function(behind,front,texture){
 const b=behind.getContext('2d'),f=front.getContext('2d');
 const glass=behind.parentElement,buttons=BUTTON_IDS.map(id=>document.getElementById(id));
 let size=0,ratio=1,mode=true,sceneVisible=true,phaseStart=performance.now()/1000,activity='walk',duration=7.4,sequence=0,last=0,cheerUntil=0;
 let pressed=null,lastPressure=0,frontW=0,frontH=0;const stageAnchor=[.90,1.037];
 function resize(s){
  size=s;ratio=Math.min(2,window.devicePixelRatio||1);
  const backPixels=Math.round(size*ratio);
  if(behind.width!==backPixels||behind.height!==backPixels){behind.width=backPixels;behind.height=backPixels;}
  frontW=window.innerWidth;frontH=window.innerHeight;
  const w=Math.round(frontW*ratio),h=Math.round(frontH*ratio);
  if(front.width!==w||front.height!==h){front.width=w;front.height=h;}
  etch(texture,size,ratio);
 }
 function pressure(button,amount){
  if(pressed&&pressed!==button){pressed.style.removeProperty('--press-y');pressed.style.removeProperty('--press-wide');pressed.style.removeProperty('--press-scale');delete pressed.dataset.crumbOn;pressed=null;lastPressure=0;}
  if(!button||amount<=.02){if(pressed){pressed.style.removeProperty('--press-y');pressed.style.removeProperty('--press-wide');pressed.style.removeProperty('--press-scale');delete pressed.dataset.crumbOn;}pressed=null;lastPressure=0;return;}
  pressed=button;amount=clamp(amount,0,1.25);
  if(Math.abs(amount-lastPressure)<.012&&button.dataset.crumbOn==='true')return;
  const h=button.parentElement.getBoundingClientRect().height;
  button.style.setProperty('--press-y',(amount*h*.055).toFixed(2)+'px');
  button.style.setProperty('--press-scale',(1-amount*.15).toFixed(3));
  button.style.setProperty('--press-wide',(1+amount*.025).toFixed(3));
  button.dataset.crumbOn='true';lastPressure=amount;
 }
 function stagePoint(p){const r=glass.getBoundingClientRect();return [r.left+p[0]*size,r.top+p[1]*size];}
 function target(id){if(id==='stage')return stagePoint(stageAnchor);const button=document.getElementById(id),r=button.parentElement.getBoundingClientRect();return [r.left+r.width*.23,r.top+Math.min(5,r.height*.11)];}
 function visibleButtons(){return buttons.every(button=>{const r=button.parentElement.getBoundingClientRect();return r.width>0&&r.top>0&&r.bottom<frontH+2;});}
 function jump(a,b,u){const z=smooth(u),distance=Math.hypot(b[0]-a[0],b[1]-a[1]),height=clamp(distance*.21,26,size*.12);return [mix(a[0],b[0],z),mix(a[1],b[1],z)-4*height*u*(1-u)];}
 // Crumb is a single actor. These durations describe a walk and a series of
 // physical hops; landing compresses the actual button, never clicks it.
 const routine=[
  ['jump','stage','settings',1.05],
  ['land','settings','settings',1.45],
  ['jump','settings','hint',.72],
  ['land','hint','hint',1.35],
  ['jump','hint','new',.84],
  ['land','new','new',1.5],
  ['jump','new','back',.72],
  ['land','back','back',1.25],
  ['jump','back','stage',1.15]
 ];
 const routineDuration=routine.reduce((a,x)=>a+x[3],0);
 function rubberWalk(elapsed,t){
  let seg=routine[routine.length-1],u=1,remaining=elapsed;
  for(const item of routine){if(remaining<item[3]){seg=item;u=remaining/item[3];break;}remaining-=item[3];}
  const [kind,from,to]=seg;let point,compress=0;
  if(kind==='land'){
   // Impact, elastic settling and two playful little knee-bends.
   const q=u*seg[3];
   compress=clamp(.63+.48*Math.exp(-q*5)*Math.cos(q*18)+.12*Math.sin(q*7),.45,1.15);
   pressure(document.getElementById(to),compress);
   point=target(to);point[1]+=compress*document.getElementById(to).parentElement.getBoundingClientRect().height*.16;
  }else{
   point=jump(target(from),target(to),u);
   if(from!=='stage'&&u<.15)pressure(document.getElementById(from),.55*(1-u/.15));else pressure(null,0);
  }
  drawCrumb(f,point[0],point[1],size*.00105*SCALE_UP,t,{squash:compress,peek:kind==='land'});
 }
 function change(now){
  pressure(null,0);sequence++;
  // The first button visit happens early enough for a first-time playtest.
  const choices=['walk','buttons','stairs','walk','rest','buttons','stairs'];
  activity=choices[sequence%choices.length];
  if(activity==='buttons'&&!visibleButtons())activity='rest';
  if(activity==='stairs'&&!sceneVisible)activity='walk';
  duration=activity==='buttons'?routineDuration:activity==='stairs'?22:activity==='walk'?7.4:5.5;
  phaseStart=now;
 }
 function draw(nowMs){
  requestAnimationFrame(draw);if(!size||nowMs-last<32)return;last=nowMs;
  let now=nowMs/1000,t=now,elapsed=now-phaseStart;
  if(frontW!==window.innerWidth||frontH!==window.innerHeight)resize(size);
  b.setTransform(ratio,0,0,ratio,0,0);f.setTransform(ratio,0,0,ratio,0,0);
  b.clearRect(0,0,size,size);f.clearRect(0,0,frontW,frontH);if(sceneVisible)drawStairs(b,size);
  if(!mode||document.hidden||document.querySelector('dialog[open]')){pressure(null,0);return;}
  if(elapsed>duration){change(now);elapsed=0;}
  if(now<cheerUntil&&activity!=='buttons'){
   pressure(null,0);const p=stagePoint(stageAnchor);drawCrumb(f,p[0],p[1],size*.00105*SCALE_UP,t,{celebrate:true});return;
  }
  if(activity==='buttons'){
   if(!visibleButtons()){pressure(null,0);activity='rest';phaseStart=now;duration=5;return;}
   rubberWalk(elapsed,t);return;
  }
  pressure(null,0);
  let u=clamp(elapsed/duration,0,1),x=.90,y=1.037,back=false,peek=false,walking=false;
  if(activity==='stairs'&&sceneVisible){
   if(u<.09){x=mix(.90,.12,smooth(u/.09));y=1.037;walking=true;}
   else if(u<.44){[x,y]=stairPoint((u-.09)/.35);back=true;walking=true;}
   else if(u<.49){x=.83;y=mix(.10,.006,smooth((u-.44)/.05));back=true;walking=true;}
   else if(u<.63){x=.83;y=.006;peek=true;}
   else if(u<.67){x=.83;y=mix(.006,.10,smooth((u-.63)/.04));back=true;walking=true;}
   else if(u<.94){[x,y]=stairPoint(1-(u-.67)/.27);back=true;walking=true;}
   else{x=mix(.12,.90,smooth((u-.94)/.06));y=1.037;walking=true;}
  }else if(activity==='walk'){
   x=u<.5?mix(.90,.08,smooth(u*2)):mix(.08,.90,smooth((u-.5)*2));y=1.037;walking=true;
  }
  if(back)drawCrumb(b,x*size,y*size,size*.0009*SCALE_UP,t,{silhouette:true,walking});
  else{const p=stagePoint([x,y]);drawCrumb(f,p[0],p[1],size*.00105*SCALE_UP,t,{peek,walking});}
 }
 requestAnimationFrame(draw);
 return {resize,setMotion(value){mode=!!value;pressure(null,0);if(mode){phaseStart=performance.now()/1000;activity='walk';duration=7.4;sequence=0;}},setScenery(value){sceneVisible=!!value;},cheer(){cheerUntil=performance.now()/1000+2.4;}};
};
})();
