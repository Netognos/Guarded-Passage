const G=require('../engine.js');let seed=+process.argv[3]||1;const rnd=()=>(seed=(seed*48271)%2147483647)/2147483647,ri=n=>Math.floor(rnd()*n),pk=a=>a[ri(a.length)];
const base={transform:{rule:'free'},captured:'statue',pushers:['R','Q'],promotion:false,stars:[]};
const SP={
 leap:{h:7,w:7,av:'R',cg:'N',en:['R','B'],target:11,top:1,uses:['R','N'],need:L=>[[L,m=>m.kind!='rescue']]},
 colour:{h:7,w:7,av:'B',cg:'N',en:['R','P','N'],target:14,top:1,uses:['B','N'],need:L=>[[L,m=>m.kind!='rescue']]},
 walk:{h:8,w:7,av:'N',cg:'P',en:['R','B','N'],target:15,promo:1,uses:['N','P','Q'],need:L=>[[{...L,promotion:false}],[L,(m,n)=>!(n.form=='P'&&m.kind=='capture')]]},
 king:{h:7,w:7,av:'K',cg:'B',en:['P','B','R','N'],target:17,top:1,uses:['K','B'],need:L=>[[L,m=>m.kind!='rescue'],[L,(m,n)=>n.captures<2]]},
 court:{h:8,w:8,av:'R',cg:'NP',en:['Q','R','B'],target:24,promo:1,uses:['R','N','P'],need:L=>[[L,m=>m.kind!='capture'],[L,m=>m.kind!='push'],[L,(m,n)=>!n.have.includes('N')],[L,(m,n)=>!(n.have.includes('P')||n.have.includes('Q'))]]}
};
SP.boss={h:7,w:8,av:'R',cg:'N',en:['K','R','B'],target:13,boss:12,uses:['R','N'],need:L=>[[L,m=>m.kind!='rescue'],[L,(m,n)=>n.captures<2]]};
SP.watch={h:7,w:7,av:'R',cg:'B',en:['R','N'],target:13,top:1,beat:4,uses:['R','B'],need:L=>[[L,m=>m.kind!='rescue'],[{...L,enemies:L.enemies.map(({patrol,...e})=>e)}]]};
const name=process.argv[2],C=SP[name],T=(+process.argv[4]||100)*1000;
const cell=()=>[ri(C.h),ri(C.w)];
function build(g){const m=g.w.map(r=>[...r]);for(const q of [g.s,g.x,...g.c,...g.e])m[q[0]][q[1]]='.';
 if(C.beat){g.e[0]=g.r[0];for(const q of g.r)m[q[0]][q[1]]='.';if([...g.c,g.s,g.x,...g.e.slice(1)].some(q=>g.r.some(z=>z+''==q+'')))return null}
 if(C.boss){g.x=[0,0];g.e[0]=g.r[0];for(const q of g.r)m[q[0]][q[1]]='.';if(new Set(g.r.map(String)).size<g.r.length||[...g.c,g.s,...g.e.slice(1)].some(q=>g.r.some(z=>z+''==q+'')))return null}
 const u=new Set([g.s,g.x+(C.boss?'x':''),...g.c,...g.e].map(String));if(u.size<2+g.c.length+g.e.length)return null;
 return{...base,promotion:!!C.promo,map:m.map(r=>r.join('')),start:{type:C.av,at:g.s},available:[C.av],cages:g.c.map((at,i)=>({t:C.cg[i],at})),enemies:g.e.map((at,i)=>({t:C.en[i],at,...(C.boss&&!i?{route:g.r}:C.beat&&!i?{patrol:g.r}:{})})),exit:C.boss?[-9,-9]:g.x,...(C.boss?{goal:'king'}:{})}}
const DR=[[0,1],[0,1],[1,0],[-1,0],[1,1],[-1,1],[0,-1]];function route(){if(C.beat){const v=rnd()<.5,n=3+ri(3),a=ri((v?C.h:C.w)-n+1),b=ri(v?C.w:C.h);return Array.from({length:n},(_,i)=>v?[a+i,b]:[b,a+i])}for(;;){const a=[[ri(C.h-2),ri(2)]];let d=pk(DR);for(let z=0;a.length<C.boss&&z<60;z++){if(rnd()<.35)d=pk(DR);const[l,k]=a[a.length-1],q=[l+d[0],k+d[1]];if(q[0]<0||q[1]<0||q[0]>=C.h||q[1]>=C.w||a.some(x=>x+''==q+'')){d=pk(DR);continue}a.push(q)}if(a.length==C.boss)return a}}
const ex=()=>C.top?[0,ri(C.w)]:[1+ri(C.h-3),pk([0,C.w-1])];
const fresh=()=>({w:Array.from({length:C.h},()=>Array.from({length:C.w},()=>rnd()<.33?'#':'.').join('')),s:[C.h-1-ri(2),ri(C.w)],x:ex(),c:[...C.cg].map(cell),e:C.en.map(cell),r:(C.boss||C.beat)&&route()});
function mut(g){const n=JSON.parse(JSON.stringify(g));for(let k=1+ri(3);k--;){const z=rnd();
 if((C.boss||C.beat)&&rnd()<.08)n.r=route();
 if(z<.55){const[r,c]=cell();n.w[r]=n.w[r].slice(0,c)+(n.w[r][c]=='#'?'.':'#')+n.w[r].slice(c+1)}
 else if(z<.8)n.e[ri(n.e.length)]=cell();else if(z<.9)n.c[ri(n.c.length)]=cell();else if(z<.95)n.s=[C.h-1-ri(2),ri(C.w)];else n.x=ex()}return n}
const cap=9000;
function score(g){const L=build(g);if(!L)return[-99];const s0=G.newGame(L);if(G.attackers(L,s0,s0.at).length)return[-98];
 const r=G.solve(L,s0,undefined,undefined,{cap});if(!r)return[-50];
 let v=-Math.abs(r.path.length-C.target)*1.5,f=C.av;const use=new Set;
 for(const m of r.path){if(m.kind=='transform')f=m.form;else use.add(f)}
 v+=C.uses.filter(u=>use.has(u)).length*3+Math.min(r.end.captures,2)*1.5;
 if(v<-12)return[v,L,r];
 for(const[a,b]of C.need(L))v+=G.solve(a,s0,b,undefined,{cap})?-2:5;
 if(C.boss){const sp=C.boss-1-r.end.moves;v-=Math.max(0,sp-1)*2}
 for(let i=C.boss?1:0;i<L.enemies.length;i++){const M={...L,enemies:L.enemies.filter((_,j)=>j!=i)};const q=G.solve(M,G.newGame(M),undefined,undefined,{cap});v+=q&&q.path.length<r.path.length?3:q?-1:3}
 const wl=L.map.join('').split('#').length-1;v-=Math.max(0,wl-C.h*C.w*.42)*.5;
 return[v,L,r]}
let best=[-999],t0=Date.now();
while(Date.now()-t0<T){let g=fresh(),s=score(g),st=0;while(st<500&&Date.now()-t0<T){const h=mut(g),q=score(h);if(q[0]>=s[0]){if(q[0]>s[0])st=0;g=h;s=q}st++}
 if(s[0]>best[0])best=s}
const[v,L,r]=best;console.log(name,v.toFixed(1),'len',r.path.length,'states',r.seen,'caps',r.end.captures);
const d=L.map.map(x=>[...x]);if(!C.boss)d[L.exit[0]][L.exit[1]]='X';d[L.start.at[0]][L.start.at[1]]='@';L.cages.forEach(c=>d[c.at[0]][c.at[1]]=c.t.toLowerCase());L.enemies.forEach(e=>d[e.at[0]][e.at[1]]=e.t);
console.log(d.map(x=>x.join('')).join('\n'));console.log(r.path.map(m=>m.kind=='transform'?'='+m.form:m.kind[0]+m.to.join('')).join(' '));
if(C.boss)console.log('route',L.enemies[0].route.join(' '),'moves',r.end.moves);if(C.beat)console.log('beat',L.enemies[0].patrol.join(' '));delete L.stars;require('fs').writeFileSync(`gen-${name}-${process.argv[3]}.json`,JSON.stringify(L));
