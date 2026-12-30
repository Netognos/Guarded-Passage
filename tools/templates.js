// The templates for the 64 Expert levels, and the runner that turns each one into a level.
//   node tools/templates.js <results.json> [numbers, such as 3,10-20] [older results to start from]     needs gcc; run it again to go on where it stopped
//
// A template is a cast, not a board, and every one is a mix of everything: green, blue and purple helpers and at least three specials.
// It starts as a small puzzle (the piece you play, the red pieces, the helpers) and grows one step at a time:
//   red      ? any piece that suits the helper it comes with;  ~ behind a piece: it walks up and down;  K hunts you (with flag m you have to give checkmate)
//   helpers  g green (bait), b blue (partner), p purple (blocker, any number of moves), each followed by its piece
//   into: what your pawn has to become    cage, lamp: pieces    statue, star: how many    flags: m checkmate, p pawns choose their new piece, s captured pieces turn to stone
//   > bN     a new helper, with a red piece that makes it needed
//   > lamp   one more lantern, statue, cage, star or walking red piece (walk): forge.c tries it on every tile
// tools/forge.c only accepts a board where these rules hold in ALL wins that exist, not just the shortest:
//   1  every piece you control has to move at least LEAST times      2  every green piece has to be taken as bait
//   3  purple has to block a red line in the shortest win            4  lanterns must burn, statues must be pushed, cages must be used,
//   5  at most one red piece may be only a decoy                        pawns must promote
//   6  red never has a choice you can't predict
// Then it makes the board as hard as it can: see grade() and worth() there.
const LEAST = 4;
const TEMPLATES = [
  'P QR bNgN flags=p > pB > lamp > star',
  'P QB gBbN into=N flags=p > pN > star > walk',
  'P QRN bBgN flags=p > pB > lamp > walk',
  'P QRB bNgNpN into=N flags=p > star > lamp',
  'P QNB gNbBpB flags=p > lamp > statue',
  'P QRN bNbBgP flags=p > pN > star > walk',
  'P QRNB gNbBpNgP flags=p > lamp > star',
  'P QRBN bNgBpNbB flags=p > lamp > star',
  'R QN bNgB cage=N > pN > lamp > star',
  'B QR gNpN cage=N > bN > star > walk',
  'N QRB gNbB cage=B > pN > lamp > walk',
  'R QBN bBgNpN cage=N > lamp > statue',
  'N QRB pNgBbN cage=R > star > lamp',
  'B QRN bNgBpN cage=N > walk > star',
  'N QRBN bBgNpNgB cage=B > lamp > star',
  'R QBNR bNgBpN cage=NB > lamp > star',
  'R QB gNgB > bN > pN > statue > lamp > star',
  'N QR gBgN > bN > pB > lamp > star > walk',
  'B QRN gNbNgN > pB > lamp > star > cage',
  'R QBN gNgBgN > bB > pN > lamp > walk > star',
  'N QRB gBgNpN > bN > star > lamp > walk',
  'B QRNB gNgBbNgN > pN > cage > lamp > star',
  'R QBNR gNgBpNbN > statue > star > lamp',
  'N QRBNB gBgNbBgNpN > lamp > star > walk',
  'R QB pNpB > gN > bN > lamp > star > statue',
  'N QR pBpN > gN > bB > star > lamp > walk',
  'B QRN pNbNpB > gN > lamp > star > walk',
  'R QBN pBbNpN > gB > statue > star > walk',
  'N QRB pBpNgN > bB > lamp > walk > star',
  'B QRNB pNpBbNgN > star > lamp > walk',
  'R QBNR pNpBbNpN > gN > walk > star > lamp',
  'N QRBQB pBpNbBgNpN > lamp > star > walk',
  'N KR gNbB > pN > lamp > star',
  'R KQ bNgB > pN > statue > star',
  'B KRN gNbN > pB > star > lamp',
  'N KQB bBgN > pN > lamp > star',
  'R KQN pNbNgB > star > statue',
  'N KRB gBpNbB > star > lamp',
  'R KQBN bNgNpBbB > lamp > star',
  'N KQRB bBgNpNgB > star > lamp',
  'R QBN bNbBgN > pB > lamp > star > statue',
  'N QRB bBbNpN > gN > star > lamp > hunt',
  'B QRN bNbRgB > pN > walk > lamp > star',
  'R QBN bNbBbN > gN > pN > lamp > star > walk',
  'N QRB bBbRgN > pB > statue > star > lamp',
  'B QRNB bNbBpNbN > gB > star > lamp > walk',
  'R QBNR bNbBbNgN > pB > lamp > walk > star',
  'N QRBNB bBbNbRpNbB > gN > lamp > star > walk',
  'Q KR bNgN flags=m > pN > lamp > walk',
  'R KBN bRbN flags=m > gN > pN > statue > lamp',
  'R KRN bNbB flags=m > gN > pN > lamp > statue',
  'Q KRB bBpNgN flags=m > statue > walk',
  'R KRB bRgNbN flags=m > pN > star > walk',
  'Q KQN bNgBbB flags=m > pN > lamp > walk',
  'R KRBN bBbNgNpN flags=m > star > walk',
  'Q KQRN bNgNpNbB flags=m > lamp > star',
  'R QBN bNgNpN flags=s > lamp > star',
  'N QRB~ bBgNpB star=2 > lamp',
  'R QBN bNgBpN lamp=B statue=1 > star',
  'B QRNB bRgNpNgB cage=N > lamp > star',
  'R QBNR bNgBpNbB lamp=N statue=1 > star',
  'R QBNRB bNgNpBbBgB lamp=B > star > statue',
  'N QRBN bBgNpBbR > gB > lamp=B > bN > star > walk',
  'R QBNRB bNgNpBbBgB > bB > lamp=N > statue=1 > cage=N > bN',
];
const parse = spec => { const [you, red, help, ...more] = spec.split(' > ')[0].split(' '), o = Object.fromEntries(more.map(x => x.split('='))); return { you, red, help: help.match(/../g), ...o, flags: o.flags || '' }; };
// A level as text for forge.
const at = q => q.join(' '), list = (l, f) => [(l || []).length, ...(l || []).map(f)];
const text = L => [L.map.length + ' ' + L.map[0].length, ...L.map, L.start.type, at(L.start.at), L.goal ? '-9 -9' : at(L.exit), `${{ mate: 1, clear: 2 }[L.goal] || 0} ${+(L.captured === 'statue')} ${L.promotion === true ? 2 : +!!L.promotion}`,
  ...list(L.enemies, e => `${e.t} ${at(e.at)} ${e.route ? 2 : +!!e.hunt} ${(e.patrol || e.route || []).length} ${(e.patrol || e.route || []).map(at).join(' ')}`), ...list(L.pals, p => `${{ green: 0, blue: 1, purple: 2 }[p.k]} ${p.t} ${at(p.at)} ${p.left ?? 255}`),
  ...list(L.lamps, p => `${p.t} ${at(p.at)}`), ...list(L.statues, p => at(p.at)), ...list(L.cages, p => `${p.t} ${at(p.at)}`), ...list(L.gems, at), +!!L.locked].join('\n') + '\n';
module.exports = { LEAST, TEMPLATES, parse, text };
if (require.main !== module) return;

const G = require('../engine.js'), fs = require('fs'), cp = require('child_process'), os = require('os'), EXE = os.tmpdir() + '/forge-' + process.pid, [, , F, which = '1-64', LIB] = process.argv, START = Date.now(), J = JSON.stringify;
cp.execSync(`gcc -O3 -march=native -w -mcmodel=medium -o ${EXE} ${__dirname}/forge.c -lm`); process.on('exit', () => { try { fs.unlinkSync(EXE); } catch {} });
const chosen = n => which.split(',').some(x => { const [lo, hi = lo] = x.split('-').map(Number); return n >= lo && n <= hi; }), GOOD = +process.env.GOOD || 4.8, lib = LIB ? JSON.parse(fs.readFileSync(LIB)) : [], done = fs.existsSync(F) ? JSON.parse(fs.readFileSync(F)) : {}, save = () => { fs.writeFileSync(F + '.new', J(done)); fs.renameSync(F + '.new', F); };
const level = (spec, o) => { const t = parse(spec), L = { ...o.L }; for (const k of ['pals', 'cages', 'lamps', 'statues', 'gems']) if (!L[k]?.length) delete L[k];
  return { ...L, available: [t.you], transform: { rule: 'free' }, captured: t.flags.includes('s') ? 'statue' : 'gone', pushers: ['R', 'Q'], ...(t.flags.includes('p') || o.L.pals.some(p => p.t === 'P') ? { promotion: 'choose' } : {}), ...(t.flags.includes('m') ? { goal: 'mate' } : {}), stars: [], plan: o.plan }; };
// Play the plan with the game's own rules.
function check(L, steps) { let s = G.newGame(L), n = 0;
  for (const m of L.plan) { if (m.length === 1) { const pick = s.pick; if (!G.canTransform(L, s, m[0])) return 'no change to ' + m[0]; s = G.transform(L, s, m[0]); n += !pick; continue; }
    const x = G.moves(L, s).find(y => (y.who ? +y.who.slice(1) + 1 : 0) === m[0] && y.to[0] === m[1] && y.to[1] === m[2]); if (!x || x.watchers.length) return 'move ' + m; s = G.play(L, s, x); n++; }
  return !s.won ? 'no win' : n !== steps ? 'length ' + n : ''; }
const forge = (args, L) => new Promise(ok => { const p = cp.execFile(EXE, [...args, 'seed=' + Math.floor(Math.random() * 1e9)], { maxBuffer: 1e8 }, (e, out) => { try { ok(JSON.parse(out)); } catch { ok({ r: { ok: 0, crash: 1 } }); } }); p.stdin.on('error', () => {}); p.stdin.end(L ? text(L) : ''); });
// The arguments for forge that describe the cast of a level, with one more helper when asked.
const cast = (spec, L, more = '') => { const t = parse(spec), n = L.pals.length + !!more; return [`you=${L.start.type}`, 'red=' + L.enemies.map(e => e.t + (e.patrol ? '~' : '')).join('') + (more && L.enemies.length < 8 ? '?' : ''), 'help=' + L.pals.map(p => p.k[0] + p.t).join('') + more, ...['cages', 'lamps'].filter(k => L[k]).map(k => k.slice(0, -1) + '=' + L[k].map(x => x.t).join('')),
  ...(L.statues ? ['statue=' + L.statues.length] : []), ...(L.gems ? ['star=' + L.gems.length] : []), 'flags=' + t.flags, ...(t.into ? ['into=' + t.into] : []), `size=${L.map.length}x${L.map[0].length}`, 'hedge=38', 'from=1', 'cap=1500000', `soft=${[0, 0, 40000, 60000, 80000, 100000, 150000, 200000, 250000][n]}`]; };
const first = spec => { const t = parse(spec), n = t.help.length, more = ['cage', 'lamp', 'statue', 'star'].filter(k => t[k]); return ['make', `you=${t.you}`, `red=${t.red}`, `help=${t.help.join('')}`, ...more.map(k => k + '=' + t[k]), `flags=${t.flags}`, ...(t.into ? ['into=' + t.into] : []), `size=${n < 3 ? '8x8' : n < 5 ? '9x8' : '10x8'}`, 'hedge=36', 'soft=40000', 'cap=500000', 'tight=1', `secs=${[0, 60, 90, 180, 330, 540][Math.min(5, n + more.length)]}`]; };
const want = helpers => 5 + .3 * (Math.min(6, helpers) - 3); // the difficulty a level aims for. The hardest level outside Expert is about 2.6
// Which of two good levels is better: harder, more order and choice, less walking up and down (the same wishes as worth() in forge.c).
const score = r => 14 * r.D + 2 * Math.min(r.chain, 10) + Math.min(r.tempt, 10) + 2 * Math.min(r.traps, 6) + 7 * r.choice - 4 * Math.max(0, r.again - 4) - 8 * (r.narrow || 0) + 1.5 * Math.min(18, Math.max(0, r.handovers - Math.max(0, r.again - 4) / 2)) - .8 * Math.max(0, r.steps - 2 * r.handovers - 6) - 5 * Math.max(0, Math.log2(r.positions / 60000));
const say = (key, what, r, bad) => console.log(`${((Date.now() - START) / 60000).toFixed(0)}m ${key} ${what} ${bad ? 'REJECTED ' + bad : r.ok ? 'ok ' : 'NOT'} D ${r.D} S ${r.steps} least ${r.least} jobs ${r.jobs}${r.jobs ? ' lazy ' + r.lazy?.toString(2) : ''} idle ${r.idle} hand ${r.handovers} again ${r.again} choice ${r.choice} chain ${r.chain} tempt ${r.tempt} positions ${r.positions}`);
const HELPER = /^[gbp][PRNBQ]$/, TRIES = 3; // from one part, before it goes back a step
const pushes = L => /[RQ]/.test(L.start.type + L.pals.map(p => p.k === 'blue' ? p.t : '') + L.plan.filter(m => m.length < 2)); // only rooks and queens can push a statue
async function one(key, spec) { if (done[key]?.spec !== spec) done[key] = { spec, parts: [] }; const d = done[key], items = d.items ||= spec.split(' > '), _ = d.miss ||= {}, steps = items.length, try_ = async (what, args, L) => { const o = await forge(args, L), r = o.r; let bad = '', M; if (o.L) M = level(spec, o); if (r.ok) bad = check(M, r.steps); say(key, what, r, bad); return { r, L: M, ok: r.ok && !bad }; };
  if (!d.parts.length) for (let k = steps; k && !d.parts.length; k--) { const p = lib.find(x => x.spec === items.slice(0, k).join(' > ')); if (p) d.parts[k - 1] = [{ L: p.L, D: p.r.D, positions: p.r.positions, fails: 0 }]; }
  const big = d.parts.flat().find(p => p && p.positions > 150000); if (big && !d.parts[steps - 1]?.length) { const o = await try_('tighten', ['make', ...cast(spec, big.L), 'tight=1', 'climb=0', 'secs=70'], big.L); if (o.ok) { big.L = o.L; big.D = o.r.D; } big.positions = 0; save(); }
  // A new helper decides how hard the puzzle gets, so that step gets three chances. The other things hardly change the difficulty.
  const helpers = items[0].split(' ')[2].length / 2 + items.filter(x => HELPER.test(x)).length, again = k => HELPER.test(items[k]) && d.parts[k]?.length < 3 && d.parts[k - 1]?.some(p => p.fails < TRIES) && d.parts[k].every(p => p.D < GOOD);
  for (let go = 0; go < 6 * steps && !d.parts[steps - 1]?.length; go++) { let k = steps - 2, from; for (; k >= 0 && !from; k--) from = (again(k) ? [] : d.parts[k] || []).filter(p => p.fails < TRIES && (pushes(p.L) || !items.slice(k + 1).includes('statue'))).sort((a, b) => a.fails - b.fails || b.D - a.D)[0]; const i = from ? k + 2 : 0, x = items[i]; let o;
    // Some puzzles have no room for a certain thing. After three times something else takes its place.
    if (from && d.miss[x] > 2) { const other = ['star', 'walk', 'lamp', 'hunt', 'statue', 'cage'].find(a => !d.miss[a] && (a !== 'hunt' || !from.L.goal) && !items.some(y => y.includes(a)) && (a !== 'statue' || pushes(from.L))); if (other) { console.log(key, x, '->', other); items[i] = other; d.parts.flat().forEach(p => p.fails = 0); continue; } }
    if (!from) o = await try_('start', first(spec));
    else if (HELPER.test(x)) o = await try_(x, ['make', ...cast(spec, from.L, x), 'tight=1', 'secs=' + (from.L.pals.length < 4 ? 90 : 150)], from.L);
    else { o = await try_('+' + x, ['add', 'what=' + x, 'secs=45', 'cap=1500000', 'soft=100000'], from.L); if (!o.ok && o.L && (d.miss[x] || 0) < 2) o = await try_('+' + x + ' repaired', ['make', ...cast(spec, o.L), 'tight=1', 'secs=90'], o.L); }
    if (o.ok) (d.parts[i] ||= []).push({ L: o.L, D: o.r.D, fails: 0 }); else if (from) { from.fails++; if (!HELPER.test(x)) d.miss[x] = (d.miss[x] || 0) + 1; } save(); }
  const p = d.parts[steps - 1]?.sort((a, b) => b.D - a.D)[0]; if (!p) return;
  for (let round = d.rounds || 0; !d.L ? round < 4 : round < 3 && d.r.D < 4.4; round++) { const from = d.L || p.L, there = (d.L ? d.r.D : p.D) >= want(helpers), o = await try_('finish ' + (round + 1), ['make', ...cast(spec, from), 'secs=' + (from.pals.length < 5 ? 120 : 200) * (there ? .5 : 1)], from); if (o.ok && (!d.L || score(o.r) + 40 * Math.min(o.r.D, 4.6) > score(d.r) + 40 * Math.min(d.r.D, 4.6))) { d.r = o.r; d.L = o.L; } d.rounds = round + 1; save(); } }
const todo = TEMPLATES.map((s, i) => ['' + (i + 1), s]).filter(x => chosen(+x[0])); async function work() { for (let j; (j = todo.shift());) await one(...j); }
for (let i = 0; i < (+process.env.JOBS || os.cpus().length || 2); i++) work();
