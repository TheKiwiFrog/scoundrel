// ---------- Pixel art kit: flat shapes on a small grid, then automatic light and outline ----------
const mix = (a, b, t) => { const h = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)), A = h(a), B = h(b);
  return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
const lite = c => mix(c, '#fff3b8', .38), dark = c => mix(c, '#3a1d5c', .34);
function sprite(w, h, draw, outline = '#3b1c32') {
  const col = Array(w * h).fill(null), sh = Array(w * h).fill(9), at = (x, y) => x < 0 || y < 0 || x >= w || y >= h ? null : col[y * w + x];
  // shade: 9 = shade by edges, 0 = flat, 1 = light, -1 = dark
  const put = (x, y, c, s = 9) => { x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= w || y >= h) return;
    if (c && c[0] === '!') { c = c.slice(1); s = 0; } col[y * w + x] = c; sh[y * w + x] = s; };
  const g = {
    p: (x, y, c) => put(x, y, c),
    r: (x, y, a, b, c) => { for (let j = 0; j < b; j++) for (let i = 0; i < a; i++) put(x + i, y + j, c); },
    e: (cx, cy, rx, ry, c) => { for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
      const dx = (x - cx) / (rx + .3), dy = (y - cy) / (ry + .3); if (dx * dx + dy * dy <= 1) { const k = dx * .55 + dy * .85; put(x, y, c, k < -.5 ? 1 : k > .48 ? -1 : 0); } } },
    l: (x0, y0, x1, y1, c, t = 1) => { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) || 1;
      for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * i / n; for (let j = 0; j < t; j++) for (let k = 0; k < t; k++) put(Math.round(x) + k, Math.round(y) + j, c); } },
    f: (pts, c) => { const ys = pts.map(p => p[1]); for (let y = Math.min(...ys); y <= Math.max(...ys); y++) { const xs = [];
      pts.forEach((a, i) => { const b = pts[(i + 1) % pts.length]; if (a[1] === b[1]) { if (a[1] === y) xs.push(a[0], b[0]); } else if (y >= Math.min(a[1], b[1]) && y <= Math.max(a[1], b[1])) xs.push(a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1])); });
      if (xs.length) for (let x = Math.round(Math.min(...xs)); x <= Math.round(Math.max(...xs)); x++) put(x, y, c); } },
    m: () => { for (let y = 0; y < h; y++) for (let x = 0; x < w >> 1; x++) { const i = y * w + x, j = y * w + w - 1 - x; col[j] = col[i]; sh[j] = sh[i]; } },
  };
  draw(g);
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const x2 = cv.getContext('2d');
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const c = at(x, y); let o = c;
    if (!c) { if (outline && (at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1))) o = outline; else continue; }
    else { let s = sh[y * w + x]; if (s === 9) { const up = at(x, y - 1), dn = at(x, y + 1), lf = at(x - 1, y), rt = at(x + 1, y);
        s = up !== c || lf !== c ? 1 : dn !== c || rt !== c ? -1 : 0; if (up !== c && dn !== c && lf !== c && rt !== c) s = 0; }
      o = s === 1 ? lite(c) : s === -1 ? dark(c) : c; }
    x2.fillStyle = o; x2.fillRect(x, y, 1, 1); }
  return cv;
}
const W = '!#fffbe8', K = '!#2a1428', R = '!#e8404a', Y = '!#ffd84a';
const eyes = (g, x1, x2, y, c = K) => { for (const x of [x1, x2]) { g.r(x, y, 2, 3, W); g.r(x + (x === x1 ? 1 : 0), y + 1, 1, 2, c); } };

// ---------- Monsters: a = main colour, b = second colour; clubs and spades get their own pair ----------
const FOES = {
  2: ['Slime', ['#6fcf4a', '#b6f07a'], ['#5aa9e6', '#a8dcff'], (g, a, b) => { g.e(11.5, 15, 9, 6.5, a); g.e(11.5, 11, 5.5, 5, a); g.r(3, 19, 18, 3, a); g.e(8, 10, 1.5, 1, '!' + b); eyes(g, 7, 14, 13); g.r(10, 18, 4, 1, K); g.p(11, 19, R); g.p(12, 19, R); }],
  3: ['Bat', ['#9b6b4a', '#d99a6a'], ['#8a5cc2', '#c79af0'], (g, a, b) => { g.f([[1, 6], [6, 9], [9, 12], [8, 16], [6, 14], [4, 16], [2, 13], [0, 14]], b); g.l(1, 6, 9, 11, a); g.m(); g.e(11.5, 13, 4.2, 5, a); g.f([[8, 5], [10, 9], [7, 10]], a); g.f([[15, 5], [16, 10], [13, 9]], a); g.r(9, 11, 2, 2, Y); g.r(13, 11, 2, 2, Y); g.p(10, 12, K); g.p(13, 12, K); g.r(10, 15, 4, 1, K); g.p(10, 16, W); g.p(13, 16, W); }],
  4: ['Rat', ['#b08a62', '#f2a9a0'], ['#8d93a8', '#f2a9b8'], (g, a, b) => { g.l(18, 17, 22, 13, b); g.l(22, 13, 21, 9, b); g.e(13, 16, 7, 5, a); g.e(7, 14, 5, 4, a); g.e(9, 9, 2.5, 2.5, a); g.e(9, 9, 1, 1, '!' + b); g.r(1, 14, 2, 2, R); g.r(5, 12, 2, 2, K); g.p(5, 12, W); g.r(3, 17, 1, 2, W); g.r(7, 20, 3, 2, b); g.r(15, 20, 3, 2, b); }],
  5: ['Toadstool', ['#e0483e', '#f7e3bd'], ['#9a55c8', '#efe0f7'], (g, a, b) => { g.f([[7, 12], [16, 12], [17, 21], [6, 21]], b); g.e(11.5, 8.5, 10, 6.5, a); g.r(2, 11, 20, 3, a); g.e(6, 8, 1.6, 1.6, W); g.e(13, 5, 2, 1.5, W); g.e(18, 10, 1.4, 1.4, W); g.r(8, 15, 2, 3, K); g.r(14, 15, 2, 3, K); g.p(8, 15, W); g.p(14, 15, W); g.r(10, 19, 4, 1, K); }],
  6: ['Spider', ['#6b4a36', '#f0a030'], ['#4a4470', '#e84a6a'], (g, a, b) => { for (const [x, y, u, v] of [[8, 13, 2, 8], [2, 8, 1, 13], [8, 15, 1, 14], [1, 14, 0, 18], [8, 17, 3, 17], [3, 17, 2, 21], [9, 18, 6, 20], [6, 20, 6, 22]]) g.l(x, y, u, v, a); g.m(); g.e(11.5, 9, 6.2, 5.6, a); g.f([[10, 5], [13, 5], [11, 8], [13, 11], [10, 11], [12, 8]], '!' + b); g.e(11.5, 17, 4.6, 3.8, a); g.r(8, 15, 2, 2, Y); g.r(14, 15, 2, 2, Y); g.p(10, 14, R); g.p(13, 14, R); g.p(9, 16, K); g.p(14, 16, K); g.r(10, 20, 1, 2, W); g.r(13, 20, 1, 2, W); }],
  7: ['Goblin', ['#7fb544', '#a0522d'], ['#4fae9a', '#7a4a8a'], (g, a, b) => { g.f([[1, 6], [8, 9], [7, 13]], a); g.r(7, 20, 3, 2, a); g.f([[8, 14], [11, 14], [11, 20], [6, 20]], b); g.r(5, 15, 2, 4, a); g.m(); g.e(11.5, 9.5, 5.8, 5, a); g.r(6, 19, 12, 1, '!#f0c860'); eyes(g, 8, 14, 8, R); g.r(9, 13, 6, 1, K); g.p(9, 12, W); g.p(14, 12, W); g.l(20, 11, 18, 18, '#8a5a34', 1); g.r(19, 7, 3, 5, '#cfd6e0'); }],
  8: ['Skeleton', ['#efe6cc', '#8fae4a'], ['#dfe6f2', '#5a72b8'], (g, a, b) => { g.r(11, 12, 2, 8, a); g.r(7, 13, 5, 1, a); g.r(8, 15, 4, 1, a); g.r(8, 17, 4, 1, a); g.r(5, 13, 2, 5, a); g.r(8, 19, 4, 1, a); g.r(8, 19, 2, 3, a); g.m(); g.e(11.5, 6.5, 5.5, 5, a); g.r(9, 10, 6, 2, a); g.r(8, 6, 3, 3, K); g.r(13, 6, 3, 3, K); g.p(9, 7, '!' + b); g.p(14, 7, '!' + b); g.r(11, 9, 2, 1, K); g.p(10, 11, K); g.p(13, 11, K); g.f([[18, 2], [20, 2], [20, 14], [18, 14]], '#cfd6e0'); g.r(17, 14, 5, 1, '#c8862e'); g.r(19, 15, 1, 3, '#8a5a34'); }],
  9: ['Ghost', ['#cdf2d8', '#5fbf8a'], ['#e3e0ff', '#8a7ae0'], (g, a, b) => { g.e(11.5, 9, 7.5, 7, a); g.r(4, 9, 16, 9, a); for (const x of [4, 8, 12, 16]) g.f([[x, 18], [x + 3, 18], [x + 2, 21], [x + 1, 21]], a); g.e(2.5, 13, 2, 1.6, a); g.e(20.5, 11, 2, 1.6, a); g.e(8.5, 9, 1.6, 2.2, K); g.e(14.5, 9, 1.6, 2.2, K); g.p(8, 8, W); g.p(14, 8, W); g.e(11.5, 14, 1.6, 2, K); g.r(5, 12, 2, 1, '!' + b); g.r(17, 12, 2, 1, '!' + b); }],
  10: ['Golem', ['#a39a84', '#7fcf4a'], ['#8590ad', '#5ad8f0'], (g, a, b) => { g.r(6, 18, 5, 4, a); g.r(5, 9, 7, 9, a); g.r(1, 9, 4, 5, a); g.r(0, 14, 5, 6, a); g.m(); g.r(8, 2, 8, 7, a); g.r(9, 5, 2, 2, '!' + b); g.r(13, 5, 2, 2, '!' + b); g.r(10, 8, 4, 1, K); g.f([[11, 11], [12, 11], [14, 13], [12, 16], [11, 16], [9, 13]], '!' + b); g.r(5, 9, 3, 1, '!#6aa84a'); g.r(14, 2, 3, 1, '!#6aa84a'); g.l(17, 12, 15, 16, K); }],
  11: ['Bandit', ['#4f8a3a', '#e8b84a'], ['#3f5a9a', '#e85a5a'], (g, a, b) => { const s = '#f2bb8a'; g.f([[8, 12], [15, 12], [19, 21], [4, 21]], a); g.r(10, 13, 4, 8, '#6b4430'); g.r(8, 20, 3, 2, '#4a2f28'); g.r(13, 20, 3, 2, '#4a2f28'); g.e(11.5, 8, 5, 4.6, s); g.f([[5, 7], [18, 7], [15, 1], [9, 1]], a); g.r(2, 6, 20, 2, a); g.r(8, 4, 8, 1, '!' + b); g.r(7, 10, 10, 3, b); g.r(9, 8, 2, 2, K); g.r(13, 8, 2, 2, K); g.l(1, 18, 1, 11, '#d6dde8', 2); g.r(0, 17, 4, 1, '#c8862e'); g.l(21, 18, 21, 11, '#d6dde8', 2); g.r(20, 17, 4, 1, '#c8862e'); g.r(11, 17, 2, 2, Y); }],
  12: ['Witch', ['#5a8a3a', '#ef7f2e'], ['#6a4aa8', '#e85aa0'], (g, a, b) => { g.f([[9, 13], [14, 13], [18, 21], [5, 21]], a); g.f([[6, 9], [17, 9], [18, 16], [15, 15], [8, 15], [5, 16]], b); g.e(11.5, 10.5, 4.2, 4, '#a8d08a'); g.f([[6, 7], [17, 7], [13, 0], [15, 1], [10, 0]], a); g.r(2, 7, 20, 2, a); g.r(7, 6, 10, 1, '!#ffd84a'); g.r(9, 10, 2, 2, K); g.r(13, 10, 2, 2, K); g.p(9, 10, Y); g.p(13, 10, Y); g.r(11, 12, 1, 2, '#8ab868'); g.r(10, 14, 4, 1, K); g.l(21, 10, 21, 21, '#8a5a34'); g.e(21, 8, 1.8, 1.8, '#6ae0f0'); g.r(17, 16, 4, 2, '#a8d08a'); }],
  13: ['Ogre king', ['#c98a4a', '#c23a3a'], ['#8f7ac0', '#2f7a8a'], (g, a, b) => { g.r(6, 19, 4, 3, a); g.e(4, 14, 3, 5, a); g.m(); g.e(11.5, 15, 8, 6, b); g.e(11.5, 16, 4.6, 4.2, a); g.e(11.5, 8, 6.4, 5, a); g.f([[6, 4], [17, 4], [17, 0], [14, 2], [12, 0], [11, 0], [9, 2], [6, 0]], '#ffcf3a'); g.p(11, 3, R); g.p(12, 3, R); g.r(7, 6, 4, 1, K); g.r(13, 6, 4, 1, K); g.r(8, 7, 2, 2, Y); g.r(14, 7, 2, 2, Y); g.p(9, 8, K); g.p(14, 8, K); g.r(8, 11, 8, 1, K); g.r(8, 9, 1, 2, W); g.r(15, 9, 1, 2, W); g.l(21, 4, 21, 18, '#7a4a2c', 2); g.r(20, 2, 4, 6, '#a56a3c'); }],
  14: ['Dragon', ['#d8483a', '#ffc45a'], ['#3f9a7a', '#c8f08a'], (g, a, b) => { g.f([[14, 12], [16, 2], [19, 5], [21, 3], [23, 9], [22, 14]], b); g.l(15, 12, 16, 2, a); g.l(17, 12, 21, 3, a); g.l(18, 19, 23, 17, a, 2); g.e(14, 16, 6.5, 5.5, a); g.f([[8, 8], [13, 8], [14, 16], [9, 18]], a); g.e(10, 18, 3, 3.4, b); g.e(8, 7, 5, 4, a); g.r(0, 7, 6, 4, a); g.f([[10, 4], [14, 0], [13, 5]], '#fff0c8'); g.f([[7, 3], [9, 0], [9, 4]], '#fff0c8'); g.r(6, 5, 2, 2, Y); g.p(6, 6, K); g.p(1, 7, K); g.r(1, 10, 5, 1, K); g.p(2, 11, W); g.p(4, 11, W); g.r(9, 20, 3, 2, a); g.r(16, 20, 3, 2, a); }],
};
// ---------- Weapons, drawn pointing up and to the right ----------
const ST = '#d3dce8', GD = '#e8a83a', WD = '#9a6238', HD = '#6b3f2a';
const sword = (g, len, t, blade, guard, grip = HD) => { const x = 6 + (24 - 6 - len) / 2 | 0, y = 17 - ((24 - 6 - len) / 2 | 0); g.l(x - 3, y + 3, x + 1, y - 1, grip, 2); g.l(x + 1, y - 1, x + len, y - len, blade, t); g.l(x - 2, y - 4, x + 4, y + 2, guard, 2); g.r(x - 5, y + 4, 3, 3, guard); };
const ARMS = {
  2: ['Stick', g => { g.l(4, 19, 18, 5, WD, 2); g.l(12, 11, 11, 7, WD); g.l(15, 9, 19, 10, WD); g.e(20, 4, 2, 1.5, '#7fc24a'); g.e(10, 6, 1.6, 1.4, '#7fc24a'); }],
  3: ['Dagger', g => sword(g, 9, 2, ST, GD)],
  4: ['Sickle', g => { g.l(5, 20, 12, 13, WD, 2); g.e(13, 9, 7, 7, ST); g.e(11, 11, 6, 6, null); g.l(5, 20, 12, 13, WD, 2); g.r(10, 13, 3, 3, GD); }],
  5: ['Hatchet', g => { g.l(5, 20, 17, 8, WD, 2); g.f([[11, 6], [15, 3], [21, 9], [18, 13], [15, 10]], ST); g.f([[11, 6], [14, 3], [12, 2], [8, 6], [9, 8]], '#b8c4d6'); }],
  6: ['Short sword', g => sword(g, 13, 2, ST, '#c8553a')],
  7: ['Mace', g => { g.l(4, 20, 14, 10, WD, 2); for (const [x, y] of [[16, 1], [22, 7], [10, 7], [16, 13], [12, 3], [20, 3], [20, 11]]) g.r(x - 1, y - 1, 3, 3, '#aeb8ca'); g.e(16, 7, 5, 5, '#8f9ab2'); }],
  8: ['Spear', g => { g.l(2, 21, 16, 7, WD, 2); g.f([[14, 8], [15, 4], [22, 1], [19, 8], [16, 10]], ST); g.r(12, 9, 3, 3, '#e0483e'); g.l(12, 12, 14, 16, '#e0483e'); }],
  9: ['Broadsword', g => sword(g, 15, 3, '#c4e4f6', GD, '#3f5a9a')],
  10: ['Crystal axe', g => { g.l(4, 20, 17, 7, '#7a4a8a', 2); g.f([[13, 9], [8, 9], [7, 3], [13, 1], [16, 6]], '#6fe0e8'); g.f([[15, 10], [15, 16], [21, 17], [23, 11], [18, 8]], '#6fe0e8'); g.r(13, 7, 4, 4, GD); g.p(9, 4, W); g.p(20, 14, W); }],
};
// ---------- Potions: bottle grows with the value ----------
const JUICE = ['#f29ab0', '#f7845a', '#ffb03a', '#e8d83a', '#8fd84a', '#4acb9a', '#4ab8e8', '#b07af0', '#ee3f5a'];
const POTS = {}; ['Berry sip', 'Carrot tonic', 'Honey drops', 'Lemon cordial', 'Herb brew', 'Mint draught', 'Blue elixir', 'Plum elixir', 'Heart potion'].forEach((n, i) => { POTS[i + 2] = [n, g => {
  const c = JUICE[i], gl = '#dff4f7';
  if (i < 3) { g.r(9, 9, 6, 11, gl); g.r(9, 13, 6, 7, c); g.r(10, 6, 4, 3, gl); g.r(10, 4, 4, 2, WD); }
  else if (i < 6) { g.f([[10, 9], [13, 9], [19, 20], [4, 20]], gl); g.f([[8, 13], [15, 13], [19, 20], [4, 20]], c); g.r(10, 5, 4, 4, gl); g.r(9, 3, 6, 2, WD); }
  else { g.e(11.5, 14.5, 8, 7, gl); g.e(11.5, 15, 7.4, 6, c); g.r(3, 9, 18, 2, null); g.e(11.5, 11, 7, 2, gl); g.r(9, 4, 6, 6, gl); g.r(8, 2, 8, 2, i === 8 ? GD : WD); g.r(8, 8, 8, 1, GD); }
  g.r(i < 3 ? 10 : 8, 15, 1, 3, W); g.p(12, 16, W); g.p(13, 18, W);
  if (i === 8) { g.r(9, 13, 2, 2, W); g.r(13, 13, 2, 2, W); g.r(9, 14, 6, 2, W); g.r(10, 16, 4, 1, W); g.r(11, 17, 2, 1, W); } }]; });
const HERO = (g, c = '#3f8f6a') => { const s = '#f5c294'; g.f([[7, 12], [14, 12], [18, 21], [3, 21]], '#a8463a'); g.r(8, 13, 7, 7, '#e8d6a8'); g.r(8, 17, 7, 1, '#6b3f2a'); g.p(11, 17, Y); g.r(8, 19, 3, 3, '#5a3a30'); g.r(12, 19, 3, 3, '#5a3a30'); g.e(11, 7.5, 6, 5.5, c); g.f([[4, 7], [2, 11], [7, 12]], c); g.e(12.5, 8.5, 4, 3.6, s); g.r(9, 4, 8, 2, '#c8782e'); g.r(12, 8, 1, 2, K); g.r(15, 8, 1, 2, K); g.p(11, 10, '!#f08a7a'); g.r(13, 11, 2, 1, '!#c8705a'); g.r(16, 14, 3, 2, s); };
const cache = {};
function art(card) { const k = card.s + card.v; if (cache[k]) return cache[k];
  const cv = card.s === 'c' || card.s === 's' ? sprite(24, 24, g => FOES[card.v][3](g, ...FOES[card.v][card.s === 'c' ? 1 : 2])) : sprite(24, 24, (card.s === 'd' ? ARMS : POTS)[card.v][1]);
  return cache[k] = cv; }
const nameOf = c => (c.s === 'd' ? ARMS : c.s === 'h' ? POTS : FOES)[c.v][0];
