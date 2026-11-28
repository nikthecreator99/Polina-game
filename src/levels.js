// Уровни задаются ASCII-картой. Одна клетка = 48 px.
//   #  земля            =  платформа         B  ящик (ломается броском)
//   o  монетка          ~  лужа (минус жизнь) E  гусь (ходит туда-сюда)
//   C  контрольная точка F  финиш             P  старт
//   !  шаткий настил     ^  пружина
// Пустые строки сверху дают место для прыжков.

export const LEVELS = [
  {
    id: 'zeleny-1',
    age: 'child',
    chapter: 'Глава 1 · Зелёный',
    title: 'Летняя пробежка',
    // Заставка главы: сцена и вывеска (box — где вывеска на сцене: left, top, width в долях).
    splash: { img: 'img/ui/chapter-1.jpg', plaque: 'img/ui/chapter-1-plaque.webp', ratio: 1850 / 850, box: [400 / 1850, 90 / 850, 1050 / 1850] },
    text: 'Лето в Зелёном. Полине шесть, и ей срочно надо добежать до станции. По дороге научимся бегать, прыгать и кидаться камнями.',
    theme: 'zeleny',
    // Таблички-подсказки: col — столбец карты, где стоит табличка.
    signs: [
      { col: 4, text: 'Зажми ◀ ▶ слева, чтобы бежать' },
      { col: 11, text: 'Большая кнопка справа: прыжок' },
      { col: 19, text: 'Овраг! Держи прыжок дольше, чтобы прыгнуть дальше' },
      { col: 27, text: 'Собирай монетки, потом купим на них одежду' },
      { col: 43, text: 'Ящик мешает! Кидай камень кнопкой с камушком' },
      { col: 52, text: 'Гусь! Прыгни на него или кинь камень' },
      { col: 61, text: 'Тут осторожно, два оврага подряд' },
      { col: 75, text: 'Беги к станции!' },
    ],
    map: [
      '                                                                                                            ',
      '                                                                                                            ',
      '                                                                                                            ',
      '                                                                                                            ',
      '                                                                                                            ',
      '                                    ooo                                                                     ',
      '                                   ====        B                                                            ',
      '               oo     ooo      oo              B                ooo   ooo   B                               ',
      '               ##             ====             B                                                            ',
      '  P   o o      ##                   o o o      B  C   o o E o o                o oF                         ',
      '######################   #######################################   ##   ####################################',
      '######################   #######################################   ##   ####################################',
    ],
  },
  {
    id: 'zeleny-3',
    age: 'child',
    chapter: 'Глава 1 · Зелёный',
    title: 'Скрипучая переправа',
    text: 'Переберись через ручей. Пружины подбрасывают высоко, а старые мостки долго не держат.',
    theme: 'zeleny',
    creek: true,
    wheelCol: 144,
    signs: [
      { col: 6, text: 'Наступи на пружину — она подбросит сама' },
      { col: 22, text: 'Доски с перевязью дрожат под ногами. Не стой!' },
      { col: 66, text: 'По пружине — наверх. Перепрыгни её, чтобы остаться внизу' },
    ],
    map: [
      '',
      '',
      '',
      '                                                                                o',
      '              oo                                                        oo        o o o                oo                            o                 o',
      '                oooo                                         o            oo  o   =====  o o o                                           oo             o',
      '                 ====                              o   o                  ======         !!!!! o o                                    o o                o o      o',
      '                                  o               o      o o                                   ====       o o                          ====   oo         !!!          o o o',
      '          o           o             B         o      o   ===   o                 B                       !!!!        B o                     !!!                o   o',
      '  P  o o o              o       oo  B o E  C o  o   !!!       !!o C o        oo  B Eo   o B E   o o             o o  B  E o  C o                  o            o ####       o o F',
      '############^^############!!!!!################!!!              ######^^#############~~#######~#####^^         ###################^^              ##^^        ##########   ###################',
      '###############################################                 ######################################         #####################              ####        ##########   ###################',
    ],
  },
  {
    id: 'zeleny-2',
    age: 'child',
    chapter: 'Глава 1 · Зелёный',
    title: 'К Кристине через весь Зелёный',
    text: 'Кристина ждёт у станции на другом конце Зелёного. Дорога длинная: после дождя кругом лужи, овраги, мостки и целая стая гусей.',
    theme: 'zeleny',
    signs: [
      { col: 5, text: 'Кристина ждёт на станции. Беги!' },
      { col: 11, text: 'После дождя лужи. Не наступай!' },
      { col: 59, text: 'Наступи на батут и прыгай дальше, пока доски держат' },
      { col: 97, text: 'Стена из ящиков! Кидай камни' },
      { col: 125, text: 'Осторожно, гусиная стая!' },
      { col: 202, text: 'Кристина уже машет рукой!' },
    ],
    map: [
      '',
      '',
      '',
      '',
      '',
      '                                     o o o                                                                        oEo',
      '                                       E                              ooo                           B             ===                                       ooEoo',
      '             oooo              ooo   ======                      ooo  !!!       o o o o             B                 ooo     o o o o o o o o       oooo    =====               ooo          ooo',
      '                                                  B              !!!      ==                        B         ===     !!! !!                                          B',
      '  P   oooo         oo  E   oo                 E   B ooo     C                      E       E   E    B ooo C                     E    E    E       C      E        E   B  E          C              E   E  ooo  F',
      '##############~~###############   #####################   ###^^              ####~####~####################^^               ##################   ####~~#########################   #####~####   ######################',
      '###############################   #####################   #####              ################################               ##################   ###############################   ##########   ######################'
    ],
  },
  {
    id: 'medyaha', age: 'child', chapter: 'Глава 1 · Зелёный',
    title: 'Медяха на шоколадку', mission: 'scrap', theme: 'zeleny',
    text: 'Шоколадка стоит 15 ₽. Ищи блеск в земле, копай и тяни находки. Сдай ведро на вес, а потом выбери шоколадку. На клавиатуре действие — X.',
    map: [
      '', '', '', '', '', '', '', '', '', '   P         E           E                 E',
      '#'.repeat(28) + '  ====  ' + '#'.repeat(25),
      '#'.repeat(28) + '        ' + '#'.repeat(25),
      '#'.repeat(61), '#'.repeat(61),
    ],
  },
];

// Карты глав для выбора уровня. Координаты в пикселях картинки карты:
// stops — где плашка уровня (x0, y0, x1, y1); play — кнопка «Играть». Карта закрывает экран целиком,
// по центру — середина между станциями.
export const MAPS = {
  'Глава 1 · Зелёный': {
    img: 'img/ui/levels-zeleny.jpg',
    w: 1850,
    h: 850,
    play: [800, 615, 1145, 712],
    stops: {
      'medyaha': [1578, 30, 1840, 220],
      'zeleny-1': [155, 392, 537, 585],
      'zeleny-3': [765, 255, 1197, 460],
      'zeleny-2': [1240, 112, 1590, 310],
    },
  },
};

export const TILE = 48;

export function parseLevel(def) {
  const rows = def.map;
  const h = rows.length;
  const w = Math.max(...rows.map((r) => r.length));
  const tiles = [];
  const bridges = [];
  const springs = [];
  const streams = [];
  const coins = [];
  const enemies = [];
  let start = { x: 2, y: h - 3 };
  let finish = null;
  const checkpoints = [];
  for (let y = 0; y < h; y++) {
    const row = rows[y].padEnd(w, ' ');
    const out = [];
    for (let x = 0; x < w; x++) {
      const c = row[x];
      let t = ' ';
      switch (c) {
        case '#': case '=': case 'B': case '~': t = c; break;
        case '!': case '^': {
          const spans = c === '!' ? bridges : springs;
          if (row[x - 1] === c) spans[spans.length - 1].width++;
          else spans.push({ col: x, row: y, width: 1, triggeredAt: -Infinity });
          t = c;
          break;
        }
        case 'o': coins.push({ x: x * TILE + TILE / 2, y: y * TILE + TILE / 2, taken: false }); break;
        case 'E': enemies.push({ x: x * TILE + 4, y: y * TILE + TILE - 36 }); break;
        case 'P': start = { x, y }; break;
        case 'F': finish = { x: x * TILE, y: y * TILE }; break;
        case 'C': checkpoints.push({ x: x * TILE, y: y * TILE, active: false }); break;
        default: break;
      }
      out.push(t);
    }
    tiles.push(out);
  }
  if (def.creek) {
    for (let x = 0; x < w; x++) {
      if (tiles[h - 1][x] !== ' ') continue;
      const col = x;
      while (x + 1 < w && tiles[h - 1][x + 1] === ' ') x++;
      streams.push({ col, end: x + 1 });
    }
  }
  return { w, h, tiles, coins, enemies, start, finish, checkpoints, bridges, springs, streams };
}
