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
    start: 'Jugar', again: 'Otra vez', retry: 'Seguir desde aquí', exit: 'Volver', close: 'Cerrar', sound: 'Sonido', paused: 'Pausa', resume: 'Continuar',
    lives: 'Vidas', score: 'Puntos', best: 'Récord', wave: 'Ronda', tilt: 'Equilibrio', hung: 'Adornos',
    trees: {
      name: 'Santa y los arbolitos',
      story: 'Unos arbolitos traviesos se robaron los regalos. ¡Recupéralos con la varita de Santa!',
      how: ['Desliza el dedo o mueve el ratón para volar. Mantén presionado para disparar.', 'Con teclado: flechas y barra espaciadora.', 'Esquiva las esferas y atrapa los regalos que caen: traen sorpresas.'],
      waves: ['Ronda 1', 'Ronda 2', '¡El Gran Abeto!'], triple: '¡Disparo triple!', heart: '¡Una vida!', pts: '+50',
      win: '¡Regalos a salvo{name}!', winT: 'Los arbolitos prometieron portarse bien.', lose: '¡Uy, qué porrazo!', loseT: 'Los renos ya se sacudieron la nieve. ¿Lo intentamos de nuevo?'
    },
    cats: {
      name: 'Gatos al ataque',
      story: 'Decora el arbolito antes de que los gatos te roben los adornos... ¡o lo tumben!',
      how: ['Elige un adorno abajo y toca un punto brillante del árbol.', 'Toca a los gatos para espantarlos. Si uno huye con un adorno, tócalo y lo suelta.', 'Con teclado: flechas y Enter para colgar, barra espaciadora para espantar.'],
      star: '¡Ahora la estrella!', shoo: ['¡Miau!', '¡Fsss!', '¡Mrrp!'], back: '¡Recuperado!', stolen: '¡Se lo llevó!', careful: '¡Se cae!',
      win: '¡Qué lindo quedó{name}!', winT: 'Hasta los gatos se quedaron mirándolo.', lose: '¡Árbol al suelo!', loseT: 'Los gatos dicen que ellos no fueron.', time: 'Tiempo', lost: 'Adornos robados'
    }
  },
  en: {
    start: 'Play', again: 'Play again', retry: 'Continue from here', exit: 'Go back', close: 'Close', sound: 'Sound', paused: 'Paused', resume: 'Resume',
    lives: 'Lives', score: 'Score', best: 'Best', wave: 'Round', tilt: 'Balance', hung: 'Ornaments',
    trees: {
      name: 'Santa vs. the little trees',
      story: "Some naughty little trees stole the presents. Win them back with Santa's wand!",
      how: ['Slide your finger or move the mouse to fly. Press and hold to shoot.', 'On a keyboard: arrow keys and space bar.', 'Dodge the baubles and catch the falling gifts: they hold surprises.'],
      waves: ['Round 1', 'Round 2', 'The Great Fir!'], triple: 'Triple shot!', heart: 'Extra life!', pts: '+50',
      win: 'Presents saved{name}!', winT: 'The little trees promised to behave.', lose: 'Ouch, what a bump!', loseT: 'The reindeer have shaken off the snow. Shall we try again?'
    },
    cats: {
      name: 'Cats on the attack',
      story: 'Decorate the tree before the cats steal your ornaments... or knock it over!',
      how: ['Pick an ornament below, then tap a glowing spot on the tree.', 'Tap the cats to shoo them. If one runs off with an ornament, tap it to get it back.', 'On a keyboard: arrows and Enter to hang, space bar to shoo.'],
      star: 'Now the star!', shoo: ['Meow!', 'Hiss!', 'Mrrp!'], back: 'Got it back!', stolen: 'Stolen!', careful: "It's falling!",
      win: 'It looks beautiful{name}!', winT: 'Even the cats stopped to stare.', lose: 'Tree down!', loseT: 'The cats say it was not them.', time: 'Time', lost: 'Ornaments stolen'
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
const on = (c, fn) => { const old = g; g = c.getContext('2d'); g.imageSmoothingEnabled = false; fn(); g = old; return c; };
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
  hang: () => tune([1047, 1568], .05), shoo: () => beep(880, 330, .18, 'triangle', .1), steal: () => beep(500, 200, .3), fall: () => beep(300, 40, .8, 'sawtooth', .07),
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
  let t = 0, x, tx, hp = 3, score = 0, wave = 0, foes = [], fx = 0, fy = 0, dir = 1, cols = 5, shots = [], bombs = [], gifts = [], cd = 0, fireT = 1.5, inv = 0, triple = 0, boss = null, gap = 0, over = 0, bg, held = false, keys = {};
  const py = () => H - 45, sp = () => Math.min(27, W * .8 / cols), fw = () => (cols - 1) * sp() + 15;
  const boSpr = [], foePos = f => [fx + f.c * sp() + (f.r % 2 ? 3 : 0), fy + f.r * 22 + Math.abs(Math.sin(t * 5 + f.c)) * -1.5];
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
    shots = []; bombs = []; foes = []; boss = null; dir = 1; fy = 12; fireT = 2;
    cols = W > 240 ? clamp(Math.floor(W * .6 / 27), 6, 10) : 5;
    pop(T.waves[wave], W / 2, H * .5, '#ffd25e', 1.8); gap = 1.2;
    if (wave == 2) { boss = { hp: 28, max: 28, x: W / 2, y: -70, hit: 0, ph: 0, ghost: 28 }; }
    else { const rows = wave ? 4 : 3; for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) foes.push({ r, c, k: (rows - 1 - r + wave) % 3 }); fx = (W - fw()) / 2; }
    hud();
  }
  function hud() { ui.hud({ hearts: hp, mid: `${TXT[ui.lang()].wave} ${wave + 1}/3`, score }); }
  function hurt() { if (inv > 0 || over) return; hp--; inv = 1.8; shake = 1; SFX.hurt(); burst(x, py() + 5, ['#ff4d4d', '#fff', '#ffd25e'], 20); if (hp <= 0) over = 1.1; hud(); }
  function drop(px, y, force) { if (!force && Math.random() > .2) return; const z = Math.random(); gifts.push({ x: px, y, k: hp < 3 && z < .3 ? 'heart' : z < .62 ? 'triple' : 'pts' }); }
  function step(dt) {
    t += dt; cd -= dt; inv -= dt; triple -= dt; gap -= dt;
    if (over) { over -= dt; if (over <= 0) { over = 0; hp > 0 ? ui.win(score) : ui.lose(score); } return; }
    if (keys.l) tx = x - 150 * dt * 1.6; if (keys.r) tx = x + 150 * dt * 1.6; tx = clamp(tx, 8, W - 8);
    x += clamp(tx - x, -230 * dt, 230 * dt);
    if ((held || keys.f) && cd <= 0) { cd = .3; SFX.shot(); shots.push({ x, y: py() - 6, vx: 0 }); if (triple > 0) shots.push({ x, y: py() - 4, vx: -38 }, { x, y: py() - 4, vx: 38 }); }
    for (const s of shots) { s.y -= 200 * dt; s.x += s.vx * dt; }
    for (const b of bombs) { b.y += b.vy * dt; b.x += (b.vx || 0) * dt; if (Math.abs(b.x - x + 5) < 11 && b.y > py() - 1 && b.y < py() + 17) { if (inv <= 0) { b.y = H + 99; hurt(); } } }
    for (const p of gifts) { p.y += 42 * dt; if (Math.abs(p.x - x) < 21 && p.y > py() - 4 && p.y < H - 12) { p.got = 1; SFX.gift(); burst(p.x, p.y, ['#ffd25e', '#fff'], 10); if (p.k == 'heart') hp = Math.min(3, hp + 1); if (p.k == 'triple') triple = 7; score += p.k == 'pts' ? 50 : 20; pop(T[p.k], x, py() - 18, '#ffd25e'); hud(); } }
    gifts = gifts.filter(p => !p.got && p.y < H);
    if (gap <= 0) {
      if (foes.length) {
        const live = foes.length / (cols * (wave ? 4 : 3)); fx += dir * dt * (13 + wave * 6 + (1 - live) * 26) * clamp(W / 220, 1, 2);
        let a = 1e9, b = -1e9, low = 0; for (const f of foes) { const [px, y] = foePos(f); a = Math.min(a, px); b = Math.max(b, px + 15); low = Math.max(low, y + 17); }
        if ((dir > 0 && b > W - 3) || (dir < 0 && a < 3)) { dir *= -1; fy += H > W ? 8 : 6; }
        if (low > py() - 4) { fy = 12; hurt(); }
        fireT -= dt; if (fireT <= 0) { fireT = (wave ? .95 : 1.35) * (.6 + Math.random() * .8); const f = foes[Math.random() * foes.length | 0], [px, y] = foePos(f); bombs.push({ x: px + 7, y: y + 14, vy: 58 + wave * 12, k: f.k }); }
      }
      if (boss) {
        const e = boss.hp / boss.max; boss.y += (27 - boss.y) * Math.min(1, dt * 1.6); boss.ph += dt * (.7 + (1 - e) * .5); /* la fase se acumula: cambiar la velocidad no lo hace saltar */ boss.x = W / 2 + Math.sin(boss.ph) * (W / 2 - 34); boss.ghost += (boss.hp - boss.ghost) * Math.min(1, dt * 3); boss.hit -= dt;
        fireT -= dt; if (fireT <= 0) { fireT = 1 + e * .8; for (const v of [-26, 0, 26]) bombs.push({ x: boss.x + v * .5, y: boss.y + 60, vx: v, vy: 66, k: rr(v / 26) + 1 }); }
      }
    }
    for (const s of shots) {
      for (const f of foes) { const [px, y] = foePos(f); if (!f.dead && s.x > px - 1 && s.x < px + 16 && s.y > y && s.y < y + 16) { f.dead = 1; s.y = -9; score += 10; SFX.pop(); burst(px + 7, y + 8, [TP[f.k].L, TP[f.k].m, '#ffd25e', '#fff']); drop(px + 7, y + 8); hud(); break; } }
      if (boss && s.y > boss.y && s.y < boss.y + 56 && Math.abs(s.x - boss.x) < 4 + (s.y - boss.y) * .42) {
        s.y = -9; boss.hp--; boss.hit = .08; score += 5; SFX.pop(); burst(s.x, boss.y + 45, ['#6cc02c', '#ffd25e'], 5); if (boss.hp % 8 == 0 && boss.hp) drop(boss.x, boss.y + 50, true); hud();
        if (boss.hp <= 0) { score += 200 + hp * 100; for (let i = 0; i < 6; i++) burst(boss.x + (Math.random() - .5) * 44, boss.y + 10 + Math.random() * 45, [...LIGHTS, '#fff'], 16, 95); shake = 1; boss = null; over = 1.6; inv = 9; bombs = []; hud(); break; }
      }
    }
    foes = foes.filter(f => !f.dead); shots = shots.filter(s => s.y > -8); bombs = bombs.filter(b => b.y < H - 8);
    if (!foes.length && !boss && !over && wave < 2) { wave++; score += 50; startWave(); }
  }
  function draw() {
    g.drawImage(bg, 0, 0);
    const r = rng(3); for (let i = 0; i < W * H / 900; i++) { const v = 3 + r() * 9, a = ((r() * W - (RM ? 0 : t * v)) % W + W) % W, b = r() * H * .82; g.globalAlpha = .35 + .65 * Math.abs(Math.sin(t * 1.4 + i)); R(a, b, 1, 1, i % 6 ? '#cfe0ff' : '#ffe9a0'); } g.globalAlpha = 1;
    for (const p of gifts) { g.globalAlpha = .25; R(p.x - 3, p.y - 17, 7, 13, '#8fe0ff'); g.globalAlpha = 1; put(GIFTS[p.k], p.x - 4, p.y - 4); }
    for (const f of foes) { const [px, y] = foePos(f); put(FOES[f.k][(t * 3 + f.c | 0) % 2], px, y); }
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
    get state() { return { hp, score, wave, foes, boss, x, bombs, foePos }; }
  };
}

/* =====================================================================
   2. DECORA EL ARBOLITO (CON GATOS)
   ===================================================================== */
const SPOTS = [[0, .2], [-.42, .35], [.4, .34], [-.62, .51], [0, .48], [.6, .5], [-.72, .67], [-.24, .65], [.27, .66], [.74, .68], [-.76, .84], [-.38, .83], [.03, .82], [.42, .84], [.78, .85]];
function CatsGame(T, ui) {
  let t = 0, slots = SPOTS.map(([a, b]) => ({ a, b, o: -1, by: null })), star = 0, sel = 0, cool = ORN.map(() => 0), cats = [], next = 3, tilt = 0, side = 1, lost = 0, fell = 0, won = 0, cur = 0, kb = false, warn = 0, bg, tree, th, half, bx, by, last = '';
  const COOL = 7;
  const lean = () => fell ? 0 : (tilt / 100) ** 1.3 * .34 * side + (tilt > 4 ? Math.sin(t * 7) * .025 * tilt / 100 : 0);
  const at = (a, b) => { const y = by - th + b * th, w = half * Math.pow(Math.max(.02, b), .85); return [bx + a * w + lean() * (by - y), y]; };
  const topPos = () => at(0, .01);
  function layout() {
    const floor = H - Math.max(22, rr(H * .13)); th = rr(Math.min(floor - 8, W * 1.08)); half = rr(th * .43); bx = rr(W / 2); by = floor + 8; tree = bigTree(th, half, GREENS);
    bg = on(canvas(W, H), () => {
      R(0, 0, W, floor, '#6b3828'); for (let x = 0; x < W; x += 9) { R(x, 0, 1, floor, '#4a2419'); R(x + 1, 0, 1, floor, '#7e4632'); }
      const cy = rr(by - th * .56), rad = rr(Math.min(W * .47, th * .55, cy + 6)), r = rng(5);
      disc(bx, cy, rad + 5, '#2e170f'); disc(bx, cy, rad + 4, '#a8683c'); disc(bx, cy, rad + 2, '#7a4526'); disc(bx, cy, rad, '#b8eeff');
      const inW = (x, y) => (x - bx) ** 2 + (y - cy) ** 2 < rad * rad - 2;
      for (let x = bx - rad; x < bx + rad; x++) for (let y = cy - rad; y < cy + rad; y++) { if (!inW(x, y)) continue; const X = (x - bx) / rad, Y = (y - cy) / rad, qx = Math.floor(x / 5), w = k => Math.abs(Math.sin(qx * k + k * 9)) * .24; if (Y > .55 - w(.33) - X * .1) R(x, y, 1, 1, '#3d9bf5'); else if (Y > .2 - w(.27) + X * .15) R(x, y, 1, 1, '#62b8ff'); else if (Y > -.3 - w(.21) + X * .3) R(x, y, 1, 1, '#8fd5ff'); }
      for (let i = 0; i < 34; i++) { const x = bx + (r() * 2 - 1) * rad, y = cy + (r() * 2 - 1) * rad, big = i < 7; if (!inW(x - 4, y - 4) || !inW(x + 4, y + 4)) continue; R(x, y, 1, 1, '#fff'); if (big) for (const [a, b] of [[0, 2], [2, 0], [0, -2], [-2, 0], [1, 1], [-1, -1], [1, -1], [-1, 1], [0, 3], [3, 0], [0, -3], [-3, 0]]) R(x + a, y + b, 1, 1, '#f4fbff'); }
      R(0, floor, W, H - floor, '#a8683c'); for (let y = floor + 5, i = 0; y < H; y += 6, i++) { R(0, y, W, 1, '#8a5230'); for (let x = (i % 2) * 22 + 9; x < W; x += 44) R(x, y - 5, 1, 5, '#8a5230'); } R(0, floor - 4, W, 4, '#4a2419'); R(0, floor - 4, W, 1, '#8a5230');
      for (let y = -8; y <= 8; y++) { const w = Math.min(W * .47, half * 1.25) * Math.sqrt(1 - (y / 8.5) ** 2); R(bx - w, by + y, w * 2, 1, Math.abs(y) > 6 ? '#ffd25e' : Math.abs(y) > 4 ? '#f4efe2' : '#b8322c'); }
      if (W > 215) {
        const lx = rr((bx - rad) / 2 - 2), rx = W - lx, fw = Math.min(44, lx * 1.6);
        R(lx - fw / 2, floor - 50, fw, 50, '#8d8780'); for (let y = 0; y < 50; y += 7) for (let x = 0; x < fw; x += 11) R(lx - fw / 2 + x + (y % 2 ? 5 : 0), floor - 50 + y, Math.min(10, fw - x - (y % 2 ? 5 : 0)), 6, ['#a29b92', '#968f88', '#b0a99f'][(x + y * 3) % 3]); R(lx - fw / 2 - 4, floor - 54, fw + 8, 5, '#4a2614'); R(lx - fw / 2 - 4, floor - 54, fw + 8, 1, '#8a5230'); R(lx - fw / 2 + 8, floor - 28, fw - 16, 28, '#1a0d0a');
        [-.3, 0, .3].forEach((k, i) => { const x = lx + fw * k; R(x - 2, floor - 49, 5, 2, '#fff8ea'); R(x - 1, floor - 47, 4, 7, i % 2 ? '#2f7d5a' : '#e0352c'); R(x - 3, floor - 42, 6, 3, i % 2 ? '#2f7d5a' : '#e0352c'); });
        const sw = Math.min(36, lx * 1.4), sh = 74; R(rx - sw / 2 - 2, floor - sh, sw + 4, sh, '#3e1f12'); R(rx - sw / 2, floor - sh + 2, sw, sh - 4, '#24110a'); for (let i = 0; i < 4; i++) { const y = floor - 3 - i * 18; R(rx - sw / 2, y, sw, 2, '#6b3a22'); let x = rx - sw / 2 + 1; while (x < rx + sw / 2 - 4) { const w = 2 + (r() * 3 | 0), h = 8 + r() * 6; if (r() > .15) R(x, y - h, w, h, ['#e0352c', '#2f9a62', '#3b6fd4', '#ffd25e', '#8e4fae', '#f4efe2'][r() * 6 | 0]); x += w; } }
      }
    });
  }
  const hung = () => slots.filter(s => s.o >= 0).length;
  function hud() { const h = `${hung()}/${slots.length}`; ui.hud({ mid: h, tilt }); ui.tray({ cool: cool.map(c => c / COOL), sel, star: star == 1 }); }
  function autoSel() { if (cool[sel] <= 0) return; let b = sel; for (let i = 1; i <= 5; i++) if (cool[(sel + i) % 5] <= 0) { b = (sel + i) % 5; break; } sel = b; }
  function spawn() {
    const free = slots.filter(s => s.o >= 0 && !s.by), climbers = cats.filter(c => c.k == 'climb' && c.m != 'flee').length;
    if (free.length && (Math.random() < .6 || climbers > 1)) { const s = free[Math.random() * free.length | 0], c = { k: 'thief', s, m: 'peek', t: 0, d: s.a > 0 ? 1 : -1, wait: Math.max(1.7, 2.9 - hung() * .07) }; s.by = c; cats.push(c); }
    else { const d = Math.random() < .5 ? -1 : 1; if (climbers && cats.some(c => c.k == 'climb' && c.d == d && c.m != 'flee')) return; cats.push({ k: 'climb', d, m: 'run', x: d < 0 ? -14 : W + 14, y: by + 4, t: 0, b: .5 + Math.random() * .2 }); }
  }
  const catPos = c => {
    if (c.k == 'thief' && c.m == 'peek') { const [x, y] = at(c.s.a, c.s.b); return [x, y - 9]; }
    if (c.m == 'cling') { const [x, y] = at(c.d * 1.02, c.b); return [x, y - 2]; }
    return [c.x, c.y - 5];
  };
  function shoo(c) {
    const [x, y] = catPos(c); SFX.shoo(); pop(T.shoo[Math.random() * 3 | 0], x, y - 12); burst(x, y, ['#fff', '#8fd5ff', '#ffd25e'], 8, 45);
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
    t += dt; warn -= dt; for (let i = 0; i < 5; i++) cool[i] = Math.max(0, cool[i] - dt); for (const s of slots) if (s.pop > 0) s.pop -= dt;
    if (star != 1) autoSel();
    if (fell) { fell += dt; if (fell > 2.3) { fell = -1; ui.lose(); fell = 9; } }
    if (won) { won -= dt; if (Math.random() < dt * 9) burst(bx + (Math.random() - .5) * half * 2, by - Math.random() * th, LIGHTS, 6, 50); if (won <= 0) { won = 1e9; ui.win(null, { time: t, lost }); } }
    if (!fell && !won) { next -= dt; if (next <= 0) { const n = hung(), act = cats.filter(c => c.m != 'flee').length; if (act < (n < 5 ? 1 : n < 11 ? 2 : 3)) spawn(); next = Math.max(1.1, 2.9 - n * .11) * (.75 + Math.random() * .5); } }
    let pull = 0, w = 0;
    for (const c of cats) {
      c.t += dt;
      if (c.m == 'run') { const goal = bx + c.d * half * .92; c.x += -c.d * 62 * dt; if ((c.x - goal) * c.d < 0) { c.m = 'jump'; c.t = 0; c.x0 = c.x; } }
      else if (c.m == 'jump') { const k = Math.min(1, c.t / .45), [x, y] = at(c.d * 1.02, c.b); c.x = c.x0 + (x - c.x0) * k; c.y = by + 4 + (y - by - 4) * k - Math.sin(k * Math.PI) * 14; if (k >= 1) { c.m = 'cling'; c.t = 0; } }
      else if (c.m == 'cling') { pull += c.d; w++; }
      else if (c.m == 'peek' && c.t > c.wait && !fell) { const [x, y] = catPos(c); c.o = c.s.o; c.s.o = -1; if (star == 1) star = 0; lost++; c.m = 'flee'; c.x = x; c.y = y + 5; c.vy = -60; SFX.steal(); pop(T.stolen, x, y - 10, '#ff9a8a'); hud(); }
      else if (c.m == 'flee') { if (c.y < by + 4 || c.vy < 0) { c.vy += 260 * dt; c.y = Math.min(by + 4, c.y + c.vy * dt); c.x += c.d * 25 * dt; } else c.x += c.d * (c.o != null ? 52 : 95) * dt; if (c.x < -16 || c.x > W + 16) { c.gone = 1; if (c.s && c.s.by == c) c.s.by = null; } }
    }
    cats = cats.filter(c => !c.gone);
    if (!fell && !won) {
      if (w) { if (pull) { const d = Math.sign(pull); if (tilt < 8) side = d; } tilt += dt * (w > 1 ? 22 : 13); } else tilt -= dt * 14;
      tilt = clamp(tilt, 0, 100); if (tilt > 65 && warn <= 0) { warn = 1.6; pop(T.careful, bx, by - th * .5, '#ff9a8a'); beep(300, 260, .12); }
      if (tilt >= 100) { fell = .01; SFX.fall(); shake = 1; for (const c of cats) { const [x, y] = catPos(c); c.x = x; c.y = y + 5; c.vy = -60; c.m = 'flee'; } }
    }
    const h = hung() + '|' + rr(tilt / 3) + '|' + cool.map(c => Math.ceil(c * 6)).join() + sel + star; if (h != last) { last = h; hud(); }
  }
  function ornament(s, x, y) { const wob = s.by && s.by.m == 'peek' && s.by.t > .5 ? Math.sin(t * 22) * 1.5 : 0, z = s.pop > 0 ? -2 : 0; put(ORN[s.o], x - 4 + wob, y - 3 + z); }
  function draw() {
    g.drawImage(bg, 0, 0);
    if (W > 215) { const lx = rr((bx - Math.min(W * .47, th * .55)) / 2 - 2), fw = Math.min(44, lx * 1.6) - 18, f = by - 9; glow(lx, f - 6, 16, '#ff8a2a', .2); for (let i = 0; i < fw; i++) { const k = i / fw, h = Math.sin(k * Math.PI) * (12 + 5 * Math.sin(i * 1.7 + t * 9)); R(lx - fw / 2 + i, f - h, 1, h, '#ff5a1f'); R(lx - fw / 2 + i, f - h * .65, 1, h * .65, '#ff9a2e'); R(lx - fw / 2 + i, f - h * .35, 1, h * .35, '#ffd45a'); } }
    for (let x = 0, i = 0; x < W; x += 4, i++) { const y = 2 + Math.abs(Math.sin(x / W * Math.PI * Math.max(3, rr(W / 50)))) * 7; R(x, y, 4, 2, '#1f5a32'); if (i % 2) { g.globalAlpha = .55 + .45 * Math.sin(t * 2.4 + i); R(x + 1, y + 2, 2, 2, LIGHTS[(i >> 1) % 5]); g.globalAlpha = 1; } }
    for (const c of cats) if (c.m == 'cling' || c.m == 'jump') continue; else if (c.m != 'peek' && c.y < by - 3) drawRun(c);
    const k = lean(), a = fell ? (.32 + Math.min(1, fell / .7) ** 2 * 1.1) * side : 0;
    if (a) { g.save(); g.translate(bx, by); g.rotate(a); g.translate(-bx, -by); }
    g.globalAlpha = .3; R(bx - half * .5, by - 1, half, 3, '#2a0f0a'); g.globalAlpha = 1;
    const x0 = bx - (tree.width >> 1), y0 = by - th; if (Math.abs(k) < .003 || a) g.drawImage(tree, x0, y0); else for (let y = 0; y < th; y++) g.drawImage(tree, 0, y, tree.width, 1, x0 + rr(k * (th - y)), y0 + y, tree.width, 1);
    R(bx - 9, by - 5, 19, 9, '#b8322c'); R(bx - 10, by - 6, 21, 3, '#e0604a'); R(bx + 5, by - 3, 5, 7, '#8a1f24'); R(bx - 9, by - 1, 19, 2, '#ffd25e');
    const lit = star == 2;
    for (let i = 0; i < 46; i++) { const b = .12 + hash(i, 3) * .8, [x, y] = at((hash(i, 8) * 2 - 1) * .86, b); g.globalAlpha = lit ? .6 + .4 * Math.sin(t * 6 + i) : .55; R(x, y, lit ? 2 : 1, lit ? 2 : 1, lit ? LIGHTS[(i + (t * 4 | 0)) % 5] : '#ffe08a'); } g.globalAlpha = 1;
    slots.forEach((s, i) => { const [x, y] = at(s.a, s.b); if (s.o >= 0) ornament(s, x, y); else if (star != 2 && !fell) { const p = 2.5 + Math.sin(t * 4 + i) * .8; disc(x, y, p + 1.5, '#fff6c0', .3); disc(x, y, 2, '#fff6c0', .9); R(x, y, 1, 1, '#e8902a'); } if (kb && i == cur && star != 1 && !fell) { for (const [p, q] of [[-7, -7], [4, -7], [-7, 6], [4, 6]]) R(x + p, y + q, 4, 1, '#fff'); for (const [p, q] of [[-7, -7], [7, -7], [-7, 3], [7, 3]]) R(x + p, y + q, 1, 4, '#fff'); } });
    { const [x, y] = topPos(); if (star == 2) { glow(x, y - 3, 17, '#ffd25e', .45); put(STAR, x - 6, y - 9); } else if (star == 1 && !fell) { g.globalAlpha = .5 + .4 * Math.sin(t * 7); disc(x, y - 2, 9, '#fff6c0', g.globalAlpha * .6); g.globalAlpha = .5 + .4 * Math.sin(t * 7); put(STAR, x - 6, y - 9); g.globalAlpha = 1; } }
    if (a) g.restore();
    for (const c of cats) {
      if (c.m == 'peek') { const [x, y] = catPos(c), up = Math.min(1, c.t / .35), h = rr(12 * up); g.drawImage(CAT_HEAD, 0, 0, 15, h, rr(x - 7), rr(y + 4 - h), 15, h); if (up >= 1) { const bat = c.t > .7 && (t * 7 | 0) % 2 ? 2 : 0; put(PAW, x + (c.d > 0 ? -6 : 2) , y + 4 + bat); } if (c.wait - c.t < .8 && (t * 10 | 0) % 2) { R(x + 9, y - 10, 2, 5, '#ff4d4d'); R(x + 9, y - 4, 2, 2, '#ff4d4d'); } }
      else if (c.m == 'cling') { const [x, y] = catPos(c), sw = rr(Math.sin(t * 7)); g.save(); if (c.d < 0) { g.translate(rr(x) * 2, 0); g.scale(-1, 1); } put(CAT_SIT, x - 6, y - 12 + sw); g.restore(); }
      else if (c.y >= by - 3 || c.m == 'jump') drawRun(c);
    }
  }
  function drawRun(c) { const d = c.m == 'flee' ? c.d : -c.d, f = (c.t * 9 | 0) % 2; g.globalAlpha = .25; if (c.y > by) R(c.x - 9, c.y, 18, 2, '#2a0f0a'); g.globalAlpha = 1; put(CAT_RUN[f][d > 0 ? 0 : 1], c.x - 11, c.y - 11); if (c.o != null) put(ORN[c.o], c.x + (d > 0 ? 8 : -16), c.y - 7); }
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
      if (/^[1-5]$/.test(k)) { this.pick(k - 1); return true; }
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
#xg header{display:flex;align-items:center;gap:10px;padding:max(6px,env(safe-area-inset-top)) 10px 6px;background:#121638;border-bottom:3px solid #1c2250;font:12px/1.3 "Press Start 2P",monospace}
#xg img{image-rendering:pixelated;display:block}
#xg-hearts{display:flex;gap:4px}#xg-hearts img{width:22px;height:20px}
#xg-mid{white-space:nowrap}#xg-score{color:#ffd25e;margin-left:auto;font-variant-numeric:tabular-nums}
#xg-tilt{flex:1;max-width:220px;display:flex;align-items:center;gap:8px;margin-left:auto;font:20px/1 "VT323",monospace}
#xg-tilt i{flex:1;height:16px;border:3px solid #f4efe2;background:#070a1f}#xg-tilt b{display:block;height:100%;width:100%;background:#8dff7a}
#xg-stage{position:relative;overflow:hidden}
#xg canvas.xg-cv{position:absolute;inset:0;width:100%;height:100%;image-rendering:pixelated;touch-action:none}
#xg button{font:12px/1.2 "Press Start 2P",monospace;color:#fff;background:#d8443a;border:0;min-height:44px;min-width:44px;padding:0 14px;cursor:pointer;box-shadow:inset -3px -3px 0 #8f2421,inset 3px 3px 0 #ef6b5f;touch-action:manipulation}
#xg button:active{transform:translateY(2px)}#xg button:focus-visible{outline:3px solid #ffd25e;outline-offset:2px}
#xg button.g{background:transparent;box-shadow:none;border:3px solid #f4efe2;padding:0 10px}
#xg-snd[aria-pressed=false]{opacity:.5;text-decoration:line-through}
#xg-tray{display:flex;justify-content:center;gap:8px;padding:8px 10px max(8px,env(safe-area-inset-bottom));background:#121638;border-top:3px solid #1c2250}
#xg-tray button{position:relative;width:60px;height:56px;padding:0;display:grid;place-items:center;background:#262c5e;box-shadow:none;border:3px solid #3d4590;overflow:hidden}
#xg-tray button[aria-pressed=true]{border-color:#ffd25e;background:#3d4590}#xg-tray img{width:32px;height:32px}
#xg-tray u{position:absolute;inset:auto 0 0;height:0;background:#070a1fcc}
#xg-tray.n{animation:xgn .25s}@keyframes xgn{25%{transform:translateX(-5px)}75%{transform:translateX(5px)}}
#xg-card{position:absolute;inset:0;display:grid;place-items:center;padding:12px;background:#070a1fb0;overflow:auto}
#xg-card.w{place-items:end center;background:none}#xg-card>div{width:min(520px,100%);background:#121638;border:3px solid #f4efe2;box-shadow:0 0 0 3px #070a1f,5px 5px 0 3px #000;padding:18px 18px 16px}
#xg-card h2{margin:0 0 12px;font:clamp(15px,4.4vw,21px)/1.4 "Press Start 2P",monospace;color:#ffd25e;text-wrap:balance}
#xg-card p{margin:0 0 10px}#xg-card ul{margin:0 0 14px;padding:0;list-style:none;display:grid;gap:8px}
#xg-card li{display:grid;grid-template-columns:32px minmax(0,1fr);gap:12px;align-items:center;font-size:20px;line-height:1.15}#xg-card li img{width:32px;height:32px;object-fit:contain;background:#3d6fb5;outline:3px solid #3d6fb5}
#xg-card .s{display:flex;gap:8px;margin:0 0 12px}#xg-card .s img{width:39px;height:36px}
#xg-card .r{display:flex;flex-wrap:wrap;gap:10px}
@media(max-width:420px){#xg header{gap:7px;font-size:11px}}
@media(max-height:460px){#xg-card>div{padding:12px 16px;width:min(680px,100%)}#xg-card h2{margin-bottom:6px}#xg-card ul{gap:3px;margin-bottom:8px}#xg-card p{margin-bottom:6px}#xg-tray{padding-block:4px}#xg-tray button{height:46px}}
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

function show(c) {
  card = c; mode = 'card'; game.release(); const l = L(), T = l[kind], el = $('card'); let h = '';
  const btn = (a, t, ghost) => `<button type="button" data-a="${a}"${ghost ? ' class="g"' : ''}>${esc(t)}</button>`;
  if (c.m == 'intro') {
    const ic = kind == 'trees' ? [SANTA, FOES[0][0], GIFTS.triple] : [ORN[0], CAT_HEAD, STAR];
    h = `<h2>${esc(T.name)}</h2><p>${esc(T.story)}</p><ul>${T.how.map((x, i) => `<li><img alt="" src="${url(ic[kind == 'trees' ? i : i])}"><span>${esc(x)}</span></li>`).join('')}</ul><div class="r">${btn('start', l.start)}${btn('exit', l.exit, 1)}</div>`;
  } else if (c.m == 'pause') h = `<h2>${esc(l.paused)}</h2><div class="r">${btn('resume', l.resume)}${btn('exit', l.exit, 1)}</div>`;
  else {
    const win = c.m == 'win', S0 = tint(STAR, '#3d4590');
    h = `${win ? `<div class="s" role="img" aria-label="${c.stars}/3">${[1, 2, 3].map(i => `<img alt="" src="${url(i <= c.stars ? STAR : S0)}">`).join('')}</div>` : ''}<h2>${esc((win ? T.win : T.lose).replace('{name}', c.nm || ''))}</h2><p>${esc(win ? T.winT : T.loseT)}</p>${c.extra() ? `<p>${esc(c.extra())}</p>` : ''}<div class="r">${!win && kind == 'trees' ? btn('retry', l.retry) : btn('again', l.again)}${btn('exit', l.exit, 1)}</div>`;
  }
  el.innerHTML = `<div>${h}</div>`; el.hidden = false; el.className = c.m == 'win' ? 'w' : ''; el.querySelector('button').focus({ preventScroll: true });
}
function play() { card = null; mode = 'play'; $('card').hidden = true; root.focus({ preventScroll: true }); last = performance.now(); }
function fresh() { parts = []; pops = []; shake = 0; game = (kind == 'trees' ? TreesGame : CatsGame)(L()[kind], ui); $('cv').style.cursor = game.cursor; }
function act(a) {
  if (a == 'exit') return close();
  if (a == 'again') { fresh(); } if (a == 'retry') { parts = []; pops = []; game.retry(); }
  play();
}
function size() {
  const s = $('stage'), vw = s.clientWidth, vh = s.clientHeight; if (!vw || !vh) return;
  const b = kind == 'trees' ? 180 : 150; if (vw >= vh) { H = b; W = Math.min(rr(b * vw / vh), 480); } else { W = b; H = rr(b * vh / vw); }
  const c = $('cv'); c.width = W; c.height = H; if (game) game.layout(); paint();
}
function paint() { if (!game) return; g = $('cv').getContext('2d'); g.imageSmoothingEnabled = false; g.save(); if (shake > 0 && !RM) g.translate(rr((Math.random() - .5) * 5 * shake), rr((Math.random() - .5) * 5 * shake)); game.draw(); drawFx(); g.restore(); }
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
  root.innerHTML = `<header><span id="xg-hearts" role="img"${cats ? ' hidden' : ''}></span>${cats ? `<img alt="" width="24" height="24" src="${url(ORN[0])}">` : ''}<span id="xg-mid"></span><span id="xg-score"${cats ? ' hidden' : ''}></span><span id="xg-tilt"${cats ? '' : ' hidden'}><span></span><i><b></b></i></span><button class="g" id="xg-snd" type="button" aria-pressed="${!mute}">♪</button><button class="g" id="xg-x" type="button">X</button></header>
<div id="xg-stage"><canvas id="xg-cv" class="xg-cv" role="img"></canvas></div>
<div id="xg-tray"${cats ? '' : ' hidden'}>${ORN.map((c, i) => `<button type="button" data-i="${i}" aria-label="${L().hung} ${i + 1}"><img alt="" src="${url(c)}"><u></u></button>`).join('')}</div><div id="xg-card"></div>`;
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
  root.addEventListener('keydown', e => { e.stopPropagation(); audio(); if (e.key == 'Escape') { mode == 'play' ? pause() : close(); return; } if (mode == 'play' && e.target == root && game.key(e.key.length == 1 ? e.key.toLowerCase() : e.key, true)) e.preventDefault(); });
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

window.XmasGames = { open, close, setLang, names: l => ({ trees: TXT[l].trees.name, cats: TXT[l].cats.name }), get game() { return game; }, art: { sprite, bigTree, SANTA, DEER, FOES, CAT_SIT, CAT_HEAD, ORN, STAR, GREENS } };
})();
