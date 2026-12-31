// Guarded Passage rules engine. No drawing code here: the page only reads what this returns.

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
    pawnMoved: false, moves: 0, swaps: 0, pushes: 0, captures: 0, baits: 0, slides: 0, checks: 0, gems: L.gems || [], pick: false, won: false };
}
const open = (L, [r, c]) => !!L.map[r] && L.map[r][c] === '.';
// In checkmate levels the kings keep one tile between them, as in chess.
const kings = (L, s, t, q) => t === 'K' && L.goal === 'mate' && s.enemies.some(e => e.t === 'K' && Math.abs(e.at[0] - q[0]) < 2 && Math.abs(e.at[1] - q[1]) < 2);
const find = (list, q) => list.find(x => same(x.at, q));
const solid = (s, q) => find(s.enemies, q) || find(s.statues, q) || find(s.cages, q) || find(s.pals, q) || find(s.lamps, q);
// What ends a line of sight. L.glass is for tools/jobs.js only: friends listed there are see-through.
const stops = (L, s, q) => { const x = solid(s, q); return x && !(L.glass && L.glass.includes(x.id)); };
const strict = L => !!(L.pins || L.goal === 'mate' || L.lamps?.length || L.pals?.some(p => p.k === 'blue') || L.enemies.some(e => e.hunt));

// Squares a piece attacks. up: pawns of the player's side strike upwards. me: the hero blocks this line.
function sight(L, s, p, up, me) {
  const out = [], v = up ? -1 : 1;
  const { d, slide } = p.t === 'P' ? { d: [[v, -1], [v, 1]] } : STEPS[p.t];
  for (const [dr, dc] of d) {
    let q = [p.at[0] + dr, p.at[1] + dc];
    while (open(L, q)) {
      out.push(q);
      if (!slide || stops(L, s, q) || (me && s.at && same(q, s.at))) break;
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
    if (L.map[y][x] !== '.' || stops(L, s, z) || (me && s.at && same(z, s.at))) return false;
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
  if (L.goal === 'clear') n.won = !n.enemies.length;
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
  if (!pal && L.promotion && s.form === 'P' && m.to[0] === 0) { if (L.promotion === 'choose') n.pick = true; else return settle(L, gate(L, promote(n, 'Q'))); }
  // A friend's pawn promotes too, on the same row. s.pick then holds the friend's id.
  if (pal && pal.t === 'P' && L.promotion === 'choose' && m.to[0] === 0) n.pick = pal.id;
  return settle(L, gate(L, n));
}
const promote = (n, t) => typeof n.pick === 'string' ? { ...n, pick: false, pals: n.pals.map(p => p.id === n.pick ? { ...p, t } : p) } : ({ ...n, form: t, pick: false, have: [...new Set([...n.have.filter(x => x !== 'P'), t])] });
// Golden keys (and stars) are picked up by landing on them. A locked gate opens when all keys are gone.
function gate(L, n) {
  if (n.gems.length) n.gems = n.gems.filter(g => !same(g, n.at) && !n.pals.some(p => p.k === 'blue' && same(p.at, g)));
  if (!L.goal) n.won = !n.pick && same(n.at, L.exit) && !(L.locked && n.gems.length);
  return n;
}
// The hunter is a red king who walks one step towards the hero, by the shortest way around the hedges.
// He never steps onto a tile the player attacks. If he is attacked he has to step away.
const steps = new WeakMap(); // the same position is asked about for every move the player could make
function chase(L, s, e) {
  if (!steps.has(s)) steps.set(s, chaseFrom(L, s, e));
  return steps.get(s);
}
function chaseFrom(L, s, e) {
  const far = new Map([[s.at + '', 0]]), all = [...ORTH, ...DIAG];
  for (const q of [s.at]) { const todo = [q]; for (const x of todo) for (const [r, c] of all) {
    const z = [x[0] + r, x[1] + c];
    if (open(L, z) && !far.has(z + '') && (same(z, e.at) || !solid(s, z))) { far.set(z + '', far.get(x + '') + 1); todo.push(z); }
  } }
  const at = q => far.get(q + '') ?? 99, near = q => Math.hypot(q[0] - s.at[0], q[1] - s.at[1]), to = all.map(([r, c]) => [e.at[0] + r, e.at[1] + c])
    .filter(q => open(L, q) && !solid(s, q) && !same(q, s.at) && !covered(L, landed(s, e, q), q)).sort((a, b) => at(a) - at(b) || near(a) - near(b))[0];
  return to && (at(to) < at(e.at) || covered(L, s, e.at)) ? to : null;
}
// Where a moving red piece goes next if nothing changes.
const nextOf = (L, s, e) => e.hunt ? chase(L, s, e) : e.route ? e.route[(e.step || 0) + 1] : e.patrol ? nextBeat(e).at : null;
// Tiles that are safe now but watched once the moving pieces have taken their next step.
function soon(L, s) {
  const go = s.enemies.map(e => { const q = nextOf(L, s, e); return q && !solid(s, q) && !same(q, s.at) ? { ...e, at: q } : e; });
  if (go.every((e, i) => e === s.enemies[i])) return [];
  const now = new Set(watched(L, s).map(String));
  return watched(L, { ...s, enemies: go }).filter(q => !now.has(q + ''));
}

// Every legal red move that leaves the red king unattacked. Red plays the first one, and the rules page says which that is:
// the king takes the first safe tile, clockwise from the top. If he has none, the cheapest piece that can help does.
const CLOCK = [[-1, 0], [-1, 1], [0, 1], [1, 1], [1, 0], [1, -1], [0, -1], [-1, -1]];
function replies(L, s) {
  const out = [], k = s.enemies.find(e => e.t === 'K');
  for (const e of [k, ...s.enemies.filter(x => x !== k).sort((a, b) => WORTH[a.t] - WORTH[b.t])]) {
    const a = [e.at[0] + 1, e.at[1]], free = q => open(L, q) && !solid(s, q) && !same(q, s.at);
    const to = e.t === 'P' ? [...(free(a) ? [a] : []), ...sight(L, s, e).filter(q => find(s.pals, q)?.k === 'green')]
      : (e === k ? CLOCK.map(([r, c]) => [e.at[0] + r, e.at[1] + c]) : sight(L, s, e, false, true)).filter(q => free(q) || find(s.pals, q)?.k === 'green');
    for (const q of to) { const n = landed(s, e, q); if (!covered(L, n, e === k ? q : k.at)) out.push({ e, to: q }); }
  }
  return out;
}
const checked = (L, s) => { const k = (L.goal === 'mate' || L.pins) && s.enemies.find(e => e.t === 'K'); return !!k && covered(L, s, k.at); };
const WORTH = { P: 1, N: 3, B: 4, R: 5, Q: 9, K: 99 };

// A full turn: the player's move, the lanterns, then red's answer. Red takes a hero if it can, otherwise it
// answers a check, takes bait with its least valuable piece, or lets one timid piece run. Then patrols walk.
// A pawn that red takes as bait doesn't promote.
// A red piece moves to q: onto bait, away from an attack, or to stop a check. One that walked up and down stops walking.
function redTo(L, s, e, q) {
  const bait = !!find(s.pals, q), n = { ...landed(s, e, q), last: { from: e.at, to: q, bait }, baits: s.baits + bait };
  n.enemies = n.enemies.map(x => x.id === e.id ? (({ patrol, route, ...o }) => o)(x) : x);
  return settle(L, n);
}
// Red's answer to a check. If there is none, it is checkmate.
function answer(L, s) {
  const n = { ...s, checks: s.checks + 1 }, r = replies(L, n)[0];
  return r ? redTo(L, n, r.e, r.to) : L.goal === 'mate' ? { ...n, won: true } : n;
}
const play = (L, s, m) => { const n = turn(L, s, m); return typeof n.pick === 'string' && !n.pals.some(p => p.id === n.pick) ? { ...n, pick: false } : n; };
function turn(L, s, m) {
  let n = apply(L, s, m);
  const by = m.watchers[0];
  if (n.won && L.goal) return n;
  n.last = null;
  if (by) {
    const q = m.victim || m.to;
    n.won = n.pick = false;
    n.lost = { t: by.t, id: by.id, from: by.at, at: q, pal: !same(q, n.at) };
    n.enemies = n.enemies.map(e => e.id === by.id ? { ...e, at: q } : e);
    n.pals = n.pals.filter(p => !same(p.at, q));
    return n;
  }
  if (checked(L, n)) return answer(L, n);
  if (m.bait) n = redTo(L, n, m.bait.by, m.bait.at);
  else if (!n.won) for (const e of n.enemies) if (e.shy && covered(L, n, e.at)) {
    const far = q => Math.max(Math.abs(q[0] - e.at[0]), Math.abs(q[1] - e.at[1]));
    const to = sight(L, n, e, false, true).filter(q => !solid(n, q) && !same(q, n.at) && !covered(L, landed(n, e, q), q)).sort((a, b) => far(b) - far(a))[0];
    if (to) { n = redTo(L, n, e, to); break; }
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
  for (const e of n.enemies) if (e.hunt && !n.won && !(n.last && same(n.last.to, e.at))) { // taking bait was his step
    // He takes the step the arrow showed before the move. If the move closed that tile he waits, unless he has to flee.
    const told = chase(L, s, e), free = told && !solid(n, told) && !same(told, n.at) && !covered(L, landed(n, e, told), told);
    const to = free ? told : covered(L, n, e.at) ? CLOCK.map(([r, c]) => [e.at[0] + r, e.at[1] + c]).find(q => open(L, q) && !solid(n, q) && !same(q, n.at) && !covered(L, landed(n, e, q), q)) : null; // clockwise from the top, like a king in check
    if (to) n.enemies = n.enemies.map(x => x === e ? { ...e, at: to } : x);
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
  if (s.won || s.lost || s.pick) return [];
  const out = [];
  const list = (p, who) => {
    const [r, c] = p.at, add = (to, kind, pushTo) => out.push({ to, kind, pushTo, who }), fights = p.k === 'blue';
    const mine = q => find(s.pals, q) || find(s.lamps, q) || (who && same(q, s.at));
    const enter = q => find(s.enemies, q) ? 'capture' : find(s.cages, q) ? 'rescue' : 'move';
    const king = q => L.goal === 'mate' && find(s.enemies, q)?.t === 'K'; // he is checkmated, never captured
    const may = q => !kings(L, s, p.t, q) && !king(q) && (!who || (!same(q, L.exit) && !find(s.cages, q) && (fights || !find(s.enemies, q))));
    if (p.t === 'P') {
      const a = [r - 1, c], b = [r - 2, c];
      if (open(L, a) && !find(s.enemies, a) && !find(s.statues, a) && !mine(a) && may(a)) {
        add(a, enter(a));
        if (!p.moved && !solid(s, a) && open(L, b) && !solid(s, b) && !mine(b) && may(b)) add(b, 'move');
      }
      if (fights) for (const q of [[r - 1, c - 1], [r - 1, c + 1]]) if (find(s.enemies, q) && !king(q)) add(q, 'capture');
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
  if (s.pick) return 'QRBN'.includes(t);
  if (s.won || s.lost || t === s.form || !s.have.includes(t) || kings(L, s, t, s.at)) return false;
  const x = L.transform;
  if (x.rule === 'tiles') return x.tiles.some(q => same(q, s.at));
  if (x.rule === 'limited') return s.swaps < x.max;
  return true;
}
// Becoming another piece takes no move, but red answers if it gives check. A new piece from a pawn can already stand on the open gate.
function transform(L, s, t) {
  const n = s.pick ? gate(L, promote(s, t)) : { ...s, form: t, swaps: s.swaps + 1 };
  return checked(L, n) ? answer(L, { ...n, last: null, burnt: [] }) : n;
}

// run.solo: no hint was used. run.blind: watched tiles stayed hidden and the player was never captured in this attempt.
const earned = (L, s, run = {}) => !s.won ? [] : L.stars.filter(x =>
  (!x.finishAs || s.form === x.finishAs) && (!x.blind || run.blind) && (!x.solo || run.solo) && s.captures >= (x.minCaptures || 0) && (!x.allGems || !s.gems.length) && s.checks <= (x.maxChecks ?? 99) &&
  s.pushes <= (x.maxPushes ?? 99) && s.swaps <= (x.maxSwaps ?? 99) && s.captures <= (x.maxCaptures ?? 99) &&
  s.baits <= (x.maxBaits ?? 99) && s.slides <= (x.maxSlides ?? 99) &&
  s.moves <= (x.maxMoves ?? 999)).map(x => x.id);
// Stars this attempt can no longer earn.
const missed = (L, s, run = {}) => L.stars.filter(x => (x.blind && !run.blind) || (x.solo && !run.solo) || s.pushes > (x.maxPushes ?? 99) ||
  s.swaps > (x.maxSwaps ?? 99) || s.captures > (x.maxCaptures ?? 99) || s.baits > (x.maxBaits ?? 99) || s.slides > (x.maxSlides ?? 99) || s.checks > (x.maxChecks ?? 99) ||
  s.moves > (x.maxMoves ?? 999)).map(x => x.id);
const ALL = { blind: true, solo: true };
// Expert levels are too big to search in a browser, so they carry their shortest win: L.plan, a list of
// [who, row, column] (0 is the hero, 1 the first friend) and [letter] for a change of piece or a pawn's new form.
const plans = new WeakMap();
function planned(L) {
  if (!plans.has(L)) { const key = keyOf(L), at = new Map(), path = []; let s = newGame(L); const along = [], add = () => { const k = key({ ...s, gems: [] }); at.set(k, [...(at.get(k) || []), along.push(s) - 1]); }; add();
    for (const p of L.plan) { const m = p.length === 1 ? { kind: 'transform', form: p[0] } : moves(L, s).find(x => (x.who ? +x.who.slice(1) + 1 : 0) === p[0] && same(x.to, [p[1], p[2]]));
      s = m.form ? transform(L, s, m.form) : play(L, s, m); path.push(m); add(); }
    plans.set(L, { at, path, along, end: s }); }
  return plans.get(L);
}
// Where on the plan a position is, or -1. It doesn't matter if the player already has a star that the plan picks up later.
function spotOn({ at, along }, key, s) {
  const list = at.get(key({ ...s, gems: [] })) || [];
  for (let i = list.length; i--;) if (s.gems.every(g => along[list[i]].gems.some(x => same(x, g)))) return list[i];
  return -1;
}
// On the plan: the rest of it. Off the plan: a short search for a win or for the way back to it. Further away: a search
// that first looks at the positions that differ least from the plan.
function follow(L, s) {
  const P = planned(L), { path, along } = P, key = keyOf(L), home = n => n.won || spotOn(P, key, n) >= 0;
  const r = home(s) ? { path: [], end: s } : solve(L, s, undefined, home, { cap: 6000 }) || solve(L, s, undefined, home, { cap: 10000, first: n => away(n, along) });
  if (!r) return null;
  const rest = r.end.won ? [] : path.slice(spotOn(P, key, r.end));
  const way = [...r.path];
  let e = r.end;
  for (const m of rest) { // with a key that the plan picks up later, the gate can already be open
    if (e.won) break;
    e = m.form ? transform(L, e, m.form) : play(L, e, moves(L, e).find(x => x.who === m.who && same(x.to, m.to)));
    way.push(m);
  }
  return { path: way, end: e };
}
// How far a position is from the plan: pieces on another tile count 1, things that still have to happen count more.
// A position that has lost something the plan still needs can't get back to that part of it.
function away(s, along) {
  let best = 99;
  for (const p of along) {
    let d = !same(p.at, s.at) + (p.form !== s.form) * .5;
    const list = (now, then, id) => { for (const x of then) { const y = now.find(z => id(z) === id(x)); d += !y ? 99 : !same(x.at, y.at) || (x.left ?? 0) > (y.left ?? 0) * 99; } d += (now.length - then.length) * 3; };
    list(s.enemies, p.enemies, x => x.id); list(s.pals, p.pals, x => x.id); list(s.cages, p.cages, x => x.t); d += p.statues.filter(x => !find(s.statues, x.at)).length + s.gems.filter(g => !p.gems.some(x => same(x, g))).length;
    if (d < best) best = d;
  }
  return best;
}
// Shortest way to win that also earns every star still open, or just the shortest win if there is none.
function bestWay(L, s, cap = 60000) {
  if (L.plan) return follow(L, s);
  const open = L.stars.filter(x => !missed(L, s, ALL).includes(x.id)).map(x => x.id);
  const counted = ['Swaps', 'Pushes', 'Captures', 'Moves', 'Baits', 'Slides', 'Checks'].filter(k => L.stars.some(x => x['max' + k])).map(k => k.toLowerCase());
  const count = n => { let out = ''; for (const k of counted) out += ',' + n[k]; return out; };
  const ok = n => !missed(L, n, ALL).some(i => open.includes(i));
  // The shortest win usually earns them all, and is much quicker to find.
  const quick = solve(L, s, undefined, undefined, { cap });
  if (!quick || (ok(quick.end) && open.every(i => earned(L, quick.end, ALL).includes(i)))) return quick;
  return solve(L, s, (m, n) => ok(n), n => { const g = earned(L, n, ALL); return n.won && open.every(i => g.includes(i)); }, { extra: count, cap }) || quick;
}
// For hints: the last position in this list that can still be won, and the way from there. What can't be won now can't be won
// after another move either, so every search leaves half of the rest.
function lastWay(L, list) {
  let from = 0, to = list.length - 1, k = to, found = null;
  while (from <= to) {
    const r = bestWay(L, list[k]);
    if (r) { found = { at: k, path: r.path }; from = k + 1; } else to = k - 1;
    k = from + to + 1 >> 1;
  }
  return found;
}
function tipFor(L, s) {
  return L.tips.find(({ when: w }) => (w.moves === undefined || s.moves === w.moves) && (!w.lacks || !s.have.includes(w.lacks)) &&
    (!w.not || !s.have.includes(w.not)) && (w.maxCaptures === undefined || s.captures <= w.maxCaptures) &&
    (!w.form || s.form === w.form) && (!w.unwatched || !attackers(L, s, w.unwatched).length)).text;
}

// Breadth-first search for the shortest way to the exit; a transformation counts as one action.
// A position as a short text: what is the same for the rest of the game gets the same text. A search makes tens of thousands
// of these, so a tile is one character and nothing is built that is thrown away again.
const mark = q => String.fromCharCode(256 + q[0] * 32 + q[1]);
const keyOf = L => s => {
  let k = mark(s.at) + s.form + s.have.join('') + +s.pawnMoved + s.pick;
  for (const g of s.gems) k += mark(g);
  k += '|'; for (const e of s.enemies) k += e.id + mark(e.at) + (e.step || 0) + ',';
  k += '|'; for (const p of s.pals) k += p.id + p.t + mark(p.at) + p.left + (p.t === 'P' && p.moved);
  k += '|'; for (const x of s.statues) k += x.id + mark(x.at);
  k += '|'; for (const x of s.cages) k += mark(x.at);
  return L.transform.rule === 'limited' ? k + '|' + s.swaps : k;
};
// Everything the player can do next without being captured.
function nexts(L, s) {
  const next = moves(L, s).filter(m => !m.watchers.length).map(m => [m, play(L, s, m)]).filter(x => !x[1].lost);
  for (const t of s.pick ? ['Q', 'R', 'B', 'N'] : s.have) if (canTransform(L, s, t)) next.push([{ kind: 'transform', form: t }, transform(L, s, t)]);
  return next;
}
// first: look at positions with the lowest value first, instead of the nearest ones. That is quicker over a long distance, but
// the way it finds isn't always the shortest.
function solve(L, s0, allow = () => true, goal = s => s.won, { extra = () => '', cap = Infinity, first } = {}) {
  const same = keyOf(L), key = s => same(s) + extra(s), seen = new Set([key(s0)]);
  const piles = [[]], done = [0], put = x => { const v = first ? Math.min(999, Math.round(first(x.s) * 3 + x.d)) : 0; (piles[v] ||= []).push(x); done[v] ||= 0; };
  put({ s: s0, d: 0 });
  for (let i = 0; i < cap; i++) {
    const v = first ? piles.findIndex((p, k) => p && done[k] < p.length) : 0, at = piles[v]?.[done[v]++];
    if (!at) break;
    if (goal(at.s)) { const path = []; for (let x = at; x.by; x = x.up) path.unshift(x.by); return { path, end: at.s, seen: seen.size }; }
    for (const [by, s] of nexts(L, at.s)) {
      const k = key(s);
      if (allow(by, s, at.s) && !seen.has(k)) { seen.add(k); put({ s, by, up: at, d: at.d + 1 }); }
    }
  }
  return null;
}
// What a player has to know for a level. The game explains each of these once, in the first level that needs it.
const topics = (() => {
  const own = t => l => l.start.type == t || (l.cages || []).some(c => c.t == t), helper = k => l => (l.pals || []).some(p => p.k == k);
  const stone = l => l.captured == 'statue' && l.enemies.length > 0, all = {
    rook: own('R'), knight: own('N'), bishop: own('B'), pawn: own('P'),
    gate: l => !l.goal, guards: l => l.enemies.length > 0, cage: l => !!l.cages?.length, capture: l => l.goal == 'clear' || l.id == 'got-you',
    keys: l => !!l.locked && !l.goal, promotion: l => l.promotion == 'choose', clear: l => l.goal == 'clear',
    green: helper('green'), purple: helper('purple'), blue: helper('blue'), holder: l => !l.goal && !!l.pals?.length,
    hunter: l => l.enemies.some(e => e.hunt), run: l => l.goal == 'king', mate: l => l.goal == 'mate', protect: l => /protects/.test(l.clue),
    lantern: l => !!l.lamps?.length, orange: stone, statue: l => !!l.statues?.length || stone(l), walking: l => l.enemies.some(e => e.patrol) };
  return l => Object.keys(all).filter(t => all[t](l));
})();
(globalThis.PARTS ??= []).push('20261231-4'); // the version this file belongs to: see the top of game.js
if (typeof module !== 'undefined') module.exports = { topics, planned, lastWay, replies, apply, nexts, keyOf, chase, nextOf, soon, sight, sees, settle, watched, covered, checked, tipFor, missed, bestWay, newGame, moves, play, nextBeat, attacksOf, attackers, canTransform, transform, earned, solve };
