// Puts the results of tools/templates.js into levels.js as the Expert world: orders each theme from easier to harder, and adds
// the stars and the plan for hints.   node tools/build-expert.js <results.json>
const fs = require('fs'), G = require('../engine.js'), { TEMPLATES } = require('./templates.js'), FILE = __dirname + '/../levels.js';
const W = require(FILE), X = W[3], J = JSON.stringify, found = JSON.parse(fs.readFileSync(process.argv[2]));
const text = n => `Finish in ${n} moves or fewer`, CLEAN = X.levels[0].stars[0];
const out = Object.keys(TEMPLATES).flatMap((t, k) => {
  const old = X.levels.slice(k * 8, k * 8 + 8), idea = X.parts[k];
  const list = TEMPLATES[t].map((spec, i) => { const f = found[t + (i + 1)]; if (!f?.r.ok) throw Error('no good level yet for ' + t + (i + 1)); return f; }).sort((a, b) => a.r.D - b.r.D);
  return list.map((f, i) => { const L = { ...f.L }, m = G.planned(L).end.moves, more = Math.ceil(f.r.steps / 9); for (const p of L.pals) delete p.left;
    return { ...L, id: old[i].id, name: old[i].name, idea, rating: +f.r.D.toFixed(2), clue: old[i].clue, tips: old[i].tips, stars: [CLEAN, { id: 'special', text: text(m + more), maxMoves: m + more }, { id: 'moves', text: text(m), maxMoves: m }] }; });
});
const rows = v => `[\n${v.map(e => '    ' + J(e)).join(',\n')}]`, ROWS = ['map', 'enemies', 'pals', 'stars', 'tips', 'intro'];
const KEYS = ['id', 'name', 'idea', 'rating', 'map', 'start', 'available', 'cages', 'pals', 'lamps', 'statues', 'gems', 'locked', 'enemies', 'exit', 'transform', 'captured', 'pushers', 'promotion', 'goal', 'stars', 'plan', 'clue', 'tips'];
const block = L => '{\n' + KEYS.filter(k => L[k] !== undefined).map(k => `  ${k}: ${ROWS.includes(k) ? rows(L[k]) : J(L[k])}`).join(',\n') + '\n}';
const src = fs.readFileSync(FILE, 'utf8'), at = src.indexOf('levels: [', src.indexOf(`{ name: ${J(X.name)}`)) + 9, end = src.lastIndexOf('\n]}');
fs.writeFileSync(FILE, src.slice(0, at) + '\n' + out.map(block).join(',\n') + src.slice(end));
