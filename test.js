const G=require('./engine.js'),A=require('assert'),W={levels:require('./levels.js').flatMap(w=>w.levels)},L=W.levels.find(l=>l.id=='guarded-passage'),s0=G.newGame(L);
// rule tests on open boards
const B=(map,o={})=>({...L,map,exit:[-9,-9],cages:[],enemies:[],start:{type:'R',at:[4,4]},...o});
const E8=Array(8).fill('........'),mv=(L,o={})=>G.moves(L,{...G.newGame(L),...o});
const has=(l,r,c)=>l.find(m=>m.to[0]==r&&m.to[1]==c);
const WL=E8.map((r,i)=>i==2?'....#...':r);
A(!has(mv(B(WL)),1,4)&&has(mv(B(WL)),3,4));                       // wall stops rook
A.equal(mv(B(E8)).length,14);A.equal(mv(B(E8),{form:'Q'}).length,27);A.equal(mv(B(E8),{form:'K'}).length,8);
A(mv(B(E8),{form:'B'}).every(m=>(m.to[0]+m.to[1])%2==0));        // bishop colour
A.equal(mv(B(['........','........','........','...###..','...#.#..','...###..','........','........']),{form:'N'}).length,8);
let e=[{t:'N',at:[3,3]},{t:'N',at:[3,4]}],l=mv(B(E8),{form:'P',enemies:e});
A(l.length==1&&l[0].kind=='capture');                            // pawn blocked ahead, takes diagonally
A.equal(mv(B(E8),{form:'P'}).length,2);A.equal(mv(B(E8),{form:'P',pawnMoved:true}).length,1);
const R=B(E8,{enemies:[{t:'R',at:[0,0]}]}),g=G.newGame(R);
A(G.attackers(R,g,[0,5]).length);A(!G.attackers(R,{...g,statues:[{t:'P',at:[0,3]}]},[0,5]).length); // blocker updates zone
const K=mv(R,{form:'K',at:[1,1]});A(has(K,0,1).watchers.length&&!has(K,2,2).watchers.length&&!has(K,0,0).watchers.length);
const P={...L,...B(E8),promotion:true};let ps={...G.newGame(P),form:'P',at:[1,4],pawnMoved:true};A.equal(G.apply(P,ps,G.moves(P,ps)[0]).form,'Q');
A(!G.canTransform({...L,transform:{rule:'limited',max:1}},{...s0,have:['R','P'],swaps:1},'P'));
console.log('rule tests pass');
let x=B(E8,{enemies:[{t:'R',at:[0,2],patrol:[[0,2],[0,3],[0,4]]}]}),q=G.newGame(x),seq=[];
for(let i=0;i<5;i++){q=G.play(x,q,{to:q.at,kind:'move',watchers:[]});seq.push(q.enemies[0].at[1])}
A.equal(seq.join(''),'34323');
x=B(E8,{enemies:[{t:'R',at:[0,3]}]});q=G.play(x,G.newGame(x),G.moves(x,G.newGame(x)).find(m=>m.to+''=='4,3'));A(q.lost&&q.enemies[0].at+''=='4,3'&&!G.moves(x,q).length);
// Friends, lanterns, pins and checkmate
const F=(o)=>{const D=B(E8,o);return[D,G.newGame(D)]},go=(D,s,who,to)=>G.play(D,s,G.moves(D,s).find(m=>m.who===who&&m.to+''==to));
let [D,s]=F({pals:[{k:'green',t:'R',at:[7,0]}],enemies:[{t:'R',at:[0,1]},{t:'B',at:[0,3]}]});
s=go(D,s,'p0','6,0');A(s.pals.length==1);s=go(D,s,'p0','6,1');A(!s.pals.length&&s.baits==1&&s.enemies[0].at+''=='6,1');       // bait lures
{const l=W.levels.find(l=>l.id=='to-the-top'),h=[G.newGame(l)];for(const q of['4,3','3,3','2,3','1,2','0,1'])h.push(G.play(l,h.at(-1),G.moves(l,h.at(-1)).find(m=>m.to+''==q)));h.push(G.transform(l,h.at(-1),'N'));A.equal(G.lastWay(l,h).at,5,'Help goes back too far')}
for(const l of W.levels)if(!l.plan&&!l.goal&&!l.pals&&!l.lamps&&l.captured!='statue'){const s=G.newGame(l),w=G.watched(l,s).map(String);for(const m of G.moves(l,s))if(/move|capture/.test(m.kind))A.equal(!!m.watchers.length,w.includes(m.to+''),l.id+': wrong stripe at '+m.to)}
{const[M,t]=F({goal:'mate',enemies:[{t:'K',at:[3,3]}],start:{type:'P',at:[4,4]},available:['P']});A(!G.moves(M,t).some(m=>m.kind=='capture'),'a pawn captures the king')}
[D,s]=F({pals:[{k:'purple',t:'R',at:[7,2],left:1}],enemies:[{t:'R',at:[1,0]}]});
A(G.attackers(D,s,[1,5]).length);s=go(D,s,'p0','1,2');A(!G.attackers(D,s,[1,5]).length&&!G.moves(D,s).some(m=>m.who));       // purple blocks, then is out of moves
[D,s]=F({lamps:[{t:'R',at:[0,0]}],statues:[{t:'P',at:[0,3]}],enemies:[{t:'N',at:[0,6]}],start:{type:'R',at:[1,3]}});
A(s.enemies.length==1&&!G.moves(D,s).some(m=>m.kind=='push'));                                                             // edge: can't push off the board
[D,s]=F({lamps:[{t:'R',at:[1,0]}],statues:[{t:'P',at:[1,3]}],enemies:[{t:'N',at:[1,6]}],start:{type:'R',at:[3,3]}});
s=G.play(D,s,G.moves(D,s).find(m=>m.kind=='push'));A(s.enemies.length);s=go(D,s,undefined,'1,1')||s;s=go(D,s,undefined,'4,1');A(!s.enemies.length&&!s.won);                                           // opened light removes red
[D,s]=F({pins:true,pals:[{k:'blue',t:'R',at:[0,0]}],enemies:[{t:'K',at:[0,7]},{t:'B',at:[0,4]}],start:{type:'R',at:[5,6]}});
A(!G.attackers(D,s,[2,6]).length&&G.attackers({...D,pins:false},s,[2,6]).length);                                          // pinned bishop is harmless
[D,s]=F({goal:'mate',pals:[{k:'blue',t:'R',at:[1,0]}],enemies:[{t:'K',at:[0,7]}],start:{type:'R',at:[5,1]}});
A(go(D,s,undefined,'0,1').won);A(!go(D,s,undefined,'5,7').won);                                                            // ladder mate, and a plain check
[D,s]=F({enemies:[{t:'R',at:[0,0],shy:true}],start:{type:'R',at:[5,5]}});
s=go(D,s,undefined,'5,0');A(s.lost);[D,s]=F({enemies:[{t:'B',at:[3,3],shy:true}],start:{type:'R',at:[5,5]}});
s=go(D,s,undefined,'5,3');A(!s.lost&&s.enemies[0].at+''!='3,3');                                                           // shy piece runs
// Golden stars, the locked gate, choosing a promotion, clearing the board, the hunter and the next danger
[D,s]=F({gems:[[7,3]],locked:true,start:{type:'R',at:[7,0]},exit:[0,0]});
A(!go(D,s,undefined,'0,0').won);A.equal(go(D,s,undefined,'7,5').gems.length,1);s=go(D,s,undefined,'7,3');A(!s.gems.length);s=go(D,s,undefined,'0,3');A(go(D,s,undefined,'0,0').won);
[D,s]=F({promotion:'choose',start:{type:'P',at:[1,2]},available:['P']});s={...s,pawnMoved:true};s=go(D,s,undefined,'0,2');
A(s.pick&&!G.moves(D,s).length&&['Q','R','B','N'].every(t=>G.canTransform(D,s,t))&&!G.canTransform(D,s,'K'));s=G.transform(D,s,'N');A(!s.pick&&s.form=='N'&&!s.have.includes('P')&&s.swaps==0);
[D,s]=F({promotion:'choose',pals:[{k:'purple',t:'P',at:[1,2]},{k:'green',t:'P',at:[1,6]}],enemies:[{t:'R',at:[0,7]}]});{const z=go(D,s,'p0','0,2');A(z.pick=='p0'&&!G.moves(D,z).length);const k=G.transform(D,z,'N');
 A(!k.pick&&k.pals[0].t=='N'&&k.form=='R'&&k.swaps==0&&G.moves(D,k).some(m=>m.who=='p0'&&m.to+''=='2,1'));                      // a friend's pawn becomes the piece you choose
 const b=go(D,s,'p1','0,6');A(!b.pick&&b.baits==1&&b.pals.length==1);}                                                      // unless red takes it as bait
[D,s]=F({goal:'clear',captured:'gone',enemies:[{t:'N',at:[0,0]}],start:{type:'R',at:[5,0]}});A(go(D,s,undefined,'0,0').won);
[D,s]=F({enemies:[{t:'K',at:[0,0],hunt:true}],start:{type:'R',at:[7,7]}});s=go(D,s,undefined,'7,6');A.equal(s.enemies[0].at+'','1,1');
s=go(D,s,undefined,'2,6');A.equal(s.enemies[0].at[0],1);A(!G.covered(D,s,s.enemies[0].at));                               // comes closer, but never crosses the rook's row
[D,s]=F({enemies:[{t:'K',at:[3,3],hunt:true}],start:{type:'R',at:[0,0]}});s=go(D,s,undefined,'3,0');A(s.enemies[0].at[0]!=3); // attacked, so he steps away
[D,s]=F({enemies:[{t:'R',at:[0,0],patrol:[[0,0],[0,1],[0,2]]}],start:{type:'N',at:[7,7]}});
A(G.soon(D,s).some(q=>q+''=='5,1')&&!G.watched(D,s).some(q=>q+''=='5,1'));                                                // the column he sees next
// Stars: exactly the number of moves still counts, and the first star is lost by looking at the danger tiles
{const X={stars:[{id:'moves',maxMoves:3},{id:'clean',blind:true}]},won=n=>({won:true,moves:n,gems:[],captures:0,swaps:0,pushes:0,baits:0,slides:0,checks:0});
A.equal(G.earned(X,won(3),{}).join(),'moves');A.equal(G.earned(X,won(4),{blind:true}).join(),'clean')}
[D,s]=F({goal:'mate',enemies:[{t:'K',at:[0,0]}],start:{type:'R',at:[1,1]}});s={...s,have:['R','K']};A(!G.canTransform(D,s,'K')&&G.canTransform(D,{...s,at:[4,4]},'K'),'two kings can stand next to each other');
[D,s]=F({pals:[{k:'green',t:'P',at:[4,4]}],enemies:[{t:'N',at:[3,3]}],start:{type:'R',at:[7,7]}});A(!G.moves(D,s).some(m=>m.who&&m.kind=='capture'),'a green pawn captures');
[D,s]=F({enemies:[{t:'B',at:[3,3],patrol:[[3,3],[3,4]]}],start:{type:'R',at:[5,4]}});A.equal(go(D,s,undefined,'3,4').enemies[0].at+'','3,3','a guard walks onto you');
[D,s]=F({statues:[{t:'P',at:[0,2]}],exit:[0,3],start:{type:'R',at:[0,0]}});A(!G.moves(D,s).some(m=>m.kind=='push'),'a statue is pushed onto the gate');
[D,s]=F({goal:'mate',enemies:[{t:'K',at:[3,3]}],start:{type:'R',at:[5,0]}});A.equal(go(D,s,undefined,'3,0').enemies[0].at+'','2,3','the king takes the first safe tile, clockwise from the top');
[D,s]=F({pals:[{k:'green',t:'R',at:[0,4]}],enemies:[{t:'R',at:[0,0],patrol:[[0,0],[1,0]]}],start:{type:'N',at:[7,7]}});s=go(D,s,undefined,'5,6');A(s.baits==1&&!s.enemies[0].patrol,'a guard that took bait goes on walking');
// A hint also works for somebody who is on the plan but has not picked up a single key yet
for(const l of require('./levels.js')[3].levels.filter(l=>l.gems)){const P=G.planned(l);for(const i of P.along.keys()){const from={...P.along[i],gems:G.newGame(l).gems},w=G.bestWay(l,from);if(!w)continue;
 let k=from;for(const m of w.path)k=m.form?G.transform(l,k,m.form):G.play(l,k,G.moves(l,k).find(x=>x.who===m.who&&x.to+''==m.to+''));A(k.won,'hint without keys in '+l.id+' at '+i)}}
[D,s]=F({goal:'king',enemies:[{t:'K',at:[0,0],route:[[0,0],[0,1],[0,2]]}],start:{type:'N',at:[7,7]}});A(G.soon(D,s).some(q=>q+''=='1,2'));
// A pawn that promotes on the open gate has won, and so has a change of piece that is checkmate. Red answers a check by a change too.
[D,s]=F({promotion:'choose',start:{type:'P',at:[1,2]},available:['P'],exit:[0,2]});s=go(D,{...s,pawnMoved:true},undefined,'0,2');A(s.pick&&!s.won);A(G.transform(D,s,'N').won);
[D,s]=F({promotion:'choose',start:{type:'P',at:[1,2]},available:['P'],exit:[0,2],gems:[[5,5]],locked:true});s=go(D,{...s,pawnMoved:true},undefined,'0,2');A(!G.transform(D,s,'N').won);
[D,s]=F({goal:'mate',pals:[{k:'blue',t:'R',at:[1,0]}],enemies:[{t:'K',at:[0,7]}],start:{type:'N',at:[0,1]},available:['N','R']});A(G.transform(D,s,'R').won&&!s.won);
[D,s]=F({goal:'mate',enemies:[{t:'K',at:[0,7]}],start:{type:'N',at:[0,1]},available:['N','R']});s=G.transform(D,s,'R');A(!s.won&&s.enemies[0].at[0]==1&&s.checks==1&&s.moves==0);
// The red king is never captured in a checkmate level, also when a walking piece uncovers him on your turn
[D,s]=F({goal:'mate',enemies:[{t:'K',at:[0,7]}],start:{type:'R',at:[0,1]}});A(!G.moves(D,s).some(m=>m.kind=='capture'));
// A hint follows the stored plan. Somebody who already has the key wins when that plan crosses the gate, and the rest of it is not needed
[D,s]=F({gems:[[1,4]],locked:true,start:{type:'R',at:[1,0]},exit:[1,2],plan:[[0,1,2],[0,1,4],[0,1,2]]});s=go(D,go(D,s,undefined,'1,4'),undefined,'1,0');{const w=G.bestWay(D,s);A(w.end.won&&w.path.length==1)}
// Captured on the top row: no new piece to choose any more
[D,s]=F({promotion:'choose',enemies:[{t:'R',at:[0,7]}],start:{type:'P',at:[1,2]},available:['P']});s=go(D,{...s,pawnMoved:true},undefined,'0,2');A(s.lost&&!s.pick&&!G.canTransform(D,s,'Q'));
// sees() must always agree with sight(), on random boards
let seed=7;const rnd=n=>(seed=seed*48271%2147483647)%n;
for(let k=0;k<4000;k++){const map=Array.from({length:6},()=>Array.from({length:6},()=>rnd(4)?'.':'#').join('')),D={map},p={t:'PRNBQK'[rnd(6)],at:[rnd(6),rnd(6)]},
 z={at:[rnd(6),rnd(6)],enemies:[{at:[rnd(6),rnd(6)]}],statues:[{at:[rnd(6),rnd(6)]}],cages:[],pals:[],lamps:[]},up=!rnd(2),me=!rnd(2),list=G.sight(D,z,p,up,me);
 map.forEach((w,r)=>[...w].forEach((c,x)=>{if(c=='.')A.equal(!!G.sees(D,z,p,[r,x],up,me),list.some(q=>q+''==r+','+x))}))}
// Level data
const seen=new Set;
for(const L of W.levels){const s=G.newGame(L);A(!seen.has(L.id),'duplicate id '+L.id);seen.add(L.id);A.equal(new Set(L.map.map(r=>r.length)).size,1);
 const at=[s.at,...[s.enemies,s.pals,s.lamps,s.statues,s.cages].flat().map(x=>x.at),...(L.gems||[])];A.equal(new Set(at.map(String)).size,at.length,'overlap in '+L.id);
 for(const[r,c]of at)A.equal(L.map[r][c],'.',L.id);if(!L.goal)A.equal(L.map[L.exit[0]][L.exit[1]],'.',L.id);A(L.tips.at(-1).text&&L.clue&&L.idea&&L.stars.length==3,L.id);
 // The second star has to be missable, or it means nothing: going back and forth a few times (until walking red pieces are back in place too) costs it
 const x=L.stars[1],k=Object.keys(x).find(k=>/^(max|min)/.test(k));
 if(L.plan){const D=L;{const key=G.keyOf(D),still=z=>key({...z,enemies:z.enemies.filter(e=>!e.patrol)});let p=s,hit=false;const steps=[...G.planned(D).path];for(let i=0;i<steps.length&&!hit;i++){let q=p;for(let r=0;r<12&&!hit;r++){const b=G.nexts(D,q).flatMap(([,n])=>n.moves>q.moves&&!n.won?G.nexts(D,n).map(x=>x[1]).filter(z=>still(z)==still(q)&&z.moves>q.moves+1):[])[0];if(!b)break;q=b;if(key(q)!=key(p))continue;const w=G.bestWay(D,q);hit=!!w&&w.end.moves>x.maxMoves}
  const m=steps[i];p=m.form?G.transform(D,p,m.form):G.play(D,p,G.moves(D,p).find(y=>y.who===m.who&&y.to+''==m.to+''))}
 for(let i=0,seed=5;i<60&&!hit;i++){const rnd=n=>(seed=seed*48271%2147483647)%n;let q=s;for(let j=1+rnd(3);j--;){const n=G.nexts(D,q);if(n.length)q=n[rnd(n.length)][1]}const r=!q.won&&G.bestWay(D,q);hit=!!r&&r.end.moves>x.maxMoves}
 A(hit,'second star always earned in '+L.id)}}
 else if(k){const f=k.slice(3).toLowerCase(),v=x[k],up=k.startsWith('max');A(L.goal!='king'||L.enemies.some(e=>e.route));A(G.solve(L,s,undefined,n=>n.won&&(up?n[f]>v:n[f]<v),{extra:n=>'|'+Math.min(n[f],v+1),cap:200000}),'second star always earned in '+L.id)}}
// Within a theme every level is at least as hard as the one before it, and every theme gets harder from world to world. The easiest
// Expert level is harder than anything else. Further down the ratings themselves are measured again.
const hard=require('./tools/difficulty.js'),SETS=require('./levels.js'),OPEN=SETS.slice(0,3).flatMap(w=>w.levels);
for(const w of SETS){const n=w.levels.length/w.parts.length;A.equal(n,w==SETS[3]?64:8,w.name);w.levels.forEach((l,i)=>{A(l.rating>0,l.id);if(i%n&&(i>7||w!=SETS[0]))A(l.rating>=w.levels[i-1].rating,l.id+' is easier than the level before')});
 console.log('  '+w.name,w.levels.map(l=>l.rating).join(' '))}
for(const p of SETS[1].parts){const at=w=>w.levels.slice(w.parts.indexOf(p)*8,w.parts.indexOf(p)*8+8).reduce((n,l)=>n+l.rating,0);A(at(SETS[0])<at(SETS[1])&&at(SETS[1])<at(SETS[2]),p+' does not get harder from section to section')}
A(SETS[3].levels[0].rating>Math.max(...OPEN.map(l=>l.rating)),'the easiest Expert level is not hard enough');
// A captured piece only becomes a statue where that changes something: there it is drawn orange, and no text calls it red
{const stone=SETS.flatMap(w=>w.levels).filter(l=>l.captured=='statue'&&l.enemies.length);for(const l of stone){A(!/\bred (?!king|ones)/i.test(JSON.stringify([l.name,l.clue,l.tips,l.stars,l.intro||''])),l.id+' says red, but its pieces are orange');if(l.plan)continue;
 const way=c=>{const L={...l,captured:c},r=G.bestWay(L,G.newGame(L));return r?r.end.moves+'/'+r.path.length:''};A(way('statue')!=way('gone'),l.id+': statues change nothing here, so let captured pieces disappear')}
 for(const l of SETS.flatMap(w=>w.levels))if(l.captured!='statue')A(!/\borange\b/i.test(JSON.stringify([l.name,l.clue,l.tips,l.stars,l.intro||''])),l.id+' says orange, but its pieces are red');console.log(' ',stone.length,'levels with orange pieces')}
// The boards and the limits of the stars are the ones we checked by hand. After changing a level on purpose:   node test.js --boards
{const fs=require('fs'),file=__dirname+'/tools/boards.json',print=l=>require('crypto').createHash('sha1').update(JSON.stringify([l.map,l.start,l.exit,l.goal,l.enemies,l.pals,l.cages,l.lamps,l.statues,l.gems,l.locked,l.captured,l.promotion,l.pins,l.stars.map(({text,...x})=>x)])).digest('hex').slice(0,10);
 const now=Object.fromEntries(SETS.flatMap(w=>w.levels).map(l=>[l.id,print(l)]));if(process.argv.includes('--boards'))fs.writeFileSync(file,JSON.stringify(now,null,1)+'\n');
 const old=JSON.parse(fs.readFileSync(file));for(const id in{...old,...now})A.equal(now[id],old[id],'the board or a star of '+id+' has changed')}
// Whatever is new is explained in the first level that has it, and explanations are at the start of a theme. A level that teaches
// something also has it: otherwise the game would never learn that the player knows it, and explain it again and again.
{const known=new Set;for(const w of SETS)w.levels.forEach((l,i)=>{const has=G.topics(l),teaches=l.teaches||[];
  for(const t of has)if(!known.has(t)){A(teaches.includes(t),t+': new in '+l.id+' but not explained there');known.add(t)}
  A.equal(!!l.intro,!!l.teaches,l.id+': an explanation needs teaches, and the other way round');for(const t of teaches)A(has.includes(t),l.id+' teaches '+t+' but does not have it');
  A(!l.intro||i%8==0||w==SETS[0]&&i<8||['night-watch','over-the-hedge','the-queen-is-hungry'].includes(l.id),l.id+': explanation in the middle of a theme')})
 // The lines that other levels borrow, for players who start there, are about the same things
 const g=require('fs').readFileSync(__dirname+'/game.js','utf8'),a=g.indexOf('const NEW={'),names=[...g.slice(a,g.indexOf('\n// The steps',a)).matchAll(/^ (\w+):/gm)].map(m=>m[1]);
 A(names.length>12&&names.every(t=>known.has(t)),'game.js explains something no level has: '+names.filter(t=>!known.has(t)))}
// Expert mixes everything: helpers of all three colours and at least three other things in every level
for(const l of SETS[3].levels){A.equal(new Set(l.pals.map(p=>p.k)).size,3,l.id+': not every colour');
 A([l.lamps,l.statues,l.cages,l.gems,l.promotion,l.goal,l.captured=='statue',l.enemies.some(e=>e.patrol),l.enemies.some(e=>e.hunt)].filter(Boolean).length>2,l.id+': too little in it')}
// Every special piece does its job: without it there is no win, or only a longer one. See tools/jobs.js.
const jobs=require('./tools/jobs.js');for(const w of SETS)for(const l of w.levels)if(!l.plan)for(const x of jobs(l,200000))A(x.extra>=2,l.id+': '+x.what+' is not needed');
// Red is never a guess on the way to three stars: one reply to a check, and no two equal pieces that want the same bait
for(const w of SETS)for(const l of w.levels){let k=G.newGame(l);for(const m of G.bestWay(l,k).path){const x=!m.form&&G.moves(l,k).find(y=>y.who===m.who&&y.to+''==m.to+'');if(x){const n=G.apply(l,k,x);
  if(!n.won&&G.checked(l,n))A(G.replies(l,n).length<2,l.id+': more than one reply to a check');if(x.bait){const c=G.attackers(l,n,x.bait.at).map(e=>e.t);A.equal(new Set(c).size,c.length,l.id+': equal pieces want the same bait')}
  // the hunter goes where the arrow pointed, waits, or runs from an attack
  const h=k.enemies.find(e=>e.hunt),to=h&&G.nextOf(l,k,h),z=G.play(l,k,x),e=h&&z.enemies.find(e=>e.id==h.id);if(e&&!z.lost&&!z.won&&!(z.last&&z.last.to+''==e.at)&&!G.covered(l,n,h.at))A(e.at+''==h.at||e.at+''==to,l.id+': the arrow was wrong');k=z}else k=G.transform(l,k,m.form)}}
// Expert: the stored plan is legal and wins with three stars. No level has a move limit: nobody loses because moves run out.
for(const l of SETS[3].levels){const p=G.planned(l),e=p.end,s=G.newGame(l);A(e.won,l.id);A.equal(l.stars[2].maxMoves,e.moves,l.id);}
for(const w of SETS)for(const l of w.levels)A(l.limit===undefined,l.id+' has a move limit');
// Expert templates: tools/forge.c maps every position of a level (skipped without gcc). There is no shorter win than the stored
// one, and in every win there is each piece moves at least four times and does its job. The other worlds check that the rules in C
// are the same as the ones in engine.js.
{const cp=require('child_process'),{text,LEAST,TEMPLATES}=require('./tools/templates.js'),exe=require('os').tmpdir()+'/forge-test-'+process.pid;process.on('exit',()=>{try{require('fs').unlinkSync(exe)}catch{}});let ok=true;try{cp.execSync(`gcc -O3 -w -mcmodel=medium -o ${exe} tools/forge.c -lm`,{stdio:'ignore'})}catch{ok=false;console.log('no gcc: Expert templates not checked')}
 A(SETS[3].levels.every(l=>(l.pals||[]).every(p=>p.left===undefined)),'a limit on a blocker gives away how often it moves');
 const rules=ls=>cp.execFileSync(exe,['rules'],{input:ls.map(text).join(''),maxBuffer:1e8}).toString().trim().split('\n').map(JSON.parse),steps=e=>e.moves+e.swaps;
 if(ok){const out=rules(SETS[3].levels);SETS[3].levels.forEach((l,i)=>{const r=out[i];A.equal(r.steps,steps(G.planned(l).end),l.id+' has a shorter win');A(r.least.every(n=>n>=LEAST),l.id+': a piece needs fewer than four moves: '+r.least);
   A(!(r.lazy&~r.nice),l.id+': a helper does not do its job')});
  // The ratings are still what the two tools measure (see tools/rank.js), and on the scale of forge.c nothing outside Expert comes near it
  const{scores}=require('./tools/rank.js'),D=scores(OPEN,exe),X=scores(SETS[3].levels,exe);A(Math.min(...X)>Math.max(...D),'Expert starts too easy');SETS[3].levels.forEach((l,i)=>A(Math.abs(X[i]-l.rating)<.02,'rating of '+l.id));
  OPEN.forEach((l,i)=>{const old=(2*l.rating-D[i])*100;A(old>15,'rating of '+l.id);if(old<90&&!/^(over-the-hedge|night-watch)$/.test(l.id))A(Math.abs(hard(l).score-old)<1.7,'rating of '+l.id)});console.log('hardest level outside Expert',Math.max(...D),'easiest Expert level',Math.min(...X));

  const ls=OPEN.filter(L=>!L.enemies.some(e=>e.shy)&&L.transform.rule=='free'&&!L.pins);
  rules(ls).forEach((r,i)=>A.equal(r.steps,steps(G.solve(ls[i],G.newGame(ls[i])).end),ls[i].id+': rules.c and engine.js differ'));console.log('rules.c agrees with engine.js on',ls.length,'levels')}}
{const l=SETS[3].levels.find(l=>!l.goal&&l.start.type=='R');let s=G.newGame(l);for(let i=0;i<300;i++){const m=G.moves(l,s).filter(m=>!m.watchers.length&&m.kind=='move'&&!m.bait);s=G.play(l,s,m[i*7%m.length]);A(!s.lost);if(s.won||s.pick)break}A(s.moves==300,'wandering ended after '+s.moves+' moves')}
// The hint still finds a way after some wandering, and says so when there is none. Won means won: play the hint to the end.
{let seed=5,found=0;const rnd=n=>(seed=seed*48271%2147483647)%n;for(const l of SETS[3].levels){let s=G.newGame(l);for(let i=0;i<6;i++){const n=G.moves(l,s).filter(m=>!m.watchers.length).map(m=>G.play(l,s,m)).filter(x=>!x.won&&!x.lost&&!x.pick);if(!n.length)break;s=n[rnd(n.length)]}
 const w=G.bestWay(l,s);if(w){found++;for(const m of w.path)s=m.form?G.transform(l,s,m.form):G.play(l,s,G.moves(l,s).find(x=>x.who===m.who&&x.to+''==m.to+''));A(s.won&&!s.lost,'hint fails in '+l.id)}}A(found>24,'hints found only '+found)}
// Kings never stand next to each other in a checkmate level
for(const w of SETS)for(const l of w.levels)if(l.goal=='mate'){let x=G.newGame(l);for(const y of(l.plan?G.bestWay(l,x):G.solve(l,x)).path){x=y.form?G.transform(l,x,y.form):G.play(l,x,G.moves(l,x).find(m=>(m.who||0)==(y.who||0)&&m.to+''==y.to+''));const k=x.enemies.find(e=>e.t=='K'),near=q=>k&&Math.max(Math.abs(q[0]-k.at[0]),Math.abs(q[1]-k.at[1]))<2;A(!(x.form=='K'&&near(x.at))&&!x.pals.some(p=>p.t=='K'&&near(p.at)),l.id+': kings side by side')}}
// Tower Climber needs a knight: no other promotion wins
{const L=SETS[1].levels.find(l=>l.id=='tower-climber'),win=f=>G.solve(L,G.newGame(L),(m,n,p)=>!p.pick||m.form===f);A(win('N'));for(const f of'QRB')A(!win(f),'Tower Climber can be won with '+f)}
{const seen=new Map;for(const l of SETS.flatMap(w=>w.levels)){const k=l.map.join()+l.start.at+l.exit;A(!seen.has(k),l.id+' is the same board as '+seen.get(k));seen.set(k,l.id)}}
const routes=[];
// Without red pieces there are no danger tiles, so the first star doesn't mention them
for(const w of SETS)for(const l of w.levels){const c=l.stars[0],red=l.enemies.length>0;A(c.solo&&!!c.blind===red&&c.text===(red?'No hints, hidden danger tiles, never captured':'No hints'),l.id+': first star')}
for(const L of W.levels){const s=G.newGame(L);const t0=Date.now(),r=G.bestWay(L,s);console.log('  '+L.name,r.end.moves+' moves',G.earned(L,r.end,{blind:true,solo:true}).length+' stars',Date.now()-t0+'ms');
 A.equal(G.earned(L,r.end,{blind:true,solo:true}).length,3,L.name);
 let k=s;for(const m of r.path)k=m.kind=='transform'?(A(G.canTransform(L,k,m.form)),G.transform(L,k,m.form)):G.play(L,k,G.moves(L,k).find(x=>x.who===m.who&&x.to+''==m.to+''));A(k.won&&!k.lost);
 routes.push(r.path.length)}
console.log('all three stars reachable in one run on',routes.length,'levels');
// Translations: every text in both languages, nothing left over
const{TEXT}=require('./lang.js'),texts=require('./tools/texts.js');
A.deepEqual(texts.filter(k=>TEXT[k]?.filter(Boolean).length!=2),[],'missing translations');
A.deepEqual(Object.keys(TEXT).filter(k=>!texts.includes(k)),[],'translations nobody uses');
for(const k in TEXT){const part=s=>(s.match(/\{\w+\}|#/g)||[]).sort().join(' ');for(const t of TEXT[k])A.equal(part(t),part(k),'a number or {name} is missing in: '+t);
 A(!/ [:;!?»]|« /.test(TEXT[k][1]),'French needs a no-break space there: '+TEXT[k][1])}
// All files belong to the same version: see the top of game.js
{const fs=require('fs'),read=f=>fs.readFileSync(__dirname+'/'+f,'utf8'),v=/VERSION='([\d-]+)'/.exec(read('game.js'))[1];for(const f of['lang.js','levels.js','engine.js'])A(read(f).includes(`.push('${v}')`),f+' has another version. Use node tools/version.js');
 for(const m of read('index.html').matchAll(/<script src="([^"]+)"/g))A(m[1].endsWith('?v='+v),m[1]+' has another version. Use node tools/version.js');
 A.equal(read('version.txt').trim(),v,'version.txt has another version. Use node tools/version.js');A(read('index.html').includes(`<meta name="version" content="${v}">`),'index.html has another version. Use node tools/version.js');A(read('index.html').includes("connect-src 'self';"),'the game can not ask for version.txt')}
// Something that moves on and on may only move, turn, grow or fade. A phone paints anything else again sixty times a second
{const css=require('fs').readFileSync(__dirname+'/index.html','utf8'),endless=[...css.matchAll(/animation:(\w+)[^;}]*infinite/g)].map(m=>m[1]);A(endless.length>3);
 for(const n of new Set(endless)){const from=css.indexOf(`@keyframes ${n}{`),body=/^@keyframes \w+\{((?:[^{}]*\{[^{}]*\})+)\}/.exec(css.slice(from));A(from>0&&body,n);for(const[,what]of body[1].matchAll(/[{;]([\w-]+):/g))A(/^(transform|opacity)$/.test(what),`the endless animation ${n} changes ${what}`)}}
// The road of Expert: a place for every level, none on top of another, all of them inside the pictures. The pictures are there, and game.js knows the same places.
{const fs=require('fs'),R=require('./tools/road.js')(()=>'<g/>'),line=/^const ROADS=(.*);$/m.exec(fs.readFileSync(__dirname+'/game.js','utf8'))[1],ROADS=Function('return '+line)();
 for(const f of['castle-red','castle-blue'])A(fs.existsSync(`${__dirname}/art/${f}.webp`),f+' is missing');
 for(const wide of[false,true]){const{W,H,spots,svg,board,door}=R.mountain(wide),n=SETS[3].levels.length,G=ROADS[wide?'wide':'phone'];A.equal(spots.length,n);
 A.deepEqual(G,{W,H,board:[board.x,board.y,board.w],door:[Math.round(door.x),Math.round(door.y),door.z],spots:spots.map(p=>[Math.round(p.x),Math.round(p.y)])},'use tools/draw-road.py');
 for(let k=1;k<=Math.ceil(H/(wide?500:480));k++)A(fs.existsSync(`${__dirname}/art/road-${wide?'wide':'phone'}-${k}.webp`),'a picture of the road is missing');
 spots.forEach((p,i)=>{A(p.x>32&&p.x<W-32&&p.y>42&&p.y<H-60,'level '+(i+1)+' lies outside the road');for(let k=0;k<i;k++)A(Math.hypot(p.x-spots[k].x,p.y-spots[k].y)>(i==n-1?84:76),'levels '+(k+1)+' and '+(i+1)+' touch')});
 A(!/NaN|undefined|null|Infinity/.test(svg()),'a hole in the drawing of the road')}}
// The policy line in index.html only allows our own files, so nothing in the page may count on scripts inside it
{const h=require('fs').readFileSync(__dirname+'/index.html','utf8');A(/Content-Security-Policy" content="default-src 'none'; script-src 'self';/.test(h),'the policy line is gone');A(!/<script(?![^>]* src=)|<[^>]+ on[a-z]+=/.test(h),'a script inside index.html would not run')}
// A translation that is the same as the English text is a mistake, except for these. And Dutch and French are not the wrong way round
{const same=['Start','Home','Levels','Level {n}','Partner','{world}, level {n}','Tempo','Beginner','Privacy','Expert','Capture {piece}.','Promotion','{n} transformation','{n} transformations','{n} capture','{n} captures','Statues','Statue'];
for(const k in TEXT)if(!same.includes(k))A(!TEXT[k].includes(k),'not translated: '+k);
const words=(i,w)=>Object.values(TEXT).filter(t=>w.test(t[i])).length;A(words(0,/\b(het|een|je)\b/)>200&&words(1,/\b(le|la|une?|tu)\b/)>200&&words(1,/\b(het|een)\b/)<3,'Dutch and French are the wrong way round')}
// Every sentence in game.js goes through T(), and there is nothing in it that older iPads can't read
{const fs=require('fs'),g=fs.readFileSync(__dirname+'/game.js','utf8');for(const m of g.matchAll(/'((?:[^'\\\n]|\\.)*)'/g))if(/^[A-Z“{][a-z’“{].*[a-z}]/.test(m[1])&&/ /.test(m[1])&&!m[1].includes('<')&&m[1]!='Guarded Passage')A(TEXT[m[1].replace(/\d+/g,'#')],'never translated: '+m[1]);
 for(const f of['game.js','engine.js','lang.js','levels.js'])A(!/\(\?<[=!]|\.at\(-?\d|\.findLast|replaceAll\(|structuredClone/.test(fs.readFileSync(__dirname+'/'+f,'utf8')),f+': needs a newer Safari than 14')}
console.log(texts.length,'texts in Dutch and French');
