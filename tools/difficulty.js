// How hard is a level, and how much freedom does it give? It maps every position a player can reach, then lets a
// careful beginner wander through it: someone who never steps onto a danger tile, likes to try new things and
// starts again when lost. More tries needed means harder.
//   effort  moves that player needs on average before the first win
//   score   effort on a scale where +10 is twice as hard
//   open    share of the safe moves after which you can still win (1 = you can't get stuck)
//   choice  safe moves to choose from in an average position
//   grip    along the shortest win: the share of safe moves that keep a win possible (low = nearly forced)
//   only    along the shortest win: moments with just one move that still wins
//   ways    number of different routes that are at most two steps longer than the shortest
const G = require('../engine.js');
// Levels with too many positions to map: let the same beginner play them directly.
function wander(L, tries = 60) {
  const key = G.keyOf(L), seen = new Map(), near = s => { const k = key(s); if (!seen.has(k)) { if (seen.size > 150000) seen.clear(); seen.set(k, [s, G.nexts(L, s).map(x => x[1])]); } return seen.get(k); };
  const steps = G.solve(L, G.newGame(L), undefined, undefined, { cap: 400000 }).path.length, limit = Math.max(30, steps * 4);
  let seed = 7, total = 0, wins = 0, picks = 0, at = 0; const rnd = () => (seed = seed * 48271 % 2147483647) / 2147483647;
  while (wins < tries && total < 4e6) { let s = G.newGame(L), prev = '', k = 0; const been = new Set([key(s)]);
    for (; k < limit && !s.won; k++) { const to = near(s)[1]; if (!to.length) break; at++; picks += to.length;
      const w = to.map(n => { const i = key(n); return i === prev ? .1 : been.has(i) ? .5 : 2; }); let x = rnd() * w.reduce((a, b) => a + b), c = 0; while (c < to.length - 1 && (x -= w[c]) > 0) c++;
      prev = key(s); s = to[c]; been.add(key(s)); }
    total += Math.max(k, 1); wins += s.won; }
  return { states: seen.size, steps, choice: picks / at, effort: total / Math.max(wins, 1), score: Math.log2(total / Math.max(wins, 1)) * 10 };
}
module.exports = (L, cap = 60000, tries = 300, big = tries > 100) => {
  const key = G.keyOf(L), ids = new Map(), nodes = [], add = s => { const k = key(s); let i = ids.get(k); if (i === undefined) { ids.set(k, i = nodes.length); nodes.push({ s, to: [], from: [], d: Infinity }); } return i; };
  add(G.newGame(L));
  for (let i = 0; i < nodes.length; i++) {
    if (nodes.length > cap) return big ? wander(L) : { states: nodes.length, over: true, score: Infinity };
    const n = nodes[i];
    if (!n.s.won) for (const [, x] of G.nexts(L, n.s)) { const j = add(x); if (j !== i && !n.to.includes(j)) { n.to.push(j); nodes[j].from.push(i); } }
  }
  const q = []; nodes.forEach((n, i) => { if (n.s.won) { n.d = 0; q.push(i); } });
  for (const i of q) for (const j of nodes[i].from) if (nodes[j].d === Infinity) { nodes[j].d = nodes[i].d + 1; q.push(j); }
  const steps = nodes[0].d; if (steps === Infinity) return { states: nodes.length, steps, score: Infinity };
  let good = 0, all = 0, live = 0; nodes.forEach(n => { if (n.d < Infinity && n.d) live++; if (n.d < Infinity) for (const j of n.to) { all++; good += nodes[j].d < Infinity; } });
  // Levels with a number of moves: spare is how many you can waste, and the beginner's chance can be worked out exactly.
  const picks = L.promotion === 'choose' ? 1 : 0, spare = L.limit ? L.limit + picks - steps : 0;
  let grip = 0, only = 0;
  for (let i = 0; nodes[i].d;) { const to = nodes[i].to, ok = to.filter(j => nodes[j].d <= (L.limit ? nodes[i].d - 1 + spare : 1e9)).length; grip += ok / to.length / steps; only += ok === 1 && to.length > 1; i = to.find(j => nodes[j].d === nodes[i].d - 1); }
  let now = new Map([[0, 1]]), ways = 0;
  for (let k = 0; k <= steps + 2; k++) { const nx = new Map(); for (const [i, c] of now) { if (!nodes[i].d) { ways += c; continue; }
    for (const j of nodes[i].to) if (nodes[j].d + k + 1 <= steps + 2) nx.set(j, (nx.get(j) || 0) + c); } now = nx; }
  if (L.limit) {
    let p = nodes.map(n => +!n.d); for (let k = 0; k < L.limit + picks; k++) p = nodes.map((n, i) => !n.d ? 1 : n.to.length ? n.to.reduce((a, j) => a + p[j], 0) / n.to.length : 0);
    return { states: nodes.length, steps, open: good / all, grip, only, choice: all / live, ways, effort: L.limit / p[0], score: Math.log2(L.limit / p[0]) * 10 };
  }
  let seed = 7, total = 0; const rnd = () => (seed = seed * 48271 % 2147483647) / 2147483647, limit = Math.max(30, steps * 4);
  let wins = 0;
  for (let t = 0; t < tries && total < tries * 3000; t++) for (;;) {
    let i = 0, prev = -1, k = 0; const been = new Set([0]);
    for (; k < limit && nodes[i].d; k++) {
      const to = nodes[i].to; if (!to.length) break;
      const w = to.map(j => j === prev ? .1 : been.has(j) ? .5 : 2); let x = rnd() * w.reduce((a, b) => a + b); let c = 0; while (c < to.length - 1 && (x -= w[c]) > 0) c++;
      prev = i; i = to[c]; been.add(i);
    }
    total += Math.max(k, 1); if (!nodes[i].d) { wins++; break; } if (total >= tries * 3000) break;
  }
  const effort = total / Math.max(wins, 1);
  return { states: nodes.length, steps, open: good / all, grip, only, choice: all / live, ways, effort, score: Math.log2(effort) * 10 };
};
if (require.main === module) for (const w of require('../levels.js')) { console.log('\n' + w.name); w.levels.forEach((L, i) => {
  if (w.parts && i % 8 === 0) console.log('  ' + w.parts[i / 8]);
  const r = module.exports(L); console.log('  ' + String(i + 1).padStart(3) + ' ' + L.id.padEnd(26) + (r.score || 0).toFixed(1).padStart(6) + '  steps ' + r.steps + '  open ' + (r.open?.toFixed(2) || '   ?') + '  choice ' + (r.choice || 0).toFixed(1) + '  ways ' + r.ways + '  positions ' + r.states); }); }
