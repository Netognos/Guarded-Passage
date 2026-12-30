// Puts the results of tools/templates.js into levels.js as the Expert world: orders each theme from easier to harder, and adds
// the stars and the plan for hints.   node tools/build-expert.js <results.json> [--partial: keep the old level where there is no new one yet]
const fs = require('fs'), G = require('../engine.js'), { TEMPLATES } = require('./templates.js'), FILE = __dirname + '/../levels.js';
const W = require(FILE), X = W[3], J = JSON.stringify, found = JSON.parse(fs.readFileSync(process.argv[2]));
const PART = process.argv.includes('--partial'), text = n => `Finish in ${n} moves or fewer`, CLEAN = X.levels[0].stars[0];
// Texts that differ from the ones in the other worlds, because there are more helpers here.
const TIP = { team: 'Blue pieces are heroes too. Each turn you move one piece.', mix: 'Every piece on your side has a job. Make a plan before you move.' };
const CLUE = { team: 'Which blue piece has to clear the way first? Keep all of them off the danger tiles.' }, PAWN = 'A helper’s pawn becomes a new piece at the top too. Which one do you need there?';
const slug = n => 'e-' + n.toLowerCase().normalize('NFD').replace(/[^a-z0-9 -]/g, '').trim().replace(/ +/g, '-');
const out = Object.keys(TEMPLATES).flatMap((t, k) => {
  const old = X.levels.slice(k * 8, k * 8 + 8), idea = X.parts[k];
  const list = TEMPLATES[t].map((spec, i) => { const f = found[t + (i + 1)]; if (!f?.L && !PART) throw Error('no good level yet for ' + t + (i + 1)); return f?.L && f; }).filter(Boolean).sort((a, b) => a.r.D - b.r.D);
  return old.map((was, i) => { const f = list[i]; if (!f) return was; const L = { ...f.L }, m = G.planned(L).end.moves, more = Math.ceil(f.r.steps / 9); for (const p of L.pals) delete p.left;
    return { ...L, id: slug(old[i].name), name: old[i].name, idea, rating: +f.r.D.toFixed(2), clue: CLUE[t] || old[i].clue, tips: TIP[t] || (t === 'pawn' && L.pals.some(p => p.t === 'P')) ? [{ when: {}, text: TIP[t] || PAWN }] : old[i].tips, stars: [CLEAN, { id: 'special', text: text(m + more), maxMoves: m + more }, { id: 'moves', text: text(m), maxMoves: m }] }; });
});
const rows = v => `[\n${v.map(e => '    ' + J(e)).join(',\n')}]`, ROWS = ['map', 'enemies', 'pals', 'stars', 'tips', 'intro'];
const KEYS = ['id', 'name', 'idea', 'rating', 'map', 'start', 'available', 'cages', 'pals', 'lamps', 'statues', 'gems', 'locked', 'enemies', 'exit', 'transform', 'captured', 'pushers', 'promotion', 'goal', 'stars', 'plan', 'clue', 'tips'];
const block = L => '{\n' + KEYS.filter(k => L[k] !== undefined).map(k => `  ${k}: ${ROWS.includes(k) ? rows(L[k]) : J(L[k])}`).join(',\n') + '\n}';
const src = fs.readFileSync(FILE, 'utf8'), at = src.indexOf('levels: [', src.indexOf(`{ name: ${J(X.name)}`)) + 9, end = src.lastIndexOf('\n]}');
fs.writeFileSync(FILE, src.slice(0, at) + '\n' + out.map(block).join(',\n') + src.slice(end));
