// The templates for the Expert levels, and the runner that turns each one into a level.
//   node tools/templates.js <results.json> [template] [minutes factor]     needs gcc; run it again to go on where it stopped
//
// A template is a cast, not a board: you | red pieces | helpers | caged pieces | lanterns | statues | flags | size | hedges %
//   helpers  g green (bait), b blue (partner), p purple (blocker, any number of moves), each followed by its piece
//   flags    p pawns choose their new piece, s captured pieces turn to stone, m checkmate; a red K hunts you unless m
// The rules every level must meet, checked over ALL wins that exist, not just the shortest (tools/forge.c):
//   1  every piece you control has to move at least LEAST times      2  every green piece has to be taken as bait
//   3  every purple piece has to block a red line                    4  without a blue partner there is no win
//   5  lanterns must burn, statues must be pushed, cages must be used, pawns must promote
//   6  at most one red piece may be only a decoy                     7  red never has a choice you can't predict
// Big casts are grown: a puzzle with two helpers first, then one helper more at a time, each time until the rules hold again.
const LEAST = 4;
const TEMPLATES = {
  pawn: ['P QR bN gN | - - 0 p 8 26', 'P QB gB bN | - - 0 p 8 26', 'P QRN bB pN | - - 0 p 8 26', 'P QNB gN pB | - - 0 p 9x8 28', 'P QRB bN gB pN | - - 0 p 9x8 30', 'P QRN gN bB pB | - - 0 p 9x8 30', 'P QRNB bR gN pN bB | - - 0 p 10x8 32', 'P QRBN gB bN pB gN | - - 0 p 10x8 32'],
  change: ['R QN bN | N - 0 - 8 26', 'B QR pN | N - 0 - 8 26', 'N QRB gN | B - 0 - 8 26', 'R QBN bB gN | N - 0 - 8 28', 'N QRB pN gB | R - 0 - 9x8 28', 'B QRN bN pB | N - 0 - 9x8 30', 'N QRBN bB gN pN | B - 0 - 9x9 32', 'R QBNR bN gB pN | NB - 0 - 10x8 32'],
  bait: ['R QB gN gB | - - 0 - 8 25', 'N QR gB gN | - - 0 - 8 25', 'B QRN gN bN | - - 0 - 8 25', 'R QBN gN gN bN | - - 0 - 8 28', 'N QRB gB gN pN | - - 0 - 9x8 28', 'B QRN gN gB bN | - - 0 - 9x8 30', 'R QBNR gN gB gN bN | - - 0 - 10x8 32', 'N QRBN gB gN bB gN | - - 0 - 10x8 32'],
  block: ['R QB pN pB | - - 0 - 8 25', 'N QR pB pN | - - 0 - 8 25', 'B QRN pN pN | - - 0 - 8 25', 'R QBN pN pB bN | - - 0 - 8 28', 'N QRB pB pN gN | - - 0 - 9x8 28', 'B QRN pN pR bN | - - 0 - 9x8 30', 'R QBNR pN pB pN bN | - - 0 - 10x8 32', 'N QRBQ pB pN bB gN | - - 0 - 10x8 32'],
  hunt: ['N KR gN | - - 0 - 8 24', 'R KQ bN | - - 0 - 8 24', 'B KRN gN bN | - - 0 - 8 24', 'N KQB bB gN | - - 0 - 8 26', 'R KQN pN bN | - - 0 - 8 26', 'N KRB gB pN | - - 0 - 8 26', 'R KQBN bN gN pB | - - 0 - 9x8 28', 'N KQRB bB gN pN | - - 0 - 9x8 28'],
  team: ['R QB bN bB | - - 0 - 8 25', 'N QR bB bN | - - 0 - 8 25', 'B QRN bN bR | - - 0 - 8 25', 'R QBN bN bB bN | - - 0 - 8 28', 'N QRB bB bR gN | - - 0 - 9x8 28', 'B QRN bN bB pN | - - 0 - 9x8 30', 'R QBNR bN bB bN gN | - - 0 - 10x8 32', 'N QRBN bB bN bR pN | - - 0 - 10x8 32'],
  mate: ['Q KR bN | - - 0 m 8 24', 'R KB bR | - - 0 m 8 24', 'R KRN bN | - - 0 m 8 24', 'Q KN bB pN | - - 0 m 8 26', 'R KRB bR gN | - - 0 m 8 26', 'Q KQN bN gB | - - 0 m 8 26', 'R KRBN bB bN | - - 0 m 8 28', 'Q KQRN bN gN pN | - - 0 m 9x8 28'],
  mix: ['R QBN bN gN pN | - - 0 s 9x8 28', 'N QRB bB gN pB | N - 0 - 9x8 30', 'R QBN bN gB pN | - B 1 - 9x9 30', 'B QRNB bR gN pN gB | - - 0 - 10x8 32', 'R QBNR bN pB gN bB | - N 1 - 10x9 32', 'P QRBN bN gN pB bR | - - 0 p 10x9 32', 'R QBNR bN gN pN bB gP | - B 1 p 11x9 34', 'R QBNRN bN gN pN bB gP bR gB | - B 1 p 12x9 36'],
};
const parse = spec => { const [a, b] = spec.split(' | '), [hero, reds, ...pals] = a.split(' '), [cages, lamps, statues, flags, size, hedges] = b.split(' '); return { hero, reds, pals, cages, lamps, statues, flags, size, hedges: +hedges }; };
// The stages of growth: arguments for forge, seconds, positions.
const stages = spec => { const t = parse(spec), all = t.pals.length, [h, w = h] = t.size.split('x').map(Number), out = [];
  for (let n = Math.min(2, all); n <= all; n++) { const last = n === all, extra = last || n >= 3, less = all - n;
    out.push({ args: [t.hero, last ? t.reds : t.reds.slice(0, Math.max(2, Math.min(t.reds.length, n + 1))), t.pals.slice(0, n).join(''), extra ? t.cages : '-', extra ? t.lamps : '-', extra ? t.statues : '0', t.flags, `${Math.max(8, h - less)}x${Math.max(8, w - (less > 1))}`, LEAST, t.hedges - 2 * less], secs: [60, 100, 150, 220, 300, 360, 420, 480, 540][n], cap: [0, 60000, 80000, 150000, 250000, 400000, 600000, 900000, 1200000][n] }); }
  return out; };
// A level as text for forge.
const text = L=>{const o=[L.map.length+' '+L.map[0].length,...L.map,L.start.type,L.start.at.join(' '),L.goal?'0 0':L.exit.join(' '),`${+(L.goal=='mate')} ${+(L.captured=='statue')} ${+!!L.promotion}`,L.enemies.length,...L.enemies.map(e=>`${e.t} ${e.at.join(' ')} ${+!!e.hunt}`),(L.pals||[]).length,...(L.pals||[]).map(p=>`${{green:0,blue:1,purple:2}[p.k]} ${p.t} ${p.at.join(' ')} ${p.left??255}`),(L.lamps||[]).length,...(L.lamps||[]).map(p=>`${p.t} ${p.at.join(' ')}`),(L.statues||[]).length,...(L.statues||[]).map(p=>p.at.join(' ')),(L.cages||[]).length,...(L.cages||[]).map(p=>`${p.t} ${p.at.join(' ')}`)];return o.join('\n')+'\n'};
module.exports = { LEAST, TEMPLATES, parse, stages, text };
if (require.main !== module) return;

const G = require('../engine.js'), fs = require('fs'), cp = require('child_process'), os = require('os');
const EXE = os.tmpdir() + '/forge-' + process.pid, F = process.argv[2], only = new RegExp('^(' + (process.argv[3] || '.*') + ')$'), slow = +(process.argv[4] || 1);
cp.execSync(`gcc -O3 -march=native -w -mcmodel=medium -o ${EXE} ${__dirname}/forge.c -lm`);
const level = (spec, o) => { const t = parse(spec), L = { ...o.L }; for (const k of ['pals', 'cages', 'lamps', 'statues']) if (!L[k].length) delete L[k];
  return { ...L, available: [t.hero], transform: { rule: 'free' }, captured: t.flags.includes('s') ? 'statue' : 'gone', pushers: ['R', 'Q'], ...(t.flags.includes('p') ? { promotion: 'choose' } : {}), ...(t.flags.includes('m') ? { goal: 'mate' } : {}), stars: [], plan: o.plan }; };
// Play the plan with the game's own rules.
function check(L, steps) { let s = G.newGame(L), n = 0;
  for (const m of L.plan) { if (m.length === 1) { const pick = s.pick; if (!G.canTransform(L, s, m[0])) return 'no change to ' + m[0]; s = G.transform(s, m[0]); n += !pick; continue; }
    const x = G.moves(L, s).find(y => (y.who ? +y.who.slice(1) + 1 : 0) === m[0] && y.to[0] === m[1] && y.to[1] === m[2]); if (!x || x.watchers.length) return 'move ' + m; s = G.play(L, s, x); n++; }
  return !s.won ? 'no win' : n !== steps ? 'length ' + n : ''; }
const done = fs.existsSync(F) ? JSON.parse(fs.readFileSync(F)) : {}, todo = [];
const plan = round => Object.entries(TEMPLATES).forEach(([k, l]) => l.forEach((spec, i) => { const key = k + (i + 1); if (only.test(key) && !(done[key]?.spec === spec && done[key].r.ok && (round > 1 || done[key].r.D >= want(key)))) todo.push([key, spec, round]); }));
let round = 0, busy = 0; const next = () => { if (!todo.length && round < 4 && !busy) plan(++round); return todo.shift(); };
const want = key => 4.8 + .2 * key.slice(-1); // the difficulty a level aims for
const save = () => fs.writeFileSync(F, JSON.stringify(done));
async function work() { for (let j; (j = next());) { busy++; const [key, spec, k] = j, list = stages(spec); let from = null, last, i = 0; const part = done[key + ' part'];
    if (part?.spec === spec && (k > 1 || part.i > 1)) { from = part.L; i = part.r.ok && part.i < list.length ? part.i : part.i - 1; } // go on from the last stage that was (nearly) good
    for (; i < list.length; i++) { const g = list[i]; let best = null; for (let t = 0; t < 3; t++) { const o = await new Promise(ok => { const args = [from ? '+' : '-', ...g.args, Date.now() % 1e9 + t, g.secs * slow * (1 + .5 * (k - 1)), g.cap].map(String); const p = cp.execFile(EXE, args, { maxBuffer: 1e8 }, (e, out) => { try { ok(JSON.parse(out)); } catch (x) { console.log(key, 'crash', String(e).slice(0, 200)); ok(null); } }); p.stdin.on('error', () => {}); if (from) p.stdin.end(text(from)); });
          if (!o || !o.plan) continue; const L = level(spec, o), bad = check(L, o.r.steps); if (bad) { console.log(key, 'REJECTED', bad); o.r.ok = 0; } const z = { r: o.r, L }; if (!best || z.r.ok > best.r.ok || z.r.ok === best.r.ok && (z.r.ok ? z.r.D > best.r.D : z.r.v > best.r.v)) best = z; if (best.r.ok && (i < list.length - 1 || best.r.D >= want(key))) break; }
      if (!best) break; if (best.r.missing <= 3 && !(i === list.length - 1 && best.r.ok)) { done[key + ' part'] = { spec, i: i + 1, ...best }; save(); } from = best.L; const r = best.r; last = i === list.length - 1 ? best : null; console.log(`${key} ${i + 1}/${list.length} ${r.ok ? 'ok ' : 'NOT'} D ${r.D} steps ${r.steps} least ${r.least} missing ${r.missing} jobs ${r.jobs} handovers ${r.handovers} walk ${r.walk} effort ${r.effort} traps ${r.traps} idle ${r.idle} positions ${r.positions}`); if (!r.ok && r.missing > 2) break; }
    if (last) { const d = done[key]; if (!d || d.spec !== spec || last.r.ok > d.r.ok || last.r.ok === d.r.ok && last.r.D > d.r.D) { done[key] = { spec, ...last }; save(); } } busy--; } }
for (let i = 0; i < (+process.env.JOBS || os.cpus().length || 2); i++) work();
