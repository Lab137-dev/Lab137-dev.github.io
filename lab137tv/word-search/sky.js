/* A low-resolution, procedural night landscape. The same moving sky is
   sampled into the glass layer, so the light is spatially coherent. */
(function(){
"use strict";
window.AuroraScene=function(sky,glassSky,glass){
 const ctx=sky.getContext('2d',{alpha:false}),g=glassSky.getContext('2d');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let W=0,H=0,G=0,last=-Infinity,enabled=true,dirty=true,scale=1,t=0;
 const TAU=Math.PI*2;
 const ridges=[
  [0,.84,.09,.805,.15,.823,.22,.772,.30,.81,.39,.79,.45,.824,.52,.785,.59,.806,.66,.775,.74,.82,.83,.768,.90,.803,1,.765],
  [0,.905,.11,.875,.20,.9,.33,.856,.43,.872,.52,.843,.62,.88,.72,.853,.83,.88,.91,.84,1,.865]
 ];
 function ridge(points,fill){
  ctx.beginPath();ctx.moveTo(0,H);
  for(let i=0;i<points.length;i+=2)ctx.lineTo(points[i]*W,points[i+1]*H);
  ctx.lineTo(W,H);ctx.closePath();ctx.fillStyle=fill;ctx.fill();
 }
 function base(){
  const dark=ctx.createLinearGradient(0,0,0,H);
  dark.addColorStop(0,'#03050d');dark.addColorStop(.52,'#050d17');dark.addColorStop(.84,'#101b1c');dark.addColorStop(1,'#010304');
  ctx.fillStyle=dark;ctx.fillRect(0,0,W,H);
  let glow=ctx.createRadialGradient(W*.78,H*.73,0,W*.78,H*.73,W*.44);
  glow.addColorStop(0,'rgba(31,67,66,.15)');glow.addColorStop(1,'rgba(8,17,24,0)');ctx.fillStyle=glow;ctx.fillRect(0,0,W,H);
 }
 function ribbon(n,phase){
  // Silky vertical curtains; low alpha, softly warped, not a neon line.
  const origin=[.26,.37,.48][n]*H, amplitude=H*(.09+.012*n),height=H*(.23+.047*n);
  const colors=[[61,167,125],[59,132,170],[135,99,181]][n];
  const sway=Math.sin(phase*.19+n)*.045;
  const yAt=u=>origin+amplitude*(Math.sin(u*TAU*(.85+n*.21)+n*1.5+phase*.10)+.36*Math.sin(u*TAU*2.6-phase*.11+n)) + H*sway;
  const shimmer=.86+.14*Math.sin(phase*.43+n);
  // Many narrow overlapping translucent strips make the familiar folds.
  for(let x=-5;x<W+6;x+=3){
   const u=x/W,y=yAt(u),fold=.47+.23*Math.sin(u*TAU*6.3+n*1.7+phase*.21)+.18*Math.cos(u*TAU*13.4-phase*.17+n);
   const strength=shimmer*Math.max(.1,fold)*(0.64+.36*Math.sin(Math.PI*Math.max(0,Math.min(1,u))));
   const end=y+height*.17,top=y-height*(.72+.22*Math.sin(u*TAU*2.3+phase*.08));
   const grd=ctx.createLinearGradient(0,top,0,end);
   const c=colors.join(',');
   grd.addColorStop(0,'rgba('+c+',0)');grd.addColorStop(.38,'rgba('+c+','+(strength*.031)+')');
   grd.addColorStop(.75,'rgba('+c+','+(strength*.24)+')');grd.addColorStop(.86,'rgba('+c+','+(strength*.36)+')');grd.addColorStop(1,'rgba('+c+',0)');
   ctx.fillStyle=grd;ctx.fillRect(x,top,5,end-top);
  }
 }
 function draw(){
  if(!W||!H)return;
  base();
  if(enabled)for(let n=2;n>=0;n--)ribbon(n,t);
  ridge(ridges[0],'#090f14');ridge(ridges[1],'#030709');
  const r=glass.getBoundingClientRect();
  g.clearRect(0,0,G,G);
  if(enabled&&r.width>0&&r.height>0){
   g.drawImage(sky,-r.left*scale/r.width*G/scale,-r.top*scale/r.height*G/scale,W/r.width*G/scale,H/r.height*G/scale);
  }
  sky.dataset.ready='1';glassSky.dataset.ready='1';dirty=false;
 }
 function resize(){
  const w=Math.max(1,Math.round(innerWidth*.65)),h=Math.max(1,Math.round(innerHeight*.65)),size=Math.max(1,Math.round(glass.clientWidth*.65));
  if(w!==W||h!==H||size!==G){W=w;H=h;G=size;scale=W/innerWidth;sky.width=W;sky.height=H;glassSky.width=G;glassSky.height=G;dirty=true;}
  if(dirty)draw();
 }
 function frame(now){
  requestAnimationFrame(frame);
  if(document.hidden||(!dirty&&(!enabled||reduced.matches))||now-last<75)return;
  if(!reduced.matches&&enabled&&Number.isFinite(last))t+=Math.min(.2,(now-last)/1000);
  last=now;draw();
 }
 window.addEventListener('resize',resize);
 window.addEventListener('scroll',()=>{dirty=true;},{passive:true});
 requestAnimationFrame(frame);
 return {resize,setEnabled(v){enabled=!!v;dirty=true;draw();}};
};
})();
