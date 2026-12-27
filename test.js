const G=require('./engine.js'),A=require('assert'),W=require('./levels.js'),L=W.levels[0],s0=G.newGame(L);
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
const routes=[];
for(const L of W.levels){const s=G.newGame(L);console.time('  '+L.name);const r=G.bestWay(L,s);console.timeEnd('  '+L.name);
 A.equal(G.earned(L,r.end,{blind:true}).length,3,L.name);
 let k=s;for(const m of r.path)k=m.kind=='transform'?(A(G.canTransform(L,k,m.form)),G.transform(k,m.form)):G.play(L,k,G.moves(L,k).find(x=>x.to+''==m.to+''));A(k.won&&!k.lost);
 routes.push(r.path.length)}
console.log('all three stars reachable in one run on',routes.length,'levels');
