// Does every special piece do its job? Each job is switched off on its own and the level is solved again:
//   purple   red sees straight through it        green   a win in which red never takes it
//   blue     the friend is not there             lamp    a win in which its light removes nothing
//   statue   it can't be pushed                  cage    the piece inside is never used
//   still    a friend that is never moved          helpers  everything above gone at once
//   red      the red piece is not there (then the level should get shorter)
// extra: how many moves longer the shortest win gets. Infinity: no win without it. A job counts when extra >= 2.
const G = require('../engine.js');
module.exports = (L, cap = 60000, reds = false) => {
  const len = (l, allow) => { const r = G.solve(l, G.newGame(l), allow, undefined, { cap }); return r ? r.path.length : Infinity; };
  const base = len(L), out = [], s0 = G.newGame(L), add = (what, l, allow) => out.push({ what, extra: len(l, allow) - base });
  if (base === Infinity) return null;
  const without = (k, i) => ({ ...L, [k]: L[k].filter((x, j) => j !== i) });
  s0.pals.forEach((p, i) => {
    if (p.k === 'purple') add('purple ' + p.t, { ...L, glass: [p.id] });
    if (p.k === 'green') add('green ' + p.t, L, (m, n) => n.pals.some(x => x.id === p.id) || !(n.last?.bait));
    add('still ' + p.k + ' ' + p.t, L, m => m.who !== p.id);
    if (p.k === 'blue') add('blue ' + p.t, { ...L, pals: L.pals.map((x, j) => j === i ? null : x).filter(Boolean) });
  });
  (L.lamps || []).forEach((l, i) => add('lamp ' + l.t, L.lamps.length > 1 ? { ...without('lamps', i), statues: [...(L.statues || []), l] } : L, L.lamps.length > 1 ? undefined : (m, n) => !n.burnt?.length));
  if (L.statues?.length) add('statue', L, m => m.kind !== 'push');
  (L.cages || []).forEach(c => add('cage ' + c.t, L, m => m.form !== c.t || m.kind !== 'transform'));
  const kinds = [L.pals, L.lamps, L.cages].filter(x => x?.length).length + (L.pals?.length > 1);
  if (kinds > 1) add('helpers', { ...L, pals: [], lamps: [], statues: [], cages: [] });
  if (reds) L.enemies.forEach((e, i) => { if (!(L.goal && (e.t === 'K' || L.goal === 'clear'))) out.push({ what: 'red ' + e.t + ' ' + e.at, red: true, extra: base - len(without('enemies', i)) }); });
  return out;
};
if (require.main === module) for (const w of require('../levels.js')) w.levels.forEach((L, i) => {
  const t = Date.now(), r = module.exports(L), weak = r && r.filter(x => !(x.extra >= 2));
  if (!r || weak.length) console.log(w.name, i + 1, w.parts[i >> 3], L.id, r ? r.map(x => x.what + ' ' + x.extra).join(', ') : 'too big', Date.now() - t + 'ms');
});
