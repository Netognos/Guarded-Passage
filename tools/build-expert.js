// Puts the results of tools/templates.js into levels.js as the Expert world: one list, from easier to harder, with names, stars, tips
// and the plan for hints.   node tools/build-expert.js <results.json> [--partial: also when some templates have no level yet]
const fs = require('fs'), G = require('../engine.js'), { TEMPLATES } = require('./templates.js'), FILE = __dirname + '/../levels.js';
const W = require(FILE), X = W[3], J = JSON.stringify, found = JSON.parse(fs.readFileSync(process.argv[2])), THEME = 'Everything together';
const PART = process.argv.includes('--partial'), text = n => `Finish in ${n} moves or fewer`, CLEAN = { id: 'clean', text: 'No hints, hidden danger tiles, never captured', blind: true, solo: true };
const slug = n => 'x-' + n.toLowerCase().normalize('NFD').replace(/[^a-z0-9 -]/g, '').trim().replace(/ +/g, '-');
// Eight names for every eight templates, roughly from easy to hard. Some only fit a level that has what they talk about.
const NAMES = [
  ['One Road Up', 'The Horse at the Top', 'Think Before You Climb', 'Not a Queen This Time', 'A Costly Crown', 'The Narrow Ladder', 'The Pawn’s Master Plan', 'The Smallest Hero'],
  ['The Right Moment', 'No Step to Waste', 'Two Minds', 'The Quick Costume', 'Now or Never', 'The Queen’s Net', 'The Third Face', 'The Perfect Switch'],
  ['The Poisoned Gift', 'A Small Price', 'The Hungry Crown', 'Who Bites First?', 'The Double Trick', 'First One, Then the Other', 'The Great Sacrifice', 'Two Horses for a Gate'],
  ['Purple in Between', 'The Last Door', 'The Exact Tile', 'Two Bolts', 'Shut and Run', 'The Blind Tower', 'Three Lines Closed', 'The Queen’s Screen'],
  ['One Step Ahead', 'The Trapdoor', 'He Follows Your Shadow', 'The Cold Trail', 'Bait for a King’s Guard', 'Between King and Queen', 'Close It Behind You', 'The Final Chase'],
  ['The Quiet Partner', 'Two Plans, One Gate', 'After You', 'Shoulder to Shoulder', 'The Master Team', 'Three Friends, One Way', 'Nobody Left Behind', 'The Whole Garden Helps'],
  ['The Narrow Net', 'No Escape', 'Step by Step', 'The King’s Last Tile', 'The Silent Move', 'Queen Against Queen', 'One Perfect Plan', 'The Masterpiece'],
  ['Open and Close', 'The Purple Eclipse', 'The Secret Order', 'The Last Lantern', 'One After Another', 'The Borrowed Horse', 'Light the Bait', 'The Grand Puzzle'],
];
const red = (L, t) => L.enemies.some(e => e.t === t), team = (L, k, t) => L.pals.filter(p => p.k === k && (!t || p.t === t)).length, first = L => L.plan.find(m => m.length === 1)?.[0], friendPawn = L => L.pals.some(p => p.t === 'P');
const FITS = { 'The Horse at the Top': L => !friendPawn(L) && first(L) === 'N', 'Not a Queen This Time': L => !friendPawn(L) && first(L) !== 'Q', 'A Costly Crown': friendPawn, 'The Queen’s Net': L => red(L, 'Q'), 'The Third Face': L => L.cages?.length > 1,
  'The Hungry Crown': L => red(L, 'Q'), 'Two Horses for a Gate': L => team(L, 'green', 'N') > 1, 'Two Bolts': L => team(L, 'purple') === 2, 'The Blind Tower': L => red(L, 'R'), 'Three Lines Closed': L => team(L, 'purple') > 2, 'The Queen’s Screen': L => red(L, 'Q'),
  'Bait for a King’s Guard': L => team(L, 'green') > 0, 'Between King and Queen': L => red(L, 'Q'), 'Three Friends, One Way': L => L.pals.length > 2, 'Queen Against Queen': L => L.start.type === 'Q' && red(L, 'Q'),
  'The Purple Eclipse': L => L.lamps && team(L, 'purple') > 0, 'The Last Lantern': L => L.lamps, 'Light the Bait': L => L.lamps && team(L, 'green') > 0, 'The Borrowed Horse': L => L.cages?.some(c => c.t === 'N'), 'The Grand Puzzle': (L, i) => i === 7 };
const allot = (names, list) => { let best = null, least = 1e9; const go = (i, left, cost, got) => { if (cost >= least) return; if (i === list.length) { least = cost; best = got; return; } for (const n of left) go(i + 1, left.filter(x => x !== n), cost + Math.abs(names.indexOf(n) - i) + (FITS[n] && !FITS[n](list[i].L, i) ? 100 : 0), [...got, n]); };
  go(0, names, 0, []); best.forEach((n, i) => { if (FITS[n] && !FITS[n](list[i].L, i)) console.log('this name does not fit:', n); }); return best; };
// The line above the board, and the longer hint after two tries: about what is special in this level.
const TIP = L => L.goal === 'mate' ? 'Attack the king so that he has no safe tile left.' : L.enemies.some(e => e.hunt) ? 'The arrow shows the red king’s next step. Close or attack that tile, and he waits.' : friendPawn(L) ? 'A helper’s pawn becomes a new piece at the top too. Which one do you need there?'
  : L.start.type === 'P' ? 'Walk straight, capture diagonally. At the top you choose a new piece.' : L.cages ? 'Free your friend and use what each piece is good at.' : team(L, 'blue') > 1 ? 'Blue pieces are heroes too. Each turn you move one piece.' : 'Every piece on your side has a job. Make a plan before you move.';
const CLUE = L => L.goal === 'mate' ? 'Count the tiles he can still go to. Take them away one by one, then give check.' : L.enemies.some(e => e.hunt) ? 'He never steps onto a tile you attack. Use your lines and the hedges to keep him away.' : L.start.type === 'P' && !friendPawn(L) ? 'Look at the way from the top row to the gate. Which piece can do that?'
  : L.cages ? 'Each piece is good at something else. Change where it saves you a detour.' : team(L, 'blue') > 1 ? 'Which blue piece has to clear the way first? Keep all of them off the danger tiles.' : 'Work back from the gate: what has to happen last, and what makes that possible?';
const out = NAMES.flatMap((names, k) => {
  const list = TEMPLATES.slice(k * 8, k * 8 + 8).map((spec, i) => { const f = found[k * 8 + i + 1]; if (!f?.L && !PART) throw Error('no good level yet for template ' + (k * 8 + i + 1)); return f?.L && f; }).filter(Boolean).sort((a, b) => a.r.D - b.r.D), got = allot(names, list);
  return list.map((f, i) => { const L = { ...f.L }, m = G.planned(L).end.moves, more = Math.ceil(f.r.steps / 9);
    return { ...L, id: slug(got[i]), name: got[i], idea: THEME, rating: +f.r.D.toFixed(2), clue: CLUE(L), tips: [{ when: {}, text: TIP(L) }], stars: [CLEAN, { id: 'special', text: text(m + more), maxMoves: m + more }, { id: 'moves', text: text(m), maxMoves: m }] }; });
}).sort((a, b) => a.rating - b.rating);
const rows = v => `[\n${v.map(e => '    ' + J(e)).join(',\n')}]`, ROWS = ['map', 'enemies', 'pals', 'stars', 'tips', 'intro'];
const KEYS = ['id', 'name', 'idea', 'rating', 'map', 'start', 'available', 'cages', 'pals', 'lamps', 'statues', 'gems', 'locked', 'enemies', 'exit', 'transform', 'captured', 'pushers', 'promotion', 'goal', 'stars', 'plan', 'clue', 'tips'];
const block = L => { for (const p of L.pals) delete p.left; return '{\n' + KEYS.filter(k => L[k] !== undefined).map(k => `  ${k}: ${ROWS.includes(k) ? rows(L[k]) : J(L[k])}`).join(',\n') + '\n}'; };
const src = fs.readFileSync(FILE, 'utf8'), at = src.indexOf(`{ name: ${J(X.name)}`), end = src.lastIndexOf('\n]}');
fs.writeFileSync(FILE, src.slice(0, at) + `{ name: ${J(X.name)}, look: ${X.look}, parts: ${J([THEME])}, levels: [\n` + out.map(block).join(',\n') + src.slice(end));
console.log(out.length + ' levels, ' + out.map(l => l.rating).join(' '));
