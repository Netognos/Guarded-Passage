// The templates for the Expert levels, and the runner that turns each one into a level.
//   node tools/templates.js <results.json> [template, such as bait3 or mix.*] [time factor]     needs gcc; run it again to go on where it stopped
//
// A template is a cast, not a board: the piece you play, the red pieces, the helpers, and what else is in the garden.
//   red      ? any piece that suits the helper it comes with;  ~ behind a piece: it walks up and down; K hunts you (with flag m you have to give checkmate)
//   helpers  g green (bait), b blue (partner), p purple (blocker, any number of moves), each followed by its piece
//   into: what your pawn has to become    cage, lamp: pieces    statue, star: how many    flags: p pawns choose their new piece, s captured pieces turn to stone, b blocking is the theme
// tools/forge.c looks for a board where these rules hold in ALL wins that exist, not just the shortest:
//   1  every piece you control has to move at least LEAST times      2  every green piece has to be taken as bait
//   3  purple has to block a red line                                4  lanterns must burn, statues must be pushed, cages must be used,
//   5  at most one red piece may be only a decoy                        pawns must promote
//   6  red never has a choice you can't predict
// Then it makes the board as hard as it can: see grade() and worth() there.
const LEAST = 4;
const TEMPLATES = {
  pawn: ['P QR bNgN', 'P QB gBbN into=N', 'P QRN bBgN', 'P QRB bNgNpN into=N', 'P QNB gNbBpB', 'P QRN bNbBgP', 'P QRNB gNbBpNgP', 'P QRBN bNgBpNbB'].map(x => x + ' flags=p'),
  change: ['R QN bNgB cage=N', 'B QR gNpN cage=N', 'N QRB gNbB cage=B', 'R QBN bBgNpN cage=N', 'N QRB pNgBbN cage=R', 'B QRN bNgBpN cage=N', 'N QRBN bBgNpNgB cage=B', 'R QBNR bNgBpN cage=NB'],
  bait: ['R QB gNgB', 'N QR gBgN', 'B QRN gNbNgN', 'R QBN gNgBgN', 'N QRB gBgNpN', 'B QRNB gNgBbNgN', 'R QBNR gNgBpNbN', 'N QRBNB gBgNbBgNpN'],
  block: ['R QB pNpB', 'N QR pBpN', 'B QRN pNbNpB', 'R QBN pBbNpN', 'N QRB pBpNgN', 'B QRNB pNpBbNgN', 'R QBNR pNpBbNpN', 'N QRBQB pBpNbBgNpN'].map(x => x + ' flags=b'),
  hunt: ['N KR gNbB', 'R KQ bNgB', 'B KRN gNbN', 'N KQB bBgN', 'R KQN pNbNgB', 'N KRB gBpNbB', 'R KQBN bNgNpBbB', 'N KQRB bBgNpNgB'],
  team: ['R QBN bNbBgN', 'N QRB bBbNpN', 'B QRN bNbRgB', 'R QBN bNbBbN', 'N QRB bBbRgN', 'B QRNB bNbBpNbN', 'R QBNR bNbBbNgN', 'N QRBNB bBbNbRpNbB'],
  mate: ['Q KR bNgN', 'R KBN bRbN', 'R KRN bNbB', 'Q KRB bBpNgN', 'R KRB bRgNbN', 'Q KQN bNgBbB', 'R KRBN bBbNgNpN', 'Q KQRN bNgNpNbB'].map(x => x + ' flags=m'),
  mix: ['R QBN bNgNpN flags=s', 'N QRB~ bBgNpB star=2', 'R QBN bNgBpN lamp=B statue=1', 'B QRNB bRgNpNgB cage=N', 'R QBNR bNgBpNbB lamp=N statue=1', 'R QBNRB bNgNpBbBgB lamp=B', 'N QRBN bBgNpBbR > gB > lamp=B > bN', 'R QBNRB bNgNpBbBgB > bB > lamp=N > statue=1 > cage=N > bN'],
};
const parse = spec => { const [you, red, help, ...more] = spec.split(' > ')[0].split(' '), o = Object.fromEntries(more.map(x => x.split('='))); return { you, red, help: help.match(/../g), ...o, flags: o.flags || '' }; };
// The stages: a cast with a pawn, or with more than five helpers, grows one helper at a time from a smaller puzzle that is already
// good. In the biggest ones lanterns, statues, cages and stars come one at a time too.
// Or the template gives the steps itself:  R QBN bNgNpB > bB > lamp=N   (a new helper brings a red piece that suits it).
const steps = (spec, slow) => { const [, ...add] = spec.split(' > '), t = parse(spec), out = [], red = t.red.match(/.~?/g), help = [...t.help], more = [];
  const push = (secs, last) => out.push({ secs: Math.round(secs * slow), args: [`you=${t.you}`, `red=${red.join('')}`, `help=${help.join('')}`, ...more, `flags=${t.flags}`, `size=${t.size || '10x9'}`, 'hedge=40', `soft=${last ? 200000 : 60000}`, 'cap=1500000', ...(last ? [] : ['tight=1'])] });
  push(help.length < 5 ? 330 : 540, 0); add.forEach((x, i) => { if (x.includes('=')) more.push(x); else help.push(x), red.push('?'); push(240, i === add.length - 1); }); return out; };
const stages = (spec, slow = 1) => { if (spec.includes(' > ')) return steps(spec, slow); const t = parse(spec), all = t.help.length, extra = ['lamp', 'statue', 'cage', 'star'].filter(k => t[k]), big = all + extra.length > 5, reds = t.red.match(/.~?/g), out = [], first = t.you === 'P' ? 2 : big ? Math.min(all, 5) : Math.min(all, 4);
  const size = all < 3 ? '8x8' : all < 5 ? '9x8' : all < 6 ? '10x8' : '10x9';
  const add = (n, more, last) => { const load = n + (t.you === 'P') + more.length, alone = !out.length;
    out.push({ secs: Math.round((alone ? [0, 60, 90, 180, 330, 540, 800][Math.min(6, load)] : big ? 240 : [0, 60, 90, 180, 300, 420, 540][Math.min(6, load)]) * slow * (last || big ? 1 : .6)),
      args: [`you=${t.you}`, `red=${reds.slice(0, last && !big ? reds.length : Math.min(reds.length, Math.max(2, n))).join('')}`, `help=${t.help.slice(0, n).join('')}`, ...more.map(k => k + '=' + t[k]), `flags=${t.flags}`, ...(t.into ? ['into=' + t.into] : []), `size=${size}`, 'hedge=' + (big ? 40 : 36), `soft=${[0, 0, 40000, 40000, 60000, 80000, 120000, 200000, 300000][n]}`, `cap=${t.you === 'P' || n > 5 ? 1500000 : 500000}`, ...(last ? [] : ['tight=1'])] }); };
  for (let n = first; n <= all; n++) add(n, n === all && !big ? extra : [], n === all && (!big || !extra.length));
  if (big) extra.forEach((k, i) => add(all, extra.slice(0, i + 1), i === extra.length - 1));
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
const want = key => Math.max(4.4, 3.6 + .35 * key.slice(-1) + (key.startsWith('mix') ? .8 : 0)); // the difficulty a level aims for
// Which of two good levels is better: harder, more order and choice, less walking up and down (the same wishes as worth() in forge.c).
const score = r => 14 * r.D + 2 * Math.min(r.chain, 10) + Math.min(r.tempt, 10) + 2 * Math.min(r.traps, 6) + 7 * r.choice - 4 * Math.max(0, r.again - 4) - 8 * (r.narrow || 0) + 1.5 * Math.min(18, Math.max(0, r.handovers - Math.max(0, r.again - 4) / 2)) - .8 * Math.max(0, r.steps - 2 * r.handovers - 6) - 5 * Math.max(0, Math.log2(r.positions / 60000));
const make = (args, from) => new Promise(ok => { const p = cp.execFile(EXE, ['make', ...args, 'seed=' + Math.floor(Math.random() * 1e9), ...(from ? ['from=1'] : [])], { maxBuffer: 1e8 }, (e, out) => { try { ok(JSON.parse(out)); } catch { ok({ r: { ok: 0, crash: 1 } }); } }); p.stdin.on('error', () => {}); p.stdin.end(from ? text(from) : ''); });
// Three rounds: the first one that works, then up to two more tries when it isn't hard enough yet. The best one stays. Smaller
// puzzles on the way to a big one are kept as parts, so that a big cast can go on from the last one that was good.
const todo = []; for (let round = 1; round < 4; round++) for (const [k, l] of Object.entries(TEMPLATES)) l.forEach((spec, i) => { if (only.test(k + (i + 1))) todo.push([k + (i + 1), spec, round]); });
const lack = key => done[key]?.L ? want(key) - done[key].r.D : 9; todo.sort((a, b) => a[2] - b[2] || lack(b[0]) - lack(a[0])); // the ones that are furthest from their aim first
const TRIES = 4; // from one part, before it goes back a stage
async function work() { for (let j; (j = todo.shift());) { const [key, spec, round] = j; if (done[key]?.spec !== spec) done[key] = { spec, rounds: 0, parts: [] }; const d = done[key]; d.parts ||= []; if (d.L && (round <= d.rounds || d.r.D >= want(key))) continue;
    const list = stages(spec, slow); let won = false;
    for (let go = 0; go < 6 + 3 * list.length && !won; go++) { let i = 0, from = null; for (let k = list.length - 2; k >= 0 && !from; k--) { const p = (d.parts[k] || []).filter(p => p.fails < TRIES).sort((a, b) => a.fails - b.fails || b.v - a.v)[0]; if (p) from = p, i = k + 1; }
      const have = from?.L.enemies.map(e => e.t + (e.patrol ? '~' : '')) || [], args = list[i].args.map(a => a.startsWith('red=') && from ? 'red=' + [...have, ...a.slice(4).match(/.~?/g).slice(have.length)].join('') : a);
      const o = await make([...args, 'secs=' + list[i].secs], from?.L), r = o.r, last = i === list.length - 1; let bad = '', L; if (r.ok) { L = level(spec, o); bad = check(L, r.steps); }
      console.log(`${((Date.now() - START) / 60000).toFixed(0)}m ${key} ${i + 1}/${list.length} ${bad ? 'REJECTED ' + bad : r.ok ? 'ok ' : 'NOT'} D ${r.D} S ${r.steps} least ${r.least} jobs ${r.jobs}${r.jobs ? ' lazy ' + r.lazy.toString(2) : ''} idle ${r.idle} hand ${r.handovers} split ${r.split} again ${r.again} choice ${r.choice} chain ${r.chain} tempt ${r.tempt} traps ${r.traps} positions ${r.positions}`);
      if (!r.ok || bad) { if (from) from.fails++; else if (list.length === 1 && go > 3) break; } else if (!last) (d.parts[i] ||= []).push({ L, v: r.v, D: r.D, fails: 0 }); else { won = true; if (from) from.fails++; if (!d.L || score(r) + 40 * Math.min(r.D, 4.2) > score(d.r) + 40 * Math.min(d.r.D, 4.2)) Object.assign(d, { r, L }); } save(); }
    if (won || round === 3) d.rounds = round; else todo.push(j[3] ? [key, spec, 3, 1] : [key, spec, round, 1]); save(); } }
for (let i = 0; i < (+process.env.JOBS || os.cpus().length || 2); i++) work();
