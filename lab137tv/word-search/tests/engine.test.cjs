const assert=require('node:assert/strict');
const E=require('../engine.js'),themes=require('../themes.js');
assert(themes.length>=200);assert.equal(new Set(themes.map(t=>t.title)).size,themes.length);
let puzzles=0,words=0,min=Infinity;
for(const [i,t] of themes.entries())for(const level of Object.keys(E.LEVELS))for(const seed of [i+1,305419896]){
 const p=E.generate(t,level,seed);assert.equal(p.board.length,p.n*p.n);assert(p.board.every(x=>/^[A-Z]$/.test(x)));
 assert(p.placements.length>=6);min=Math.min(min,p.placements.length);
 assert.equal(new Set(p.placements.map(x=>x.word)).size,p.placements.length);
 for(const {word,start,end} of p.placements){assert.equal(E.match(p,start,end),word,t.title);assert.equal(E.match(p,end,start),word);words++;}
 assert.equal(E.match(p,0,0),null);assert.equal(E.line(p.n,0,p.n+2),null);
 if(seed===i+1)assert.deepEqual(E.generate(t,level,seed),p);
 puzzles++;
}
console.log(`${themes.length} themes; ${puzzles} verified puzzles; ${words} verified word placements; minimum ${min} targets.`);
