// How hard is each level outside Expert? Writes the ratings into levels.js and puts the eight levels of every theme in order,
// from easier to harder.   node tools/rank.js   (needs gcc)
// The rating is the average of two measurements that know nothing of each other: the score for somebody who knows every rule
// (tools/forge.c, 0 to 10, the same one as for Expert) and a careful beginner who wanders through the level (tools/difficulty.js, divided by 100).
// With equal ratings, a level that explains something comes first. The first theme keeps its own order: those are lessons, and each one builds on the one before.
const cp = require('child_process'), fs = require('fs'), os = require('os'), { text } = require('./templates.js'), hard = require('./difficulty.js');
// The score from forge.c. A star that opens no gate counts as one you have to collect, because you need it for three stars.
const scores = (levels, exe) => cp.execFileSync(exe, ['rate'], { input: levels.map(l => text({ ...l, locked: !!l.gems?.length })).join(''), maxBuffer: 1e8 }).toString().trim().split('\n').map(x => JSON.parse(x).r.D);
const rating = (score, wander) => +((score + wander / 100) / 2).toFixed(2);
module.exports = { scores, rating };
if (require.main !== module) return;

const FILE = __dirname + '/../levels.js', W = require(FILE).slice(0, -1), exe = os.tmpdir() + '/forge-rank-' + process.pid;
process.on('exit', () => { try { fs.unlinkSync(exe); } catch {} });
cp.execSync(`gcc -O3 -march=native -w -mcmodel=medium -o ${exe} ${__dirname}/forge.c -lm`);
const all = W.flatMap(w => w.levels), D = scores(all, exe), rate = new Map(all.map((l, i) => [l.id, rating(D[i], hard(l).score)]));
let src = fs.readFileSync(FILE, 'utf8'), moved = 0;
const block = new Map([...src.matchAll(/^\{\n  id: "(.*?)",[\s\S]*?\n\}/gm)].map(m => [m[1], m[0]]));
for (const w of W) for (let k = 0; k < w.parts.length; k++) { const old = w.levels.slice(k * 8, k * 8 + 8).map(l => l.id), told = id => /^  intro: /m.test(block.get(id)), now = w === W[0] && !k ? old : [...old].sort((a, b) => rate.get(a) - rate.get(b) || told(b) - told(a)), from = src.indexOf(block.get(old[0])), last = block.get(old[7]), to = src.indexOf(last) + last.length;
  src = src.slice(0, from) + now.map(id => block.get(id).replace(/^  rating: .*$/m, `  rating: ${rate.get(id)},`)).join(',\n') + src.slice(to);
  if (now.join() !== old.join()) moved++, console.log(`${w.name}, ${w.parts[k]}: ${now.map(id => old.indexOf(id) + 1).join(' ')}`); }
fs.writeFileSync(FILE, src); console.log(moved + ' themes in a new order');
