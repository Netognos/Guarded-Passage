// Lists every English text in the game, with numbers written as #. test.js uses it to find missing translations.
const fs=require('fs'),R=__dirname+'/../',K=new Set,add=s=>s&&/[a-z]/i.test(s)&&K.add(s.replace(/\d+/g,'#'));
const h=fs.readFileSync(R+'index.html','utf8').split('</style></head>')[1].replace(/<style>[\s\S]*?<\/style>|<script[\s\S]*?<\/script>|<noscript>[\s\S]*?<\/noscript>|<svg[\s\S]*?<\/svg>/g,'');
for(const m of h.matchAll(/>([^<>]+)</g))if(m[1].trim()!='Guarded Passage')add(m[1].trim());for(const x of['Levels','Game board','Sections','Language'])add(x);
const g=fs.readFileSync(R+'game.js','utf8');
for(let i=0;(i=g.indexOf('T(',i))>=0;i+=2){if(/[\w.]/.test(g[i-1]))continue;let d=0,e=i+1;for(;e<g.length;e++){if(g[e]=='(')d++;if(g[e]==')'&&!--d)break}
 for(const m of g.slice(i,e).matchAll(/'([^'\n]*)'/g))if(/^[A-Z({]/.test(m[1])&&m[1].length>1||/^(watched|done|of |or$|capture$|free$|push$|row )/.test(m[1]))add(m[1])}
const a=g.indexOf('const TUT='),b=g.indexOf('let STEPS',a);for(const m of g.slice(a,b).matchAll(/[tx]:'([^']+)'/g))add(m[1]);
const n=g.indexOf('const NEW='),o=g.indexOf('function lesson(',n);for(const m of g.slice(n,o).matchAll(/'([A-Z][^'\n]{3,})'/g))add(m[1]);
const c=g.indexOf('const MOVE='),d=g.indexOf('function rules()');for(const m of g.slice(c,d).matchAll(/'((?:[^'\\]|\\.)*)'/g)){if(m[1].includes('<p>'))for(const x of m[1].matchAll(/<p>(.*?)<\/p>/g))add(x[1]);else if(/^[A-Z].{3}/.test(m[1]))add(m[1])}
for(const w of ['move','transformation','capture'])for(const p of['','s'])add(`{n} ${w}${p}`);
const lw=[];for(const m of g.matchAll(/const what=\{(.*?)\};/g))for(const x of m[1].matchAll(/'([^']+)'/g))add(x[1]);
const p=g.indexOf('const PRACTISE=');for(const m of g.slice(p,g.indexOf('};',p)).matchAll(/:'([^'\n]+)'/g))add(m[1]);
const u=g.indexOf('const GUIDE='),v=g.indexOf('function guide()');for(const m of g.slice(u,v).matchAll(/'([^'\n]+)'/g))add(m[1]);
for(const w of require(R+'levels.js')){add(w.name);w.parts.forEach(add);for(const l of w.levels){add(l.name);add(l.idea);l.stars.forEach(x=>add(x.text));l.tips.forEach(x=>add(x.text));add(l.clue);(l.intro||[]).forEach(x=>{add(x.t);add(x.x)})}}
module.exports=[...K];if(require.main===module)[...K].forEach((k,i)=>console.log(i+'|'+k));
