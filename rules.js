// ---------- Scoundrel rules. A run is a seed plus a list of moves, so undo is just "replay one fewer". ----------
// Moves: 'a' = avoid the room, or slot + action: '0w' fight with weapon, '1b' fight barehanded, '2u' use (equip or drink)
const TUTORIAL = 'd5 c8 s6 h7 c10 h3 s4 s14 c13 s12 d9 c9 h8 s2'; // stacked deck for the guided run
function shuffled(seed) {
  if (seed === 'tutorial') return TUTORIAL.split(' ').map(t => ({ s: t[0], v: +t.slice(1) }));
  let h = 2166136261; for (const ch of seed) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
  const rnd = () => { h = h + 0x6D2B79F5 | 0; let t = Math.imul(h ^ h >>> 15, 1 | h); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const deck = [];
  for (const s of 'cs') for (let v = 2; v <= 14; v++) deck.push({ s, v });
  for (const s of 'dh') for (let v = 2; v <= 10; v++) deck.push({ s, v });
  for (let i = deck.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [deck[i], deck[j]] = [deck[j], deck[i]]; }
  return deck;
}
const isFoe = c => c.s === 'c' || c.s === 's';
function fill(g) { g.dealt = []; for (let i = 0; i < 4; i++) if (!g.room[i] && g.deck.length) { g.room[i] = g.deck.shift(); g.dealt.push(i); } g.rooms++; g.fresh = true; g.drunk = false; }
function start(seed) { const g = { deck: shuffled(seed), room: [null, null, null, null], hp: 20, weapon: null, last: null, slain: [], discard: [], rooms: 0, ran: false, fresh: true, drunk: false, over: null, ev: null, cleared: 0, dealt: [] }; fill(g); return g; }
const canRun = g => !g.over && g.fresh && !g.ran && g.deck.length > 0;
const weaponOk = (g, c) => !!g.weapon && (g.last === null || c.v <= g.last);
const harm = (g, c, how) => how === 'w' ? Math.max(0, c.v - g.weapon.v) : c.v;
function step(g, m) {
  if (g.over) throw Error('run is over');
  g.dealt = [];
  if (m === 'a') { if (!canRun(g)) throw Error('cannot run'); g.deck.push(...g.room.filter(Boolean)); g.room = [null, null, null, null]; g.ran = true; g.ev = { t: 'run' }; fill(g); return g; }
  const i = +m[0], how = m[1], c = g.room[i]; if (!c) throw Error('empty slot');
  if (isFoe(c)) {
    if (how !== 'b' && !(how === 'w' && weaponOk(g, c))) throw Error('bad fight');
    const d = harm(g, c, how); g.hp = Math.max(0, g.hp - d); g.ev = { t: 'fight', how, d, c, i };
    if (how === 'w') { g.last = c.v; g.slain.push(c); } else g.discard.push(c);
  } else if (how !== 'u') throw Error('bad use');
  else if (c.s === 'd') { if (g.weapon) g.discard.push(g.weapon, ...g.slain); g.weapon = c; g.last = null; g.slain = []; g.ev = { t: 'equip', c, i }; }
  else { const h = g.drunk ? 0 : Math.min(20 - g.hp, c.v); g.ev = { t: 'drink', h, waste: g.drunk, c, i }; g.hp += h; g.discard.push(c); }
  const second = c.s === 'h' && g.drunk; if (c.s === 'h') g.drunk = true;
  g.room[i] = null; g.fresh = false; g.cleared++;
  const left = g.room.filter(Boolean);
  if (g.hp <= 0) { g.over = 'lost'; g.score = -[...left, ...g.deck].filter(isFoe).reduce((a, x) => a + x.v, 0) || 0; }
  else if (!left.length && !g.deck.length) { g.over = 'won'; g.bonus = c.s === 'h' && !second && g.hp === 20 ? c.v : 0; g.score = g.hp + g.bonus; }
  else if (left.length === 1 && g.deck.length) { g.ran = false; fill(g); }
  return g;
}
const replay = (seed, moves) => moves.reduce(step, start(seed));
if (typeof module !== 'undefined') module.exports = { shuffled, start, step, replay, canRun, weaponOk, harm, isFoe };
