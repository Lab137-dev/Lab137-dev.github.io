/* Adapted from the original LAB-137 Crumb game's soot palette, body path, fur and eyes.
   The front and behind-glass views share a single character/position. */
(function(){
"use strict";
const palette=['#565b50','#353a34','#222824'];
function drawCrumb(ctx,x,y,size,time,opts={}){
 ctx.save();ctx.translate(x,y);ctx.scale(size,size);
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
window.CrumbScene=function(behind,front){
 const b=behind.getContext('2d'),f=front.getContext('2d');let size=0,ratio=1,start=performance.now()/1000,cheerUntil=0,mode=true,sequence=0,next=0,activity='walk',duration=20;
 let last=0;
 function resize(s){size=s;ratio=Math.min(2,window.devicePixelRatio||1);for(const [cv,k] of [[behind,1],[front,1.18]]){cv.width=Math.round(size*k*ratio);cv.height=cv.width;}}
 function change(now){sequence++;activity=sequence%3===0?'stairs':sequence%3===1?'walk':'rest';duration=activity==='stairs'?20:activity==='walk'?12+Math.random()*9:7+Math.random()*10;next=now+duration;}
 function draw(nowMs){requestAnimationFrame(draw);if(!size||nowMs-last<32)return;last=nowMs;let now=nowMs/1000,t=now-start;
 b.setTransform(ratio,0,0,ratio,0,0);f.setTransform(ratio,0,0,ratio,0,0);b.clearRect(0,0,size,size);f.clearRect(0,0,size*1.18,size*1.18);drawStairs(b,size);
 if(!mode)return;if(t>next)change(t);let u=Math.max(0,Math.min(1,1-(next-t)/duration)),x,y,behindGlass=false,peek=false,walking=false;
 if(now<cheerUntil){x=.86;y=1.025;drawCrumb(f,(x+.09)*size,(y+.09)*size,size*.00105,t,{celebrate:true});return;}
 if(activity==='stairs'){
  if(u<.4){[x,y]=stairPoint(u/.4);behindGlass=true;walking=true;}
  else if(u<.57){x=.83;y=.004;peek=true;}
  else if(u<.97){[x,y]=stairPoint(1-(u-.57)/.4);behindGlass=true;walking=true;}
  else {x=.12;y=1.02;}
 }else if(activity==='walk'){x=.08+.84*(sequence%2?u:1-u);y=1.035;walking=true;}
 else {x=sequence%2?.13:.85;y=1.025;}
 if(behindGlass)drawCrumb(b,x*size,y*size,size*.0009,t,{silhouette:true,walking});else drawCrumb(f,(x+.09)*size,(y+.09)*size,size*.00105,t,{peek,walking});
 }
 requestAnimationFrame(draw);
 return {resize,setMotion(value){mode=value;},cheer(){cheerUntil=performance.now()/1000+3;}};
};
})();
