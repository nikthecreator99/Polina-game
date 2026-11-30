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
  let board=freshBoard(), selected=-1, moves=6, score=0, busy=false;
  rewards.hidden=true;leave.hidden=true;
  const finish=prize=>{grid.onclick=null;rewards.onclick=null;leave.onclick=null;done(prize)};
  leave.onclick=()=>finish(null);
  rewards.onclick=e=>{const b=e.target.closest('[data-prize]');if(b)finish(b.dataset.prize)};
  function render(){
    grid.replaceChildren(...board.map((v,i)=>{
      const b=document.createElement('button'), img=new Image();
      b.type='button';b.dataset.i=i;b.setAttribute('aria-pressed',String(i===selected));
      img.src='img/'+pieces[v][1];img.alt=pieces[v][0];b.append(img);return b;
    }));
    note.textContent='Собрано '+score+' / 24 · Ходов '+moves;
  }
  grid.onclick=async e=>{
    const b=e.target.closest('button');if(!b || busy)return;
    const i=Number(b.dataset.i);
    if(selected<0 || !adjacent(i,selected)){selected=selected===i?-1:i;render();return}
    const from=selected;selected=-1;swap(board,from,i);
    let hit=matches(board);
    if(!hit.size){swap(board,from,i);render();note.textContent+=' · Нужен ряд из трёх';return}
    busy=true;moves--;
    while(hit.size){
      render();for(const k of hit)grid.children[k].classList.add('matched');
      await new Promise(r=>setTimeout(r,260));score+=hit.size;
      for(let x=0;x<N;x++){
        const kept=board.filter((_,k)=>k%N===x && !hit.has(k));
        while(kept.length<N)kept.unshift(random());
        kept.forEach((v,y)=>board[y*N+x]=v);
      }
      hit=matches(board);
    }
    if(!playable(board))board=freshBoard();
    render();
    if(score>=24){note.textContent='Получилось! Выбери награду';rewards.hidden=false}
    else if(!moves){note.textContent='Ходы закончились. В этот раз без бонуса.';leave.hidden=false}
    else busy=false;
  };
  render();
}
