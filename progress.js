// ---------- Ranks, trophies and bestiary. Nothing extra is saved: it is all worked out by replaying finished runs. ----------
const RANKS = [ // title and the hood colour it unlocks
  ['Pickpocket', '#3f8f6a'], ['Lookout', '#4a7fc0'], ['Cutpurse', '#c8553a'], ['Burglar', '#7a5ab8'], ['Smuggler', '#d08a2e'],
  ['Swashbuckler', '#2fa0a8'], ['Highwayman', '#b83a6a'], ['Shadow', '#4a4460'], ['Master thief', '#d8b82e'], ['Legend', '#e8e2d0'],
];
const MASTER = 5; // kills needed to master a monster
const levelAt = l => 75 * l * (l - 1); // total XP needed to reach level l
const runInfo = {};
function readRun(r) {
  if (r.id in runInfo) return runInfo[r.id];
  const o = { kills: [], hurt: 0, blocked: 0, healed: 0, chain: 0, ran: 0, bare: 0, xp: r.won ? 100 + Math.max(0, r.score) * 5 : 0, bonus: 0 };
  if (r.k === 'daily') o.xp += 50;
  try {
    const g = start(r.id);
    for (const m of String(r.moves || '').split(' ').filter(Boolean)) {
      step(g, m); const e = g.ev;
      if (e.t === 'run') o.ran++;
      if (e.t === 'drink') o.healed += e.h;
      if (e.t !== 'fight') continue;
      o.hurt += e.d; if (e.how === 'w') { o.blocked += e.c.v - e.d; o.chain = Math.max(o.chain, g.slain.length); }
      if (g.hp <= 0) continue; // the monster that got you doesn't count as slain
      o.kills.push({ k: e.c.s + e.c.v, d: e.d }); o.xp += e.c.v; if (e.how === 'b') o.bare = Math.max(o.bare, e.c.v);
    }
    o.bonus = g.bonus || 0;
  } catch {}
  return runInfo[r.id] = o;
}
const dayBefore = d => { const x = new Date(d + 'T12:00'); x.setDate(x.getDate() - 1); return [x.getFullYear(), x.getMonth() + 1, x.getDate()].map(n => String(n).padStart(2, '0')).join('-'); };
function progress(runs, today) {
  const p = { runs: runs.length, wins: 0, streak: 0, bestStreak: 0, best: null, xp: 0, slain: 0, blocked: 0, healed: 0, hurt: 0, chain: 0, bare: 0, maxBlock: 0, bonus: 0, clean: 0, brave: 0, close: 0, foes: {}, dailies: 0, dailyBest: 0, dailyNow: 0 };
  const days = new Set();
  for (const r of [...runs].sort((a, b) => a.t - b.t)) {
    const i = readRun(r); p.xp += i.xp; p.best = p.best === null ? r.score : Math.max(p.best, r.score);
    p.streak = r.won ? p.streak + 1 : 0; p.bestStreak = Math.max(p.bestStreak, p.streak);
    p.slain += i.kills.length; p.blocked += i.blocked; p.healed += i.healed; p.hurt += i.hurt; p.chain = Math.max(p.chain, i.chain); p.bare = Math.max(p.bare, i.bare); p.maxBlock = Math.max(p.maxBlock, i.blocked);
    for (const { k, d } of i.kills) { const f = p.foes[k] ??= { n: 0, d: 0 }; f.n++; f.d += d; }
    if (r.won) { p.wins++; if (i.bonus) p.bonus++; if (!Number(r.undos)) p.clean++; if (!i.ran) p.brave++; if (r.score <= 3) p.close++; }
    if (r.k === 'daily') days.add(String(r.id).slice(6));
  }
  p.dailies = days.size;
  for (const d of days) { let n = 1, x = d; while (days.has(x = dayBefore(x))) n++; p.dailyBest = Math.max(p.dailyBest, n); }
  for (let x = days.has(today) ? today : dayBefore(today); days.has(x); x = dayBefore(x)) p.dailyNow++;
  p.level = 1; while (p.xp >= levelAt(p.level + 1)) p.level++;
  p.from = levelAt(p.level); p.to = levelAt(p.level + 1); p.rank = RANKS[Math.min(p.level, RANKS.length) - 1];
  p.kinds = Object.keys(p.foes).length; p.mastered = Object.values(p.foes).filter(f => f.n >= MASTER).length; p.dragons = (p.foes.c14?.n || 0) + (p.foes.s14?.n || 0);
  return p;
}
// id, name, what to do, picture (a card, or an icon name), current value, goal
const TROPHIES = [
  ['first', 'Into the dark', 'Finish a run', { s: 'd', v: 2 }, p => p.runs, 1],
  ['out', 'Daylight', 'Escape the dungeon', { s: 'd', v: 6 }, p => p.wins, 1],
  ['three', 'Hat-trick', 'Escape three times in a row', { s: 'c', v: 11 }, p => p.bestStreak, 3],
  ['ten', 'Regular', 'Escape 10 times', { s: 'd', v: 9 }, p => p.wins, 10],
  ['clean', 'No regrets', 'Escape without using undo', { s: 'd', v: 3 }, p => p.clean, 1],
  ['brave', 'Never back down', 'Escape without running from a room', { s: 'c', v: 13 }, p => p.brave, 1],
  ['close', 'By a thread', 'Escape with 3 health or less', 'half', p => p.close, 1],
  ['full', 'Rude health', 'Score 20 or more', 'full', p => Math.max(0, p.best ?? 0), 20],
  ['last', 'One for the road', 'Earn the bonus: finish on a potion at full health', { s: 'h', v: 10 }, p => p.bonus, 1],
  ['bare', 'Bare knuckles', 'Beat a 10 or higher barehanded and survive', { s: 'c', v: 10 }, p => p.bare >= 10 ? 1 : 0, 1],
  ['chain', 'Well-oiled blade', 'Slay 5 monsters with one weapon', { s: 'd', v: 8 }, p => p.chain, 5],
  ['wall', 'Brick wall', 'Block 100 damage in one run', { s: 'd', v: 7 }, p => p.maxBlock, 100],
  ['dragon', 'Dragon slayer', 'Slay 5 dragons', { s: 'c', v: 14 }, p => p.dragons, 5],
  ['zoo', 'Monster scholar', 'Master all 26 monsters by slaying each one 5 times', { s: 's', v: 9 }, p => p.mastered, 26],
  ['habit', 'Creature of habit', 'Play the daily three days in a row', { s: 's', v: 3 }, p => p.dailyBest, 3],
  ['month', 'Local hero', 'Play 30 dailies', 'cup', p => p.dailies, 30],
];
const hasWon = (t, p) => t[4](p) >= t[5];
if (typeof module !== 'undefined') module.exports = { progress, readRun, levelAt, TROPHIES, RANKS, hasWon };
