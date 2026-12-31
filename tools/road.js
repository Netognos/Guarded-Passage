// Draws the road of Expert: 64 levels on one long road up the mountain, to the Red Castle.
// The game doesn't use this file, because the drawing is far too heavy for the graphics chip of a phone: it froze one completely.
// tools/draw-road.py turns it into the pictures in art/, and game.js only knows where each level lies on them.
const ROAD=piece=>{
const n1=v=>Math.round(v*10)/10,TAU=Math.PI*2;
// "Chance" that gives the same mountain every time
const dice=(a,b=0)=>{const x=Math.sin(a*127.1+b*311.7+7.3)*43758.5453;return x-Math.floor(x)};

function belt(pegs){
 const P=[],ends=[];let len=0;
 const add=(x,y)=>{const q=P[P.length-1];if(q){const d=Math.hypot(x-q.x,y-q.y);if(d<.05)return;len+=d}P.push({x,y,s:len})};
 const line=(a,b)=>{const n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/4);for(let i=0;i<=n;i++)add(a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n)};
 const tie=(p,q)=>{const sp=p.r?p.s:q.s||1,sq=q.r?q.s:sp,dx=q.x-p.x,dy=q.y-p.y,R=Math.hypot(dx,dy),c=(p.r-sp*sq*q.r)/R,w=-sp*Math.sqrt(1-c*c),ux=dx/R,uy=dy/R,mx=c*ux-w*uy,my=c*uy+w*ux,k=sp*sq;
  return{a:[p.x+p.r*mx,p.y+p.r*my],b:[q.x+k*q.r*mx,q.y+k*q.r*my],out:Math.atan2(my,mx),into:Math.atan2(k*my,k*mx)}};
 let into=0;
 pegs.forEach((p,i)=>{const t=pegs[i+1]&&tie(p,pegs[i+1]),turn=(to,from)=>((to-from)*p.s%TAU+TAU)%TAU;
  if(i&&p.r){const all=t?turn(t.out,into):Math.PI,n=Math.ceil(all*p.r/4);ends[i]=len+p.r*turn(p.s>0?0:Math.PI,into);
   for(let k=0;k<=n;k++){const a=into+p.s*all*k/n;add(p.x+p.r*Math.cos(a),p.y+p.r*Math.sin(a))}}
  if(t){line(t.a,t.b);into=t.into}});
 const at=s=>{let a=0,b=P.length-1;s=Math.max(0,Math.min(len,s));while(b-a>1){const m=a+b>>1;P[m].s<=s?a=m:b=m}const p=P[a],q=P[b],k=(s-p.s)/(q.s-p.s||1),l=q.s-p.s||1;return{x:p.x+(q.x-p.x)*k,y:p.y+(q.y-p.y)*k,tx:(q.x-p.x)/l,ty:(q.y-p.y)/l}};
 return{len,at,ends}}

// ---- Things that stand along the road. Every drawing stands with its feet on 0,0.
const sh=(w,x=2)=>`<ellipse cx="${x}" cy="0" rx="${w}" ry="${n1(w*.24)}" fill="#08142a" opacity=".2"/>`;
const dark=(d,o=.14)=>`<path d="${d}" fill="#08142a" opacity="${o}"/>`;
const tree=(a,b,c,t='#8a5a2c')=>sh(19)+`<path d="M-4 1L-3 -24H3L5 1Z" fill="${t}"/><circle cx="-10" cy="-29" r="13" fill="${a}"/><circle cx="11" cy="-28" r="13" fill="${a}"/><circle cx="1" cy="-41" r="17" fill="${b}"/><circle cx="-8" cy="-32" r="11" fill="${b}"/><circle cx="-5" cy="-46" r="8" fill="${c}" opacity=".8"/>`;
const pine=(a,b,c,snow)=>sh(15)+`<path d="M-3 1V-12H3V1Z" fill="#6b4420"/><path d="M0 -40L19 -8H-19Z" fill="${a}"/><path d="M0 -54L15 -25H-15Z" fill="${b}"/><path d="M0 -68L11 -42H-11Z" fill="${c}"/>${dark('M0 -68L11 -42H5L15 -25H8L19 -8H0Z')}`+(snow?'<g fill="#fff"><path d="M0 -68L8 -49Q4 -52 1 -47Q-3 -52 -8 -49Z"/><path d="M-15 -25L-9 -36Q-8 -30 -3 -33Q0 -28 4 -33Q8 -30 9 -36L15 -25Q10 -28 7 -23Q3 -28 -1 -23Q-5 -28 -9 -23Q-12 -27 -15 -25Z"/><path d="M-19 -8L-13 -18Q-10 -12 -5 -15Q-1 -10 4 -15Q10 -12 13 -18L19 -8Q13 -11 9 -5Q4 -10 0 -5Q-5 -10 -9 -5Q-14 -10 -19 -8Z"/></g>':'');
const bush=(a,b,c,dot='')=>sh(21)+`<circle cx="-12" cy="-9" r="11" fill="${a}"/><circle cx="12" cy="-9" r="11" fill="${a}"/><circle cx="0" cy="-14" r="14" fill="${b}"/><circle cx="-6" cy="-19" r="7" fill="${c}" opacity=".75"/>${dot?`<g fill="${dot}"><circle cx="6" cy="-15" r="2.600"/><circle cx="-13" cy="-8" r="2.600"/><circle cx="14" cy="-7" r="2.600"/><circle cx="-2" cy="-7" r="2.600"/></g>`:''}`;
const flower=(x,y,z,c)=>`<g transform="translate(${x} ${y}) scale(${z})"><path d="M0 0Q-1 -8 0 -13" stroke="#3f8a4f" stroke-width="2.600" fill="none"/>${[0,1,2,3,4].map(i=>`<circle cx="${n1(Math.cos(i*1.257-1.57)*5)}" cy="${n1(Math.sin(i*1.257-1.57)*5-16)}" r="4.200" fill="${c}"/>`).join('')}<circle cy="-16" r="3.600" fill="#ffc93c"/></g>`;
const flowers=(a,b)=>flower(-9,1,.9,a)+flower(8,0,1.05,b)+flower(0,5,.95,a);
const rock=(a,b,c)=>sh(18)+`<path d="M-18 0L-14 -13L-3 -21L9 -17L18 0Z" fill="${a}"/><path d="M-14 -13L-3 -21L-1 -9L-9 0H-18Z" fill="${c}"/><path d="M9 -17L18 0H4L-1 -9Z" fill="${b}"/>`;
const flame=(z=1)=>`<g class="flame" transform="scale(${z})"><path d="M0 -20Q11 -9 6 -1Q0 5 -6 -1Q-11 -8 0 -20Z" fill="#ff8a1f"/><path d="M0 -12Q6 -5 3 0Q0 3 -3 0Q-6 -5 0 -12Z" fill="#ffe28a"/></g>`;
const torch=()=>sh(8)+`<circle cy="-42" r="22" fill="#ff9d2f" opacity=".25"/><path d="M0 0V-32" stroke="#3a1420" stroke-width="5" stroke-linecap="round"/><path d="M-8 -36H8L5 -27H-5Z" fill="#2a0e18"/><g transform="translate(0 -36)">${flame(1.05)}</g>`;
const CROWN='M-9 5V-5L-4 0L0 -8L4 0L9 -5V5Z';
const banner=()=>sh(8)+`<path d="M0 0V-62" stroke="#3a1420" stroke-width="4" stroke-linecap="round"/><circle cy="-64" r="4" fill="#ffc93c"/><path d="M1 -59H27V-22L20 -28L14 -20L8 -28L1 -22Z" fill="#d8352a"/><path d="M20 -59H27V-22L20 -28Z" fill="#97190f"/><path d="${CROWN}" transform="translate(13 -43) scale(.85)" fill="#ffc93c"/>`;
const tent=()=>sh(34)+`<path d="M-33 0L0 -46L33 0Z" fill="#d8352a"/><path d="M0 -46L33 0H15Z" fill="#97190f"/><path d="M-22 0L0 -46L-9 0Z" fill="#f6d9c4"/><path d="M-6 0L0 -30L7 0Z" fill="#3a0d18"/><path d="M0 -46V-57" stroke="#3a1420" stroke-width="3"/><path d="M0 -58L13 -54L0 -49Z" fill="#ffc93c"/>`;
const guard=(t,z=.56)=>`<g transform="translate(${n1(-50*z)} ${n1(-86*z)}) scale(${z})">${piece(t,'foe')}</g>`;
const cabin=()=>sh(44,4)+`<rect x="-32" y="-36" width="64" height="37" fill="#b77a42"/><path d="M-32 -27H32M-32 -18H32M-32 -9H32" stroke="#8a5628" stroke-width="2"/><path d="M14 -60h11v24h-11z" fill="#8f7f78"/><path d="M-43 -33L0 -70L43 -33Z" fill="#6b3d22"/>${dark('M0 -70L43 -33H29L0 -58Z',.25)}<path d="M-43 -33L0 -70L43 -33L38 -30L0 -62L-38 -30Z" fill="#8d5530"/><path d="M-9 1V-19a9 9 0 0 1 18 0V1Z" fill="#4a2c14"/><circle cx="5" cy="-9" r="1.600" fill="#ffc93c"/><g fill="#ffe28a" stroke="#4a2c14" stroke-width="2"><rect x="-27" y="-25" width="12" height="12" rx="2"/><rect x="15" y="-25" width="12" height="12" rx="2"/></g><g fill="#fff" opacity=".6"><circle cx="21" cy="-68" r="5"/><circle cx="27" cy="-77" r="6.500"/><circle cx="35" cy="-88" r="8"/></g>`;
const mill=()=>sh(26,4)+`<path d="M-19 1L-12 -66H12L19 1Z" fill="#fff6e0"/>${dark('M3 -66H12L19 1H7Z',.12)}<path d="M-16 -28H16" stroke="#e6d3ab" stroke-width="3"/><path d="M-15 -64Q0 -92 15 -64Z" fill="#c8553d"/>${dark('M2 -85Q12 -78 15 -64H6Z',.18)}<path d="M-7 1V-15a7 7 0 0 1 14 0V1Z" fill="#7a4a22"/><rect x="-4" y="-50" width="8" height="10" rx="4" fill="#5d7fa8"/><g transform="translate(0 -70)"><g class="sails">${[18,108,198,288].map(a=>`<g transform="rotate(${a})"><path d="M0 0V-55" stroke="#7a4a22" stroke-width="3.500"/><path d="M1 -14H14V-53H1Z" fill="#fffaf0"/><path d="M1 -24H14M1 -34H14M1 -44H14M7.500 -14V-53" stroke="#d3b88b" stroke-width="1.500"/></g>`).join('')}</g><circle r="4.500" fill="#7a4a22"/></g>`;
const igloo=()=>sh(40,3)+`<path d="M-38 1Q-38 -46 0 -48Q38 -46 38 1Z" fill="#fff"/><path d="M0 -48Q38 -46 38 1H20Q22 -34 0 -48Z" fill="#cfe4f3"/><g fill="none" stroke="#b9d5e8" stroke-width="2"><path d="M-36 -14H36M-30 -30H30M-22 -14V1M22 -14V1M-10 -30V-14M12 -30V-14M-2 -47V-30"/></g><path d="M-17 1V-14Q-17 -28 -2 -28Q13 -28 13 -14V1Z" fill="#e4f1fa" stroke="#b9d5e8" stroke-width="2"/><path d="M-11 1V-12Q-11 -22 -2 -22Q7 -22 7 -12V1Z" fill="#2c4a72"/>`;
const snowman=()=>sh(16)+`<circle cy="-13" r="15" fill="#fff"/><path d="M4 -27a15 15 0 0 1 0 28q8 -14 0 -28z" fill="#cfe4f3"/><circle cy="-36" r="12" fill="#fff"/><path d="M3 -47a12 12 0 0 1 0 22q6 -11 0 -22z" fill="#cfe4f3"/><path d="M-11 -26Q0 -20 11 -26L11 -22Q0 -16 -11 -22Z" fill="#3f7df0"/><path d="M6 -22l7 12 -7 1z" fill="#2456b8"/><circle cx="-4" cy="-39" r="1.900" fill="#1c1030"/><circle cx="4" cy="-39" r="1.900" fill="#1c1030"/><path d="M0 -36L12 -33L0 -31Z" fill="#f2811d"/><path d="M-10 -46H10M-7 -47V-57H7V-47Z" fill="#24305c" stroke="#24305c" stroke-width="3" stroke-linejoin="round"/>`;
const ruin=()=>sh(40,4)+`<path d="M-34 1V-62H-24V-52H-14V-62H-4V-52H4L10 -44L14 -52L24 -36L30 -38L34 1Z" fill="#8f3a4c"/><path d="M14 -52L24 -36L30 -38L34 1H18Z" fill="#6d2537"/><path d="M-10 1V-20Q0 -34 10 -20V1Z" fill="#2a0a16"/><g fill="#7a2d3f"><rect x="-28" y="-40" width="12" height="6" rx="2"/><rect x="-12" y="-46" width="11" height="6" rx="2"/><rect x="12" y="-28" width="10" height="6" rx="2"/><rect x="-30" y="-20" width="10" height="6" rx="2"/></g><path d="M-34 -62H-24V-52H-14V-62H-4V-52H4" stroke="#b5566a" stroke-width="3" fill="none"/>`;
const mushroom=()=>sh(9)+`<path d="M-4 1Q-3 -8 -3 -12H4Q4 -6 5 1Z" fill="#fff1da"/><path d="M-13 -10Q-11 -26 0 -26Q12 -26 14 -10Q0 -5 -13 -10Z" fill="#f2811d"/><g fill="#fff"><circle cx="-5" cy="-17" r="2.600"/><circle cx="4" cy="-20" r="2.600"/><circle cx="8" cy="-13" r="2"/></g>`;
const log=()=>sh(23)+`<rect x="-22" y="-14" width="40" height="15" rx="7" fill="#8a5628"/><path d="M-16 -9H8M-12 -4H4" stroke="#6b4018" stroke-width="2" stroke-linecap="round"/><ellipse cx="17" cy="-6.500" rx="6" ry="7.500" fill="#e2b884"/><ellipse cx="17" cy="-6.500" rx="3" ry="4" fill="none" stroke="#b07f48" stroke-width="1.600"/>`;
const cottage=()=>sh(42,4)+`<rect x="-31" y="-36" width="62" height="37" fill="#fff3da"/>${dark('M16 -36H31V1H16Z',.1)}<path d="M15 -62h10v24h-10z" fill="#c8693f"/><path d="M-41 -34L0 -70L41 -34Z" fill="#2456b8"/><path d="M-41 -34L0 -70L8 -63L-24 -34Z" fill="#3f7df0"/><path d="M-8 1V-18a8 8 0 0 1 16 0V1Z" fill="#8a5628"/><g fill="#9fd8f2" stroke="#8a5628" stroke-width="2"><rect x="-26" y="-25" width="12" height="12" rx="2"/><rect x="14" y="-25" width="12" height="12" rx="2"/></g>`;
const puff=(o=.9)=>`<g fill="#fff" opacity="${o}"><circle cx="-22" cy="-8" r="13"/><circle cx="-4" cy="-17" r="18"/><circle cx="17" cy="-10" r="14"/><rect x="-34" y="-12" width="65" height="14" rx="7"/></g>`;
const sheep=()=>sh(17)+`<path d="M-8 0V-8M-3 0V-8M6 0V-8M11 0V-8" stroke="#3b3348" stroke-width="3.500" stroke-linecap="round"/><g fill="#fff"><circle cx="-9" cy="-14" r="8"/><circle cx="0" cy="-18" r="9"/><circle cx="9" cy="-14" r="8"/><circle cx="1" cy="-11" r="8"/></g><path d="M8 -24Q20 -26 20 -14Q18 -8 13 -9Q7 -12 8 -24Z" fill="#3b3348"/><circle cx="15" cy="-17" r="1.800" fill="#fff"/>`;
const goat=()=>sh(17)+`<path d="M-11 0V-12M-6 0V-12M6 0V-12M11 0V-12" stroke="#8b7f74" stroke-width="3.500" stroke-linecap="round"/><path d="M-15 -14Q-16 -26 -4 -25H8Q15 -27 15 -36L25 -30Q24 -24 19 -23Q17 -12 8 -11H-12Z" fill="#f3ece2"/><path d="M16 -35Q12 -46 5 -46Q12 -40 12 -34Z" fill="#8b7f74"/><circle cx="19" cy="-30" r="1.700" fill="#2b2430"/><path d="M20 -23l-1 7 -3 -6z" fill="#d8cdbf"/>`;
const camp=()=>sh(38)+`<path d="M-36 0L0 -48L36 0Z" fill="#3f7df0"/><path d="M0 -48L36 0H16Z" fill="#2456b8"/><path d="M-24 0L0 -48L-10 0Z" fill="#e8f1ff"/><path d="M-7 0L0 -31L8 0Z" fill="#14264f"/><path d="M0 -48V-60" stroke="#6b4420" stroke-width="3"/><path d="M0 -61L15 -56L0 -51Z" fill="#ffc93c"/>`;
const fire=()=>`<circle cy="-8" r="24" fill="#ffb13c" opacity=".25"/><path d="M-13 1L13 -5M-13 -5L13 1" stroke="#6b4420" stroke-width="5" stroke-linecap="round"/><g transform="translate(0 -5)">${flame(1.100)}</g>`;
const cave=()=>`<path d="M-34 1Q-40 -30 -22 -44Q-4 -56 14 -47Q38 -36 34 1Z" fill="#08142a" opacity=".28"/><path d="M-27 1Q-31 -25 -16 -36Q-2 -46 12 -38Q30 -28 27 1Z" fill="#160d22"/><g fill="#ffe28a"><ellipse cx="-7" cy="-18" rx="4" ry="5"/><ellipse cx="9" cy="-18" rx="4" ry="5"/></g><g fill="#160d22"><circle cx="-6" cy="-17" r="2"/><circle cx="8" cy="-17" r="2"/></g>`;
const gems=(a='#7fd6ff',b='#3f9fe0')=>sh(20)+`<path d="M-16 0L-21 -17L-14 -27L-6 -18L-7 0Z" fill="${a}"/><path d="M-14 -27L-6 -18L-7 0H-11Z" fill="${b}"/><path d="M-8 0L-9 -28L0 -41L9 -29L8 0Z" fill="${a}"/><path d="M0 -41L9 -29L8 0H1Z" fill="${b}"/><path d="M7 0L8 -15L15 -23L21 -14L17 0Z" fill="${a}"/><path d="M15 -23L21 -14L17 0H13Z" fill="${b}"/>`;
const mine=()=>sh(34)+`<path d="M-24 0V-34Q0 -50 24 -34V0Z" fill="#160d22"/><path d="M-25 1V-37M25 1V-37M-31 -38H31" stroke="#8a5628" stroke-width="8" stroke-linecap="round"/><path d="M-22 0L-8 -16M22 0L8 -16" stroke="#6d6677" stroke-width="3"/><path d="M-15 -18H15L11 -3H-11Z" fill="#8d8796"/><g fill="#ffc93c"><circle cx="-7" cy="-19" r="5"/><circle cx="2" cy="-22" r="6"/><circle cx="9" cy="-18" r="4.500"/></g><circle cx="-6" cy="-1" r="4" fill="#3b3348"/><circle cx="6" cy="-1" r="4" fill="#3b3348"/>`;
// Everything by name. It is drawn once, and the mountain uses it as often as it needs.
const THINGS={tree:()=>tree('#2f8a58','#43a56c','#8bd3a0'),oak:()=>tree('#3a7a2f','#4f9440','#86bf6c'),pine:()=>pine('#1f5c41','#28714f','#35875f'),pine2:()=>pine('#3f7f45','#54994f','#77b768'),snowpine:()=>pine('#2f6b66','#3a7f78','#4b958c',1),
 bush:()=>bush('#256c47','#2f8a58','#6cc08b','#ffb3c4'),redbush:()=>bush('#5a1526','#741d30','#b5485c','#ffb13c'),flowers:()=>flowers('#ff9fb8','#fff'),rock3:()=>rock('#a9c4da','#86a6c1','#fff'),rock4:()=>rock('#a79c8b','#857a6b','#cbc2b3'),
 gems:()=>gems(),rubies:()=>gems('#ff8a78','#d8352a'),guardR:()=>guard('R'),guardN:()=>guard('N'),guardP:()=>guard('P'),guardB:()=>guard('B'),torch,banner,tent,cabin,mill,igloo,snowman,ruin,mushroom,log,cottage,sheep,goat,camp,fire,cave,mine};
const defs=names=>`<defs>${Object.keys(names).map(k=>`<g id="r-${k}">${THINGS[k]()}</g>`).join('')}</defs>`;

// won: with blue flags and an open gate. top: the piece that stands on it.
function castle(won,top){
 const A='#cf4433',B='#ab2f2d',C='#7e1f2a',D='#571322';
 const teeth=(x,y,w,n,c=A,d=B)=>{const k=w/(n*2-1);let s='';for(let i=0;i<n;i++)s+=`<path d="M${n1(x+i*2*k)} ${y}h${n1(k)}v11h${n1(-k)}z" fill="${c}"/><path d="M${n1(x+i*2*k+k*.66)} ${y}h${n1(k*.34)}v11h${n1(-k*.34)}z" fill="${d}"/>`;return s};
 const bricks=(x,y,w,h,k)=>{let s='';for(let i=0;i<w*h/620;i++)s+=`<rect x="${n1(x+4+dice(k,i)*(w-20))}" y="${n1(y+8+Math.floor(dice(k,i+50)*(h-14)/9)*9)}" width="${n1(8+dice(k,i+90)*5)}" height="5" rx="1.500"/>`;return`<g fill="${C}" opacity=".42">${s}</g>`};
 const tower=(x,w,h,k,top)=>`<rect x="${x-w/2}" y="${-h}" width="${w}" height="${h}" fill="${A}"/><rect x="${n1(x-w/2)}" y="${-h}" width="${n1(w*.16)}" height="${h}" fill="#ff8a6e" opacity=".5"/><rect x="${n1(x+w*.2)}" y="${-h}" width="${n1(w*.3)}" height="${h}" fill="${B}"/>${bricks(x-w/2,-h,w,h,k)}`
  +(top=='roof'?`<rect x="${x-w/2-5}" y="${-h-4}" width="${w+10}" height="9" rx="3" fill="${C}"/><path d="M${x-w/2-8} ${-h-3}L${x} ${-h-w*1.25}L${x+w/2+8} ${-h-3}Z" fill="#4b1834"/><path d="M${x} ${-h-w*1.25}L${x+w/2+8} ${-h-3}H${x+w*.16}Z" fill="#320f28"/>${flag(x,-h-w*1.25)}`:`<rect x="${x-w/2-6}" y="${-h-8}" width="${w+12}" height="12" rx="3" fill="${C}"/>${teeth(x-w/2-6,-h-18,w+12,w>70?5:3)}`);
 const flag=(x,y)=>`<path d="M${x} ${y+3}V${y-24}" stroke="#2a0e18" stroke-width="3"/><g transform="translate(${x+1} ${y-24})"><path class="flag" d="M0 0Q9 -4 15 1T30 1V15Q22 19 15 15T0 14Z" fill="${won?'#3f7df0':'#ffc93c'}"/></g>`;
 const win=(x,y,z=1)=>`<g transform="translate(${x} ${y}) scale(${z})"><path d="M-6 9V-3Q0 -13 6 -3V9Z" fill="${D}"/><path d="M-4 8V-2Q0 -9 4 -2V8Z" fill="#ffd257"/><path d="M0 -7V8M-4 1H4" stroke="${D}" stroke-width="1.500"/></g>`;
 const cloth=x=>`<path d="M${x-10} -92H${x+10}V-46L${x} -54L${x-10} -46Z" fill="#ffc93c"/><path d="M${x-7} -92H${x+7}V-52L${x} -58L${x-7} -52Z" fill="${D}"/><path d="${CROWN}" transform="translate(${x} -73) scale(.7)" fill="#ffc93c"/>`;
 return`<ellipse cx="4" cy="2" rx="168" ry="20" fill="#08142a" opacity=".3"/>`
  +tower(-88,48,196,3,'roof')+tower(88,48,196,4,'roof')+tower(0,84,232,1)
  +`<g transform="translate(-39 -317) scale(.78)">${top}</g>`
  +win(0,-196,1.5)+win(-24,-166)+win(24,-166)+win(-88,-160,1.200)+win(88,-160,1.200)
  +`<rect x="-138" y="-104" width="276" height="104" fill="${A}"/><rect x="-138" y="-14" width="276" height="14" fill="${B}"/>${bricks(-138,-104,276,100,7)}<rect x="-142" y="-110" width="284" height="10" rx="3" fill="${C}"/>${teeth(-138,-121,276,12)}`
  +cloth(-74)+cloth(74)
  +`<g transform="translate(-157 -217) scale(.6)">${piece('R',won?'stone':'foe')}</g><g transform="translate(97 -217) scale(.6)">${piece('B',won?'stone':'foe')}</g>`
  +tower(-127,50,148,5)+tower(127,50,148,6)+win(-127,-104,1.200)+win(127,-104,1.200)+win(-127,-56)+win(127,-56)
  +tower(0,92,122,2)+`<path d="${CROWN}" transform="translate(0 -103) scale(1.35)" fill="#ffc93c"/><path d="M-33 0V-50Q0 -104 33 -50V0Z" fill="${D}"/><path d="M-26 0V-47Q0 -90 26 -47V0Z" fill="#2a0a16"/><path d="M-26 0V-30Q0 -70 26 -30V0Z" fill="#ffb13c" opacity=".55"/>`
  +(won?'':`<path d="M-17 -62V0M-6 -68V0M6 -68V0M17 -62V0M-26 -50H26M-26 -34H26M-26 -18H26" stroke="#120510" stroke-width="4.500" fill="none"/>`)}

const drawbridge=c=>{const{x,y,z}=c.door,h=c.last.y-y;return`<ellipse cx="${x}" cy="${y+3}" rx="${n1(176*z)}" ry="${n1(24*z)}" fill="#2a0a16" opacity=".55"/><path d="M${n1(x-30*z)} ${y}h${n1(60*z)}l${n1(8*z)} ${n1(h)}h${n1(-76*z)}z" fill="#8a5628"/>${[...Array(5)].map((_,i)=>`<path d="M${n1(x-(31+i*1.500)*z)} ${n1(y+5+i*h/5)}h${n1((62+i*3)*z)}" stroke="#5e3817" stroke-width="2.500"/>`).join('')}`};

// ---- The road itself
// A stretch of the road, from a to b, or a line beside it
const stretch=(c,a,b,off=0,step=9)=>{let d='';const n=Math.max(1,Math.ceil((b-a)/step));for(let i=0;i<=n;i++){const p=c.b.at(a+(b-a)*i/n);d+=(i?'L':'M')+n1(p.x-p.ty*off)+' '+n1(p.y+p.tx*off)}return d};
const stroke=(d,w,c,more='')=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" ${more}/>`;
// Paving: an edge, the road itself and three rows of stones
const pave=(c,a,b,[edge,fill,brick])=>{const m=stretch(c,a,b),k='stroke-linecap="butt" stroke-linejoin="round"';
 return stroke(m,54,edge,k)+stroke(m,45,fill,k)+[-13,0,13].map((o,i)=>stroke(stretch(c,a,b,o),8.500,brick,`stroke-linecap="round" stroke-dasharray="8 13" stroke-dashoffset="${i%2?10.5:0}"`)).join('')};
const bridge=(c,a,b)=>{const m=stretch(c,a,b,0,4);return stroke(m,64,'#08142a','opacity=".18"')+stroke(m,58,'#8a5628')+stroke(m,52,'#c98d52','stroke-dasharray="9 2.500"')+[-27,27].map(o=>stroke(stretch(c,a,b,o,4),6,'#6b4018','stroke-linecap="round"')).join('')};
// Puts things in the free places next to the road. Nothing stands on the road, on a level, on the sign or on something else.
function planter(c,keep=[]){
 const round=[],boxes=[],out=[],names={};
 for(let s=0;s<c.b.len;s+=10){const p=c.b.at(s);round.push([p.x,p.y,28])}
 c.spots.forEach((p,i)=>i<63?round.push([p.x,p.y,34],[p.x-13,p.y+38,11],[p.x+13,p.y+38,11]):round.push([p.x,p.y,50],[p.x,p.y+40,26]));
 const rows=[];round.forEach(q=>{for(let k=Math.floor((q[1]-q[2])/40);k<=Math.floor((q[1]+q[2])/40);k++)(rows[Math.max(0,k)]??=[]).push(q)});
 const near=(y0,y1,f)=>{for(let k=Math.max(0,Math.floor(y0/40));k<=Math.floor(y1/40);k++)if(rows[k]?.some(f))return true;return false};
 const hits=(x0,y0,x1,y1)=>near(y0,y1,([x,y,r])=>{const a=Math.max(x0-x,0,x-x1),b=Math.max(y0-y,0,y-y1);return a*a+b*b<r*r})||keep.some(k=>x0<k[2]&&x1>k[0]&&y0<k[3]&&y1>k[1]);
 const crowd=(x0,y0,x1,y1)=>boxes.some(b=>{const w=Math.min(x1,b[2])-Math.max(x0,b[0]),h=Math.min(y1,b[3])-Math.max(y0,b[1]);if(w<=0||h<=0)return false;
  return Math.abs(y1-b[3])<9&&w>2||w*h>.22*Math.min((x1-x0)*(y1-y0),(b[2]-b[0])*(b[3]-b[1]))});
 const fits=(x,y,w,h)=>{const q=[x-w/2,y-h,x+w/2,y+4];return!hits(...q)&&!crowd(...q)};
 const put=(name,x,y,z=1,flip=0,w=0,h=0)=>{names[name]=1;if(w)boxes.push([x-w/2,y-h,x+w/2,y+4]);out.push([y,`<use href="#r-${name}" transform="translate(${n1(x)} ${n1(y)}) scale(${flip?-n1(z*100)/100:n1(z*100)/100} ${n1(z*100)/100})"/>`])};
 return{fits,put,names,near,
  // Up to n of them, anywhere in one part of the mountain
  sow(name,w,h,n,inside,seed,lo=.8,hi=1.1){for(let i=0,k=0;k<n&&i<n*26;i++){const z=lo+dice(seed,i+.3)*(hi-lo),q=inside(dice(seed,i),dice(seed+9.7,i));if(q&&fits(q[0],q[1],w*z,h*z)){put(name,q[0],q[1],z,dice(seed,i+.7)>.5,w*z,h*z);k++}}},
  svg:()=>out.sort((a,b)=>a[0]-b[0]).map(o=>o[1]).join('')}}

// ---- The mountain
const wave=(x,k,a=1)=>a*(9*Math.sin(x*.021+k*1.9)+4*Math.sin(x*.053+k*2.300));
const ridge=(W,y,k,a=1)=>{let d=`M0 ${n1(y+wave(0,k,a))}`;for(let x=20;x<=W+19;x+=20)d+=`L${x} ${n1(y+wave(x,k,a))}`;return d};
// From the foot to the top: how high a part goes, its grass or snow, its rock, its paving and what stands there
const ZONES=[
 {upto:.27,g:'#98d674',l:'#abe08a',d:'#76b957',c:['#c79a68','#b1834f','#dcb585'],road:['#b98f52','#f4dfb0','#e3c68e'],things:[['tree',44,60,4],['flowers',28,24,5],['bush',44,30,3],['sheep',38,30,3]]},
 {upto:.5,g:'#5dab6a',l:'#6dbb79',d:'#458c55',c:['#a07d5e','#876548','#bb9a7b'],road:['#7a5730','#dab888','#c49c70'],things:[['pine',38,68,8],['mushroom',26,26,3],['oak',44,60,2]]},
 {upto:.68,g:'#c3bd92',l:'#d2cda6',d:'#a29b72',c:['#9b9187','#80766d','#b8afa5'],road:['#7d7163','#e6dcc9','#cbbfa9'],things:[['rock4',38,22,5],['pine2',38,68,4],['goat',40,46,2]]},
 {upto:.85,g:'#ecf5fb',l:'#fbfdff',d:'#c5dcec',c:['#8eabc6','#7291b0','#b0c7db'],road:['#8fb2cb','#ffffff','#d5e6f1'],things:[['snowpine',38,68,6],['snowman',32,60,1],['rock3',38,22,3]]},
 {upto:1.1,g:'#9a3446',l:'#ad4356',d:'#73212f',c:['#6b2132','#521726','#873044'],road:['#3d101d','#d9c1c0','#b99c9e'],things:[['torch',20,60,6],['banner',34,68,3],['guardR',40,50,1],['guardN',40,50,1],['guardP',40,50,2],['guardB',40,50,1],['redbush',44,30,3]]}];

// On a phone the drawing is 390 across, with four levels between two bends, and on a wide screen 1000, with seven or eight. Level 1 is at the bottom.
function mountain(wide){
 const W=wide?1000:390,r=wide?92:74,h=wide?262:184,rows=wide?9:16,y0=wide?230:212,z=wide?1.250:.98,cx=W/2;
 const ex=k=>wide?72+Math.max(0,k-2)*17:45+Math.max(0,k-9)*2.700,Y=k=>y0+k*h,start={x:wide?560:214,y:-30};
 const pegs=[{...start,r:0},{x:start.x-42,y:y0-r-54,r:42,s:1}];
 for(let k=0;k<=rows;k++)pegs.push({x:k%2?W-ex(k)-r:ex(k)+r,y:Y(k),r,s:k%2?1:-1});
 const odd=rows%2?-1:1,yt=Y(rows)+r+(wide?74:58),end={x:cx,y:yt+(wide?96:78)};
 pegs.push({x:cx-odd*46,y:yt,r:46,s:odd},{...end,r:0});
 const m=belt(pegs),H=Math.round(end.y+(wide?500:400)),up=p=>({x:p.x,y:H-p.y,tx:p.tx,ty:-p.ty});
 const b={len:m.len,ends:m.ends,at:s=>up(m.at(s))},ends=m.ends.slice(2,3+rows),s0=ends[0]+(wide?60:46),s1=ends[rows]+(wide?40:34),spots=[],along=i=>i>62?m.len:s0+(s1-s0)*i/62;
 for(let i=0;i<63;i++)spots.push(b.at(along(i)));
 const last={x:cx,y:H-yt-(wide?22:16)};spots.push({...last,tx:0,ty:-1});
 const c={W,H,wide,b,spots,ends,last,along,door:{x:cx,y:H-end.y,z},r,h,rows},T=k=>H-Y(k),zone=k=>ZONES.findIndex(q=>k/rows<q.upto);
 // A cliff in every bend: under the higher road and behind the lower one
 const cliffs=[];
 for(let k=0;k<=rows;k++){const side=k%2?-1:1,a=k?ends[k-1]:ends[0]-(wide?420:200),e=k<rows?ends[k+1]:ends[k]+(wide?330:150),low=[],high=[];
  for(let s=a;s<=e;s+=6){const q=b.at(s),f=Math.max(0,Math.min(1,(s-ends[k]+90)/180)),o=(wide?84:64)*(1-f)+(wide?46:43)*f,x=q.x+q.ty*o*-side,y=q.y-q.tx*o*-side;(s<ends[k]?low:high).push([Math.max(-4,Math.min(W+4,x)),y])}
  if(k==rows){const n=high.findIndex(q=>side>0?q[0]>W*(wide?.36:.44):q[0]<W*(wide?.64:.56)),q=high[n<0?high.length-1:n];if(n>=0)high.length=n;for(let i=1;i<=14;i++){const x=q[0]+((side>0?W+4:-4)-q[0])*i/14;high.push([x,q[1]+7*Math.sin(i*.9)+i*(wide?1.500:.4)])}}
  const o=side>0?W+6:-6;cliffs.push({k,side,low,high,pts:[...low,...high],o,z:zone(Math.min(rows,k)),zl:zone(Math.max(0,k-1))})}
 const inside=(x,y,p)=>{let on=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const[a,q]=p[i],[d,t]=p[j];if(q>y!=t>y&&x<(d-a)*(y-q)/(t-q)+a)on=!on}return on};
 for(const f of cliffs){f.all=[[f.o,f.pts[0][1]],...f.pts,[f.o,f.pts[f.pts.length-1][1]]];const ys=f.all.map(q=>q[1]);f.a=Math.min(...ys);f.b=Math.max(...ys)}
 const rockAt=(x,y)=>cliffs.some(f=>y>f.a&&y<f.b&&inside(x,y,f.all)),line=p=>p.map(([x,y],i)=>(i?'L':'M')+n1(x)+' '+n1(y)).join('');
 const D=c.door,board=wide?{x:620,y:H-104,w:330}:{x:12,y:H-104,w:160},P=planter(c,[[D.x-176*z,0,D.x+176*z,D.y+30],[board.x-8,board.y-8,board.x+board.w+8,H]]);
 let art=`<defs><linearGradient id="r-air" x2="0" y2="1"><stop stop-color="#2a1a4d"/><stop offset=".1" stop-color="#6b3170"/><stop offset=".19" stop-color="#e2735f"/><stop offset=".27" stop-color="#ffc27a"/><stop offset=".4" stop-color="#cfe6f2"/><stop offset="1" stop-color="#8fd0ef"/></linearGradient><radialGradient id="r-halo"><stop stop-color="#ffe9a8" stop-opacity=".9"/><stop offset=".55" stop-color="#ffb35c" stop-opacity=".35"/><stop offset="1" stop-color="#ff7a4a" stop-opacity="0"/></radialGradient></defs><rect width="${W}" height="${H}" fill="url(#r-air)"/>`;
 for(let i=0;i<(wide?90:46);i++)art+=`<circle cx="${n1(dice(1,i)*W)}" cy="${n1(dice(2,i)*H*.13)}" r="${1+i%3*.5}" fill="#fff" opacity="${.5+i%4*.13}"/>`;
 art+=`<circle cx="${D.x}" cy="${D.y-150*z}" r="${n1(270*z)}" fill="url(#r-halo)"/>`;
 // The mountain. It gets narrower on the way up, so that you see the sky beside it.
 const edge=(y,s)=>{const t=Math.max(0,Math.min(1,(H-y-Y(rows)*.45)/(Y(rows)*.55))),w=(wide?205:30)*t*t+5*Math.sin(y*.03+s)+2*Math.sin(y*.071+s*2);return t>0?w:-9},topY=D.y+4;
 let left='',right='';for(let y=topY-2;y<=H;y+=9){left+=`L${n1(Math.max(-9,edge(y,1)))} ${n1(y)}`;right=`L${n1(W-Math.max(-9,edge(y,2)))} ${n1(y)}`+right}
 const body=`M${cx} ${topY-8}${left}L-9 ${H}H${W+9}${right}Z`;
 art+=`<clipPath id="r-hill"><path d="${body}"/></clipPath><g clip-path="url(#r-hill)">`;
 for(let k=rows;k>=0;k--){const q=ZONES[zone(k)],y=k==rows?topY-60:T(k+1),same=k<rows&&zone(k+1)==zone(k);art+=`<path d="${ridge(W,y,k,same?0:1.200)}V${k?n1(T(k)+60):H}H0Z" fill="${q.g}"/>`}
 for(const f of cliffs){const q=ZONES[f.z],p=f.all,id='r-k'+f.k,ya=f.a,yb=f.b;
  let face='';for(let i=0,n=wide?22:11;i<n;i++){const x=W*(i+dice(f.k,i)*.8)/n,u=8+dice(f.k+30,i)*(wide?34:20);face+=`<path d="M${n1(x)} ${n1(ya)}l${n1(u)} 0l${n1(-u*.3)} ${n1((yb-ya)*.55)}l${n1(u*.2)} ${n1((yb-ya)*.5)}h${n1(-u*.8)}l${n1(-u*.2)} ${n1(-(yb-ya)*.4)}z" fill="${q.c[i%2?1:2]}" opacity="${i%2?.55:.45}"/>`}
  for(let i=0;i<(wide?12:5);i++)face+=`<path d="M${n1(dice(f.k+60,i)*W)} ${n1(ya+dice(f.k+70,i)*(yb-ya))}q9 5 18 1t15 2" fill="none" stroke="${q.c[1]}" stroke-width="3" stroke-linecap="round" opacity=".8"/>`;
  art+=`<clipPath id="${id}"><path d="${line(p)}Z"/></clipPath><g clip-path="url(#${id})"><path d="${line(p)}Z" fill="${q.c[0]}"/>${face}${stroke(line(f.high),34,'#08142a','opacity=".2"')}${stroke(line(f.low),16,'#08142a','opacity=".14"')}</g>`
   +stroke(line(f.high),10,q.g,'stroke-linecap="round" stroke-linejoin="round"')+stroke(line(f.high),17,q.g,'stroke-linecap="round" stroke-dasharray=".1 15"')+stroke(line(f.high),4,q.l,'stroke-linecap="round" transform="translate(0 -4)"')}
 // Water falls from one bend to the next, under little bridges
 const wx=wide?500:195,wh=wide?20:13,k1=Math.round(rows*.36),k2=Math.round(rows*.66),ya=T(k2)+6,yb=T(k1)+(wide?20:12),slope=(y,s)=>wx+s*(wh+2.500*Math.sin(y*.09+s));
 let fall=`M${wx} ${ya-10}`,back='';for(let y=ya;y<=yb;y+=10){fall+=`L${n1(slope(y,1))} ${n1(y)}`;back=`L${n1(slope(y,-1))} ${n1(y)}`+back}
 const onCliff=y=>rockAt(wx,y);
 art+=`<ellipse cx="${wx}" cy="${ya-8}" rx="${wh*1.700}" ry="${wh*1.500}" fill="#08142a" opacity=".45"/><ellipse cx="${wx}" cy="${ya-6}" rx="${wh*1.250}" ry="${wh*1.100}" fill="#2f6f9c"/><ellipse cx="${wx}" cy="${yb}" rx="${wide?92:54}" ry="${wide?24:16}" fill="#e9f7fd" opacity=".7"/><ellipse cx="${wx}" cy="${yb}" rx="${wide?86:49}" ry="${wide?20:13}" fill="#5cc0e8"/><path d="${fall+back}Z" fill="#6cc7ec"/>`;
 for(let y=ya+6;y<yb-8;y+=12)for(let i=0;i<3;i++)art+=`<path d="M${n1(wx-wh*.62+i*wh*.62)} ${n1(y+i*4)}v${onCliff(y)?8:3}" stroke="#e6f8ff" stroke-width="${wide?4:3}" stroke-linecap="round" opacity=".85"/>`;
 let prev=onCliff(ya);for(let y=ya;y<yb;y+=4){const n=onCliff(y);if(prev&&!n)art+=`<g fill="#fff" opacity=".9"><circle cx="${wx-wh}" cy="${n1(y)}" r="${wh*.5}"/><circle cx="${wx-wh*.2}" cy="${n1(y+3)}" r="${wh*.6}"/><circle cx="${wx+wh*.7}" cy="${n1(y+1)}" r="${wh*.55}"/></g>`;prev=n}
 // The road, paved like the ground it lies on
 let road='';{const cut=[0];for(let k=1;k<=rows;k++)if(zone(k)!=zone(k-1))cut.push(ends[k]);cut.push(m.len);
  for(let i=0;i+1<cut.length;i++){const mid=(cut[i]+cut[i+1])/2,k=ends.filter(e=>e<=mid).length-1;road+=pave(c,cut[i],cut[i+1],ZONES[zone(Math.max(0,k))].road)}}
 {let a=null;for(let s=0;s<m.len;s+=3){const q=b.at(s),on=Math.abs(q.x-wx)<wh+7&&q.y>ya&&q.y<yb;if(on)a??=s;else if(a!==null){road+=bridge(c,a,s);a=null}}}
 // One thing to see in every bend
 const SEE=[[['camp',76,60,'fire'],['cottage',84,72],['mill',96,122],['cave',62,46],['cabin',92,74]],[['cave',62,46],['cabin',92,74],['log',46,18],['cottage',84,72]],[['mine',66,46],['rubies',44,42],['goat',44,46]],[['igloo',80,50],['gems',44,42],['snowman',32,60]],[['tent',68,60],['ruin',72,66],['tent',68,60]]],seen=[0,0,0,0,0];
 const free=(x,y)=>x>edge(y,1)+12&&x<W-edge(y,2)-12&&!rockAt(x,y);
 const wetAt=(x,y,w)=>y>ya-10&&y<yb+30&&Math.abs(x-wx)<wh+w/2+4||y>yb-24&&y<yb+74&&Math.abs(x-wx)<(wide?90:54)+w/2;
 for(let k=0;k<=rows;k++){const f=cliffs[k],[n,w0,h0,more]=SEE[f.zl][seen[f.zl]++%SEE[f.zl].length];let best=null,bz=1;
  for(const z of [1.050,.92,.8,.68]){for(let i=4;i<f.low.length-3;i+=2){const[x,y]=f.low[i],yy=y+9;if(x<w0*z/2+4||x>W-w0*z/2-4||wetAt(x,yy,w0*z)||!P.fits(x,yy,w0*z,h0*z))continue;const want=f.side<0?W*.3:W*.7,d=Math.abs(x-want);if(!best||d<best[0])best=[d,x,yy]}if(best){bz=z;break}}
  if(best){P.put(n,best[1],best[2],bz,0,w0*bz,h0*bz);if(more&&P.fits(best[1]+56,best[2]+8,30,26))P.put(more,best[1]+56,best[2]+8,1,0,30,26)}}
 ZONES.forEach((q,i)=>{const ks=[...Array(rows+1).keys()].filter(k=>zone(k)==i),lo=T(ks[ks.length-1]+1),hi=i?T(ks[0]):H-6;
  q.things.forEach(([n,w,hh,num],j)=>P.sow(n,w,hh,Math.round(num*(wide?2.100:1.150)),(a,e)=>{const x=6+a*(W-12),y=lo+e*(hi-lo);return free(x,y)&&!wetAt(x,y,w)&&[x,y]},i*19+j*4.300+2,.72,1.020))});
 let bits='';for(let i=0;i<(wide?300:190);i++){const x=dice(81,i)*W,y=topY+30+dice(82,i)*(H-topY-40);if(!free(x,y)||wetAt(x,y,4)||P.near(y-3,y+3,([a,q,e])=>Math.hypot(a-x,q-y)<e+3))continue;const q=ZONES[zone(Math.max(0,Math.min(rows,Math.floor((H-y-y0)/h))))],g=ZONES.indexOf(q);
  bits+=g<2?`<path d="M${n1(x)} ${n1(y)}q2 -8 5 0q2 -6 5 0" fill="none" stroke="${q.d}" stroke-width="2.400" stroke-linecap="round"/>`:`<ellipse cx="${n1(x)}" cy="${n1(y)}" rx="${2+i%3}" ry="2" fill="${q.d}"/>`}
 art+=bits+road+'</g>';
 const mist=(wide?[[40,.33,1.5],[960,.37,1.6],[70,.47,1.3],[940,.27,1.2],[120,.2,1.1],[880,.17,1]]:[[14,.31,.9],[378,.35,1],[8,.44,.8],[384,.26,.8],[30,.19,.7],[366,.165,.7]]).map(([x,f,z])=>`<g transform="translate(${x} ${n1(H*f)}) scale(${z})">${puff(.92)}</g>`).join('');
 return{W,H,spots,board,door:D,svg:()=>defs(P.names)+art+P.svg()+mist+drawbridge(c)}}

return{castle,mountain}};
if(typeof module!='undefined')module.exports=ROAD;
