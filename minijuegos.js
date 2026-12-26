/* Minijuegos de "Follow the star" / "Sigue la estrella".
   Uso:  XmasGames.open('trees' | 'cats', {lang:'es'|'en', name:'...', onClose(){}})
   El módulo crea su propia capa encima de la página; no necesita HTML ni CSS extra
   
   Opcional: mute:true|false para abrir sin/con sonido; si falta, recuerda lo último que eligió la persona.
   XmasGames.setLang(l) cambia el idioma con un juego abierto. Al cerrar, devuelve el foco y llama a onClose.
   (solo las fuentes "Press Start 2P" y "VT323", que la página ya carga). */
(() => {
'use strict';

/* ---------- textos ---------- */
const TXT = {
  es: {
    start: 'Jugar', again: 'Otra vez', retry: 'Seguir desde acá', exit: 'Volver', close: 'Cerrar', sound: 'Sonido', paused: 'Pausa', resume: 'Continuar',
    lives: 'Vidas', score: 'Puntos', best: 'Récord', wave: 'Ronda', tilt: 'Equilibrio', hung: 'Adornos',
    trees: {
      name: 'Papá Noel y los arbolitos',
      story: 'Unos arbolitos traviesos se robaron los regalos. ¡Recuperalos con la varita de Papá Noel!',
      how: ['Deslizá el dedo o mové el mouse para volar. Mantené apretado para disparar.', 'Con teclado: flechas y barra espaciadora.', 'Esquivá las bolitas y agarrá los regalos que caen: traen sorpresas. Los arbolitos nevados necesitan dos disparos.'],
      waves: ['Ronda 1', 'Ronda 2', '¡Arbolitos nevados!', '¡El Gran Abeto!'], triple: '¡Disparo triple!', heart: '¡Una vida!', pts: '+50',
      win: '¡Regalos a salvo{name}!', winT: 'Los arbolitos prometieron portarse bien.', lose: '¡Uy, qué porrazo!', loseT: 'Los renos ya se sacudieron la nieve. ¿Probamos de nuevo?'
    },
    cats: {
      name: 'Gatos al ataque',
      story: 'Decorá el arbolito antes de que los gatos te roben los adornos... ¡o lo tiren!',
      how: ['Elegí un adorno abajo y tocá un punto brillante del árbol.', 'Tocá a los gatos para espantarlos. Si uno se escapa con un adorno, tocalo y lo suelta. El gris gordo necesita dos toques.', 'Con teclado: flechas y Enter para colgar, barra espaciadora para espantar.'],
      star: '¡Ahora la estrella!', shoo: ['¡Miau!', '¡Fsss!', '¡Mrrp!'], back: '¡Recuperado!', grr: '¡Grrr!', stolen: '¡Se lo llevó!', careful: '¡Se cae!', leap: '¡MIAUUU!', thud: '¡PUM!',
      win: '¡Qué lindo quedó{name}!', winT: 'Hasta los gatos se quedaron mirándolo.', lose: '¡Se cayó el árbol!', loseT: 'Los gatos dicen que ellos no fueron. Espantá a los que trepan antes de que se vacíe la barra de equilibrio.', time: 'Tiempo', lost: 'Adornos robados'
    }
  },
  en: {
    start: 'Play', again: 'Play again', retry: 'Continue from here', exit: 'Go back', close: 'Close', sound: 'Sound', paused: 'Paused', resume: 'Resume',
    lives: 'Lives', score: 'Score', best: 'Best', wave: 'Round', tilt: 'Balance', hung: 'Ornaments',
    trees: {
      name: 'Santa vs. the little trees',
      story: "Some naughty little trees stole the presents. Win them back with Santa's wand!",
      how: ['Slide your finger or move the mouse to fly. Press and hold to shoot.', 'On a keyboard: arrow keys and space bar.', 'Dodge the ornaments and catch the falling gifts: they hold surprises. Snowy trees take two shots.'],
      waves: ['Round 1', 'Round 2', 'Snowy trees!', 'The Great Fir!'], triple: 'Triple shot!', heart: 'Extra life!', pts: '+50',
      win: 'Presents saved{name}!', winT: 'The little trees promised to behave.', lose: 'Ouch, what a bump!', loseT: 'The reindeer have shaken off the snow. Shall we try again?'
    },
    cats: {
      name: 'Cats on the attack',
      story: 'Decorate the tree before the cats steal your ornaments... or knock it over!',
      how: ['Pick an ornament below, then tap a glowing spot on the tree.', 'Tap the cats to shoo them. If one runs off with an ornament, tap it to get it back. The chubby gray one takes two taps.', 'On a keyboard: arrows and Enter to hang, space bar to shoo.'],
      star: 'Now the star!', shoo: ['Meow!', 'Hiss!', 'Mrrp!'], back: 'Got it back!', grr: 'Grrr!', stolen: 'Stolen!', careful: "It's falling!", leap: 'MEOOOW!', thud: 'THUD!',
      win: 'It looks beautiful{name}!', winT: 'Even the cats stopped to stare.', lose: 'Tree down!', loseT: 'The cats say it was not them. Shoo the climbers before the balance bar runs out.', time: 'Time', lost: 'Ornaments stolen'
    }
  }
};

/* ---------- utilidades de dibujo ---------- */
const rr = Math.round, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), TAU = Math.PI * 2;
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const LIGHTS = ['#ff4d4d', '#ffd35e', '#5ee0ff', '#ff8fe0', '#8dff7a'];
let g, W = 180, H = 320;
const R = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(rr(x), rr(y), rr(w), rr(h)); };
const disc = (cx, cy, r, c, a = 1) => { cx = rr(cx); cy = rr(cy); r = rr(r); g.globalAlpha = a; for (let y = -r; y <= r; y++) { const w = rr(Math.sqrt(r * r - y * y)); R(cx - w, cy + y, w * 2 + 1, 1, c); } g.globalAlpha = 1; };
const glow = (x, y, r, c, a) => { disc(x, y, r, c, a * .45); disc(x, y, r * .66, c, a * .6); disc(x, y, r * .36, c, a); };
const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const hash = (x, y) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, rr(w)); c.height = Math.max(1, rr(h)); return c; };
const on = (c, fn) => { const old = g; g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingEnabled = false; fn(); g = old; return c; };
function sprite(rows, pal) {
  const w = Math.max(...rows.map(r => r.length)), c = canvas(w, rows.length);
  return on(c, () => rows.forEach((row, y) => { for (let x = 0; x < row.length; x++) if (pal[row[x]]) R(x, y, 1, 1, pal[row[x]]); }));
}
const flip = s => on(canvas(s.width, s.height), () => { g.translate(s.width, 0); g.scale(-1, 1); g.drawImage(s, 0, 0); });
const tint = (s, col) => on(canvas(s.width, s.height), () => { g.drawImage(s, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, s.width, s.height); });
const put = (s, x, y) => g.drawImage(s, rr(x), rr(y));
function bands(y0, y1, cols) {
  const h = (y1 - y0) / cols.length;
  cols.forEach((c, i) => R(0, y0 + i * h, W, Math.ceil(h) + 1, c));
  for (let i = 1; i < cols.length; i++) { const y = rr(y0 + i * h); for (let x = 0; x < W; x += 2) { R(x, y - 1, 1, 1, cols[i]); R(x + 1, y, 1, 1, cols[i - 1]); } }
}

/* abeto grande por capas: puntas iluminadas, sombra bajo cada piso */
function bigTree(h, half, pal, seed = 0) {
  const w = rr(half) * 2 + 9, cx = w >> 1, n = 6, th = rr(h * .09), bh = h - th;
  return on(canvas(w, h), () => {
    const tw = Math.max(3, rr(half * .1)); R(cx - tw, h - th - 6, tw * 2 + 1, th + 6, '#5a3018'); R(cx + tw - 2, h - th - 6, 3, th + 6, '#3f1f10');
    for (let i = n - 1; i >= 0; i--) {
      const y0 = bh * i / n * .93, y1 = Math.min(bh, bh * (i + 1) / n * .97 + bh * .045), hb = half * Math.pow((i + 1) / n, .85), per = 8 + i * 1.5;
      for (let x = -rr(hb); x <= hb; x++) {
        const k = Math.abs(x) / hb, saw = Math.abs(((x + 200 + i * 5 + seed) % per) / per - .5) * 2;
        const bot = y1 - saw * bh * .035 - k * k * bh * .035;
        const top = y0 + Math.pow(k, 1.25) * (y1 - y0) * .86;
        for (let y = rr(top); y <= bot; y++) {
          const cxk = x >> 1, cyk = y >> 1, noise = hash(cxk + 90 + seed, cyk + i * 40) - .5;
          const v = (y - y0) / (bot - y0) + noise * .36 - (x > 0 ? k * .22 : -k * .1);
          R(cx + x, y, 1, 1, pal[v > .9 ? 0 : v > .66 ? 1 : v > .42 ? 2 : v > .22 ? 3 : 4]);
        }
      }
    }
  });
}
const GREENS = ['#6cc02c', '#3aa02a', '#1f7f35', '#0c5c3a', '#0f4433'];

/* ---------- sprites ---------- */
const SANTA = sprite([
  '....ww..................', '...wwrrr................', '....rrrrrr..............', '...rrrrrrRR.............', '..wwwwwwwwww............',
  '....ssskssk.............', '...wsssssspp............', '...wwwwwwwww............', '...wwwwwwwww............', '..rrwwwwwww.............',
  '.rrrrwwwwwrrrrmm........', '.rrrrrwwwrrrrrmm........', 'GGrrrrrrrrrR.......GG...', 'GgGkkkyykkkk......GGgG..', 'GggGGGGGGGGGGGGGGGGggG..',
  'ygggggggggggggggggggy...', '.gghgghgghgghgghgghg....', '.yyyyyyyyyyyyyyyyyyy....', '...Y......Y......Y......', '...Y......Y......Y.....y', 'yyyyyyyyyyyyyyyyyyyyyyyy'
], { w: '#f7f3ea', r: '#e0352c', R: '#a8201d', s: '#f2c39a', p: '#ef8f7c', k: '#1c1420', m: '#2f7d5a', G: '#3b76d8', g: '#2852a8', h: '#ffd25e', y: '#ffd25e', Y: '#c98a2a' });
const RD_TOP = ['..........a..a....', '.........a..a.a...', '.........aa.aa....', '..........aaa.....', '..........hhhh....', '..........hkhhn...', '..........hhhhhn..', 't........hhh......', 'bbbbbbbbbbhh......', 'bbbbbbbbbbbr......', 'bbbbbbbbbbbr......', '.bbBBBBBbb........'];
const RP = { a: '#e2c590', h: '#b07a4a', b: '#9a6238', B: '#d2aa7e', k: '#1c1016', n: '#ff3b30', t: '#f4efe2', r: '#e0352c', l: '#6b4022' };
const DEER = [sprite([...RD_TOP, '.l.l....l.l.......', 'l...l..l...l......', 'k...k..k....k.....'], RP), sprite([...RD_TOP, '..ll....ll........', '..l.l...l.l.......', '..k.k...k.k.......'], RP)];
const TREE_TOP = [
  '.......y.......', '......yyy......', '.......L.......', '......LLm......', '.....LLmmm.....', '....LrLmmmD....', '.....LmmmD.....', '....LLmmmmm....',
  '...LkLmmmkmD...', '..LLwkLmkwmmD..', '...LwwmmwwmD...', '..LLmmmmmmmmD..', '.LLLmkkkkmmbDD.', 'LLyLmkwwkmmmDDD', '...DDtttttDD...'];
const TP = [
  { L: '#7fd13a', m: '#3fa52e', D: '#1f7435', r: '#ff4d4d', b: '#5ee0ff' },
  { L: '#e9f7ff', m: '#8fcbe0', D: '#4a86ab', r: '#ff8fe0', b: '#ffd35e' },
  { L: '#ffb3c8', m: '#e0607f', D: '#9a3158', r: '#ffd35e', b: '#fff6d6' }];
const FOES = TP.map(p => { const q = { ...p, y: '#ffd25e', w: '#ffffff', k: '#160d1c', t: '#a06a3a' }; return [['....t.....t....', '...tt.....tt...'], ['...t.......t...', '..tt.......tt..']].map(f => sprite([...TREE_TOP, ...f], q)); });
/* los mismos arbolitos cubiertos de nieve: aguantan dos disparos */
const SNOWY = TP.map(p => { const q = { ...p, L: '#ffffff', m: '#cfe2ff', d: '#8fb0e6', y: '#ffd25e', w: '#ffffff', k: '#160d1c', t: '#a06a3a' }; return [['....t.....t....', '...tt.....tt...'], ['...t.......t...', '..tt.......tt..']].map(f => sprite([...TREE_TOP, ...f], q)); });
const BALL = ['..yy..', '.cccc.', 'chcccC', 'cccccC', 'ccccCC', '.cCCC.'];
const SHOTS = [['#ff4d4d', '#a8201d'], ['#ffb02e', '#b86a12'], ['#ff8fe0', '#a83f8c']].map(([c, C]) => sprite(BALL, { c, C, h: '#fff', y: '#ffe9a0' }));
const giftRows = ['.yy...yy.', 'y..y.y..y', '.yyyyyyy.', 'ccccycccc', 'ccccycccC', 'yyyyyyyyy', 'ccccycccC', 'ccccycccC', 'cCCCyCCCC'];
const GIFTS = { triple: sprite(giftRows, { c: '#5ee0ff', C: '#2a86b0', y: '#fff6d6' }), heart: sprite(giftRows, { c: '#ff5a5a', C: '#a8201d', y: '#ffe9a0' }), pts: sprite(giftRows, { c: '#ffd25e', C: '#c98a2a', y: '#2f9a62' }) };
const HEART = ['.rr...rr.', 'rhrr.rrrr', 'rhrrrrrrr', 'rrrrrrrrR', '.rrrrrrR.', '..rrrrR..', '...rrR...', '....r....'];
const HEARTS = [sprite(HEART, { r: '#4a4f7a', h: '#4a4f7a', R: '#3a3f66' }), sprite(HEART, { r: '#ff4d4d', h: '#ffd0c8', R: '#b02a2a' })];

const CP = { o: '#0c0a14', e: '#8a5468', k: '#1b1630', K: '#3a3260', E: '#ffb02e', F: '#ffd98a', p: '#120c1c', n: '#e08a9a', m: '#3a3260', w: '#4a4274' };
const CAT_SIT = sprite([
  '..o.........o....', '.oeo.......oeo...', '.oeeo.....oeeo...', '.okkkKKKKKkkko...', 'oKkkkkkkkkkkkKo..', 'okkkkkkkkkkkkko..', 'kkkFEEkkkFEEkkk..', 'kkkEpEkkkEpEkkk..',
  'kkkEpEkkkEpEkkk..', 'Kkkkkkknkkkkkkk..', '.kkkkkmkmkkkkk...', '..KkkkkkkkkkK....', '...kkkkkkkkk.....', '..kkKkkkkkkkk..KK', '..kKkkkkkkkkkk.kk', '.kKkkkkkkkkkkk..k',
  '.kKkkkkkkkkkkkk.k', 'kKkkkKkkkKkkkkk.k', 'kKkkkKkkkKkkkkkkk', 'kkkkkKkkkKkkkkkk.', '.wwwkKwwwKkkkkk..'], CP);
const CAT_HEAD = sprite([
  '..o.........o..', '.oeo.......oeo.', '.oeeo.....oeeo.', '.okkkKKKKKkkko.', 'oKkkkkkkkkkkkKo', 'okkkkkkkkkkkkko', 'kkkFEEkkkFEEkkk', 'kkkEpEkkkEpEkkk', 'kkkEpEkkkEpEkkk', 'Kkkkkkknkkkkkkk', '.kkkkkmkmkkkkk.', '..KkkkkkkkkkK..'], CP);
const RUN_TOP = ['.K...............o..o.', 'KK...............oeoeo', 'kK..............KkkkkK', 'kk..............kkkEpk', '.kkKKKKKKKKKKKKkkkkEpk', '..kkkkkkkkkkkkkkkkkkkn', '..kkkkkkkkkkkkkkkkkkk.', '..kkkkkkkkkkkkkkkk....', '..kkkkkkkkkkkkkkk.....'];
const CAT_RUN = [[...RUN_TOP, '.kkkk......kkkkk......', 'kkk.k.....kk..kkk.....', 'ww...k...ww.....ww....'], [...RUN_TOP, '...kkkk....kkkk.......', '...kkk.....kkkk.......', '...ww.......ww........']].map(r => { const s = sprite(r, CP); return [s, flip(s)]; });
const PAW = sprite(['.kk.', 'kkkk', 'kkkk', 'kwwk'], CP);

const O = { y: '#ffe08a', h: '#ffffff' };
const BB = ['...yy...', '..cccc..', '.chhccc.', 'chhcccCC', 'chccccCC', 'ccccccCC', '.ccccCC.', '..cCCC..'];
const ORN = [
  sprite(BB, { ...O, c: '#e8402e', C: '#9c1c28' }),
  sprite(BB, { ...O, c: '#ffb42a', C: '#d0721a' }),
  sprite(['..wrrw..', '.wr..rw.', '.rw..wr.', '.wr.....', '.rw.....', '.wr.....', '.rw.....', '.wr.....'], { w: '#fff8ea', r: '#e8402e' }),
  sprite(['...bb...', '..bkbk..', '..bbbb..', 'bbbwwbbb', '.bbbrbb.', '..bbbb..', '.bbbrbb.', '.wb..bw.'], { b: '#c67a3a', k: '#3a1d12', w: '#fff8ea', r: '#e8402e' }),
  sprite(['...yy...', '..yhyy..', '.yhyyyY.', '.yhyyyY.', '.yhyyyY.', 'yyyyyyYY', 'YYYYYYYY', '...rr...'], { y: '#8fd8ff', Y: '#3f86c8', h: '#ffffff', r: '#ffd25e' })];
const STAR = sprite(['......y......', '......y......', '.....yhy.....', '.....yhyo....', 'yyyyyhhyyyyyo', '.yhhhhhhhyyo.', '..yyhhhyyyo..', '...yhhyyyo...', '..yyyyyyyyo..', '..yyyo.oyyo..', '.yyo.....oyo.', '.yo.......oo.'], { y: '#ffd25e', h: '#fff2b0', o: '#e8902a' });

/* ---------- arte del juego de los gatos: doble resolución, contornos y texturas como en la cabaña ---------- */
const INK = '#0a0a16';
const outline = src => { const w = src.width, h = src.height, m = tint(src, INK); return on(canvas(w, h), () => { for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) g.drawImage(m, x, y); g.drawImage(src, 0, 0); }); };
const el = (cx, cy, rx, ry, f) => { for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) { const a = (x - cx) / rx, b = (y - cy) / ry; if (a * a + b * b <= 1) { const c = typeof f == 'string' ? f : f(a, b, x, y); if (c) R(x, y, 1, 1, c); } } };
const line = (pts, w, f) => { for (let k = 0; k + 1 < pts.length; k++) { const [a, b] = pts[k], [c, d] = pts[k + 1], n = Math.ceil(Math.hypot(c - a, d - b) * 1.5) + 1; for (let i = 0; i <= n; i++) R(a + (c - a) * i / n - w / 2, b + (d - b) * i / n - w / 2, w, w, typeof f == 'string' ? f : f(k + i / n)); } };
/* madera con veta: [base, oscuro, claro] */
const wood = (x, y, w, h, [c, d, l], s = 1) => { x = rr(x); y = rr(y); w = rr(w); h = rr(h); const v = h > w; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const a = v ? j : i, b = v ? i : j, n = hash(Math.floor((a + b * 7) / 6) + s * 13, b + s * 29); R(x + i, y + j, 1, 1, j == 0 || (v && i == 0) ? l : j == h - 1 || i == w - 1 ? d : n > .82 ? l : n < .25 ? d : c); } };
const OAK = ['#7a4428', '#54301c', '#9c6238'], DARKW = ['#4a2818', '#30180f', '#6e4028'], PINEW = ['#a06a3e', '#74482a', '#c89058'];

/* tres gatos: el negro, el naranja (rápido) y el gris gordo (dos toques) */
const FUR = [
  { b: '#241d40', d: '#151026', l: '#3b3264', h: '#5e5292', eye: '#ffb02e', eye2: '#ffe08a', ear: '#94586e', nose: '#e08a9a', st: 0, paw: '#4a4076' },
  { b: '#e08836', d: '#a8561f', l: '#f6ae58', h: '#ffd694', eye: '#58c850', eye2: '#c0f59a', ear: '#f0a0a0', nose: '#e06a7a', st: '#b8601f', paw: '#fff0d8' },
  { b: '#8890a8', d: '#5c6480', l: '#aeb6ca', h: '#d8deea', eye: '#4ab8e8', eye2: '#c4f0ff', ear: '#d89aa8', nose: '#c8707e', st: '#6a7290', paw: '#f2f5fa' }];
const fur = (p, s = 0) => (a, b, x, y) => { const n = hash(x + s * 31, y + s * 17), v = a * .55 + b * .75 + (hash(x >> 1, (y >> 1) + s) - .5) * .45; if (p.st && Math.abs(a) > .25 && ((y + Math.round(Math.abs(a) * 3)) % 6) < 2) return p.st; return v < -.62 ? p.h : v < -.25 ? p.l : v > .55 ? p.d : n > .94 ? p.l : p.b; };
function face(p, x, y, mad, fat) {
  const rx = fat ? 15 : 13, ry = fat ? 11 : 10.5;
  for (const d of [-1, 1]) for (let j = 0; j < 12; j++) for (let i = -5; i <= 5; i++) { const w = (j + 1) * .5; if (Math.abs(i) <= w) R(x + d * (8 + (11 - j) * .22) + i, y - 16 + j, 1, 1, Math.abs(i) < w - 2 && j > 3 ? p.ear : i * d > 1 ? p.d : p.l); }
  el(x, y, rx, ry, fur(p)); if (p.st) { for (const i of [-3, 0, 3]) R(x + i, y - 10, 1, 5, p.st); el(x, y + 5, 6, 4, p.paw); }
  for (const d of [-1, 1]) { const ex = x + d * 6; el(ex, y - 1, 3.6, 3.9, INK); el(ex, y - 1, 2.8, 3.1, (a, b) => b < -.1 ? p.eye : p.eye2); R(ex - 1, y - 3, 2, 5, '#0a0612'); R(ex - 2, y - 3, 1, 1, '#ffffff'); if (mad) for (let i = -3; i < 4; i++) R(ex + i, y - 5 + rr(-i * d * .45), 1, 2, p.d); }
  R(x - 1, y + 3, 3, 1, p.nose); R(x, y + 4, 1, 1, p.nose); const m = p.st ? p.d : p.h; R(x, y + 5, 1, 1, m); R(x - 2, y + 6, 2, 1, m); R(x + 1, y + 6, 2, 1, m);
  for (const d of [-1, 1]) for (const [q, r] of [[2, 0], [5, 1]]) for (let i = 0; i < 6; i++) R(x + d * (9 + i), y + q + r * i * .4, 1, 1, p.st ? '#ffffff' : '#8a80b8');
}
const KITTY = FUR.map((p, k) => {
  const fat = k == 2, head = outline(on(canvas(40, 34), () => face(p, 20, 20, 0, fat))), mad = outline(on(canvas(40, 34), () => face(p, 20, 20, 1, fat)));
  /* sentado, agarrado al árbol, mirando de frente */
  const sit = outline(on(canvas(52, 54), () => { const w = fat ? 15 : 12; line([[34, 47], [42, 47], [46, 42], [46, 35], [43, 31]], 5, u => p.st && (u * 3 | 0) % 2 ? p.st : u > 3.2 ? p.l : p.b); el(23, 39, w, 13, fur(p, 2)); el(23 + w * .55, 44, 8, 7, fur(p, 3)); el(22, 37, 5.5, 8, (a, b) => p.st ? (b > .7 ? null : p.paw) : hash(a * 9 | 0, b * 9 | 0) > .5 ? p.l : null); for (const x of [15, 25]) { R(x, 40, 5, 9, p.b); R(x, 40, 1, 9, p.l); R(x + 4, 40, 1, 9, p.d); el(x + 2, 50, 4, 2.4, p.paw); R(x + 1, 50, 1, 2, p.d); R(x + 3, 50, 1, 2, p.d); } face(p, 22, 20, 1, fat); }));
  /* corriendo, cuatro cuadros */
  const run = [0, 1, 2, 3].map(f => { const s = outline(on(canvas(60, 40), () => { const a = f / 4 * TAU, up = f % 2 ? 1 : 0, ry = fat ? 10 : 7.5, cy = 19 - up;
    line([[13, cy - 2], [7, cy - 6], [4, cy - 12 + Math.sin(a) * 2], [6, cy - 16]], 4, u => p.st && (u * 3 | 0) % 2 ? p.st : p.b);
    const leg = (x, q, far) => { const k = Math.sin(a + q) * 7, h = 34 - Math.max(0, Math.cos(a + q)) * 5; line([[x, cy + 4], [x + k * .4, cy + 9], [x + k, h - 1]], fat ? 5 : 4, far ? p.d : p.b); R(x + k - 2, h - 2, 6, 3, far ? p.d : p.paw); };
    leg(17, 2.6, 1); leg(37, 5.4, 1); el(27, cy, 16, ry, fur(p, 1)); el(16, cy + 1, 8, ry * .9, fur(p, 4)); leg(16, 0, 0); leg(36, 3.4, 0);
    const hx = 45, hy = cy - 6; for (const e of [-4, 4]) for (let j = 0; j < 8; j++) R(hx + e - j * .4, hy - 13 + j, 1 + j * .8, 1, e < 0 ? p.d : j > 3 ? p.ear : p.l); el(hx, hy, fat ? 9.5 : 8.5, 7.5, fur(p)); el(hx + 7, hy + 3, 3.5, 3, p.st ? p.paw : p.l); R(hx + 9, hy + 1, 2, 2, p.nose); el(hx + 3, hy - 1, 2.6, 3, p.eye); R(hx + 4, hy - 3, 1, 5, '#0a0612'); R(hx + 2, hy - 3, 1, 1, '#fff'); for (let i = 0; i < 6; i++) R(hx + 6 + i, hy + 5 + i * .3, 1, 1, p.st ? '#fff' : '#8a80b8'); })); return [s, flip(s)]; });
  const paw = outline(on(canvas(11, 13), () => { el(5, 6, 3.6, 5.4, p.b); el(5, 8.5, 3.8, 3, p.paw); R(4, 9, 1, 3, p.d); R(6, 9, 1, 3, p.d); }));
  return { head, mad, sit, run, paw };
});

/* adornos de 20x20 */
const ball = (c, d, l, deco) => outline(on(canvas(20, 20), () => { R(8, 1, 4, 3, '#ffd25e'); R(8, 1, 1, 3, '#fff2b0'); R(11, 1, 1, 3, '#c08a2a'); el(10, 11, 7, 7, (a, b, x, y) => { const v = a * .6 + b * .8; return a * a + b * b > .88 && v > 0 ? d : deco(x - 10, y - 11, v) || (v > .5 ? d : v < -.5 ? l : c); }); R(6, 7, 3, 2, '#ffffff'); R(5, 9, 1, 2, '#ffffff'); }));
const HANG = [
  ball('#e2382c', '#97182a', '#ff7a5e', (x, y) => (x == 0 || y == 1 || Math.abs(x) == Math.abs(y - 1)) && Math.hypot(x, y - 1) < 4.6 ? '#fff4e6' : 0),
  ball('#ffb42a', '#c46a18', '#ffe07a', (x, y) => { const z = Math.abs(((x + 20) % 6) - 3); return Math.abs(y - z + 1) < 1 ? '#c8342c' : Math.abs(y - 5) < .6 ? '#fff0b8' : 0; }),
  outline(on(canvas(20, 20), () => { const P = []; for (let i = 0; i <= 10; i++) { const a = Math.PI * (1 - i / 10); P.push([10 + Math.cos(a) * 4.2, 6.5 - Math.sin(a) * 4]); } P.push([14.2, 18]); P.reverse(); for (let i = 0; i < 44; i++) { const t = i / 43 * 22, [x, y] = t < 11.5 ? [14, 18 - t] : (a => [10 + Math.cos(a) * 4.2, 6.5 - Math.sin(a) * 4])((t - 11.5) / 10.5 * Math.PI); const s = (t % 5) < 2.5; R(x - 1.5, y - 1, 3, 2, s ? '#e0302c' : '#fff8ee'); R(x + 1, y - 1, 1, 2, s ? '#9c1c28' : '#d4c8c0'); } R(11, 10, 7, 2, '#2f9a52'); R(10, 9, 3, 4, '#56c070'); R(16, 9, 3, 4, '#1f7a3e'); R(13, 10, 3, 3, '#ffd25e'); })),
  /* galleta de jengibre, a partir de la imagen que eligió Michi */
  sprite(['..........yy..........', '.........y..y.........', '.........KyyK.........', '.......KKKKKKKK.......', '......KmmccccmmK......', '.....KmccccccccmK.....', '.....KmcwvccwvcmK.....', '.....KmcvwccvwcmK.....', '.....KdccccccccdK.....', '.....KdcwccccwcdK.....', '......KdcwwwwcdK......', '..KKK..KdccccdK..KKK..', '.KmmmKKKmccccmKKKmmmK.', 'KmccwvmmccggccmmvwccmK', 'KmccvwcccggGgcccwvccmK', 'KdmcwvcccgGGgcccvwcmdK', '.KddmmdmccccccmdmmddK.', '..KKKKKdccrrccdKKKKK..', '......KmcrhhrcmK......', '......KmccrrccmK......', '.....KmwvwccwvwmK.....', '.....KmccccccccmK.....', '....KmcccmddmcccmK....', '....KmcccdKKdcccmK....', '...KmcccdK..KdcccmK...', '...KdmcmdK..KdmcmdK...', '....KdddK....KdddK....', '.....KKK......KKK.....'], { K: INK, c: '#c8713f', m: '#b0602f', d: '#83401a', w: '#f6e2d2', v: '#e0a98c', g: '#4fae3c', G: '#6cca54', r: '#b01c20', h: '#d8505a', y: '#ffc23a' }),
  outline(on(canvas(20, 20), () => { R(8, 1, 4, 3, '#ffd25e'); for (let j = 0; j < 13; j++) { const w = j < 3 ? 2.5 + j : j < 9 ? 5 + (j - 3) * .25 : 6.5 + (j - 9) * .5; for (let i = -Math.round(w); i <= w; i++) { const u = i / w; R(10 + i, 3 + j, 1, 1, j == 9 ? '#ffd25e' : u < -.5 ? '#c8f0ff' : u < -.1 ? '#8fd8ff' : u > .6 ? '#2a68a8' : '#58a8e0'); } } R(5, 6, 1, 4, '#fff'); el(10, 17, 2.4, 2, '#ffb42a'); R(9, 16, 1, 1, '#fff2b0'); el(6.5, 3.5, 3, 2, '#e0302c'); el(13.5, 3.5, 3, 2, '#b01c28'); })),
  /* Papá Noel saludando, a partir de la imagen que eligió Michi */
  sprite(['...........yy..........', '..........y..y.........', '...........yy..........', '........KKKKKKK........', '......KKrrrrrrKKK......', '.....KrrhrrRRrrrRK.....', '.....KrhrrrrrrrRRK.....', '....KKKKKKKKKKrRRKK....', '....KwwwwwwwvvKRRKwK...', '.KK.KwwwwwwvvvKRKwvK...', 'KooKKKKKKKKKKKKKKKK....', 'KoooKKswwsswwssvwK.....', 'KoOoK.KsKssKssswwK.....', '.KooK.KssSSSssswwK.....', '.KwwwKKwwSSwwwwwwK.....', '.KwwvKwwwwKKwwwwwvK....', '..KrrKwwwwwwwwwwvvKK...', '..KrrrKwwwwwwwwvvKrrK..', '...KrrKwwwwwwwwvvKrrrK.', '....KrrKwwwwwwvvKrrRrK.', '.....KrrKKwwvvKKrrKRrRK', '.....KrrrrKKKKrrrRKRrRK', '.....KrrrrrwvrrrrRKwwvK', '.....KbbbKyyyyKbbbKwvvK', '.....KbbbKyKKyKbbbKooOK', '.....KrrrKyyyyKrrRKoOOK', '.....KwwwwwwvvvvvvKKKK.', '.....KKKKKKKKKKKKKK....', '......KrrrRKKrrrRK.....', '......KKKKKKKKKKKK.....', '.....KkkkbKKkkkbbK.....', '.....KkbbbKKkbbbbK.....', '......KKKK..KKKKK......'], { K: INK, r: '#cc2222', R: '#8f1518', h: '#ec5a4a', w: '#fbf6ea', v: '#cfc6b8', s: '#eeb08a', S: '#cc6e54', o: '#e8963a', O: '#b8641e', b: '#352c30', k: '#5a4a4e', y: '#ffc23a' })];
const dangle = (o, x, y) => put(HANG[o], x - (HANG[o].width >> 1), y - (HANG[o].height > 20 ? 14 : 9));
const TOP = outline(on(canvas(32, 32), () => { for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) { const a = Math.atan2(x - 15.5, 16.5 - y), k = ((a / TAU * 5 + 10.5) % 1) - .5, r = Math.hypot(x - 15.5, y - 16.5), e = 14.2 * .42 / (.42 + Math.abs(k) * 2 * .58 * 1.6); if (r < e) R(x, y, 1, 1, r < 3 ? '#fffbe4' : k > 0 ? (r > e - 1.6 ? '#c8781c' : '#f0a02e') : r > e - 1.4 ? '#ffd25e' : '#ffec9a'); } }));

/* árbol: ramas por pisos con puntas claras, vetas, sombra y guirnalda */
function richTree(h, half) {
  const w = rr(half) * 2 + 15, cx = w >> 1, n = 6, bh = h * .91, P = ['#07251b', '#0c3f2a', '#14603a', '#23864a', '#4cb455', '#8fdc5e'];
  const raw = on(canvas(w, h), () => {
    for (let y = rr(h - h * .16); y < h; y++) for (let i = -8; i <= 8; i++) R(cx + i, y, 1, 1, (i + 20) % 5 == 0 ? '#2e170f' : i < -4 ? '#8b5a36' : i > 4 ? '#3a1f12' : hash(i + 50, y >> 2) > .7 ? '#74482a' : '#5a3420');
    for (let i = n - 1; i >= 0; i--) {
      const y0 = bh * i / n * .93, y1 = Math.min(bh, bh * (i + 1) / n * .97 + bh * .045), hb = half * Math.pow((i + 1) / n, .85), per = 11 + i * 2;
      for (let x = -rr(hb); x <= hb; x++) { const k = Math.abs(x) / hb, ch = Math.floor((x + 400 + i * 5) / per), sa = Math.abs(((x + 400 + i * 5) % per) / per - .5) * 2, bot = y1 - sa * bh * .034 * (.6 + .8 * hash(ch, i)) - k * k * bh * .035, top = y0 + Math.pow(k, 1.25) * (y1 - y0) * .86;
        for (let y = rr(top); y <= bot; y++) { const nz = hash(x + 300, y + i * 40), v = (y - y0) / (bot - y0), st = Math.abs((x * (x < 0 ? 1 : -1) * .8 + y * 1.25 + 900 + sa * 3) % 6) < 1.5, up = bot - y; let c = v < .2 ? 0 : v < .4 ? 1 : v < .72 ? 2 : 3; if (st && c > 0) c++; if (up < 4 && nz > .25) c = up < 2 ? 4 : 4 + (nz > .7 ? 1 : 0); if (nz < .1) c = Math.max(0, c - 1); if (x > 0) c -= k > .45 && nz > .35 ? 1 : 0; else if (k > .55 && nz > .8) c++; if (up < 1) c = 1; R(cx + x, y, 1, 1, P[clamp(c, 0, 5)]); } }
      for (let x = -rr(hb * .8); x < hb * .8; x++) if (i < n - 1) { const k = Math.abs(x) / hb, y = y1 - k * k * bh * .035; if (hash(x, i) > .3) R(cx + x, y + 1, 1, 2, P[0]); }
    }
  });
  return outline(raw);
}
/* regalo con cinta */
const parcel = (x, y, w, h, c, d, r) => { R(x - 1, y - h - 1, w + 2, h + 2, INK); R(x, y - h, w, h, c); R(x + w - 3, y - h, 3, h, d); R(x, y - h, w, 1, '#ffffff66'); for (let i = 0; i < w * h / 26; i++) R(x + hash(i, x) * (w - 2), y - h + 5 + hash(i, y) * (h - 7), 2, 2, d); R(x - 1, y - h + 4, w + 2, 1, INK); const m = x + (w >> 1) - 2; R(m, y - h, 4, h, r); R(m + 3, y - h, 1, h, '#00000044'); el(m - 2, y - h - 3, 4.5, 3.4, INK); el(m + 6, y - h - 3, 4.5, 3.4, INK); el(m - 2, y - h - 3, 3.3, 2.2, r); el(m + 6, y - h - 3, 3.3, 2.2, r); R(m, y - h - 4, 4, 4, r); R(m + 1, y - h - 4, 1, 1, '#fff'); };

/* sala: pared de troncos, ventana al bosque nevado, chimenea, librero, alfombra */
function parlor(W2, H2, bx, by, th, half, floor, cy, rad) {
  return on(canvas(W2, H2), () => {
    for (let y = 0, k = 0; y < floor; y += 15, k++) for (let j = 0; j < 15 && y + j < floor; j++) for (let x = 0; x < W2; x++) { const n = hash(Math.floor((x + j * 9 + k * 31) / 9), j + k * 20), v = Math.abs(x - bx) / W2; R(x, y + j, 1, 1, j == 14 ? '#1c0d0a' : j == 13 ? '#3c1f16' : j == 0 ? '#a0603e' : j < 3 ? '#88492f' : n > .84 ? '#8a4c32' : n < .2 ? '#5a3020' : v > .42 && (x + j) % 2 ? '#5a3020' : '#703d29'); }
    for (let i = 0; i < W2 / 26; i++) { const x = hash(i, 1) * W2, y = rr(hash(i, 2) * floor / 15) * 15 + 7; el(x, y, 4, 2.4, '#4a2618'); el(x, y, 2, 1, '#2c150e'); }
    /* ventana redonda */
    disc(bx, cy, rad + 13, INK); el(bx, cy, rad + 12, rad + 12, (a, b, x, y) => { const an = Math.atan2(y - cy, x - bx), q = Math.hypot(a, b) * (rad + 12) - rad; if (q < 0) return null; const s = Math.floor((an + 4) / TAU * 16), e = ((an + 4) / TAU * 16) % 1, n = hash(Math.floor(an * 40), q | 0); return e < .02 ? '#2e170f' : q < 2 ? '#3a1f12' : q > 10 ? '#c89058' : n > .8 ? '#b87a48' : n < .2 ? '#74482a' : s % 2 ? '#96603a' : '#a06a3e'; });
    const pine = (x, y, h) => { for (let j = 0; j < h; j++) { const li = j % 9, w = (j * .3 + li * .55) * .8 + .6; for (let i = -Math.round(w); i <= w; i++) R(x + i, y - h + j, 1, 1, Math.abs(i) > w - 1 || li == 8 ? '#0a2230' : li < 3 + hash(i + 30, x + j - li) * 3 ? (i > w * .4 ? '#a9bcdd' : '#f1f6ff') : i > w * .3 ? '#124034' : '#1d6248'); } };
    const c0 = canvas(rad * 2 + 1, rad * 2 + 1), old = g; g = c0.getContext('2d'); const D = rad * 2 + 1, sk = ['#2b2a6b', '#4a3a86', '#7a4f9a', '#b8649a', '#ec8a90', '#ffc08a'], hz = D * .62;
    sk.forEach((c, i) => { const y = i * hz / 6; R(0, y, D, hz / 6 + 2, c); if (i) for (let x = 0; x < D; x++) { R(x, y - (x % 2), 1, 1, x % 2 ? c : sk[i - 1]); if (x % 4 == 0) R(x, y - 3, 1, 1, c); } });
    for (let i = 0; i < 60; i++) R(hash(i, 4) * D, hash(i, 6) * hz * .55, i % 9 ? 1 : 2, i % 9 ? 1 : 2, i % 4 ? '#dfe8ff' : '#fff0b0');
    for (let j = -11; j < 12; j++) for (let i = -11; i < 12; i++) if (i * i + j * j < 122 && (i - 5) ** 2 + (j + 3) ** 2 > 88) R(D * .74 + i, D * .2 + j, 1, 1, i * i + j * j > 100 ? '#e8d7a4' : '#fff4d0');
    for (const [px, ph, sl] of [[.18, .3, .8], [.5, .24, .7], [.86, .36, .75]]) for (let x = 0; x < D; x++) { const q = Math.abs(x - px * D), hh = ph * D - q * sl + Math.sin(x * .3) * 2; for (let y = 0; y < hh; y++) { const yy = hz - y, lit = x < px * D + Math.sin(y * .2) * 5, sn = y > ph * D * .42 + hash(x >> 1, 3) * 14; R(x, yy, 1, 1, sn ? (lit ? '#ffe0dc' : '#a8a0d8') : hash((x + y) >> 2, y >> 1) > .7 ? (lit ? '#a47ab0' : '#4c4a8c') : lit ? '#8a68a8' : '#5a5298'); } }
    for (let y = rr(hz); y < D; y++) for (let x = 0; x < D; x++) { const n = hash(x, y), v = (y - hz) / (D - hz); R(x, y, 1, 1, n > .97 ? '#ffffff' : Math.sin(x * .03 + y * .1) > .5 ? (v > .5 ? '#d8e4fa' : '#a8b4e0') : v > .5 ? '#c0d0f0' : '#94a2d4'); }
    { const r = rng(4); for (let i = 0; i < D / 7; i++) pine(i * 7 + r() * 4, hz + 6 + r() * 4, 22 + r() * 16); const hx = D * .84, hy = hz + 26; R(hx - 15, hy - 16, 30, 17, INK); R(hx - 14, hy - 15, 28, 15, '#6b3a22'); for (let j = 0; j < 15; j += 4) R(hx - 14, hy - 15 + j, 28, 1, '#4a2614'); for (let j = 0; j < 11; j++) { const w = 6 + j * 1.3; R(hx - w - 2, hy - 27 + j, w * 2 + 4, 1, INK); if (j) { R(hx - w, hy - 27 + j, w * 2, 1, j > 8 ? '#a9bcdd' : '#f4f8ff'); R(hx + w * .3, hy - 27 + j, w * .7, 1, '#c3d1f3'); } } R(hx + 6, hy - 34, 7, 10, INK); R(hx + 7, hy - 33, 5, 8, '#8c8896'); R(hx + 6, hy - 35, 7, 3, '#f4f8ff'); R(hx - 9, hy - 10, 6, 6, '#ffc84a'); R(hx + 4, hy - 10, 6, 6, '#ffc84a'); R(hx - 6, hy - 10, 1, 6, INK); R(hx + 7, hy - 10, 1, 6, INK); for (const [q, h] of [[.03, 70], [.14, 58], [.97, 74], [.72, 46], [.24, 44]]) pine(q * D, hz + 46 + h * .15, h); }
    g = old; el(bx, cy, rad, rad, (a, b, x, y) => null); g.save(); g.beginPath(); for (let y = -rad; y <= rad; y++) { const w = rr(Math.sqrt(rad * rad - y * y)); g.rect(bx - w, cy + y, w * 2 + 1, 1); } g.clip(); g.drawImage(c0, bx - rad, cy - rad); g.globalAlpha = .1; for (let k = 0; k < 3; k++) for (let i = 0; i < rad * 1.5; i++) R(bx - rad * .85 + i + k * 14, cy + rad * .2 - i, k == 1 ? 4 : 8, 1, '#ffffff'); g.restore();
    for (let i = 0; i < 60; i++) { const a = Math.PI * (.12 + .76 * i / 59), x = bx + Math.cos(a) * (rad + 1), y = cy + Math.sin(a) * (rad - 1), h = 3 + hash(i >> 1, 5) * 5; if (y < floor) R(x - 3, y - h, 7, h, hash(i, 7) > .5 ? '#f4f8ff' : '#d4e0f6'); }
    /* piso de tablas y zócalo */
    for (let y = floor, k = 0; y < H2; y += 11, k++) for (let j = 0; j < 11 && y + j < H2; j++) for (let x = 0; x < W2; x++) { const L = 92, o = (x + k * 41) % L, id = Math.floor((x + k * 41) / L), n = hash(Math.floor((x + j * 11) / 10) + id * 9, j + k * 13), t = hash(id, k + 60); R(x, y + j, 1, 1, j == 10 || o == 0 ? '#4e2814' : j == 0 ? '#d09058' : (o == 4 || o == L - 4) && j == 5 ? '#4e2814' : n > .82 ? '#c4844c' : n < .2 ? '#8a5230' : t > .6 ? '#a66a3c' : '#b27644'); }
    R(0, floor - 10, W2, 11, INK); wood(0, floor - 9, W2, 8, DARKW, 3);
    /* alfombra */
    const rx = Math.min(W2 * .48, half * 1.32), ry = 17; el(bx, by + 2, rx + 2, ry + 2, INK); el(bx, by + 1, rx, ry, (a, b, x, y) => { const e = Math.sqrt(a * a + b * b), n = hash(x, y), an = Math.atan2(b, a), q = Math.floor((an + 7) / TAU * 48); const c = e > .95 ? '#f4e6c4' : e > .87 ? (q % 2 ? '#d8a43c' : '#1f5a4a') : e > .82 ? '#f4e6c4' : e > .62 ? (Math.abs(((an + 7) / TAU * 24) % 1 - .5) * 2 > (e - .62) * 5 ? '#8f1c2c' : '#e8c060') : e > .57 ? '#1a3a5c' : e > .3 ? ((x + (y >> 1) * 3) % 12 < 3 ? '#e8c060' : '#b8322c') : '#7a1828'; return c; }); g.globalAlpha = .16; for (let i = 0; i < rx * 14; i++) { const a = hash(i, 1) * TAU, q = Math.sqrt(hash(i, 2)); R(bx + Math.cos(a) * q * rx, by + 1 + Math.sin(a) * q * ry, 2, 1, i % 3 ? '#1a0508' : '#fff0d0'); } g.globalAlpha = 1; for (let i = 0; i < 70; i++) { const a = i / 70 * TAU; if (Math.abs(Math.cos(a)) > .72) R(bx + Math.cos(a) * (rx + 3), by + 1 + Math.sin(a) * (ry + 1), 4, 1, '#f4e6c4'); }
    /* chimenea y librero, si hay lugar */
    if (W2 > 430) {
      const gapL = bx - rad - 13, fw = Math.min(118, gapL * .84), lx = Math.max(fw / 2 + 5, gapL / 2), fh = 122, x0 = rr(lx - fw / 2), y0 = floor - fh, stone = (x, y, w, h) => { R(x - 1, y - 1, w + 2, h + 2, INK); for (let j = 0, r = 0; j < h; j += 10, r++) for (let i = -(r % 2) * 9, q = 0; i < w; q++) { const bw = 13 + hash(q, r + x) * 9, a = Math.max(0, i), b = Math.min(w, i + bw - 1), t = hash(q + 5, r + 3), c = t > .7 ? ['#a8a4b0', '#c8c4cc', '#7a7686'] : t > .35 ? ['#8c8896', '#aca8b4', '#625e70'] : ['#9c8e8a', '#beaea6', '#6e6262']; if (b > a) { const hh = Math.min(9, h - j); R(x + a, y + j, b - a, hh, c[0]); R(x + a, y + j, b - a, 1, c[1]); R(x + a, y + j + hh - 2, b - a, 2, c[2]); R(x + b - 1, y + j, 1, hh, c[2]); for (let z = 0; z < 5; z++) R(x + a + hash(z, q + j) * (b - a - 1), y + j + 2 + hash(z, r) * 4, 2, 1, z % 2 ? c[1] : c[2]); } i += bw; } };
      R(x0 + 8, 0, fw - 16, y0, '#3a3440'); stone(x0 + 9, 0, fw - 18, y0); stone(x0, y0 + 9, fw, fh - 9);
      const ow = rr(fw * .58), oh = 58, ox = rr(lx - ow / 2), oy = floor - oh; for (let j = -7; j < oh; j++) { const q = j < 8 ? Math.sqrt(1 - ((8 - j) / 16) ** 2) : 1, w = ow / 2 * q + 6; R(lx - w, oy + j, w * 2, 1, j == -7 ? INK : (Math.floor((j + 7) / 8) % 2) ? '#6e6a7a' : '#8c8896'); } for (let j = 0; j < oh; j++) { const q = j < 10 ? Math.sqrt(1 - ((10 - j) / 13) ** 2) : 1, w = ow / 2 * q; R(lx - w, oy + j, w * 2, 1, INK); for (let i = -w + 1; i < w - 1; i++) R(lx + i, oy + j, 1, 1, (j % 7 == 6 || (rr(i) + (j / 7 | 0) * 6 + 60) % 13 == 0) ? '#160a0c' : '#32181a'); }
      R(x0 - 9, y0 - 2, fw + 18, 14, INK); wood(x0 - 8, y0 - 1, fw + 16, 12, OAK, 5); R(x0 - 8, y0 - 1, fw + 16, 2, '#c08850');
      const my = y0 - 2; /* repisa: velas, reloj, guirnalda, botas */
      for (const [q, h] of [[-.42, 17], [-.3, 12], [.4, 15]]) { const x = rr(lx + fw * q); R(x - 5, my - 3, 11, 3, INK); R(x - 4, my - 3, 9, 2, '#d8a43c'); R(x - 3, my - 3 - h, 7, h, INK); R(x - 2, my - 2 - h, 5, h - 1, '#fbf0d8'); R(x + 1, my - 2 - h, 2, h - 1, '#d8c4a0'); }
      el(lx, my - 14, 14, 14, INK); R(lx - 13, my - 14, 27, 14, INK); el(lx, my - 14, 12.5, 12.5, (a, b) => a + b > .5 ? '#6e3a20' : '#a06a3e'); R(lx - 12, my - 13, 25, 13, '#8b5a36'); el(lx, my - 13, 9, 9, '#e0b04a'); el(lx, my - 13, 7.5, 7.5, '#fff8e4'); for (let i = 0; i < 12; i++) R(lx + Math.sin(i / 12 * TAU) * 6, my - 13 - Math.cos(i / 12 * TAU) * 6, 1, 1, INK); line([[lx, my - 13], [lx, my - 18]], 1, INK); line([[lx, my - 13], [lx + 4, my - 11]], 1, INK);
      for (let i = 0; i < fw + 10; i++) { const x = x0 - 5 + i, y = y0 + 9 + Math.abs(Math.sin(i / (fw + 10) * Math.PI * 3)) * 7; for (let k = 0; k < 4; k++) R(x + hash(i, k) * 4 - 2, y + hash(k, i) * 6 - 2, 2, 2, ['#0f3a24', '#1f6a3a', '#3a9050', '#184f2e'][k]); if (i % 11 == 5) { el(x, y + 2, 2.4, 2.4, INK); el(x, y + 2, 1.7, 1.7, i % 2 ? '#e0302c' : '#ffd25e'); } }
      [-.36, -.13, .13, .36].forEach((q, i) => { const x = rr(lx + fw * q), c = i % 2 ? ['#2a7a4a', '#185030', '#4aa468'] : ['#d02c2c', '#8f1828', '#f0604e'], y = y0 + 15; R(x - 5, y - 1, 12, 7, INK); R(x - 4, y + 5, 10, 14, INK); R(x - 4, y + 13, 16, 9, INK); R(x - 3, y + 5, 8, 15, c[0]); R(x - 3, y + 14, 14, 7, c[0]); R(x - 3, y + 5, 2, 15, c[2]); R(x + 3, y + 5, 2, 9, c[1]); R(x - 3, y + 19, 14, 2, c[1]); R(x + 8, y + 14, 3, 7, '#f4ead8'); R(x - 4, y, 10, 5, '#fbf6ea'); R(x - 4, y + 4, 10, 1, '#c8bca4'); R(x - 2, y + 9, 5, 1, '#fbf6ea'); });
      R(x0 - 12, floor - 3, fw + 24, 10, INK); stone(x0 - 11, floor - 2, fw + 22, 8);
      if (gapL - fw > 60) { const qx = x0 - 26; [[0, 0], [11, 0], [5, -9]].forEach(([a, b]) => { el(qx + a, floor - 2 + b, 6.4, 6.4, INK); el(qx + a, floor - 2 + b, 5.3, 5.3, (u, v) => { const e = Math.hypot(u, v); return e > .8 ? '#5a3420' : (e * 6 | 0) % 2 ? '#d8a870' : '#b8804a'; }); }); }
      const sx = rr(W2 - lx), sw = rr(Math.min(108, gapL * .78)), sh = 166, bx0 = rr(sx - sw / 2), sy = floor - sh; R(bx0 - 5, sy - 5, sw + 10, sh + 7, INK); wood(bx0 - 4, sy - 4, sw + 8, sh + 5, OAK, 7); R(bx0 - 7, sy - 9, sw + 14, 8, INK); wood(bx0 - 6, sy - 8, sw + 12, 6, PINEW, 2);
      for (let r = 0; r < 4; r++) { const y = sy + 4 + r * 40, hh = 35; R(bx0, y, sw, hh, '#1a0c0a'); for (let i = 0; i < sw; i++) if (hash(i >> 2, r) > .5) R(bx0 + i, y + 2, 1, hh - 2, '#26120e'); wood(bx0 - 1, y + hh, sw + 2, 5, PINEW, r + 9); R(bx0 - 1, y + hh + 4, sw + 2, 1, INK); let x = bx0 + 2, q = 0; const rn = rng(r * 9 + 5); while (x < bx0 + sw - 8) { const w = 4 + (rn() * 4 | 0), h = 19 + rn() * 12 | 0, c = [['#c8342c', '#7a1a20', '#f0705a'], ['#2f8a5a', '#1a5236', '#5ec088'], ['#3a68c8', '#20407e', '#78a0f0'], ['#d8a03a', '#8a5a1c', '#ffd884'], ['#7e48a4', '#4a2668', '#b080d4'], ['#d8ccb4', '#988a70', '#fff8e8']][rn() * 6 | 0]; if (q == 4 + r % 2 && x < bx0 + sw - (r == 2 ? 40 : 34)) { const cx = x + (r == 2 ? 19 : 12); if (r == 0) { for (let j = 0; j < 22; j++) { const v = (j % 8 + 2) * .7 + j * .15; R(cx - v, y + hh - 26 + j, v * 2 + 1, 1, j % 8 < 2 ? '#f1f6ff' : j % 8 > 6 ? INK : '#1f7a44'); } R(cx - 1, y + hh - 4, 3, 4, '#6b3a22'); R(cx - 1, y + hh - 29, 3, 3, '#ffd25e'); } else if (r == 1) { el(cx, y + hh - 13, 11, 11, INK); el(cx, y + hh - 13, 9.6, 9.6, (a, b) => b > .35 ? '#eef4ff' : a + b < -.7 ? '#e4f6ff' : '#5a9ad8'); for (let j = 0; j < 10; j++) R(cx - j * .4, y + hh - 19 + j, j * .8 + 1, 1, '#1f7a44'); R(cx - 9, y + hh - 5, 19, 5, INK); R(cx - 8, y + hh - 4, 17, 3, '#a8482c'); } else if (r == 2) { R(cx - 19, y + hh - 30, 39, 30, INK); wood(cx - 18, y + hh - 29, 37, 28, PINEW, 4); R(cx - 18, y + hh - 29, 37, 1, '#ffd884'); R(cx - 16, y + hh - 27, 33, 24, INK); R(cx - 15, y + hh - 26, 31, 22, '#c8483c'); R(cx - 15, y + hh - 26, 31, 2, '#a8352f'); for (let k = 0; k < 9; k++) R(cx - 13 + k * 3.4, y + hh - 23 + k % 2 * 2, 1, 1, '#ffd25e'); g.drawImage(PORTRAIT, cx - 15, y + hh - 22); } else { R(cx - 8, y + hh - 11, 17, 11, INK); R(cx - 7, y + hh - 10, 15, 9, '#c86a3c'); R(cx - 7, y + hh - 10, 15, 2, '#e8905c'); for (let j = 0; j < 30; j++) R(cx - 11 + hash(j, 3) * 22, y + 7 + hash(j, 4) * 17, 3, 2, ['#1f6a3a', '#3a9a50', '#6cc468'][j % 3]); } x += r == 2 ? 40 : 26; q++; continue; } if (hash(q, r + 3) > .88) { x += 5; q++; continue; } R(x - 1, y + hh - h - 1, w + 2, h + 1, INK); R(x, y + hh - h, w, h, c[0]); R(x, y + hh - h, 1, h, c[2]); R(x + w - 1, y + hh - h, 1, h, c[1]); R(x, y + hh - h + 4, w, 1, c[2]); R(x, y + hh - 6, w, 2, c[2]); x += w + 1; q++; } }
    } else { /* en vertical: dos cuadros y un farol sobre la ventana */
      const top = cy - rad - 14; if (top > 78) { const y = 34 + (top - 78) * .35; [[bx - 86, 0], [bx + 46, 1]].forEach(([x, k]) => { R(x - 1, y - 1, 42, 36, INK); wood(x, y, 40, 34, PINEW, k + 3); R(x + 4, y + 4, 32, 26, INK); if (k) { R(x + 5, y + 5, 30, 24, '#1a2a6a'); for (let i = 0; i < 12; i++) R(x + 6 + hash(i, 1) * 27, y + 6 + hash(i, 2) * 13, 1, 1, '#fff'); R(x + 5, y + 22, 30, 7, '#e4ecfa'); pine(x + 13, y + 26, 16); pine(x + 28, y + 27, 13); R(x + 18, y + 8, 5, 5, '#ffe9a0'); } else { R(x + 5, y + 5, 30, 24, '#c84a3a'); g.drawImage(KITTY[1].head, x, y + 1, 40, 34); R(x, y, 40, 3, '#c89058'); R(x, y + 31, 40, 3, '#74482a'); R(x, y, 4, 34, '#a06a3e'); R(x + 36, y, 4, 34, '#74482a'); } }); R(bx - 1, 0, 2, y - 2, INK); R(bx - 9, y - 4, 19, 30, INK); R(bx - 8, y - 3, 17, 4, '#6e4a22'); R(bx - 6, y + 2, 13, 19, '#ffc84a'); R(bx - 3, y + 6, 7, 13, '#fff0b0'); R(bx, y + 1, 1, 20, '#6e4a22'); R(bx - 8, y + 21, 17, 4, '#6e4a22'); glow(bx, y + 11, 26, '#ffd98a', .2); } }
    /* regalos al pie */
    for (const [q, w, h, c, d, r, o] of [[-.86, 22, 17, '#2f6fd0', '#1c4490', '#ffffff', 2], [-.62, 27, 23, '#d8342c', '#8f1c24', '#ffd25e', 7], [.46, 24, 26, '#2f9a5a', '#1a5e36', '#f4efe2', 4], [.76, 28, 18, '#ffb42a', '#c4761a', '#c8342c', 8]]) parcel(rr(bx + q * half), by + o, w, h, c, d, r);
    for (const [q, o] of [[-.36, 10], [.28, 11]]) parcel(rr(bx + q * half), by + o, 16, 12, q < 0 ? '#8e4fae' : '#5ab4d8', q < 0 ? '#5a2c78' : '#2a78a0', '#ffe9a0');
  });
}

/* ---------- sonido ---------- */
let ac = null, mute = false;
try { mute = localStorage.getItem('xg-mute') == '1'; } catch (e) {}
function beep(f, f2, d, type = 'square', vol = .05, at = 0) {
  if (mute || !ac) return;
  const t = ac.currentTime + at, o = ac.createOscillator(), v = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(30, f2), t + d);
  v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(.0008, t + d); o.connect(v).connect(ac.destination); o.start(t); o.stop(t + d);
}
const tune = (ns, st = .1) => ns.forEach((n, i) => beep(n, n, st * 1.5, 'square', .045, i * st));
const SFX = {
  shot: () => beep(900, 1500, .07, 'square', .018), pop: () => beep(420, 90, .16, 'triangle', .09), hurt: () => beep(240, 50, .4, 'sawtooth', .06), gift: () => tune([784, 988, 1319], .06),
  hang: () => tune([1047, 1568], .05), shoo: () => beep(880, 330, .18, 'triangle', .1), steal: () => beep(500, 200, .3), leap: () => { beep(420, 980, .22, 'sawtooth', .05); beep(980, 380, .35, 'sawtooth', .05, .2); }, thud: () => { beep(130, 38, .3, 'triangle', .16); beep(90, 40, .2, 'square', .05); }, fall: () => beep(300, 40, .8, 'sawtooth', .07),
  win: () => tune([659, 659, 659, 0, 659, 659, 659, 0, 659, 784, 523, 587, 659].map(n => n || 30), .13), lose: () => tune([392, 330, 262], .18)
};

/* ---------- partículas y letreros comunes ---------- */
let parts = [], pops = [], shake = 0;
function burst(x, y, cols, n = 14, sp = 60) { for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = sp * (.3 + Math.random() * .7); parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, l: .35 + Math.random() * .35, c: cols[i % cols.length], s: Math.random() > .6 ? 2 : 1 }); } }
const pop = (text, x, y, c = '#fff6d6', d = .9) => pops.push({ text, x, y, c, l: d });
function stepFx(dt) {
  for (const p of parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 70 * dt; p.l -= dt; } parts = parts.filter(p => p.l > 0);
  for (const p of pops) { p.y -= 12 * dt; p.l -= dt; } pops = pops.filter(p => p.l > 0);
  shake = Math.max(0, shake - dt * 3);
}
function drawFx() {
  for (const p of parts) R(p.x, p.y, p.s, p.s, p.c);
  g.font = '8px "Press Start 2P",monospace'; g.textAlign = 'center'; g.textBaseline = 'middle';
  for (const p of pops) { const w = g.measureText(p.text).width / 2 + 2, x = rr(clamp(p.x, w, W - w)), y = rr(p.y); g.fillStyle = '#0a0b22'; for (const [a, b] of [[-1, 0], [1, 0], [0, -1], [0, 1], [1, 1]]) g.fillText(p.text, x + a, y + b); g.fillStyle = p.c; g.fillText(p.text, x, y); }
}

/* =====================================================================
   1. SANTA Y LOS ARBOLITOS
   ===================================================================== */
function TreesGame(T, ui) {
  let t = 0, x, tx, hp = 3, score = 0, wave = 0, foes = [], fx = 0, fy = 0, dir = 1, cols = 5, shots = [], bombs = [], gifts = [], cd = 0, fireT = 1.5, inv = 0, triple = 0, boss = null, gap = 0, over = 0, bg, held = false, keys = {}, vx = 0, trot = 0;
  const BOSS = 3, LV = [0, 1, 1.2, 2], rows = () => wave == 0 || (wave == 2 && W > H) ? 4 : 5, rowH = () => clamp((py() * .74 - 8) / rows(), 15, 22), /* con pantalla baja las filas se juntan */ py = () => H - 45, sp = () => Math.min(27, W * .8 / cols), fw = () => (cols - 1) * sp() + 15;
  const boSpr = [], foePos = f => [fx + f.c * sp() + (f.r % 2 ? 3 : 0), fy + f.r * rowH() + Math.abs(Math.sin(trot * 5 + f.c)) * -1.5];
  function layout() {
    boSpr[0] = bigTree(66, 27, GREENS, 3); boSpr[1] = tint(boSpr[0], '#ffffff');
    bg = on(canvas(W, H), () => {
      bands(0, H, ['#070a24', '#0a0f33', '#101845', '#1a2259', '#2a2c6c', '#403a80']);
      const r = rng(4); for (let i = 0; i < 7; i++) { const a = r() * W, b = r() * H * .6; for (const [p, q] of [[0, 0], [2, 0], [-2, 0], [0, 2], [0, -2], [1, 1], [-1, -1], [1, -1], [-1, 1]]) R(a + p, b + q, 1, 1, '#3d4590'); }
      const mx = W * .84, my = H * .15; disc(mx, my, 17, '#8f9be0', .12); disc(mx, my, 11, '#fff1c9'); disc(mx - 3, my - 3, 3, '#ecd9a6'); disc(mx + 4, my + 3, 2, '#ecd9a6'); disc(mx + 2, my - 6, 1, '#ecd9a6');
      const firs = (y, h0, c, n, seed) => { const q = rng(seed); for (let i = 0; i < n; i++) { const cx = (i + q()) / n * W, h = h0 * (.6 + q() * .7); for (let j = 0; j < h; j++) { const w = (j % 5 + 1) * .5 + j * .26; R(cx - w, y - h + j, w * 2, 1, c); } } };
      firs(H - 13, 30, '#2a2a68', W / 13, 8); firs(H - 8, 20, '#1d2055', W / 10, 9);
      for (let i = 0; i < W; i++) { const a = H - 12 + Math.sin(i * .045) * 4, b = H - 6 + Math.sin(i * .03 + 2) * 3; R(i, a, 1, H, '#8fa3e0'); R(i, a, 1, 2, '#c9d6ff'); R(i, b, 1, H, '#dfe8ff'); R(i, b, 1, 1, '#ffffff'); }
    });
    if (x == null) x = tx = W / 2; x = clamp(x, 8, W - 8); tx = clamp(tx, 8, W - 8); fx = clamp(fx, 4, Math.max(4, W - 4 - fw()));
  }
  function startWave() {
    shots = []; bombs = []; foes = []; boss = null; dir = 1; fy = 8; fireT = 2;
    cols = W > 240 ? clamp(Math.floor(W * .6 / 27), 6, 10) : 5;
    pop(T.waves[wave], W / 2, H * .5, '#ffd25e', 1.8); gap = 1.4;
    if (wave == BOSS) { boss = { hp: 49, max: 49, x: W / 2, y: -70, hit: 0, ph: 0, ghost: 49 }; }
    else { const n = rows(); for (let r = 0; r < n; r++) for (let c = 0; c < cols; c++) foes.push({ r, c, k: (n - 1 - r + wave) % 3, ice: wave == 2 && (r + c) % 3 == 0 }); fx = (W - fw()) / 2; }
    hud();
  }
  function hud() { ui.hud({ hearts: hp, mid: `${TXT[ui.lang()].wave} ${wave + 1}/${BOSS + 1}`, score }); }
  function hurt() { if (inv > 0 || over) return; hp--; inv = 1.8; shake = 1; SFX.hurt(); burst(x, py() + 5, ['#ff4d4d', '#fff', '#ffd25e'], 20); if (hp <= 0) over = 1.1; hud(); }
  function drop(px, y, force) { if (!force && Math.random() > .2) return; const z = Math.random(); gifts.push({ x: px, y, k: hp < 3 && z < (force ? .45 : .3) ? 'heart' : z < .62 ? 'triple' : 'pts' }); }
  function step(dt) {
    t += dt; cd -= dt; inv -= dt; triple -= dt; gap -= dt;
    if (over) { over -= dt; if (over <= 0) { over = 0; hp > 0 ? ui.win(score) : ui.lose(score); } return; }
    /* Santa acelera y frena con suavidad: no salta de un lado a otro aunque el ratón se mueva de golpe */
    const top = W > 240 ? 170 : 185, k = (keys.r ? 1 : 0) - (keys.l ? 1 : 0); if (k) tx = clamp(x + k * 6, 8, W - 8); tx = clamp(tx, 8, W - 8);
    vx += clamp((k ? k * top : clamp((tx - x) * 7, -top, top)) - vx, -900 * dt, 900 * dt); x += vx * dt; if (x < 8 || x > W - 8) { x = clamp(x, 8, W - 8); vx = 0; }
    if ((held || keys.f) && cd <= 0) { cd = .3; SFX.shot(); shots.push({ x, y: py() - 6, vx: 0 }); if (triple > 0) shots.push({ x, y: py() - 4, vx: -38 }, { x, y: py() - 4, vx: 38 }); }
    for (const s of shots) { s.y -= 200 * dt; s.x += s.vx * dt; }
    for (const b of bombs) { b.y += b.vy * dt; b.x += (b.vx || 0) * dt; if (Math.abs(b.x - x + 5) < 11 && b.y > py() - 1 && b.y < py() + 17) { if (inv <= 0) { b.y = H + 99; hurt(); } } }
    for (const p of gifts) { p.y += 42 * dt; if (Math.abs(p.x - x) < 21 && p.y > py() - 4 && p.y < H - 12) { p.got = 1; SFX.gift(); burst(p.x, p.y, ['#ffd25e', '#fff'], 10); if (p.k == 'heart') hp = Math.min(3, hp + 1); if (p.k == 'triple') triple = 5.5; score += p.k == 'pts' ? 50 : 20; pop(T[p.k], x, py() - 18, '#ffd25e'); hud(); } }
    gifts = gifts.filter(p => !p.got && p.y < H);
    if (gap <= 0) {
      if (foes.length) {
        /* cuantos menos quedan, más rápido corren; los últimos van a toda carrera */
        const gone = 1 - foes.length / (cols * rows()), v = 23 + LV[wave] * 11 + gone * 56 + gone ** 4 * 66; trot += dt * v / 22; fx += dir * dt * v * clamp(W / 220, 1, 1.6);
        let a = 1e9, b = -1e9, low = 0; for (const f of foes) { const [px, y] = foePos(f); a = Math.min(a, px); b = Math.max(b, px + 15); low = Math.max(low, y + 17); }
        if ((dir > 0 && b > W - 3) || (dir < 0 && a < 3)) { dir *= -1; fy += H > W ? 8 : 4; }
        if (low > py() - 4) { fy = 8; hurt(); }
        fireT -= dt; if (fireT <= 0) { fireT = (wave ? .6 : .8) * (1 - gone * .25) * (.6 + Math.random() * .8); for (let q = wave && foes.length > 4 && Math.random() < .35 ? 2 : 1; q--;) { const f = foes[Math.random() * foes.length | 0], [px, y] = foePos(f); const vy = 68 + LV[wave] * 15, aim = Math.random() < (wave ? .5 : .35); /* algunos apuntan hacia Santa */ bombs.push({ x: px + 7, y: y + 14, vy, vx: aim ? clamp((x - px - 7) / Math.max(20, py() - y) * vy, -34, 34) : 0, k: f.k }); } }
      }
      if (boss) {
        const e = boss.hp / boss.max; boss.y += (27 - boss.y) * Math.min(1, dt * 1.6); boss.ph += dt * (.7 + (1 - e) * (W > 240 ? .8 : 1)) * (W > 240 ? 1 : 1.25); /* la fase se acumula: cambiar la velocidad no lo hace saltar */ boss.x = W / 2 + Math.sin(boss.ph) * (W / 2 - 34); boss.ghost += (boss.hp - boss.ghost) * Math.min(1, dt * 3); boss.hit -= dt;
        fireT -= dt; if (fireT <= 0) { fireT = 1.7 + e * .4; /* con poca vida lanza cinco adornos en abanico */ for (const v of e > .3 ? [-26, 0, 26] : [-52, -26, 0, 26, 52]) bombs.push({ x: boss.x + v * .5, y: boss.y + 60, vx: v, vy: 72, k: (rr(v / 26) + 4) % 3 }); }
      }
    }
    for (const s of shots) {
      for (const f of foes) { const [px, y] = foePos(f); if (!f.dead && s.x > px - 1 && s.x < px + 16 && s.y > y && s.y < y + 16) { s.y = -9; if (f.ice) { f.ice = false; beep(700, 420, .08, 'triangle', .07); burst(px + 7, y + 6, ['#ffffff', '#cfe2ff'], 9, 40); break; } f.dead = 1; score += 10; SFX.pop(); burst(px + 7, y + 8, [TP[f.k].L, TP[f.k].m, '#ffd25e', '#fff']); drop(px + 7, y + 8); hud(); break; } }
      if (boss && s.y > boss.y && s.y < boss.y + 56 && Math.abs(s.x - boss.x) < 4 + (s.y - boss.y) * .42) {
        const was = boss.hp; s.y = -9; boss.hp = Math.max(0, boss.hp - (s.vx ? .5 : 1)); /* los disparos laterales del triple pegan la mitad */ boss.hit = .08; score += 5; SFX.pop(); burst(s.x, boss.y + 45, ['#6cc02c', '#ffd25e'], 5); if (boss.hp && Math.ceil(boss.hp / 7) < Math.ceil(was / 7)) drop(boss.x, boss.y + 50, true); hud();
        if (boss.hp <= 0) { score += 200 + hp * 100; for (let i = 0; i < 6; i++) burst(boss.x + (Math.random() - .5) * 44, boss.y + 10 + Math.random() * 45, [...LIGHTS, '#fff'], 16, 95); shake = 1; boss = null; over = 1.6; inv = 9; bombs = []; hud(); break; }
      }
    }
    foes = foes.filter(f => !f.dead); shots = shots.filter(s => s.y > -8); bombs = bombs.filter(b => b.y < H - 8);
    if (!foes.length && !boss && !over && wave < BOSS) { wave++; score += 50; if (wave == BOSS) hp = 3; /* al Gran Abeto se llega con todas las vidas */ startWave(); }
  }
  function draw() {
    g.drawImage(bg, 0, 0);
    const r = rng(3); for (let i = 0; i < W * H / 900; i++) { const v = 3 + r() * 9, a = ((r() * W - (RM ? 0 : t * v)) % W + W) % W, b = r() * H * .82; g.globalAlpha = .35 + .65 * Math.abs(Math.sin(t * 1.4 + i)); R(a, b, 1, 1, i % 6 ? '#cfe0ff' : '#ffe9a0'); } g.globalAlpha = 1;
    for (const p of gifts) { g.globalAlpha = .25; R(p.x - 3, p.y - 17, 7, 13, '#8fe0ff'); g.globalAlpha = 1; put(GIFTS[p.k], p.x - 4, p.y - 4); }
    for (const f of foes) { const [px, y] = foePos(f); put((f.ice ? SNOWY : FOES)[f.k][(trot * 3 + f.c | 0) % 2], px, y); }
    if (boss) {
      const s = boSpr[0], x0 = boss.x - (s.width >> 1), y0 = boss.y; put(s, x0, y0); if (boss.hit > 0) { g.globalAlpha = .4; put(boSpr[1], x0, y0); g.globalAlpha = 1; } put(STAR, boss.x - 6, y0 - 7);
      for (let i = 0; i < 14; i++) { const v = .25 + hash(i, 5) * .6; R(boss.x + (hash(i, 9) - .5) * 44 * v, y0 + v * 56, 2, 2, LIGHTS[(i + (t * 3 | 0)) % 5]); }
      const ex = rr(boss.x), ey = rr(y0 + 31), lk = clamp((x - boss.x) / 30, -1, 1);
      for (const d of [-1, 1]) { R(ex + d * 8 - 4, ey, 8, 7, '#fff'); R(ex + d * 8 - 1 + lk * 2, ey + 2, 3, 4, '#160d1c'); for (let i = 0; i < 9; i++) R(ex + d * (3 + i), ey - 1 - (i >> 1), 1, 3, '#160d1c'); }
      R(ex - 8, ey + 11, 16, 6, '#160d1c'); for (let i = 0; i < 4; i++) R(ex - 7 + i * 4, ey + 11, 2, 2, '#fff');
      const bw = 140, bx0 = rr(W / 2 - bw / 2), e = boss.hp / boss.max, col = e > .5 ? '#5fe04a' : e > .25 ? '#ffd25e' : '#ff4d4d';
      R(bx0 - 3, 3, bw + 6, 13, '#0a0b22'); R(bx0 - 2, 4, bw + 4, 11, '#ffffff'); R(bx0 - 1, 5, bw + 2, 9, '#0a0b22');
      R(bx0, 6, bw * boss.ghost / boss.max, 7, '#ffffff'); R(bx0, 6, bw * e, 7, col); g.globalAlpha = .45; R(bx0, 6, bw * e, 2, '#ffffff'); g.globalAlpha = 1;
      for (let i = 1; i < 7; i++) R(bx0 + bw * i / 7, 6, 1, 7, '#0a0b22');
    }
    for (const b of bombs) put(SHOTS[b.k], b.x - 3, b.y - 3);
    for (const s of shots) { R(s.x, s.y - 3, 1, 7, '#fff'); R(s.x - 1, s.y - 1, 3, 3, triple > 0 ? '#5ee0ff' : '#ffd25e'); R(s.x, s.y, 1, 1, '#fff'); R(s.x, s.y + 7, 1, 2, '#8f7ae0'); }
    if (!over && Math.abs(tx - x) > 12) { const q = rr(tx), y = H - 6; for (let i = 0; i < 4; i++) R(q - i, y + i, i * 2 + 1, 1, '#c8342c'); } /* adónde va Santa */
    if (hp > 0 && (inv <= 0 || over || (t * 12 | 0) % 2)) {
      const y = rr(py() + Math.sin(t * 3)), x0 = rr(x) - 15;
      R(x0 + 19, y + 13, 18, 1, '#d9a54a'); put(DEER[(t * 6 | 0) % 2], x0 + 25, y + 4); if (W > 240) { R(x0 + 36, y + 13, 20, 1, '#d9a54a'); put(DEER[(t * 6 + 1 | 0) % 2], x0 + 44, y + 4); }
      put(SANTA, x0, y);
      for (let i = 0; i < 15; i++) R(x0 + 15, y - 2 + i, 1, 1, (i >> 1) % 2 ? '#e0352c' : '#fff'); glow(x0 + 15, y - 4, 6, triple > 0 ? '#5ee0ff' : '#ffd25e', .35); R(x0 + 14, y - 4, 3, 1, '#ffd25e'); R(x0 + 15, y - 5, 1, 3, '#fff6d6');
    }
  }
  layout(); startWave();
  return {
    layout, step, draw, short: 180, cursor: 'none',
    move(px) { tx = px; }, down(px) { tx = px; held = true; }, up() { held = false; },
    key(k, d) { if (k == 'ArrowLeft' || k == 'a') keys.l = d; else if (k == 'ArrowRight' || k == 'd') keys.r = d; else if (k == ' ' || k == 'ArrowUp') keys.f = d; else return false; return true; },
    release() { held = false; keys = {}; }, relabel(n) { T = n; hud(); },
    retry() { hp = 3; score = Math.floor(score / 2); inv = 1; over = 0; gifts = []; startWave(); },
    get state() { return { hp, score, wave, foes, boss, x, bombs, gifts, foePos }; }
  };
}

/* =====================================================================
   2. DECORA EL ARBOLITO (CON GATOS)
   ===================================================================== */
const SPOTS = [[0, .195], [-.4, .325], [.4, .32], [-.6, .46], [0, .44], [.6, .455], [-.72, .595], [-.25, .575], [.25, .58], [.72, .6], [-.78, .725], [-.4, .71], [0, .7], [.4, .71], [.78, .73], [-.78, .845], [-.4, .84], [0, .83], [.4, .84], [.78, .845]];
/* retrato de la biblioteca: el gato que eligió Michi */
const PORTRAIT = sprite(['........K......................', '.......KLK..............K......', '.......KLLK............KLK.....', '.......KwLLKKKKKK.....KLLK.....', '.......KwwLLLLLLLKKKKKLwLLK....', '.......KwLwwwwwwwLLLLLwwwLK....', '......KwwwwwwwwwwwwwwwwwwLK....', '......KwwwwwwwwwwwwwwwwwwLK....', '.....KwwwwwwwwwwwwwwwwwwLLK....', '.....KwwwwwwwwwwwwwwwwwLLLLK...', '.KKKKLwwKKwwwwwwwwwwwLLLLLLLK..', 'KwwwwKLwKKwwwwwwwKKwLKKKKDLLLK.', 'KwpLpwLwwwwwwwwwwKKwKwwwwKDLLK.', 'KLLLLLwLwwKwKwKwwwwLKwpLpwKDLLK', 'KpLppLLLLwKKwKKwwwLLKLLLLLwKDLK', '.KLppLDLLLLLLLLLLLLLKpLppLLwLLK', '..KLLLDDLLLLLLLLLLLDDKLppLLLLLK', '...KDDDDDDDDDDDDDDDDDDKDDDDDDDK'], { K: INK, w: '#ffffff', L: '#bad6fa', D: '#7a9bcc', p: '#f78c9b' });
let room = {};
function CatsGame(T, ui) {
  let t = 0, slots = SPOTS.map(([a, b]) => ({ a, b, o: -1, by: null })), star = 0, sel = 0, cool = HANG.map(() => 0), cats = [], next = 3, tilt = 0, side = 1, lost = 0, fell = 0, won = 0, big = 0, cur = 0, kb = false, warn = 0, bg, tree, th, half, bx, by, wy, rad, fl, fire, last = '';
  const COOL = 9, N = HANG.length;
  const lean = () => fell ? 0 : (tilt / 100) ** 1.3 * .34 * side + (tilt > 4 ? Math.sin(t * 7) * .025 * tilt / 100 : 0);
  const at = (a, b) => { const y = by - th + b * th, w = half * Math.pow(Math.max(.02, b), .85); return [bx + a * w + lean() * (by - y), y]; };
  const topPos = () => at(0, .01);
  function layout() {
    const floor = H - Math.max(22, rr(H * .13)); th = rr(Math.min(floor - 8, W * 1.08)); half = rr(th * .43); bx = rr(W / 2); by = floor + 8; wy = rr(by - th * .56); rad = rr(Math.min(W * .47, th * .55, wy + 6)); fl = floor;
    const key = W + 'x' + H; if (room.key != key) room = { key, tree: richTree(th * 2, half * 2), bg: parlor(W * 2, H * 2, bx * 2, by * 2, th * 2, half * 2, floor * 2, wy * 2, rad * 2) }; bg = room.bg; tree = room.tree;
    const gap = bx * 2 - rad * 2 - 13, fw = Math.min(118, gap * .84); fire = W * 2 > 430 ? { x: rr(Math.max(fw / 2 + 5, gap / 2)), w: fw } : null;
  }
  const hung = () => slots.filter(s => s.o >= 0).length;
  function hud() { const h = `${hung()}/${slots.length}`; ui.hud({ mid: h, tilt }); ui.tray({ cool: cool.map(c => c / COOL), sel, star: star == 1 }); }
  function autoSel() { if (cool[sel] <= 0) return; let b = sel; for (let i = 1; i <= N; i++) if (cool[(sel + i) % N] <= 0) { b = (sel + i) % N; break; } sel = b; }
  const level = () => hung() * 15 / slots.length; /* la dificultad crece con lo lleno que está el árbol, no con la cantidad de lugares */
  function spawn() {
    const free = slots.filter(s => s.o >= 0 && !s.by), climbers = cats.filter(c => c.k == 'climb' && c.m != 'flee').length;
    const n = level();
    if (free.length && (Math.random() < .6 || climbers > 1)) { const s = free[Math.random() * free.length | 0], v = n > 3 && Math.random() < .4 ? 1 : 0, c = { k: 'thief', v, s, m: 'peek', t: 0, d: s.a > 0 ? 1 : -1, wait: Math.max(1.5, 2.7 - n * .07) * (v ? .8 : 1) }; s.by = c; cats.push(c); }
    else { const d = Math.random() < .5 ? -1 : 1, v = n > 4 && Math.random() < .18 ? 2 : Math.random() < .3 ? 1 : 0; if (!sideFree(d)) return; if (v == 2) return leap(d); cats.push({ k: 'climb', v, hp: v == 2 ? 2 : 1, d, m: 'run', x: d < 0 ? -14 : W + 14, y: by + 4, t: 0, b: .5 + Math.random() * .2 }); }
  }
  /* los grises no caminan: vuelan de un salto desde el borde y sacuden el árbol al caer. Cada vez vienen más seguido, y al final de a dos */
  const BIG = [[.25, 1], [.45, 1], [.6, 1], [.75, 2], [.9, 2]];
  let due = 0, dueT = 0;
  const sideFree = d => !cats.some(c => c.k == 'climb' && c.d == d && c.m != 'flee');
  function leap(d) {
    const [tx] = at(d * 1.02, .6); SFX.leap();
    cats.push({ k: 'climb', v: 2, hp: 2, d, m: 'jump', fly: 1, dur: .7, arc: 34, x0: d < 0 ? -16 : W + 16, x: d < 0 ? -16 : W + 16, y0: by - th * .12, y: by - th * .12, t: 0, b: .5 + Math.random() * .22 });
    pop(T.leap, d < 0 ? Math.max(30, tx * .4) : Math.min(W - 30, W - (W - tx) * .4), by - th * .62, '#ffd25e', .8);
  }
  function bigCat(dt) {
    if (big < BIG.length && hung() >= slots.length * BIG[big][0]) due += BIG[big++][1];
    dueT -= dt; if (!due || dueT > 0) return;
    const d = [side, -side].find(sideFree); if (!d) return; due--; dueT = .7; next = Math.max(next, 1.5); leap(d);
  }
  const catPos = c => {
    if (c.k == 'thief' && c.m == 'peek') { const [x, y] = at(c.s.a, c.s.b); return [x, y - 9]; }
    if (c.m == 'cling') { const [x, y] = at(c.d * 1.02, c.b); return [x, y - 2]; }
    return [c.x, c.y - 5];
  };
  function shoo(c) {
    const [x, y] = catPos(c);
    if (c.hp > 1 && c.m != 'flee') { c.hp--; c.hurt = .35; beep(180, 120, .16, 'sawtooth', .05); pop(T.grr, x, y - 16, '#ffd25e'); burst(x, y, ['#d8deea', '#fff'], 5, 35); return; }
    SFX.shoo(); pop(T.shoo[Math.random() * 3 | 0], x, y - 12); burst(x, y, ['#fff', '#8fd5ff', '#ffd25e'], 8, 45);
    if (c.k == 'thief') { if (c.m == 'peek') c.s.by = null; else if (c.o != null) { c.s.o < 0 ? (c.s.o = c.o) : 0; c.s.by = null; c.o = null; lost--; pop(T.back, x, y - 22, '#8dff7a'); SFX.hang(); } }
    if (c.m != 'flee') { c.x = x; c.y = y + 5; c.vy = c.y < by - 4 ? -70 : 0; c.d = c.k == 'thief' ? (x > bx ? 1 : -1) : c.d; }
    c.m = 'flee'; c.scared = 1; checkStar(); hud();
  }
  /* la estrella aparece siempre que el árbol esté completo, también si el último adorno se recuperó de un gato */
  function checkStar() { if (star || won || fell || hung() < slots.length) return; star = 1; const [a, b] = topPos(); pop(T.star, a, b + 26, '#ffd25e', 1.8); next = Math.min(next, .4); }
  function hang(s) {
    if (won || fell) return;
    if (star == 1) return;
    if (cool[sel] > 0) { autoSel(); if (cool[sel] > 0) { ui.nudge(); return; } }
    s.o = sel; s.pop = .3; cool[sel] = COOL; autoSel(); SFX.hang(); const [x, y] = at(s.a, s.b); burst(x, y, ['#ffe9a0', '#fff'], 7, 35);
    if (kb && hung() < slots.length) { let bd = 1e9; slots.forEach((e, i) => { const [a, b] = at(e.a, e.b), d = Math.hypot(a - x, b - y); if (e.o < 0 && d < bd) { bd = d; cur = i; } }); }
    checkStar(); hud();
  }
  function putStar() { star = 2; won = 2.6; SFX.win(); for (const c of cats) { if (c.m == 'peek') c.s.by = null; if (c.m != 'flee') { const [x, y] = catPos(c); c.x = x; c.y = y + 5; c.vy = -40; c.m = 'flee'; } } const [x, y] = topPos(); burst(x, y, [...LIGHTS, '#fff'], 40, 100); tilt = 0; hud(); }
  function step(dt) {
    t += dt; warn -= dt; for (let i = 0; i < N; i++) cool[i] = Math.max(0, cool[i] - dt); for (const s of slots) if (s.pop > 0) s.pop -= dt;
    if (star != 1) autoSel();
    if (fell) { fell += dt; if (fell > 2.3) { fell = -1; ui.lose(); fell = 9; } }
    if (won) { won -= dt; if (Math.random() < dt * 9) burst(bx + (Math.random() - .5) * half * 2, by - Math.random() * th, LIGHTS, 6, 50); if (won <= 0) { won = 1e9; ui.win(null, { time: t, lost }); } }
    if (!fell && !won) { bigCat(dt); next -= dt; if (next <= 0) { const n = level(), act = cats.filter(c => c.m != 'flee').length; if (act < (n < 4 ? 1 : n < 10 ? 2 : 3)) spawn(); next = Math.max(1.3, 3 - n * .11) * (.75 + Math.random() * .5); } }
    let pull = 0, w = 0;
    for (const c of cats) {
      c.t += dt; if (c.hurt > 0) c.hurt -= dt;
      if (c.m == 'run') { const goal = bx + c.d * half * .92; c.x += -c.d * (c.v == 1 ? 85 : 66) * dt; if ((c.x - goal) * c.d < 0) { c.m = 'jump'; c.t = 0; c.x0 = c.x; } }
      else if (c.m == 'jump') { const k = Math.min(1, c.t / (c.dur || .45)), [x, y] = at(c.d * 1.02, c.b), y0 = c.y0 || by + 4; c.x = c.x0 + (x - c.x0) * k; c.y = y0 + (y - y0) * k - Math.sin(k * Math.PI) * (c.arc || 14); if (k >= 1) { c.m = 'cling'; c.t = 0; if (c.fly && !fell && !won) { if (tilt < 8) side = c.d; tilt = Math.min(92, tilt + 8); shake = 1; SFX.thud(); pop(T.thud, x, y - 20, '#ff9a8a'); burst(x, y, ['#2f8f4e', '#8fdc5e', '#ffd25e', '#fff'], 18, 70); for (const o of slots) if (o.o >= 0) o.pop = .25; } } }
      else if (c.m == 'cling') { pull += c.d; w += c.v == 2 ? 1.3 : 1; }
      else if (c.m == 'peek' && c.t > c.wait && !fell) { const [x, y] = catPos(c); c.o = c.s.o; c.s.o = -1; if (star == 1) star = 0; lost++; c.m = 'flee'; c.x = x; c.y = y + 5; c.vy = -60; SFX.steal(); pop(T.stolen, x, y - 10, '#ff9a8a'); hud(); }
      else if (c.m == 'flee') { if (c.y < by + 4 || c.vy < 0) { c.vy += 260 * dt; c.y = Math.min(by + 4, c.y + c.vy * dt); c.x += c.d * 25 * dt; } else c.x += c.d * (c.o != null ? 52 : 95) * dt; if (c.x < -16 || c.x > W + 16) { c.gone = 1; if (c.s && c.s.by == c) c.s.by = null; } }
    }
    cats = cats.filter(c => !c.gone);
    if (!fell && !won) {
      if (w) { if (pull) { const d = Math.sign(pull); if (tilt < 8) side = d; } tilt += dt * (4 + w * 5.8); } else tilt -= dt * 20;
      tilt = clamp(tilt, 0, 100); if (tilt > 65 && warn <= 0) { warn = 1.6; pop(T.careful, bx, by - th * .5, '#ff9a8a'); beep(300, 260, .12); }
      if (tilt >= 100) { fell = .01; SFX.fall(); shake = 1; for (const c of cats) { const [x, y] = catPos(c); c.x = x; c.y = y + 5; c.vy = -60; c.m = 'flee'; } }
    }
    const h = hung() + '|' + rr(tilt / 3) + '|' + cool.map(c => Math.ceil(c * 6)).join() + sel + star; if (h != last) { last = h; hud(); }
  }
  /* todo el dibujo va en el lienzo doble: las posiciones del juego se multiplican por 2 */
  const at2 = (a, b) => { const [x, y] = at(a, b); return [x * 2, y * 2]; };
  function ornament(s, x, y) { const wob = s.by && s.by.m == 'peek' && s.by.t > .5 ? Math.sin(t * 22) * 3 : 0; dangle(s.o, x + wob, y + (s.pop > 0 ? -4 : 0)); }
  function flame(x, y, h, i) { const f = Math.sin(t * 9 + i) * 1.2; glow(x, y - h * .5, 9, '#ffb84a', .14); for (let j = 0; j < h; j++) { const w = Math.sin((j + 1) / (h + 1) * Math.PI) * 1.8; R(x - w + f * j / h, y - j, w * 2 + 1, 1, j < 2 ? '#5ab0ff' : j > h * .7 ? '#ff9a2e' : '#ffe27a'); } }
  function draw() { g.save(); g.scale(.5, .5); draw2(); g.restore(); }
  function draw2() {
    const W2 = W * 2, bx2 = bx * 2, by2 = by * 2, th2 = th * 2, f2 = fl * 2, h2 = half * 2;
    g.drawImage(bg, 0, 0);
    /* nieve detrás del vidrio */
    { const r2 = rad * 2 - 2, cy = wy * 2; for (let i = 0; i < 70; i++) { const x = (hash(i, 1) * 2 - 1) * r2 + Math.sin(t * .8 + i) * 5, y = ((hash(i, 2) * 2 * r2 + t * (9 + hash(i, 3) * 14)) % (2 * r2)) - r2; if (x * x + y * y < r2 * r2 && cy + y < f2 - 14) { g.globalAlpha = .5 + hash(i, 4) * .5; R(bx2 + x, cy + y, i % 4 ? 1 : 2, i % 4 ? 1 : 2, '#ffffff'); } } g.globalAlpha = 1; }
    if (fire) {
      const x = fire.x, w = fire.w * .58 - 14, y = f2 - 6; glow(x, y - 14, 44, '#ff8a2a', .16 + .03 * Math.sin(t * 8));
      for (let i = -w / 2; i < w / 2; i++) { const k = i / w + .5, h = Math.max(2, Math.sin(k * Math.PI) * (24 + 8 * Math.sin(i * .55 + t * 7) + 6 * Math.sin(i * 1.3 - t * 11))); R(x + i, y - h, 1, h, '#c8341c'); R(x + i, y - h * .82, 1, h * .82, '#ff6a1f'); R(x + i, y - h * .56, 1, h * .56, '#ffa62e'); R(x + i, y - h * .3, 1, h * .3, '#ffe27a'); }
      for (const [a, b, q] of [[-w * .5, 0, 1], [-w * .32, -6, 0]]) { const lw = w * (q ? 1 : .66); R(x + a - 1, y + b - 1, lw + 2, 8, INK); R(x + a, y + b, lw, 6, '#5a3018'); R(x + a, y + b, lw, 1, '#a86a3a'); for (let i = 3; i < lw; i += 7) R(x + a + i, y + b + 2 + i % 3, 4, 1, '#ff7a2a'); el(x + a + lw - 2, y + b + 3, 3, 3, '#d8a870'); }
      for (let i = 0; i < 7; i++) { const q = (t * .6 + hash(i, 9)) % 1; g.globalAlpha = 1 - q; R(x + (hash(i, 5) - .5) * w + Math.sin(t * 3 + i) * 3, y - 20 - q * 28, 1, 1, '#ffd25e'); } g.globalAlpha = 1;
      [[-.42, 17], [-.3, 12], [.4, 15]].forEach(([q, h], i) => flame(rr(x + fire.w * q), f2 - 127 - h, 7, i * 2));
    }
    /* guirnalda del techo */
    for (let x = 0, i = 0; x < W2; x += 3, i++) { const y = 5 + Math.abs(Math.sin(x / W2 * Math.PI * Math.max(3, rr(W2 / 110)))) * 14; for (let k = 0; k < 4; k++) R(x + hash(i, k) * 4, y + hash(k, i) * 6 - 2, 3, 2, ['#0c2e1e', '#1b5a34', '#2f8048', '#144428'][k]); if (i % 5 == 2) { const c = LIGHTS[(i / 5 | 0) % 5], q = .45 + .55 * Math.abs(Math.sin(t * 1.8 + i)); glow(x + 1, y + 7, 6, c, .2 * q); R(x - 1, y + 4, 5, 7, INK); R(x, y + 4, 3, 2, '#d8a43c'); g.globalAlpha = q; R(x, y + 6, 3, 4, c); g.globalAlpha = 1; R(x, y + 6, 1, 1, '#fff'); } }
    for (const c of cats) if (c.m == 'cling' || c.m == 'jump') continue; else if (c.m != 'peek' && c.y < by - 3) drawRun(c);
    const k = lean(), a = fell ? (.32 + Math.min(1, fell / .7) ** 2 * 1.1) * side : 0;
    if (a) { g.save(); g.translate(bx2, by2); g.rotate(a); g.translate(-bx2, -by2); }
    if (!fell) { g.globalAlpha = .32; el(bx2, by2 + 5, h2 * .62, 7, '#1a0508'); g.globalAlpha = 1; } /* giraría con el árbol al caer */
    const x0 = bx2 - (tree.width >> 1), y0 = by2 - th2; if (Math.abs(k) < .003 || a) g.drawImage(tree, x0, y0); else for (let y = 0; y < th2; y++) g.drawImage(tree, 0, y, tree.width, 1, x0 + rr(k * (th2 - y)), y0 + y, tree.width, 1);
    /* balde de madera con moño */
    for (let j = 0; j < 20; j++) { const w = 21 - j * .2; R(bx2 - w - 1, by2 - 11 + j, w * 2 + 3, 1, INK); for (let i = -Math.floor(w); i <= w; i++) R(bx2 + i, by2 - 11 + j, 1, 1, j == 0 ? '#f07a5c' : j == 4 || j == 15 ? '#ffd25e' : j == 5 || j == 16 ? '#b8781c' : (i + 42) % 8 == 0 ? '#7a1420' : i < -w * .5 ? '#e0503c' : i > w * .5 ? '#94202a' : '#c0302c'); } R(bx2 - 22, by2 + 9, 44, 1, INK);
    el(bx2 - 7, by2 - 1, 7, 5, INK); el(bx2 + 7, by2 - 1, 7, 5, INK); el(bx2 - 7, by2 - 1, 5.6, 3.8, '#ffd25e'); el(bx2 + 7, by2 - 1, 5.6, 3.8, '#e0a030'); R(bx2 - 3, by2 - 4, 6, 6, INK); R(bx2 - 2, by2 - 3, 4, 4, '#fff0b0');
    /* luces del árbol, en guirnaldas */
    const lit = star == 2; for (let q = 0, i = 0; q < 6; q++) { const b0 = .15 + q * .14, m = 8 + q * 3; for (let u = 0; u < m; u++, i++) { const a1 = (u + .5) / m * 1.64 - .82, b = b0 + a1 * .035 * (q % 2 ? 1 : -1) + (.67 - a1 * a1) * .055, [x, y] = at2(a1, b), c = LIGHTS[(i + (lit ? t * 4 | 0 : 0)) % 5]; if (u + 1 < m && !(u % 1)) { const a2 = (u + 1.5) / m * 1.64 - .82, [X, Y] = at2(a2, b0 + a2 * .035 * (q % 2 ? 1 : -1) + (.67 - a2 * a2) * .055); g.globalAlpha = .55; line([[x, y], [X, Y]], 1, '#07251b'); } const p = lit ? 1 : .35 + .65 * Math.abs(Math.sin(t * 1.6 + i * 1.7)); if (lit) glow(x, y, 6, c, .3); g.globalAlpha = p; R(x - 1, y - 1, 3, 3, c); R(x - 1, y - 1, 1, 1, '#ffffff'); g.globalAlpha = 1; } }
    slots.forEach((s, i) => { const [x, y] = at2(s.a, s.b); if (s.o >= 0) ornament(s, x, y); else if (star != 2 && !fell) { const p = 7 + Math.sin(t * 4 + i) * 1.6; disc(x, y, p + 3, '#fff6c0', .16); disc(x, y, p, '#fff6c0', .3); R(x - 1, y - p, 2, p * 2, '#fff2b0'); R(x - p, y - 1, p * 2, 2, '#fff2b0'); disc(x, y, 3, '#ffffff'); R(x - 1, y - 1, 2, 2, '#ffb42a'); } if (kb && i == cur && star != 1 && !fell) { for (const [p, q] of [[-14, -14], [7, -14], [-14, 12], [7, 12]]) R(x + p, y + q, 8, 2, '#fff'); for (const [p, q] of [[-14, -14], [13, -14], [-14, 6], [13, 6]]) R(x + p, y + q, 2, 8, '#fff'); } });
    { const [x, y] = topPos().map(v => v * 2); if (star == 2) { glow(x, y - 6, 36, '#ffd25e', .4); put(TOP, x - 16, y - 24); } else if (star == 1 && !fell) { const q = .55 + .4 * Math.sin(t * 7); disc(x, y - 6, 20, '#fff6c0', q * .4); g.globalAlpha = q; put(TOP, x - 16, y - 24); g.globalAlpha = 1; } }
    if (a) g.restore();
    for (const c of cats) {
      const K = KITTY[c.v || 0];
      if (c.m == 'peek') { const [x, y] = catPos(c).map(v => v * 2), up = Math.min(1, c.t / .3), hot = c.wait - c.t < .8, im = hot ? K.mad : K.head, h = Math.max(1, rr(34 * up)); g.drawImage(im, 0, 0, 40, h, rr(x - 20), rr(y + 12 - h), 40, h); if (up >= 1) { const bat = c.t > .6 && (t * 7 | 0) % 2 ? 4 : 0; put(K.paw, x - 16, y + 5); put(K.paw, x + 5, y + 5 + bat); } if (hot && (t * 10 | 0) % 2) { R(x + 19, y - 24, 6, 18, INK); R(x + 20, y - 23, 4, 10, '#ff4d4d'); R(x + 20, y - 11, 4, 4, '#ff4d4d'); } }
      else if (c.m == 'cling') { const [x, y] = catPos(c).map(v => v * 2), sw = rr(Math.sin(t * (c.hurt > 0 ? 40 : 7)) * 2); g.save(); if (c.d < 0) { g.translate(rr(x) * 2, 0); g.scale(-1, 1); } put(K.sit, x - 22 + (c.hurt > 0 ? sw : 0), y - 35 + sw); g.restore(); if (c.v == 2) for (let i = 0; i < c.hp; i++) { R(x - 7 + i * 8, y - 42, 6, 6, INK); R(x - 6 + i * 8, y - 41, 4, 4, '#ffd25e'); } }
      else if (c.y >= by - 3 || c.m == 'jump') drawRun(c);
    }
    alarm();
  }
  /* el borde late en rojo cuando el árbol está por caer */
  function alarm() {
    if (tilt < 50 || fell || won) return; const q = (tilt - 50) / 50, n = 5, z = 5; g.save(); g.fillStyle = '#ff2a2a';
    for (let i = 0; i < n; i++) { g.globalAlpha = (RM ? .5 : .55 + .45 * Math.sin(t * (6 + q * 5))) * (.2 + q * .4) * (1 - i / n); const o = i * z; g.fillRect(o, o, W * 2 - o * 2, z); g.fillRect(o, H * 2 - o - z, W * 2 - o * 2, z); g.fillRect(o, o + z, z, H * 2 - o * 2 - z * 2); g.fillRect(W * 2 - o - z, o + z, z, H * 2 - o * 2 - z * 2); }
    g.restore();
  }
  function drawRun(c) { const d = c.m == 'flee' ? c.d : -c.d, f = (c.t * (c.v == 1 ? 16 : 12) | 0) % 4, x = c.x * 2, y = c.y * 2; if (c.y > by) { g.globalAlpha = .28; el(x, y + 2, 22, 4, '#1a0508'); g.globalAlpha = 1; } put(KITTY[c.v || 0].run[f][d > 0 ? 0 : 1], x - 30, y - 33); if (c.o != null) dangle(c.o, x + (d > 0 ? 28 : -28), y - 15); }
  layout(); setTimeout(hud);
  return {
    layout, step, draw, short: 150, cursor: 'pointer', tray: true, move() {}, up() {}, release() {},
    down(x, y) {
      kb = false; if (won || fell) return; let best = null, bd = 17;
      for (const c of cats) if (!c.scared) { const [a, b] = catPos(c), d = Math.hypot(a - x, (b - y) * .85); if (d < bd) { bd = d; best = c; } }
      const [sx, sy] = topPos(), sd = Math.hypot(sx - x, sy - y); if (star == 1 && sd < 18 && sd <= bd) return putStar();
      if (best) return shoo(best); if (star == 1) return;
      let s0 = null; bd = 13; for (const s of slots) if (s.o < 0) { const [a, b] = at(s.a, s.b), d = Math.hypot(a - x, b - y); if (d < bd) { bd = d; s0 = s; } } if (s0) hang(s0);
    },
    key(k, d) {
      if (!d) return false;
      if (k == ' ') { kb = true; const m = c => c.m == 'peek' ? c.wait - c.t : c.o != null ? .5 : c.m == 'cling' ? 1 : 5, c = cats.filter(c => !c.scared).sort((a, b) => m(a) - m(b))[0]; if (c && !won && !fell) shoo(c); return true; }
      if (k == 'Enter') { kb = true; if (won || fell) return true; if (star == 1) putStar(); else if (slots[cur].o < 0) hang(slots[cur]); return true; }
      if (/^[1-6]$/.test(k)) { this.pick(k - 1); return true; }
      const v = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[k]; if (!v) return false; kb = true;
      const [x, y] = at(slots[cur].a, slots[cur].b); let b = cur, bd = 1e9; slots.forEach((s, i) => { const [a, c] = at(s.a, s.b), along = (a - x) * v[0] + (c - y) * v[1], off = Math.abs((a - x) * v[1]) + Math.abs((c - y) * v[0]); if (i != cur && along > 3 && along + off * 2 < bd) { bd = along + off * 2; b = i; } }); cur = b; return true;
    },
    pick(i) { if (cool[i] <= 0) { sel = i; hud(); } }, relabel(n) { T = n; hud(); },
    get state() { return { slots, cats, tilt, star, sel, cool, lost, at, catPos, topPos, fell }; }
  };
}

/* =====================================================================
   capa, HUD y ventanas
   ===================================================================== */
const CSS = `
#xg{position:fixed;inset:0;z-index:50;display:grid;grid-template-rows:auto minmax(0,1fr) auto;background:#070a1f;color:#f4efe2;font:22px/1.25 "VT323",monospace;outline:0;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;overscroll-behavior:none}
#xg *{box-sizing:border-box;min-width:0}#xg [hidden]{display:none!important}
#xg header{position:relative;z-index:2;display:flex;align-items:center;gap:10px;padding:max(6px,env(safe-area-inset-top)) 10px 6px;background:#121638;border-bottom:3px solid #1c2250;font:12px/1.3 "Press Start 2P",monospace}
#xg img{image-rendering:pixelated;display:block}
#xg-hearts{display:flex;gap:4px}#xg-hearts img{width:22px;height:20px}
#xg-mid{white-space:nowrap}#xg-score{color:#ffd25e;margin-left:auto;font-variant-numeric:tabular-nums}
#xg-tilt{flex:1;max-width:220px;display:flex;align-items:center;gap:8px;margin-left:auto;font:20px/1 "VT323",monospace}
@media(max-width:360px){#xg-tilt span{display:none}}
#xg-tilt i{flex:1;height:16px;border:3px solid #f4efe2;background:#070a1f}#xg-tilt b{display:block;height:100%;width:100%;background:#8dff7a}
#xg-stage{position:relative;overflow:hidden}
#xg canvas.xg-cv{position:absolute;inset:0;width:100%;height:100%;image-rendering:pixelated;touch-action:none}
#xg button{font:12px/1.2 "Press Start 2P",monospace;color:#fff;background:#d8443a;border:0;min-height:44px;min-width:44px;padding:0 14px;cursor:pointer;box-shadow:inset -3px -3px 0 #8f2421,inset 3px 3px 0 #ef6b5f;touch-action:manipulation}
#xg button:active{transform:translateY(2px)}#xg button:focus-visible{outline:3px solid #ffd25e;outline-offset:2px}
#xg button.g{background:transparent;box-shadow:none;border:3px solid #f4efe2;padding:0 10px}
#xg-snd[aria-pressed=false]{opacity:.5;text-decoration:line-through}
#xg-tray{display:flex;justify-content:center;gap:8px;padding:8px 10px max(8px,env(safe-area-inset-bottom));background:#121638;border-top:3px solid #1c2250}
#xg-tray button{position:relative;width:60px;height:56px;padding:0;display:grid;place-items:center;background:#262c5e;box-shadow:none;border:3px solid #3d4590;overflow:hidden}
#xg-tray button[aria-pressed=true]{border-color:#ffd25e;background:#3d4590}#xg-tray img{width:40px;height:40px;object-fit:contain}@media(max-width:430px){#xg-tray{gap:5px}#xg-tray button{flex:0 1 60px;min-width:0}}
#xg-tray u{position:absolute;inset:auto 0 0;height:0;background:#070a1fcc}
#xg-tray.n{animation:xgn .25s}@keyframes xgn{25%{transform:translateX(-5px)}75%{transform:translateX(5px)}}
/* el encabezado queda por encima de las tarjetas: la X siempre se puede tocar */
#xg-card{position:absolute;inset:0;display:grid;place-items:center;padding:calc(66px + env(safe-area-inset-top)) 12px 12px;background:#070a1fb0;overflow:auto}
#xg-card.w{place-items:end center;background:none}#xg-card>div{width:min(520px,100%);background:#121638;border:3px solid #f4efe2;box-shadow:0 0 0 3px #070a1f,5px 5px 0 3px #000;padding:18px 18px 16px}
#xg-card h2{margin:0 0 12px;font:clamp(15px,4.4vw,21px)/1.4 "Press Start 2P",monospace;color:#ffd25e;text-wrap:balance}
#xg-card p{margin:0 0 10px}#xg-card ul{margin:0 0 14px;padding:0;list-style:none;display:grid;gap:8px}
#xg-card li{display:grid;grid-template-columns:32px minmax(0,1fr);gap:12px;align-items:center;font-size:20px;line-height:1.15}#xg-card li img{width:32px;height:32px;object-fit:contain;background:#3d6fb5;outline:3px solid #3d6fb5}
#xg-card .s{display:flex;gap:8px;margin:0 0 12px}#xg-card .s img{width:39px;height:36px}
#xg-card .r{display:flex;flex-wrap:wrap;gap:10px}
@media(max-height:480px),(max-width:360px){#xg-card>div{padding:10px 16px!important}#xg-card p{margin:4px 0!important;font-size:18px;line-height:1.05}#xg-card ul{margin:6px 0!important;gap:4px!important}#xg-card li{font-size:17px!important;line-height:1!important}#xg-card .r{margin-top:6px!important}#xg-card h2{margin:0!important}}
@media(max-width:420px){#xg header{gap:7px;font-size:11px}}
@media(max-height:460px){#xg-card>div{padding:12px 16px;width:min(680px,100%)}#xg-card h2{margin-bottom:6px}#xg-card ul{gap:3px;margin-bottom:8px}#xg-card p{margin-bottom:6px}#xg-tray{padding-block:4px}#xg-tray button{height:46px}}
#xg-card.k .r{animation:xgk .7s steps(1)}@keyframes xgk{0%{opacity:.35}99%{opacity:.35}}
@media(prefers-reduced-motion:reduce){#xg-tray.n{animation:none}}`;
const url = c => c.toDataURL(), esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
let root = null, game = null, kind = '', opts = {}, mode = 'card', raf = 0, last = 0, ro = null, prev = null, inerted = [], card = null;
const $ = i => root.querySelector('#xg-' + i), L = () => TXT[opts.lang == 'es' ? 'es' : 'en'];

const ui = {
  lang: () => opts.lang == 'es' ? 'es' : 'en',
  hud(s) {
    if (!root) return;
    if (s.hearts != null) { $('hearts').innerHTML = [0, 1, 2].map(i => `<img alt="" src="${url(HEARTS[i < s.hearts ? 1 : 0])}">`).join(''); $('hearts').setAttribute('aria-label', `${L().lives}: ${s.hearts}`); }
    $('mid').textContent = s.mid; if (s.score != null) $('score').textContent = s.score;
    if (s.tilt != null) { const b = $('tilt').querySelector('b'); b.style.width = 100 - s.tilt + '%'; b.style.background = s.tilt > 65 ? '#ff4d4d' : s.tilt > 35 ? '#ffd25e' : '#8dff7a'; }
  },
  tray({ cool, sel, star }) { if (!root) return; root.querySelectorAll('#xg-tray button').forEach((b, i) => { b.setAttribute('aria-pressed', !star && i == sel); b.lastChild.style.height = (star ? 1 : cool[i]) * 100 + '%'; }); },
  nudge() { const e = $('tray'); e.classList.remove('n'); void e.offsetWidth; e.classList.add('n'); },
  win(score, x) {
    let extra = '', stars = 3; const nm = opts.name ? ', ' + opts.name : '';
    if (score != null) { const b = best(score); stars = Math.max(1, game.state.hp); extra = `${L().score}: ${score} · ${L().best}: ${b}`; SFX.win(); }
    else { stars = x.lost > 4 ? 1 : x.lost > 1 ? 2 : 3; extra = `${L().cats.time}: ${Math.floor(x.time / 60)}:${String(Math.floor(x.time % 60)).padStart(2, '0')} · ${L().cats.lost}: ${Math.max(0, x.lost)}`; }
    show({ m: 'win', stars, nm, extra: () => extra });
  },
  lose(score) { SFX.lose(); show({ m: 'lose', extra: () => score != null ? `${L().score}: ${score}` : '' }); }
};
function best(s) { let b = s; try { b = Math.max(s, +localStorage.getItem('xg-best') || 0); localStorage.setItem('xg-best', b); } catch (e) {} return b; }

/* al terminar, la tarjeta espera un momento: así un toque que iba para un gato no aprieta "Volver" */
let lockT = 0;
const locked = () => performance.now() < lockT;
function show(c) {
  if (c != card) lockT = c.m == 'win' || c.m == 'lose' ? performance.now() + 700 : 0;
  card = c; mode = 'card'; game.release(); const l = L(), T = l[kind], el = $('card'); let h = '';
  const btn = (a, t, ghost) => `<button type="button" data-a="${a}"${ghost ? ' class="g"' : ''}>${esc(t)}</button>`;
  if (c.m == 'intro') {
    const ic = kind == 'trees' ? [SANTA, FOES[0][0], GIFTS.triple] : [HANG[0], KITTY[2].head, TOP];
    h = `<h2>${esc(T.name)}</h2><p>${esc(T.story)}</p><ul>${T.how.map((x, i) => `<li><img alt="" src="${url(ic[kind == 'trees' ? i : i])}"><span>${esc(x)}</span></li>`).join('')}</ul><div class="r">${btn('start', l.start)}${btn('exit', l.exit, 1)}</div>`;
  } else if (c.m == 'pause') h = `<h2>${esc(l.paused)}</h2><div class="r">${btn('resume', l.resume)}${btn('exit', l.exit, 1)}</div>`;
  else {
    const win = c.m == 'win', S0 = tint(STAR, '#3d4590');
    h = `${win ? `<div class="s" role="img" aria-label="${c.stars}/3">${[1, 2, 3].map(i => `<img alt="" src="${url(i <= c.stars ? STAR : S0)}">`).join('')}</div>` : ''}<h2>${esc((win ? T.win : T.lose).replace('{name}', c.nm || ''))}</h2><p>${esc(win ? T.winT : T.loseT)}</p>${c.extra() ? `<p>${esc(c.extra())}</p>` : ''}<div class="r">${!win && kind == 'trees' ? btn('retry', l.retry) : btn('again', l.again)}${btn('exit', l.exit, 1)}</div>`;
  }
  el.innerHTML = `<div>${h}</div>`; el.hidden = false; el.className = (c.m == 'win' ? 'w' : '') + (locked() ? ' k' : ''); el.querySelector('button').focus({ preventScroll: true });
}
function play() { card = null; mode = 'play'; $('card').hidden = true; root.focus({ preventScroll: true }); last = performance.now(); }
function fresh() { parts = []; pops = []; shake = 0; game = (kind == 'trees' ? TreesGame : CatsGame)(L()[kind], ui); $('cv').style.cursor = game.cursor; }
function act(a) {
  if (locked()) return;
  if (a == 'exit') return close();
  if (a == 'again') { fresh(); } if (a == 'retry') { parts = []; pops = []; game.retry(); }
  play();
}
function size() {
  const s = $('stage'), vw = s.clientWidth, vh = s.clientHeight; if (!vw || !vh) return;
  const b = kind == 'trees' ? 180 : 150; if (vw >= vh) { H = b; W = Math.min(rr(b * vw / vh), 480); } else { W = b; H = rr(b * vh / vw); }
  const c = $('cv'); const k = kind == 'cats' ? 2 : 1; c.width = W * k; c.height = H * k; if (game) game.layout(); paint();
}
function paint() { if (!game) return; g = $('cv').getContext('2d'); g.imageSmoothingEnabled = false; g.save(); if (kind == 'cats') g.scale(2, 2); if (shake > 0 && !RM) g.translate(rr((Math.random() - .5) * 5 * shake), rr((Math.random() - .5) * 5 * shake)); game.draw(); drawFx(); g.restore(); }
function frame(now) {
  if (!root) return; const dt = Math.min(.04, (now - last) / 1000); last = now;
  if (mode == 'play') { stepFx(dt); game.step(dt); } if (root) { paint(); raf = requestAnimationFrame(frame); }
}
function labels() {
  const l = L(); root.setAttribute('aria-label', l[kind].name); $('x').setAttribute('aria-label', l.close); $('snd').setAttribute('aria-label', l.sound);
  $('tilt').firstChild.textContent = l.tilt; $('cv').setAttribute('aria-label', l[kind].story);
}
function audio() { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state == 'suspended') ac.resume(); } catch (e) {} }
const pause = () => { if (mode == 'play') show({ m: 'pause' }); };

function open(k, o = {}) {
  if (root) close(true); kind = k == 'cats' ? 'cats' : 'trees'; opts = { lang: 'es', ...o }; if (typeof o.mute == 'boolean') mute = o.mute; prev = document.activeElement;
  if (!document.getElementById('xg-css')) { const s = document.createElement('style'); s.id = 'xg-css'; s.textContent = CSS; document.head.append(s); }
  root = document.createElement('div'); root.id = 'xg'; root.tabIndex = -1; root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true');
  const cats = kind == 'cats';
  root.innerHTML = `<header><span id="xg-hearts" role="img"${cats ? ' hidden' : ''}></span>${cats ? `<img alt="" width="24" height="24" src="${url(HANG[0])}">` : ''}<span id="xg-mid"></span><span id="xg-score"${cats ? ' hidden' : ''}></span><span id="xg-tilt"${cats ? '' : ' hidden'}><span></span><i><b></b></i></span><button class="g" id="xg-snd" type="button" aria-pressed="${!mute}">♪</button><button class="g" id="xg-x" type="button">X</button></header>
<div id="xg-stage"><canvas id="xg-cv" class="xg-cv" role="img"></canvas></div>
<div id="xg-tray"${cats ? '' : ' hidden'}>${HANG.map((c, i) => `<button type="button" data-i="${i}" aria-label="${L().hung} ${i + 1}"><img alt="" src="${url(c)}"><u></u></button>`).join('')}</div><div id="xg-card"></div>`;
  inerted = [...document.body.children].filter(e => !e.inert && !/^(SCRIPT|STYLE)$/.test(e.tagName)); inerted.forEach(e => e.inert = true);
  document.body.append(root); labels();
  const cv = $('cv'), at = e => { const b = cv.getBoundingClientRect(); return [(e.clientX - b.left) * W / b.width, (e.clientY - b.top) * H / b.height]; };
  root.addEventListener('pointerdown', audio, true);
  cv.addEventListener('pointerdown', e => { e.preventDefault(); if (mode != 'play') return; root.focus({ preventScroll: true }); try { cv.setPointerCapture(e.pointerId); } catch (_) {} game.down(...at(e)); });
  cv.addEventListener('pointermove', e => { if (mode == 'play') game.move(...at(e)); });
  for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, () => game.up());
  root.addEventListener('contextmenu', e => e.preventDefault());
  $('card').addEventListener('click', e => { const b = e.target.closest('button'); if (b) act(b.dataset.a); });
  $('tray').addEventListener('click', e => { const b = e.target.closest('button'); if (b && mode == 'play') { game.pick(+b.dataset.i); root.focus({ preventScroll: true }); } });
  $('x').addEventListener('click', () => close());
  $('snd').addEventListener('click', () => { mute = !mute; try { localStorage.setItem('xg-mute', mute ? '1' : '0'); } catch (e) {} $('snd').setAttribute('aria-pressed', !mute); if (mode == 'play') root.focus(); });
  root.addEventListener('keydown', e => { e.stopPropagation(); audio(); if (e.key == 'Escape') { mode == 'play' ? pause() : locked() || close(); return; } if (mode == 'play' && e.target == root && game.key(e.key.length == 1 ? e.key.toLowerCase() : e.key, true)) e.preventDefault(); });
  root.addEventListener('keyup', e => { e.stopPropagation(); if (mode == 'play') game.key(e.key.length == 1 ? e.key.toLowerCase() : e.key, false); });
  document.addEventListener('visibilitychange', hidden); addEventListener('blur', blur);
  game = null; size(); fresh(); ro = new ResizeObserver(size); ro.observe($('stage')); show({ m: 'intro' }); last = performance.now(); raf = requestAnimationFrame(frame);
}
const hidden = () => { if (document.hidden) pause(); }, blur = () => { if (game) game.release(); };
function close(quiet) {
  if (!root) return; cancelAnimationFrame(raf); ro.disconnect(); document.removeEventListener('visibilitychange', hidden); removeEventListener('blur', blur);
  root.remove(); root = null; game = null; mode = 'card'; inerted.forEach(e => e.inert = false); if (prev && prev.focus) prev.focus({ preventScroll: true });
  if (quiet !== true && opts.onClose) opts.onClose();
}
/* cambia de idioma con un juego abierto */
function setLang(l) { opts.lang = l; if (root) { labels(); game.relabel(L()[kind]); if (card) show(card); } }

window.XmasGames = { open, close, setLang, names: l => ({ trees: TXT[l].trees.name, cats: TXT[l].cats.name }), get game() { return game; }, art: { sprite, canvas, on, outline, el, R, line, wood, put, hash, rng, HANG, KITTY, TOP, PORTRAIT, GIFTS, SNOWY, bigTree, SANTA, DEER, FOES, CAT_SIT, CAT_HEAD, ORN, STAR, GREENS } };
})();
