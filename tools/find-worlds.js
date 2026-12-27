// Searches for levels in which every friend, lantern and red piece matters.
// node tools/find-worlds.js theme seed seconds
const G = require('../engine.js'), fs = require('fs');
const T = {
  green1: { h: 6, w: 6, me: 'R', pals: ['gN'], en: ['R'], len: 5 },
  green2: { h: 7, w: 7, me: 'B', pals: ['gN', 'gR'], en: ['Q', 'R', 'N'], len: 9 },
  purple1: { h: 6, w: 6, me: 'N', pals: ['pR1'], en: ['Q'], len: 5 },
  purple2: { h: 7, w: 7, me: 'R', pals: ['pB2', 'pN1'], en: ['Q', 'R', 'B'], len: 9 },
  lamp1: { h: 6, w: 6, me: 'R', lamps: ['R'], st: ['N'], en: ['B'], len: 5 },
  lamp2: { h: 7, w: 7, me: 'R', lamps: ['B'], st: ['P', 'N'], en: ['Q', 'R'], len: 9 },
  gp1: { h: 7, w: 6, me: 'N', pals: ['gB', 'pR1'], en: ['R', 'B'], len: 7 },
  gp2: { h: 7, w: 7, me: 'R', pals: ['gN', 'pB2'], en: ['Q', 'R', 'B'], len: 10 },
  gl1: { h: 7, w: 6, me: 'N', pals: ['gR'], lamps: ['B'], en: ['Q', 'N'], len: 7 },
  gl2: { h: 7, w: 7, me: 'R', pals: ['gN'], lamps: ['R'], st: ['P'], en: ['Q', 'B', 'R'], len: 10, push: 1 },
  lp1: { h: 7, w: 6, me: 'B', pals: ['pR2'], lamps: ['R'], en: ['R', 'N'], len: 7 },
  lp2: { h: 7, w: 7, me: 'R', pals: ['pN2'], lamps: ['B'], st: ['R'], en: ['Q', 'R', 'N'], len: 10, push: 1 },
  all1: { h: 7, w: 7, me: 'R', pals: ['gN', 'pB1'], lamps: ['R'], en: ['Q', 'R'], len: 9 },
  all2: { h: 7, w: 7, me: 'R', pals: ['gB', 'pN2'], lamps: ['B'], st: ['P'], en: ['Q', 'R', 'N'], len: 12, push: 1 },
  team: { h: 7, w: 7, me: 'R', pals: ['bN'], en: ['R', 'B', 'N'], len: 9, split: 1 },
  shy: { h: 7, w: 6, me: 'R', en: ['Bs', 'N'], len: 8, scare: 1 },
  fork: { h: 6, w: 6, me: 'N', en: ['Rs', 'Bs', 'P'], len: 7, goal: 'hunt' },
  pin: { h: 7, w: 7, me: 'N', pals: ['bR'], en: ['K', 'B', 'R'], len: 8, pins: 1 },
  light: { h: 7, w: 7, me: 'R', lamps: ['B'], st: ['N'], en: ['K', 'R'], len: 8, goal: 'king', route: 9 },
  ladder: { h: 6, w: 6, me: 'R', pals: ['bR'], en: ['K', 'N', 'P'], len: 6, goal: 'mate' },
  g3: { h: 6, w: 6, me: 'N', pals: ['gR'], en: ['R'], len: 5 },
  g4: { h: 6, w: 6, me: 'R', pals: ['gB'], en: ['B', 'N'], len: 6 },
  g5: { h: 7, w: 6, me: 'B', pals: ['gN'], en: ['Q', 'R'], len: 7 },
  g6: { h: 7, w: 7, me: 'R', pals: ['gN'], en: ['R', 'B'], len: 8, beat: 3 },
  g7: { h: 7, w: 7, me: 'N', pals: ['gB'], cage: ['R'], en: ['Q', 'R'], len: 9 },
  g8: { h: 7, w: 7, me: 'R', pals: ['gN'], en: ['K', 'R', 'B'], len: 8, goal: 'king', route: 10 },
  p3: { h: 6, w: 6, me: 'R', pals: ['pN1'], en: ['Q'], len: 5 },
  p4: { h: 7, w: 6, me: 'B', pals: ['pR2'], en: ['R', 'Q'], len: 7 },
  p5: { h: 7, w: 7, me: 'N', pals: ['pR1'], cage: ['B'], en: ['Q', 'R'], len: 9 },
  p6: { h: 7, w: 7, me: 'N', pals: ['pR2', 'gB'], en: ['K', 'Q', 'R'], len: 8, goal: 'king', route: 10 },
  shy2: { h: 7, w: 6, me: 'B', pals: ['gN'], en: ['Rs', 'N'], len: 8, scare: 1 },
  team2: { h: 7, w: 7, me: 'B', pals: ['bR'], en: ['Q', 'N', 'B'], len: 8, split: 1 },
  fork2: { h: 6, w: 7, me: 'R', pals: ['pB1'], en: ['Ns', 'Bs', 'R'], len: 7, goal: 'hunt' },
  mix: { h: 7, w: 7, me: 'R', pals: ['bN'], en: ['K', 'Bs', 'R'], len: 8, goal: 'king', route: 10 },
  king4: { h: 7, w: 7, me: 'R', pals: ['gN'], lamps: ['B'], st: ['P'], en: ['K', 'R', 'N'], len: 8, goal: 'king', route: 10 },
  king6: { h: 7, w: 7, me: 'N', pals: ['bR', 'gB'], en: ['K', 'Q', 'R'], len: 8, goal: 'king', route: 10 },
  mate1: { h: 5, w: 6, me: 'Q', en: ['K', 'N'], len: 3, goal: 'mate' },
  mate2: { h: 6, w: 6, me: 'R', pals: ['bB'], en: ['K', 'R', 'P'], len: 6, goal: 'mate' },
  mate3: { h: 7, w: 6, me: 'N', pals: ['bR', 'gB'], en: ['K', 'R', 'P'], len: 7, goal: 'mate' },
  mate4: { h: 6, w: 6, me: 'R', pals: ['pR1'], lamps: ['B'], en: ['K', 'R', 'N'], len: 7, goal: 'mate' },
  smother: { h: 6, w: 6, me: 'N', pals: ['gQ'], en: ['K', 'R', 'P', 'P'], len: 6, goal: 'mate' },
  finale: { h: 7, w: 7, me: 'R', pals: ['gQ', 'pB1'], lamps: ['B'], en: ['K', 'R', 'N'], len: 9, goal: 'mate' }
};
const [, , name, sd, secs] = process.argv, C = T[name], CAP = 6000;
let seed = +sd || 1;
const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647, ri = n => Math.floor(rnd() * n), pk = a => a[ri(a.length)];
const pals = C.pals || [], lamps = C.lamps || [], st = C.st || [], cage = C.cage || [], KIND = { g: 'green', p: 'purple', b: 'blue' };
const N = 1 + pals.length + lamps.length + st.length + cage.length + C.en.length + (C.goal ? 0 : 1);
const cell = () => [ri(C.h), ri(C.w)];
function route() {
  for (;;) {
    const a = [cell()]; let d = [1, 0];
    for (let z = 0; a.length < C.route && z < 60; z++) {
      if (rnd() < .3) d = pk([[0, 1], [0, -1], [1, 0], [-1, 0]]);
      const l = a[a.length - 1], q = [l[0] + d[0], l[1] + d[1]];
      if (q[0] < 0 || q[1] < 0 || q[0] >= C.h || q[1] >= C.w || a.some(x => x + '' == q + '')) { d = pk([[0, 1], [0, -1], [1, 0], [-1, 0]]); continue; }
      a.push(q);
    }
    if (a.length == C.route) return a;
  }
}
const pinned = (L, n) => [n.at, ...n.pals.map(p => p.at)].some(q => n.enemies.some(e => e.t != 'K' &&
  G.sight(L, n, e).some(a => a + '' == q + '') && !G.attacksOf(L, n, e).some(a => a + '' == q + '')));
const row = w => Array.from({ length: C.w }, () => rnd() < w ? '#' : '.').join('');
const fresh = () => ({ w: Array.from({ length: C.h }, () => row(.3)), p: Array.from({ length: N }, cell), r: C.route && route(), v: ri(2) });
function build(g) {
  const m = g.w.map(x => [...x]);
  if (C.split) for (let r = 0; r < C.h; r++) m[r][3] = r == 3 ? '.' : m[r][3] == '.' && r % 2 ? '.' : '#';
  let i = 0; const next = () => g.p[i++], L = { map: 0, start: { type: C.me, at: next() }, available: [C.me], cages: [] };
  L.pals = pals.map(p => ({ k: KIND[p[0]], t: p[1], at: next(), ...(p[2] ? { left: +p[2] } : {}) }));
  L.lamps = lamps.map(t => ({ t, at: next() }));
  L.statues = st.map(t => ({ t, at: next() }));
  L.cages = cage.map(t => ({ t, at: next() }));
  L.enemies = C.en.map(t => ({ t: t[0], at: next(), ...(t[1] ? { shy: true } : {}) }));
  L.exit = C.goal ? [-9, -9] : next();
  if (C.beat) {
    // The first red piece patrols a straight line of C.beat tiles.
    const a = L.enemies[0].at, v = g.v ? [1, 0] : [0, 1], b = Array.from({ length: C.beat }, (_, k) => [a[0] + v[0] * k, a[1] + v[1] * k]);
    if (b.some(q => q[0] >= C.h || q[1] >= C.w) || b.slice(1).some(q => g.p.some(z => z + '' == q + ''))) return null;
    for (const q of b) m[q[0]][q[1]] = '.'; L.enemies[0].patrol = b;
  }
  if (C.route) { L.enemies[0].at = g.r[0]; L.enemies[0].route = g.r; g.p[N - C.en.length] = g.r[0]; for (const q of g.r) m[q[0]][q[1]] = '.'; }
  for (const q of g.p) m[q[0]][q[1]] = '.';
  if (new Set(g.p.map(String)).size < N) return null;
  if (C.route && g.p.some((q, k) => k != N - C.en.length && g.r.some(z => z + '' == q + ''))) return null;
  Object.assign(L, { transform: { rule: 'free' }, captured: 'statue', pushers: ['R', 'Q'], promotion: false, stars: [] });
  if (C.goal) L.goal = C.goal; if (C.pins) L.pins = true;
  L.map = m.map(x => x.join(''));
  return L;
}
function mut(g) {
  const n = JSON.parse(JSON.stringify(g));
  for (let k = 1 + ri(3); k--;) {
    if (C.route && rnd() < .08) n.r = route();
    if (C.beat && rnd() < .08) n.v = 1 - n.v;
    if (rnd() < .5) { const [r, c] = cell(); n.w[r] = n.w[r].slice(0, c) + (n.w[r][c] == '#' ? '.' : '#') + n.w[r].slice(c + 1); } else n.p[ri(N)] = cell();
  }
  return n;
}
const sol = (L, allow) => G.solve(L, G.newGame(L), allow, undefined, { cap: CAP });
function score(g) {
  const L = build(g); if (!L) return [-99];
  const s = G.newGame(L);
  if (G.settle(L, { ...s }).enemies.length < L.enemies.length || G.checked(L, s)) return [-90];
  for (const q of [s.at, ...s.pals.filter(p => p.k != 'purple').map(p => p.at)]) if (G.attackers(L, s, q).length) return [-80];
  if (s.enemies.some(e => e.shy && G.covered(L, s, e.at))) return [-80];
  const r = sol(L); if (!r) return [-50];
  const len = r.path.length;
  let v = -Math.abs(len - C.len) * (len < C.len ? 2 : 1);
  const own = r.path.filter(m => !m.who).length; v += Math.min(own, 3);
  // Shuffling back and forth is dull: every hero square should be new.
  const seen = r.path.filter(m => !m.who && m.kind != 'transform').map(m => m.to + ''); v -= (seen.length - new Set(seen).size) * 2;
  if (len < 2) return [v - 20, L, r];
  const must = ok => { v += ok ? 5 : -3; };
  for (const p of s.pals) { must(!sol(L, m => m.who !== p.id)); }
  if (pals.some(p => p[0] == 'g')) must(!sol(L, (m, n) => n.baits < pals.filter(p => p[0] == 'g').length));
  // The lantern must be needed: as plain stone the level has no solution.
  if (lamps.length) for (let i = 0; i < 2; i++) must(!sol({ ...L, lamps: [], statues: [...L.statues, ...L.lamps] }));
  if (st.length) must(!sol(L, m => m.kind != 'push'));
  // A real pin: at some point a red piece sees a hero but may not capture, and no solution avoids that.
  if (C.pins) for (let i = 0; i < 2; i++) must(!sol(L, (m, n) => m.kind == 'transform' || !pinned(L, n)));
  if (cage.length) must(!sol(L, m => m.kind != 'rescue'));
  if (C.beat) must(!sol({ ...L, enemies: L.enemies.map(({ patrol, ...e }) => e) }));
  if (C.split) must(!sol(L, m => !(m.who && m.kind == 'capture')));
  if (C.scare) must(!sol({ ...L, enemies: L.enemies.map(({ shy, ...e }) => e) }));
  if (C.goal == 'hunt') L.enemies.forEach((e, i) => { if (e.shy) must(!sol({ ...L, enemies: L.enemies.map((x, j) => j == i ? { ...x, shy: false } : x) })); });
  L.enemies.forEach((e, i) => {
    if (e.t == 'K' || e.shy) return;
    const q = sol({ ...L, enemies: L.enemies.filter((_, j) => j != i) }); v += !q || q.path.length < len ? 3 : -1;
  });
  v -= Math.max(0, L.map.join('').split('#').length - 1 - C.h * C.w * .4) * .5;
  return [v, L, r];
}
let best = [-999], t0 = Date.now(); const on = () => Date.now() - t0 < secs * 1000;
while (on()) {
  let g = fresh(), s = score(g), k = 0;
  while (k < 400 && on()) { const h = mut(g), q = score(h); if (q[0] >= s[0]) { if (q[0] > s[0]) k = 0; g = h; s = q; } k++; }
  if (s[0] > best[0]) best = s;
}
const [v, L, r] = best;
console.log(name, sd, v.toFixed(1), 'len', r.path.length, 'states', r.seen, r.path.map(m => (m.who || '') + m.kind[0] + (m.to || [m.form]).join('')).join(' '));
fs.writeFileSync(`gen-${name}-${sd}.json`, JSON.stringify(L));
