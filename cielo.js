/* Regalo "Tu cielo y el mío": compara hora y temperatura con las de quien regala.
   Uso:  XmasSky.open({lang:'es'|'en', name:'...', host:'Michi', home:'Ciudad, XX', onClose(){}})
   home es "nombre de la ciudad, código de país" (por ejemplo 'Bogota, CO').
   Privacidad: la ciudad escrita se busca en las listas que ya vienen con la página.
   Este módulo no guarda la ciudad ni la envía a ningún sitio. */
(() => {
'use strict';
const TXT = {
  es: { title: 'Tu cielo y el mío', ask: '¿Desde qué ciudad miras el cielo?', ph: 'Escribe tu ciudad', go: 'Comparar', priv: 'Tu ciudad se busca dentro de esta página: no se guarda ni se envía a nadie.',
    homeAsk: 'Ciudad de {h} (solo mientras preparamos el regalo)', none: 'No encuentro esa ciudad. Prueba con una más grande que esté cerca.', loading: 'Mirando el cielo...', fail: 'No se pudo cargar la lista de ciudades. Inténtalo de nuevo.',
    you: 'Tú', guess: '¿Dónde hace más frío ahora mismo?',
    noTS: 'sin pronóstico',
    exit: 'Volver', src: 'Temperatura según el pronóstico de Open-Meteo', near: 'aprox.' },
  en: { title: 'Your sky and mine', ask: 'Which city are you looking at the sky from?', ph: 'Type your city', go: 'Compare', priv: 'Your city is looked up inside this page: it is never saved or sent to anyone.',
    homeAsk: "{h}'s city (only while we prepare the gift)", none: "I can't find that city. Try a bigger one nearby.", loading: 'Looking at the sky...', fail: 'The city list did not load. Please try again.',
    you: 'You', guess: 'Where is it colder right now?',
    noTS: 'no forecast',
    exit: 'Go back', src: 'Temperature from the Open-Meteo forecast', near: 'approx.' }
};
const CSS = `
#xs{position:fixed;inset:0;z-index:50;display:grid;grid-template-rows:auto minmax(0,1fr);background:#070a1f;color:#f4efe2;font:22px/1.25 "VT323",monospace;outline:0}
#xs *{box-sizing:border-box;min-width:0}#xs [hidden]{display:none!important}
#xs header{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:max(6px,env(safe-area-inset-top)) 10px 6px 16px;background:#121638;border-bottom:3px solid #1c2250}
#xs h2{margin:0;font:clamp(13px,3.8vw,18px)/1.4 "Press Start 2P",monospace;color:#ffd25e}
#xs button{font:12px/1.4 "Press Start 2P",monospace;color:#fff;background:#d8443a;border:0;min-height:44px;min-width:44px;padding:6px 14px;cursor:pointer;box-shadow:inset -3px -3px 0 #8f2421,inset 3px 3px 0 #ef6b5f}
#xs button.g{background:transparent;box-shadow:none;border:3px solid #f4efe2}
#xs button:focus-visible,#xs input:focus-visible{outline:3px solid #ffd25e;outline-offset:2px}
#xs-b{overflow:auto;padding:16px max(16px,env(safe-area-inset-right)) max(16px,env(safe-area-inset-bottom)) max(16px,env(safe-area-inset-left));display:grid;align-content:safe center;justify-items:center}
#xs form,#xs-r{width:min(820px,100%,max(360px,112vh))}#xs form{max-width:520px;display:grid;gap:14px;background:#121638;border:3px solid #f4efe2;box-shadow:0 0 0 3px #070a1f,5px 5px 0 3px #000;padding:18px}
#xs label{display:block;margin-bottom:6px}#xs .f{position:relative}
#xs input{width:100%;min-height:48px;font:24px "VT323",monospace;padding:4px 10px;background:#f4efe2;color:#121638;border:3px solid #000;border-radius:0}
#xs ul{position:absolute;left:0;right:0;top:100%;z-index:3;margin:0;padding:0;list-style:none;background:#f4efe2;color:#121638;border:3px solid #000;max-height:230px;overflow:auto}
#xs li{padding:9px 10px;cursor:pointer}#xs li[aria-selected=true],#xs li:hover{background:#ffd25e}
#xs p{margin:0}#xs .n{font-size:20px;color:#c5cdf5}#xs .e{color:#ffb3a8;font-size:20px}
#xs-w{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:clamp(10px,2.5vw,24px)}
#xs .w{background:#121638;border:3px solid #f4efe2;box-shadow:4px 4px 0 #000;text-align:center;padding-bottom:12px}
#xs .w canvas{display:block;width:100%;aspect-ratio:4/3;image-rendering:pixelated;border-bottom:3px solid #f4efe2}
#xs .w b{display:block;margin:10px 6px 0;font:clamp(10px,2.9vw,14px)/1.5 "Press Start 2P",monospace;color:#ffd25e;overflow-wrap:anywhere}
#xs .c{font:clamp(20px,6.4vw,40px)/1.2 "Press Start 2P",monospace;margin:8px 0 2px}
#xs .t{font-size:clamp(24px,6.6vw,34px);line-height:1.1;margin-top:8px;min-height:1.1em}
#xs-q{margin-top:18px;text-align:center;display:grid;gap:10px;justify-items:center}#xs-q strong{font:clamp(13px,3.6vw,17px)/1.5 "Press Start 2P",monospace;color:#ffd25e}
#xs .r{display:flex;flex-wrap:wrap;gap:10px;justify-content:center}
@media(max-height:460px){#xs-r{width:100%}#xs .w{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);align-items:center;padding:0}#xs .w canvas{border-bottom:0;border-right:3px solid #f4efe2}#xs p.n{font-size:18px}#xs-b{padding-block:8px}#xs-q{margin-top:10px;gap:6px}#xs .c{font-size:22px;margin-top:4px}#xs .w b{margin-top:6px}#xs .t{margin-top:2px;font-size:24px}#xs form{gap:8px;padding:12px}}`;

const base = (document.currentScript && document.currentScript.src || '').replace(/[^/]*$/, '');
const fold = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
let cities = null, wxp = null, root = null, opts = {}, tick = 0, prev = null, inerted = [], me = null, home = null, step = 'form', frame = 0;
const T = () => TXT[opts.lang == 'en' ? 'en' : 'es'], $ = s => root.querySelector(s);
const script = f => new Promise((ok, no) => { const s = document.createElement('script'); s.src = base + f; s.onload = ok; s.onerror = no; document.head.append(s); });
async function load() {
  if (cities) return;
  await Promise.all([window.XG_CITIES || script('cielo-ciudades.js'), window.XG_POSTALES || script('cielo-postales.js'), window.XG_WX || script('cielo-clima.js').catch(() => {})]);
  const D = window.XG_CITIES;
  cities = D.c.split('\n').map(r => { const f = r.split('|'); return { n: f[0], es: f[1], cc: f[2], pr: f[3], tz: D.tz[f[4]], lat: +f[5], lng: +f[6], k: fold(f[0]), ke: fold(f[1]) }; });
  if (window.XG_WX) wxp = window.XG_WX.p.split(';').map(x => x.split(',').map(Number));
}
const country = (cc, l) => { try { return new Intl.DisplayNames([l], { type: 'region' }).of(cc); } catch (e) { return cc; } };
const nm = c => opts.lang != 'en' && c.es ? c.es : c.n;
const label = c => [nm(c), c.pr, country(c.cc, opts.lang)].filter((x, i, a) => x && a.indexOf(x) == i).join(', ');
const ALT = { cdmx: 'mexico city', 'mexico df': 'mexico city', nyc: 'new york', munchen: 'munich', koln: 'cologne', wien: 'vienna', praha: 'prague', firenze: 'florence', milano: 'milan', napoli: 'naples', moskva: 'moscow', gothenburg: 'goteborg', kobenhavn: 'copenhagen', 'den haag': 'the hague', kiev: 'kyiv' };
function find(q, n = 6) {
  let [a, ...rest] = q.split(',').map(fold); a = ALT[a] || a; const more = rest.join(' ').trim(); if (!a) return [];
  const out = [[], [], [], []];
  for (const c of cities) {
    if (more && !fold([c.pr, c.cc, country(c.cc, 'es'), country(c.cc, 'en')].join(' ')).includes(more)) continue;
    const r = c.k == a || c.ke == a ? 0 : c.k.startsWith(a) || c.ke.startsWith(a) ? 1 : (' ' + c.k).includes(' ' + a) || (' ' + c.ke).includes(' ' + a) ? 2 : a.length > 3 && (c.co = c.co || fold(country(c.cc, 'es')) + '|' + fold(country(c.cc, 'en'))).split('|').some(x => x.startsWith(a)) ? 3 : -1;
    if (r >= 0) out[r].push(c);
  }
  return out.flat().slice(0, n);
}
/* temperatura del pronóstico incluido, interpolada a este minuto */
function weather(c, now) {
  const X = window.XG_WX; if (!X || !wxp) return null;
  const k = (now / 1000 - X.t0) / X.step; if (k < 0 || k >= X.n - 1) return null;
  let b = -1, bd = 1.1; wxp.forEach((p, i) => { let dl = Math.abs(p[1] - c.lng); if (dl > 180) dl = 360 - dl; const d = Math.hypot(p[0] - c.lat, dl * Math.cos(c.lat * Math.PI / 180)); if (d < bd) { bd = d; b = i; } });
  if (b < 0) return null;
  const at = i => { const v = X.d.charCodeAt(b * X.n + i) - 256; return v < 0 ? null : [(v >> 2) - 70, v & 3]; }, i = Math.floor(k), p = at(i), q = at(i + 1);
  return p && q ? { c: p[0] + (q[0] - p[0]) * (k - i), sky: (k - i < .5 ? p : q)[1], near: bd > .25 } : null;
}
const F = c => c * 9 / 5 + 32, deg = c => `${Math.round(c) || 0} °C / ${Math.round(F(c)) || 0} °F`;
function sun(c, now) {
  const d = now / 864e5 - 10957.5, r = Math.PI / 180, L = (280.46 + .9856474 * d) * r, g = (357.528 + .9856003 * d) * r, lam = L + (1.915 * Math.sin(g) + .02 * Math.sin(2 * g)) * r, ob = 23.439 * r;
  const dec = Math.asin(Math.sin(ob) * Math.sin(lam)), ra = Math.atan2(Math.cos(ob) * Math.sin(lam), Math.cos(lam)), ha = (18.697374558 + 24.06570982441908 * d) * 15 * r + c.lng * r - ra;
  return { el: Math.asin(Math.sin(c.lat * r) * Math.sin(dec) + Math.cos(c.lat * r) * Math.cos(dec) * Math.cos(ha)) / r, ha: Math.atan2(Math.sin(ha), Math.cos(ha)) };
}
const offset = (tz, now) => { const p = {}; for (const x of new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' }).formatToParts(now)) p[x.type] = +x.value; return Math.round((Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) - Math.floor(now / 6e4) * 6e4) / 6e4); };

/* ---------- escena: cielo real de ese momento + postal de la ciudad ----------
   El lienzo mide 256x192. Las postales se dibujan en 128x96 (cada unidad son 2 píxeles) y `finish` les agrega
   contornos, luz, sombra y textura, con el mismo estilo de la cabaña. p.P dibuja directo en píxeles y no se retoca. */
const CW = 256, CH = 192, INK = '#0a0a16';
const hash = (x, y) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const postKey = c => c.k + ',' + c.cc;
const layers = new Map(), grounds = new Map();
/* silueta oscura de 1 px alrededor de lo dibujado */
function ring(src) { const w = src.width, h = src.height, m = mk(w, h), o = mk(w, h), a = m.getContext('2d'), b = o.getContext('2d'); a.drawImage(src, 0, 0); a.globalCompositeOperation = 'source-in'; a.fillStyle = INK; a.fillRect(0, 0, w, h); for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) b.drawImage(m, x, y); b.drawImage(src, 0, 0); return o; }
/* pino con ramas en capas; snow de 0 a 1 */
const firs = new Map();
function firSprite(h, v, snow) {
  const key = h + '|' + v + '|' + snow; let c = firs.get(key); if (c) return c; const w = Math.ceil(h * .8) + 8, raw = mk(w, h + 3), g = raw.getContext('2d'), cx = w >> 1, px = (x, y, f) => { g.fillStyle = f; g.fillRect(x, y + 1, 1, 1); };
  const th = Math.max(2, Math.round(h * .1)), tw = Math.max(2, Math.round(h * .08)), n = Math.max(3, Math.round(h / 7)), bh = h - Math.round(th * .65), tl = bh / n, per = Math.max(4, tl * .75);
  for (let y = h - th; y < h; y++) for (let i = 0; i < tw; i++) px(cx - (tw >> 1) + i, y, i > tw * .6 ? '#2e170f' : '#5a3018');
  for (let y = 0; y < bh; y++) for (let x = 3 - cx; x < cx - 3; x++) {
    const sa = (x + 1000 + v * 3) % per / per, ch = Math.floor((x + 1000 + v * 3) / per), jag = y < tl * .6 ? 0 : Math.abs(sa - .5) * 2 * tl * .34 * (.5 + hash(ch, v + 7)), yy = y + jag, li = Math.min(n - 1, Math.floor(yy / tl)), pos = yy / tl - li;
    const half = Math.max(.7, ((li + 1) * tl + 2) / bh * h * .34 * ((li ? .5 : .12) + (li ? .5 : .88) * pos)), hv = hash(x + v * 97 + 500, y + li * 31 + v * 13), rel = x / half; if (Math.abs(x) > half + (hv - .5) * 1.2 || yy >= bh + tl * .2) continue;
    const se = snow * (.62 + .62 * hash(Math.floor((x + 900) / Math.max(2, per * .55)), li * 7 + v * 3)) - (rel > .45 ? .12 : 0), br = Math.abs((x * (x < 0 ? 1 : -1) * .9 + y * 1.3 + 900) % 5) < 1.1;
    px(cx + x, y, snow && pos < se ? (pos > se - .12 || rel > .42 ? '#a9bcdd' : '#f1f6ff') : pos > .9 ? INK : pos > .74 ? '#0c3a2b' : rel > .38 ? (br ? '#155238' : '#0c3a2b') : br || hv > .88 ? '#2b7a45' : '#1a5e3a');
  }
  c = ring(raw); firs.set(key, c); return c;
}
/* retoque: contornos, bordes con luz, sombra y textura según el material */
function finish(g, keep, cold) {
  const im = g.getImageData(0, 0, CW, CH), d = im.data, N = CW * CH, o = new Uint32Array(d.buffer.slice(0)), on = i => o[i] >>> 24 > 127, put = (i, k, add = 0) => { for (let c = 0; c < 3; c++) d[i * 4 + c] = Math.max(0, Math.min(255, d[i * 4 + c] * k + add)); };
  const lum = i => (o[i] & 255) * .3 + (o[i] >> 8 & 255) * .59 + (o[i] >> 16 & 255) * .11;
  for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++) {
    const i = y * CW + x; if (!on(i) || keep[i] == 1) continue; const c = o[i], at = (a, b) => { const X = x + a, Y = y + b; return X < 0 || X >= CW ? i : Y < 0 ? i : Y >= CH ? i : Y * CW + X; };
    const L = at(-1, 0), R = at(1, 0), U = at(0, -1), D = at(0, 1), thinX = !on(at(-2, 0)) && !on(at(2, 0)), thinY = !on(at(0, -2)) && !on(at(0, 2));
    if (((!on(L) || !on(R)) && !thinX) || ((!on(U) || !on(D)) && !thinY)) { put(i, .3); d[i * 4 + 2] += 12; continue; }
    const r = c & 255, G = c >> 8 & 255, b = c >> 16 & 255, l = lum(i), same = (a, e) => o[at(a, e)] === c, body = same(-1, 0) || same(1, 0) ? same(0, -1) || same(0, 1) : false;
    let edge = 0; for (const q of [L, R, U, D]) if (o[q] !== c && keep[q] != 1 && lum(q) - l > 26) edge = Math.max(edge, lum(q) - l); if (edge && body) { put(i, edge > 60 ? .5 : .72); continue; } if (!body) continue;
    if (!same(0, -1) || !same(-1, 0)) { put(i, 1.12, 8); continue; }
    if (!same(1, 0) || !same(0, 1)) { put(i, .8); continue; } if (!same(3, 0) && (x + y) % 2) { put(i, .86); continue; }
    if (!(same(3, 0) && same(-2, 0)) && !(same(0, 3) && same(0, -2))) continue;
    if (keep[i] == 2 && !(G >= Math.max(r, b) && G - Math.min(r, b) > 22)) { const e = hash((x + y) >> 2, (y >> 1) + (x >> 5)), f = hash((x - y) >> 3, y >> 3); put(i, (e > .8 ? 1.14 : e < .2 ? .84 : 1) * (f > .75 ? .9 : 1)); continue; }
    const n = hash(x, y), mx = Math.max(r, G, b), mn = Math.min(r, G, b), sat = mx - mn;
    if (G >= mx && sat > 22 && b <= r + 30) { const e = hash((x + (y >> 1) * 3) >> 2, y >> 1), k = (x + (y >> 1) * 3 & 3); put(i, e > .62 ? (k < 3 && !(y & 1) ? 1.22 : 1.06) : e < .3 ? (y & 1 ? .74 : .86) : n > .9 ? 1.15 : 1); }
    else if (r >= mx && sat > 70) { const row = y / 4 | 0; put(i, y % 4 == 3 ? .74 : (x + (row & 1) * 3) % 6 == 0 ? .84 : y % 4 == 0 ? 1.1 : n > .92 ? 1.12 : 1); }
    else if (b >= mx && sat > 24 || G >= mx && b > r + 12) { const e = hash((x + y) >> 2, (y >> 1) + (x >> 5)); put(i, e > .8 ? 1.12 : e < .2 ? .88 : (x + y * 2) % 23 == 0 ? 1.08 : 1); }
    else { const row = y / 5 | 0, cut = l > 215 ? .92 : .84, bx = (x + (row & 1) * 5) / 10 | 0, e = hash(bx, row); put(i, y % 5 == 4 || (x + (row & 1) * 5) % 10 == 0 ? (n > .3 ? cut : 1) : e > .8 ? 1.05 : e < .2 ? .94 : n > .95 ? 1.08 : 1); }
  }
  if (cold) for (let x = 0; x < CW; x++) for (let y = 1; y < 158; y++) { const i = y * CW + x; if (on(i) && !on(i - CW) && keep[i] != 1) { const wide = x > 1 && x < CW - 2 && (on(i + 1) || on(i + CW + 1)) && (on(i - 1) || on(i + CW - 1)); if (!wide) continue; const n = 2 + (hash(x >> 1, y >> 3) * 3 | 0); for (let j = 0; j < n && on(i + j * CW); j++) { const k = (i + j * CW) * 4, s = j == n - 1; d[k] = s ? 169 : 241; d[k + 1] = s ? 188 : 246; d[k + 2] = s ? 221 : 255; } } }
  g.putImageData(im, 0, 0);
}
function postcard(c, st) {
  const id = [postKey(c), c.lat, st.night, st.dusk, st.cold, st.hot, st.h, st.m].join('|'); let L = layers.get(id); if (L) return L; if (layers.size > 8) layers.clear();
  const cv = mk(CW, CH), lit = mk(CW, CH), g = cv.getContext('2d', { willReadFrequently: true }), q = lit.getContext('2d'), keep = new Uint8Array(CW * CH), r = Math.round;
  const mark = (a, b, d, e, v) => { const x0 = Math.max(0, a), x1 = Math.min(CW, a + d); for (let y = Math.max(0, b); y < Math.min(CH, b + e); y++) if (x1 > x0) keep.fill(v, y * CW + x0, y * CW + x1); };
  const P = (a, b, d, e, f) => { a = r(a); b = r(b); d = r(d); e = r(e); if (d <= 0 || e <= 0) return; if (f === 0) g.clearRect(a, b, d, e); else { g.fillStyle = f; g.fillRect(a, b, d, e); } q.clearRect(a, b, d, e); mark(a, b, d, e, f === 0 ? 0 : 1); };
  const glass = (a, b, d, e, on, f = '#ffc85a') => { g.fillStyle = '#33456b'; g.fillRect(a, b, d, e); mark(a, b, d, e, 1); if (d > 2 && e > 3) { g.fillStyle = '#6d8cb8'; g.fillRect(a, b, d, 1); g.fillRect(a, b + 1, 1, e > 5 ? 2 : 1); } if (on) { q.fillStyle = f; q.fillRect(a, b, d, e); if (e > 3) { q.fillStyle = '#ffefb0'; q.fillRect(a, b + (e >> 1), d, 1); q.fillStyle = '#f0903a'; q.fillRect(a, b, d, 1); } } };
  const R = (x, y, w, h, f) => { const a = r(x * 2), b = r(y * 2), d = Math.max(1, r((x + w) * 2) - a), e = Math.max(1, r((y + h) * 2) - b); if (w <= 0 || h <= 0) return; if (f === 0) { g.clearRect(a, b, d, e); q.clearRect(a, b, d, e); mark(a, b, d, e, 0); return; } g.fillStyle = f; g.fillRect(a, b, d, e); q.clearRect(a, b, d, e); mark(a, b, d, e, p.nat ? 2 : 0); };
  const p = { R, P, glass, hash, lit: (a, b, d, e, f) => { q.fillStyle = f; q.fillRect(a, b, d, e); }, now: { h: st.h, m: st.m }, cold: st.cold, hot: st.hot, night: st.night, dusk: st.dusk,
    T: (x, y0, y1, half, f, top = 0) => { for (let y = r(y0 * 2) / 2; y < y1; y += .5) { const w = top + (half - top) * (y - y0) / (y1 - y0); R(x - w, y, w * 2 + .5, .5, f); } },
    D: (x, y, n, f) => { for (let j = -n; j <= n; j += .5) { const w = Math.sqrt(n * n - j * j); R(x - w, y + j, w * 2 + .5, .5, f); } },
    U: (x, y, n, f) => { for (let j = 0; j < n; j += .5) { const w = Math.sqrt(n * n - j * j); R(x - w, y - j - .5, w * 2 + .5, .5, f); } },
    L: (x0, y0, x1, y1, f, t = 1) => { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), .5) * 2; for (let i = 0; i <= n; i++) R(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, t, t, f); },
    V: (x, y, w, h, dx, dy, a, b) => { for (let j = 0, k = 0; j + b <= h + 1; j += dy) for (let i = 0; i + a <= w; i += dx, k++) { const X = r((x + i) * 2), Y = r((y + j) * 2); glass(X, Y, a * 2, b * 2, (k * 7 + r(x)) % 5 > 1, k % 3 ? '#ffc85a' : '#ffdf8a'); if (a > 1) { P(X + a, Y, 1, b * 2, '#4a3a34'); if (b > 2) P(X, Y + b, a * 2, 1, '#4a3a34'); P(X - 1, Y + b * 2, a * 2 + 2, 1, st.cold ? '#f1f6ff' : '#efe4cc'); } } },
    B: (x, w, h, f, y1 = 82) => { R(x, y1 - h, w, h, f); R(x, y1 - h, w, 1, '#d8dce6'); if (w > 6 && r(h) % 3 == 0) { R(x + w / 2 - 1.5, y1 - h - 3, 3, 3, f); R(x + w / 2, y1 - h - 7, .5, 4, '#5a6078'); } p.V(x + 2, y1 - h + 3, w - 3, h - 6, 3, 5, 1, 2); },
    arch: (x, y, w, h, f) => { const n = w / 2; for (let j = 0; j < h; j += .5) { const a = j < n ? Math.sqrt(n * n - (n - j) ** 2) : n; R(x + n - a, y + j, a * 2, .5, f); } },
    fir: (x, y, h, snow) => { const s = firSprite(r(h * 2), r(x) & 3, snow ? .55 : 0), a = r(x * 2) - (s.width >> 1), b = r(y * 2) - s.height + 1; g.drawImage(s, a, b); const m = s.getContext('2d').getImageData(0, 0, s.width, s.height).data; for (let j = 0; j < s.height; j++) for (let i = 0; i < s.width; i++) if (m[(j * s.width + i) * 4 + 3] > 127) { const X = a + i, Y = b + j; if (X >= 0 && X < CW && Y >= 0 && Y < CH) { keep[Y * CW + X] = 1; q.clearRect(X, Y, 1, 1); } } },
    palm: (x, y, h) => { x *= 2; y *= 2; h *= 2; for (let j = 0; j < h; j++) { const a = r(x + Math.sin(j / h * 1.6) * 8), w = j < 4 ? 4 : 2; P(a - w / 2 - 1, y - j, w + 3, 1, INK); P(a - w / 2, y - j, w + 1, 1, j % 5 == 0 ? '#5a3a1e' : '#a0703c'); P(a - w / 2, y - j, 1, 1, '#c8924e'); } const a = x + 8, b = y - h;
      for (const [an, n] of [[-.2, 24], [.35, 23], [.95, 18], [1.57, 13], [2.2, 18], [2.8, 23], [3.35, 24], [-.75, 17], [3.9, 17]]) for (let k = 0; k < 2; k++) for (let i = 1; i < n; i++) { const X = a + Math.cos(an) * i, Y = b - Math.sin(an) * i * .8 + i * i * .032, s = Math.max(1, 5 * Math.sin(i / n * 2.6)); if (k == 0) P(X - 1, Y - 2, 3, s + 3, '#0d3a22'); else { P(X, Y - 1, 1, 2, '#7ac850'); P(X, Y + 1, 1, s, i % 3 ? '#2f8a3a' : '#1f6a30'); } } P(a - 3, b, 3, 3, '#6a4020'); P(a + 1, b + 1, 3, 3, '#7a4a26'); } };
  const f = window.XG_POSTALES.S[postKey(c)]; let seed = 0; for (const x of c.k) seed = (seed * 31 + x.charCodeAt(0)) >>> 0;
  const nation = window.XG_POSTALES.C[c.cc]; if (f) f(p); else if (nation) nation(p, seed); else window.XG_POSTALES.generic(p, seed, cities.indexOf(c) < 900);
  finish(g, keep, st.cold || p.snow);
  g.globalCompositeOperation = 'source-atop'; if (st.night) { g.fillStyle = '#0b1440'; g.globalAlpha = .46; g.fillRect(0, 0, CW, CH); } else if (st.dusk) { g.fillStyle = '#5a2a6a'; g.globalAlpha = .26; g.fillRect(0, 0, CW, CH); }
  if (st.night || st.dusk) { g.globalAlpha = .09; for (const [n, m] of [[2, 0], [-2, 0], [0, 2], [0, -2], [1, 1], [-1, 1], [1, -1], [-1, -1], [0, 4], [3, 2], [-3, 2]]) g.drawImage(lit, n, m); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.drawImage(lit, 0, 0); }
  L = { cv, p }; layers.set(id, L); return L;
}
/* suelo: pasto, nieve o arena, dibujado una vez */
function soil(kind, night, dusk) {
  const key = kind + night + dusk; let c = grounds.get(key); if (c) return c; c = mk(CW, 40); const g = c.getContext('2d'), P = (x, y, w, h, f) => { g.fillStyle = f; g.fillRect(x, y, w, h); };
  const [a, b, l, k] = { snow: ['#e3ecfb', '#b4c6ea', '#ffffff', '#8fa6d6'], sand: ['#e9c987', '#cfa45c', '#f8e2ac', '#b0843e'], grass: ['#4f9a42', '#35742f', '#86c85a', '#24562a'] }[kind];
  for (let x = 0; x < CW; x++) { const y = 3 + Math.round(Math.sin(x * .035) * 2.5), m = y + 11 + Math.round(Math.sin(x * .05 + 2) * 3); P(x, y - 1, 1, 1, INK); P(x, y, 1, 40, a); P(x, y, 1, 2, l); P(x, m, 1, 40, b); if (x % 2) P(x, m - 1, 1, 1, b); else P(x, m, 1, 1, a); if ((x >> 1) % 2) P(x, m - 3, 1, 1, b);
    for (let j = y + 3; j < 40; j++) { const n = hash(x, j + 300), low = j > m; if (kind == 'grass') { if (n > .93) { P(x, j, 1, 2, low ? a : l); if (n > .97) P(x + 1, j + 1, 1, 1, k); } else if (n < .06) P(x, j, 1, 1, k); } else if (n > .965) P(x, j, 2, 1, l); else if (n < .025) P(x, j, 3, 1, low ? k : b); } }
  for (let i = 0; i < 9; i++) { const x = 40 + i * 53 % 210, y = 14 + i * 7 % 21; if (kind == 'grass') { P(x, y, 1, 3, k); P(x - 1, y - 1, 3, 1, ['#ffd25e', '#ff8fb0', '#ffffff'][i % 3]); P(x, y - 2, 1, 3, ['#ffd25e', '#ff8fb0', '#ffffff'][i % 3]); P(x, y - 1, 1, 1, '#e08a2a'); } else if (i < 5) { P(x - 1, y - 1, 7, 5, INK); P(x, y, 5, 3, '#77809a'); P(x, y - (kind == 'snow' ? 1 : 0), 4, 1, kind == 'snow' ? '#fff' : '#a8b0c4'); P(x + 3, y + 2, 2, 1, '#4c546c'); } }
  if (night || dusk) { g.globalCompositeOperation = 'source-atop'; g.globalAlpha = night ? .5 : .24; P(0, 0, CW, 40, night ? '#0b1440' : '#5a2a6a'); } grounds.set(key, c); return c;
}
function scene(cv, c, w, now) {
  if (cv.width != CW) { cv.width = CW; cv.height = CH; }
  const g = cv.getContext('2d'), W = CW, H = CH, gy = 160, rd = Math.round, R = (x, y, a, b, f) => { g.fillStyle = f; g.fillRect(rd(x), rd(y), rd(a), rd(b)); };
  const disc = (x, y, r, f) => { for (let j = -r; j <= r; j++) { const k = rd(Math.sqrt(r * r - j * j)); R(x - k, y + j, k * 2 + 1, 1, f); } }, fr = RM ? 0 : frame;
  const s = sun(c, now), day = s.el > 6, dusk = !day && s.el > -8, night = !day && !dusk, kind = w ? w.sky : 0, cold = !!w && (kind == 3 || w.c <= 0), hot = !!w && w.c >= 22;
  const lm = Math.floor(now / 6e4) + offset(c.tz, now), tod = (lm % 1440 + 1440) % 1440, { cv: layer, p } = postcard(c, { night, dusk, cold, hot, h: Math.floor(tod / 60), m: tod % 60 });
  const cols = day ? (kind ? ['#7692bd', '#829dc4', '#90a9cd', '#9fb7d6', '#b0c5df', '#c2d3e7'] : ['#3b93e2', '#4ca3ea', '#63b3f1', '#7dc4f7', '#99d5fb', '#b8e6ff']) : dusk ? ['#25256a', '#47317c', '#743f8a', '#a8508a', '#dc7274', '#ffa765'] : ['#02051a', '#070d30', '#0c1642', '#122054', '#192b66', '#223778'], bh = gy / 6;
  cols.forEach((f, i) => { R(0, i * bh, W, bh + 1, f); if (i) for (let x = 0; x < W; x++) { const y = rd(i * bh); if (x % 2) R(x, y - 1, 1, 1, f); else R(x, y, 1, 1, cols[i - 1]); if (x % 4 == 0) R(x, y - 3, 1, 1, f); if (x % 4 == 2) R(x, y + 2, 1, 1, cols[i - 1]); } });
  if (!day) for (let i = 0; i < (kind ? 34 : 110); i++) { const x = hash(i, 5) * W, y = hash(i, 9) * (gy - 20), b = hash(i, 3); g.globalAlpha = (dusk ? .45 : .95) * (.35 + .65 * Math.abs(Math.sin(fr * (.3 + b) + i * 2))); R(x, y, 1, 1, b > .85 ? '#fff4cc' : '#cfe0ff'); if (b > .94) { R(x - 1, y, 3, 1, '#cfe0ff'); R(x, y - 1, 1, 3, '#cfe0ff'); } } g.globalAlpha = 1;
  if (s.el > -6) { const x = W / 2 + s.ha / 1.9 * W / 2, y = gy - 12 - Math.max(0, Math.min(1, s.el / 70)) * (gy - 38), low = !day, a = kind ? .5 : 1; g.globalAlpha = .1 * a; disc(x, y, 30, '#fff0a8'); g.globalAlpha = .16 * a; disc(x, y, 22, '#fff0a8'); g.globalAlpha = a; disc(x, y, 14, low ? '#ffb45a' : '#ffe58a'); disc(x, y, 12, low ? '#ffd07a' : '#fff0b0'); disc(x - 2, y - 2, 8, low ? '#ffe29a' : '#fffbe0'); g.globalAlpha = 1; }
  else { const x = 222, y = 28; g.globalAlpha = .07; disc(x, y, 26, '#cfe0ff'); g.globalAlpha = .1; disc(x, y, 19, '#cfe0ff'); g.globalAlpha = 1; for (let j = -13; j <= 13; j++) for (let i = -13; i <= 13; i++) if (i * i + j * j <= 170 && (i - 6) ** 2 + (j + 4) ** 2 > 120) R(x + i, y + j, 1, 1, (i + 9) ** 2 + (j - 3) ** 2 < 5 || (i + 4) ** 2 + (j - 9) ** 2 < 4 ? '#e0cd98' : i * i + j * j > 142 ? '#e8d7a4' : '#fff4d0'); }
  { const n = kind ? 5 : night ? 0 : 3, pal = day ? kind ? ['#aebdd4', '#d3deec', '#f0f5fb'] : ['#b4d4f0', '#e4f1fc', '#ffffff'] : dusk ? ['#7a4a86', '#b06a94', '#f0a08c'] : ['#26356e', '#384a86', '#5468a4']; for (let i = 0; i < n; i++) { const x = (i * 83 + fr * .8) % (W + 90) - 45, y = 24 + i * 17 % 34, k = .75 + i % 3 * .22; [2, 1, 0].forEach(z => { const f = pal[2 - z], o = z == 2 ? [0, 2] : z == 1 ? [-1, 0] : [-2, -2], sh = z == 2 ? 0 : z == 1 ? 1 : 3; for (const [a, b, r] of [[-16, 3, 6], [-7, -2, 8], [4, -5, 10], [14, 0, 7], [22, 4, 5]]) { const q = rd(r * k) - sh; if (q > 0) disc(rd(x + a * k) + o[0], rd(y + b * k) + o[1], q, f); } if (z == 2) R(x - 20 * k, y + 5 * k, 46 * k, 4 * k, f); }); } }
  if (p.fg) ground(); g.drawImage(layer, 0, 0); if (!p.fg) ground();
  function water(y0, y1) { const a = day ? kind ? ['#4a7196', '#5d86aa', '#a8c4d8', '#365a7e'] : ['#2476ac', '#3a92c4', '#a4def2', '#195c90'] : dusk ? ['#4a3a7a', '#80508c', '#f7a47c', '#33296a'] : ['#0d1a48', '#17285f', '#5a74b8', '#080f30'], n = y1 - y0; R(0, y0, W, n, a[0]); R(0, y0, W, 1, a[2]);
    g.globalAlpha = night ? .5 : .32; for (let j = 0; j < Math.min(n, 60); j++) { const sy = y0 - 2 - j * 1.6; if (sy < 0) break; g.drawImage(layer, 0, sy, W, 1, Math.round(Math.sin(j * .9 + fr * .5) * (1 + j * .06)), y0 + 1 + j, W, 1); } g.globalAlpha = 1;
    for (let j = 1; j < n; j++) for (let i = 0; i < 9; i++) { const h = hash(i + j * 7, 40), l = 3 + h * 9 * (1 + j / n), x = (h * 997 + i * 31 + Math.sin(fr * .4 + j) * 3 + W) % W; if (h > .82) R(x, y0 + j, l * .7, 1, a[2]); else if (h > .5) R(x, y0 + j, l, 1, a[1]); else if (h < .16) R(x, y0 + j, l, 1, a[3]); } }
  function ground() {
    if (p.beach) { /* mar con olas, arena mojada que refleja el cielo y arena seca */
      water(118, 164); const f = day ? '#ffffff' : dusk ? '#ffd9c0' : '#93a8dc'; for (const [y, k] of [[136, 1], [146, 2], [156, 3]]) for (let x = 0; x < W; x++) { const v = y + Math.sin(x * .045 + k * 2 + fr * .12) * 2 + Math.sin(x * .13 + k) * 1; if (hash(x >> 2, y) > .25) R(x, v, 1, k > 1 ? 2 : 1, f); if (hash(x, y) > .5) R(x, v + 3, 1, 1, f); g.globalAlpha = .3; R(x, v - 3, 1, 3, INK); g.globalAlpha = 1; }
      const m = day ? ['#b9a88a', '#cfc0a0'] : dusk ? ['#c8706a', '#ffa765'] : ['#1c2a5c', '#2c3f7c']; R(0, 163, W, 14, m[0]); for (let j = 0; j < 14; j++) for (let i = 0; i < 6; i++) { const h = hash(i, j + 70); R(h * W, 163 + j, 14 + h * 40, 1, h > .5 ? m[1] : cols[4]); } g.globalAlpha = .55; for (let j = 0; j < 13; j++) g.drawImage(layer, 0, 134 - j * 3, W, 1, rd(Math.sin(j + fr * .4)), 163 + j, W, 1); g.globalAlpha = 1; for (let x = 0; x < W; x++) if (hash(x >> 1, 8) > .2) R(x, 163 + Math.sin(x * .06) * 1.5, 1, 1, f);
      g.drawImage(soil('sand', night, dusk), 0, 174); return; }
    if (p.sea) { water(p.seaY || gy + 2, H); return; }
    g.drawImage(soil(cold || p.snow ? 'snow' : p.sand ? 'sand' : 'grass', night, dusk), 0, gy - 3);
  }
  if (p.lamps) p.lamps.forEach(([a, b, dry], n) => { const x = rd(a * 2), y = rd(b * 2); if (day) { R(x - 2, y - 1, 5, 4, INK); R(x - 1, y, 3, 2, '#f4f0e4'); return; } g.globalAlpha = .1; disc(x, y, 13, '#ffb04a'); g.globalAlpha = .18; disc(x, y, 8, '#ffb04a'); g.globalAlpha = .4; disc(x, y, 4, '#ffc870'); g.globalAlpha = 1; R(x - 2, y, 5, 1, '#ffd08a'); R(x, y - 2, 1, 5, '#ffd08a'); R(x - 1, y - 1, 3, 3, '#fff6dc'); if (p.sea && !dry) for (let j = 0; j < 28; j++) { const o = Math.sin(j * 1.3 + fr * .7 + n) * 3, k = n > 3 ? 3 : 8 - j % 5; g.globalAlpha = (1 - j / 32) * (n > 3 ? .45 : .8); R(x - k / 2 + o, gy + 4 + j, k, 1, j % 2 ? '#ff9a3a' : '#ffc46a'); } g.globalAlpha = 1; });
  /* arbolito con luces: es Navidad en todas partes */
  const t = firSprite(48, 1, cold || p.snow ? .5 : 0), tx = p.tree || 20, ty = 187; g.globalAlpha = .3; R(tx - 14, ty - 1, 29, 2, INK); g.globalAlpha = 1; g.drawImage(t, tx - (t.width >> 1), ty - t.height + 1); if (!day) { g.globalAlpha = .1; disc(tx, ty - 24, 24, '#ffd98a'); g.globalAlpha = 1; }
  for (let i = 0; i < 26; i++) { const v = (i % 13 + 1) / 14, y = ty - 45 + v * 38, h = v * 13, x = tx + Math.sin(i * 2.4) * h; R(x, y, i % 5 ? 1 : 2, i % 5 ? 1 : 2, ['#ff4d4d', '#ffd35e', '#5ee0ff', '#ff8fe0', '#8dff7a'][(i + fr) % 5]); }
  for (const [x, y, a, b] of [[-3, -1, 7, 3], [-1, -3, 3, 7]]) R(tx + x - 1, ty - 49 + y - 1, a + 2, b + 2, INK); for (const [x, y, a, b] of [[-3, -1, 7, 3], [-1, -3, 3, 7]]) R(tx + x, ty - 49 + y, a, b, '#ffd25e'); R(tx - 1, ty - 50, 2, 2, '#fff6d0');
  [[-15, '#d8302a', '#ffd25e'], [8, '#2f6fd0', '#ffffff']].forEach(([x, f, l]) => { R(tx + x - 1, ty - 7, 10, 9, INK); R(tx + x, ty - 6, 8, 7, f); R(tx + x + 3, ty - 6, 2, 7, l); R(tx + x, ty - 4, 8, 1, l); R(tx + x + 2, ty - 8, 1, 1, l); R(tx + x + 5, ty - 8, 1, 1, l); });
  if (kind > 1) for (let i = 0; i < 110; i++) { const sn = kind == 3, y = (hash(i, 1) * H + fr * (sn ? 4 + hash(i, 4) * 4 : 19)) % H, x = (hash(i, 2) * W + (sn ? Math.sin(fr * .5 + i) * 3 : -fr * 3) + W * 99) % W, b = sn && i % 4 == 0; g.globalAlpha = sn ? b ? .95 : .7 : .6; R(x, y, b ? 2 : 1, sn ? b ? 2 : 1 : 6, sn ? '#fff' : '#b9dcff'); } g.globalAlpha = 1;
}

function field(id, text, val) { return `<div class="f"><label for="${id}"></label><input id="${id}" role="combobox" aria-expanded="false" aria-autocomplete="list" aria-controls="${id}-l" autocomplete="off" autocapitalize="words" spellcheck="false" maxlength="60"><ul id="${id}-l" role="listbox" hidden></ul></div>`; }
function combo(inp, list) {
  let items = [], cur = -1; inp._city = null;
  const shut = () => { list.hidden = true; inp.setAttribute('aria-expanded', 'false'); inp.removeAttribute('aria-activedescendant'); };
  const choose = c => { inp._city = c; inp.value = label(c); shut(); };
  const mark = () => [...list.children].forEach((li, i) => { li.setAttribute('aria-selected', i == cur); if (i == cur) { inp.setAttribute('aria-activedescendant', li.id); li.scrollIntoView({ block: 'nearest' }); } });
  inp.addEventListener('input', () => { inp._city = null; cur = -1; $('.e').hidden = true; if (!cities) return; items = find(inp.value); list.replaceChildren(...items.map((c, i) => { const li = document.createElement('li'); li.id = list.id + i; li.setAttribute('role', 'option'); li.textContent = label(c); li.addEventListener('pointerdown', e => e.preventDefault()); li.addEventListener('click', () => choose(c)); return li; })); list.hidden = !items.length; inp.setAttribute('aria-expanded', !!items.length); mark(); });
  inp.addEventListener('keydown', e => { if (list.hidden) return; if (e.key == 'ArrowDown' || e.key == 'ArrowUp') { e.preventDefault(); cur = (cur + (e.key == 'ArrowDown' ? 1 : -1) + items.length) % items.length; mark(); } else if (e.key == 'Enter' && cur >= 0) { e.preventDefault(); choose(items[cur]); } else if (e.key == 'Escape') { e.stopPropagation(); shut(); } });
  inp.addEventListener('blur', shut);
}
function form() {
  step = 'form'; me = null; const t = T(), b = $('#xs-b'), needHome = !home;
  b.innerHTML = `<form novalidate autocomplete="off">${needHome ? field('xs-h') : ''}${field('xs-i')}<p class="n"></p><p class="e" role="alert" hidden></p><button type="submit"></button></form>`;
  const f = $('form'), set = (id, l) => { const i = $('#' + id); i.previousElementSibling.textContent = l; i.placeholder = t.ph; combo(i, i.nextElementSibling); };
  if (needHome) { set('xs-h', t.homeAsk.replace('{h}', opts.host)); $('#xs-h').placeholder = ''; } set('xs-i', t.ask); $('.n').textContent = t.priv; $('form button').textContent = t.go;
  f.addEventListener('submit', async e => {
    e.preventDefault(); const er = $('.e'), bad = (m, i) => { er.textContent = m; er.hidden = false; if (i) i.focus(); }; er.hidden = true;
    try { await load(); } catch (_) { return bad(t.fail); } if (!root) return;
    const get = i => i._city || find(i.value, 1)[0]; let h = home;
    if (needHome && !(h = get($('#xs-h')))) return bad(t.none, $('#xs-h'));
    const c = get($('#xs-i')); if (!c) return bad(t.none, $('#xs-i')); home = h; me = c; result();
  });
  $('#' + (needHome ? 'xs-h' : 'xs-i')).focus({ preventScroll: true });
}
function result() {
  step = 'done';
  $('#xs-b').innerHTML = `<div id="xs-r"><div id="xs-w">${[0, 1].map(() => '<div class="w"><canvas width="256" height="192" aria-hidden="true"></canvas><div><b></b><p class="c"></p><p class="d"></p><p class="t"></p></div></div>').join('')}</div><div id="xs-q"><strong></strong><p class="n"></p></div></div>`;
  $('#xs-q strong').textContent = T().guess; $('#xs-q p').textContent = weather(me, Date.now()) || weather(home, Date.now()) ? T().src : ''; draw(); root.focus({ preventScroll: true });
}
function draw() {
  if (!root || step == 'form') return; frame++; const t = T(), n = Date.now(), loc = opts.lang == 'en' ? 'en-US' : 'es-CL';
  root.querySelectorAll('.w').forEach((e, i) => {
    const c = i ? home : me, w = weather(c, n), cv = e.firstChild, [b, k, d, p] = e.lastChild.children; scene(cv, c, w, n);
    const put = (x, s) => { if (x.textContent != s) x.textContent = s; };
    put(b, `${i ? opts.host : opts.name || t.you}: ${nm(c)}`); put(k, new Intl.DateTimeFormat('en-GB', { timeZone: c.tz, hour: '2-digit', minute: '2-digit' }).format(n));
    put(d, new Intl.DateTimeFormat(loc, { timeZone: c.tz, weekday: 'long', day: 'numeric', month: 'short' }).format(n)); put(p, w ? deg(w.c) + (w.near ? ` ${t.near}` : '') : t.noTS);
  });
}
function labels() { const t = T(); $('h2').textContent = t.title; root.setAttribute('aria-label', t.title); $('header button').setAttribute('aria-label', t.exit); }
async function open(o = {}) {
  if (root) close(true); opts = { lang: 'es', host: 'Michi', name: '', ...o }; prev = document.activeElement; home = null;
  if (!document.getElementById('xs-css')) { const s = document.createElement('style'); s.id = 'xs-css'; s.textContent = CSS; document.head.append(s); }
  root = document.createElement('div'); root.id = 'xs'; root.tabIndex = -1; root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true');
  root.innerHTML = '<header><h2></h2><button class="g" type="button">X</button></header><div id="xs-b"><p role="status"></p></div>';
  inerted = [...document.body.children].filter(e => !e.inert && !/^(SCRIPT|STYLE)$/.test(e.tagName)); inerted.forEach(e => e.inert = true); document.body.append(root); labels();
  $('header button').addEventListener('click', () => close()); root.addEventListener('keydown', e => { e.stopPropagation(); if (e.key == 'Escape') close(); }); root.addEventListener('keyup', e => e.stopPropagation());
  $('#xs-b p').textContent = T().loading; root.focus({ preventScroll: true }); tick = setInterval(draw, 500); const mineRoot = root;
  try { await load(); if (opts.home) home = find(opts.home, 1)[0] || null; } catch (e) {} if (root == mineRoot) form();
}
function close(quiet) { if (!root) return; clearInterval(tick); root.remove(); root = null; me = home = null; step = 'form'; inerted.forEach(e => e.inert = false); if (prev && prev.focus) prev.focus({ preventScroll: true }); if (quiet !== true && opts.onClose) opts.onClose(); }
window.XmasSky = { postcards: () => Object.keys(window.XG_POSTALES.S), open, close, title: l => TXT[l].title, scene, find: async q => { await load(); return find(q); }, weather };
})();
