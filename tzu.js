{
const N=6,NAMES=['Jade','Onyx'],QUIET=10,MAXCHAIN=10,LOW=4;
const CAMP=[[18,1],[24,3],[30,4],[31,3],[32,1]];
const DIRS=[[-1,0,'↑'],[-1,1,'↗'],[0,1,'→'],[1,1,'↘'],[1,0,'↓'],[1,-1,'↙'],[0,-1,'←'],[-1,-1,'↖']];
const $=id=>document.getElementById(id);
const clone=b=>b.map(c=>c&&{o:c.o,n:c.n});
const step=(i,d)=>{const r=Math.floor(i/N)+DIRS[d][0],c=i%N+DIRS[d][1];return r<0||r>=N||c<0||c>=N?-1:r*N+c};
const count=(b,p)=>b.reduce((a,c)=>a+(c&&c.o===p?c.n:0),0);
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
function startBoard(){const b=Array(N*N).fill(null);CAMP.forEach(([i,n])=>{b[i]={o:0,n};b[N*N-1-i]={o:1,n}});return b}

/* --- rules engine --- */
function sow(b,p,src,d,withSnaps){
  const t=clone(b),snaps=withSnaps?[]:null,cells=[src];
  let n=t[src].n,pos=src,kind='plain',took=0;t[src]=null;
  snaps&&snaps.push({b:clone(t),hi:src});
  for(let k=1;k<=n;k++){
    const lastStone=k===n;
    let nx=step(pos,d);
    while(!lastStone&&nx>=0&&t[nx]&&t[nx].o!==p)nx=step(nx,d);
    if(nx<0)return null;
    pos=nx;const c=t[pos];
    if(!c)t[pos]={o:p,n:1};
    else if(c.o===p){c.n++;if(lastStone)kind='chain'}
    else{kind='cap';took=c.n;t[pos]={o:p,n:1}}
    cells.push(pos);snaps&&snaps.push({b:clone(t),hi:pos});
  }
  return{b:t,end:pos,kind,took,cells,snaps,d,src};
}
const moves=(b,p,src)=>DIRS.map((_,d)=>sow(b,p,src,d,false)).filter(Boolean);
const allMoves=(b,p)=>b.flatMap((c,i)=>c&&c.o===p?moves(b,p,i):[]);
const hasMove=(b,p)=>b.some((c,i)=>c&&c.o===p&&moves(b,p,i).length);

/* --- computer player: grab captures, avoid leaving stacks exposed --- */
const threat=(b,p)=>allMoves(b,1-p).reduce((a,m)=>Math.max(a,m.took),0);
function choose(b,p,from,noise){
  const opts=(from!=null?moves(b,p,from):allMoves(b,p)).map(m=>({m,s:m.took-threat(m.b,p)*.9+(m.kind==='chain'?.3:0)+Math.random()*noise}));
  if(from!=null)opts.push({m:null,s:-threat(b,p)*.9+Math.random()*noise});
  opts.sort((a,c)=>c.s-a.s);
  return opts.length?opts[0].m:null;
}

/* --- drawing --- */
const discs=c=>c?Array.from({length:Math.min(c.n,6)},(_,j)=>`<i class="d p${c.o}" style="bottom:${12+j*9}%"></i>`).join('')+(c.n>1?`<span class="h">${c.n}</span>`:''):'';
const cellHTML=(c,cls='',extra='')=>`<div class="cell ${cls}">${discs(c)}${extra}</div>`;

/* --- rule diagrams --- */
const J=n=>({o:0,n}),O=n=>({o:1,n});
const DIAG={
  sow:[[J(3),null,null,null,null],[null,J(1),J(1),J(1),null]],
  skip:[[J(2),O(1),null,null,null],[null,O(1),J(1),J(1),null]],
  chain:[[J(2),null,J(1),null,null],[null,J(1),J(2),null,null],[null,J(1),null,J(1),J(1)]],
  take:[[J(2),null,O(3),null,null],[null,J(1),J(1),null,null]],
};
const MARK={sow:[[0],[3]],skip:[[0],[3]],chain:[[0],[2],[4]],take:[[0],[2]]};
document.querySelectorAll('.strip').forEach(el=>{
  const k=el.dataset.s,rows=DIAG[k];
  el.innerHTML=rows.map((r,ri)=>`<div class="row" style="--n:${r.length}">${r.map((c,i)=>cellHTML(c,MARK[k][ri].includes(i)?'m':'')).join('')}</div>`).join('<span class="to" aria-hidden="true">→</span>');
  el.setAttribute('aria-label',{sow:'A stack of 3 sows one stone into each of the next 3 squares.',skip:'A stack of 2 skips over an enemy stone and lands on the two squares after it.',chain:'A stack of 2 lands its last stone on a friendly stone, then that stack of 2 is picked up and sown onward.',take:'A stack of 2 lands its last stone on an enemy stack of 3 and captures it.'}[k]);
});
if($('setupBoard'))$('setupBoard').innerHTML=startBoard().map(c=>cellHTML(c)).join('');
if($('chess'))$('chess').innerHTML=Array.from({length:64},(_,i)=>{const r=i>>3,c=i&7;return`<i class="${r>0&&r<7&&c>0&&c<7?'on':''} ${(r+c)%2?'dk':''}"></i>`}).join('');

/* --- self-playing demo --- */
let D={b:startBoard(),turn:0,n:0,chain:null},demoView=null;
const drawDemo=()=>{$('demo').innerHTML=(demoView?demoView.b:D.b).map((c,i)=>cellHTML(c,demoView&&demoView.hi===i?'hi':'')).join('')};
function demoTick(){
  if(document.hidden)return setTimeout(demoTick,1500);
  const p=D.turn;
  if(D.n>50||!count(D.b,0)||!count(D.b,1)||!hasMove(D.b,p)){D={b:startBoard(),turn:0,n:0,chain:null};drawDemo();return setTimeout(demoTick,1600)}
  const m=choose(D.b,p,D.chain,.6);
  if(!m){D.chain=null;D.turn=1-p;D.n++;return setTimeout(demoTick,300)}
  let i=0;
  const anim=()=>{
    if(i<m.snaps.length){demoView=m.snaps[i++];drawDemo();return setTimeout(anim,170)}
    demoView=null;D.b=m.b;
    if(m.kind==='chain'&&D.chain==null&&moves(D.b,p,m.end).length)D.chain=m.end;
    else{D.chain=null;D.turn=1-p;D.n++}
    drawDemo();setTimeout(demoTick,900);
  };
  m.snaps=sow(D.b,p,m.src,m.d,true).snaps;anim();
}
if($('demo')){drawDemo();if(!reduce)setTimeout(demoTick,1200)}

if($('board')){
/* --- the game --- */
let S,hist=[],sel=null,view=null,playing=false,ai=false;
const fresh=()=>({b:startBoard(),turn:0,cap:[0,0],winner:null,why:'',last:[],msg:'',chainAt:null,chains:0,took:false,quiet:0});
function endTurn(){
  const p=S.turn,q=1-p;
  S.chainAt=null;S.chains=0;sel=null;
  const low=Math.min(count(S.b,0),count(S.b,1))<=LOW;
  S.quiet=S.took||!low?0:S.quiet+1;S.took=false;
  if(!count(S.b,q)){S.winner=p;S.why=`${NAMES[q]} has no stones left.`;return}
  if(S.quiet>=QUIET){
    const a=count(S.b,0),c=count(S.b,1);
    S.winner=a===c?-1:a>c?0:1;
    S.why=`${QUIET} moves without a capture. `+(a===c?`Both have ${a} stones.`:`${NAMES[S.winner]} has more stones on the board (${Math.max(a,c)} to ${Math.min(a,c)}).`);
    return;
  }
  if(!hasMove(S.b,q)){S.winner=p;S.why=`${NAMES[q]} has no move.`;return}
  S.turn=q;
}
function doMove(src,d){
  hist.push(JSON.stringify(S));
  const p=S.turn,m=sow(S.b,p,src,d,true);
  S.b=m.b;S.last=m.cells;
  let note=`${NAMES[p]} sowed ${DIRS[d][2]}.`;
  if(m.kind==='cap'){S.cap[p]+=m.took;S.took=true;S.msg=note+` Captured ${m.took}!`;endTurn()}
  else if(m.kind==='chain'&&S.chains<MAXCHAIN&&moves(S.b,p,m.end).length){
    S.chains++;S.chainAt=m.end;sel=m.end;
    S.msg=note+' Chain! Sow that stack again in any direction, or stop.';
  }else{S.msg=note;endTurn()}
  animate(m.snaps);
}
function stopChain(){
  if(S.chainAt===null||playing)return;
  hist.push(JSON.stringify(S));S.msg=`${NAMES[S.turn]} stopped the chain.`;endTurn();render();
}
function animate(snaps){
  if(reduce){view=null;return render()}
  playing=true;let i=0;
  const tick=()=>{if(i>=snaps.length){view=null;playing=false;return render()}view=snaps[i++];render();setTimeout(tick,200)};
  tick();
}
function aiTurn(){
  if(!ai||S.turn!==1||S.winner!==null||playing)return;
  const m=choose(S.b,1,S.chainAt,.15);
  if(!m)return stopChain();
  doMove(m.src,m.d);
}
function click(i){
  if(S.winner!==null||playing||(ai&&S.turn===1))return;
  const p=S.turn,c=S.b[i];
  if(sel!==null){const m=moves(S.b,p,sel).find(m=>m.end===i);if(m)return doMove(sel,m.d)}
  if(S.chainAt!==null)return;
  sel=c&&c.o===p&&sel!==i?i:null;render();
}
function render(){
  const b=view?view.b:S.b,p=S.turn,human=!(ai&&p===1),live=S.winner===null&&!playing&&human;
  const mv=sel!==null&&live?moves(S.b,p,sel):[];
  $('board').innerHTML=b.map((c,i)=>{
    const cls=['cell'];let extra='';
    if(live&&c&&c.o===p&&S.chainAt===null)cls.push('own');
    if(sel===i&&live)cls.push('sel');
    const m=mv.find(m=>m.end===i);
    if(m){cls.push('tgt');extra+=`<span class="ar">${DIRS[m.d][2]}</span>`+(m.kind==='cap'?`<span class="tg">capture ${m.took}</span>`:m.kind==='chain'?'<span class="tg ch">chain</span>':'')}
    if(!view&&S.last.includes(i))cls.push('last');
    if(view&&view.hi===i)cls.push('hi');
    const lab=c?`${c.n} ${NAMES[c.o]} stone${c.n>1?'s':''}`:'empty';
    return`<button class="${cls.join(' ')}" data-i="${i}" aria-label="Row ${Math.floor(i/N)+1}, column ${i%N+1}: ${lab}${m?', move '+DIRS[m.d][2]:''}">${discs(c)}${extra}</button>`;
  }).join('');
  $('players').innerHTML=[0,1].map(q=>{const n=count(b,q);return`<div class="pl${S.winner===null&&p===q?' act':''}"><h3><span class="chip p${q}"></span>${NAMES[q]}${q===1&&ai?' (computer)':''}</h3><small>${n} stone${n===1?'':'s'} on board<br>${S.cap[q]} captured</small></div>`}).join('');
  const left=QUIET-S.quiet,lowNow=Math.min(count(S.b,0),count(S.b,1))<=LOW;
  $('clock').textContent=S.winner===null&&lowNow?`Endgame countdown: ${left} move${left===1?'':'s'} left without a capture, then most stones wins.`:'';
  $('clock').classList.toggle('warn',left<=4);
  const st=$('status');
  if(S.winner!==null&&!playing){st.className='won';st.textContent=(S.winner===-1?'Draw! ':`${NAMES[S.winner]} wins! `)+S.why}
  else{
    st.className='';const who=NAMES[p];
    st.textContent=playing||S.chainAt!==null&&human?S.msg:!human?(S.msg?S.msg+' ':'')+'Onyx is thinking…':(S.msg?S.msg+' ':'')+(sel===null?`${who}'s turn: tap one of your stacks.`:mv.length?`${who}: tap a glowing square to sow there.`:'That stack has no legal move. Pick another.');
  }
  $('stop').hidden=!(S.chainAt!==null&&live);
  $('undo').disabled=!hist.length||playing;
  if(ai&&p===1&&S.winner===null&&!playing)setTimeout(aiTurn,650);
}
function setAI(v){ai=v;$('vsAI').setAttribute('aria-pressed',v);$('vsFriend').setAttribute('aria-pressed',!v);S=fresh();hist=[];sel=null;render()}
$('board').addEventListener('click',e=>{const c=e.target.closest('.cell');if(c)click(+c.dataset.i)});
$('stop').addEventListener('click',stopChain);
$('undo').addEventListener('click',()=>{
  if(!hist.length||playing)return;
  do S=JSON.parse(hist.pop());while(ai&&S.turn===1&&hist.length);
  sel=S.chainAt;render();
});
$('reset').addEventListener('click',()=>{if(!playing){S=fresh();hist=[];sel=null;render()}});
$('vsFriend').addEventListener('click',()=>setAI(false));
$('vsAI').addEventListener('click',()=>setAI(true));
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&S.chainAt===null){sel=null;render()}});
S=fresh();render();

}
}
