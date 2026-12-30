// The templates for the Expert levels, and the runner that turns each one into a level.
//   node tools/templates.js <results.json> [template, such as bait3 or mix.*] [time factor]     needs gcc; run it again to go on where it stopped
//
// A template is a cast, not a board: the piece you play, the red pieces, the helpers, and what else is in the garden.
//   red      ~ behind a piece: it walks up and down; K hunts you (with flag m you have to give checkmate)
//   helpers  g green (bait), b blue (partner), p purple (blocker, any number of moves), each followed by its piece
//   cage, lamp: pieces    statue, star: how many    flags: p pawns choose their new piece, s captured pieces turn to stone, b blocking is the theme
// tools/forge.c looks for a board where these rules hold in ALL wins that exist, not just the shortest:
//   1  every piece you control has to move at least LEAST times      2  every green piece has to be taken as bait
//   3  purple has to block a red line                                4  lanterns must burn, statues must be pushed, cages must be used,
//   5  at most one red piece may be only a decoy                        pawns must promote
//   6  red never has a choice you can't predict
// Then it makes the board as hard as it can: see grade() and worth() there.
const LEAST = 4;
const TEMPLATES = {
  pawn: ['P QR bNgN', 'P QB gBbN', 'P QRN bBgN', 'P QRB bNgNpN', 'P QNB gNbBpB', 'P QRN bNgBbP', 'P QRNB gNbBpNgP', 'P QRBN bNgBpNbB'].map(x => x + ' flags=p'),
  change: ['R QN bNgB cage=N', 'B QR gNpN cage=N', 'N QRB gNbB cage=B', 'R QBN bBgNpN cage=N', 'N QRB pNgBbN cage=R', 'B QRN bNgBpN cage=N', 'N QRBN bBgNpNgB cage=B', 'R QBNR bNgBpNbB cage=N'],
  bait: ['R QB gNgB', 'N QR gBgN', 'B QRN gNbNgN', 'R QBN gNgBgN', 'N QRB gBgNpN', 'B QRNB gNgBbNgN', 'R QBNR gNgBpNbN', 'N QRBNB gBgNbBgNpN'],
  block: ['R QB pNpB', 'N QR pBpN', 'B QRN pNbNpB', 'R QBN pBbNpN', 'N QRB pBpNgN', 'B QRNB pNpBbNgN', 'R QBNR pNpBbNpN', 'N QRBQB pBpNbBgNpN'].map(x => x + ' flags=b'),
  hunt: ['N KR gNbB', 'R KQ bNgB', 'B KRN gNbN', 'N KQB bBgN', 'R KQN pNbNgB', 'N KRB gBpNbB', 'R KQBN bNgNpBbB', 'N KQRB bBgNpNgB'],
  team: ['R QB bNbB', 'N QR bBbN', 'B QRN bNbR', 'R QBN bNbBbN', 'N QRB bBbRgN', 'B QRNB bNbBpNbN', 'R QBNR bNbBbNgN', 'N QRBNB bBbNbRpNbB'],
  mate: ['Q KR bNgN', 'R KBN bRbN', 'R KRN bNbB', 'Q KRB bBpNgN', 'R KRB bRgNbN', 'Q KQN bNgBbB', 'R KRBN bBbNgNpN', 'Q KQRN bNgNpNbB'].map(x => x + ' flags=m'),
  mix: ['R QBN bNgNpN flags=s', 'N QRB~ bBgNpB star=2', 'R QBN bNgBpN lamp=B statue=1', 'B QRNB bRgNpNgB cage=N', 'R QBNR bNgBpNbB lamp=N star=2', 'P QRBN bNgBpNgP flags=p lamp=B', 'R QBNRB bNgNpBbBgB lamp=B statue=1', 'R QBNRBN bNbBbNgNgBpNbB lamp=B cage=N statue=1'],
};
const parse = spec => { const [you, red, help, ...more] = spec.split(' '), o = Object.fromEntries(more.map(x => x.split('='))); return { you, red, help: help.match(/../g), ...o, flags: o.flags || '' }; };
// The stages: a cast with a pawn, or with more than five helpers, grows helper by helper from a smaller puzzle that is already good.
const stages = (spec, slow = 1) => { const t = parse(spec), all = t.help.length, out = [];
  for (let n = Math.min(all, t.you === 'P' ? 2 : 5); n <= all; n++) { const last = n === all, reds = t.red.replace(/~/g, '').length, r = last ? reds : Math.min(reds, Math.max(2, n)), big = n + (t.you === 'P') + !!t.cage + !!t.lamp + !!t.star;
    const red = [...t.red].reduce((a, c) => c === '~' ? (a.k > 0 && a.k <= r ? { ...a, s: a.s + c } : a) : { k: a.k + 1, s: a.k < r ? a.s + c : a.s }, { k: 0, s: '' }).s;
    out.push({ secs: Math.round([0, 60, 90, 180, 330, 540, 800, 1100, 1500][Math.min(8, big)] * slow * (last ? 1 : .6)), args: [`you=${t.you}`, `red=${red}`, `help=${t.help.slice(0, n).join('')}`, ...(last ? ['cage', 'lamp', 'statue', 'star'].filter(k => t[k]).map(k => k + '=' + t[k]) : []), `flags=${t.flags}`,
      `size=${all < 3 ? '8x8' : all < 5 ? '9x8' : all < 6 ? '10x8' : '10x9'}`, 'hedge=36', `soft=${[0, 0, 40000, 40000, 60000, 80000, 120000, 200000][n]}`, `cap=${t.you === 'P' || n > 5 ? 1200000 : 500000}`] }); }
  return out; };
// A level as text for forge.
const at = q => q.join(' '), list = (l, f) => [(l || []).length, ...(l || []).map(f)];
const text = L => [L.map.length + ' ' + L.map[0].length, ...L.map, L.start.type, at(L.start.at), L.goal ? '-9 -9' : at(L.exit), `${+(L.goal === 'mate')} ${+(L.captured === 'statue')} ${+!!L.promotion}`,
  ...list(L.enemies, e => `${e.t} ${at(e.at)} ${+!!e.hunt} ${(e.patrol || []).length} ${(e.patrol || []).map(at).join(' ')}`), ...list(L.pals, p => `${{ green: 0, blue: 1, purple: 2 }[p.k]} ${p.t} ${at(p.at)} ${p.left ?? 255}`),
  ...list(L.lamps, p => `${p.t} ${at(p.at)}`), ...list(L.statues, p => at(p.at)), ...list(L.cages, p => `${p.t} ${at(p.at)}`), ...list(L.gems, at), +!!L.locked].join('\n') + '\n';
module.exports = { LEAST, TEMPLATES, parse, stages, text };
if (require.main !== module) return;

const G = require('../engine.js'), fs = require('fs'), cp = require('child_process'), os = require('os');
const EXE = os.tmpdir() + '/forge-' + process.pid, F = process.argv[2], only = new RegExp('^(' + (process.argv[3] || '.*') + ')$'), slow = +(process.argv[4] || 1), START = Date.now();
cp.execSync(`gcc -O3 -march=native -w -mcmodel=medium -o ${EXE} ${__dirname}/forge.c -lm`); process.on('exit', () => { try { fs.unlinkSync(EXE); } catch {} });
const level = (spec, o) => { const t = parse(spec), L = { ...o.L }; for (const k of ['pals', 'cages', 'lamps', 'statues', 'gems']) if (!L[k]?.length) delete L[k];
  return { ...L, available: [t.you], transform: { rule: 'free' }, captured: t.flags.includes('s') ? 'statue' : 'gone', pushers: ['R', 'Q'], ...(t.flags.includes('p') ? { promotion: 'choose' } : {}), ...(t.flags.includes('m') ? { goal: 'mate' } : {}), stars: [], plan: o.plan }; };
// Play the plan with the game's own rules.
function check(L, steps) { let s = G.newGame(L), n = 0;
  for (const m of L.plan) { if (m.length === 1) { const pick = s.pick; if (!G.canTransform(L, s, m[0])) return 'no change to ' + m[0]; s = G.transform(s, m[0]); n += !pick; continue; }
    const x = G.moves(L, s).find(y => (y.who ? +y.who.slice(1) + 1 : 0) === m[0] && y.to[0] === m[1] && y.to[1] === m[2]); if (!x || x.watchers.length) return 'move ' + m; s = G.play(L, s, x); n++; }
  return !s.won ? 'no win' : n !== steps ? 'length ' + n : ''; }
const done = fs.existsSync(F) ? JSON.parse(fs.readFileSync(F)) : {}, save = () => { fs.writeFileSync(F + '.new', JSON.stringify(done)); fs.renameSync(F + '.new', F); };
const want = key => 3.6 + .35 * key.slice(-1) + (key.startsWith('mix') ? .8 : 0); // the difficulty a level aims for
const make = (args, from) => new Promise(ok => { const p = cp.execFile(EXE, ['make', ...args, 'seed=' + Math.floor(Math.random() * 1e9), ...(from ? ['from=1'] : [])], { maxBuffer: 1e8 }, (e, out) => { try { ok(JSON.parse(out)); } catch { ok({ r: { ok: 0, crash: 1 } }); } }); p.stdin.on('error', () => {}); p.stdin.end(from ? text(from) : ''); });
// Three rounds: the first one that works, then up to two more tries when it isn't hard enough yet. The best one stays.
const todo = []; for (let round = 1; round < 4; round++) for (const [k, l] of Object.entries(TEMPLATES)) l.forEach((spec, i) => { if (only.test(k + (i + 1))) todo.push([k + (i + 1), spec, round]); });
async function work() { for (let j; (j = todo.shift());) { const [key, spec, round] = j, old = done[key]; if (old?.spec === spec && old.L && (round <= (old.rounds || 1) || old.r.D >= want(key))) continue;
    const list = stages(spec, slow); let from = null, last = null, fails = 0;
    for (let i = 0; i < list.length;) { const g = list[i], o = await make([...g.args, 'secs=' + g.secs], from), r = o.r, end = i === list.length - 1; let bad = '';
      if (r.ok) { const L = level(spec, o); bad = check(L, r.steps); if (!bad) { from = L; if (end) last = { r, L }; } }
      console.log(`${((Date.now() - START) / 60000).toFixed(0)}m ${key} ${i + 1}/${list.length} ${bad ? 'REJECTED ' + bad : r.ok ? 'ok ' : 'NOT'} D ${r.D} S ${r.steps} least ${r.least} jobs ${r.jobs}${r.jobs ? ' lazy ' + r.lazy.toString(2) : ''} idle ${r.idle} hand ${r.handovers} split ${r.split} again ${r.again} choice ${r.choice} chain ${r.chain} tempt ${r.tempt} traps ${r.traps} positions ${r.positions}`);
      if (r.ok && !bad) { i++; fails = 0; } else if (++fails > 2) { fails = 0; if (!i) break; i--; if (!i) from = null; else { i = 0; from = null; } } }
    if (last) { if (!old?.L || old.spec !== spec || last.r.v > old.r.v) done[key] = { spec, rounds: round, ...last }; else old.rounds = round; save(); } else if (round < 3) todo.push(j); } }
for (let i = 0; i < (+process.env.JOBS || os.cpus().length || 2); i++) work();
