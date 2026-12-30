/* Platform-neutral deterministic engine. The Roku port can consume the same theme data. */
(function(root,factory){const api=factory();if(typeof module==="object"&&module.exports)module.exports=api;else root.WordSearch=api;})(typeof globalThis!=="undefined"?globalThis:this,function(){
"use strict";
const ALPHABET="ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const DIRS=[[0,1],[1,0],[0,-1],[-1,0],[1,1],[-1,-1],[1,-1],[-1,1]];
const LEVELS={easy:{n:10,count:8,max:10,dirs:DIRS.slice(0,2)},medium:{n:12,count:10,max:12,dirs:[...DIRS.slice(0,4),[1,1],[1,-1]]},hard:{n:15,count:12,max:15,dirs:DIRS}};
function rng(seed){let x=seed>>>0||1;return ()=>{x^=x<<13;x^=x>>>17;x^=x<<5;return (x>>>0)/4294967296;};}
function shuffle(items,random){let a=items.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
function line(n,a,b){let r=Math.floor(a/n),c=a%n,rr=Math.floor(b/n),cc=b%n,dy=rr-r,dx=cc-c;
if(a===b||a<0||b<0||a>=n*n||b>=n*n||!(dy===0||dx===0||Math.abs(dy)===Math.abs(dx)))return null;
const len=Math.max(Math.abs(dx),Math.abs(dy))+1;return Array.from({length:len},(_,i)=>(r+i*Math.sign(dy))*n+c+i*Math.sign(dx));}
function generate(theme,level,seed){
 const {n,count,max,dirs}=LEVELS[level]||LEVELS.medium,random=rng(seed);
 const pool=[...new Set(theme.words)].filter(w=>/^[A-Z]+$/.test(w)&&w.length<=max&&w.length>=3);
 for(let attempt=0;attempt<100;attempt++){
  const words=shuffle(pool,random).slice(0,count).sort((a,b)=>b.length-a.length);
  const board=Array(n*n).fill(""), placements=[];
  for(const word of words){
   let candidates=[];
   for(const [dy,dx] of dirs)for(let r=0;r<n;r++)for(let c=0;c<n;c++){
    let rr=r+dy*(word.length-1),cc=c+dx*(word.length-1);
    if(rr<0||cc<0||rr>=n||cc>=n)continue;
    let a=r*n+c,b=rr*n+cc,indices=line(n,a,b);
    if(indices.every((p,i)=>!board[p]||board[p]===word[i])){
     let overlaps=indices.filter(p=>board[p]).length;
     if(overlaps!==word.length)candidates.push({a,b,indices,score:overlaps*.65+random()*2});
    }
   }
   if(!candidates.length)break;
   candidates.sort((a,b)=>b.score-a.score);const chosen=candidates[0];
   chosen.indices.forEach((p,i)=>board[p]=word[i]);placements.push({word,start:chosen.a,end:chosen.b});
  }
  if(placements.length===words.length&&words.length>=6){
   for(let i=0;i<board.length;i++)if(!board[i])board[i]=ALPHABET[Math.floor(random()*26)];
   return {n,seed:seed>>>0,level,title:theme.title,board,placements};
  }
 }
 throw new Error("Could not place words for "+theme.title);
}
function match(puzzle,start,end){const path=line(puzzle.n,start,end);if(!path)return null;const text=path.map(i=>puzzle.board[i]).join(""),rev=[...text].reverse().join("");return puzzle.placements.find(p=>p.word===text||p.word===rev)?.word||null;}
return {LEVELS,generate,match,line};
});
