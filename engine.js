// Chess Adventure rules engine. No drawing code here: the page only reads what this returns.

const ORTH = [[-1, 0], [0, 1], [1, 0], [0, -1]], DIAG = [[-1, -1], [-1, 1], [1, 1], [1, -1]];
const STEPS = {
  R: { d: ORTH, slide: true }, B: { d: DIAG, slide: true }, Q: { d: [...ORTH, ...DIAG], slide: true },
  K: { d: [...ORTH, ...DIAG] }, N: { d: [[-2, -1], [-2, 1], [-1, 2], [1, 2], [2, 1], [2, -1], [1, -2], [-1, -2]] }
};
const same = (a, b) => a[0] === b[0] && a[1] === b[1];

function newGame(L) {
  return { at: L.start.at, form: L.start.type, have: [...L.available], cages: L.cages, enemies: L.enemies.map((e, id) => ({ ...e, id })),
    statues: [], pawnMoved: false, moves: 0, swaps: 0, pushes: 0, captures: 0, won: false };
}
const open = (L, [r, c]) => !!L.map[r] && L.map[r][c] === '.';
const find = (list, q) => list.find(x => same(x.at, q));
const solid = (s, q) => find(s.enemies, q) || find(s.statues, q) || find(s.cages, q);

// Squares one enemy controls. The player never shields the squares behind them.
function attacksOf(L, s, e) {
  const out = [];
  // Enemy pawns face the player, so they strike downwards.
  const { d, slide } = e.t === 'P' ? { d: [[1, -1], [1, 1]] } : STEPS[e.t];
  for (const [dr, dc] of d) {
    let q = [e.at[0] + dr, e.at[1] + dc];
    while (open(L, q)) {
      out.push(q);
      if (!slide || solid(s, q)) break;
      q = [q[0] + dr, q[1] + dc];
    }
  }
  return out;
}
const attackers = (L, s, q) => s.enemies.filter(e => attacksOf(L, s, e).some(a => same(a, q)));

function apply(L, s, m) {
  const n = { ...s, at: m.to, moves: s.moves + 1 };
  if (s.form === 'P') n.pawnMoved = true;
  if (m.kind === 'capture') {
    const e = find(s.enemies, m.to);
    n.enemies = s.enemies.filter(x => x !== e);
    n.captures++;
    // The captured piece turns to stone on the square the attack came from.
    if (L.captured === 'statue') n.statues = [...s.statues, { ...e, at: s.at }];
  }
  if (m.kind === 'push') {
    n.statues = s.statues.map(x => same(x.at, m.to) ? { ...x, at: m.pushTo } : x);
    n.pushes++;
  }
  if (m.kind === 'rescue') {
    const g = find(s.cages, m.to);
    n.cages = s.cages.filter(x => x !== g);
    n.have = [...new Set([...s.have, g.t])];
  }
  if (L.promotion && s.form === 'P' && m.to[0] === 0) { n.form = 'Q'; n.have = [...new Set([...n.have.filter(t => t !== 'P'), 'Q'])]; }
  n.won = L.goal === 'king' ? !n.enemies.some(e => e.route) : same(m.to, L.exit);
  return n;
}
// A full turn: the player's move, then the enemy's answer. Stopping on a watched square is fatal.
// A running king takes one step of his route per move, and waits if a piece stands in his way.
function play(L, s, m) {
  const n = apply(L, s, m), by = m.watchers[0];
  if (n.won && L.goal === 'king') return n;
  if (by) {
    n.won = false;
    n.lost = { t: by.t, id: by.id, from: by.at };
    n.enemies = n.enemies.map(e => e.id === by.id ? { ...e, at: m.to } : e);
    return n;
  }
  const k = n.enemies.find(e => e.route);
  if (k) {
    const step = (k.step || 0) + 1, to = k.route[step];
    if (!solid(n, to) && !same(to, n.at)) {
      n.enemies = n.enemies.map(e => e === k ? { ...k, step, at: to } : e);
      if (step === k.route.length - 1) n.lost = { t: 'K', id: k.id, escaped: true };
    }
  }
  // Patrols walk their beat there and back, one tile per move, and also wait when blocked.
  for (const e of n.enemies) if (e.patrol) {
    const { step, at: to } = nextBeat(e);
    if (!solid(n, to) && !same(to, n.at)) n.enemies = n.enemies.map(x => x === e ? { ...e, step, at: to } : x);
  }
  return n;
}
function nextBeat(e) {
  const last = e.patrol.length - 1, step = ((e.step || 0) + 1) % (2 * last);
  return { step, at: e.patrol[step <= last ? step : 2 * last - step] };
}

// Every square the current form can reach. m.watchers lists enemies that make it forbidden.
function moves(L, s) {
  if (s.won || s.lost) return [];
  const out = [], [r, c] = s.at;
  const add = (to, kind, pushTo) => out.push({ to, kind, pushTo });
  const enter = q => find(s.enemies, q) ? 'capture' : find(s.cages, q) ? 'rescue' : 'move';
  if (s.form === 'P') {
    const a = [r - 1, c], b = [r - 2, c];
    if (open(L, a) && !find(s.enemies, a) && !find(s.statues, a)) {
      add(a, enter(a));
      if (!s.pawnMoved && !solid(s, a) && open(L, b) && !solid(s, b)) add(b, 'move');
    }
    for (const q of [[r - 1, c - 1], [r - 1, c + 1]]) if (find(s.enemies, q)) add(q, 'capture');
  } else {
    const { d, slide } = STEPS[s.form];
    for (const [dr, dc] of d) {
      let q = [r + dr, c + dc];
      while (open(L, q)) {
        if (find(s.statues, q)) {
          const p = [q[0] + dr, q[1] + dc];
          if (L.pushers.includes(s.form) && open(L, p) && !solid(s, p) && !same(p, L.exit)) add(q, 'push', p);
          break;
        }
        add(q, enter(q));
        if (!slide || solid(s, q)) break;
        q = [q[0] + dr, q[1] + dc];
      }
    }
  }
  // A plain move changes no line of sight, so those share one attack map.
  let zones;
  for (const m of out) {
    if (m.kind !== 'move') { m.watchers = attackers(L, apply(L, s, m), m.to); continue; }
    zones = zones || s.enemies.map(e => [e, attacksOf(L, s, e)]);
    m.watchers = zones.filter(z => z[1].some(a => same(a, m.to))).map(z => z[0]);
  }
  return out;
}

function canTransform(L, s, t) {
  if (s.won || s.lost || t === s.form || !s.have.includes(t)) return false;
  const x = L.transform;
  if (x.rule === 'tiles') return x.tiles.some(q => same(q, s.at));
  if (x.rule === 'limited') return s.swaps < x.max;
  return true;
}
const transform = (s, t) => ({ ...s, form: t, swaps: s.swaps + 1 });

// run.blind: watched tiles stayed hidden and the player was never captured in this attempt.
const earned = (L, s, run = {}) => !s.won ? [] : L.stars.filter(x =>
  (!x.finishAs || s.form === x.finishAs) && (!x.blind || run.blind) && s.captures >= (x.minCaptures || 0) &&
  s.pushes <= (x.maxPushes ?? 99) && s.swaps <= (x.maxSwaps ?? 99) && s.captures <= (x.maxCaptures ?? 99) &&
  s.moves <= (x.maxMoves ?? 999)).map(x => x.id);
// Stars this attempt can no longer earn.
const missed = (L, s, run = {}) => L.stars.filter(x => (x.blind && !run.blind) || s.pushes > (x.maxPushes ?? 99) ||
  s.swaps > (x.maxSwaps ?? 99) || s.captures > (x.maxCaptures ?? 99) || s.moves > (x.maxMoves ?? 999)).map(x => x.id);
// Shortest way to win that also earns every star still open, or just the shortest win if there is none.
function bestWay(L, s, cap = 60000) {
  const open = L.stars.filter(x => !x.blind && !missed(L, s, { blind: true }).includes(x.id)).map(x => x.id);
  const count = n => ['Swaps', 'Pushes', 'Captures', 'Moves'].map(k => L.stars.some(x => x['max' + k]) ? n[k.toLowerCase()] : '').join();
  const ok = n => !missed(L, n, { blind: true }).some(i => open.includes(i));
  return solve(L, s, (m, n) => ok(n), n => { const g = earned(L, n); return n.won && open.every(i => g.includes(i)); }, { extra: count, cap })
    || solve(L, s, undefined, undefined, { cap });
}
function tipFor(L, s) {
  return L.tips.find(({ when: w }) => (w.moves === undefined || s.moves === w.moves) && (!w.lacks || !s.have.includes(w.lacks)) &&
    (!w.not || !s.have.includes(w.not)) && (w.maxCaptures === undefined || s.captures <= w.maxCaptures) &&
    (!w.form || s.form === w.form) && (!w.unwatched || !attackers(L, s, w.unwatched).length)).text;
}

// Breadth-first search for the shortest way to the exit; a transformation counts as one action.
function solve(L, s0, allow = () => true, goal = s => s.won, { extra = () => '', cap = Infinity } = {}) {
  const key = s => s.at + s.form + s.have + s.pawnMoved + '|' + s.enemies.map(e => e.id + (e.route || e.patrol ? '@' + (e.step || 0) : '')) + '|' + s.statues.map(x => x.id + ':' + x.at)
    + '|' + s.cages.map(x => x.at) + '|' + (L.transform.rule === 'limited' ? s.swaps : '') + extra(s);
  const seen = new Set([key(s0)]), q = [{ s: s0 }];
  for (let i = 0; i < q.length && i < cap; i++) {
    const { s } = q[i];
    if (goal(s)) { const path = []; for (let x = q[i]; x.by; x = x.up) path.unshift(x.by); return { path, end: s, seen: seen.size }; }
    const next = moves(L, s).filter(m => !m.watchers.length).map(m => [m, play(L, s, m)]).filter(x => !x[1].lost);
    for (const t of s.have) if (canTransform(L, s, t)) next.push([{ kind: 'transform', form: t }, transform(s, t)]);
    for (const [by, n] of next) {
      const k = key(n);
      if (allow(by, n, s) && !seen.has(k)) { seen.add(k); q.push({ s: n, by, up: q[i] }); }
    }
  }
  return null;
}
if (typeof module !== 'undefined') module.exports = { tipFor, missed, bestWay, newGame, moves, apply, play, nextBeat, attacksOf, attackers, canTransform, transform, earned, solve };
