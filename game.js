game:{
// An update replaces all files at once. But a device can still remember an old page or an old file, and old and new don't fit together: the game stops.
// So the page and every file say which version they belong to. Pages from before 2027 don't, so those are always old. If they differ, the page opens again, once, under an address that no device can have remembered.
const VERSION='20270101-2',version=document.currentScript?.src?.split('?')[1],age=v=>v.split('-')[0]*100+ +v.split('-')[1]; // tools/version.js changes the number in all files
{const parts=globalThis.PARTS||[],all=[VERSION,...parts,document.querySelector('meta[name=version]')?.content||'0-0',...parts.length<3?['0-0']:[]],newest=all.reduce((a,b)=>age(b)>age(a)?b:a);
 if(all.some(v=>v!=newest)&&!location.search.includes(newest)){location.replace(location.pathname+'?v='+newest+location.hash);break game}}
// Every text is written in English and looked up in lang.js. Numbers are filled in, so one entry covers them all.
const LANGS={__proto__:null,en:'English',nl:'Nederlands',fr:'Français'};
// Storage that never throws: when the browser blocks it, things are kept until the page closes.
const kept=new Map;
const saves=(()=>{try{localStorage.setItem('ca-try','1');localStorage.removeItem('ca-try');return true}catch{return false}})();
const read=k=>{try{return kept.has(k)?kept.get(k):localStorage.getItem(k)}catch{return kept.get(k)??null}};
const write=(k,v)=>{try{localStorage.setItem(k,v);kept.delete(k)}catch{kept.set(k,v)}};
const wipe=k=>{try{localStorage.removeItem(k)}catch{}kept.delete(k)};
const json=(k,or)=>{try{return JSON.parse(read(k))??or}catch{return or}};
// Players live on this device only. Everything one of them does is stored under their own prefix.
// The keys start with ca-, from the first name of the game. They stay that way, so nobody loses players or stars.
const real=l=>(Array.isArray(l)?l:[]).filter(p=>p&&typeof p.id=='string'&&typeof p.name=='string'&&'PRNBQK'.includes(p.face));
let players=real(json('ca-players',[]));
let player=players.find(p=>p.id==read('ca-player'))||null;
const mine=(k,p=player)=>`ca-p-${p.id}-${k}`;
const esc=s=>s.replace(/[&<>"']/g,c=>`&#${c.charCodeAt()};`);
let lang=read('ca-lang')||'';
if(!LANGS[lang])lang=(navigator.languages||[navigator.language||'en']).map(x=>x.slice(0,2)).find(x=>LANGS[x])||'en';
const T=(s,v={})=>{
 let t=s;
 if(lang!='en'&&s){
  const i=lang=='nl'?0:1,n=s.match(/\d+/g)||[];
  t=TEXT[s]?.[i];
  if(t===undefined){t=TEXT[s.replace(/\d+/g,'#')]?.[i];if(t!==undefined)t=t.replace(/#/g,()=>n.shift())}
  if(t===undefined){(window.missing??=new Set).add(s);t=s}}
 return String(t).replace(/\{(\w+)\}/g,(m,k)=>v[k]??m)};
const cap=s=>s[0].toUpperCase()+s.slice(1);
// 'the green rook' or 'green rook', with the right article and ending. Without a colour: 'the rook' or 'rook'.
function name(t,colour,the){
 const w=PIECES[lang][t],c=colour&&COLOURS[lang][colour];
 if(lang=='fr')return(the?(w[1]?'la ':'le '):'')+w[0]+(c?' '+c[w[1]?1:0]:'');
 if(lang=='nl')return(the?(w[1]?'het ':'de '):'')+(c?c[w[1]&&!the?1:0]+' ':'')+w[0];
 return(the?'the ':'')+(c?c+' ':'')+w}
const LEVELS=WORLDS.flatMap((w,i)=>w.levels.map((l,k)=>({...l,w:i,n:k+1,look:w.look})));
let lv=0,L=LEVELS[0],sel=null,plan=null,flash=[];const $=i=>document.getElementById(i);
const SKIN={me:['#3f7df0','#2456b8','#8db6ff','#fff'],foe:['#d8352a','#97190f','#ff8a78','#fff'],orange:['#f2811d','#ab4f07','#ffc48a','#fff'],caged:['#8db6ff','#4f7fd6','#cfe0ff','#fff'],green:['#2fae6a','#19734a','#9ae8bd','#fff'],purple:['#8f58da','#5c2fa0','#cfaef8','#fff'],lamp:['#ffc93c','#c98a12','#fff3bf','#fff'],stone:['#a3a7a3','#737a76','#cdd1cc','#737a76']};
const STAR='<path d="M12 2l3 6.500 7 .8-5.200 4.800 1.500 7L12 17.500 5.700 21l1.500-7L2 9.300l7-.8z"/>';
const starSvg=on=>`<svg class="star" viewBox="0 0 24 24" aria-hidden="true" ${on?'style="fill:var(--gold);stroke:var(--gold)"':''}>${STAR}</svg>`;
let hist=[newGame(L)],peeked=false,caught=false,helped=false,free=0,busy=false,fails={},best={},tip=null,note='',bad=false,beams=[],wasKey=false,nokey=false; // nokey: somebody just tried the gate with a piece that has no key
const starsOf=(l,p)=>{const got=p&&json(mine('stars-'+l.id,p),[]);return Array.isArray(got)?l.stars.map(x=>x.id).filter(i=>got.includes(i)):[]};
// Finished levels are kept next to the stars, as 'done' ('exit' in older saves).
const doneOf=(l,p)=>{const got=p&&json(mine('stars-'+l.id,p),[]);return Array.isArray(got)&&(got.includes('done')||got.includes('exit'))};
const did={};
const loadBest=()=>{for(const l of LEVELS){best[l.id]=starsOf(l,player);did[l.id]=doneOf(l,player)}};
loadBest();
const S=()=>hist[hist.length-1];

// A piece in a 100x100 cell, feet at y=84, lit from the left.
const BODY={
R:'M26 80 L31 34 H24 V8 H37 V17 H44 V8 H56 V17 H63 V8 H76 V34 H69 L74 80Z',
P:'M28 80 Q30 58 41 52 A21 21 0 1 1 59 52 Q70 58 72 80Z',
Q:'M27 80 Q38 60 34 38 L22 6 L37 19 L50 0 L63 19 L78 6 L66 38 Q62 60 73 80Z',
B:'M28 80 Q42 62 36 46 Q30 24 50 4 Q70 24 64 46 Q58 62 72 80Z',
K:'M27 80 Q38 60 30 40 L26 20 H45 V13 H38 V5 H45 V-3 H55 V5 H62 V13 H55 V20 H74 L70 40 Q62 60 73 80Z',
N:'M28 80 Q40 60 34 50 L18 46 L22 34 L40 10 L46 18 Q74 24 70 80Z'};
let uid=0;
const PAL=[
 {f:['#f0d9aa','#e3c389'],k:'#c9a568',h:['#2c7d52','#359162','#256c47','#174f36'],b:'#ffb3c4',s:'#7a5426'},
 {f:['#eef0d0','#dde3b4'],k:'#b9c084',h:['#a8743a','#bd8747','#8f5f2c','#6b451d'],b:'#fff0b0',s:'#6b5a26'},
 {f:['#f4dfd3','#e8cabb'],k:'#cda48f',h:['#2c6b74','#3a828c','#22565e','#163e44'],b:'#ffd1a0',s:'#6b4636'},
 {f:['#cbd3cf','#b7c2bf'],k:'#97a5a3',h:['#27506b','#336684','#1e4059','#132c40'],b:'#ffe08a',s:'#2b3a4a'},
 {f:['#dfe6ee','#c8d3df'],k:'#9fb0c2',h:['#3b4a6b','#4b5c82','#2f3b57','#20293f'],b:'#a9c8ff',s:'#33415c'},
 {f:['#f1e8da','#dfd0bc'],k:'#c2ac92',h:['#6f3049','#883e5b','#582438','#3c1627'],b:'#ffd1dc',s:'#4a2a2a'}];
const SKINOF={green:'green',purple:'purple',blue:'me'};
const lampArt=t=>`<ellipse cx="50" cy="52" rx="48" ry="50" fill="#ffe066" opacity=".35"/><g transform="translate(17 22) scale(.66)">${piece(t,'lamp')}</g><g fill="none" stroke="#4a3a1c" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"><path d="M20 82V30L34 12H66L80 30V82"/><path d="M40 12Q50 -8 60 12"/></g><rect x="14" y="80" width="72" height="11" rx="5" fill="#4a3a1c"/>`;
const sweat='<path d="M80 4q11 15 0 20q-11 -5 0 -20z" fill="#7fd0ff" stroke="#fff" stroke-width="2"/>';
// Colour is never the only difference: purple is built of bricks, green has spots, and orange, which turns into a statue, already has feet of stone.
const MARK={orange:'<path d="M18 92V64l9 7 8-10 8 9 8-8 9 9 8-9 8 8 8-6V92Z" fill="#a3a7a3"/><path d="M60 70l8-9 8 8 8-6V92H60Z" fill="#737a76"/>',purple:'<path d="M20 55H80M20 66H80M38 55V66M62 55V66M26 66V76M50 66V76M74 66V76M50 44V55" fill="none" stroke="#e9dcff" stroke-width="3"/>',green:'<g fill="#d5ffe6"><circle cx="40" cy="58" r="3.5"/><circle cx="57" cy="62" r="3.5"/><circle cx="46" cy="69" r="3.5"/><circle cx="66" cy="70" r="3"/><circle cx="33" cy="68" r="3"/></g>'};
function piece(t,skin,look=0){
 const [a,b,c,w]=SKIN[skin],i='c'+uid++,y=t=='P'?35:t=='R'?46:t=='B'?36:42,stone=skin=='stone',angry=skin=='foe'||skin=='orange',[f,d]=skin=='orange'?SKIN.stone:[a,b];
 const eye=stone?`<path d="M40 ${y}h7M53 ${y}h7" stroke="${b}" stroke-width="3" stroke-linecap="round"/>`
  :`<circle cx="43" cy="${y}" r="5.5" fill="${w}"/><circle cx="57" cy="${y}" r="5.5" fill="${w}"/><circle cx="${43+look}" cy="${y+1}" r="2.8" fill="#1c1030"/><circle cx="${57+look}" cy="${y+1}" r="2.8" fill="#1c1030"/>`
  +(angry?`<path d="M36 ${y-9}l11 4M64 ${y-9}l-11 4" stroke="${b}" stroke-width="4" stroke-linecap="round"/>`:'')
  +`<path d="M45 ${y+11}q5 ${angry?-4:4} 10 0" fill="none" stroke="${b}" stroke-width="3" stroke-linecap="round"/>`;
 return `<clipPath id="${i}"><path d="${BODY[t]}"/></clipPath><ellipse cx="56" cy="84" rx="32" ry="8" fill="#5b3b1a" opacity=".3"/>
 <path d="${BODY[t]}" fill="${a}"/><g clip-path="url(#${i})"><path d="M60 -5H90V90H62Q70 50 60 -5Z" fill="${b}"/><path d="M20 -5H36L38 90H20Z" fill="${c}" opacity=".6"/>${MARK[skin]||''}</g>
 <rect x="21" y="74" width="58" height="13" rx="6" fill="${d}"/><rect x="21" y="74" width="58" height="6" rx="3" fill="${f}"/>${eye}
 ${t=='Q'&&!stone?'<circle cx="50" cy="0" r="5" fill="#ffc93c"/><circle cx="22" cy="6" r="4" fill="#ffc93c"/><circle cx="78" cy="6" r="4" fill="#ffc93c"/>':''}
 ${stone?`<path d="M66 28l-7 9 6 8-5 9" fill="none" stroke="${b}" stroke-width="2.5"/><path d="M22 80q8-9 15 0 6-6 11 0z" fill="#4c9a5e"/>`:''}`;
}
// In some levels a captured piece turns into a statue. Those pieces are orange. A king never does: capturing him wins the level.
const foeSkin=e=>L.captured=='statue'&&e.t!='K'?'orange':'foe',hue=e=>foeSkin(e)=='foe'?'red':'orange';
const X=q=>q[1]*100,Y=q=>q[0]*100,at=q=>`transform="translate(${X(q)} ${Y(q)})"`;

// Scenery is drawn once. The engine never reads it.
const GATE='<rect width="100" height="100" fill="#ffe9a8"/><path d="M8 100V34Q50 -34 92 34V100H78V42Q50 -2 22 42V100Z" fill="#b98a3a"/><path d="M8 100V34Q50 -34 92 34L86 38Q50 -20 15 36V100Z" fill="#ffc93c"/>';
const BARS='<path d="M28 40V96M50 22V96M72 40V96M22 60H78" fill="none" stroke="#5a3a18" stroke-width="8" stroke-linecap="round"/>';
const TOWER='<path d="M10 96V20H26V32H40V20H60V32H74V20H90V96Z" fill="#6d5a86"/><path d="M64 32H74V20H90V96H64Z" fill="#4c3d63"/><path d="M34 96V68Q50 44 66 68V96Z" fill="#1c1030"/>';
// k makes hedges differ a little. The blossoms are part of the leaves: they must not look like something to pick up.
const hedge=(C,k,below)=>`<rect y="-16" width="100.5" height="117" fill="${C.h[0]}"/>`
 +[[22,14],[66,4],[44,46],[84,56],[14,68]].map(([a,b],i)=>`<circle cx="${a}" cy="${b+(k+i*5)%9}" r="${15+(k+i)%6}" fill="${i%2?C.h[1]:C.h[2]}"/>`).join('')
 +(k%4==1?`<g fill="${C.b}" opacity=".2"><circle cx="60" cy="30" r="5"/><circle cx="31" cy="55" r="4"/></g>`:'')
 +(below?`<rect y="76" width="100.5" height="25" fill="${C.h[3]}"/><path d="M0 76q12 12 25 0t25 0 25 0 25.500 0v-4H0z" fill="${C.h[2]}"/>`:'');
function scenery(L){
 let f='',w='';const C=PAL[L.look||0];
 L.map.forEach((row,r)=>[...row].forEach((ch,c)=>{
  if(ch=='.'){f+=`<g ${at([r,c])}><rect width="100" height="100" fill="${C.f[(r+c)%2]}"/><path d="M${12+r*7%40} ${20+c*11%50}h9M${60-c*5%30} ${70+r*3%18}h13" stroke="${C.k}" stroke-width="3" stroke-linecap="round"/></g>`;
   if(L.map[r-1]?.[c]!='.')f+=`<rect x="${c*100}" y="${r*100}" width="100" height="14" fill="${C.s}" opacity=".28"/>`;return}
  w+=`<g transform="translate(${c*100} ${r*100})">${hedge(C,r*13+c*7,L.map[r+1]?.[c]=='.')}</g>`}));
 if(L.goal=='king')return f+w+`<g ${at(L.enemies.find(e=>e.route).route.slice(-1)[0])}>${TOWER}</g>`;
 return f+`<g ${at(L.exit)}>${GATE}</g>`+w;
}
const GEM='<path transform="translate(17 18) scale(2.75)" d="M12 2l3 6.500 7 .8-5.200 4.800 1.500 7L12 17.500 5.700 21l1.500-7L2 9.300l7-.8z" fill="#ffc93c" stroke="#a86b00" stroke-width="1.300" stroke-linejoin="round"/>';
// A golden key lies on the board until somebody lands on it. The same key in small hangs on the piece that may go through the gate.
const KEY='<g fill="none" stroke-linecap="round" stroke-linejoin="round"><g stroke="#7a4c00" stroke-width="18"><path d="M45 47L80 82M67 69l10-10M79 81l9-9"/><circle cx="34" cy="36" r="16"/></g><g stroke="#ffc93c" stroke-width="10"><path d="M45 47L80 82M67 69l10-10M79 81l9-9"/><circle cx="34" cy="36" r="16"/></g><path d="M23 30a13 13 0 0 1 11-7" stroke="#fff3bf" stroke-width="4"/></g>';
const HELD=`<g class="held" transform="translate(50 34) scale(.54)">${KEY}</g>`,NOKEY=`<rect x="9" y="9" width="82" height="82" rx="16" fill="#5d6670" fill-opacity=".72" stroke="#fff" stroke-width="4"/><g transform="translate(23 22) scale(.54)">${KEY}</g><path d="M24 76L76 24" stroke="#d8352a" stroke-width="9" stroke-linecap="round"/>`;
const KEYHOLE='<g class="keyhole" fill="#5a3a18"><circle cx="50" cy="55" r="11"/><path d="M50 55L39 86H61Z" stroke="#5a3a18" stroke-width="4" stroke-linejoin="round"/></g>';
const LOCK=n=>`${BARS}<path d="M37 54V43a13 13 0 0 1 26 0V54" fill="none" stroke="#5a3a18" stroke-width="7"/><rect x="26" y="51" width="48" height="39" rx="9" fill="#ffc93c" stroke="#5a3a18" stroke-width="5"/><text class="need" x="50" y="81" text-anchor="middle" font-size="31" font-weight="800" fill="#4a2f12">${n}</text>`;
// With helpers around, it has to be clear at once who can leave: the piece with the key.
const keyed=()=>!L.goal&&!!L.pals?.length;
const CAGED=t=>`<g transform="translate(9 14) scale(.82)">${piece(t,'caged')}</g><g stroke="#5a3a18" stroke-width="6" stroke-linecap="round" fill="none"><path d="M14 88V22Q50 -14 86 22V88M32 88V10M50 88V4M68 88V10"/><path d="M10 88H90" stroke-width="10"/></g>`;
const BADGE=(n,x,y,r)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" stroke="#5c2fa0" stroke-width="${r*.27}"/><text x="${x}" y="${y+r*.47}" text-anchor="middle" font-size="${r*1.33}" font-weight="800" fill="#3d1c70">${n}</text>`;
const STRIPES='<rect x="3" y="3" width="94" height="94" rx="10" fill="#d8352a" opacity=".28"/><rect x="3" y="3" width="94" height="94" rx="10" fill="url(#hz)" opacity=".45"/>';
const DOTS=`<g class="soon" fill="#b84a00" stroke="#fff3da" stroke-width="2">${[[20,20],[50,20],[80,20],[20,50],[80,50],[20,80],[50,80],[80,80]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="7.5"/>`).join('')}</g>`;
const CROSS='<path d="M40 40l20 20M60 40l-20 20" stroke="#97190f" stroke-width="8" stroke-linecap="round"/>';
// Red dashes: from a red piece to the green one it will take. The small red piece marks a move that leaves a green piece elsewhere open to it.
const DASH=(a,b)=>`<path class="dash" d="M${X(a)+50} ${Y(a)+50}L${X(b)+50} ${Y(b)+50}" stroke="#d8352a" stroke-width="7" stroke-dasharray="4 13" stroke-linecap="round" pointer-events="none"/>`;
const SNATCH=e=>`<g class="snatch" transform="translate(52 48) scale(.42)" pointer-events="none"><circle cx="50" cy="48" r="58" fill="#fff" stroke="#d8352a" stroke-width="7"/>${piece(e.t,foeSkin(e))}</g>`;
const RING='<ellipse cx="50" cy="82" rx="44" ry="15" fill="#ffc93c" stroke="#fff" stroke-width="4"/>',RING2='<ellipse cx="50" cy="82" rx="42" ry="14" fill="none" stroke="#fff" stroke-width="4" stroke-dasharray="9 7"/>';
const live=new Map;
function load(i){
 lv=i;L=LEVELS[i];tab=L.w;sel=null;plan=null;flash=[];tip=null;note='';bad=nokey=false;const h=L.map.length,w=L.map[0].length;live.clear();
 $('wrap').style.setProperty('--a',(w*100+28)/(h*100+46));page=L.n-1>>3;$('board').setAttribute('viewBox',`-14 -30 ${w*100+28} ${h*100+46}`);
 $('board').innerHTML=`${scenery(L)}<g id="light"></g><g id="zone"></g><g id="way" fill="none" stroke="#7a1a10" stroke-width="7" stroke-linecap="round"></g><g id="pads"></g><g id="gems" pointer-events="none"></g><g id="pcs" pointer-events="none"></g><g id="fx" pointer-events="none"></g><g id="ahead" pointer-events="none" stroke="#7a1a10" stroke-width="10" stroke-linecap="round"></g><g id="spot" pointer-events="none"></g>`;
 $('where').textContent=`${T(WORLDS[L.w].name)}${lang=='fr'?'\u00a0:':':'} ${T(L.name)}`;
}
function pieces(s){
 const list=[...s.cages.map(x=>['cage'+x.t+x.at,x,'caged']),...s.enemies.map(x=>['e'+x.id,x,foeSkin(x)]),...s.statues.map(x=>['e'+x.id,x,'stone']),...s.lamps.map(x=>['l'+x.at,x,'lamp']),...s.pals.map(p=>[p.id,p,SKINOF[p.k]]),...(s.lost&&!s.lost.escaped&&!s.lost.pal?[]:[['me',{t:s.form,at:s.at},'me']])];
 const ids=new Set(list.map(x=>x[0]));
 for(const [k,g] of live)if(!ids.has(k)){g.remove();live.delete(k)}
 for(const [k,x,skin] of list){
  let g=live.get(k);if(!g){g=document.createElementNS('http://www.w3.org/2000/svg','g');g.setAttribute('class','pc');live.set(k,g)}
  const look=skin=='foe'||skin=='orange'?Math.sign(s.at[1]-x.at[1])*2:0,own=k=='me',sig=x.t+skin+look+(x.left??'')+(own&&!sel||sel==k);
  if(g.dataset.s!=sig){g.dataset.s=sig;g.innerHTML=skin=='lamp'?lampArt(x.t):own||x.k?`<g class="${own&&!sel||sel==k?'bob':''}">${piece(x.t,skin)}${x.left!==undefined?BADGE(x.left,82,74,15):own&&keyed()?HELD:''}</g>`
   :skin=='caged'?CAGED(x.t):piece(x.t,skin,look)+(x.shy&&skin!='stone'?sweat:'')}
  g.style.transform=`translate(${X(x.at)}px,${Y(x.at)}px)`;
  if(!g.parentNode)$('pcs').append(g);
 }
 list.sort((a,b)=>a[1].at[0]-b[1].at[0]);
 const want=list.map(x=>live.get(x[0])),now=[...$('pcs').children];
 if(want.some((g,i)=>g!=now[i])){ // keep nearer pieces in front, without restarting the moving one
  const me=live.get(s.lost?'e'+s.lost.id:sel||'me')||live.get('me'),i=want.indexOf(me);want.forEach((g,j)=>{if(g!=me)j<i?$('pcs').insertBefore(g,me):$('pcs').append(g)})}
}

function stars(got){const gone=S().won?[]:missed(L,S(),run());return L.stars.map(x=>`<li class="${got.includes(x.id)?'got':''} ${gone.includes(x.id)?'miss':''}"><svg class="star" viewBox="0 0 24 24" role="img" aria-label="${T(got.includes(x.id)?'Earned':'Not earned')}">${STAR}</svg><span>${T(x.text)}${gone.includes(x.id)?`<small>${T(got.includes(x.id)?'Already earned, but missed in this attempt. Restart to try for it.':'Missed in this attempt. Restart to try for it.')}</small>`:''}</span></li>`).join('')}

// Moves until the running king reaches his tower.
const left=s=>{const k=s.enemies.find(e=>e.route);return k.route.length-1-(k.step||0)};
// The Guarded Passage has its own coach, for players who press “Explain this level”. A step either explains (info) or waits until its goal is reached.
// The marked tile is solved from wherever the player stands, so leaving the suggested route is fine.
// Longer worlds show their levels eight at a time. A theme has eight levels; Expert is one long theme.
let page=0;const per=w=>WORLDS[w].levels.length/WORLDS[w].parts.length;
let guided=false,step=0,stepAt=[],ready=false; // guided: true while the game explains something new, 'all' after “Explain this level”
// A player gets an explanation once: in the first level that needs it, whatever world that is in. After that, “Explain this level” still has it.
const DEMO=LEVELS.findIndex(l=>l.id=='guarded-passage'),key=i=>mine('seen-'+LEVELS[i].id),explained=i=>i==DEMO||!!LEVELS[i].intro;
const tutDone=(v,i=lv)=>{if(!player)return'';if(v)write(key(i),v);return read(key(i))||''}; // the topics that were read, or '2' when it was skipped, or '1' from before these were kept apart
// What this player knows: everything in the levels that were won, and what was explained. A skipped explanation doesn't come back in
// other levels either, except in the level that teaches it properly (real).
const learnt=real=>new Set(LEVELS.flatMap((l,i)=>{const t=tutDone(0,i);return did[l.id]?topics(l):t?[...real&&t!='1'?t.split(' '):topics(l).filter(x=>NEW[x]),...l.teaches||[]]:[]}));
// A few lines about each thing, for somebody who meets it in another level than the one that teaches it
const NEW={
 gate:()=>[['Go to the gate','You win when you reach the golden gate.','goal','me']],
 guards:()=>[['Danger tiles','Guards can capture on striped tiles. Stop on one and you are captured, and you have to try again.','foes','watched']],
 cage:()=>[['A friend in a cage','Another piece sits in this cage. Move onto the cage to free it.','cage'],['Changing piece','You can change between your pieces whenever you like.','me','cage']],
 keys:()=>[['Golden keys','The gate is locked. It opens when you have all the golden keys. The number shows how many you still need.','gems','goal'],['Stop on a key','Land on a key to pick it up. Sliding over it is not enough.','gems']],
 promotion:()=>[['Choose your piece','At the top row your pawn becomes a new piece, and you choose which one. Think about the way to the gate first.','row0','goal']],
 clear:()=>[['Capture them all','This garden has no gate. You win when every guard is gone.','foes']],
 green:()=>[['Green is bait','You move the green piece too. It can’t capture, but a guard always takes it when it can. Red dashes show which guard does.','green'],['Lure the guard away','When the guard takes the bait, it leaves its place. Then the way is free.','foes','goal']],
 purple:l=>[['Purple blocks','Guards can’t capture the purple piece and can’t see through it.','purple'],...l.pals.some(p=>p.k=='purple'&&p.left)?[['Close the line','You move purple as well. The number shows how many moves it has.','purple','watched']]:[]],
 blue:l=>[l.pals.filter(p=>p.k=='blue').length>1?['Your partners','The other blue pieces help you. They can capture too. Tap one to move it.','blue']:['Your partner','The second blue piece helps you. It can capture too. Tap it to move it.','blue'],['Keep your team safe','If a guard captures a blue piece, you lose.','me','blue']],
 holder:l=>[['You have the key',l.locked?'Only the piece with this key can go through the gate: that is you. First pick up the other keys.':'Only the piece with the key can go through the gate. That is you.','me','goal']],
 hunter:()=>[['The hunter','This red king hunts you. After each of your moves he takes one step. An arrow shows his next step.','next'],['Keep him away','He never steps onto a tile you attack. That is how you stop him!','moves']],
 run:()=>[['The red king','No gate this time! The red king runs to his tower, one step each time you move.','route'],['Catch him','Capture him before he gets there. That only happens here: in real chess nobody ever captures a king.','K','me']],
 mate:()=>[['Check and checkmate','When you attack the red king, that is check. If nothing helps him, it is checkmate, and you win.','K'],['Where can he go?','He may step to any tile that you don’t attack. But he can’t capture a piece that another blue piece protects.','round']],
 protect:()=>[['Protected guards','Some guards protect each other. If you capture a protected guard, its protector captures you. So take the protector first.','foes']],
 lantern:()=>[['A lantern','A lantern stands still and sees like the chess piece inside it. Every guard in its light disappears.','lamp','light']],
 orange:()=>[['Orange guards','Orange guards move and watch like red ones. But when you capture one, it turns into a statue on the tile you came from.','foes']],
 statue:l=>[['Statues','A statue blocks the way and every view. A rook or a queen can push it, one tile at a time.',l.statues?.length?'statue':'foes']],
 walking:()=>[['Walking pieces','This guard walks up and down the dotted line, one step after each of your moves. The arrow shows its next step.','patrol'],['A frame of dots','A frame of dots marks tiles that are safe now but watched after its next step.','patrol']]};
// What this level has to explain to this player: topics to say a few words about (rest), and whether its own lesson is due.
function due(i,again){
 const l=LEVELS[i],known=again?new Set:learnt(),taught=again?known:learnt(true),own=!!l.teaches?.some(t=>!taught.has(t));
 return{own,rest:topics(l).filter(t=>NEW[t]&&!known.has(t)&&!(own&&l.teaches.includes(t)))}}
// The steps. With a lot of news there is one line about each thing.
function lesson(i,again){
 const l=LEVELS[i],{own,rest}=due(i,again);
 return[...rest.flatMap(t=>NEW[t](l).slice(0,rest.length>4?1:9).map(([t,x,...lit])=>({t,x,lit}))),...own?l.intro:[]]}
const begin=i=>restart(i,lesson(i).length>0);
let began={};
// Goals and highlights in level data are words; these turn them into checks and tiles.
const met=(g,s)=>g.next?hist.length>began[step]:g.has?s.have.includes(g.has)||s.have.includes('Q'):g.form?s.form==g.form:g.foes!==undefined?s.enemies.length<=g.foes:Object.entries(g).every(([k,n])=>s[k]>=n);
const spots=(w,s)=>({me:()=>[s.at],cage:()=>s.cages,lamp:()=>s.lamps,light:()=>s.lamps.flatMap(l=>lightOf(L,s,l)),statue:()=>s.statues,foes:()=>s.enemies.filter(e=>e.t!='K'),
 watched:()=>watched(L,s),K:()=>s.enemies.filter(e=>e.t=='K'),shy:()=>s.enemies.filter(e=>e.shy),route:()=>s.enemies.flatMap(e=>e.route||[]),patrol:()=>s.enemies.flatMap(e=>e.patrol?[e,...e.patrol]:[]),
 row0:()=>[...L.map[0]].flatMap((c,i)=>c=='.'?[[0,i]]:[]),moves:()=>moves(L,s).filter(m=>!m.who).map(m=>m.to),round:()=>s.enemies.filter(e=>e.t=='K').flatMap(e=>[...ORTH,...DIAG].map(d=>[e.at[0]+d[0],e.at[1]+d[1]])).filter(q=>L.map[q[0]]?.[q[1]]!==undefined),
 gems:()=>s.gems,hunter:()=>s.enemies.filter(e=>e.hunt),next:()=>s.enemies.flatMap(e=>nextOf(L,s,e)?[e.at,nextOf(L,s,e)]:e.hunt?[e.at]:[]),goal:()=>L.goal=='clear'?s.enemies:L.goal=='hunt'?s.enemies.filter(e=>e.shy):L.goal?s.enemies.filter(e=>e.t=='K'):[L.exit]}[w]||(()=>s.pals.filter(p=>p.k==w)))().map(x=>Array.isArray(x)?x:x.at);
const stepsOf=(i,all)=>{const own=i==DEMO?TUT:LEVELS[i].intro||lesson(i,1),now=all?own:lesson(i);return now==TUT?TUT:(now.length||i==DEMO?now:own).map(c=>c.goal?{...c,form:c.goal.form,goal:s=>met(c.goal,s)}:{...c,info:1,lit:s=>c.lit.flatMap(w=>spots(w,s))})};
// The next move on the way to every star still open; the last answer is reused while the player follows it.
const spot=s=>JSON.stringify({...s,burnt:0,last:0});
const known=s=>{const k=spot(s);return plan?.key==k?plan.path:plan?.next==k?plan.path.slice(1):null};
function first(s,path){
 if(!path?.length)return null;
 const [a]=path,m=a.form?a:moves(L,s).find(x=>x.who===a.who&&same(x.to,a.to));plan={key:spot(s),path,next:spot(m.form?transform(L,s,m.form):play(L,s,m))};
 return m}
const nextWay=s=>first(s,known(s)||bestWay(L,s)?.path);
const stone=s=>s.statues[0]?.at||[-9,-9],took=s=>s.captures>0,safe=s=>!attackers(L,s,[2,4]).length;
const TUT=[
{info:1,t:'This is you',x:'You are the blue rook. Get to the golden gate in the top right corner.',lit:s=>[s.at,L.exit]},
{t:'Slide',x:'A rook slides in straight lines, as far as the way is clear. Tap the gold tile.',goal:s=>s.moves>0},
{info:1,t:'Watch the stripes',x:'The orange rook can capture you on striped tiles. It sees along its row and its column. You may slide across stripes, but never stop on them.',lit:s=>[[4,4],...attacksOf(L,s,s.enemies.find(e=>e.t=='R'))]},
{t:'Free the pawn',x:'A friend is locked in the cage on the left. Slide straight across the striped column and move onto the cage.',goal:s=>s.have.includes('P'),mark:()=>[6,1]},
{info:1,t:'The orange rook is in the way',x:'It stands in the passage to the gate, so it has to go. Your rook can’t get close, because it is seen on every straight line. But a rook can’t see diagonally, and that is exactly how a pawn captures.',lit:()=>[[4,4],[5,3]]},
{t:'Take your position',x:'Go to the marked tile, diagonally below the orange rook. You are not seen there.',goal:s=>s.at+''=='5,3'||took(s),mark:()=>[5,3]},
{t:'Become the pawn',x:'Press the Pawn button to transform. You stay on the same tile, and it doesn’t cost a move.',goal:s=>s.form=='P'||took(s)},
{t:'Capture',x:'A pawn walks straight up, but captures diagonally. Take the orange rook.',goal:took},
{info:1,t:'It turned to stone',x:'You moved to the rook’s tile, and the captured rook became a statue on the tile you attacked from. Every orange guard does that, so choose where you attack from.',lit:s=>[stone(s),s.at]},
{info:1,t:'Now the queen',x:'She watches the whole row you need to cross. Nobody can see through stone, so put the statue on the marked tile, right in her view.',lit:s=>[[2,0],...attacksOf(L,s,s.enemies.find(e=>e.t=='Q')).filter(q=>q[0]==2)],mark:()=>[2,2]},
{t:'Become the rook again',x:'A pawn can’t push stone, but a rook can. Press the Rook button.',goal:s=>s.form=='R'},
{t:'Stand beside the statue',x:'You push away from yourself. To push it left, stand on its right side.',goal:s=>s.at+''==[stone(s)[0],stone(s)[1]+1]+''||stone(s)[1]<=2},
{t:'Push it left',x:'Slide into the statue. It moves one tile and you take its place. Push until it is below the opening.',goal:s=>stone(s)[1]==2,mark:()=>[2,2]},
{t:'Get below it',x:'Now it has to go up, so you need to stand underneath. Follow the gold tiles.',goal:s=>s.at+''==[stone(s)[0]+1,2]+''||safe(s),mark:()=>[2,2]},
{t:'Push it up',x:'Keep pushing until the statue is on the marked tile.',goal:safe,mark:()=>[2,2]},
{info:1,t:'The way is clear',x:'The queen only sees the statue now. The stripes behind it are gone, so you can stop anywhere in that row.',lit:s=>[[2,0],stone(s),[2,3],[2,4],[2,5],[2,6],[2,7]]},
{t:'To the gate',x:'Go back around, up through the passage, then right and up to the gate.',goal:s=>s.won,mark:()=>L.exit}];
let STEPS=TUT;
function coach(s){
 began[step]=Math.min(began[step]??1e9,hist.length);
 while(step<STEPS.length-1&&STEPS[step].goal?.(s)){step++;began[step]=hist.length}
 stepAt[hist.length]??=step;
 const c=STEPS[step],way=c.info||s.won||s.lost?null:lv!=DEMO?(m=>m&&{path:[m]})(c.to&&moves(L,s).find(m=>!m.who&&m.to+''==c.to)||nextWay(s)):bestWay(L,s)&&(solve(L,s,undefined,c.goal,{cap:60000})||bestWay(L,s)),stuck=!c.info&&!s.won&&!s.lost&&!way;
 $('coach').hidden=s.won;$('coach').className=stuck?'stop':'';
 const say=stuck?(lv!=DEMO?[T('No way through'),T('You can’t win from here any more. Take back your last move.')]:[T('The statue is stuck'),T('It can’t get to the queen’s row from here. Take back your last move.')]):s.lost?[T('You were seen'),T('You stopped on a striped tile. Take back that move and try another way.')]:[T(c.t),T(c.x)];
 $('coach').innerHTML=`<progress max="${STEPS.length}" value="${step+1}" aria-label="${T('Progress')}"></progress><h2>${say[0]}</h2><p>${say[1]}</p><div>${c.info&&!s.lost?`<button id="cnext">${T(step==STEPS.length-1?'Play':'Next')}</button>`:stuck?`<button id="cundo">${T('Take back')}</button>`:''}<button id="cskip">${T('Skip')}</button></div>`;
 return c.form&&!s.lost&&canTransform(L,s,c.form)?{kind:'transform',form:c.form}:way?.path[0]||null} // the step asks for a button, so point at that one
function spotlight(s){
 const c=STEPS[step];let o='';
 if(guided&&!s.won&&!s.lost){
  const m=c.mark?.(s);
  if(c.info){$('pads').innerHTML='';const h=L.map.length*100,w=L.map[0].length*100;
   o=`<mask id="lit"><rect x="-14" y="-30" width="${w+28}" height="${h+46}" fill="#fff"/>${[...c.lit(s),...(m?[m]:[])].map(q=>`<rect x="${X(q)}" y="${Y(q)-(q[0]?14:28)}" width="100" height="${q[0]?114:128}"/>`).join('')}</mask><rect x="-14" y="-30" width="${w+28}" height="${h+46}" fill="#06231b" fill-opacity=".66" mask="url(#lit)"/>`}
  if(m)o+=`<rect ${at(m)} x="6" y="6" width="88" height="88" rx="16" fill="none" stroke="#fff" stroke-width="7" stroke-dasharray="16 12"/>`;
  const away=tip&&(tip.who||null)!=sel&&tip.kind!='transform',aim=away?(tip.who?s.pals.find(p=>p.id==tip.who).at:s.at):tip?.to;
  if(aim){const on=!aim[0]||!away&&!solid(s,aim);o+=`<g ${at(aim)}><g class="bob"><path d="M50 ${on?82:-4}l-24 -30h14v-28h20v28h14z" fill="#ffc93c" stroke="#5a3a18" stroke-width="5" stroke-linejoin="round"/></g></g>`}}
 $('spot').innerHTML=o}
function nudge(){const c=$('coach');c.classList.remove('nudge');void c.offsetWidth;c.classList.add('nudge')}
$('coach').onclick=e=>{const id=e.target.id;
 if(id=='cnext'&&step==STEPS.length-1){const l=L.teaches||[],d=due(lv,guided=='all'&&!l.length);tutDone([...d.rest,...d.own?l:[]].join(' ')||'1');guided=false;tip=null;return draw()}
 if(id=='cnext'){step++;began[step]=hist.length;stepAt[hist.length]=step;draw();$('cnext')?.focus({preventScroll:true})}
 if(id=='cundo')undo();
 if(id=='cskip'){tutDone(tutDone()||'2');guided=false;tip=null;draw()}};
// For players who listen to the board: where things are, and what red did after your move.
const tell=(q,n)=>T('{piece}: row {r}, column {c}',{piece:cap(n),r:q[0]+1,c:q[1]+1}),spotName=q=>T('row {r}, column {c}',{r:q[0]+1,c:q[1]+1});
const news=(a,b)=>a.enemies.flatMap(e=>{const x=b.enemies.find(y=>y.id==e.id);return!x?[T('{piece} is gone.',{piece:cap(name(e.t,hue(e),1))})]:same(x.at,e.at)?[]:[tell(x.at,name(e.t,hue(e)))+'.']}).join(' ');
const notYou=()=>T('Only the piece with the key can go through the gate.');
function draw(){
 const held=document.activeElement,spot=held?.closest('#forms,#levels')&&['t','own','i'].filter(k=>held.dataset[k]!=null).map(k=>`#${held.closest('#forms,#levels').id} [data-${k}="${held.dataset[k]}"]`)[0];
 const s=S();if(asking&&asking!==s)forget();if(sel&&!s.pals.some(p=>p.id==sel&&p.left!==0))sel=null;const all=moves(L,s),team=s.pals.some(p=>p.left!==0)&&!s.won&&!s.lost,red=L.enemies.length>0,see=red&&(guided||$('zones').checked);if(guided){free=s.moves;tip=coach(s)}else $('coach').hidden=true;$('zones').parentNode.hidden=!red;$('play').classList.toggle('tut',guided);$('play').classList.toggle('picking',!!s.pick);if(see&&s.moves>free&&!s.won)peeked=true; // what an explanation shows doesn’t count (free: moves made with it)
 pieces(s);
 const hot=new Map;if(s.pals.length||strict(L)){if(!s.lost)watched(L,s).forEach(q=>hot.set(q+'',q))}else s.enemies.forEach(e=>attacksOf(L,s,e).forEach(q=>hot.set(q+'',q)));
 // A helper can't leave. If the gate is within its reach, show that, and say why when somebody tries.
 const shut=sel&&keyed()&&!s.won&&!s.lost&&moves({...L,exit:[-9,-9]},s).some(m=>m.who==sel&&same(m.to,L.exit));
 const lock=L.goal||shut?'':L.locked&&s.gems.length?LOCK(s.gems.length):keyed()?KEYHOLE:'';
 $('gems').innerHTML=(lock&&`<g ${at(L.exit)}>${lock}</g>`)+s.gems.map(q=>`<g ${at(q)}>${L.locked?`<g transform="translate(1 2) scale(.94)">${KEY}</g>`:GEM}</g>`).join('');
 $('light').innerHTML=s.lamps.flatMap(l=>lightOf(L,s,l)).map(q=>`<rect ${at(q)} width="100" height="100" fill="#ffd83d" opacity=".5"/>`).join('');
 $('zone').innerHTML=see?[...hot.values()].map(q=>`<g ${at(q)}>${STRIPES}</g>`).join('')+(s.lost||s.won?[]:soon(L,s)).map(q=>`<g ${at(q)}>${DOTS}</g>`).join(''):'';
 $('way').innerHTML=s.enemies.filter(e=>e.route||e.patrol||e.hunt).map(e=>{const p=e.route?e.route.slice(e.step||0):e.patrol||[e.at],to=s.won?null:nextOf(L,s,e),mid=q=>`${X(q)+50} ${Y(q)+60}`;
  return`<path d="M${p.map(mid).join('L')}" stroke-dasharray="1 16" opacity=".75"/>`+(to&&!s.lost?`<path d="M${X(e.at)+50+(to[1]-e.at[1])*38} ${Y(e.at)+60+(to[0]-e.at[0])*38}l${(to[1]-e.at[1])*24} ${(to[0]-e.at[0])*24}" marker-end="url(#ar2)"/>`:'')}).join('');
 const what={move:'Move to row {r}, column {c}',push:'Push the statue from row {r}, column {c}',capture:'Capture on row {r}, column {c}',rescue:'Free the piece on row {r}, column {c}'};
 // Who takes the green piece has to be clear before the move, so this shows with hidden danger tiles too.
 const mine=all.filter(m=>(m.who||null)==sel),late=m=>m.bait&&!same(m.bait.at,m.to),alive=mine.filter(m=>!m.watchers.length),some=alive.some(late)&&!alive.every(late); // a tile where you are captured yourself is not the answer
 const who=[...(sel?[[null,s.at,name(s.form,0,1)]]:[]),...s.pals.filter(p=>p.id!=sel&&p.left!==0).map(p=>[p.id,p.at,name(p.t,p.k,1)])],cur=sel?s.pals.find(p=>p.id==sel).at:s.at;
 $('pads').innerHTML=(team?`<g ${at(cur)}>${RING}</g>`+who.map(([id,q,n])=>`<g class="own" data-own="${id||''}" tabindex="0" role="button" aria-label="${T('Choose {piece}',{piece:n})}, ${spotName(q)}" ${at(q)}><rect width="100" height="100" fill="#fff" fill-opacity="0"/>${RING2}</g>`).join(''):'')+all.map((m,i)=>{
  if((m.who||null)!=sel)return'';
  const no=see&&m.watchers.length,where=T(what[m.kind],{r:m.to[0]+1,c:m.to[1]+1})+(no?', '+T('watched'):'')+(m.bait?', '+T('{piece} takes the bait',{piece:name(m.bait.by.t,hue(m.bait.by),1)}):''),t=tip&&tip.to&&(tip.who||null)==sel&&same(tip.to,m.to);
  const dx=m.pushTo?m.pushTo[1]-m.to[1]:0,dy=m.pushTo?m.pushTo[0]-m.to[0]:0;
  return`<g class="dest" data-i="${i}" ${no?'data-watched="1"':''} data-to="${m.to}" tabindex="0" role="button" aria-label="${where}" ${at(m.to)}><rect width="100" height="100" fill="#fff" fill-opacity="0"/><rect class="pad${t?' tip':''}" ${m.kind=='move'?'x="9" y="9" width="82" height="82"':'x="2" y="2" width="96" height="96"'} rx="16" fill="${t?'#ffc93c':no?'#ff9a86':m.kind=='move'||tip?.to?'#5b95ff':'#ffc93c'}" fill-opacity="${m.kind=='move'?.62:.85}" stroke="${t?'#12302a':'#fff'}" stroke-width="${t?8:4}"/>${m.pushTo?`<path d="M${50+dx*42} ${50+dy*42}l${dx*34} ${dy*34}" stroke="#2456b8" stroke-width="9" marker-end="url(#ar)"/>`:''}${no?CROSS:''}${some&&late(m)?SNATCH(m.bait.by):''}</g>`}).join('')+[...new Set(mine.filter(m=>m.bait).map(m=>DASH(m.bait.by.at,m.bait.at)))].join('')+(shut?`<g class="nogate" tabindex="0" role="button" aria-label="${notYou()}" ${at(L.exit)}>${NOKEY}</g>`:'');
 $('fx').innerHTML=beams.map(([a,b])=>`<path class="beam" d="M${X(a)+50} ${Y(a)+45}L${X(b)+50} ${Y(b)+50}" stroke="#d8352a" stroke-width="12" stroke-linecap="round"/>`).join('')+flash.map(q=>`<circle class="beam" cx="${X(q)+50}" cy="${Y(q)+50}" r="54" fill="#fff2a8"/>`).join('');beams=[];flash=[];
 spotlight(s);
 const chooser=s.pals.find(p=>p.id===s.pick); // a friend's pawn at the top
 $('say').setAttribute('aria-busy',asking?'true':'false');$('say').textContent=asking?T('Thinking…'):note||(nokey?notYou():chooser?T('Your {piece} reached the top! Choose the piece it becomes.',{piece:name('P',chooser.k)}):s.pick?T('Your pawn reached the top! Choose the piece it becomes.')+' '+T(L.clue):s.lost?T('Oh no!'):s.won?T('Level complete.'):!all.length&&!s.have.some(t=>canTransform(L,s,t))?T('You can’t win from here any more. Take back your last move.'):L.goal=='mate'&&s.moves&&s.enemies.length==1&&!checked(L,s)&&!replies(L,s).length?T('Red can’t move, but the king isn’t attacked. In a real game that is stalemate: a draw. Here he just waits.'):(s.checks>(hist[hist.length-2]?.checks||0)?T('Check!')+' ':'')+T(!L.goal&&L.enemies.some(e=>e.hunt)&&!s.enemies.some(e=>e.hunt)?'The hunter is gone. Now go to the gate.':tipFor(L,s))+(s.enemies.some(e=>e.route)&&left(s)<99?' '+T(left(s)==1?'{n} move until he escapes.':'{n} moves until he escapes.',{n:left(s)}):''));$('say').className=bad?'bad':'';
 const kinds=chooser?['Q','R','B','N']:[...new Set([...L.available,...(L.cages||[]).map(x=>x.t),...(L.promotion===true?['Q']:[]),...(s.pick?['Q','R','B','N']:[]),...s.have])].filter(t=>!s.pick||t!='P');
 $('forms').className=!s.pick&&L.pals?.length>3?'many':'';
 $('forms').innerHTML=kinds.map(t=>{const own=s.pick||s.have.includes(t),mine=!chooser&&s.form==t,on=mine&&!sel;
  return`<button data-t="${t}" class="${on?'on':''} ${guided&&tip?.form==t?'want':''}" aria-pressed="${on}" ${canTransform(L,s,t)||mine&&sel?'':'disabled'} ${tip?.form==t||mine&&sel&&tip&&!tip.who&&!tip.form?'style="border-color:var(--gold)"':''}><svg viewBox="8 -10 84 104" aria-hidden="true">${piece(t,chooser?SKINOF[chooser.k]:own?'me':'stone')}${own&&!chooser&&keyed()?HELD:''}</svg>${cap(chooser?name(t,chooser.k):name(t))}<small>${T(s.pick?'Choose this':on?'Active':mine?'This is you':own?'Become this':t=='Q'&&L.promotion?'Promote a pawn':s.cages.some(x=>x.t==t)?'Still caged':'Promoted')}</small></button>`}).join('')+s.pals.map(p=>`<button data-own="${p.id}" class="${sel==p.id?'on':''}" aria-pressed="${sel==p.id}" ${p.left===0||s.won||s.lost?'disabled':''} ${tip?.who==p.id&&sel!=p.id?'style="border-color:var(--gold)"':''}><svg viewBox="8 -10 84 104" aria-hidden="true">${piece(p.t,SKINOF[p.k])}</svg>${cap(name(p.t,p.k))}<small>${p.k=='green'?T('Bait'):p.k=='blue'?T('Partner'):p.left==null?T('Blocker'):T(p.left==1?'{n} move left':'{n} moves left',{n:p.left})}</small></button>`).join('');
 $('undo').disabled=hist.length<2;$('restart').disabled=hist.length<2&&!S().moves&&!S().swaps;$('hint').disabled=s.won||!!s.lost;$('explain').hidden=!explained(lv)&&!tutDone(0);
 $('moves').innerHTML=T('Your moves: {n}',{n:`<b>${s.moves}</b>`});
 $('stars').innerHTML=stars(s.won?[...new Set([...best[L.id],...earned(L,s,run())])]:best[L.id]);
 const size=WORLDS[L.w].levels.length,part=WORLDS[L.w].parts[Math.floor(page*8/per(L.w))];
 $('levels').innerHTML=`<div id="page"><button data-p="-1" aria-label="${T('Earlier levels')}" ${page?'':'disabled'}>‹</button><span>${T(part)}<small>${T('Levels {a} to {b} of {c}',{a:page*8+1,b:page*8+8,c:size})}</small></span><button data-p="1" aria-label="${T('Later levels')}" ${page*8+8<size?'':'disabled'}>›</button></div>`+LEVELS.map((l,i)=>l.w!=L.w||l.n-1>>3!=page?'':locked(i)?`<button data-i="${i}" class="shut" aria-disabled="true" aria-label="${T('Level {n}, locked',{n:l.n})}">${l.n}<i>${PADLOCK}</i></button>`:`<button data-i="${i}" class="${i==lv?'on':''}" aria-label="${T('Level {n}, {s} of 3 stars',{n:l.n,s:best[l.id].length})}" ${i==lv?'aria-current="true"':''}>${l.n}<i>${[0,1,2].map(n=>`<b class="${best[l.id].length>n?'y':''}"></b>`).join('')}</i></button>`).join('');
 $('win').hidden=!s.won;$('next').textContent=lv==LEVELS.length-1?T('To the Red Castle'):LEVELS[lv+1].n==1?T('To {name}',{name:T(WORLDS[L.w+1].name)}):T('Next level');$('over').hidden=!s.lost;
 if(s.lost){const f=fails[L.id]||1,esc=s.lost.escaped;
  $('over').querySelector('h2').textContent=T(esc?'The king got away':'Caught!');
  $('overtext').textContent=(esc?T('He reached the tower before you could catch him.'):T(s.lost.pal?'{piece} could see your partner.':!L.goal&&same(s.lost.at,L.exit)?'{piece} guards the gate.':hist.length>1&&same(s.lost.at,hist[hist.length-2].at)?'{piece} could see you after that move.':'{piece} could see that tile.',{piece:cap(name(s.lost.t,hue(s.lost),1))}))
   +(f>1?' '+T(L.clue):'')+(f>2&&!see?' '+T('You can also switch the danger tiles back on.'):'');
  $('help').hidden=f<3}
 if(s.won){$('winhead').textContent=T(L.goal=='mate'?'Checkmate!':L.goal=='hunt'?'Got one!':L.goal=='clear'?'All captured!':L.goal=='king'?'You got the king!':'You made it through!');const g=earned(L,s,run());
  $('winstars').innerHTML=L.stars.map(x=>starSvg(g.includes(x.id))).join('');
  const miss=L.stars.filter(x=>!g.includes(x.id)).map(x=>T(x.text).toLowerCase());
  $('wintext').textContent=[[s.moves,'move'],[s.swaps,'transformation'],[s.captures,'capture']].filter(x=>x[0]).map(([n,w])=>T(`{n} ${w}${n==1?'':'s'}`,{n})).join(', ')+'. '+(miss.length?T('Still to try: {list}.',{list:miss.join('; ')}):T('All three stars in one run.'))}
 $('board').setAttribute('aria-label',T('Game board'));
 $('seen').textContent=[tell(s.at,T(keyed()?'You, {piece}, with the key to the gate':'You, {piece}',{piece:name(s.form)})),...s.pals.map(p=>tell(p.at,name(p.t,p.k))),...s.enemies.map(e=>tell(e.at,name(e.t,hue(e)))),...s.cages.map(e=>tell(e.at,T('Caged {piece}',{piece:name(e.t)}))),...s.lamps.map(e=>tell(e.at,T('Lantern, {piece}',{piece:name(e.t)}))),...s.statues.map(e=>tell(e.at,T('Statue'))),...s.gems.map(q=>tell(q,T(L.locked?'Golden key':'Golden star'))),...(L.exit[0]<0?[]:[tell(L.exit,T(L.locked&&s.gems.length?'Locked gate':'Gate'))])].join('. ')+'.';
 // Redrawing can remove or switch off the button that had the focus. Put it back, or move it to the board.
 if(held&&held!=document.body&&(!held.isConnected||held.disabled||held.checkVisibility?.()===false)&&!$('play').hidden&&!s.won&&!s.lost)((spot&&$('play').querySelector(spot+':enabled'))||(guided&&$('cnext'))||$('pads').querySelector('.dest'))?.focus({preventScroll:true});
 if(ready)save()}
const run=()=>({blind:!peeked&&!caught,solo:!helped});
// Mouse or keyboard on a tile: show what red will do after that move. Not when watched tiles are hidden.
function ahead(e){const a=$('ahead'),el=e.target.closest?.('.dest'),s=S();if(!a)return;a.innerHTML='';if(!el||busy||guided||!$('zones').checked)return;
 const m=moves(L,s)[el.dataset.i],n=m&&!m.watchers.length&&play(L,s,m);if(!n||n.lost||n.won)return;
 a.innerHTML=s.enemies.map(x=>{const y=n.enemies.find(z=>z.id==x.id);return y&&!same(y.at,x.at)?`<path d="M${X(x.at)+50} ${Y(x.at)+55}L${X(y.at)+50} ${Y(y.at)+55}" marker-end="url(#ar2)"/>`:''}).join('')}
for(const k of['pointerover','focusin'])$('board').addEventListener(k,ahead);$('board').addEventListener('pointerleave',ahead);
// A second tap of a double tap must not land on what has just appeared under the finger. Not every phone counts taps, so look at the place too.
let calm=0,tap=null;
document.addEventListener('click',e=>{const near=tap&&Math.hypot(e.clientX-tap.x,e.clientY-tap.y)<24;if(e.detail)tap={x:e.clientX,y:e.clientY};if(!e.detail||Date.now()>calm)return;if(e.detail>1||near){e.stopPropagation();e.preventDefault()}else calm=0},true); // a tap somewhere else is a new one
function go(n){if(n.won||n.lost||S().pick||n.pick)calm=Date.now()+450;hist.push(n);tip=null;note='';bad=nokey=false;$('news').textContent=n.won||n.lost?'':news(hist[hist.length-2],n);
 if(n.lost){caught=true;fails[L.id]=(fails[L.id]||0)+1}
 flash=n.burnt||[];if(n.pals.length&&!guided)sel=n.pals.some(p=>p.id==sel)?sel:null;
 if(n.won){if(guided)tutDone('1');best[L.id]=[...new Set([...best[L.id],...starsOf(L,player),...earned(L,n,run())])];did[L.id]=true;write(mine('stars-'+L.id),JSON.stringify([...best[L.id],'done']));}
 draw();if((n.pick||guided&&tip?.form)&&innerWidth<=640)$('forms').scrollIntoView({block:'nearest'});if(n.won)$('next').focus();else if(n.lost)$('retry').focus();else if(wasKey)($('pads').querySelector('.dest')||$('forms').querySelector('button:enabled'))?.focus()}
function pick(el){
 if(guided&&STEPS[step].info)return nudge();
 const s=S(),m=moves(L,s)[el.dataset.i];if(!m||busy)return;
 const n=play(L,s,m);
 if((!n.lost||n.lost.escaped)&&!n.last)return go(n);
 // Show the move first, then the red piece's answer.
 if(n.lost){caught=true;save()}
 if(asking)forget(); // a hint for the old position would come too late
 busy=true;$('pads').innerHTML='';pieces(apply(L,s,m));if(n.lost)beams=[[n.lost.from,n.lost.at]];else if(n.last.bait)beams=[[n.last.from,n.last.to]];
 setTimeout(()=>{busy=false;go(n)},420);
}
function restart(i=lv,g=false){if(busy)return;calm=Date.now()+450;guided=g;step=0;stepAt=[];began={};load(i);if(g)STEPS=stepsOf(i,g=='all');hist=[newGame(L)];peeked=caught=helped=false;free=0;tip=null;note='';bad=false;draw()}
function become(t){if(guided&&STEPS[step].info)return nudge();if(!busy&&canTransform(L,S(),t))go(transform(L,S(),t))}
function choose(id){if(busy)return;if(guided&&STEPS[step].info)return nudge();nokey=false;sel=id||null;draw()}
const refuse=()=>{if(!busy){nokey=true;note='';bad=false;draw();$('pads').querySelector('.nogate')?.focus({preventScroll:true})}};
function undo(){if(!busy&&hist.length>1){hist.pop();if(guided)step=stepAt[hist.length]||0;tip=null;note='';bad=nokey=false;draw()}}
$('board').addEventListener('click',e=>{const o=e.target.closest('.own');if(o)return choose(o.dataset.own);if(e.target.closest('.nogate'))return refuse();const g=e.target.closest('.dest');if(g){wasKey=false;pick(g)}});
$('board').addEventListener('keydown',e=>{const o=e.target.closest('.own');if(o&&(e.key=='Enter'||e.key==' ')){e.preventDefault();choose(o.dataset.own);$('pads').querySelector('.dest')?.focus();return}if(e.target.closest('.nogate')&&(e.key=='Enter'||e.key==' ')){e.preventDefault();return refuse()}const g=e.target.closest('.dest');if(g&&(e.key=='Enter'||e.key==' ')){e.preventDefault();wasKey=true;pick(g)}});
$('forms').addEventListener('click',e=>{const b=e.target.closest('button');if(b)b.dataset.own?choose(b.dataset.own):b.dataset.t==S().form?choose(null):(sel=null,become(b.dataset.t))});
$('undo').onclick=undo;
$('restart').onclick=$('retry').onclick=()=>restart(lv,guided);$('again').onclick=()=>restart();$('next').onclick=()=>{if(lv==LEVELS.length-1)return view('worlds');begin(lv+1);scrollTo(0,0)};
$('back').onclick=undo;
$('levels').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.p){page+=+b.dataset.p;draw();($('levels').querySelector(`[data-p="${b.dataset.p}"]:enabled`)||$('levels').querySelector('[data-p]:enabled')).focus()}else if(b.getAttribute('aria-disabled'))$('news').textContent=$('levels').querySelector('small').textContent=before(+b.dataset.i);else if(+b.dataset.i!=lv||S().won||S().lost){begin(+b.dataset.i);scrollTo(0,0)}});
$('zones').onchange=draw;
// A search can take seconds on a slow phone, so think.js does it beside the page. Playing on, or leaving, cancels it.
let helper=null,awake=false,alone=!window.Worker,asking=null; // awake: think.js has arrived. alone: this page has to search by itself. asking: the position a hint is being looked for
function think(list,then){
 const s=asking=S(),done=r=>{if(asking===s){asking=null;then(r)}};
 const self=()=>{busy=true;setTimeout(()=>{let r=null;try{r=lastWay(L,list)}catch{}busy=false;done(r)},30)};
 const give=()=>{alone=true;helper?.terminate();helper=null;if(asking===s)self()};
 $('say').textContent=T('Thinking…');$('say').setAttribute('aria-busy','true');
 if(alone)return self();
 try{
  if(!helper){awake=false;helper=new Worker('think.js'+(version?'?'+version:''))}
  helper.onmessage=e=>{awake=true;if(e.data!='awake')done(e.data)};
  helper.onerror=give;
  helper.postMessage([L,list]);
  setTimeout(()=>{if(!awake&&asking===s)give()},5000)} // on a bad connection it may never come, without an error
 catch{give()}}
function forget(){asking=null;helper?.terminate();helper=null}
function hint(path){
 helped=true;tip=first(S(),path);bad=!tip;
 if(!tip)note=T('I can’t find a way to win from here. Undo a few moves and try another way.');
 else{
  sel=tip.who||null;
  const p=tip.who&&S().pals.find(p=>p.id==tip.who);
  const foe=S().enemies.find(e=>tip.to&&same(e.at,tip.to));
  note=tip.form?T('Become {piece}.',{piece:name(tip.form,0,1)}):tip.kind=='capture'?T('Capture {piece}.',{piece:name(foe.t,hue(foe),1)}):p?T('Move {piece} to the gold tile.',{piece:name(p.t,p.k,1)})
   :T({move:'Move to the gold tile.',push:'Push the statue.',rescue:'Open the cage.'}[tip.kind])}
 draw()}
$('hint').onclick=()=>{if(busy||asking)return;const path=known(S());path?hint(path):think([S()],r=>hint(r?.path))};
// After three captures: back to the last position that can still be won, and the next move from there.
$('help').onclick=()=>{if(busy)return;undo();think([...hist],r=>{hist.length=(r?.at??0)+1;if(guided)step=stepAt[hist.length]||0;hint(r?.path)})};
addEventListener('keydown',e=>{if($('play').hidden||$('legend').open)return;if(e.ctrlKey&&e.key!='z'||e.metaKey&&e.key!='z'||e.altKey)return;const k=e.key.toLowerCase();if(k=='z'||k=='u')undo();else if('rpnbqk'.includes(k)&&k.length==1&&!e.ctrlKey&&!e.metaKey)become(k.toUpperCase())});
// Home screen
function hedgeRow(y,h,fill,hi,n,k){let o=`<rect x="-1400" y="${y}" width="4000" height="${h}" fill="${fill}"/>`;for(let i=0;i<n;i++){const x=-1400+i*4000/n;o+=`<circle cx="${x+(i*k)%17}" cy="${y+(i*k)%13}" r="${4000/n*.72}" fill="${i%3?fill:hi}"/>`}return o}
function art(){
 const put=(t,k,x,y,z)=>`<g transform="translate(${x} ${y}) scale(${z})">${piece(t,k)}</g>`;
 let path='';const Y0=300,Y1=560,f=i=>Y0+(Y1-Y0)*(i/7)**1.7,X0=(c,y)=>600+(c-3)*(26+(y-Y0)*.62);
 for(let i=0;i<7;i++)for(let c=0;c<6;c++){const a=f(i),b=f(i+1);path+=`<path d="M${X0(c,a)} ${a}H${X0(c+1,a)}L${X0(c+1,b)} ${b}H${X0(c,b)}Z" fill="${(i+c)%2?'#dcb577':'#f3dcab'}"/>`}
 return`<svg viewBox="0 0 1200 520" aria-hidden="true"><defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="#ffe9b8"/><stop offset="1" stop-color="#ffb98a"/></linearGradient></defs>
 <rect x="-1400" width="4000" height="560" fill="url(#sky)"/><circle cx="820" cy="190" r="62" fill="#fff4cf"/>
 ${hedgeRow(262,60,'#6fae7c','#83bf8c',68,7)}
 <rect x="-1400" y="300" width="4000" height="270" fill="#3f9264"/>${path}
<path d="M-1400 330H-400Q100 300 330 390T400 560H-1400Z" fill="#2c7d52"/><path d="M2600 330H1600Q1100 300 880 390T800 560H2600Z" fill="#256c47"/>
 ${[[60,345,46],[150,350,40],[235,372,38],[-60,340,60],[-190,340,70],[300,415,36]].map(([x,y,q],i)=>`<circle cx="${x}" cy="${y}" r="${q}" fill="${i%2?'#359162':'#2c7d52'}"/><circle cx="${1200-x}" cy="${y}" r="${q}" fill="${i%2?'#2c7d52':'#256c47'}"/>`).join('')}
 ${[[70,350],[180,372],[-40,352],[1090,360],[1010,385],[1240,350]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="7" fill="#ffb3c4" opacity=".25"/>`).join('')}
 ${put('Q','foe',790,262,1.35)}${put('R','foe',742,270,.55)}${put('N','me',455,300,1.25)}${put('P','me',650,372,1.2)}${put('R','me',520,318,1.95)}</svg>`}
// A small scene for every theme, made of the pieces in the game. The sky tells the world: from morning in Beginner to night in Expert.
const SKY=[['#fff0c9','#ffd59b','#fff7dc'],['#ffeec0','#f9c06a','#fff3cf'],['#ffc9b0','#b5688f','#ffe3c4'],['#1a2348','#4a5b93','#f4f1d8']];
const put=(t,k,x,y,z,f)=>`<g transform="translate(${f?x+100*z:x} ${y}) scale(${f?-z:z} ${z})">${piece(t,k)}</g>`,spotAt=(d,x,y,z)=>`<g transform="translate(${x} ${y}) scale(${z})">${d}</g>`;
const bushes=(y,r,C,w,step,k,o=1)=>{let s='';for(let x=-r;x<w+r;x+=step)s+=`<circle cx="${x+(x*7+k)%9}" cy="${y+(x*3+k*5)%7}" r="${r+(x*11+k)%5}" fill="${C.h[Math.abs(Math.round(x/step)+k)%3]}" opacity="${o}"/>`;return s};
function stage(w,inner,{W=320,H=150,back=80,sun=[262,34,17]}={}){
 const C=PAL[WORLDS[w].look],S=SKY[w],i='c'+uid++,night=w==3;let f='';const Y=k=>back+(H+4-back)*(k/5)**1.55,XX=(c,y)=>W/2+(c-4)*(W/13+(y-back)*.36);
 for(let k=0;k<5;k++)for(let c=-4;c<12;c++){const a=Y(k),b=Y(k+1);f+=`<path d="M${XX(c,a)} ${a}H${XX(c+1,a)}L${XX(c+1,b)} ${b}H${XX(c,b)}Z" fill="${C.f[(k+c+8)%2]}"/>`}
 return`<defs><linearGradient id="${i}" x2="0" y2="1"><stop stop-color="${S[0]}"/><stop offset="1" stop-color="${S[1]}"/></linearGradient></defs><rect width="${W}" height="${H}" fill="url(#${i})"/>${night?Array.from({length:26},(_,k)=>`<circle cx="${k*97%W}" cy="${k*53%Math.round(back*.8)}" r="${.7+k%3*.5}" fill="#fff" opacity="${.5+k%4*.12}"/>`).join(''):''}<circle cx="${sun[0]}" cy="${sun[1]}" r="${sun[2]}" fill="${S[2]}"/>${night?`<circle cx="${sun[0]-7}" cy="${sun[1]-5}" r="${sun[2]*.86}" fill="#2b386b"/>`:''}${bushes(back-6,15,C,W,17,3,.75)}<rect y="${back-2}" width="${W}" height="${H}" fill="${C.h[3]}"/>${f}${inner}`}
const redLine=d=>`<path d="${d}" stroke="#d8352a" stroke-width="6" stroke-dasharray="3 11" stroke-linecap="round" fill="none"/>`,trail=(d,c)=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="5" stroke-linecap="round" stroke-dasharray="1 11"/>`,go2=(x,y,c)=>`<path d="M${x} ${y}h20" stroke="${c}" stroke-width="6" stroke-linecap="round"/><path d="M${x+36} ${y}l-16 -8v16z" fill="${c}"/>`;
const SCENE={
 'First steps':()=>spotAt(GATE,214,20,.78)+put('R','me',62,30,1.12)+put('P','me',150,62,.78),
 'Mazes':C=>[[20,70,.42,1],[62,70,.42,2],[214,70,.42,3],[256,70,.42,1]].map(([x,y,z,k])=>spotAt(hedge(C,k,true),x,y,z)).join('')+trail('M160 142Q90 128 150 108T168 78','#7a5426')+spotAt(GATE,146,40,.38)+spotAt(hedge(C,2,true),-10,98,.62)+spotAt(hedge(C,1,true),248,98,.62)+put('N','me',112,52,.86),
 'Golden keys':()=>spotAt(GATE+LOCK(3),216,18,.8)+spotAt(KEY,20,84,.5)+spotAt(KEY,150,96,.5)+spotAt(KEY,176,62,.36)+put('B','me',74,30,1.08),
 'Pawn adventures':()=>[0,1,2,3].map(i=>`<rect x="${134+i*42}" y="${118-i*18}" width="${190-i*42}" height="${40+i*18}" fill="${['#c9a06a','#d8b27c','#e6c48f','#f2d6a5'][i]}"/><rect x="${134+i*42}" y="${118-i*18}" width="${190-i*42}" height="5" fill="#fff" opacity=".35"/>`).join('')+put('P','me',56,44,1)+put('P','me',146,52,.62)+put('Q','me',246,2,.66),
 'Capture them all':()=>put('P','foe',176,60,.66)+put('B','foe',216,44,.74)+put('P','foe',262,66,.66)+put('N','me',46,24,1.16)+go2(146,88,'#2456b8'),
 'Changing piece':()=>put('R','me',34,28,1.1)+put('N','me',182,28,1.1)+spotAt('<g fill="none" stroke="#ffc93c" stroke-width="9" stroke-linecap="round"><path d="M8 40Q30 8 60 22"/><path d="M92 60Q70 92 40 78"/></g><path d="M56 6l22 20-28 8zM44 94L22 74l28-8z" fill="#ffc93c"/>',126,48,.62),
 'Bait':()=>put('P','me',18,64,.78)+put('N','green',116,40,.98)+redLine('M236 88H184')+put('R','foe',214,24,1.12,1),
 'Blockers':()=>redLine('M84 92H130')+put('R','foe',12,24,1.12)+put('R','purple',118,28,1.08)+put('P','me',222,46,.92),
 'Escape the hunter':()=>put('K','foe',22,22,1.16)+go2(132,112,'#7a1a10')+put('N','me',186,40,.96,1),
 'Working together':()=>put('R','me',70,26,1.12)+put('N','me',158,32,1.06)+spotAt(KEY,140,20,.34),
 'The running king':()=>trail('M20 128H150Q190 128 214 104','#7a1a10')+spotAt(TOWER,220,16,.86)+put('K','foe',92,26,1.12),
 'Checkmate':()=>put('K','foe',118,14,.98)+put('R','me',18,38,1.06)+put('R','me',206,38,1.06),
 'Lanterns and statues':()=>'<path d="M66 62L216 84V120L66 80Z" fill="#ffe066" opacity=".6"/>'+spotAt(lampArt('B'),16,36,.86)+put('R','stone',222,34,1)+put('N','foe',134,58,.72),
 'Everything together':()=>put('R','foe',250,40,.7)+put('Q','foe',212,28,.78)+put('K','foe',176,18,.78)+spotAt(lampArt('N'),6,34,.62)+put('N','green',52,56,.8)+put('B','purple',108,46,.86)+put('Q','me',150,46,1.02)};
const scene=(theme,w,size)=>stage(w,SCENE[theme](PAL[WORLDS[w].look]),size);
// How many stars somebody has in these levels: 5/24 with a star, and in words for a screen reader
const count=(ls,tag)=>{const a=ls.reduce((n,l)=>n+best[l.id].length,0),b=ls.length*3;return`<${tag} class="count" role="img" aria-label="${T('{a} of {b} stars',{a,b})}">${starSvg(a)}${a}/${b}</${tag}>`};
// Who stands on the button of each world
const CAST=[()=>put('P','me',118,22,.62)+put('R','me',84,26,.56),()=>put('N','me',116,20,.64)+put('N','green',84,30,.52),()=>put('Q','me',116,20,.64)+put('R','purple',82,28,.56),()=>put('K','foe',116,18,.66)+put('Q','me',82,26,.58)];
let tab=0,card={},twice={}; // card: per world, the card that is open. twice: the last tap on a card
function home(){
 const any=LEVELS.some(l=>did[l.id]),near=did[L.id]||lv&&did[LEVELS[lv-1].id]?lv:0,on=LEVELS.findIndex((l,i)=>i>=near&&!did[l.id]),n=on<0?LEVELS.findIndex(l=>!did[l.id]):on; // go on where the player was, also in a later world, but not after a look at some other level
 $('nosave').hidden=!kept.size&&saves;
 $('who').innerHTML=player?`${face(player)}<span class="fit">${fit(()=>T('Hello, {name}!',{name:esc(player.name)}))}</span><small class="fit">${fit(()=>T('Change player'))}</small>`:'';$('who').hidden=!player;
 const going=hist.length>1&&!S().won,to=going?L:any&&LEVELS[n];
 $('start').innerHTML=`<span class="fit">${fit(()=>T(going?'Continue':to?'Next level':any?'Play again':'Start')+(to?`<small>${T('{world}, level {n}',{world:T(WORLDS[to.w].name),n:to.n})}</small>`:''))}</span>`;
 $('start').onclick=()=>{if(!player)return view('players');if(!(hist.length>1&&!S().won))begin(any&&n>0?n:0);view('play')};
}
// Expert is one long road up a mountain, to the Red Castle. The mountain is a pile of pictures, and the levels lie on it like stones.
// Pictures, because drawing it live froze a phone. For the same reason nothing on this page may move in a way that makes it paint again.
// A level opens when the one before it is finished. What somebody already finished stays open, and so does the level on the board.
const locked=i=>{const l=LEVELS[i];return l.w==3&&l.n>1&&i!=lv&&!did[l.id]&&!did[LEVELS[i-1].id]};
const before=i=>{while(locked(i))i--;return T('Finish level {n} first',{n:LEVELS[i].n})};
const PADLOCK='<svg class="lock" viewBox="0 0 24 24" aria-hidden="true"><g class="rim"><path d="M7 12V8a5 5 0 0 1 10 0v4" fill="none" stroke="#fffaf0" stroke-width="6.500"/><rect x="2.500" y="9.500" width="19" height="13.500" rx="4.500" fill="#fffaf0"/></g><path d="M7 12V8a5 5 0 0 1 10 0v4" fill="none" stroke="currentColor" stroke-width="3"/><rect x="4" y="11" width="16" height="10.500" rx="3" fill="currentColor"/><circle class="rim" cx="12" cy="16" r="1.900" fill="#fffaf0"/></svg>';
const broad=matchMedia('(min-width:700px)');
// Where the levels lie on the pictures in art/. tools/draw-road.py makes the pictures and prints this line.
const ROADS={phone:{W:390,H:3766,board:[12,3662,160],door:[195,400,0.98],spots:[[59,3511],[146,3473],[242,3452],[330,3415],[329,3324],[241,3288],[145,3267],[58,3228],[63,3138],[153,3103],[248,3083],[334,3041],[325,2951],[234,2918],[138,2898],[55,2855],[68,2765],[159,2734],[255,2713],[337,2667],[320,2578],[227,2549],[132,2528],[52,2480],[73,2392],[166,2364],[262,2344],[340,2293],[314,2206],[221,2179],[125,2159],[49,2106],[79,2020],[173,1995],[269,1974],[342,1919],[308,1834],[214,1810],[118,1789],[49,1729],[90,1647],[185,1624],[280,1603],[339,1534],[287,1459],[192,1437],[97,1413],[54,1333],[122,1271],[217,1248],[309,1218],[326,1128],[244,1082],[149,1058],[67,1013],[83,923],[175,891],[269,867],[329,798],[276,723],[182,698],[90,666],[72,577],[195,462]]},wide:{W:1000,H:3350,board:[620,3246,330],door:[500,500,1.25],spots:[[91,3064],[206,3023],[331,3008],[457,2994],[583,2980],[708,2965],[834,2951],[926,2878],[873,2774],[748,2755],[622,2741],[497,2727],[371,2712],[245,2698],[121,2677],[76,2570],[173,2502],[298,2488],[424,2473],[549,2458],[675,2443],[801,2429],[904,2369],[870,2258],[748,2232],[622,2217],[496,2202],[371,2186],[245,2171],[128,2132],[125,2016],[240,1974],[366,1957],[491,1941],[617,1925],[742,1908],[857,1867],[855,1750],[738,1711],[613,1693],[488,1676],[362,1659],[237,1642],[143,1571],[192,1465],[316,1443],[442,1424],[567,1406],[692,1388],[812,1355],[830,1240],[721,1188],[596,1169],[471,1149],[346,1130],[222,1105],[178,997],[275,929],[400,908],[525,887],[650,867],[771,836],[800,723],[500,574]]}};
const pic=name=>`art/${name}.webp${version?'?'+version:''}`;
// The part of the road where you are, fetched while you look at another world. Then Expert opens with the road under the levels.
let fetched=false;
function fetchRoad(){
 if(fetched)return;fetched=true;
 const all=LEVELS.filter(l=>l.w==3),j=all.findIndex(l=>!did[l.id]),kind=broad.matches?'wide':'phone',n=Math.floor(ROADS[kind].spots[j<0?63:j][1]/(broad.matches?500:480))+1;
 for(const name of[did[all[63].id]?'castle-blue':'castle-red',`road-${kind}-${n}`,`road-${kind}-${n>1?n-1:2}`])new Image().src=pic(name);
}
function road(all,here){
 const kind=broad.matches?'wide':'phone',part=broad.matches?500:480,R=ROADS[kind],X=v=>Math.round(v/R.W*1e4)/100+'%',Y=v=>Math.round(v/R.H*1e5)/1e3+'%';
 const own=did[all[63].id],far=all.findIndex(l=>!did[l.id]),k=far<0?64:far,[dx,dy,z]=R.door; // k: how many levels lie behind you
 const img=(name,more)=>`<img src="${pic(name)}" alt="" decoding="sync" ${more}>`,castle=own?'castle-blue':'castle-red',me=`<svg viewBox="0 -10 100 104" aria-hidden="true">${piece(player?.face||'R','me')}</svg>`;
 $('list').innerHTML=`<div class="march"><button class="up" data-go="top" aria-label="${T('Worlds')}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21V4M4 12l8-8 8 8" fill="none" stroke="currentColor" stroke-width="3.500" stroke-linecap="round" stroke-linejoin="round"/></svg></button><button class="track" data-go="${LEVELS.indexOf(all[Math.min(k,63)])}" aria-label="${T('Level {n}',{n:Math.min(k+1,64)})}"><i style="width:${k/64*100}%"></i><span style="left:${k/64*100}%">${me}</span></button><button class="castle" data-go="${LEVELS.indexOf(all[63])}" aria-label="${T('To the Red Castle')}">${img(castle,'width="54" height="56"')}</button></div>`
  +`<div class="way" style="--h:${Math.round(R.H/R.W*1e4)/1e4}">`+Array.from({length:Math.ceil(R.H/part)},(_,j)=>img(`road-${kind}-${j+1}`,`class="land" width="${R.W}" height="${Math.min(part+2,R.H-j*part)}" style="top:${Y(j*part)}"`)).join('')
  +img(castle,`class="keep" width="344" height="354" style="left:${X(dx-172*z)};top:${Y(dy-330*z)};width:${X(344*z)}"`)+(own?`<span class="king" style="left:${X(dx-39*z)};top:${Y(dy-324.8*z)};width:${X(78*z)}">${me}</span>`:'')
  +`<p class="board" style="left:${X(R.board[0])};top:${Y(R.board[1])};width:${X(R.board[2])}"><span>${T('Finish a level to open the next one.')}</span></p>`
  +all.map((l,j)=>{const i=LEVELS.indexOf(l),s=best[l.id].length,no=locked(i),[x,y]=R.spots[j];return`<button data-i="${i}" class="stone${j==63?' last':''}${did[l.id]?' done':''}${i==here?' now':''}${no?' shut':''}" style="left:${X(x)};top:${Y(y)}" ${i==here?'aria-current="true"':''} ${no?'aria-disabled="true"':''} aria-label="${no?T('Level {n}, locked',{n:l.n}):T('Level {n}, {s} of 3 stars',{n:l.n,s})+(did[l.id]?', '+T('done'):'')}">${i==here?`<span class="hero">${me}</span>`:''}<b>${l.n}</b>${no?PADLOCK:`<i>${[0,1,2].map(q=>starSvg(s>q)).join('')}</i>`}</button>`}).join('')+'<span class="sr" role="status" id="shutsay"></span></div>';
}
// A tap on a level that is still closed says which one comes first, next to that level and inside the screen
let hush=0;
function closed(b){
 const way=b.closest('.way'),text=before(+b.dataset.i),t=document.createElement('div'),under=b.getBoundingClientRect().top<110;
 way.querySelector('.tell')?.remove();b.classList.remove('no');void b.offsetWidth;b.classList.add('no');
 t.className=under?'tell under':'tell';t.setAttribute('aria-hidden','true');t.innerHTML=`<span>${text}</span>`;b.after(t);
 const half=t.offsetWidth/2+6;t.style.left=Math.max(half,Math.min(way.clientWidth-half,b.offsetLeft+b.offsetWidth/2))+'px';t.style.top=b.offsetTop+(under?b.offsetHeight:0)+'px';
 $('shutsay').textContent=text;clearTimeout(hush);hush=setTimeout(()=>t.remove(),2600);
}
// The levels of a world. Every theme is a card with a picture of what happens in it, and a tap on it opens its eight levels below it.
// The one you are in is open already.
function worlds(){
 $('tabs').innerHTML=WORLDS.map((w,k)=>`<button data-w="${k}" class="${k==tab?'on':''}" aria-pressed="${k==tab}"><svg viewBox="0 0 176 84" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${stage(k,CAST[k](),{W:176,H:84,back:46,sun:[24,20,9]})}</svg><b>${T(w.name)}</b>${count(LEVELS.filter(l=>l.w==k),'small')}</button>`).join('');
 const {parts}=WORLDS[tab],all=LEVELS.filter(l=>l.w==tab),here=L.w==tab&&hist.length>1&&!S().won?lv:LEVELS.findIndex(l=>l.w==tab&&!did[l.id]);
 $('list').className=tab==3?'road':'';if(tab==3)return road(all,here);fetchRoad();
 card[tab]??=here<0?0:LEVELS[here].n-1>>3;
 $('list').innerHTML=Array.from({length:all.length/8},(_,k)=>{const ls=all.slice(k*8,k*8+8),on=card[tab]==k,got=ls.reduce((n,l)=>n+best[l.id].length,0);
  return`<section><h2 class="${on?'on':''}"><button data-k="${k}" aria-expanded="${on}"><svg viewBox="0 8 320 132" aria-hidden="true">${scene(parts[k],tab)}</svg><span>${T(parts[k])}</span>${count(ls,'span')}<i style="width:${got/24*100}%"></i></button></h2><div ${on?'':'hidden'}><p>${T(PRACTISE[parts[k]])}</p><div class="lvls">`
   +ls.map(l=>{const i=LEVELS.indexOf(l),s=best[l.id].length;return`<button data-i="${i}" class="${did[l.id]?'done':''}${i==here?' now':''}" ${i==here?'aria-current="true"':''} aria-label="${T('Level {n}, {s} of 3 stars',{n:l.n,s})}${did[l.id]?', '+T('done'):''}">${i==here?`<svg class="hero" viewBox="0 -10 100 104" aria-hidden="true">${piece(player?.face||'R','me')}</svg>`:''}<b>${l.n}</b>${[0,1,2].map(z=>starSvg(s>z)).join('')}</button>`}).join('')+'</div></div></section>'}).join('');
}
// The road opens at the level where you are. From a level, every world starts at that level, also when it is far down.
const find=was=>{const back=was=='play'&&L.w==tab;if(tab==3||back&&L.n>8)$('list').querySelector(back?`[data-i="${lv}"]`:'.now')?.scrollIntoView({block:'center'})};
broad.addEventListener?.('change',()=>{if(now=='worlds'){worlds();if(tab==3)find()}});
// What you practise in each theme, in one line.
const PRACTISE={
 'First steps':'Learn how the pieces move and capture',
 'Mazes':'Find a safe way with one piece',
 'Golden keys':'Collect the keys in a good order',
 'Pawn adventures':'Reach the top and choose a new piece',
 'Capture them all':'Take every guard in the right order',
 'Changing piece':'Use the right piece at the right moment',
 'Bait':'Lure a guard away',
 'Blockers':'Close a line so that no guard can see you',
 'Escape the hunter':'Get away from a king who follows you',
 'Working together':'Let two pieces help each other',
 'The running king':'Be in the right place in time',
 'Checkmate':'Attack the king so that he can’t get away',
 'Lanterns and statues':'Clear the way for the light'};
$('art').insertAdjacentHTML('afterbegin',art());
$('tabs').onclick=e=>{const b=e.target.closest('button');if(b){tab=+b.dataset.w;worlds();$('tabs').querySelector('.on').focus({preventScroll:true});if(tab==3)find()}};
$('list').onclick=e=>{const b=e.target.closest('button');if(!b)return;
 if(b.dataset.go){const behavior=matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth';return b.dataset.go=='top'?scrollTo({top:0,behavior}):$('list').querySelector(`[data-i="${b.dataset.go}"]`).scrollIntoView({block:'center',behavior})}
 if(b.getAttribute('aria-disabled'))return closed(b);
 if(b.dataset.k){ // the card stays under the finger, also when one above it closes, and a double tap opens it once
  if(twice.b==b&&e.timeStamp-twice.t<400)return;twice={b,t:e.timeStamp};
  const y=b.getBoundingClientRect().top,k=+b.dataset.k;card[tab]=card[tab]==k?-1:k;
  $('list').querySelectorAll('section').forEach((x,i)=>{const on=i==card[tab];x.firstElementChild.className=on?'on':'';x.lastElementChild.hidden=!on;b.closest('section')==x&&b.setAttribute('aria-expanded',on);on||x.querySelector('[data-k]').setAttribute('aria-expanded',false)});
  scrollBy(0,b.getBoundingClientRect().top-y);if(card[tab]==k)b.closest('section').lastElementChild.scrollIntoView({block:'nearest'});return}
 const i=+b.dataset.i;if(i!=lv||S().won||S().lost||hist.length<2)begin(i);view('play')};

// Players: who is playing, new players, names and goodbyes
const FACES=['R','N','B','Q','P','K'];
const many=n=>T(n==1||!n&&lang=='fr'?'{n} star':'{n} stars',{n});
const face=(p,skin='me')=>`<svg class="face" viewBox="8 -10 84 104" aria-hidden="true">${piece(p.face,skin)}</svg>`;
const keep=()=>{write('ca-players',JSON.stringify(players));write('ca-player',player?.id||'')};
let editing=null,chosen='R',sure=0; // editing: a player, 'new', or null for the list
function lobby(){
 if(!players.length&&!editing)editing='new';
 const e=editing&&editing!='new'?editing:null;
 $('plist').hidden=!!editing;$('pform').hidden=!editing;
 $('ptitle').textContent=T(e?'Change your profile':editing?'New player':'Who is playing?');
 $('plist').innerHTML=players.map(p=>`<div><button class="pl ${p==player?'on':''}" data-p="${esc(p.id)}">${face(p)}<b>${esc(p.name)}</b><small>${many(LEVELS.reduce((n,l)=>n+starsOf(l,p).length,0))}</small></button><button class="ed" data-e="${esc(p.id)}" aria-label="${T('Change {name}',{name:esc(p.name)})}">${T('Change')}</button></div>`).join('')+`<div><button class="pl" data-p="new"><i aria-hidden="true">+</i><b>${T('New player')}</b></button></div>`;
 $('faces').innerHTML=FACES.map(f=>`<button type="button" data-f="${f}" class="${f==chosen?'on':''}" aria-pressed="${f==chosen}" aria-label="${cap(name(f))}">${face({face:f})}</button>`).join('');
 $('pgone').hidden=!e;$('pgone').textContent=T(sure?'Yes, remove this player and all stars':'Remove player');$('pgone').classList.toggle('sure',sure);
 $('psave').textContent=T(e?'Save':'Start playing');
}
function edit(p){editing=p;sure=0;chosen=p&&p!='new'?p.face:FACES[players.length%6];$('pname').value=p&&p!='new'?p.name:'';$('perr').textContent='';lobby();if(p)$('pname').focus()}
// Load everything that belongs to a player. Runs on start and on every change of player.
function enter(p,saved=json(mine('game',p),null)){
 player=p;keep();loadBest();fails={};card={};plan=null;guided=false;$('zones').checked=true;
 const ok=resume(saved);if(!ok)restart(0);return ok}
$('plist').onclick=e=>{const b=e.target.closest('button');if(!b)return;
 if(b.dataset.e)return edit(players.find(p=>p.id==b.dataset.e));
 if(b.dataset.p=='new')return edit('new');
 enter(players.find(p=>p.id==b.dataset.p));view('home')};
$('faces').onclick=e=>{const b=e.target.closest('button');if(!b)return;chosen=b.dataset.f;lobby();$('faces').querySelector('.on').focus()};
$('pform').onsubmit=e=>{e.preventDefault();
 const n=$('pname').value.trim().replace(/\s+/g,' '),old=editing!='new'&&editing,taken=players.some(p=>p!=old&&p.name.toLowerCase()==n.toLowerCase());
 $('perr').textContent=!n||taken?T(!n?'Type your name first.':'Somebody already has this name. Choose another one.'):'';if(!n||taken)return $('pname').focus();
 if(old){old.name=n;old.face=chosen;keep();edit(null);return $('ptitle').focus()}
 const p={id:Date.now().toString(36)+Math.random().toString(36).slice(2,6),name:n,face:chosen};
 // Stars from before there were players go to the first one.
 if(!players.length)for(const l of LEVELS){for(const k of['stars-','seen-']){const v=read('ca-'+k+l.id);if(v){write(mine(k+l.id,p),v);wipe('ca-'+k+l.id)}}}
 if(!players.length)for(const[a,b]of[['ca-tutorial','seen-guarded-passage'],['ca-game','game']]){const v=read(a);if(v){write(mine(b,p),v);wipe(a)}}
 players.push(p);editing=null;enter(p);home();$('start').onclick()}; // the button says “Start playing”
$('pgone').onclick=()=>{if(!sure||Date.now()-sure<700){sure=sure||Date.now();return lobby()} // the second tap of a double tap is not a yes
 const p=editing;for(const l of LEVELS){wipe(mine('stars-'+l.id,p));wipe(mine('seen-'+l.id,p))}wipe(mine('game',p));
 players=players.filter(x=>x!=p);if(player==p){player=null;loadBest();restart(0)}keep();edit(null);$('ptitle').focus()};
$('pback').onclick=()=>{if(editing&&players.length){edit(null);$('ptitle').focus()}else view('home')};
$('who').onclick=()=>{edit(null);view('players')};

// The same game in another tab: take over its players and stars, so neither tab overwrites the other.
addEventListener('storage',e=>{
 if(e.key=='ca-players'){const l=json('ca-players',[]);if(!Array.isArray(l))return;players=real(l);player=player&&players.find(p=>p.id==player.id)||null;if(editing&&editing!='new')editing=players.find(p=>p.id==editing.id)||null;if(!player&&!['home','rules','grown'].includes(now))show('players')}
 if(e.key&&player&&e.key.startsWith(mine('stars-')))loadBest();
 if(now=='home')home();if(now=='worlds')worlds();if(now=='players'&&!editing)lobby();if(now=='scores')scores()});

// Scoreboard: most stars first, then most levels. Equal scores share a place.
function scores(){
 const all=LEVELS.length,rows=players.map(p=>{const s=LEVELS.map(l=>starsOf(l,p));return{p,done:LEVELS.filter(l=>doneOf(l,p)).length,stars:s.flat().length}}).sort((a,b)=>b.stars-a.stars||b.done-a.done||a.p.name.localeCompare(b.p.name));
 $('table').innerHTML=rows.map((x,i)=>{const place=rows.findIndex(y=>y.stars==x.stars&&y.done==x.done)+1;
  return`<li class="${x.p==player?'on':''}"><big>${place}</big>${face(x.p)}<div><b>${esc(x.p.name)}</b><span class="line" aria-hidden="true"><i style="width:${x.stars/all/3*100}%"></i></span></div><p><b>${x.done}</b> ${T('of {n} levels',{n:all})}</p><p>${starSvg(1)} <b>${x.stars}</b> ${T('of {n} stars',{n:all*3})}</p></li>`}).join('')}

// Rules page: each picture is a small position drawn from the same engine as the levels.
const OPEN=(w,h)=>Array(h).fill('.'.repeat(w));
function frame(o,text=''){
 const D={map:o.map,exit:o.exit||[-9,-9],pushers:['R','Q'],captured:'statue',promotion:!!o.promo,stars:[],cages:o.cages||[],enemies:o.foes||[],pals:o.pals,lamps:o.lamps,look:o.look,pins:o.pins,available:[],goal:o.goal,start:{type:o.me?.[0]||'R',at:o.me?.[1]||[-9,-9]}};
 const g={...newGame(D),statues:o.stone||[],pawnMoved:!!o.moved},h=o.map.length,w=o.map[0].length,z=new Map;
 const lit=g.lamps.flatMap(l=>lightOf(D,g,l));if(o.zone)g.enemies.forEach(e=>attacksOf(D,g,e).forEach(q=>z.set(q+'',q)));
 const all=[...g.cages.map(x=>[x,'caged']),...g.enemies.map(x=>[x,o.orange?'orange':'foe']),...g.statues.map(x=>[x,'stone']),...g.lamps.map(x=>[x,'lamp']),...g.pals.map(x=>[x,SKINOF[x.k]]),...(o.me?[[{t:o.me[0],at:o.me[1]},'me']]:[])].sort((a,b)=>a[0].at[0]-b[0].at[0]);
 const pad=(q,c)=>`<rect ${at(q)} x="9" y="9" width="82" height="82" rx="16" fill="${c}" fill-opacity=".7" stroke="#fff" stroke-width="4"/>`;
 return`<figure><svg viewBox="-8 -24 ${w*100+16} ${h*100+34}" aria-hidden="true">${scenery(D)}
 ${lit.map(q=>`<rect ${at(q)} width="100" height="100" fill="#ffd83d" opacity=".5"/>`).join('')}${[...z.values()].map(q=>`<g ${at(q)}>${STRIPES}</g>`).join('')}
 ${o.dots?`<path d="M${o.dots.map(q=>`${X(q)+50} ${Y(q)+60}`).join('L')}" fill="none" stroke="#7a1a10" stroke-width="8" stroke-linecap="round" stroke-dasharray="1 17"/>`:''}
 ${(o.keys||[]).map(q=>`<g ${at(q)}>${KEY}</g>`).join('')}${o.lock||o.hole?`<g ${at(o.exit)}>${o.lock?LOCK(o.lock):KEYHOLE}</g>`:''}
 ${o.show&&o.me?moves(D,g).map(m=>pad(m.to,m.watchers.length?'#ff9a86':m.kind=='move'?'#5b95ff':'#ffc93c')).join(''):''}
 ${all.map(([x,k])=>`<g ${at(x.at)}>${k=='lamp'?lampArt(x.t):k=='caged'?CAGED(x.t):piece(x.t,k)+(x.shy?sweat:'')+(k=='me'&&!x.k&&o.held?HELD:'')}</g>`).join('')}
 ${o.dash?pad(o.dash[1],'#5b95ff')+DASH(...o.dash):''}${o.arrow?`<path d="M${X(o.arrow[0])+50} ${Y(o.arrow[0])+50}L${X(o.arrow[1])+50} ${Y(o.arrow[1])+50}" stroke="#2456b8" stroke-width="10" stroke-linecap="round" marker-end="url(#ar)"/>`:''}</svg>${text?`<figcaption>${T(text)}</figcaption>`:''}</figure>`}
const MOVE={
 P:'Steps one tile up, or two on its first move. It captures only diagonally upwards, never straight ahead.',
 R:'Slides any distance along rows and columns. Hedges and pieces stop it.',
 N:'Jumps two tiles and one to the side. It is the only piece that goes over hedges and other pieces.',
 B:'Slides any distance diagonally, so it always stays on the same tile colour.',
 Q:'Slides like a rook and a bishop together. A pawn at the top can become one too.',
 K:'Steps one tile in any direction.'};
let shown='P';
function pickPiece(t){shown=t;const pawn=t=='P';
 $('pick').innerHTML=Object.keys(MOVE).map(k=>`<button data-t="${k}" class="${k==t?'on':''}" aria-pressed="${k==t}"><svg viewBox="8 -10 84 104" aria-hidden="true">${piece(k,'me')}</svg>${cap(name(k))}</button>`).join('');
 $('ptext').textContent=T(MOVE[t]);
 $('pboard').innerHTML=frame({map:t=='N'?['.....','.###.','.#.#.','.###.','.....']:OPEN(5,5),me:[t,pawn?[3,2]:[2,2]],foes:pawn?[{t:'N',at:[2,3]}]:[],show:1})}
const RULES=[
['goal','How to win','<p>You are the blue piece. In most levels you win when you stop on the golden gate. If there is no gate, the level tells you what to do: capture every guard, catch the king or give checkmate.</p><p>You and the guards don’t take turns. Most guards stand still, and capture only when you stop where they can see you. So take your time: there is no clock and no move limit.</p>',
 ()=>frame({map:OPEN(3,2),me:['R',[1,0]],exit:[1,2],arrow:[[1,.3],[1,1.6]]},'Stop on the golden gate.')],
['moving','Pieces and moves','<p>Every piece moves as in chess. Blue tiles are where you can go, and gold tiles are captures, rescues or pushes. Pick a piece to see its moves.</p><div id="pick"></div><p id="ptext" aria-live="polite"></p>','<div class="fr" id="pboard"></div>'],
['watched','Danger tiles','<p>Guards can capture on striped tiles. Stop on one and you are captured, and you have to try again.</p><p>You may slide across them, as long as you don’t stop. Hedges, statues and other pieces block the view. Knights see over everything.</p><p>You can hide the stripes with “Show danger tiles”. There is a star for winning without them.</p>',
 ()=>frame({map:['.....','..#..','.....'],foes:[{t:'R',at:[0,2]},{t:'B',at:[2,0]}],zone:1},'The rook sees along the top row, but not past the hedge below it.')],
['capturing','Capturing','<p>Move onto a guard to capture it. But look first: a guard on a striped tile is protected by another guard. Capture it, and you are captured right back. So take its protector first.</p><p>Only a capture that wins the level is always safe.</p>',
 ()=>frame({map:OPEN(3,3),me:['P',[2,0]],foes:[{t:'R',at:[1,1]}],arrow:[[1.7,.3],[1.4,.6]]},'The pawn captures diagonally.')+frame({map:OPEN(3,3),me:['P',[1,1]]},'The red rook is gone.')],
['changing','Changing piece','<p>You begin every level as one piece. In some levels other pieces sit in cages. Move onto a cage to free the piece inside.</p><p>From then on you can become it: press its button next to the board. You stay on the same tile, and it doesn’t count as a move. Change back whenever you like.</p><p>Nobody else moves when you change. There is one exception: in checkmate levels your new piece can give check, and then red answers at once.</p>',
 ()=>frame({map:OPEN(3,2),me:['R',[1,2]],cages:[{t:'N',at:[1,0]}],arrow:[[1,1.6],[1,1]]},'Move onto the cage.')+frame({map:OPEN(3,2),me:['R',[1,0]]},'The knight is free.')+frame({map:OPEN(3,2),me:['N',[1,0]]},'Press Knight and you are one.')],
['promotion','Promotion','<p>A pawn only moves upwards. When it reaches the top row it can’t go any further, and it becomes another piece.</p><p>In most levels you choose which one. Often that is a queen, but look at the way to the gate first. The new piece takes the pawn’s place for the rest of the level. You can still change to your other pieces. A green, purple or second blue pawn can promote too, and you choose its new piece. If the queen’s button says “Promote a pawn”, the pawn always becomes a queen there.</p>',
 ()=>frame({map:OPEN(3,3),me:['P',[1,1]],moved:1,arrow:[[.75,1],[.35,1]]},'One step from the top row.')+frame({map:OPEN(3,3),me:['Q',[0,1]],show:1},'The pawn is now a queen.')],
['golden','Golden keys and the gate','<p>Land on a golden key to pick it up. Sliding over it is not enough. Blue partners can pick up keys too.</p><p>A locked gate opens when you have all the keys. The number on the lock shows how many you still need.</p><p>In levels with helpers, you carry a key from the start. Only the piece with that key can go through the gate: your helpers stay in the garden.</p><p>A golden star on the board opens nothing. It is extra, and counts for one of your three stars.</p>',
 ()=>frame({map:OPEN(3,2),me:['R',[1,0]],keys:[[1,2]],exit:[0,0],lock:1,arrow:[[1,.3],[1,1.6]]},'Stop on the key.')+frame({map:OPEN(3,2),me:['R',[1,0]],held:1,pals:[{k:'blue',t:'R',at:[1,2]}],exit:[0,0],hole:1},'Only the piece with the key can leave.')],
['green','Green pieces: bait','<p>Tap a green friend to choose it, then tap a tile. It moves like its chess piece but can’t capture.</p><p>Stop it where a guard can see it, and that guard takes the bait. It now stands on that tile and has left its post. If several guards can take it, the smallest one does: a pawn before a knight, then a bishop, a rook, a queen, and last the king. Red dashes show which one that is, even when the danger tiles are hidden.</p>',
 ()=>frame({look:3,map:OPEN(3,3),foes:[{t:'R',at:[0,0]}],pals:[{k:'green',t:'N',at:[2,2]}],zone:1,dash:[[0,0],[1,0]]},'The rook guards the top row.')+frame({look:3,map:OPEN(3,3),foes:[{t:'R',at:[1,0]}],zone:1},'It took the bait, and the top row is free.')],
['purple','Purple pieces: blockers','<p>Purple friends can’t capture and can’t be captured. They block every line, for guards, for you and for light.</p><p>The number shows how many moves they have left.</p>',
 ()=>frame({look:3,map:OPEN(4,2),foes:[{t:'R',at:[0,0]}],pals:[{k:'purple',t:'R',at:[1,1]}],zone:1},'The rook sees the whole row.')+frame({look:3,map:OPEN(4,2),foes:[{t:'R',at:[0,0]}],pals:[{k:'purple',t:'R',at:[0,1]}],zone:1},'Not past purple.')],
['hunter','The hunter','<p>In some levels a red king hunts you. After each of your moves he takes one step towards you. The arrow shows exactly which tile that is.</p><p>If your move closes that tile or attacks it, he waits. If you attack him, he still takes the arrow’s step if that tile is safe. If it isn’t, he runs to the first safe tile, clockwise from the top. He also likes green bait: if he can take it, that is his step.</p><p>With a mouse you can point at a tile to see what he will do after that move.</p><p>He can’t jump hedges and he never steps onto a tile you attack. So a rook can keep him behind a line, and a knight can leave him behind a hedge.</p>',
 ()=>frame({map:OPEN(4,3),foes:[{t:'K',at:[0,0]}],me:['R',[2,2]],arrow:[[0,0],[1,1]]},'He comes closer.')+frame({map:OPEN(4,3),foes:[{t:'K',at:[0,0]}],me:['R',[1,3]]},'He can’t cross the row your rook attacks.')],
['partners','Blue partners','<p>In some levels you have blue partners. Each turn you move one blue piece. Tap a piece to choose it.</p><p>A partner moves and captures like you, and it can pick up keys. It can’t change piece, open a cage or go through the gate.</p><p>Keep all blue pieces off the danger tiles. If a guard captures one, you lose, even if another blue piece protects it. Only a king never takes a protected piece.</p>',
 ()=>frame({map:OPEN(3,3),me:['R',[2,0]],held:1,pals:[{k:'blue',t:'N',at:[2,2]}],foes:[{t:'R',at:[0,1]}],exit:[0,0],hole:1,arrow:[[1.7,1.9],[.45,1.2]]},'The knight clears the way for you.')],
['patrols','Patrols and the king','<p>Some guards walk along a dotted line, one tile for each move you make. What they watch moves with them. Only what they see at the moment you land counts. If a piece stands in their way, they wait. If they take bait, they stop walking.</p><p>The arrow shows their next step. A frame of dots marks tiles that are safe now but watched after that step.</p><p>In some levels the red king runs for his tower. Capture him before he gets there, or you lose.</p>',
 ()=>frame({map:['.....','.....','.....'],foes:[{t:'R',at:[1,0]}],dots:[[1,0],[1,1],[1,2],[1,3]],zone:1},'Before your move.')+frame({map:['.....','.....','.....'],foes:[{t:'R',at:[1,1]}],dots:[[1,0],[1,1],[1,2],[1,3]],zone:1},'After it, another column is watched.')],
['palace','Check and checkmate','<p><b>Check:</b> you attack the king. He answers at once: he takes the first safe tile, clockwise from the top. If he has none, the smallest guard that can help captures your piece or moves in between.</p><p><b>Checkmate:</b> you attack the king and nothing helps him. You win.</p><p>The king can’t capture a piece that another blue piece protects. So a protected queen can stand right next to him. Two kings never stand next to each other.</p><p><b>Pins:</b> a guard can’t capture you if that would open the way to its own king.</p><p>When there is no check, guards walk and take bait as usual. After a check only that answer is played, and a walking guard skips its step.</p>',
 ()=>frame({look:5,map:OPEN(4,3),foes:[{t:'K',at:[0,3]}],pals:[{k:'blue',t:'R',at:[1,0]}],me:['R',[0,0]]},'Checkmate with two rooks.')],
['lanterns','Lanterns','<p>A lantern stands still and sees like the chess piece inside it. Every guard in its light disappears.</p><p>Statues, purple pieces and you yourself block the light. Clear the way, or lure a guard onto a glowing tile.</p>',
 ()=>frame({look:3,map:OPEN(4,2),lamps:[{t:'R',at:[0,0]}],stone:[{t:'P',at:[0,1]}],foes:[{t:'N',at:[0,3]}]},'The statue keeps the knight in the dark.')+frame({look:3,map:OPEN(4,2),lamps:[{t:'R',at:[0,0]}],stone:[{t:'P',at:[1,1]}]},'Statue gone, knight gone.')],
['statues','Red and orange guards','<p>Guards are red or orange. They move, watch and capture in the same way. You only see the difference when you capture one.</p><p>A red guard disappears. An orange guard turns into a statue on the tile you came from. That is why orange guards already have feet of stone.</p><p>A statue blocks the way and every view, for you as well, and it stops light. Nobody can capture it. Only a rook or a queen can move it: slide into it, and it goes one tile further, if that tile is free. So choose well where you attack from.</p><p>The light of a lantern makes an orange guard disappear without a statue. Some levels have statues from the start.</p>',
 ()=>frame({map:OPEN(3,3),me:['P',[2,0]],foes:[{t:'R',at:[1,1]}],orange:1,arrow:[[1.7,.3],[1.4,.6]]},'The pawn takes an orange rook.')+frame({map:OPEN(3,3),me:['P',[1,1]],stone:[{t:'R',at:[2,0]}]},'The rook is stone where the pawn stood.')+frame({map:OPEN(3,3),foes:[{t:'Q',at:[0,0]}],orange:1,stone:[{t:'R',at:[1,0]}],me:['R',[2,0]],zone:1},'Pushed up, it blocks the queen’s column.')],
['expert','Expert levels','<p>The last world is for players who like to think ahead. Its 64 levels mix everything you know, and they go from hard to very hard. There are always many moves to choose from, but few of them help, and their order matters.</p><p>The levels lie on one long road to the Red Castle. A level opens when you finish the one before it.</p><p>In every solution, each piece on your side moves at least four times. A long level is a row of smaller jobs: find out which one comes last, and what has to happen before it.</p><p>Take as many moves as you need: they never run out. Two of the stars are for a short solution. The line “Your moves” counts for you, and changing piece doesn’t count.</p><p>Stuck? “Show me a move” works in almost every position that can still be won. If it finds nothing, take back a few moves. The first star is for playing without it.</p>',
 ()=>frame({look:4,map:['.....','.#.#.','.....'],me:['Q',[2,2]],foes:[{t:'N',at:[0,0]}],exit:[0,4],show:1},'Many moves, but only a few help.')],
['stars','Stars and hints','<p>Finish a level and it is done. The three stars are extra.</p><p>The first star is for winning by yourself: no hints, danger tiles hidden and never captured. An explanation doesn’t count as a hint, and without guards there are no danger tiles to hide. The second is for something special, such as capturing nothing or picking up the golden star, or for a short solution. The third is always for a short solution.</p><p>All three can be earned in one attempt, but you don’t have to: stars you earn are kept. If you miss one, the list next to the board says so.</p><p>“Show me a move” points to the next step, towards every star still open in that attempt. In Expert it leads to a win, but not always to every star. Undo takes back a move and never costs a star.</p>',
 ()=>`<figure><svg viewBox="0 0 330 120" aria-hidden="true" style="background:none">${[0,1,2].map(i=>`<path transform="translate(${i*110+3} 6) scale(4.300)" d="M12 2l3 6.500 7 .8-5.200 4.800 1.500 7L12 17.500 5.700 21l1.500-7L2 9.300l7-.8z" fill="#ffc93c"/>`).join('')}</svg></figure>`],
['real','What is different in real chess','<p>The pieces move here as in real chess. But a real game is different:</p><p><b>Turns:</b> you and your opponent take turns. Your opponent chooses freely, and doesn’t have to take a piece that you offer.</p><p><b>Protecting:</b> if your opponent captures a piece that you protect, you capture back and play on. Here the first capture already ends the level.</p><p><b>The king:</b> nobody ever captures a king, and he may never step onto a square that is attacked. You win with checkmate.</p><p><b>Stalemate:</b> if a player can’t make any move and the king is not attacked, the game is a draw. Here red just waits.</p><p><b>Pawns:</b> they only take two steps from the row where they start the game.</p><p>There are no cages, hedges, keys, statues, lanterns or purple pieces.</p>',()=>''],
['privacy','Privacy','<p>Names, stars and games stay in this browser and are never sent to anyone. On a shared computer everyone can see the names, so a nickname is a good idea.</p><p>GitHub hosts the game and, like any web host, logs the internet addresses of visitors for security. The counter GoatCounter hears that the page was opened and that someone started a level. It uses the internet address and the type of browser to recognise a repeat visit, forgets them within eight hours and only keeps totals. There are no cookies and there is no advertising.</p>',()=>'']];
// Chess concepts page: [theme, what chess players call it, what you do in the game, what it is in chess].
const GUIDE=[
['First steps','How the pieces move',
 'Short lessons with the rook, knight, bishop, pawn and queen: moving, capturing and staying out of danger.',
 'The pieces move exactly as on a real chessboard.'],
['Mazes','Finding a route',
 'Bring one piece to the gate without stopping where a guard can capture.',
 'Bringing a piece to a better square in a few safe moves is called manoeuvring.'],
['Golden keys','Seeing the whole board',
 'Collect all the keys in an order that costs few moves.',
 'Players look at every square a piece can reach, even far away, before they choose a move.'],
['Pawn adventures','Promotion',
 'Walk the pawn to the top row and choose its new piece.',
 'A queen is usually best. When a knight, rook or bishop works better, that is called underpromotion.'],
['Capture them all','Protected or not',
 'Some guards protect each other. Take one that nobody protects, and look again.',
 'A piece that nobody protects is hanging: you can take it for free. Taking a protector first is called removing the defender.'],
['Changing piece','The strength of each piece',
 'Become the piece that can do the next job.',
 'A knight jumps, a rook needs open lines, a bishop stays on one colour. That tells you which piece you need.'],
['Bait','Sacrificing and luring',
 'Offer a green piece, and the guard that takes it leaves its post.',
 'Giving up a piece on purpose is a sacrifice. Luring a defender away from its job is called deflection. Luring a piece to a bad square is a decoy.'],
['Blockers','Closing a line',
 'Put a purple piece between the guard and you.',
 'Putting a piece in between is called interposing. It is also a way to get out of check. Cutting the line between two enemy pieces is called interference.'],
['Escape the hunter','Cutting off a king',
 'A red king follows you. Attack or close tiles so that he can’t come closer.',
 'A king may never step onto an attacked square. One rook can hold him behind a whole row.'],
['Working together','Teamwork',
 'Your blue pieces clear the way for each other. All of them have to stay safe.',
 'Pieces that work together well are coordinated. Moving one away to make room for another is called clearance.'],
['The running king','Tempo',
 'The king walks to his tower. Be in the right place at the right moment.',
 'One move is called a tempo. Players count moves to see who is first, and sometimes a waiting move is best.'],
['Checkmate','Checkmate',
 'Attack the king and take away every tile he can go to.',
 'Famous patterns are the back-rank mate, mate with two rooks, and mate with a protected queen.'],
['Lanterns and statues','Open lines',
 'Move what stands in the light, and the lantern does the rest.',
 'When one piece steps aside and the piece behind it attacks, that is a discovered attack.'],
['Everything together','Calculating ahead',
 'Expert levels mix everything. Each piece only helps at the right moment.',
 'Players think a few good moves through to the end. They also work back from the goal: what has to happen last?']];
function guide(){
 $('grown').innerHTML=`<div class="bar"><h1 tabindex="-1">${T('Chess concepts used in the game')}</h1><button id="gback">${T('Back')}</button></div><p>${T('Every theme in the game trains something that chess players know well. Here you see what it is called and where you meet it.')}</p><div class="cards">`
  +GUIDE.map(([p,name,play,chess],i)=>`<section><svg viewBox="0 0 320 140" aria-hidden="true">${scene(p,p=='Everything together'?3:i%3)}</svg><h2>${T(name)}</h2><p><b>${T('In the game')}${lang=='fr'?'\u00a0:':':'} ${T(p)}</b>${T(play)}</p><p><b>${T('In chess')}</b>${T(chess)}</p></section>`).join('')+'</div>';
 $('gback').onclick=()=>view('home')}
function rules(){
 $('rules').innerHTML=`<div class="bar"><h1 tabindex="-1">${T('Rules')}</h1><button id="rback">${T('Back')}</button></div><div class="toc">${RULES.map(x=>`<button data-to="r-${x[0]}">${T(x[1])}</button>`).join('')}</div>`
  +RULES.map(([id,t,txt,f])=>`<section class="rule" id="r-${id}"><div><h2>${T(t)}</h2>${txt.match(/[^]*?<\/p>|[^]+$/g).map(x=>x.startsWith('<p>')?`<p>${T(x.slice(3,-4))}</p>`:x).join('')}</div>${typeof f=='string'?f:`<div class="fr">${f()}</div>`}</section>`).join('')+`<div class="go" style="margin:12px 0 0"><button id="rplay" class="gold">${T('Play')}</button></div>`;
 pickPiece(shown);
 $('pick').onclick=e=>{const b=e.target.closest('button');if(b)pickPiece(b.dataset.t)};
 document.querySelector('.toc').onclick=e=>{const b=e.target.closest('button');if(b)$(b.dataset.to).scrollIntoView({block:'start'})};
 $('rback').onclick=()=>view(from);$('rplay').onclick=()=>{if(from=='play')return view('play');home();$('start').onclick()};
}
// Legend: one line for everything in this level, and nothing that isn't there.
function legend(){
 const s=S(),n=newGame(L),C=PAL[L.look||0],both=k=>[...n[k],...s[k]],on=!!$('zones').checked,red=both('enemies'),pal=k=>both('pals').find(p=>p.k==k),is=f=>red.find(f),goes=is(e=>e.patrol||e.route||e.hunt),team=n.pals.length,left=both('pals').find(p=>p.left!==undefined);
 const floor=x=>`<rect width="100" height="100" rx="12" fill="${C.f[0]}"/>${x}`,pad=(c,x='')=>floor(`<rect x="9" y="9" width="82" height="82" rx="16" fill="${c}" fill-opacity=".75" stroke="#fff" stroke-width="4"/>${x}`),orange=is(e=>hue(e)=='orange'),stone=both('statues').length||orange,
  gold=[red.length&&T('capture'),both('cages').length&&T('free'),stone&&T('push')].filter(Boolean);
 $('lines').innerHTML=[
  [1,piece(s.form,'me')+(keyed()?HELD:''),T(keyed()?'You: only you have the key to the gate.':'You: {piece}.',{piece:name(s.form,'blue',1)})],
  [pal('blue'),x=>piece(x.t,'me'),T(L.pals?.filter(x=>x.k=='blue').length>1?'Partners: they move and capture too.':'Partner: moves and captures too.')],
  [pal('green'),x=>piece(x.t,'green'),T('Green: bait to lure a guard away.')],
  [pal('purple'),x=>piece(x.t,'purple'),T('Purple: blocks every line.')],
  [is(e=>!e.hunt&&!e.route&&!e.shy&&e.t!='K'&&hue(e)=='red'),x=>piece(x.t,'foe'),T('Red guard: captures what it can see.')],
  [orange,x=>piece(x.t,'orange'),T('Orange guard: sees and captures like a red one. If you capture it, it becomes a statue on the tile you came from.')],
  [is(e=>e.hunt),piece('K','foe'),T('Red king: follows you, step by step.')],
  [is(e=>e.route),piece('K','foe'),T('Red king: catch him before his tower.')],
  [L.goal=='mate',piece('K','foe'),T('Red king: checkmate him to win.')],
  [is(e=>e.shy),x=>piece(x.t,'foe')+sweat,T('Guard with a sweat drop: runs when attacked.')],
  [team,RING+piece(s.form,'me'),T('Gold ring: the piece you move now.')],
  [team,RING2+(team?piece(n.pals[0].t,SKINOF[n.pals[0].k]):''),T('White ring: you can choose this one.')],
  [left,x=>BADGE(x.left||1,50,42,30),T('Number: moves this piece has left.')],
  [both('cages')[0],x=>CAGED(x.t),T('Cage: stop on it to free the piece.')],
  [both('lamps')[0],x=>lampArt(x.t),T('Lantern: its light removes guards.')],
  [both('lamps').length,floor('<rect width="100" height="100" rx="12" fill="#ffd83d" opacity=".5"/>'),T('Yellow tile: lantern light.')],
  [stone,piece('P','stone'),T('Statue: a rook or queen can push it.')],
  [both('gems').length&&!L.locked,GEM,T('Golden star: stop on it to take it.')],
  [L.locked,KEY,T('Golden key: stop on it to take it.')],
  [!L.goal&&!L.locked,GATE+(keyed()?KEYHOLE:''),T('Gate: get here to win.')],
  [!L.goal&&L.locked,GATE+LOCK(s.gems.length||n.gems.length),T('Locked gate: the number shows how many keys you still need.')],
  [L.goal=='king',TOWER,T('Tower: the king may not get here.')],
  [L.map.some(r=>r.includes('#')),hedge(C,0,true),T('Hedge: only a knight jumps over it.')],
  [1,pad('#5b95ff'),T('Blue tile: you can go here.')],
  [gold.length,pad('#ffc93c'),T('Gold tile: {list}.',{list:gold.join(', ').replace(/, ([^,]*)$/,` ${T('or')} $1`)})],
  [red.length&&on,floor(STRIPES),T('Striped tile: danger, a guard sees it.')],
  [red.length&&on,pad('#ff9a86',CROSS),T('Pink with a cross: don’t stop here.')],
  [goes&&(goes.patrol||goes.route),floor('<path d="M12 50H92" stroke="#7a1a10" stroke-width="10" stroke-linecap="round" stroke-dasharray="1 19"/>'),T('Dotted line: the path of this piece.')],
  [goes,floor('<path d="M18 50H64" stroke="#7a1a10" stroke-width="11" stroke-linecap="round" marker-end="url(#ar2)"/>'),T('Arrow: its next step.')],
  [goes&&on,floor(DOTS),T('Frame of dots: danger after that step.')],
  [pal('green'),floor('<path d="M16 78L84 24" stroke="#d8352a" stroke-width="8" stroke-dasharray="4 14" stroke-linecap="round"/>'),T('Red dashes: this guard will take the bait.')],
  [$('pads').querySelector('.snatch'),pad('#5b95ff',SNATCH(red[0]||{t:'R'})),T('Small guard in a circle: after this move it takes a green piece.')],
  [$('pads').querySelector('.nogate'),NOKEY,T('Grey tile with a key: only the piece with the key can go through the gate.')]
 ].filter(x=>x[0]).map(([x,art,t])=>`<li><svg viewBox="-4 -16 108 118" aria-hidden="true">${typeof art=='function'?art(x):art}</svg><span>${t.replace(/^[^:]+:/,'<b>$&</b>')}</span></li>`).join('')}
$('tolegend').onclick=()=>{if(busy)return;legend();const d=$('legend');d.showModal?d.showModal():d.setAttribute('open','');d.scrollTop=0};
const shut=()=>{const d=$('legend');if(d.open)d.close?d.close():d.removeAttribute('open')};
$('lclose').onclick=shut;
$('legend').onclick=e=>{const b=$('legend').getBoundingClientRect();if(e.target==$('legend')&&(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom))shut()};
// The fixed texts in index.html, remembered in English so the language can change at any time.
const FIXED=[];
{const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
 while(w.nextNode()){const n=w.currentNode,k=n.data.trim();if(/[a-z]/i.test(k)&&k!='Guarded Passage'&&!n.parentNode.closest('style,script,noscript,svg,#lead,#toworlds,#toscores,#learn,#togrown'))FIXED.push([n,k])}}
const LABELS=['levels','board','tabs','langs'].map(i=>[$(i),$(i).getAttribute('aria-label')]);
// The home screen keeps its shape when the language changes: every text there takes the room that the longest of the three needs.
const fit=text=>{const now=lang,all=Object.keys(LANGS).map(k=>{lang=k;return`<span ${k==now?'':'class="off" aria-hidden="true"'}>${text()}</span>`}).join('');lang=now;return all};
const STILL=['lead','toworlds','toscores','learn','togrown'].map(i=>[$(i),$(i).textContent]);
function speak(l){
 lang=l;document.documentElement.lang=l;
 for(const[n,k]of FIXED)n.data=T(k);
 for(const[e,k]of LABELS)e.setAttribute('aria-label',T(k));
 for(const[e,k]of STILL)e.innerHTML=`<span class="fit">${fit(()=>T(k))}</span>`;
 $('langs').innerHTML=Object.entries(LANGS).map(([k,n])=>`<button data-l="${k}" lang="${k}" class="${k==l?'on':''}" aria-pressed="${k==l}">${n}</button>`).join('');
 $('where').textContent=`${T(WORLDS[L.w].name)}${lang=='fr'?'\u00a0:':':'} ${T(L.name)}`;
 $('rules').innerHTML=$('grown').innerHTML=''; // built again when somebody opens them
}
$('langs').onclick=e=>{const b=e.target.closest('button');if(!b)return;write('ca-lang',b.dataset.l);note='';speak(b.dataset.l);draw();home();$('langs').querySelector('.on').focus()};

// Views follow the address (#worlds, #rules, #play), so the phone's Back button moves between them.
const VIEWS=['home','worlds','rules','grown','play','players','scores'];
let now='home',from='home';
// Counts visits, and visits where somebody plays, on the public site only. No names, no cookies, no code from elsewhere.
const told=new Set;
function tally(what,event){if(told.has(what)||location.hostname!='netognos.github.io'||navigator.webdriver)return;told.add(what);
 new Image().src=`https://guarded-passage.goatcounter.com/count?p=${encodeURIComponent(what)}&e=${!!event}&rnd=${Math.random().toString(36).slice(2)}`}
tally('/');
function show(v){const was=now;shut();if(v=='rules'?now!='rules'&&now!='worlds':v=='worlds'&&(now=='home'||now=='play'))from=now;if(!player&&['worlds','play','scores'].includes(v))v='players';now=v;for(const x of VIEWS)$(x).hidden=x!=v;if(v!='play'&&asking){forget();draw()}if(!$(v).innerHTML)(v=='rules'?rules:guide)();if(v=='play')tally('play',true);if(v=='home')home();if(v=='worlds'){if(was=='play'){tab=L.w;card[tab]=L.n-1>>3}worlds()}if(v=='players')lobby();if(v=='scores')scores();up(was);setTimeout(online)}
// A phone can bring back a page from days ago out of its memory, without asking the site. So the game asks which version is online: when it starts, when
// somebody comes back to it, and on a new page, at most once in five minutes. If there is a newer one, the page opens again. A level in progress is kept.
let newer='',lastAsked=0,leaving=false;
function renew(){
 if(leaving||location.search.includes(newer)||document.activeElement==$('pname'))return; // never twice, and not while somebody types a name
 if(busy)return void setTimeout(renew,200);
 leaving=true;location.replace(location.pathname+'?v='+newer+location.hash);
}
function online(){
 if(newer)return renew();
 if(!version||document.hidden||Math.abs(Date.now()-lastAsked)<3e5)return;lastAsked=Date.now();
 fetch('version.txt',{cache:'no-store'}).then(r=>r.ok?r.text():'').then(t=>{if(/^\d{8}-\d+\s*$/.test(t)&&age(t.trim())>age(VERSION)){newer=t.trim();renew()}}).catch(()=>{});
}
document.addEventListener('visibilitychange',online);addEventListener('pageshow',online);
const up=was=>{scrollTo(0,0);if(now=='worlds'&&(was=='play'||tab==3))find(was)};
const title=v=>$(v).querySelector('h1').focus({preventScroll:true});
function view(v){if(busy)return void setTimeout(view,120,v);const was=now;show(v);v=now;try{if(location.hash!='#'+v)location.hash=v}catch{}title(v);up(was)}
const asked=()=>{const v=location.hash.slice(1)||'home';return VIEWS.includes(v)?v:'home'};
addEventListener('hashchange',function f(){if(busy)return void setTimeout(f,120);if(asked()==now)return;show(asked());title(now)});
$('explain').onclick=()=>restart(lv,'all');
$('toworlds').onclick=$('toworlds2').onclick=()=>view('worlds');$('wback').onclick=()=>view(from);
$('topriv').onclick=()=>{view('rules');$('r-privacy').scrollIntoView()};$('toscores').onclick=()=>view('scores');$('sback').onclick=()=>view('home');
$('togrown').onclick=()=>view('grown');$('learn').onclick=$('torules').onclick=()=>view('rules');$('tohome').onclick=()=>view('home');
// The level in progress survives a refresh. A save only counts if that level hasn't changed since.
const sign=i=>JSON.stringify([LEVELS[i].id,LEVELS[i].map,LEVELS[i].enemies,LEVELS[i].pals,LEVELS[i].exit,LEVELS[i].gems,LEVELS[i].cages]);
// The save keeps the last hundred positions, so long games of a whole class still fit.
const state=()=>({player:player?.id,hist:guided?hist:hist.slice(-100),lv,peeked,caught,helped,free,fails,guided,step,stepAt,zones:$('zones').checked,sign:sign(lv)});
const save=()=>{if(player)write(mine('game'),JSON.stringify(state()))};
const hot=window.claude?.hot;hot?.snapshot?.(()=>({...state(),now,from}));
function resume(d){
 // What is in a save ends up in the page. Real positions hold no HTML signs and are never longer than 900 characters.
 if(!Array.isArray(d?.hist)||d.hist.some(s=>{const t=JSON.stringify(s)||'';return t.length>3000||/[<>&\\]/.test(t)}))return false;
 // Saves from when Expert levels had a number of moves: that number was part of the sign, and running out of moves ended the level.
 if(d?.sign&&d.hist)try{d={...d,sign:JSON.stringify(JSON.parse(d.sign).slice(0,7)),hist:d.hist.map(({lost,...s})=>lost&&!lost.out?{...s,lost}:s)}}catch{}
 // Levels can move to another place in the list, so look for the one with the same name and board.
 if(d?.hist?.length&&LEVELS[d.lv]&&d.sign!=sign(d.lv)){const i=LEVELS.findIndex((l,i)=>sign(i)==d.sign);if(i<0)return false;d={...d,lv:i}}
 if(!d?.hist?.length||!LEVELS[d.lv])return false;
 try{load(d.lv);({hist,peeked,caught,helped}=d);fails=d.fails||{};free=d.free||0;step=d.step||0;stepAt=d.stepAt||[];began={};guided=d.guided=='all'||d.guided&&d.zones===undefined?'all':!!d.guided;if(guided){STEPS=stepsOf(lv,guided=='all');if(!STEPS[step])guided=false}$('zones').checked=d.zones!==false;draw();return true}
 catch{fails={};guided=false;return false}}
const start=d=>{
 window.gameRuns=true;$('old')?.remove(); // the message of old.js
 speak(lang);
 const live=!!player&&d?.player==player.id&&resume(d);
 ready=true;
 let ok=live;if(!live){if(player)ok=enter(player);else restart(0)}
 // A refresh in the middle of a level returns to it; otherwise start at the address, or at home.
 const v=live&&d.now||asked();show(v=='play'&&!ok?'home':v);if(live&&d.from)from=d.from;};
hot?.ready?hot.ready(start):start(hot?.data);
}
