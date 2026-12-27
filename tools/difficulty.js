// How hard is a level? Walks every reachable position, then follows the shortest solution and adds up:
// spot  - how hard the right move is to find (bits: log2 of all choices / best choices, per step)
// fatal - the share of choices per step that lose at once or make the level unwinnable
const G = require('../engine.js');
function difficulty(L, cap = 40000) {
  const key = s => JSON.stringify([s.at, s.form, s.have, s.pawnMoved, s.enemies.map(e => [e.id, e.at, e.step]), s.statues.map(x => [x.id, x.at]), s.pals, s.cages.length]);
  const s0 = G.newGame(L), id = new Map([[key(s0), 0]]), S = [s0], out = [], back = [[]], won = [];
  for (let i = 0; i < S.length && i < cap; i++) {
    out[i] = [];
    if (S[i].won) { won.push(i); continue; }
    const next = G.moves(L, S[i]).map(m => G.play(L, S[i], m));
    for (const t of S[i].have) if (G.canTransform(L, S[i], t)) next.push(G.transform(S[i], t));
    for (const n of next) {
      if (n.lost) { out[i].push(-1); continue; }
      const k = key(n); let j = id.get(k);
      if (j === undefined) { j = S.length; id.set(k, j); S.push(n); back.push([]); }
      out[i].push(j); back[j].push(i);
    }
  }
  const d = Array(S.length).fill(Infinity), q = [...won]; for (const w of won) d[w] = 0;
  for (let i = 0; i < q.length; i++) for (const p of back[q[i]]) if (d[p] === Infinity) { d[p] = d[q[i]] + 1; q.push(p); }
  let spot = 0, fatal = 0;
  for (let i = 0; d[i] > 0;) {
    const good = out[i].filter(j => j >= 0 && d[j] === d[i] - 1);
    spot += Math.log2(out[i].length / good.length);
    fatal += out[i].filter(j => j < 0 || (d[j] === Infinity && j < cap)).length / out[i].length;
    i = good[0];
  }
  return { steps: d[0], spot, fatal, states: S.length, score: spot + 2 * fatal };
}
module.exports = difficulty;
if (require.main === module) for (const w of require('../levels.js')) {
  console.log('\n' + w.name);
  for (const l of w.levels) { const r = difficulty(l); console.log(`${r.score.toFixed(1).padStart(5)}  steps ${r.steps}  spot ${r.spot.toFixed(1)}  fatal ${r.fatal.toFixed(1)}  ${l.name}`); }
}
