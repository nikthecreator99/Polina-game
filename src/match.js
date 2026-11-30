// Поле хранится построчно. Засчитываем пересечения рядов только один раз.
const N = 6;
const pieces = [
  ['сердце','adventure/heart.webp'], ['сфера','adventure/shield.webp'],
  ['гриб','forest/porcini.webp'], ['монета','obj/coin.png'], ['катушка','yard/spool.webp'],
];
function adjacent(a,b) {
  return Math.abs(a%N-b%N)+Math.abs(Math.floor(a/N)-Math.floor(b/N))===1;
}
function swap(board,a,b) { [board[a],board[b]]=[board[b],board[a]]; }
export function matches(board) {
  const cells=new Set();
  for(let i=0;i<board.length;i++){
    for(const stride of [1,N]){
      if(stride===1 && i%N>N-3)continue;
      if(board[i]===board[i+stride] && board[i]===board[i+stride*2]){
        cells.add(i);cells.add(i+stride);cells.add(i+stride*2);
      }
    }
  }
  return cells;
}
function playable(board){
  for(let i=0;i<board.length;i++)for(const j of [i+1,i+N]){
    if(j>=board.length || !adjacent(i,j))continue;
    swap(board,i,j);const valid=matches(board).size>0;swap(board,i,j);
    if(valid)return true;
  }
  return false;
}
const random=()=>Math.floor(Math.random()*pieces.length);
export function freshBoard(){
  const board=[];
  do{
    for(let i=0;i<N*N;i++){
      let k;
      do{k=random()}while((i%N>=2 && board[i-1]===k && board[i-2]===k) ||
        (i>=2*N && board[i-N]===k && board[i-2*N]===k));
      board[i]=k;
    }
  }while(!playable(board));
  return board;
}
export function startMatch(done){
  const grid=document.querySelector('#match-grid'), note=document.querySelector('#match-note');
  const rewards=document.querySelector('#match-rewards'), leave=document.querySelector('#match-leave');
  let board=freshBoard(), moves=6, score=0, busy=false;
  rewards.hidden=true;leave.hidden=true;
  const finish=prize=>{grid.onpointerdown=grid.onpointermove=grid.onpointerup=grid.onpointercancel=null;rewards.onclick=null;leave.onclick=null;done(prize)};
  leave.onclick=()=>finish(null);
  rewards.onclick=e=>{const b=e.target.closest('[data-prize]');if(b)finish(b.dataset.prize)};
  function render(){
    grid.replaceChildren(...board.map((v,i)=>{
      const b=document.createElement('button'), img=new Image();
      b.type='button';b.dataset.i=i;
      img.src='img/'+pieces[v][1];img.alt=pieces[v][0];b.append(img);return b;
    }));
    note.textContent='Собрано '+score+' / 32 · Ходов '+moves;
  }
  let drag=null;
  grid.onpointerdown=e=>{
    const b=e.target.closest('button');
    if(!b || busy || drag || e.button!==0)return;
    drag={id:e.pointerId,from:Number(b.dataset.i),x:e.clientX,y:e.clientY};
    grid.setPointerCapture(e.pointerId);
  };
  grid.onpointermove=e=>{
    if(drag?.id!==e.pointerId)return;
    const dx=e.clientX-drag.x, dy=e.clientY-drag.y;
    const limit=grid.clientWidth/N*.65;
    const offset=Math.max(-limit,Math.min(limit,Math.abs(dx)>Math.abs(dy)?dx:dy));
    grid.children[drag.from].firstChild.style.transform=Math.abs(dx)>Math.abs(dy)
      ? 'translateX('+offset+'px)' : 'translateY('+offset+'px)';
  };
  grid.onpointercancel=e=>{
    if(drag?.id!==e.pointerId)return;
    grid.children[drag.from].firstChild.style.transform='';drag=null;
  };
  grid.onpointerup=e=>{
    if(!drag || e.pointerId!==drag.id)return;
    const {from,x,y}=drag;drag=null;grid.children[from].firstChild.style.transform='';
    const dx=e.clientX-x,dy=e.clientY-y;
    if(Math.max(Math.abs(dx),Math.abs(dy))<Math.max(8,grid.clientWidth/32))return;
    const i=from+(Math.abs(dx)>Math.abs(dy)?Math.sign(dx):Math.sign(dy)*N);
    if(i<0 || i>=board.length || !adjacent(i,from))return;
    swap(board,from,i);
    let hit=matches(board);
    if(!hit.size){swap(board,from,i);render();note.textContent+=' · Нужен ряд из трёх';return}
    busy=true;moves--;
    const changed=new Set();
    while(hit.size){
      for(const k of hit){for(let j=k;j>=0;j-=N)changed.add(j)}
      score+=hit.size;
      for(let x=0;x<N;x++){
        const kept=board.filter((_,k)=>k%N===x && !hit.has(k));
        while(kept.length<N)kept.unshift(random());
        kept.forEach((v,y)=>board[y*N+x]=v);
      }
      hit=matches(board);
    }
    if(!playable(board))board=freshBoard();
    render();
    for(const k of changed)grid.children[k].firstChild.animate?.(
      [{transform:'translateY(-32%)',opacity:.6},{transform:'translateY(0)',opacity:1}],
      {duration:120,easing:'ease-out'});
    if(score>=32){note.textContent='Получилось! Выбери награду';rewards.hidden=false}
    else if(!moves){note.textContent='Ходы закончились. В этот раз без бонуса.';leave.hidden=false}
    else busy=false;
  };
  render();
}
