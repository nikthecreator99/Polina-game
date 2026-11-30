import { startMatch } from './match.js';
import { River, river } from './river.js';
import { Cellar, cellar } from './cellar.js';
import { Forest } from './forest.js';
import { Yard } from './yard.js';
import { Game } from './game.js';
import { LEVELS, MAPS } from './levels.js';
import { CONFIG, OUTFITS, DEFAULT_OUTFIT } from './config.js';
import { loadAssets } from './assets.js';
import { APP_VERSION } from './version.js';
import { input, initInput } from './input.js';
import { save, persist } from './save.js';
import { drawBackground, drawVignette, setRenderScale } from './draw.js';

// Виртуальная высота экрана; ширина зависит от пропорций устройства.
// На телефоне (низкий широкий экран) мир чуть крупнее, чтобы Полину было хорошо видно.
let VIEW_H = 540;

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const $ = (id) => document.getElementById(id);

let viewW = 960;
let scale = 1;
let game = null;
let levelIndex = 0;
let preview = false;
let mode = 'menu'; // menu | intro | play | pause | complete | over
let menuTime = 0;

// ---------- размер экрана ----------
function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = window.innerWidth;
  const h = window.innerHeight;
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  VIEW_H = h < 500 ? 450 : 540;
  scale = canvas.height / VIEW_H;
  viewW = canvas.width / scale;
  setRenderScale(scale);
  if (game) game.setView(viewW, VIEW_H);
}
window.addEventListener('resize', resize);
window.addEventListener('orientationchange', () => setTimeout(resize, 200));

// ---------- экраны ----------
const SCREENS = ['menu', 'levels', 'wardrobe', 'shop', 'intro', 'pause', 'complete', 'gameover', 'chocolate', 'match'];
function show(name) {
  for (const s of SCREENS) $(`screen-${s}`).classList.toggle('hidden', s !== name);
  const playing = name === null || name === 'pause';
  $('hud').classList.toggle('hidden', !playing);
  $('controls').classList.toggle('hidden', name !== null);
}

function toast(text) {
  const t = $('toast');
  t.textContent = text;
  t.classList.remove('hidden');
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => t.classList.add('hidden'), 2200);
}

function goMenu() {
  document.body.classList.remove('yard-mode', 'forest-mode');
  game = null;
  preview = false;
  mode = 'menu';
  $('menu-coins').textContent = save.coins;
  $('menu-girl').src = frontImg(save.outfit);
  show('menu');
  checkUpdate();
}

// ---------- обновления ----------
// Сайт с игрой отдаёт свежие файлы сразу, поэтому обычно игра обновляется сама при запуске.
// Два случая плашки:
//  • «Вышло обновление!» — игра давно открыта (висит в фоне), а на сайте уже новая версия: кнопка «Обновить игру».
//  • «Игра обновилась!» — игра уже новая, а игрок этого ещё не видел: показываем, что нового.
// Плюс маленькая кнопка «Обновить» на главной — всегда можно перезагрузить игру вручную.
let updateInfo = null;
let plaqueMode = null; // 'update' | 'news'
let updateLater = 0;
async function fetchVersion() {
  if (location.protocol === 'file:') return null;
  try {
    const r = await fetch(`version.json?t=${Date.now()}`, { cache: 'no-store' });
    return r.ok ? await r.json() : null;
  } catch { return null; } // нет сети — проверим позже
}
async function checkUpdate() {
  const info = await fetchVersion();
  if (info && Number(info.version) > APP_VERSION) { updateInfo = info; plaqueMode = 'update'; }
  else if ((save.seenVersion || 0) < APP_VERSION) {
    const veteran = save.seenVersion > 0 || save.coins > 0 || save.unlocked > 1 || save.owned.length > 1;
    if (veteran && info && Number(info.version) === APP_VERSION) { updateInfo = info; plaqueMode = 'news'; }
    else if (!veteran) { save.seenVersion = APP_VERSION; persist(); }
  }
  showUpdateIfReady();
}
function showUpdateIfReady() {
  if (!updateInfo || mode !== 'menu') return;
  if (plaqueMode === 'update' && Date.now() < updateLater) return;
  const box = $('update');
  if (!box.classList.contains('hidden')) return;
  const news = plaqueMode === 'news';
  $('update-title').textContent = news ? 'Игра обновилась!' : (updateInfo.title || 'Вышло обновление!');
  $('update-go').textContent = news ? 'Отлично!' : 'Обновить игру';
  $('update-go').disabled = false;
  $('update-later').classList.toggle('hidden', news);
  const ul = $('update-notes');
  ul.innerHTML = '';
  for (const n of updateInfo.notes || []) {
    const li = document.createElement('li');
    li.textContent = n;
    ul.appendChild(li);
  }
  box.classList.remove('hidden');
}
$('update-later').addEventListener('click', () => {
  $('update').classList.add('hidden');
  updateLater = Date.now() + 10 * 60 * 1000; // напомним через 10 минут
});
async function reloadFresh(v) {
  try {
    const reg = await navigator.serviceWorker?.getRegistration();
    await reg?.update();
    const keys = await caches.keys();
    await Promise.all(keys.map((k) => caches.delete(k)));
  } catch { /* всё равно перезагрузим */ }
  location.replace(`${location.pathname}?v=${v || Date.now()}`);
}
$('update-go').addEventListener('click', () => {
  if (plaqueMode === 'news') {
    save.seenVersion = APP_VERSION;
    persist();
    updateInfo = null;
    $('update').classList.add('hidden');
    return;
  }
  $('update-go').disabled = true;
  $('update-go').textContent = 'Обновляем…';
  reloadFresh(updateInfo?.version);
});
$('menu-refresh').addEventListener('click', () => {
  $('menu-refresh').textContent = 'Обновляем…';
  reloadFresh();
});
document.addEventListener('visibilitychange', () => { if (!document.hidden) checkUpdate(); });

// ---------- гардероб и ярмарка ----------
const wornId = () => (OUTFITS[save.outfit] ? save.outfit : DEFAULT_OUTFIT);
const frontImg = (id) => `img/polina/front-${OUTFITS[id] ? id : DEFAULT_OUTFIT}.webp`;
let wardrobeSel = DEFAULT_OUTFIT;

// Главная: в сарафане Полина 3 секунды стоит, потом 3 секунды танцует, и так по кругу.
let dancing = false;
setInterval(() => {
  dancing = !dancing && mode === 'menu' && wornId() === 'sundress';
  $('screen-menu').classList.toggle('dancing', dancing);
}, 3000);

function openWardrobe() {
  wardrobeSel = wornId();
  renderWardrobe();
  mode = 'wardrobe';
  show('wardrobe');
}

function renderWardrobe() {
  const o = OUTFITS[wardrobeSel];
  const owned = save.owned.includes(wardrobeSel);
  $('wardrobe-big').src = frontImg(wardrobeSel);
  $('wardrobe-name').textContent = o.name;
  $('wardrobe-note').textContent = owned ? o.note : `${o.note}. Можно купить на ярмарке за ${o.price} монеток.`;
  const wear = $('wardrobe-wear');
  if (!owned) wear.textContent = 'На ярмарку';
  else if (wardrobeSel === wornId()) wear.textContent = 'Уже надето';
  else wear.textContent = 'Надеть';
  wear.disabled = owned && wardrobeSel === wornId();
  const list = $('wardrobe-list');
  list.innerHTML = '';
  for (const id of Object.keys(OUTFITS)) {
    const b = document.createElement('button');
    b.className = 'outfit';
    b.classList.toggle('sel', id === wardrobeSel);
    b.classList.toggle('worn', id === wornId());
    b.classList.toggle('locked', !save.owned.includes(id));
    b.setAttribute('aria-label', OUTFITS[id].name);
    b.innerHTML = `<img src="${frontImg(id)}" alt="">`;
    b.addEventListener('click', () => { wardrobeSel = id; renderWardrobe(); });
    list.appendChild(b);
  }
}

$('wardrobe-wear').addEventListener('click', () => {
  if (!save.owned.includes(wardrobeSel)) { openShop(); return; }
  save.outfit = wardrobeSel;
  persist();
  renderWardrobe();
  toast(`Полина переоделась: ${OUTFITS[wardrobeSel].name.toLowerCase()}`);
});

const BLANKETS = ['#c94f4f', '#4f7cc9', '#d99a2b', '#7a5aa8', '#3f9a6b'];

function openShop() {
  renderShop();
  mode = 'shop';
  show('shop');
}

function renderShop() {
  $('shop-coins').textContent = save.coins;
  const box = $('shop-items');
  box.innerHTML = '';
  Object.entries(OUTFITS).forEach(([id, o], i) => {
    const owned = save.owned.includes(id);
    const b = document.createElement('button');
    b.className = 'shop-item';
    b.classList.toggle('owned', owned);
    b.style.setProperty('--blanket', BLANKETS[i % BLANKETS.length]);
    b.style.setProperty('--tilt', `${[-4, 3, -2, 4][i % 4]}deg`);
    const price = owned ? (id === wornId() ? 'надето' : 'уже твоё') : `${o.price} монеток`;
    b.innerHTML = `<span class="blanket"></span><img src="${frontImg(id)}" alt=""><span class="tag">${o.name}<small>${price}</small></span>`;
    b.addEventListener('click', () => buy(id));
    box.appendChild(b);
  });
}

function buy(id) {
  const o = OUTFITS[id];
  if (save.owned.includes(id)) {
    save.outfit = id;
    persist();
    renderShop();
    toast(`Полина переоделась: ${o.name.toLowerCase()}`);
    return;
  }
  if (save.coins < o.price) {
    toast(`Не хватает ${o.price - save.coins} монеток. Собери их в уровнях!`);
    return;
  }
  save.coins -= o.price;
  save.owned.push(id);
  save.outfit = id;
  persist();
  renderShop();
  toast(`Обновка: ${o.name.toLowerCase()}! Полина сразу переоделась`);
}

const story = [
  ['У калитки', 'Мне шесть. Я Полина, а это Зелёный! Слышишь гудок? Со двора уже слышно, как поезд подходит к станции.'],
  ['Через ручей', 'До станции есть короткая тропка. По мосткам я бегу быстро: стоит замешкаться, и доски ухнут в овраг!'],
  ['Наперегонки с поездом', 'Вон уже видно крышу станции. Поможешь добежать? Подбирай монетки и смотри под ноги: гуси тоже вышли на прогулку.'],
];

function showSplash(then) {
  const el = $('splash');
  const pictures = [...el.querySelectorAll('.story-landscape img')];
  const leaves = el.querySelector('.splash-leaves');
  leaves.innerHTML = '';
  for (let k = 0; k < 14; k++) {
    const f = document.createElement('i');
    f.style.left = `${Math.random() * 100}%`;
    f.style.animationDelay = `${(Math.random() * 3.2).toFixed(2)}s`;
    f.style.animationDuration = `${(3 + Math.random() * 2).toFixed(2)}s`;
    f.style.setProperty('--sx', `${Math.round(Math.random() * 160 - 80)}px`);
    f.style.setProperty('--s', (0.6 + Math.random() * 0.7).toFixed(2));
    leaves.appendChild(f);
  }
  mode = 'splash';
  show('splash');
  el.classList.remove('hidden');
  let index = 0, timer;
  function finish() {
    clearTimeout(timer);
    el.classList.add('hidden');
    then();
  }
  function turn(to) {
    clearTimeout(timer);
    index = to;
    pictures.forEach((img, k) => img.classList.toggle('visible', k === index));
    $('story-count').textContent = 'Глава 1 · Зелёный　' + (index+1) + ' / ' + story.length;
    $('story-title').textContent = story[index][0];
    $('story-text').textContent = story[index][1];
    $('story-prev').disabled = index === 0;
    $('story-next').textContent = index === story.length-1 ? 'К управлению ›' : 'Дальше ›';
    if (index < story.length-1) timer = setTimeout(() => turn(index+1), 11000);
  }
  $('story-prev').onclick = () => turn(Math.max(0, index-1));
  $('story-next').onclick = () => index === story.length-1 ? finish() : turn(index+1);
  $('story-skip').onclick = finish;
  turn(0);
}

function openIntro(i) {
  const L0 = LEVELS[i];
  const firstOfChapter = i === 0 || LEVELS[i - 1].chapter !== L0.chapter;
  if (L0.splash && firstOfChapter && mode !== 'splash') {
    showSplash(() => openIntro(i));
    return;
  }
  levelIndex = i;
  const L = LEVELS[i];
  $('intro-eyebrow').textContent = L.chapter;
  $('intro-title').textContent = i === 0 ? 'Как играть' : L.title;
  $('screen-intro').classList.toggle('first-intro', i === 0);
  document.body.classList.toggle('forest-mode', L.theme === 'forest');
  $('intro-text').textContent = L.text;
  $('intro-text').classList.toggle('hidden', !!L.mission || i === 0);
  $('yard-guide').classList.toggle('hidden', !L.mission);
  $('screen-intro').classList.toggle('yard-intro', !!L.mission);
  $('intro-hints').classList.toggle('hidden', i !== 0);
  mode = 'intro';
  show('intro');
}

function enterCellar(col,wet=false){
  const surface=game;
  let exit=col+1;
  while(exit<surface.level.w-1 && surface.tile(exit,10)!=='#')exit++;
  surface.state='underground';
  const previousRoom=!wet && surface.cellarProgress;
  const Room=wet?River:Cellar;
  const room=new Room(wet?river:cellar,{
    onHud: ({lives})=>{ $('hud-lives').textContent='♥'.repeat(lives); },
    onGameOver:surface.events.onGameOver,
    onComplete:()=>{
      surface.stones=room.stones;
      if(!wet)surface.cellarProgress={tiles:room.level.tiles,openedBoxes:room.openedBoxes};
      surface.lives=room.lives;surface.shields=room.shields;
      surface.shieldUntil=surface.time+Math.max(0,room.shieldUntil-room.time);
      surface.placePlayer({x:(exit+.5)*48,y:surface.groundBelow(exit,9)});
      surface.player.invuln=Math.max(1,surface.shieldUntil-surface.time);
      surface.state='play';game=surface;surface.setView(viewW,VIEW_H);surface.snapCamera();surface.hud();
      document.body.classList.toggle('forest-mode',surface.def.theme==='forest');
      $('hud-title').textContent=surface.def.title;input.reset();
    },
  });
  if(previousRoom){room.level.tiles=previousRoom.tiles;room.openedBoxes=previousRoom.openedBoxes}
  room.stones=surface.stones;
  room.lives=surface.lives;room.shields=surface.shields;
  room.shieldUntil=Math.max(0,surface.shieldUntil-surface.time);room.player.invuln=room.shieldUntil;
  game=room;room.setView(viewW,VIEW_H);room.snapCamera();room.hud();
  document.body.classList.remove('forest-mode');
  $('hud-title').textContent=wet?'Под водой':'Подземный ход';
  toast(wet?'Беги по дну и перепрыгивай камни. Сверху на щуку — и полпути верхом!':'Мышь можно сбить камнем или прыжком сверху');
}
function startLevel() {
  const L = LEVELS[levelIndex];
  document.body.classList.toggle('yard-mode', !!L.mission);
  $('complete-stars').classList.remove('hidden');
  $('complete-why').classList.toggle('hidden', !!L.mission);
  $('btn-throw').setAttribute('aria-label', L.mission ? 'Действие' : 'Бросить камень');
  const forest = L.theme === 'forest';
  const Session = forest ? Forest : L.mission ? Yard : Game;
  game = new Session(L, {
    cave: L.mission ? null : enterCellar,
    yardHud: (slots, rubles, prompt, lives) => {
      const values = [['hud-lives', '♥' + lives + ' · Ведро ' + slots + '/3'], ['hud-coins', rubles + ' / 23 ₽'], ['yard-verb', prompt || 'Искать']];
      for (const [id, value] of values) if ($(id).textContent !== value) $(id).textContent = value;
    },
    message: toast,
    choose: () => { mode = 'chocolate'; input.reset(); show('chocolate'); },
    treat: (name) => {
      awardMissionStars(L.id);
      if (!preview) { save.yardComplete = true; save.unlocked = Math.max(save.unlocked, levelIndex + 2); persist(); }
      $('complete-title').textContent = 'Шоколадка твоя!';
      $('complete-text').textContent = 'Полина разворачивает обёртку и откусывает первый квадратик. Сегодня у неё ' + name + ' шоколадка.';
      show('complete'); mode = 'complete';
    },
    onHud: ({ lives, coins, total }) => {
      $('hud-lives').textContent = '♥'.repeat(Math.max(0, lives));
      $('hud-coins').textContent = forest ? coins + ' / ' + total : coins;
    },
    onComplete: ({ coins, total, lives }) => {
      if (forest) {
        awardMissionStars(L.id);
        if (!preview) {
          save.forestComplete = true;
          save.unlocked = Math.max(save.unlocked, levelIndex + 2);
          persist();
        }
        $('complete-title').textContent = 'Жарёха готова!';
        $('complete-text').textContent = 'Все грибы в сковородке. Картошка подрумянилась, лисички шипят. Можно ужинать!';
        mode = 'complete';
        show('complete');
        return;
      }
      const st = starsFor(coins, total, lives);
      if (!preview) {
        save.coins += coins;
        save.best[L.id] = Math.max(save.best[L.id] || 0, coins);
        save.stars = save.stars || {};
        save.stars[L.id] = Math.max(save.stars[L.id] || 0, st.n);
        save.unlocked = Math.max(save.unlocked, levelIndex + 2);
        persist();
      }
      showCompleteStars(st);
      $('complete-title').textContent = L.title;
      $('complete-text').textContent = `Собрано монеток: ${coins} из ${total}. ` +
        (preview ? 'Пробный забег завершён.' : `Всего в копилке: ${save.coins}.`);
      setTimeout(() => { mode = 'complete'; show('complete'); }, 700);
    },
    onGameOver: () => {
      setTimeout(() => { mode = 'over'; show('gameover'); }, 600);
    },
  });
  if(!preview && save.nextPrize && (save.nextPrize.level===L.id || save.nextPrize.level==='any')){
    if(save.nextPrize.kind==='life')game.lives++;else game.shields++;
    delete save.nextPrize;persist();game.hud();
  }
  game.setView(viewW, VIEW_H);
  game.snapCamera();
  $('hud-title').textContent = L.title;
  input.reset();
  if (L.mission) {
    mode = 'tour';
    tourTime = 0;
    show('tour');
    $('yard-tour').classList.remove('hidden');
    updateTour(0);
  } else {
    mode = 'play';
    show(null);
  }
}
let tourTime = 0;
function finishTour() {
  if(mode !== 'tour') return;
  $('yard-tour').classList.add('hidden');
  game.snapCamera(); input.reset(); mode='play'; show(null);
}
function updateTour(dt) {
  tourTime += dt;
  game.tourCamera(tourTime);
  const caption = tourTime<1.25 ? 'Магазин · шоколадка за 23 ₽' :
    tourTime<2.7 ? 'Приёмка · здесь взвешивают металл' : 'Оба домика справа от двора →';
  if ($('tour-note').textContent !== caption) $('tour-note').textContent=caption;
  if(tourTime>=4.9) finishTour();
}
$('tour-skip').addEventListener('click',finishTour);

// ---------- звёзды ----------
// 1 звезда — за то, что дошла до конца; ещё одна — если собрано 70% монеток и больше;
// ещё одна — если потеряно не больше одной жизни.
function starsFor(coins, total, lives) {
  const coinsOk = total === 0 || coins / total >= 0.7;
  const livesOk = CONFIG.startLives - lives <= 1;
  return { n: 1 + (coinsOk ? 1 : 0) + (livesOk ? 1 : 0), coinsOk, livesOk };
}
const starsHtml = (n) => [1, 2, 3].map((k) => `<i class="star${k <= n ? ' on' : ''}" style="--k:${k}"></i>`).join('');
function awardMissionStars(id) {
  if (!preview) {
    save.stars ||= {};
    save.stars[id] = 3;
  }
  showCompleteStars({n: 3, coinsOk: true, livesOk: true});
}

function showCompleteStars(st) {
  const box = $('complete-stars');
  box.innerHTML = starsHtml(st.n);
  box.classList.remove('pop');
  void box.offsetWidth;
  box.classList.add('pop');
  const tips = [];
  if (!st.coinsOk) tips.push('собери больше монеток');
  if (!st.livesOk) tips.push('потеряй не больше одной жизни');
  $('complete-why').textContent = tips.length ? `Чтобы получить ещё звезду: ${tips.join(' и ')}.` : 'Идеально! Все три звезды.';
}

// ---------- выбор уровня: карта главы ----------
let mapSel = 0;
function openLevels() {
  const L0 = LEVELS[Math.min(save.unlocked, LEVELS.length) - 1];
  mapSel = LEVELS.indexOf(L0);
  mode = 'levels';
  show('levels');
  renderMap();
}
function renderMap() {
  const chapter = LEVELS[mapSel].chapter;
  const M = MAPS[chapter];
  $('map-scene').style.backgroundImage = 'url('+M.img+')';
  $('map-title').textContent = chapter;
  const box = $('map-stops');
  box.innerHTML = '';
  LEVELS.forEach((L, i) => {
    if (L.chapter !== chapter) return;
    const locked = i + 1 > save.unlocked;
    const completedMission = (L.mission && save.yardComplete) || (L.theme === 'forest' && save.forestComplete);
    const stars = completedMission ? 3 : (save.stars || {})[L.id] || 0;
    const b = document.createElement('button');
    b.className = 'map-stop';
    b.dataset.level = L.id;
    b.classList.toggle('sel', i === mapSel);
    b.classList.toggle('locked', locked);
    b.innerHTML = `<span class="badge"><b>${i + 1}</b></span><span class="plate"><span class="name">${L.title}</span>${
      locked ? '<span class="lock">🔒 Сначала пройди уровень ' + i + '</span>' : `<span class="stars">${starsHtml(stars)}</span>`}</span>`;
    b.addEventListener('click', () => {
      if (locked) { toast(`Сначала пройди уровень ${i}`); return; }
      if (mapSel === i) { openIntro(i); return; }
      mapSel = i;
      renderMap();
    });
    box.appendChild(b);
  });
  layoutMap();
}
function layoutMap() {
  const track=$('map-scene'), scroll=$('map-scroll');
  const stops=[...$('map-stops').children];
  const h=scroll.clientHeight, w=scroll.clientWidth;
  const unit = Math.min(1.2, Math.max(.43, h / 925));
  const card = 345 * unit;
  const width = Math.max(w, h * 3, stops.length * card * 1.24);
  track.style.width = width + 'px';
  track.style.setProperty('--s', unit);
  const road = [.73, .64, .49, .61, .47];
  stops.forEach((node, i) => {
    const fraction = (i + .5) / stops.length;
    const height = 206 * unit;
    Object.assign(node.style, {
      left: (width * fraction - card / 2) + 'px', width: card + 'px',
      top: (h * (road[i] ?? .55) - height) + 'px', height: height + 'px'
    });
  });
  const chosen=track.querySelector('.sel');
  if(chosen) scroll.scrollLeft=chosen.offsetLeft+chosen.offsetWidth/2-w/2;
  mapArrows();
}
function mapArrows(){
  const sc=$('map-scroll');
  $('map-prev').disabled=sc.scrollLeft<2;
  $('map-next').disabled=sc.scrollLeft+sc.clientWidth>=sc.scrollWidth-2;
}
$('map-scroll').addEventListener('scroll',mapArrows,{passive:true});
for(const [id,dir] of [['map-prev',-1],['map-next',1]]){
  $(id).addEventListener('click',()=>$('map-scroll').scrollBy({left:dir*$('map-scroll').clientWidth*.68,behavior:'smooth'}));
}
window.addEventListener('resize', () => { if (mode === 'levels') layoutMap(); });
$('map-play').addEventListener('click', () => openIntro(mapSel));

const actions = {
  'new-game': () => openIntro(0),
  levels: openLevels,
  wardrobe: openWardrobe,
  shop: openShop,
  menu: goMenu,
  'start-level': startLevel,
  resume: () => { input.reset(); mode = 'play'; show(null); },
  restart: startLevel,
  bonus: () => {
    mode='match';show('match');input.reset();
    startMatch(prize=>{
      if(!preview){
        if(prize)save.nextPrize={kind:prize,level:LEVELS[levelIndex+1]?.id || 'any'};
        else delete save.nextPrize;
        persist();
      }
      actions['next-level']();
    });
  },
  'next-level': () => {
    if (preview) { goMenu(); return; }
    if (levelIndex + 1 < LEVELS.length) openIntro(levelIndex + 1);
    else { goMenu(); toast('Следующие уровни уже в работе!'); }
  },
};

document.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-action]');
  if (btn && actions[btn.dataset.action]) actions[btn.dataset.action]();
});

$('screen-chocolate').addEventListener('click', e => {
  const choice = e.target.closest('[data-flavour]');
  if (choice && mode === 'chocolate') game.buy(choice.dataset.flavour);
});
function pause() {
  if (mode !== 'play') return;
  mode = 'pause';
  show('pause');
}
$('btn-pause').addEventListener('click', pause);
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
window.addEventListener('keydown', (e) => { if (e.code === 'Escape' || e.code === 'KeyP') mode === 'play' ? pause() : mode === 'pause' && actions.resume(); });

function useShield(){if(mode==='play')game.activateShield()}
$('btn-shield').addEventListener('pointerdown',e=>{e.preventDefault();useShield()});
window.addEventListener('keydown',e=>{if(e.code==='KeyC' && !e.repeat)useShield()});
// ---------- главный цикл ----------
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;

  if (mode === 'tour') updateTour(dt);
  else if (game && mode === 'play') game.step(dt);
  input.endFrame();

  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.imageSmoothingEnabled = true;
  if (game) {
    game.draw(ctx);
    const ammo=String(game.stones);
    if($('ammo').textContent!==ammo)$('ammo').textContent=ammo;
    const shieldButton=$('btn-shield');
    shieldButton.disabled=!game.shields || game.shieldUntil>game.time;
    const count=String(game.shields);
    if(shieldButton.firstElementChild.textContent!==count)shieldButton.firstElementChild.textContent=count;
  } else {
    // Фон главного меню: медленно «едем» по Зелёному, слева стоит Полина.
    menuTime += dt;
    drawBackground(ctx, 'zeleny', menuTime * 20, 0, viewW, VIEW_H, menuTime);
    drawVignette(ctx, viewW);
  }
  requestAnimationFrame(frame);
}

// ---------- старт ----------
document.title = `${CONFIG.titleTop} ${CONFIG.titleName}`;
initInput();
resize();
goMenu();
const previewId = new URLSearchParams(location.search).get('preview');
const previewIndex = LEVELS.findIndex((level) => level.id === previewId);
if (previewIndex >= 0) {
  preview = true;
  openIntro(previewIndex);
  $('intro-eyebrow').textContent += ' · Пробный забег';
}
requestAnimationFrame(frame);
// Картинки грузятся несколько секунд; пока они не пришли, показываем заставку.
// Если интернет пропал, через 12 секунд всё равно пускаем в игру (нарисуем запасным кодом).
Promise.race([loadAssets(), new Promise((r) => setTimeout(r, 12000))])
  .then(() => $('loading').classList.add('done'));

// Для автотестов и отладки в консоли.
window.__polina = { getGame: () => game, input };

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
