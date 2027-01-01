// Gives all files the same new version. Do this before every push to main: node tools/version.js
// Browsers keep files for ten minutes, and the public site ignores what stands after ?v=. So a page that a device remembers can get new files.
// game.js sees that from these numbers, and opens the page again. A page that was open all the time asks for version.txt.
const fs = require('fs'), path = f => __dirname + '/../' + f, FILES = ['index.html', 'game.js', 'lang.js', 'levels.js', 'engine.js', 'version.txt'];
const old = /VERSION='([\d-]+)'/.exec(fs.readFileSync(path('game.js'), 'utf8'))[1], day = new Date().toISOString().slice(0, 10).replace(/-/g, '');
const next = `${day}-${old.startsWith(day) ? +old.split('-')[1] + 1 : 1}`;
for (const f of FILES) fs.writeFileSync(path(f), fs.readFileSync(path(f), 'utf8').split(old).join(next));
console.log(old, '->', next);
