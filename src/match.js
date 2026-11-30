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
const position = (x, y) => 'translate(' + (100*x) + '%, ' + (100*y) + '%)';
const place = i => position(i % N, Math.floor(i / N));

function animate(node, frames, duration, easing) {
  if (!node.animate) return Promise.resolve();
  return node.animate(frames, {duration, easing}).finished;
}

export function startMatch(done) {
  const grid = document.querySelector('#match-grid'), note = document.querySelector('#match-note');
  const rewards = document.querySelector('#match-rewards'), leave = document.querySelector('#match-leave');
  let board = freshBoard(), moves = 6, score = 0, busy = false, drag = null;
  const chips = [];
  const cells = board.map((value, i) => {
    const cell = document.createElement('button');
    cell.type = 'button';
    cell.dataset.i = i;
    return cell;
  });
  grid.replaceChildren(...cells);
  function chip(value, transform) {
    const node = document.createElement('span'), img = new Image();
    node.className = 'match-chip';
    node.style.transform = transform;
    img.src = 'img/' + pieces[value][1];
    img.alt = '';
    img.draggable = false;
    node.append(img);
    grid.append(node);
    return node;
  }
  board.forEach((value, i) => chips.push(chip(value, place(i))));
  rewards.hidden = leave.hidden = true;

  function updateNote() {
    note.textContent = 'Собрано ' + score + ' / 32 · Ходов ' + moves;
    cells.forEach((cell, i) => cell.setAttribute('aria-label', pieces[board[i]][0]));
  }
  function finish(prize) {
    grid.onpointerdown = grid.onpointermove = grid.onpointerup = grid.onpointercancel = null;
    rewards.onclick = leave.onclick = null;
    done(prize);
  }
  leave.onclick = () => finish(null);
  rewards.onclick = e => {
    const b = e.target.closest('[data-prize]');
    if (b) finish(b.dataset.prize);
  };

  function slide(node, to, duration, easing) {
    const from = node.style.transform;
    node.style.transform = to;
    return animate(node, [{transform:from}, {transform:to}], duration, easing);
  }
  async function exchange(a, b) {
    swap(board, a, b);
    swap(chips, a, b);
    await Promise.all([slide(chips[a], place(a), 115, 'ease-out'), slide(chips[b], place(b), 115, 'ease-out')]);
  }
  async function collapse(hit) {
    await Promise.all([...hit].map(i => animate(chips[i].firstChild,
      [{transform:'scale(1)', opacity:1}, {transform:'scale(.45)', opacity:0}], 120, 'ease-in')));
    for (const i of hit) chips[i].remove();
    const falling = [];
    for (let x = 0; x < N; x++) {
      let row = N - 1;
      function drop(value, node, sourceRow) {
        const target = row * N + x, distance = row - sourceRow;
        board[target] = value;
        chips[target] = node;
        if (distance) falling.push(slide(node, place(target), 150 + distance*48, 'cubic-bezier(.35,.02,.72,1)'));
        row--;
      }
      for (let y = N - 1; y >= 0; y--) {
        const i = y * N + x;
        if (!hit.has(i)) drop(board[i], chips[i], y);
      }
      const missing = row + 1;
      while (row >= 0) {
        const value = random(), source = row - missing;
        drop(value, chip(value, position(x, source)), source);
      }
    }
    await Promise.all(falling);
  }
  async function move(a, b) {
    busy = true;
    await exchange(a, b);
    let hit = matches(board);
    if (!hit.size) {
      await exchange(a, b);
      updateNote();
      note.textContent += ' · Нужен ряд из трёх';
      busy = false;
      return;
    }
    moves--;
    while (hit.size) {
      score += hit.size;
      updateNote();
      await collapse(hit);
      hit = matches(board);
    }
    updateNote();
    if (score >= 32) {
      note.textContent = 'Получилось! Выбери награду';
      rewards.hidden = false;
    } else if (!moves) {
      note.textContent = 'Ходы закончились. В этот раз без бонуса.';
      leave.hidden = false;
    } else {
      if (!playable(board)) {
        note.textContent = 'Ходов на поле нет · Новые фишки';
        const fresh = freshBoard();
        await Promise.all(chips.map((node, i) => slide(node, position(i%N, Math.floor(i/N)+N), 260, 'ease-in')));
        await Promise.all(fresh.map((value, i) => {
          chips[i].remove();
          chips[i] = chip(value, position(i%N, Math.floor(i/N)-N));
          return slide(chips[i], place(i), 320, 'ease-out');
        }));
        board = fresh;
        updateNote();
      }
      busy = false;
    }
  }

  grid.onpointerdown = e => {
    const cell = e.target.closest('button');
    if (!cell || busy || drag || e.button !== 0) return;
    drag = {id:e.pointerId, from:Number(cell.dataset.i), x:e.clientX, y:e.clientY};
    grid.setPointerCapture(e.pointerId);
  };
  grid.onpointermove = e => {
    if (drag?.id !== e.pointerId) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    const horizontal = Math.abs(dx) > Math.abs(dy);
    const delta = Math.max(-65, Math.min(65, (horizontal ? dx : dy) * 100*N/grid.clientWidth));
    chips[drag.from].style.transform = place(drag.from) + ' translate(' +
      (horizontal ? delta : 0) + '%, ' + (horizontal ? 0 : delta) + '%)';
  };
  grid.onpointercancel = e => {
    if (drag?.id !== e.pointerId) return;
    slide(chips[drag.from], place(drag.from), 90, 'ease-out');
    drag = null;
  };
  grid.onpointerup = e => {
    if (drag?.id !== e.pointerId) return;
    const {from, x, y} = drag;
    drag = null;
    const dx = e.clientX - x, dy = e.clientY - y;
    const to = from + (Math.abs(dx) > Math.abs(dy) ? Math.sign(dx) : Math.sign(dy)*N);
    if (Math.max(Math.abs(dx), Math.abs(dy)) < Math.max(8,grid.clientWidth/32) ||
        to < 0 || to >= board.length || !adjacent(from,to)) {
      slide(chips[from], place(from), 90, 'ease-out');
      return;
    }
    return move(from, to);
  };
  updateNote();
}
