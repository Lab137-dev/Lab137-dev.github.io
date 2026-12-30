(function(){
"use strict";
const E=window.WordSearch,themes=window.WORD_THEMES,$=id=>document.getElementById(id),grid=$('letters'),glass=$('glass'),marks=$('marks'),mctx=marks.getContext('2d');
const key="lab137tv.wordsearch.v1",defaults={difficulty:'medium',visibility:'classic',theme:'random',motion:!matchMedia('(prefers-reduced-motion: reduce)').matches,viewMode:'studio',letterSize:'normal',uiSize:'normal',depth:true,stairs:true,aurora:true};
let state={...defaults},puzzle,found=[],first=null,cursor=0,clue=null,touchMode=false,preview=null,flash=null,previousTheme=-1;
const colors=['#188e82','#a3703b','#875b99','#417d9c','#a25862','#6f8648','#9b7b36'];
const scene=CrumbScene($('behind'),$('crumb'),$('glassTexture'));
const sky=window.AuroraScene($('sky'),$('glassSky'),glass);
let viewing=state;
function makeSeed(){let v=new Uint32Array(1);if(window.crypto?.getRandomValues)window.crypto.getRandomValues(v);else v[0]=Date.now()>>>0;return v[0]||1;}
function load(){
 try{const saved=JSON.parse(localStorage.getItem(key));if(!saved)return false;state={...defaults,...saved.options};
 if(!E.LEVELS[state.difficulty])state.difficulty=defaults.difficulty;
 if(!['classic','mystery','blind'].includes(state.visibility))state.visibility='classic';
 if(!['studio','contrast','comfort'].includes(state.viewMode))state.viewMode=defaults.viewMode;
 if(!['normal','large','xl'].includes(state.letterSize))state.letterSize=defaults.letterSize;
 if(!['normal','large'].includes(state.uiSize))state.uiSize=defaults.uiSize;
 const index=themes.findIndex(t=>t.title===saved.puzzle?.title);if(index<0||!E.LEVELS[saved.puzzle.level])return false;
 puzzle=E.generate(themes[index],saved.puzzle.level,saved.puzzle.seed);previousTheme=index;state.difficulty=puzzle.level;
 found=(Array.isArray(saved.found)?saved.found:[]).filter(f=>f&&Number.isInteger(f.start)&&Number.isInteger(f.end)&&E.match(puzzle,f.start,f.end)===f.word);
 found=found.filter((f,i)=>found.findIndex(g=>g.word===f.word)===i);return true;
 }catch(e){return false;}
}
function save(){try{localStorage.setItem(key,JSON.stringify({options:state,puzzle:{title:puzzle.title,seed:puzzle.seed,level:puzzle.level},found}));}catch(e){/* Private browser sessions may not persist. */}}
function start(index){
 if(index===undefined){if(state.theme!=='random'){index=themes.findIndex(t=>t.title===state.theme);}else{do{index=Math.floor(Math.random()*themes.length)}while(index===previousTheme&&themes.length>1);}}
 if(index<0||index>=themes.length)index=0;
 puzzle=E.generate(themes[index],state.difficulty,makeSeed());previousTheme=index;found=[];first=null;clue=null;cursor=0;flash=null;preview=null;
 renderPuzzle();renderProgress();$('status').textContent='Select the first and last letter.';save();
}
function renderPuzzle(){
 $('theme').textContent=puzzle.title;grid.replaceChildren();grid.style.setProperty('--n',puzzle.n);
 for(let i=0;i<puzzle.board.length;i++){
  const cell=document.createElement('button');cell.type='button';cell.className='cell';cell.dataset.index=i;cell.textContent=puzzle.board[i];
  cell.tabIndex=i===cursor?0:-1;cell.setAttribute('aria-label',puzzle.board[i]+', row '+(Math.floor(i/puzzle.n)+1)+', column '+(i%puzzle.n+1));cell.setAttribute('aria-pressed','false');
  cell.addEventListener('click',()=>{cursor=i;select(i);});cell.addEventListener('focus',()=>{cursor=i;setTab();if(!touchMode&&first!==null){preview=i;drawMarks();}});
  cell.addEventListener('pointerenter',()=>{if(first!==null){preview=i;drawMarks();}});
  grid.appendChild(cell);
 }
 resize();updateSelection();
}
function renderProgress(){
 const complete=found.length===puzzle.placements.length;
 $('progress').textContent=complete?'Puzzle complete!':state.visibility==='blind'?found.length+' found':found.length+' / '+puzzle.placements.length+' found';
 const list=$('wordList');list.replaceChildren();
 const items=state.visibility==='classic'?puzzle.placements.map(p=>p.word).sort():found.map(f=>f.word);
 for(const word of items){let entry=document.createElement('div'),isFound=found.some(f=>f.word===word);entry.className='word'+(isFound?(state.visibility==='classic'?' found':' discovered'):'');entry.textContent=word;list.appendChild(entry);}
 $('hint').disabled=complete;
}
function setTab(){for(const cell of grid.children)cell.tabIndex=Number(cell.dataset.index)===cursor?0:-1;}
function updateSelection(){for(const cell of grid.children){const i=Number(cell.dataset.index);cell.classList.toggle('selected',i===first);cell.classList.toggle('hinted',i===clue);cell.setAttribute('aria-pressed',String(i===first));}setTab();drawMarks();}
function select(i){
 if(found.length===puzzle.placements.length)return;
 if(first===null){first=i;preview=null;$('status').textContent='Select the other end of the word.';updateSelection();return;}
 if(first===i){first=null;preview=null;$('status').textContent='Selection cleared.';updateSelection();return;}
 const end=i,word=E.match(puzzle,first,end);
 if(word&&!found.some(f=>f.word===word)){
  found.push({word,start:first,end});first=null;preview=null;clue=null;renderProgress();save();
  if(found.length===puzzle.placements.length){$('status').textContent='All words found. Nicely done!';scene.cheer();}
  else $('status').textContent=word+' found.';
 }else{
  $('status').textContent=word?'Already found.':'Not a target word. Try again.';flash={start:first,end};first=null;preview=null;setTimeout(()=>{flash=null;drawMarks();},320);
 }
 updateSelection();
}
function center(i,s){const padding=.045*s,step=(s-2*padding)/puzzle.n;return [padding+(i%puzzle.n+.5)*step,padding+(Math.floor(i/puzzle.n)+.5)*step];}
function lineMark(a,b,color,fill,step,s){
 if(!E.line(puzzle.n,a,b))return;const [x,y]=center(a,s),[xx,yy]=center(b,s);
 mctx.save();mctx.translate(x,y);mctx.rotate(Math.atan2(yy-y,xx-x));const len=Math.hypot(xx-x,yy-y),r=step*.39;
 mctx.beginPath();mctx.moveTo(0,-r);mctx.lineTo(len,-r);mctx.arc(len,0,r,-Math.PI/2,Math.PI/2);mctx.lineTo(0,r);mctx.arc(0,0,r,Math.PI/2,Math.PI*1.5);mctx.closePath();
 mctx.fillStyle=fill;mctx.fill();mctx.strokeStyle=color;mctx.lineWidth=Math.max(viewing.viewMode==='contrast'?2.4:1.5,step*(viewing.viewMode==='contrast'?.082:.055));mctx.stroke();mctx.restore();
}
function drawMarks(){
 if(!puzzle||!marks.width)return;const s=glass.clientWidth,ratio=Math.min(2,devicePixelRatio||1),step=s*.91/puzzle.n;
 mctx.setTransform(ratio,0,0,ratio,0,0);mctx.clearRect(0,0,s,s);
 found.forEach((f,i)=>lineMark(f.start,f.end,viewing.viewMode==='contrast'?'#005c49':colors[i%colors.length]+'e6',viewing.viewMode==='contrast'?'#55ac8540':colors[i%colors.length]+'28',step,s));
 if(first!==null&&preview!==null&&first!==preview)lineMark(first,preview,'#926400ee','#ffdc7c66',step,s);
 if(flash)lineMark(flash.start,flash.end,'#a75c62b0','#e4a2aa30',step,s);
}
function resize(){if(!puzzle)return;const size=glass.clientWidth;if(!size)return;const ratio=Math.min(2,devicePixelRatio||1);marks.width=Math.round(size*ratio);marks.height=marks.width;grid.style.setProperty('--letter-size',(size*.91/puzzle.n*({normal:.53,large:.63,xl:.73}[viewing.letterSize]||.53))+'px');scene.resize(size);sky.resize();drawMarks();}
window.addEventListener('resize',resize);
if(window.ResizeObserver)new ResizeObserver(resize).observe(glass);
function hint(){const p=puzzle.placements.find(p=>!found.some(f=>f.word===p.word));if(!p)return;clue=p.start;first=null;preview=null;$('status').textContent='Crumb’s clue: '+p.word.length+' letters, beginning at the glowing letter.';updateSelection();scene.cheer();}
function applyViewing(options=state){
 viewing=options;
 const root=document.documentElement;root.dataset.view=options.viewMode;root.dataset.ui=options.uiSize;root.dataset.depth=options.depth?'on':'off';root.dataset.stairs=options.stairs?'on':'off';root.dataset.aurora=options.aurora?'on':'off';
 scene.setScenery(options.stairs);sky.setEnabled(options.aurora);resize();
}
function showOptions(){
 const d=$('options');$('difficulty').value=state.difficulty;$('visibility').value=state.visibility;$('themeSelect').value=state.theme;$('motion').checked=state.motion;
 $('viewMode').value=state.viewMode;$('letterSize').value=state.letterSize;$('uiSize').value=state.uiSize;$('depth').checked=state.depth;$('stairs').checked=state.stairs;$('aurora').checked=state.aurora;
 d.showModal();$('difficulty').focus();
}
function readViewing(){return {...state,viewMode:$('viewMode').value,letterSize:$('letterSize').value,uiSize:$('uiSize').value,depth:$('depth').checked,stairs:$('stairs').checked,aurora:$('aurora').checked};}
function cancelOptions(){applyViewing(state);$('options').close(); }
function commitOptions(){
 const old=state.difficulty,oldMotion=state.motion;
 state={...readViewing(),difficulty:$('difficulty').value,visibility:$('visibility').value,theme:$('themeSelect').value,motion:$('motion').checked};
 if(oldMotion!==state.motion)scene.setMotion(state.motion);
 applyViewing(state);$('options').close();
 if(old!==state.difficulty)start();else{renderProgress();save();}
}
const themeSelect=$('themeSelect');
themeSelect.add(new Option('Surprise me','random'));
for(const t of [...themes].sort((a,b)=>a.title.localeCompare(b.title)))themeSelect.add(new Option(t.title,t.title));
for(const id of ['viewMode','letterSize','uiSize','depth','stairs','aurora'])$(''+id).addEventListener('change',()=>applyViewing(readViewing()));
$('optionsForm').addEventListener('submit',e=>{e.preventDefault();commitOptions();});
$('cancelOptions').addEventListener('click',cancelOptions);
$('options').addEventListener('cancel',e=>{e.preventDefault();cancelOptions();});
$('hint').onclick=hint;$('settings').onclick=showOptions;
$('new').onclick=()=>{if(found.length&&found.length<puzzle.placements.length){$('confirm').showModal();}else start();};
$('confirmForm').addEventListener('submit',e=>{e.preventDefault();$('confirm').close();start();});
$('keepPlaying').addEventListener('click',()=>$('confirm').close());
window.lab137Back=()=>{const dialog=document.querySelector('dialog[open]');if(dialog){if(dialog.id==='options')cancelOptions();else dialog.close();return true;}if(first!==null){first=null;preview=null;updateSelection();$('status').textContent='Selection cleared.';return true;}return false;};
function leave(){if(window.lab137Back())return;if(window.Lab137Android){window.Lab137Android.exitGame();return;}if(window.parent!==window){window.parent.postMessage({type:'lab137tv:return'},location.origin);return;}location.href='/#games';}
$('back').onclick=leave;
document.addEventListener('pointerdown',()=>{touchMode=true;});
const navIds=['hint','new','settings','back'];
document.addEventListener('keydown',e=>{
 if(document.querySelector('dialog[open]'))return;const arrow=['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key);
 if(e.key==='Escape'){e.preventDefault();if(!window.lab137Back())leave();return;}
 if(!arrow)return;touchMode=false;const cell=document.activeElement?.closest('.cell'),nav=navIds.indexOf(document.activeElement?.id),n=puzzle.n;
 if(cell || nav<0){e.preventDefault();let i=cell?Number(cell.dataset.index):cursor,r=Math.floor(i/n),c=i%n;
 if(e.key==='ArrowRight'&&c===n-1){const btn=navIds.map($).find(b=>!b.disabled);btn?.focus();return;}
 let x=c+(e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0),y=r+(e.key==='ArrowDown'?1:e.key==='ArrowUp'?-1:0);
 cursor=Math.min(n-1,Math.max(0,y))*n+Math.min(n-1,Math.max(0,x));grid.children[cursor].focus();setTab();
 }else{e.preventDefault();let i=nav;switch(e.key){case'ArrowLeft':if(i%2===0){grid.children[cursor].focus();return;}i--;break;case'ArrowRight':i=Math.min(3,i+1);break;case'ArrowUp':i=Math.max(0,i-2);break;case'ArrowDown':i=Math.min(3,i+2);break;}if($(navIds[i]).disabled)i=1;$(navIds[i]).focus();}
});
if(load()){viewing=state;renderPuzzle();renderProgress();}else start(0);
scene.setMotion(state.motion);applyViewing();window.addEventListener('pagehide',save);
})();
