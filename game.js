{
const $ = id => document.getElementById(id), calm = matchMedia('(prefers-reduced-motion:reduce)');
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('scoundrel.' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('scoundrel.' + k, JSON.stringify(v)); } catch {} } };
const day = (o = 0) => { const d = new Date(); d.setDate(d.getDate() - o); return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(n => String(n).padStart(2, '0')).join('-'); };
const nice = d => new Date(d + 'T12:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
const PX = () => innerWidth >= 700 && innerHeight >= 900 ? 4 : 3;

// ---------- Small icons ----------
const bits = (rows, color, ol) => sprite(rows[0].length + 2, rows.length + 2, g => rows.forEach((r, y) => [...r].forEach((ch, x) => { if (ch !== '.') g.p(x + 1, y + 1, ch === 'o' ? W : ch === 'x' ? '!#6b3a3a' : color); })), ol);
const HEART = ['.##.##.', '#o#####', '#######', '.#####.', '..###..', '...#...'];
const SUIT = { h: [HEART, '#e23a48'], d: [['...#...', '..###..', '.#####.', '#######', '.#####.', '..###..', '...#...'], '#3f9fd0'], c: [['..###..', '..###..', '##.#.##', '#######', '##.#.##', '...#...', '..###..'], '#4f9a3a'], s: [['...#...', '..###..', '.#####.', '#######', '#######', '...#...', '..###..'], '#6a4fb0'] };
const icons = {
  full: bits(HEART, '#e8394a'), half: bits(HEART.map(r => r.slice(0, 4) + r.slice(4).replace(/#/g, 'x')), '#e8394a'), none: bits(HEART.map(r => r.replace(/[#o]/g, 'x')), '#e8394a'),
  on: bits(['...#...#.', '..##.#..#', '####..#.#', '####..#.#', '####..#.#', '..##.#..#', '...#...#.'], '!#40200f', null), off: bits(['...#.....', '..##.#..#', '####..##.', '####..##.', '####..##.', '..##.#..#', '...#.....'], '!#a03028', null),
  flame: bits(['...#...', '..##...', '..###..', '.#####.', '##o###.', '##oo###', '.#oo##.', '..###..'], '#f0652e'), skull: bits(['.#####.', '#######', '#xx#xx#', '#xx#xx#', '###x###', '.#####.', '.#.#.#.'], '#f4ecd8'),
  cup: bits(['#########', '#.#####.#', '#.#####.#', '.#######.', '...###...', '....#....', '..#####..'], '!#40200f', null),
};
for (const s in SUIT) icons[s] = bits(...SUIT[s]);
function pic(src, scale) { const c = document.createElement('canvas'); c.width = src.width; c.height = src.height; c.getContext('2d').drawImage(src, 0, 0); c.style.width = src.width * scale + 'px'; c.style.height = src.height * scale + 'px'; return c; }

// ---------- Sound: tiny square and noise blips ----------
let ac, mute = store.get('mute', false);
function tone(f, t = 0, d = .1, type = 'square', v = .06, to) { const o = ac.createOscillator(), g = ac.createGain(), n = ac.currentTime + t; o.type = type; o.frequency.setValueAtTime(f, n); if (to) o.frequency.exponentialRampToValueAtTime(to, n + d); g.gain.setValueAtTime(v, n); g.gain.exponentialRampToValueAtTime(.0008, n + d); o.connect(g).connect(ac.destination); o.start(n); o.stop(n + d); }
function hiss(t, d, v, f) { const b = ac.createBuffer(1, ac.sampleRate * d | 0, ac.sampleRate), a = b.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = (Math.random() * 2 - 1) * (1 - i / a.length); const s = ac.createBufferSource(), l = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; l.type = 'bandpass'; l.frequency.value = f; g.gain.value = v; s.connect(l).connect(g).connect(ac.destination); s.start(ac.currentTime + t); }
const SFX = {
  pick: () => tone(620, 0, .05), block: () => { hiss(0, .12, .4, 4200); tone(1250, .05, .14, 'triangle', .12, 900); }, slash: () => { hiss(0, .14, .4, 3000); tone(200, .08, .16, 'square', .08, 70); }, punch: () => { hiss(0, .1, .6, 500); tone(150, 0, .22, 'square', .1, 45); },
  equip: () => { tone(520, 0, .07); tone(780, .07, .07); tone(1040, .14, .16, 'triangle', .12); }, drink: () => [330, 440, 550, 740].forEach((f, i) => tone(f, i * .08, .1, 'triangle', .13, f * 1.3)), waste: () => tone(300, 0, .25, 'triangle', .1, 140),
  run: () => [500, 420, 350, 290].forEach((f, i) => tone(f, i * .06, .06)), deal: () => [0, 1, 2].forEach(i => hiss(.25 + i * .07, .05, .25, 1800)), undo: () => { tone(400, 0, .06); tone(300, .06, .08); },
  won: () => [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => { tone(f, i * .12, .2); tone(f / 2, i * .12, .2, 'triangle', .1); }), lost: () => [392, 370, 330, 262, 196].forEach((f, i) => tone(f, i * .19, .28, 'triangle', .15)),
};
function play(n) { if (mute) return; try { ac ??= new (window.AudioContext || webkitAudioContext)(); if (ac.state === 'suspended') ac.resume().catch(() => {}); SFX[n](); } catch {} }

// ---------- Vibration: [buzz, pause, buzz, ...] in milliseconds ----------
const canBuzz = typeof navigator.vibrate === 'function'; let still = store.get('still', false);
const BUZZ = {
  weapon: [14, 40, 14], potion: [8, 50, 8, 50, 8], monster: [45, 30, 25], // picking a card
  equip: [18, 45, 45], drink: [15, 70, 20, 70, 25, 70, 35], waste: [90], block: [35, 25, 12], slash: d => [18, 30, 40 + d * 18], punch: d => [35, 25, 60 + d * 24],
  run: [12, 45, 12, 45, 12, 45, 12, 45, 12], undo: [10, 60, 10], won: [60, 60, 60, 60, 60, 60, 260], lost: [320, 110, 220, 110, 500],
};
function buzz(n, d) { if (still || !canBuzz) return; const p = BUZZ[n]; try { navigator.vibrate(typeof p === 'function' ? p(d) : p); } catch {} }

// ---------- Tutorial: one expected move per step on a stacked deck ----------
const STEPS = [
  ['0u', 'Each room has four cards, and you play three of them. Diamonds are weapons, so start with the hatchet.'],
  ['1w', 'Now the skeleton. It hits for 8 and your hatchet takes off 5, so you lose 3 health.'],
  ['2w', 'Weapons wear down. Yours last killed an 8, so it now works on 8 or lower. The spider is a 6: fine.'],
  ['0b', 'The potion you left stayed, and three new cards came in. The golem is a 10, but your hatchet only works on 6 or lower now. Fight it barehanded and take all 10.'],
  ['3u', 'Ouch. Hearts are potions. Drink the mint draught to get 7 health back.'],
  ['2w', 'Only one potion works per room, so the carrot tonic would be wasted now. Leave it for the next room and use your hatchet on the rat.'],
  ['a', 'A dragon, an ogre king and a witch! Before touching a room you can run: all four cards go under the deck. You can’t run twice in a row.'],
  ['0u', 'A broadsword. A new weapon replaces the old one and works on any monster again.'],
  ['1w', 'Try it on the ghost: 9 against 9, so you take no damage at all.'],
];
const learning = () => mode === 'tutorial', want = () => learning() ? STEPS[cur().moves.length]?.[0] : null;
function nudge() { const c = $('coach'); c.classList.remove('nudge'); void c.offsetWidth; c.classList.add('nudge'); play('waste'); }

// ---------- Saved runs ----------
let runs = store.get('runs', []); if (!Array.isArray(runs)) runs = [];
const valid = r => r && typeof r.id === 'string' && Number.isFinite(r.score) && Number.isFinite(r.t);
runs = runs.filter(valid);
let cloud = null, syncText = 'Stats are saved in this browser.';
const dailyRun = d => runs.find(r => r.id === 'daily-' + d);
async function sync() {
  try {
    const [db, user] = await Promise.all([window.claude?.use?.('db'), window.claude?.use?.('user')]); const id = db && user && await user.id(); if (!id) return;
    const col = db.collection('data/users/' + id), snap = await col.get(), there = new Set();
    for (const d of snap.docs) { const r = { ...d.data() }; if (!valid(r)) continue; there.add(r.id); const i = runs.findIndex(x => x.id === r.id); if (i < 0) runs.push(r); else if (r.t <= runs[i].t) runs[i] = r; }
    cloud = col; store.set('runs', runs);
    for (const r of runs) if (!there.has(r.id)) await col.doc(r.id).set(r);
    syncText = 'Stats are private to you and follow you across devices.';
    if (!cur().moves.length) load(mode); if ($('dStat').open) stats(); stage.dress();
  } catch { cloud = null; }
}
function record() {
  const s = cur(), id = mode === 'daily' ? 'daily-' + s.date : s.seed; if (runs.some(r => r.id === id)) return;
  const r = { id, k: mode, d: s.date, score: g.score, won: g.over === 'won', cleared: g.cleared, undos: s.undos, t: Date.now(), moves: s.moves.join(' ') };
  runs.push(r); store.set('runs', runs); cloud?.doc(id).set(r).catch(() => { syncText = 'The last run is saved in this browser and will sync next time you open the game.'; });
}

// ---------- Current game ----------
const newFree = () => ({ seed: 'free-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8), date: day(), moves: [], undos: 0 });
let saves = store.get('saves', {}), mode = store.get('mode', 'free'), g, sel = null, say = '', busy = 0;
const cur = () => saves[mode];
const keep = () => { store.set('saves', saves); store.set('mode', mode); };
function load(m) {
  mode = m; sel = null;
  if (m === 'daily') {
    const s = saves.daily, live = s && s.date !== day() && s.moves?.length && !dailyRun(s.date) && !safe(s)?.over;
    if (!live) { const done = dailyRun(day()); if (done && typeof done.moves === 'string') saves.daily = { seed: 'daily-' + day(), date: day(), moves: done.moves.split(' ').filter(Boolean), undos: 0 }; else if (!s || s.date !== day()) saves.daily = { seed: 'daily-' + day(), date: day(), moves: [], undos: 0 }; }
  } else if (m === 'tutorial') saves.tutorial = { seed: 'tutorial', date: day(), moves: [], undos: 0 };
  else if (!saves.free) saves.free = newFree();
  g = safe(cur()); if (!g) { saves[m] = m === 'daily' ? { seed: 'daily-' + day(), date: day(), moves: [], undos: 0 } : newFree(); g = start(cur().seed); }
  say = g.over ? '' : g.cleared ? 'Welcome back. Pick a card.' : m === 'daily' ? `Daily dungeon, ${nice(cur().date)}. One attempt.` : 'Pick a card to begin.';
  keep(); draw(); deal([0, 1, 2, 3].filter(i => g.room[i]), 60);
}
const safe = s => { try { return replay(s.seed, s.moves); } catch { return null; } };
function act(m) {
  if (g.over || busy > Date.now()) return; if (learning() && m !== want()) return nudge(); const before = g.room.slice(), was = snap();
  try { step(g, m); } catch { return; }
  cur().moves.push(m); keep(); busy = Date.now() + 120; const e = g.ev, foe = e.t === 'fight' && e.c;
  sel = null;
  if (foe) { say = e.d ? `${nameOf(foe)} beaten. You took ${e.d} damage.` : `${nameOf(foe)} beaten without a scratch.`; const k = e.how === 'b' ? 'punch' : e.d ? 'slash' : 'block'; play(k); buzz(k, e.d); stage.hit(foe, e.d); float(e.d ? '−' + e.d : 'Block!', e.d ? 22 : 70, e.d ? '#ff8a78' : '#fff'); }
  if (e.t === 'equip') { say = `${nameOf(e.c)} equipped.`; play('equip'); buzz('equip'); }
  if (e.t === 'drink') { say = e.waste ? 'Second potion this room: no effect.' : e.h ? `You recover ${e.h} health.` : 'Already at full health.'; play(e.h ? 'drink' : 'waste'); buzz(e.h ? 'drink' : 'waste'); if (e.h) float('+' + e.h, 22, '#b8ff8a'); }
  if (e.t === 'run') { say = 'You slip away. No running from this one.'; play('run'); buzz('run'); }
  if (g.dealt.length && !g.over) play('deal');
  if (g.over) { record(); stage.dress(); setTimeout(() => { play(g.over); buzz(g.over); }, 450); }
  draw(); move({ ...e, cards: before }, was); if (g.dealt.length) deal(g.dealt, 380);
}
const canUndo = () => { const s = cur(); if (learning() || g.over || !s.moves.length) return false; return mode === 'free' || !g.dealt.length; };
function undo() { if (!canUndo()) return; const s = cur(); s.moves.pop(); s.undos++; g = replay(s.seed, s.moves); sel = null; say = 'Last move undone.'; play('undo'); buzz('undo'); keep(); draw(); }
function float(t, left, c) { const d = document.createElement('div'); d.className = 'pop'; d.textContent = t; d.style.cssText = `left:${left}%;top:38%;color:${c}`; $('scene').append(d); setTimeout(() => d.remove(), 1000); }

// ---------- Drawing the interface ----------
const btn = (label, sub, cls, fn) => { const b = document.createElement('button'); b.className = 'btn ' + cls; b.textContent = label; if (sub) { const s = document.createElement('small'); s.textContent = sub; b.append(s); } b.onclick = fn; return b; };
function choices() {
  if (sel === null || !g.room[sel]) return []; const c = g.room[sel], i = sel;
  if (c.s === 'd') return [['Equip ' + nameOf(c).toLowerCase(), g.weapon ? `Drops your ${nameOf(g.weapon).toLowerCase()} (${g.weapon.v})` : `Blocks ${c.v} damage`, 'go', i + 'u']];
  if (c.s === 'h') return [[g.drunk ? 'Pour it away' : 'Drink', g.drunk ? 'Second potion this room: no effect' : `Health ${g.hp} to ${Math.min(20, g.hp + c.v)}`, g.drunk ? '' : 'go', i + 'u']];
  const hurt = d => d >= g.hp ? `${d} damage kills you` : d ? `${d} damage, ${g.hp - d} left` : 'No damage';
  const o = []; if (weaponOk(g, c)) { const d = harm(g, c, 'w'); o.push([`Use ${nameOf(g.weapon).toLowerCase()}`, hurt(d), d >= g.hp ? 'bad' : 'go', i + 'w']); }
  o.push(['Barehanded', hurt(c.v), c.v >= g.hp ? 'bad' : '', i + 'b']); return o;
}
const box = c => { const d = document.createElement('div'); d.className = c; return d; };
const LET = { 11: 'J', 12: 'Q', 13: 'K', 14: 'A' }, rank = v => LET[v] ? `${v} (${LET[v]})` : v;
const PIP = {}; for (const s in SUIT) PIP[s] = bits(SUIT[s][0].map(r => r.replace(/o/g, '#')), s === 'h' || s === 'd' ? '!#cc2436' : '!#2a1a30', null);
const CROWN = bits(['#..#..#', '##.#.##', '#######', '#######'], '!#d99a2c', null);
const L = 40, M = 52, R2 = 64, SPOTS = { 2: [[M, 0], [M, 1]], 3: [[M, 0], [M, .5], [M, 1]], 4: [[L, 0], [R2, 0], [L, 1], [R2, 1]] };
SPOTS[5] = [...SPOTS[4], [M, .5]]; SPOTS[6] = [...SPOTS[4], [L, .5], [R2, .5]]; SPOTS[7] = [...SPOTS[6], [M, .25]]; SPOTS[8] = [...SPOTS[7], [M, .75]]; SPOTS[9] = [...SPOTS[4], [L, .34], [R2, .34], [L, .67], [R2, .67], [M, .5]]; SPOTS[10] = [...SPOTS[9].slice(0, 8), [M, .17], [M, .83]];
function face(c, mini) {
  const k = box('k' + (c.s === 'h' || c.s === 'd' ? ' r' : '') + (mini ? ' mini' : '')), big = PX() === 4;
  const pip = (x, y, n) => { const i = document.createElement('i'); i.append(pic(PIP[c.s], n)); if (x !== null) i.style.cssText = `left:${x}%;top:${y}%`; k.append(i); };
  for (const b of mini ? [''] : ['', ' b']) { const o = box('co' + b); o.append(LET[c.v] || c.v, pic(PIP[c.s], 2)); k.append(o); }
  if (mini) pip(null, 0, 3); else if (c.v > 10) { const f = box('court'); if (c.v < 14) f.append(pic(CROWN, 2)); f.append(pic(PIP[c.s], 3)); k.append(f); }
  else for (const [x, y] of SPOTS[c.v]) pip(x, 24 + y * 66, big ? 3 : 2);
  return k;
}
const BACK = sprite(20, 28, q => { q.r(0, 0, 20, 28, '!#fffdf4'); q.r(1, 1, 18, 26, '!#a8323c'); for (let y = 2; y < 26; y++) for (let x = 2; x < 18; x++) { const a = (x + y) % 6, b = (x - y + 60) % 6; if (!a || !b) q.p(x, y, '!#e8b84a'); else if (a === 3 && b === 3) q.p(x, y, '!#f08a7a'); } q.r(1, 1, 18, 1, '!#7a1f30'); q.r(1, 26, 18, 1, '!#7a1f30'); q.r(1, 1, 1, 26, '!#7a1f30'); q.r(18, 1, 1, 26, '!#7a1f30'); }, null);
const back = () => { const b = box('back'); b.append(pic(BACK, 1)); b.firstChild.style.cssText = ''; return b; };
const figure = (c, n, i) => { const f = box('fig'), p = pic(art(c), n); p.style.animationDelay = -i * .27 + 's'; f.append(p); return f; };

// ---------- Card movement ----------
const spot = { deck: () => $('deckP').firstChild, disc: () => $('discP').firstChild, wpn: () => $('wpn').firstChild };
const at = e => { const r = e.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; };
function fly(el, a, b, delay = 0, ms = 300, hide) { // el is a small card; a and b are the start and end boxes
  const w = PX() === 4 ? 76 : 56, tf = p => `translate(${Math.round(p.x)}px,${Math.round(p.y)}px) scale(${p.w / w})`; $('fx').append(el); if (hide) hide.style.visibility = 'hidden';
  el.animate([{ transform: tf(a) }, { transform: tf(b) }], { duration: ms, delay, fill: 'both', easing: 'cubic-bezier(.3,.1,.3,1)' }).onfinish = () => { el.remove(); if (hide) hide.style.visibility = ''; };
}
function snap() { return { cards: [...$('room').children].map(c => c.firstChild ? at(c.querySelector('.k')) : null), figs: [...$('room').children].map(c => c.firstChild ? at(c.querySelector('.fig')) : null), wpn: [...$('wpn').firstChild.querySelectorAll('.k')].map(at), old: g.weapon && [g.weapon, ...g.slain] }; }
function move(e, was) {
  if (calm.matches || g.over) return; const small = p => ({ ...p, w: PX() === 4 ? 76 : 56 }), top = h => { const k = h.querySelectorAll('.k'); return k[k.length - 1]; };
  if (e.t === 'run') { e.cards.forEach((c, i) => c && fly(back(), was.cards[i], small(at(spot.deck())), i * 60, 300)); return; }
  const from = was.cards[e.i], toW = e.t === 'equip' || e.how === 'w', home = toW ? spot.wpn() : spot.disc(), t = top(home);
  if (t) fly(face(e.c, true), from, small(at(t)), e.t === 'equip' ? 0 : 160, 320, t);
  if (e.t === 'equip') { was.old?.forEach((c, i) => fly(face(c, true), was.wpn[i], small(at(spot.disc())), i * 30, 300)); return; }
  const f = box('fig'), p = was.figs[e.i]; f.append(pic(art(e.c), PX())); f.style.cssText = `left:${p.x}px;top:${p.y}px`; $('fx').append(f); // the figure flickers out
  f.animate(e.t === 'drink' ? [{ transform: 'none' }, { transform: 'translateY(-26px)', opacity: 0 }] : [{ opacity: 1 }, { opacity: 0 }, { opacity: 1 }, { opacity: 0, transform: 'translateY(8px)' }], { duration: 340, easing: 'steps(6)', fill: 'both' }).onfinish = () => f.remove();
}
function deal(slots, wait) {
  if (calm.matches || g.over) return; const d = at(spot.deck());
  slots.forEach((i, n) => { const c = $('room').children[i]; if (!c?.classList.contains('card')) return; const k = c.querySelector('.k'), f = c.querySelector('.fig'), s = c.querySelector('.sh'), r = at(k), b = back(), go = (el, kf, ms, o) => el.animate(kf, { duration: ms, fill: 'both', ...o }).finished;
    k.append(b); f.style.opacity = s.style.opacity = 0; k.style.transformOrigin = '0 0';
    go(k, [{ transform: `translate(${d.x - r.x}px,${d.y - r.y}px) scale(${d.w / r.w})` }, { transform: 'none' }], 280, { delay: wait + n * 90, easing: 'ease-out' })
      .then(() => { k.style.transformOrigin = '50% 50%'; return go(k, [{ transform: 'scaleX(1)' }, { transform: 'scaleX(0)' }], 80); }).then(() => { b.remove(); return go(k, [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], 80); })
      .then(() => { k.getAnimations().forEach(a => a.cancel()); f.style.opacity = s.style.opacity = ''; f.style.transformOrigin = '50% 92%'; go(f, [{ transform: 'scaleY(0)' }, { transform: 'scaleY(1.15)' }, { transform: 'none' }], 170, { easing: 'steps(5)', fill: 'none' }); }).catch(() => {});
  });
}
function draw() {
  const px = PX(), s = cur(), tut = learning(), w = want(), done = tut && !w;
  $('hearts').replaceChildren(...Array.from({ length: 10 }, (_, i) => pic(g.hp >= i * 2 + 2 ? icons.full : g.hp === i * 2 + 1 ? icons.half : icons.none, px === 4 ? 2 : 1.6667)));
  $('hp').textContent = g.hp; $('hp').ariaLabel = g.hp + ' of 20 health';
  $('mode').textContent = mode === 'free' ? 'Daily' : 'Free run';
  $('snd').replaceChildren(pic(mute ? icons.off : icons.on, 2)); $('stat').replaceChildren(pic(icons.cup, 2));
  $('say').textContent = say; $('say').hidden = !!g.over || tut; $('room').hidden = $('act').hidden = $('table').hidden = !!g.over || done; $('end').hidden = !g.over && !done;
  $('coach').hidden = !tut || done; if (tut && !done) { const n = s.moves.length, d = document.createElement('div'), p = document.createElement('p'), t = document.createElement('small'); d.className = 'slot'; d.append(pic(heroOf(RANKS[0]), 2)); t.textContent = `Step ${n + 1} of ${STEPS.length}`; p.append(STEPS[n][1], t); $('coach').replaceChildren(d, p); }
  $('room').replaceChildren(...g.room.map((c, i) => {
    if (!c) return box('gap');
    const b = document.createElement('button'), court = isFoe(c) && c.v > 10; b.className = 'card' + (sel === i ? ' on' : '') + (w && w !== 'a' && +w[0] === i && sel !== i ? ' glow' : '');
    b.ariaLabel = `${nameOf(c)}, ${{ c: 'monster', s: 'monster', d: 'weapon', h: 'potion' }[c.s]} ${c.v}`; b.ariaPressed = sel === i;
    const f = figure(c, px, i); if (court) { const t = box('tag'); t.textContent = c.v; f.append(t); }
    b.append(face(c), box('sh'), f); b.onclick = () => pickCard(i); return b; }));
  const ch = choices().map(([l, t, k, m]) => btn(l, t, k + (w === m ? ' glow' : ''), () => act(m)));
  if (sel === null && canRun(g)) { const r = btn('Run away', 'All four go under the deck', w === 'a' ? 'glow' : '', () => act('a')); r.id = 'run'; ch.push(r); }
  if (!tut && !runs.length && !s.moves.length && sel === null && mode === 'free') ch.push(btn('New here?', '2-minute tutorial', 'go', () => load('tutorial')));
  $('act').replaceChildren(...ch);
  // the table: deck, weapon with its kills stacked on it, discard
  const pile = n => Array.from({ length: n }, (_, i) => i);
  $('deckP').firstChild.replaceChildren(box('spot'), ...pile(Math.ceil(g.deck.length / 9)).map(i => { const b = back(); b.style.cssText = `left:${i * 2}px;top:${-i * 2}px`; return b; })); $('deck').textContent = `${g.deck.length} in deck`;
  $('discP').firstChild.replaceChildren(box('spot'), ...g.discard.slice(-3).map((c, i) => { const k = face(c, true); k.style.cssText = `left:${i * 3}px;top:${-i * 2}px`; return k; })); $('discP').lastChild.textContent = g.discard.length ? `${g.discard.length} used` : 'Discard';
  const W0 = $('wpn').firstChild, cap = $('wpn').lastChild; W0.replaceChildren(box('spot'));
  if (g.weapon) { const sw = px === 4 ? 76 : 56, gap = Math.min(px === 4 ? 32 : 24, (W0.clientWidth - sw) / Math.max(1, g.slain.length)); W0.append(face(g.weapon, true), ...g.slain.map((c, i) => { const k = face(c, true); k.style.left = Math.floor((i + 1) * gap) + 'px'; return k; }), figure(g.weapon, 2, 0)); }
  cap.textContent = !g.weapon ? 'No weapon yet' : g.last === null ? `${nameOf(g.weapon)}: hits anything` : `${nameOf(g.weapon)}: up to ${rank(g.last)}`;
  $('undo').disabled = !canUndo(); $('undo').hidden = tut; $('leave').hidden = !tut; $('fresh').hidden = mode === 'daily' || tut; $('foot').hidden = !!g.over || done;
  if (done) graduate(); else if (g.over) finish(); stage.set();
}
function pickCard(i) { const c = g.room[i]; if (!c || g.over) return; if (learning() && (want() === 'a' || want()?.[0] !== String(i))) return nudge(); sel = sel === i ? null : i; play('pick'); if (sel !== null) say = `${nameOf(c)}: ${isFoe(c) ? 'hits for ' + c.v : c.s === 'd' ? 'takes ' + c.v + ' off the damage' : 'heals ' + c.v}.`; if (sel !== null) buzz(c.s === 'd' ? 'weapon' : c.s === 'h' ? 'potion' : 'monster'); draw(); document.querySelectorAll('#room>*')[i]?.focus({ preventScroll: true }); }
function graduate() {
  const e = $('end'), h = document.createElement('h2'), p = document.createElement('p'), q = document.createElement('p'), row = document.createElement('div');
  h.textContent = 'You know the rules'; p.textContent = 'Clear the whole deck to escape. Your score is the health you have left.'; q.textContent = 'The dragon you ran from is still at the bottom of that deck. Running only buys time.';
  row.append(btn('Start a free run', '', 'go', () => cur() && saves.free?.moves.length ? load('free') : fresh()), btn('Play the daily', '', '', () => load('daily')), btn('Repeat tutorial', '', '', () => load('tutorial'))); e.replaceChildren(h, p, q, row);
}
function finish() {
  const e = $('end'), s = cur(), won = g.over === 'won', same = runs.filter(r => r.k === mode), best = Math.max(...same.map(r => r.score));
  const add = (t, x, c) => { const n = document.createElement(t); n.textContent = x; if (c) n.className = c; e.append(n); return n; };
  e.replaceChildren(); add('h2', won ? 'You made it out alive' : 'The dungeon got you'); add('span', g.score, 'big').style.color = won ? 'var(--green)' : 'var(--red)';
  add('p', won ? g.bonus ? `20 health plus ${g.bonus} for finishing on a potion.` : `${g.hp} health left, all 44 cards cleared.` : `${g.cleared} of 44 cards cleared. The score is the monsters you left behind.`);
  if (same.length > 1 && g.score >= best) add('p', 'That’s your best score in this mode.');
  const row = document.createElement('div'); e.append(row);
  if (mode === 'free') row.append(btn('New run', '', 'go', fresh));
  else { add('p', 'A new daily dungeon opens at midnight.'); row.append(btn('Play a free run', '', 'go', () => load('free'))); }
  reward(e, row);
  const c = btn('Copy result', '', '', () => { const t = `Scoundrel ${mode === 'daily' ? 'daily ' + nice(s.date) : 'free run'}: ${won ? 'escaped' : 'fell'} with ${g.score} (${g.cleared}/44 cards)`; navigator.clipboard?.writeText(t).then(() => c.textContent = 'Copied', () => c.textContent = 'Copy blocked here'); }); row.append(c, btn('Trophies', '', '', () => stats()));
}
function fresh() { saves.free = newFree(); load('free'); play('deal'); }
const mk = (t, c, ...kids) => { const e = document.createElement(t); if (c) e.className = c; e.append(...kids); return e; };
const heroOf = rank => sprite(24, 24, q => HERO(q, rank[1]));
const image = (x, n) => typeof x === 'string' ? pic(icons[x], n + 1) : pic(art(x), n);
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
let tab = 'hero', told = null;
function countUp(el, to) { if (calm.matches || to < 2) { el.textContent = to; return; } const t0 = performance.now(), f = t => { const k = Math.min(1, Math.max(0, (t - t0) / 650)); el.textContent = Math.round(to * k); if (k < 1 && el.isConnected) requestAnimationFrame(f); else el.textContent = to; }; el.textContent = 0; requestAnimationFrame(f); }
function xpBar(p, from) { const i = mk('i'), w = x => Math.max(0, Math.min(100, (x - p.from) / (p.to - p.from) * 100)) + '%'; i.style.width = w(from ?? p.from); setTimeout(() => { i.style.width = w(p.xp); }, 60); return mk('div', 'bar', i); }
function stats(e, quiet) {
  const p = progress(runs, day()), next = RANKS[p.level], body = [], got = TROPHIES.filter(t => hasWon(t, p)).length;
  if (!quiet) { const h = mk('div', 'pic', pic(heroOf(p.rank), 3)); $('me').replaceChildren(h, mk('div', '', mk('h2', '', p.rank[0]), xpBar(p), mk('p', '', `Level ${p.level}. ${p.to - p.xp} XP to ${next ? next[0].toLowerCase() : 'level ' + (p.level + 1)}`))); }
  $('tCups').textContent = `Trophies ${got}/${TROPHIES.length}`; $('tZoo').textContent = `Bestiary ${p.mastered}/26`;
  for (const [k, id] of [['hero', 'tHero'], ['cups', 'tCups'], ['zoo', 'tZoo']]) { $(id).ariaSelected = tab === k; $(id).onclick = () => { tab = k; told = null; play('pick'); stats(null, true); $('pane').scrollTop = 0; }; }
  const tell = (a, b) => { const d = mk('div', '', mk('b', '', a), b); d.id = 'tell'; return d; };
  if (tab === 'hero') {
    const cell = (ic, n, l, hot) => { const b = mk('b'); if (typeof n === 'number' && n > 1) countUp(b, n); else b.textContent = n; return mk('div', hot ? 'hot' : '', image(ic, 1), b, l); };
    const nums = mk('div', '', cell({ s: 'd', v: 6 }, p.wins, p.runs ? `of ${plural(p.runs, 'run')} escaped` : 'escapes'), cell('flame', p.streak, p.bestStreak > p.streak ? `win streak, best ${p.bestStreak}` : 'win streak', p.streak > 1), cell('cup', p.best ?? '–', 'best score')); nums.id = 'nums';
    const feats = mk('div', '', ...[[{ s: 's', v: 8 }, 'Monsters slain', p.slain], [{ s: 'd', v: 9 }, 'Damage blocked', p.blocked], [{ s: 'h', v: 8 }, 'Health drunk', p.healed], [{ s: 'c', v: 13 }, 'Damage taken', p.hurt]].map(([i, l, n]) => { const b = mk('b'); countUp(b, n); const c = pic(art(i), 2); c.style.margin = '-3px 0'; return mk('div', '', c, l, b); })); feats.id = 'feats';
    const trail = mk('div', '', ...Array.from({ length: 14 }, (_, n) => { const d = day(13 - n), r = dailyRun(d), today = n === 13, b = mk('button', (r ? r.won ? 'w done' : 'l done' : '') + (today ? ' t' : ''), mk('span', '', r ? r.won ? String(r.score) : pic(icons.skull, 2) : today ? '?' : ''), today ? 'Today' : String(+d.slice(8)));
      b.ariaLabel = `${nice(d)}: ${r ? (r.won ? 'escaped with ' : 'fell with ') + r.score : today ? 'not played yet, play now' : 'not played'}`; b.disabled = !r && !today; b.onclick = () => { if (today && !r) { $('dStat').close(); load('daily'); } else b.lastChild.textContent = r.score; }; return b; })); trail.id = 'days';
    const top = [...runs].sort((a, b) => b.score - a.score || a.t - b.t).slice(0, 5);
    const list = mk('div', '', ...(top.length ? top.map((r, n) => { const un = Number(r.undos) || 0; return mk('div', '', mk('span', 'm m' + (n + 1), String(n + 1)), mk('span', '', r.won ? 'Escaped' : 'Fell in the dungeon', mk('small', '', `${new Date(r.t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}, ${r.k === 'daily' ? 'daily' : 'free run'}${un ? ', ' + plural(un, 'undo') : ''}`)), mk('b', '', String(r.score))); }) : ['Finish a run and it goes on the board.'])); list.id = 'runs';
    const note = mk('p', '', syncText); note.style.cssText = 'margin:12px 0 0;font-size:18px';
    body.push(nums, feats, mk('h3', '', p.dailyNow > 1 ? `Daily trail: ${p.dailyNow} days in a row` : 'Daily trail'), trail, mk('h3', '', 'Hall of fame'), list, note);
  } else if (tab === 'cups') {
    const t = TROPHIES.find(t => t[0] === told); body.push(t ? tell(t[1], hasWon(t, p) ? `Earned! ${t[2]}.` : `${t[2]}.${t[5] > 1 ? ` ${Math.min(t[4](p), t[5])} of ${t[5]} so far.` : ''}`) : tell(got ? `${plural(got, 'trophy').replace('trophys', 'trophies')} earned` : 'An empty shelf, for now', 'Tap one to see how to earn it.'));
    body.push(mk('div', 'grid', ...TROPHIES.map(t => { const ok = hasWon(t, p), b = mk('button', ok ? '' : 'no', image(t[3], 2)); if (!ok && t[5] > 1) { const i = mk('i'); i.style.width = Math.min(100, t[4](p) / t[5] * 100) + '%'; b.append(mk('div', 'bar', i)); }
      b.ariaLabel = `${t[1]}, ${ok ? 'earned' : 'locked'}`; b.ariaPressed = told === t[0]; b.onclick = () => { told = t[0]; play(ok ? 'equip' : 'pick'); buzz(ok ? 'equip' : 'weapon'); stats(null, true); }; return b; })));
  } else {
    const f = p.foes[told], c = told && { s: told[0], v: +told.slice(1) }; body.push(!told ? tell(p.mastered === 26 ? 'Every monster mastered' : `${p.mastered} of 26 monsters mastered`, `Slay a monster ${MASTER} times to master it. Tap one for its record.`) : f ? tell(`${nameOf(c)}, ${rank(c.v)} of ${c.s === 'c' ? 'clubs' : 'spades'}`, `Slain ${plural(f.n, 'time')}. ${f.n >= MASTER ? 'Mastered!' : `${MASTER - f.n} more to master it.`} It has cost you ${f.d} health.`) : tell('???', `${rank(c.v)} of ${c.s === 'c' ? 'clubs' : 'spades'}. You haven’t slain this one yet.`));
    const cells = []; for (let v = 2; v <= 14; v++) for (const s of 'cs') { const k = s + v, x = p.foes[k], n = mk('span', '', x ? '×' + x.n : '?'), b = mk('button', x ? x.n >= MASTER ? 'gold' : '' : 'no', pic(art({ s, v }), 2), n); if (x && x.n < MASTER) { const i = mk('i'); i.style.width = x.n / MASTER * 100 + '%'; b.append(mk('div', 'bar', i)); } b.ariaLabel = x ? `${nameOf({ s, v })}, slain ${plural(x.n, 'time')}` : 'Undiscovered monster'; b.ariaPressed = told === k; b.onclick = () => { told = k; play('pick'); buzz('monster'); stats(null, true); }; cells.push(b); }
    body.push(mk('div', 'grid zoo', ...cells));
  }
  const y = $('pane').scrollTop, was = document.activeElement?.ariaLabel; $('pane').replaceChildren(...body); $('pane').scrollTop = y;
  if (quiet && was) [...$('pane').querySelectorAll('button')].find(b => b.ariaLabel === was)?.focus({ preventScroll: true });
  if (!$('dStat').open) { $('dStat').showModal(); $('pane').scrollTop = 0; }
}
function reward(e, row) { // what this run earned: XP, a new rank, trophies
  const id = mode === 'daily' ? 'daily-' + cur().date : cur().seed, r = runs.find(x => x.id === id); if (!r) return;
  const old = progress(runs.filter(x => x !== r), day()), p = progress(runs, day()), up = p.level > old.level, box2 = mk('div', '', mk('p', '', up ? `+${p.xp - old.xp} XP. You are now a ${p.rank[0].toLowerCase()}!`.replace('a legend', 'a legend') : `+${p.xp - old.xp} XP`), xpBar(p, Math.max(p.from, old.xp)), mk('p', '', `Level ${p.level}, ${p.to - p.xp} XP to the next`)); box2.id = 'gain'; e.insertBefore(box2, row);
  const won = TROPHIES.filter(t => hasWon(t, p) && !hasWon(t, old));
  for (const t of won.slice(0, 3)) e.insertBefore(mk('div', 'won', image(t[3], 2), mk('span', '', 'New trophy: ' + t[1])), row);
  if (won.length > 3) e.insertBefore(mk('p', '', `and ${won.length - 3} more in the trophy room`), row);
}

// ---------- The scene: meadow, then mushroom cave, then crystal cavern ----------
const stage = (() => {
  const cv = $('cv'), x = cv.getContext('2d'), dressed = () => heroOf(progress(runs, day()).rank); let hero = dressed(), back, w = 0, h = 50, key = '', foe = null, dying = 0, hurt = 0, lunge = 0, tick = 0;
  const place = () => learning() ? (g.rooms > 2 ? 1 : 0) : g.over === 'won' ? 0 : g.deck.length > 26 ? 0 : g.deck.length > 11 ? 1 : 2;
  function paint(k) {
    const rnd = (n => () => (n = Math.imul(n ^ n >>> 13, 1540483477) + 12345 | 0, (n >>> 8 & 65535) / 65536))(k * 77 + 991);
    const P = [['#79cdf2', '#a5e2f7', '#d5f3ee', '#8fd0a0', '#6dba6a', '#5fb04a', '#4f9a43'], ['#4a3560', '#5c4274', '#6f5088', '#533a66', '#7a5638', '#a8764a', '#8a5a38'], ['#263a78', '#304c94', '#3e62ac', '#2c4482', '#4a5a9c', '#7486c4', '#5a6aa8']][k];
    return sprite(w, h, q => {
      q.r(0, 0, w, 14, '!' + P[0]); q.r(0, 14, w, 10, '!' + P[1]); q.r(0, 24, w, 15, '!' + P[2]);
      if (k === 0) {
        q.e(w * .62, 9, 5, 5, '!#fff2a0'); for (let i = 0; i < w / 45 + 1; i++) { const X = i * 47 + rnd() * 16, Y = 15 + rnd() * 6; q.e(X, Y, 8, 3, '!#ffffff'); q.e(X + 4, Y - 2, 5, 3, '!#ffffff'); }
        for (let i = -1; i < w / 34 + 1; i++) q.e(i * 36 + rnd() * 10, 40, 24, 13 + rnd() * 4, '!' + P[3]);
        for (let i = -1; i < w / 26 + 1; i++) q.e(i * 28 + rnd() * 9, 44, 19, 10 + rnd() * 2, '!' + P[4]);
        for (let X = 2; X < w; X += 15 + rnd() * 12) { if (Math.abs(X - w / 2) < 22) continue; q.r(X - 1, 31, 3, 8, '#7a4a2c'); q.e(X, 27, 6 + rnd() * 2, 6, rnd() > .75 ? '#f0a0b8' : '#3f9a48'); q.e(X - 1, 23, 4, 4, '#4fae52'); }
        const c = Math.round(w / 2); q.r(c - 13, 20, 27, 19, '#9a92a0'); q.r(c - 9, 16, 19, 5, '#9a92a0'); for (const [a, b] of [[-11, 23], [8, 25], [-12, 31], [9, 33], [-5, 18], [3, 17]]) q.r(c + a, b, 4, 2, '#b4acb8'); q.e(c, 30, 6, 7, '!#2a1c34'); q.r(c - 6, 30, 13, 9, '!#2a1c34'); q.r(c - 4, 35, 9, 2, '!#4a3850'); q.r(c - 2, 32, 5, 1, '!#3a2a44');
        for (const s of [-10, 9]) { q.r(c + s, 27, 2, 5, '#7a4a2c'); q.r(c + s, 24, 2, 3, '!#ffb03a'); q.p(c + s, 24, '!#fff2a0'); }
      } else {
        for (let X = 0; X < w; X += 6 + rnd() * 7) { const L = 4 + rnd() * 13; q.f([[X - 4, 0], [X + 4, 0], [X, Math.round(L)]], P[3]); }
        for (let X = 4; X < w; X += 12 + rnd() * 16) {
          if (k === 1) { const H = 8 + rnd() * 9 | 0, c = ['#e0587a', '#f0a03a', '#4ac0b0'][rnd() * 3 | 0]; q.r(X - 1, 39 - H, 3, H, '#efe0c0'); q.e(X, 38 - H, 6, 4, c); q.r(X - 6, 39 - H, 13, 2, c); q.p(X - 2, 36 - H, W); q.p(X + 3, 37 - H, W); }
          else { const H = 9 + rnd() * 13 | 0, c = ['#5ae0f0', '#c08af8', '#f890c8'][rnd() * 3 | 0]; X = Math.round(X); q.f([[X, 38 - H], [X + 4, 42 - H], [X + 3, 39], [X - 3, 39], [X - 4, 42 - H]], c); q.l(X, 40 - H, X - 1, 37, '!#ffffff'); q.f([[X + 7, 30], [X + 10, 33], [X + 9, 39], [X + 5, 39]], c); }
        }
      }
      q.r(0, 38, w, 12, '!' + P[5]); q.r(0, 38, w, 1, '!' + lite(P[5])); q.r(0, 47, w, 3, '!' + P[6]);
      for (let i = 0; i < w / 2.5; i++) { const X = rnd() * w, Y = 40 + rnd() * 6; q.r(X, Y, 2, 1, '!' + (rnd() > .5 ? P[6] : lite(P[5]))); if (k === 0 && rnd() > .88) { q.p(X, Y - 1, '!' + ['#ffffff', '#ffd84a', '#f08ab0'][rnd() * 3 | 0]); } }
    }, null);
  }
  function frame() {
    if (!back) return; x.clearRect(0, 0, w, h); x.drawImage(back, 0, 0); const c = Math.min(w / 2, 100), mid = w / 2, hx = Math.round(mid - c * .62 - 12 + (lunge > 0 ? 10 : 0) - (hurt > 0 ? 3 : 0)), bob = calm.matches ? 0 : tick >> 2 & 1;
    x.fillStyle = '#00000038'; x.fillRect(hx + 4, 43, 17, 2);
    if (g.weapon && !g.over) x.drawImage(art(g.weapon), hx + 13, 15 + bob + (lunge > 0 ? 5 : 0), 18, 18);
    if (g.over === 'lost') { x.save(); x.translate(hx + 12, 38); x.rotate(-Math.PI / 2); x.drawImage(hero, -7, -12); x.restore(); } else x.drawImage(hero, hx, 21 + bob);
    const f = dying > 0 ? foe : sel !== null && g.room[sel] || null;
    if (f && !g.over || dying > 0) { const fx = Math.round(mid + c * .62 - 12), mob = isFoe(f); if (dying > 0 && dying % 2) return; x.fillStyle = '#00000038'; x.fillRect(fx + 3, 43, 18, 2); x.drawImage(art(f), fx + (dying > 0 ? 5 : 0), (mob ? 21 : 19) + (bob ^ 1)); }
  }
  setInterval(() => { if (document.hidden) return; tick++; if (dying > 0) dying--; if (hurt > 0) hurt--; if (lunge > 0) lunge--; frame(); }, 110);
  return { dress() { hero = dressed(); }, set() { const px = PX(), nw = Math.ceil(document.documentElement.clientWidth / px), k = place() + ':' + nw; if (k !== key) { key = k; w = nw; cv.width = w; cv.height = h; cv.style.width = w * px + 'px'; cv.style.height = h * px + 'px'; back = paint(place()); } document.body.style.backgroundColor = ['#2f7a4a', '#7a3444', '#33468a'][place()]; document.body.dataset.place = place(); frame(); },
    hit(f, d) { foe = f; dying = 6; lunge = 3; hurt = d ? 4 : 0; if (d && !calm.matches) { const s = $('cv'); s.classList.remove('shake'); void s.offsetWidth; s.classList.add('shake'); } } };
})();

// ---------- Controls ----------
$('mode').onclick = () => { play('pick'); load(mode === 'free' ? 'daily' : 'free'); };
function settings() {
  $('bSnd').textContent = mute ? 'Off' : 'On'; $('bSnd').className = 'btn' + (mute ? '' : ' go'); $('bSnd').ariaPressed = !mute;
  $('bVib').textContent = canBuzz && !still ? 'On' : 'Off'; $('bVib').className = 'btn' + (canBuzz && !still ? ' go' : ''); $('bVib').ariaPressed = canBuzz && !still; $('bVib').disabled = !canBuzz;
  $('vibNote').textContent = canBuzz ? 'Damage buzzes longer the harder you’re hit. Tap one to try it:' : 'This browser doesn’t let web pages vibrate. iPhones don’t support it; Android phones usually do.';
  $('tries').hidden = !canBuzz; if (!$('dSet').open) $('dSet').showModal();
}
$('tries').replaceChildren(...[['Pick a weapon', 'weapon', 'pick'], ['Pick a potion', 'potion', 'pick'], ['Pick a monster', 'monster', 'pick'], ['Equip', 'equip', 'equip'], ['Drink', 'drink', 'drink'], ['Block', 'block', 'block'], ['Light hit', 'slash', 'slash', 3], ['Heavy hit', 'punch', 'punch', 13], ['Run away', 'run', 'run'], ['Escape', 'won', 'won']].map(([l, b, s, d]) => btn(l, '', '', () => { buzz(b, d); play(s); })));
$('snd').onclick = settings;
$('bSnd').onclick = () => { mute = !mute; store.set('mute', mute); play('pick'); settings(); draw(); };
$('bVib').onclick = () => { still = !still; store.set('still', still); buzz('equip'); settings(); };
$('tut').onclick = () => { $('dHelp').close(); load('tutorial'); }; $('leave').onclick = () => load('free');
$('stat').onclick = () => { tab = 'hero'; told = null; stats(); }; $('help').onclick = () => $('dHelp').showModal();
$('undo').onclick = undo;
$('fresh').onclick = () => cur().moves.length ? $('dNew').showModal() : fresh(); $('yes').onclick = () => { $('dNew').close(); fresh(); };
for (const d of document.querySelectorAll('dialog')) d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-x]')) d.close(); });
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey || document.querySelector('dialog[open]')) return; const k = e.key.toLowerCase();
  if (/^[1-4]$/.test(k)) pickCard(k - 1); else if (k === 'r') act('a'); else if (k === 'u') undo();
  else if (sel !== null && 'wb'.includes(k)) act(sel + k);
  else if (k === 'enter' && sel !== null && document.activeElement?.closest('#room')) { e.preventDefault(); const c = choices(); if (c.length === 1) act(c[0][3]); }
});
let rs; addEventListener('resize', () => { clearTimeout(rs); rs = setTimeout(() => draw(), 120); });
document.addEventListener('visibilitychange', () => { if (!document.hidden && mode === 'daily' && cur().date !== day()) load('daily'); });
const boot = d => { if (d?.saves) { saves = d.saves; mode = d.mode; } load(mode === 'daily' ? 'daily' : 'free'); sync(); };
window.claude?.hot?.snapshot?.(() => ({ saves, mode }));
window.claude?.hot?.ready ? window.claude.hot.ready(boot) : boot(window.claude?.hot?.data);
}
