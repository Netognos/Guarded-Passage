// Chess Adventure rules engine. No drawing code here: the page only reads what this returns.

const ORTH = [[-1, 0], [0, 1], [1, 0], [0, -1]], DIAG = [[-1, -1], [-1, 1], [1, 1], [1, -1]];
const STEPS = {
  R: { d: ORTH, slide: true }, B: { d: DIAG, slide: true }, Q: { d: [...ORTH, ...DIAG], slide: true },
  K: { d: [...ORTH, ...DIAG] }, N: { d: [[-2, -1], [-2, 1], [-1, 2], [1, 2], [2, 1], [2, -1], [1, -2], [-1, -2]] }
};
const same = (a, b) => a[0] === b[0] && a[1] === b[1];

// Friends on the board. green: bait, never captures. purple: blocks lines, limited moves, can't be taken.
// blue: a second hero, captures and must survive. Lanterns stand still and remove every red piece they see.
function newGame(L) {
  return { at: L.start.at, form: L.start.type, have: [...L.available], cages: L.cages || [],
    enemies: L.enemies.map((e, id) => ({ ...e, id })), pals: (L.pals || []).map((p, i) => ({ ...p, id: 'p' + i })),
    lamps: L.lamps || [], statues: (L.statues || []).map((x, i) => ({ ...x, id: 's' + i })),
    pawnMoved: false, moves: 0, swaps: 0, pushes: 0, captures: 0, baits: 0, slides: 0, won: false };
}
const open = (L, [r, c]) => !!L.map[r] && L.map[r][c] === '.';
const find = (list, q) => list.find(x => same(x.at, q));
const solid = (s, q) => find(s.enemies, q) || find(s.statues, q) || find(s.cages, q) || find(s.pals, q) || find(s.lamps, q);
const strict = L => !!(L.pins || L.goal === 'mate' || L.lamps?.length || L.pals?.some(p => p.k === 'blue'));

// Squares a piece attacks. up: pawns of the player's side strike upwards. me: the hero blocks this line.
function sight(L, s, p, up, me) {
  const out = [], v = up ? -1 : 1;
  const { d, slide } = p.t === 'P' ? { d: [[v, -1], [v, 1]] } : STEPS[p.t];
  for (const [dr, dc] of d) {
    let q = [p.at[0] + dr, p.at[1] + dc];
    while (open(L, q)) {
      out.push(q);
      if (!slide || solid(s, q) || (me && s.at && same(q, s.at))) break;
      q = [q[0] + dr, q[1] + dc];
    }
  }
  return out;
}
// Same question as sight() for one square, without building the list. The solver asks this constantly.
function sees(L, s, p, q, up, me) {
  const r = q[0] - p.at[0], c = q[1] - p.at[1], ar = Math.abs(r), ac = Math.abs(c), t = p.t;
  if (!r && !c) return false;
  if (t === 'P') return ac === 1 && r === (up ? -1 : 1);
  if (t === 'N') return ar + ac === 3 && ar && ac ? true : false;
  if (t === 'K') return ar < 2 && ac < 2;
  if (!((t !== 'B' && (!r || !c)) || (t !== 'R' && ar === ac))) return false;
  const dr = Math.sign(r), dc = Math.sign(c);
  for (let y = p.at[0] + dr, x = p.at[1] + dc; y !== q[0] || x !== q[1]; y += dr, x += dc) {
    const z = [y, x];
    if (L.map[y][x] !== '.' || solid(s, z) || (me && s.at && same(z, s.at))) return false;
  }
  return true;
}
const lightOf = (L, s, l) => sight(L, s, l, true, true);
// Does the player's side attack square q? Bait and purple pieces never capture, so they don't count.
function covered(L, s, q) {
  return !!(s.at && sees(L, s, { t: s.form, at: s.at }, q, true)) ||
    s.pals.some(p => p.k === 'blue' && sees(L, s, p, q, true, true)) || s.lamps.some(l => sees(L, s, l, q, true, true));
}
// The board after a red piece lands on q, taking whatever stood there.
const landed = (s, e, q) => ({ ...s, at: s.at && same(s.at, q) ? null : s.at, pals: s.pals.filter(p => !same(p.at, q)),
  enemies: s.enemies.map(x => x.id === e.id ? { ...x, at: q } : x) });
// Squares one enemy can capture on. The hero never shields the squares behind him.
// In strict levels red pieces obey chess: no capture may leave their own king attacked.
const guard = (L, s, e) => strict(L) && (e.t === 'K' ? e : (L.pins || L.goal === 'mate') && s.enemies.find(x => x.t === 'K'));
const legal = (L, s, e, q, k = guard(L, s, e)) => !k || !covered(L, landed(s, e, q), e === k ? q : k.at);
function attacksOf(L, s, e) {
  const k = guard(L, s, e), out = sight(L, s, e);
  return k ? out.filter(q => legal(L, s, e, q, k)) : out;
}
const attackers = (L, s, q) => s.enemies.filter(e => sees(L, s, e, q) && legal(L, s, e, q));
// Squares where the hero would be captured if he stood there now.
function watched(L, s) {
  const out = [];
  L.map.forEach((row, r) => [...row].forEach((ch, c) => {
    const q = [r, c];
    if (ch !== '.' || find(s.statues, q) || find(s.cages, q) || find(s.lamps, q) || s.pals.some(p => same(p.at, q))) return;
    const n = { ...s, at: q, enemies: s.enemies.filter(e => !same(e.at, q)) };
    if (attackers(L, n, q).length) out.push(q);
  }));
  return out;
}

// Lanterns remove what they see, again and again until nothing red is left in the light.
function settle(L, n) {
  for (let hit = n.lamps.length > 0; hit;) {
    const left = n.enemies.filter(e => (e.t === 'K' && L.goal === 'mate') || !n.lamps.some(l => sees(L, n, l, e.at, true, true)));
    hit = left.length < n.enemies.length;
    n.burnt = [...(n.burnt || []), ...n.enemies.filter(e => !left.includes(e)).map(e => e.at)];
    n.enemies = left;
  }
  if (L.goal === 'king') n.won = !n.enemies.some(e => e.t === 'K');
  if (L.goal === 'hunt') n.won = n.enemies.filter(e => e.shy).length < L.enemies.filter(e => e.shy).length;
  return n;
}
function apply(L, s, m) {
  const n = { ...s, moves: s.moves + 1, burnt: [] }, pal = m.who && s.pals.find(p => p.id === m.who), from = pal ? pal.at : s.at;
  if (pal) n.pals = s.pals.map(p => p === pal ? { ...p, at: m.to, moved: true, ...(p.left ? { left: p.left - 1 } : {}) } : p);
  else { n.at = m.to; if (s.form === 'P') n.pawnMoved = true; }
  if (pal?.k === 'purple') n.slides++;
  if (m.kind === 'capture') {
    const e = find(s.enemies, m.to);
    n.enemies = s.enemies.filter(x => x !== e);
    n.captures++;
    // The captured piece turns to stone on the square the attack came from.
    if (L.captured === 'statue') n.statues = [...s.statues, { ...e, at: from }];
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
  if (!pal && L.promotion && s.form === 'P' && m.to[0] === 0) { n.form = 'Q'; n.have = [...new Set([...n.have.filter(t => t !== 'P'), 'Q'])]; }
  if (!L.goal) n.won = same(n.at, L.exit);
  return settle(L, n);
}

// Every legal red move that leaves the red king unattacked: the king's own steps first.
function replies(L, s) {
  const out = [], k = s.enemies.find(e => e.t === 'K');
  for (const e of [k, ...s.enemies.filter(x => x !== k)]) {
    const a = [e.at[0] + 1, e.at[1]], free = q => open(L, q) && !solid(s, q) && !same(q, s.at);
    const to = e.t === 'P' ? [...(free(a) ? [a] : []), ...sight(L, s, e).filter(q => find(s.pals, q)?.k === 'green')]
      : sight(L, s, e, false, true).filter(q => free(q) || find(s.pals, q)?.k === 'green');
    for (const q of to) { const n = landed(s, e, q); if (!covered(L, n, e === k ? q : k.at)) out.push({ e, to: q }); }
  }
  return out;
}
const checked = (L, s) => { const k = (L.goal === 'mate' || L.pins) && s.enemies.find(e => e.t === 'K'); return !!k && covered(L, s, k.at); };
const WORTH = { P: 1, N: 3, B: 4, R: 5, Q: 9, K: 99 };

// A full turn: the player's move, the lanterns, then red's answer. Red takes a hero if it can, otherwise it
// answers a check, takes bait with its least valuable piece, or lets one timid piece run. Then patrols walk.
function play(L, s, m) {
  let n = apply(L, s, m);
  const by = m.watchers[0];
  if (n.won && L.goal) return n;
  const red = (e, q) => {
    const bait = find(n.pals, q);
    n.last = { from: e.at, to: q, bait: !!bait };
    if (bait) n.baits++;
    n = landed(n, e, q);
    n.enemies = n.enemies.map(x => x.id === e.id ? (({ patrol, route, ...o }) => o)(x) : x);
    settle(L, n);
  };
  n.last = null;
  if (by) {
    const q = m.victim || m.to;
    n.won = false;
    n.lost = { t: by.t, id: by.id, from: by.at, at: q, pal: !same(q, n.at) };
    n.enemies = n.enemies.map(e => e.id === by.id ? { ...e, at: q } : e);
    n.pals = n.pals.filter(p => !same(p.at, q));
    return n;
  }
  if (checked(L, n)) {
    const r = replies(L, n);
    if (r.length) red(r[0].e, r[0].to);
    else if (L.goal === 'mate') n.won = true;
    return n;
  }
  if (m.bait) red(m.bait.by, m.bait.at);
  else if (!n.won) for (const e of n.enemies) if (e.shy && covered(L, n, e.at)) {
    const far = q => Math.max(Math.abs(q[0] - e.at[0]), Math.abs(q[1] - e.at[1]));
    const to = sight(L, n, e, false, true).filter(q => !solid(n, q) && !same(q, n.at) && !covered(L, landed(n, e, q), q)).sort((a, b) => far(b) - far(a))[0];
    if (to) { red(e, to); break; }
  }
  const k = n.enemies.find(e => e.route);
  if (k) {
    const step = (k.step || 0) + 1, to = k.route[step];
    if (!solid(n, to) && !same(to, n.at)) {
      n.enemies = n.enemies.map(e => e === k ? { ...k, step, at: to } : e);
      settle(L, n);
      if (!n.won && step === k.route.length - 1) n.lost = { t: 'K', id: k.id, escaped: true };
    }
  }
  // Patrols walk their beat there and back, one tile per move, and also wait when blocked.
  for (const e of n.enemies) if (e.patrol) {
    const { step, at: to } = nextBeat(e);
    if (!solid(n, to) && !same(to, n.at)) n.enemies = n.enemies.map(x => x === e ? { ...e, step, at: to } : x);
  }
  return settle(L, n);
}
function nextBeat(e) {
  const last = e.patrol.length - 1, step = ((e.step || 0) + 1) % (2 * last);
  return { step, at: e.patrol[step <= last ? step : 2 * last - step] };
}

// Every move of every piece the player controls. m.who is a friend's id, or undefined for the hero.
// m.watchers: enemies that would capture a hero after it. m.bait: the red piece that takes a green one.
function moves(L, s) {
  if (s.won || s.lost) return [];
  const out = [];
  const list = (p, who) => {
    const [r, c] = p.at, add = (to, kind, pushTo) => out.push({ to, kind, pushTo, who }), fights = p.k === 'blue';
    const mine = q => find(s.pals, q) || find(s.lamps, q) || (who && same(q, s.at));
    const enter = q => find(s.enemies, q) ? 'capture' : find(s.cages, q) ? 'rescue' : 'move';
    const may = q => !who || (!same(q, L.exit) && !find(s.cages, q) && (fights || !find(s.enemies, q)));
    if (p.t === 'P') {
      const a = [r - 1, c], b = [r - 2, c];
      if (open(L, a) && !find(s.enemies, a) && !find(s.statues, a) && !mine(a) && may(a)) {
        add(a, enter(a));
        if (!p.moved && !solid(s, a) && open(L, b) && !solid(s, b) && !mine(b) && may(b)) add(b, 'move');
      }
      if (fights) for (const q of [[r - 1, c - 1], [r - 1, c + 1]]) if (find(s.enemies, q)) add(q, 'capture');
      return;
    }
    const { d, slide } = STEPS[p.t];
    for (const [dr, dc] of d) {
      let q = [r + dr, c + dc];
      while (open(L, q) && !mine(q)) {
        if (find(s.statues, q)) {
          const z = [q[0] + dr, q[1] + dc];
          if (fights && L.pushers.includes(p.t) && open(L, z) && !solid(s, z) && !same(z, L.exit) && !same(z, s.at)) add(q, 'push', z);
          break;
        }
        if (may(q)) add(q, enter(q));
        if (!slide || solid(s, q)) break;
        q = [q[0] + dr, q[1] + dc];
      }
    }
  };
  list({ t: s.form, at: s.at, k: 'blue', moved: s.pawnMoved });
  for (const p of s.pals) if (p.left !== 0) list(p, p.id);
  const plain = !s.pals.length && !strict(L);
  // Alone on the board, a plain move changes no line of sight, so those share one attack map.
  let zones;
  for (const m of out) {
    if (plain && m.kind === 'move') {
      zones = zones || s.enemies.map(e => [e, attacksOf(L, s, e)]);
      m.watchers = zones.filter(z => z[1].some(a => same(a, m.to))).map(z => z[0]);
      continue;
    }
    const n = apply(L, s, m);
    m.watchers = [];
    if (n.won && L.goal) continue;
    const on = q => attackers(L, n, q);
    for (const q of [n.at, ...n.pals.filter(p => p.k === 'blue').map(p => p.at)]) {
      m.watchers = on(q);
      if (m.watchers.length) { m.victim = q; break; }
    }
    if (!m.watchers.length) for (const p of n.pals) if (p.k === 'green') {
      // A running king never stops for bait.
      const by = on(p.at).filter(e => !e.route).sort((a, b) => WORTH[a.t] - WORTH[b.t])[0];
      if (by) { m.bait = { by, at: p.at }; break; }
    }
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

// run.solo: no hint and no undo was used. run.blind: watched tiles stayed hidden and the player was never captured in this attempt.
const earned = (L, s, run = {}) => !s.won ? [] : L.stars.filter(x =>
  (!x.finishAs || s.form === x.finishAs) && (!x.blind || run.blind) && (!x.solo || run.solo) && s.captures >= (x.minCaptures || 0) &&
  s.pushes <= (x.maxPushes ?? 99) && s.swaps <= (x.maxSwaps ?? 99) && s.captures <= (x.maxCaptures ?? 99) &&
  s.baits <= (x.maxBaits ?? 99) && s.slides <= (x.maxSlides ?? 99) &&
  s.moves <= (x.maxMoves ?? 999)).map(x => x.id);
// Stars this attempt can no longer earn.
const missed = (L, s, run = {}) => L.stars.filter(x => (x.blind && !run.blind) || (x.solo && !run.solo) || s.pushes > (x.maxPushes ?? 99) ||
  s.swaps > (x.maxSwaps ?? 99) || s.captures > (x.maxCaptures ?? 99) || s.baits > (x.maxBaits ?? 99) || s.slides > (x.maxSlides ?? 99) ||
  s.moves > (x.maxMoves ?? 999)).map(x => x.id);
// Shortest way to win that also earns every star still open, or just the shortest win if there is none.
function bestWay(L, s, cap = 60000) {
  const open = L.stars.filter(x => !x.blind && !missed(L, s, { blind: true, solo: true }).includes(x.id)).map(x => x.id);
  const count = n => ['Swaps', 'Pushes', 'Captures', 'Moves', 'Baits', 'Slides'].map(k => L.stars.some(x => x['max' + k]) ? n[k.toLowerCase()] : '').join();
  const ok = n => !missed(L, n, { blind: true, solo: true }).some(i => open.includes(i));
  return solve(L, s, (m, n) => ok(n), n => { const g = earned(L, n, { solo: true }); return n.won && open.every(i => g.includes(i)); }, { extra: count, cap })
    || solve(L, s, undefined, undefined, { cap });
}
function tipFor(L, s) {
  return L.tips.find(({ when: w }) => (w.moves === undefined || s.moves === w.moves) && (!w.lacks || !s.have.includes(w.lacks)) &&
    (!w.not || !s.have.includes(w.not)) && (w.maxCaptures === undefined || s.captures <= w.maxCaptures) &&
    (!w.form || s.form === w.form) && (!w.unwatched || !attackers(L, s, w.unwatched).length)).text;
}

// Breadth-first search for the shortest way to the exit; a transformation counts as one action.
function solve(L, s0, allow = () => true, goal = s => s.won, { extra = () => '', cap = Infinity } = {}) {
  const key = s => s.at + s.form + s.have + s.pawnMoved + '|' + s.enemies.map(e => e.id + '@' + e.at + '.' + (e.step || 0)) + '|' + s.pals.map(p => p.id + p.at + '.' + p.left + (p.t === 'P' && p.moved)) + '|' + s.statues.map(x => x.id + ':' + x.at)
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
if (typeof module !== 'undefined') module.exports = { sight, sees, settle, watched, covered, checked, tipFor, missed, bestWay, newGame, moves, apply, play, nextBeat, attacksOf, attackers, canTransform, transform, earned, solve };
