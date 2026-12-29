// Makes the Expert levels: runs tools/expert.c for every recipe, then plays each result with the real rules (engine.js).
// Use: node tools/make-expert.js <file for the results> [recipe]. Needs gcc. Run it again to go on where it stopped.
// A level as text for expert.c
const text = L=>{const o=[L.map.length+' '+L.map[0].length,...L.map,L.start.type,L.start.at.join(' '),L.goal?'0 0':L.exit.join(' '),`${+(L.goal=='mate')} ${+(L.captured=='statue')} ${+!!L.promotion}`,L.enemies.length,...L.enemies.map(e=>`${e.t} ${e.at.join(' ')} ${+!!e.hunt}`),(L.pals||[]).length,...(L.pals||[]).map(p=>`${{green:0,blue:1,purple:2}[p.k]} ${p.t} ${p.at.join(' ')} ${p.left??255}`),(L.lamps||[]).length,...(L.lamps||[]).map(p=>`${p.t} ${p.at.join(' ')}`),(L.statues||[]).length,...(L.statues||[]).map(p=>p.at.join(' ')),(L.cages||[]).length,...(L.cages||[]).map(p=>`${p.t} ${p.at.join(' ')}`)];return o.join('\n')+'\n'};
if (require.main !== module) { module.exports = { text }; return; }
const G = require('../engine.js'), fs = require('fs'), cp = require('child_process'), os = require('os');
const EXE = os.tmpdir() + '/expert', F = process.argv[2], only = process.argv[3];
cp.execSync(`gcc -O3 -march=native -w -o ${EXE} ${__dirname}/expert.c -lm`);
// you, red, friends (g bait, b partner, p blocker; number: moves, 0 is no limit), cages, lanterns, statues,
// flags (m mate, s captured pieces turn to stone, d one decoy allowed, p promotion and the piece it must be), map, steps, difficulty, hedges %
const X = {
  pawn: ['P NRB bN0 - - 0 pN 8 9 40 22', 'P NRB pN2 - - 0 pQ 8 9 42 22', 'P QRN bB0 B - 0 p 8 10 46 22', 'P NQB gN2 N - 0 p 8 10 50 22', 'P NRBQ bB0 - - 0 pN 9x8 11 54 22', 'P NRBQ bN0pB1 - - 0 pQ 9x8 11 58 22', 'P NRBQ bR0gN2 - - 0 pN 11x9 14 70 24 b', 'P QRBN bN0pB1 N - 0 p 12x9 16 80 24 b'],
  change: ['R QN pB1 N - 0 - 8 8 42 20', 'B QR pN1 N - 0 - 8 8 44 20', 'N QRB pB1 R - 0 - 8 8 46 20', 'R QRN gN2 B - 0 - 8 9 50 20', 'N QRN pR1 B - 0 - 8 9 54 20', 'B QRN bN0 R - 0 - 8 10 58 20', 'R QBNR pB1 NB - 0 - 11x9 14 70 22 b', 'N QRBR gB2 RB - 0 - 11x9 16 80 22 b'],
  bait: ['R QB gN2 - - 0 - 8 7 42 20', 'N QR gN2 - - 0 - 8 7 44 20', 'B QR gB2 - - 0 - 8 8 46 20', 'R QRN gN2gB2 - - 0 - 8 8 50 20', 'N QRB gB2gN2 - - 0 - 8 9 54 20', 'B QRN gN2gB2 - - 0 - 8 10 58 20', 'R QBNR gN3gN2 - - 0 - 11x9 14 70 22 b', 'N QRBK gB3gN2 - - 0 - 11x9 16 80 22 b'],
  block: ['R QBN pN1 - - 0 - 8 7 42 20', 'N QRB pB1 - - 0 - 8 7 44 20', 'B QRN pR1 - - 0 - 8 8 46 20', 'R QBN pN1pB1 - - 0 - 8 8 50 20', 'N QRB pN1pB1 - - 0 - 8 9 54 20', 'B QRN pN1pR1 - - 0 - 8 10 58 20', 'R QBNR pN2pB1pN1 - - 0 - 11x9 14 70 22 b', 'N QRBQ pN2pB2pR1 - - 0 - 11x9 16 80 22 b'],
  hunt: ['N KR gN2 R - 0 - 8 8 42 20', 'B KR gN2 N - 0 - 8 8 44 20', 'R KQ gN2 N - 0 - 8 8 46 20', 'N KQ gB2 B - 0 - 8 9 50 20', 'R KBN gN2 - - 0 - 8 9 54 20', 'B KR gB2 R - 0 - 8 10 54 20', 'N KR gN2pB2 - - 0 - 11x9 13 66 22 b', 'R KQB gN2pN1 B - 0 - 11x9 15 76 22 b'],
  team: ['R QB bN0 - - 0 - 8 7 42 20', 'N QR bB0 - - 0 - 8 7 44 20', 'B QR bN0 - - 0 - 8 8 46 20', 'R QRN bB0 - - 0 - 8 8 50 20', 'N QRB bR0 - - 0 - 8 9 54 20', 'R QB bN0pN1 - - 0 - 8 10 56 20', 'B QRNB bN0gN2 - - 0 - 11x9 14 72 24 b', 'N QRBN bR0bB0pN1 - - 0 - 11x9 15 80 26 b'],
  mate: ['Q KR bN0 - - 0 m 8 4 30 14', 'R KBN bR0 - - 0 m 8 5 32 14', 'Q KR bB0 - - 0 m 8 5 34 14', 'Q KRN bK0 - - 0 m 8 5 36 14', 'R KRN bR0bN0 - - 0 m 8 5 38 16', 'Q KQ bN0 - - 0 m 8 5 40 16', 'R KBN bR0bB0 - - 0 m 8 6 44 18', 'Q KQN bR0 - - 0 m 8 6 48 18'],
  mix: ['R QBN bN0gN2 - B 1 sd 11x9 14 80 24 b', 'N QRB gB2pR1 R - 0 d 11x9 15 84 22 b', 'R QBN gN2pN1 B R 1 sd 11x9 16 88 24 b', 'B QRN bR0gN2pN1 N - 0 d 11x9 17 92 24 b', 'N QRBN bB0pB1gN2 R - 0 sd 12x9 18 96 24 b', 'R QRBN bN0gB2 N B 1 sd 12x9 19 100 24 b', 'P QRBN bN0gN2pB2 R R 1 spd 12x9 20 104 24 b', 'P QRBN bB0gN2pN1 N B 1 spd 12x9 21 112 24 b'],
};
const strip = o => { const L = o.L, k = ['pals', 'cages', 'lamps', 'statues']; for (const x of k) if (!L[x].length) delete L[x]; return L; };
const make = (spec, o) => { const a = spec.split(' '), L = strip(o); return { ...L, available: [a[0]], transform: { rule: 'free' }, captured: a[6].includes('s') ? 'statue' : 'gone', pushers: ['R', 'Q'], ...(a[6].includes('p') ? { promotion: 'choose' } : {}), ...(a[6].includes('m') ? { goal: 'mate' } : {}), stars: [], plan: o.plan }; };
// Play the plan with the real rules. Red must never have a choice on the way.
function check(L, steps) {
  let s = G.newGame(L), n = 0;
  for (const m of L.plan) { if (m.length === 1) { const pick = s.pick; if (!G.canTransform(L, s, m[0])) return 'no change to ' + m[0]; s = G.transform(s, m[0]); n += !pick; continue; }
    const x = G.moves(L, s).find(y => (y.who ? +y.who.slice(1) + 1 : 0) === m[0] && y.to[0] === m[1] && y.to[1] === m[2]); if (!x || x.watchers.length) return 'move ' + m;
    const a = G.apply(L, s, x); if (!a.won && G.checked(L, a) && G.replies(L, a).length > 1) return 'replies'; if (x.bait) { const c = G.attackers(L, a, x.bait.at).map(e => e.t); if (new Set(c).size < c.length) return 'equal bait takers'; } s = G.play(L, s, x); n++; }
  return !s.won ? 'no win' : n !== steps ? 'length ' + n : '';
}
const done = fs.existsSync(F) ? JSON.parse(fs.readFileSync(F)) : {}, jobs = Object.entries(X).flatMap(([t, l]) => l.map((s, i) => [`${t}${i + 1}`, s])).filter(x => !only || x[0].startsWith(only));
let round = 0, todo = []; const good = k => done[k]?.r.bad === 0;
const next = () => { while (!todo.length) { if (++round > 6) return null; todo = jobs.filter(x => !good(x[0])).map(x => [...x, round]); console.log(`round ${round}: ${todo.length} to do`); if (!todo.length) return null; } return todo.shift(); };
function run() { const j = next(); if (!j) return; const [key, spec, k] = j, a = spec.split(' '), b = a.length > 11, seed = k * 101 + jobs.findIndex(x => x[0] === key) + (Date.now() % 1e6) * 1000, secs = b ? 300 + k * 100 : 50 + k * 30, from = done[key]?.spec === spec && (k % 3 || b) ? done[key] : null;
  const p = cp.execFile(EXE, [...a.slice(0, 11), seed, secs, b ? 300000 : from ? 0 : [], from ? 'from' : []].flat().map(String), { maxBuffer: 1e8 }, (e, out) => { let m = 'crash'; try { const o = JSON.parse(out); m = `bad ${o.r.bad} steps ${o.r.steps} D ${o.r.D} safe ${o.r.cavg} progress ${o.r.pavg} ways ${o.r.ways} positions ${o.r.states}`;
      if (o.r.bad < 98) { const L = make(spec, o), w = check(L, o.r.steps); if (w) { o.r.bad += 20; m += ' REJECTED ' + w; } const d = done[key]; if (!d || o.r.bad < d.r.bad || o.r.bad === d.r.bad && o.r.D > d.r.D) { done[key] = { r: o.r, spec, L }; fs.writeFileSync(F, JSON.stringify(done)); } } } catch (x) { m += ' ' + x.message + ' ' + String(e || '').slice(0, 200); } console.log(key, m); run(); }); if (from) p.stdin.end(text(from.L)); }
for (let i = 0; i < (os.cpus().length || 2); i++) run();
