{
const W=19,H=19,T=16,VW=304,VH=360,OY=24,MB=OY+H*T;
const DX=[0,1,0,-1],DY=[-1,0,1,0];
const cv=document.getElementById('c'),g=cv.getContext('2d');
let K=2;const sn=v=>Math.round(v*K)/K;      // K = real pixels per game pixel; sn keeps things on real pixels so nothing shimmers
// phones on the real website get the share sheet; everywhere else the score is copied
const CANSHARE=!!navigator.share&&matchMedia('(pointer:coarse)').matches&&/grittech\.io$/.test(location.hostname);
const store={get(k,d){try{return JSON.parse(localStorage.getItem(k))??d}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
const R=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.random()*a.length|0];

/* ---------- words ---------- */
const SAY={
carl:["AI CODE IS SLOP!","I WROTE PAYROLL IN 1974. STILL RUNS.","BACK IN MY DAY WE HAD 4K OF RAM.","REAL CODE COMES ON PUNCH CARDS."],
gary:["YOU DIDN'T EVEN READ THE DIFF!","IT'S JUST FANCY AUTOCOMPLETE!","10 HATE AI  20 GOTO 10","WHO WILL MAINTAIN THIS MESS?"],
stan:["MARKED AS DUPLICATE.","WHAT HAVE YOU TRIED?","CLOSED. NOT A REAL QUESTION.","WE ANSWERED THIS IN 2009."],
rita:["AI CAN'T DO REGEX! NOBODY CAN!","^(?!.*AI).*$  THERE. FIXED.","THAT'S NOT A BUG. IT'S YOURS.","I READ THE WHOLE MANUAL. TWICE."],
vince:["REAL PROGRAMMERS USE VIM.","YOUR MOUSE IS A CRUTCH.","HOW DO I EXIT? NO REASON.",":Q! :Q! :Q!"],
andy:["I USE ARCH, BTW.","I'M 22 AND I HATE THE FUTURE.","I COMPILED MY OWN KEYBOARD.","DID YOU EVEN COMPILE THE KERNEL?"]};
const CAUGHT=["LET GO! I HAVE A STANDUP!","THIS IS NOT IN THE SPEC!","CAN IT... WRITE MY UNIT TESTS?","I WANT A CODE REVIEW!","FINE. WHAT'S THE PROMPT?","MY TABS! NOT SPACES! TABS!"];
const CAGED=["OK. THIS IS ACTUALLY GOOD.","IT FIXED MY MAKEFILE. I'M CRYING.","IS THERE A FREE PLAN?","IT KNOWS COBOL?!","DON'T TELL ANYONE I LIKE IT."];
const HERO={hit:["IT WORKED ON MY MACHINE!","WHO SHIPPED THAT BUG? OH. ME."],can:["EIGHT CANS A DAY. DOCTOR SAID NO."],card:["UPGRADED TO THE MAX PLAN!"],duck:["THEY STOPPED TO EXPLAIN CODE TO A DUCK."],go:["BE RIGHT BACK. SHIPPING.","NO PLAN. JUST VIBES."]};
// every boost is a different AI model: name, colour, what the hero says
const MODELS=[['CODEX','#ffffff',"CODEX, FIX EVERYTHING. PLEASE."],['CLAUDE OPUS','#ffaa55',"OPUS SAYS I'M ABSOLUTELY RIGHT!"],['SONNET 5.5','#ffff55',"SONNET WROTE IT BEFORE I ASKED."],['ANTIGRAVITY','#55ffff',"ANTIGRAVITY! MY FEET LEFT THE FLOOR!"],['GEMINI','#8888ff',"GEMINI READ THE WHOLE CODEBASE!"],['GROKBOT','#ff5555',"GROKBOT HAS NO FILTER. RUN!"],['COPILOT','#55ff55',"COPILOT, TAB TAB TAB TAB!"],['CURSOR','#ff55ff',"CURSOR! ACCEPT ALL!"]];
// what the boomers shout in the small boxes while they run
const SLOP=["AI SLOP!","SLOP! SLOP!","PURE SLOP!","SLOPWARE!","NO SOUL!","NOT REAL CODE!","IT HALLUCINATES!","STOLEN CODE!","SO MANY EMOJIS!","AN EM DASH! AI!","SIX FINGERS!","WHO REVIEWED IT?","JUST A BUBBLE!","LEARN TO CODE!","THAT'S CHEATING!","AUTOCOMPLETE!","IT WON'T SCALE!","TOUCH GRASS!","AI STOLE MY JOB!","MORE AI GARBAGE!"];
const WANTED={
carl:["SAYS 'SLOP' ALL DAY LONG","SLOW, BUT SURE HE IS RIGHT"],
gary:["FIRST DEGREE SPAGHETTI","TELEPORTS ONCE WHEN YOU GET CLOSE"],
stan:["CLOSED YOUR QUESTION","MAKES A DUPLICATE OF HIMSELF"],
rita:["WRITES CODE NOBODY CAN READ","DROPS FRESH BUGS BEHIND HER"],
vince:["STUCK IN VIM SINCE 1991","FAST, BUT STOPS TO LOOK FOR THE EXIT"],
andy:["AGE 22. BOOMER AT HEART","THE FASTEST. MUST TELL YOU HE USES ARCH"]};
const RANKS=[[0,'UNPAID INTERN'],[3,'PROMPT TRAINEE'],[7,'JUNIOR VIBER'],[12,'SENIOR VIBER'],[20,'STAFF PROMPT ENGINEER'],[30,'10X VIBE LORD'],[45,'CHIEF VIBES OFFICER'],[70,'THE SINGULARITY']];
const LV=[
{n:'CUBICLE FARM',who:'carl carl carl carl',bugs:1,c:['#0000aa','#5555ff','#000066'],fl:'#000022',seed:11},
{n:'OPEN PLAN OFFICE',who:'carl carl carl gary gary',bugs:2,c:['#00aaaa','#55ffff','#005555'],fl:'#001a1a',seed:24},
{n:'SERVER ROOM',who:'carl carl gary stan stan gary',bugs:2,c:['#555555','#aaaaaa','#2a2a2a'],fl:'#0a0a12',seed:37},
{n:'MEETING ROOM B',who:'gary stan rita rita carl carl',bugs:3,c:['#aa5500','#ffaa55','#552a00'],fl:'#1a0c00',seed:41},
{n:'LEGACY BASEMENT',who:'stan rita vince vince carl carl gary',bugs:3,c:['#00aa00','#55ff55','#005500'],fl:'#001600',seed:58},
{n:'THE HACKERSPACE',who:'andy andy vince rita gary stan carl',bugs:4,c:['#aa00aa','#ff55ff','#550055'],fl:'#160016',seed:63},
{n:'THE MAINFRAME',who:'andy andy stan gary rita vince vince carl',bugs:4,c:['#aa0000','#ff5555','#550000'],fl:'#180000',seed:77}];
const SPD={carl:4.4,gary:4.8,stan:4.9,rita:4.8,vince:5.8,andy:5.6};

/* ---------- state ---------- */
const G={st:'boot',t:0,score:0,hi:store.get('bc_hi',0),best:store.get('bc_lv',0),lv:0,caged:0,total:0,maxChain:0,tok:100,seen:{}};
let map,dots,dist,p,boom,bugs,chain,pen,items,fx,line,wallImg,held=[],trail,deadT=0;
const cage=(x,y)=>x>=6&&x<=12&&y>=8&&y<=10;
const ring=(x,y)=>x>=5&&x<=13&&y>=7&&y<=11&&!cage(x,y);
const open=(x,y)=>{x=(x+W)%W;return y>=0&&y<H&&map[y][x]===0};
const cfg=()=>{const n=G.lv,L=LV[n%LV.length],loop=n/LV.length|0;return{...L,loop,who:(L.who+(loop?' andy'.repeat(Math.min(loop,3)):'')).split(' '),drain:Math.min(1.5+n*.27,4.2),bug:Math.min(3.6+n*.19,5.4),plus:Math.min(n*.03+loop*.1,.4)}};

function rng(s){return()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
// Left half of a maze, mirrored. Every dead end is opened, so there is always a way round.
function makeMap(seed){const r=rng(seed),m=[...Array(H)].map(()=>Array(W).fill(1));
 const set=(x,y,v=0)=>{m[y][x]=v;m[y][W-1-x]=v};
 const ok=(x,y)=>x>=1&&x<=9&&y>=1&&y<=17&&!cage(x,y);
 for(let y=7;y<=11;y++)for(let x=5;x<=9;x++)if(ring(x,y))set(x,y);
 const seen=new Set(),st=[[1,1]];seen.add('1,1');set(1,1);
 while(st.length){const[x,y]=st[st.length-1],o=[0,1,2,3].filter(d=>{const a=x+DX[d]*2,b=y+DY[d]*2;return ok(a,b)&&!seen.has(a+','+b)});
  if(!o.length){st.pop();continue}const d=o[r()*o.length|0],a=x+DX[d]*2,b=y+DY[d]*2;set(x+DX[d],y+DY[d]);set(a,b);seen.add(a+','+b);st.push([a,b])}
 for(let x=0;x<=4;x++)set(x,9);
 const deg=(x,y)=>[0,1,2,3].filter(d=>m[y+DY[d]]?.[(x+DX[d]+W)%W]===0).length;
 for(let k=0;k<3;k++)for(let y=1;y<18;y+=2)for(let x=1;x<=9;x+=2)if(ok(x,y)&&(deg(x,y)<2||(k===0&&r()<.1))){
  const o=[0,1,2,3].filter(d=>{const a=x+DX[d]*2,b=y+DY[d]*2;return a>=1&&a<=17&&b>=1&&b<=17&&!cage(a,b)&&!cage(x+DX[d],y+DY[d])&&m[y+DY[d]][x+DX[d]]===1});
  if(o.length){const d=o[r()*o.length|0];set(x+DX[d],y+DY[d])}}
 return m}
function bfs(sx,sy){const d=[...Array(H)].map(()=>Array(W).fill(999)),q=[[sx,sy]];d[sy][sx]=0;for(let i=0;i<q.length;i++){const[x,y]=q[i];for(let k=0;k<4;k++){const a=(x+DX[k]+W)%W,b=y+DY[k];if(open(a,b)&&d[b][a]>d[y][x]+1){d[b][a]=d[y][x]+1;q.push([a,b])}}}return d}
const cells=f=>{const o=[];for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++)if(map[y][x]===0&&f(x,y))o.push([x,y]);return o};
const ent=(x,y,o)=>({x,y,d:-1,q:0,last:0,...o});
const px=e=>e.x+(e.d>=0?DX[e.d]*e.q:0),py=e=>e.y+(e.d>=0?DY[e.d]*e.q:0);
const near=(a,b,r=.75)=>Math.abs(px(a)-px(b))+Math.abs(py(a)-py(b))<r;
function far(min){let c=cells((x,y)=>dist[y][x]>=min&&!ring(x,y));if(!c.length)c=cells((x,y)=>dist[y][x]>=6);return pick(c)}

function loadLevel(){const c=cfg();map=makeMap(c.seed+c.loop*100);dots=map.map((r,y)=>r.map((v,x)=>v===0&&!ring(x,y)?1:0));
 for(const[x,y]of[[1,3],[17,3],[1,15],[17,15]])if(map[y][x]===0)dots[y][x]=2;
 p=ent(9,11,{f:1,boost:0,vibe:0,safe:2,hurt:0,mv:0});dist=bfs(9,11);chain=[];pen=[];items=[];fx=[];trail=[];line=null;
 boom=c.who.map((id,i)=>{const[x,y]=far(9);return mk(id,x,y,i)});
 bugs=[];for(let i=0;i<c.bugs;i++)bugs.push(ent(i%2?17:1,i>1?17:1,{home:[i%2?17:1,i>1?17:1],out:0}));
 G.itemT=7;G.sayT=2;G.tok=Math.min(100,Math.max(G.tok,75));G.combo=0;drawWalls(c)}
const mk=(id,x,y,i=0)=>ent(x,y,{id,sp:SPD[id]+cfg().plus,ph:i*1.3,charge:id==='gary'||id==='stan'?1:0,stop:0,clock:R(3,6),say:0,sayT:R(.6,4)});

function drawWalls(c){wallImg=document.createElement('canvas');wallImg.width=VW;wallImg.height=H*T;const q=wallImg.getContext('2d');const[a,b,d]=c.c;
 q.fillStyle='#000';q.fillRect(0,0,VW,H*T);
 const wl=(x,y)=>x<0||x>=W||y<0||y>=H?1:map[y][x]===1&&!cage(x,y);
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){if(!wl(x,y))continue;const X=x*T,Y=y*T;
  q.fillStyle=d;for(let j=0;j<T;j+=2)for(let i=(j/2%2)*2;i<T;i+=4)q.fillRect(X+i,Y+j,2,2);
  // two lines along every open side, like the box characters of a DOS screen
  const n=!wl(x,y-1),s=!wl(x,y+1),l=!wl(x-1,y),e=!wl(x+1,y);
  const line=(o,col)=>{q.fillStyle=col;const L=l?o:0,R=e?T-o:T,U=n?o:0,D=s?T-o:T;if(n)q.fillRect(X+L,Y+o,R-L,1);if(s)q.fillRect(X+L,Y+T-1-o,R-L,1);if(l)q.fillRect(X+o,Y+U,1,D-U);if(e)q.fillRect(X+T-1-o,Y+U,1,D-U);
   for(const[a,b,no]of[[-1,-1,n||l],[1,-1,n||e],[-1,1,s||l],[1,1,s||e]])if(!no&&!wl(x+a,y+b)){const cx=a<0?X:X+T-1-o,cy=b<0?Y:Y+T-1-o;q.fillRect(cx,b<0?Y+o:cy,o+1,1);q.fillRect(a<0?X+o:cx,cy,1,o+1)}};
  const clear=(o)=>{q.fillStyle='#000';if(n)q.fillRect(X,Y,T,o);if(s)q.fillRect(X,Y+T-o,T,o);if(l)q.fillRect(X,Y,o,T);if(e)q.fillRect(X+T-o,Y,o,T)};
  clear(4);line(1,b);line(3,a);
  // things on top of the partitions
  const h=(x*7+y*13+c.seed)%23;if(h===3){q.fillStyle='#ddd0aa';q.fillRect(X+3,Y+4,10,8);q.fillStyle='#000';q.fillRect(X+4,Y+5,8,5);q.fillStyle='#5f5';q.fillRect(X+5,Y+6,4,1);q.fillRect(X+5,Y+8,5,1)}}
 // cage floor
 q.fillStyle='#555';q.fillRect(6*T,8*T,7*T,3*T);q.fillStyle='#333';for(let i=0;i<7;i++)for(let j=0;j<3;j++)if((i+j)%2)q.fillRect((6+i)*T,(8+j)*T,T,T)}

/* ---------- moving ---------- */
function move(e,s,choose){let n=0;while(s>1e-6&&n++<8){if(e.q===0){const d=choose(e);if(d<0||d==null||!open(e.x+DX[d],e.y+DY[d])){e.d=-1;return}e.d=d;e.last=d;if(DX[d])e.f=DX[d]}
  const m=Math.min(s,1-e.q);e.q+=m;s-=m;if(e.q>=.99999){e.x=(e.x+DX[e.d]+W)%W;e.y+=DY[e.d];e.q=0;e.on&&e.on()}}}
// The hero moves only while a direction is held; the newest one held comes first. Between two tiles a sideways
// press takes him to the nearer corner where that way is open, so turns do not need perfect timing.
function walk(s){let n=0;p.mv=0;while(s>1e-6&&n++<8){
  if(p.q===0){const d=held.find(d=>open(p.x+DX[d],p.y+DY[d]));if(d==null)return;p.d=p.last=d}
  else{const back=(p.d+2)%4,nx=p.x+DX[p.d],ny=p.y+DY[p.d];let go=0;
   for(const d of held){if(d===p.d){go=1;break}if(d===back){go=-1;break}const a=open(p.x+DX[d],p.y+DY[d]),c=open(nx+DX[d],ny+DY[d]);if(c&&(!a||p.q>.3)){go=1;break}if(a&&(p.q<.6||held.length===1)){go=-1;break}}
   if(!go)return;if(go<0){p.x=(nx+W)%W;p.y=ny;p.q=1-p.q;p.d=p.last=back;if(p.q>=.99999)p.q=.99999}}
  if(DX[p.d])p.f=DX[p.d];p.mv=1;const m=Math.min(s,1-p.q);p.q+=m;s-=m;if(p.q>=.99998){p.x=(p.x+DX[p.d]+W)%W;p.y+=DY[p.d];p.q=0;p.on()}}}
const dirs=(e,back)=>{const o=[0,1,2,3].filter(d=>open(e.x+DX[d],e.y+DY[d])&&(back||d!==(e.last+2)%4));return o.length?o:[(e.last+2)%4]};
const dAt=(e,d)=>dist[e.y+DY[d]][(e.x+DX[d]+W)%W];
function flee(e){const d=dist[e.y][e.x];if(d>8)return pick(dirs(e));const o=dirs(e,d<5);if(Math.random()<.18)return pick(o);let b=o[0];for(const k of o)if(dAt(e,k)>dAt(e,b)||(dAt(e,k)===dAt(e,b)&&Math.random()<.5))b=k;return b}
function hunt(e){const o=dirs(e);if(p.vibe>0){return o.reduce((b,k)=>dAt(e,k)>dAt(e,b)?k:b)}if(Math.random()<.32)return pick(o);return o.reduce((b,k)=>dAt(e,k)<dAt(e,b)?k:b)}

function pop(s,e,c='#ffff55'){fx.push({s,x:px(e)*T+8,y:py(e)*T+OY,c,t:0})}
function puff(e,cols){for(let i=0;i<8;i++)fx.push({x:px(e)*T+8,y:py(e)*T+OY+4,vx:R(-60,60),vy:R(-70,30),c:pick(cols),t:R(0,.3)})}
function say(id,s,t=2.6,pri=1){if(line&&line.pri>pri&&line.t>0)return;line={id,s,t,t0:t,pri}}
function add(n){G.score+=n;if(G.score>G.hi){G.hi=G.score;store.set('bc_hi',G.hi)}}

function step(dt){G.t+=dt;
 for(const f of fx||[]){f.t+=dt;if(f.vx!=null){f.x+=f.vx*dt;f.y+=f.vy*dt;f.vy+=160*dt}}if(fx)fx=fx.filter(f=>f.t<(f.vx!=null?.7:1.1));
 if(line)line.t-=dt;
 if(G.st==='dying'){if((deadT-=dt)<=0){G.st='over';G.t=0}return}
 if(G.st!=='play')return;
 for(const k of['boost','vibe','safe','hurt'])p[k]=Math.max(0,p[k]-dt);
 Snd.music(p.vibe>0?'vibe':'play');
 // hero
 const sp=(6.3-.18*Math.min(chain.length,5))*(p.vibe>0?1.25:1)*(p.boost>0?1.25:1);
 p.on=()=>{dist=bfs(p.x,p.y);trail.unshift([p.x,p.y]);trail.length=Math.min(trail.length,40);eat()};
 walk(sp*dt);
 // tokens
 const c=cfg(),was=G.tok;if(p.vibe<=0&&G.moved)G.tok-=c.drain*dt;if(G.tok<25&&(G.warn=(G.warn||0)-dt)<=0){Snd.warn();G.warn=G.tok<12?.35:.8}
 // boomers
 for(const b of boom){b.clock-=dt;const d=dist[b.y][b.x];if(b.stop>0){b.stop-=dt;}
  else{move(b,(b.sp*(p.vibe>0?.7:1))*dt,flee);
   if((b.id==='vince'||b.id==='andy')&&b.clock<=0){b.stop=b.id==='vince'?1.9:1.5;b.busy=1;b.clock=R(4,6.5);say(b.id,b.id==='vince'?"HOW DO I EXIT THIS THING?!":"BY THE WAY, I USE ARCH.",2,2)}
   if(b.id==='rita'&&b.clock<=0){b.clock=R(8,11);if(bugs.length<c.bugs+2&&d>3){bugs.push(ent(b.x,b.y,{life:9,out:0,wait:.8}));say('rita','SHIP THIS! HA!',2,2)}}
   if(b.charge&&!b.fake&&b.id==='gary'&&d<=2){b.charge=0;puff(b,['#55ffff','#ffffff']);Snd.tele();const[x,y]=far(9);b.x=x;b.y=y;b.q=0;b.d=-1;puff(b,['#55ffff','#ffffff']);say('gary','GOTO 10! GOTO 10!',2,3)}
   if(b.charge&&!b.fake&&b.id==='stan'&&d<=4){b.charge=0;const k=mk('stan',b.x,b.y);k.fake=1;k.last=(b.last+2)%4;boom.push(k);puff(b,['#ffff55','#ffffff']);Snd.tele();say('stan','MARKED AS DUPLICATE!',2,3);break}}}
 for(const b of[...boom])if(near(p,b)){boom.splice(boom.indexOf(b),1);
  if(b.fake){add(50);pop('DUPLICATE +50',b,'#ffffff');puff(b,['#ffff55','#aaaaaa']);Snd.squash();continue}
  chain.push(b);add(100);pop(chain.length>1?'+100 x'+chain.length:'+100',b);puff(b,['#ffffff','#aaaaaa','#ffff55']);Snd.grab();say(b.id,pick(CAUGHT),2.4,4);G.maxChain=Math.max(G.maxChain,chain.length);if(!boom.some(k=>!k.fake))boom=[]}
 // drop them at the cage
 if(chain.length&&ring(p.x,p.y)&&p.q<.5){const n=chain.length,pts=[0,200,500,1000,2000,4000,8000][Math.min(n,6)];for(const b of chain){const i=pen.length;pen.push({id:b.id,x:6.2*T+(i%6)*17+4,y:8*T+16+(i/6|0)*16,t:0,ph:R(0,9)})}
  chain=[];G.caged+=n;add(pts);G.tok=Math.min(100,G.tok+5*n);pop(n>1?'SHIPPED x'+n+' +'+pts:'SHIPPED +'+pts,{x:9,y:9,d:-1,q:0},'#55ff55');puff({x:9,y:9,d:-1,q:0},['#55ff55','#ffff55','#ff55ff','#55ffff']);Snd.cage(n);say(pick(pen).id,pick(CAGED),2.8,5);
  if(!boom.length){G.st='clear';G.t=0;G.bonus=Math.round(G.tok)*10;add(G.bonus);store.set('bc_lv',G.best=Math.max(G.best,G.lv+1));Snd.music('');Snd.win();return}}
 // bugs
 for(const b of bugs){if(b.out>0){b.out-=dt;if(b.out<=0){[b.x,b.y]=b.home;b.q=0;b.d=-1;b.wait=1}continue}if(b.wait>0){b.wait-=dt;continue}if(b.life)b.life-=dt;move(b,c.bug*(p.vibe>0?.6:1)*dt,hunt);
  if(near(p,b,.7)){if(p.vibe>0){add(200);pop('FIXED +200',b,'#55ffff');puff(b,['#5555ff','#55ffff']);Snd.squash();if(b.life)b.life=0;else b.out=7;b.dead=!!(b.life===0)}
   else if(p.safe<=0){G.tok-=22;p.safe=p.hurt=2.2;Snd.hit();puff(p,['#ff5555','#aa0000']);pop('-22 TOKENS',p,'#ff5555');say('hero',pick(HERO.hit),2.2,4);
    for(const k of chain){const o=mk(k.id,p.x,p.y);o.charge=0;o.last=Math.random()*4|0;o.free=1.2;boom.push(o)}
    if(chain.length)scatter();chain=[]}}}
 bugs=bugs.filter(b=>!(b.life!==undefined&&b.life<=0));
 // things to pick up
 if((G.itemT-=dt)<=0){G.itemT=R(10,14);const[x,y]=far(4);items.push({k:G.tok<40?'card':pick(['can','duck','duck','card']),x,y,t:10,d:-1,q:0})}
 for(const i of items){i.t-=dt;if(near(p,i)){i.t=0;add(50);Snd.item();if(i.k==='can'){p.boost=6;pop('ENERGY!',p,'#55ff55')}if(i.k==='card'){G.tok=Math.min(100,G.tok+30);pop('+30 TOKENS',p,'#5555ff')}if(i.k==='duck'){for(const b of boom){b.stop=4.5;b.busy=0}pop('RUBBER DUCK!',p)}say('hero',pick(HERO[i.k]),2.4,4)}}
 items=items.filter(i=>i.t>0);
 if((G.sayT-=dt)<=0&&boom.length){G.sayT=R(4,6);const b=pick(boom);say(b.id,pick(SAY[b.id]),2.8)}
 for(const b of boom){b.say=Math.max(0,b.say-dt);if((b.sayT-=dt)<=0){b.sayT=R(4,7);if(b.stop<=0&&boom.filter(k=>k.say>0).length<2){let w;do w=pick(SLOP);while(boom.some(k=>k.say>0&&k.words===w));b.words=w;b.say=2.4}}}
 if(G.tok<=0){G.tok=0;G.st='dying';deadT=1.6;G.total=G.caged;Snd.music('');Snd.lose();say('hero','NO! I WAS ONE PROMPT AWAY!',3,9)}}
// after a crash the captives run off to free tiles near by
function scatter(){const c=cells((x,y)=>dist[y][x]>=3&&dist[y][x]<=5);for(const b of boom)if(b.free){b.free=0;const s=pick(c);if(s){b.x=s[0];b.y=s[1]}b.stop=.5}}
function eat(){const v=dots[p.y][p.x];if(!v)return;dots[p.y][p.x]=0;if(v===1){add(10);G.tok=Math.min(100,G.tok+.3);Snd.dot(G.eat=(G.eat||0)+1)}
 else{p.vibe=6.5;add(100);G.mi=((G.mi??(Math.random()*MODELS.length|0))+1)%MODELS.length;const m=MODELS[G.mi];Snd.vibe();say('hero',m[2],2.8,4)}}

/* ---------- drawing ---------- */
const box=(x,y,w,h,c='#55ffff',f='#000')=>{g.fillStyle=f;g.fillRect(x,y,w,h);g.fillStyle=c;g.fillRect(x+2,y+2,w-4,1);g.fillRect(x+2,y+h-3,w-4,1);g.fillRect(x+2,y+2,1,h-4);g.fillRect(x+w-3,y+2,1,h-4);g.fillRect(x+4,y+4,w-8,1);g.fillRect(x+4,y+h-5,w-8,1);g.fillRect(x+4,y+4,1,h-8);g.fillRect(x+w-5,y+4,1,h-8)};
function man(id,x,y,k=1,mv=0,flip=0,al=1){const s=SPR[id][mv?[1,0,2,0][(G.t*8|0)%4]:0];g.save();g.globalAlpha=al;g.translate(sn(x),sn(y));if(flip){g.translate(16*k,0);g.scale(-1,1)}g.drawImage(s,0,0,16*k,20*k);g.restore()}
function shadow(x,y){g.fillStyle='#0008';g.fillRect(sn(x)+2,sn(y)+13,12,3)}
function put(e,f){const x=px(e)*T,y=py(e)*T+OY;f(x,y);if(x<0)f(x+VW,y);if(x>VW-T)f(x-VW,y)}
function wrap(s,n){const o=[''];for(const w of s.split(' ')){if((o[o.length-1]+' '+w).trim().length>n)o.push('');o[o.length-1]=(o[o.length-1]+' '+w).trim()}return o}

function hud(){g.fillStyle='#0000aa';g.fillRect(0,0,VW,OY);text(g,'SCORE '+String(G.score).padStart(6,'0'),4,3,'#fff');{const v=p.vibe>0&&MODELS[G.mi];ctext(g,v?v[0]:'LEVEL '+(G.lv+1),3,v?v[1]:'#ffff55',1,164)}text(g,'HI '+String(G.hi).padStart(6,'0'),228,3,'#55ffff');
 text(g,'TOKENS',4,13,G.tok<25?'#ff5555':'#fff');g.fillStyle='#000';g.fillRect(56,12,196,10);const n=Math.ceil(G.tok/100*32);for(let i=0;i<32;i++){g.fillStyle=i<n?(G.tok<25?'#ff5555':G.tok<50?'#ffff55':'#55ff55'):'#222';g.fillRect(58+i*6,14,5,6)}text(g,(Math.ceil(G.tok)+'%').padStart(4),268,13)}
function talk(){g.fillStyle='#000';g.fillRect(0,MB,VW,VH-MB);g.fillStyle='#aaaaaa';g.fillRect(0,MB,VW,1);
 if(line&&line.t>0){const n=Math.floor((line.t0-line.t)*45);g.fillStyle=line.id==='hero'?'#550055':'#333';g.fillRect(4,MB+4,26,26);g.drawImage(SPR[line.id][0],0,0,16,13,5,MB+7,24,20);
  text(g,CAST[line.id].n,36,MB+4,line.id==='hero'?'#ff55ff':'#ffff55');wrap(line.s,33).slice(0,2).forEach((s,i,a)=>text(g,s.slice(0,Math.max(0,n-(i?a[0].length:0))),36,MB+(a.length>1?13+i*9:16)))}
 else{text(g,boom.filter(b=>!b.fake).length+' BOOMERS LOOSE',8,MB+7,'#aaaaaa');text(g,chain.length?'TAKE THEM TO THE CAGE!':'CATCH THEM. CAGE THEM.',8,MB+19,chain.length?'#55ff55':'#555555');text(g,'CAGED '+G.caged,224,MB+7,'#55ff55')}}
function drawCage(back){const x=6*T,y=8*T+OY-6,w=7*T,h=3*T+4;
 if(back){pen.forEach(b=>{b.t+=1/60;const j=(G.t*1.5+b.ph|0)%4===0?1:0;man(b.id,b.x,b.y+OY-12-j-(b.t<.3?(.3-b.t)*60:0))});if(!pen.length){ctext(g,'BOOMER',9*T+OY-8,'#aaaaaa');ctext(g,'CAGE',9*T+OY+2,'#aaaaaa')}return}
 const hot=chain.length>0;g.fillStyle=hot?'#55ff55':'#aaaaaa';for(let i=0;i<=w;i+=8)g.fillRect(x+Math.min(i,w-2),y,2,h);g.fillStyle=hot?'#ffffff':'#ffff55';g.fillRect(x-1,y-1,w+2,3);g.fillRect(x-1,y+h-2,w+2,4);g.fillStyle='#aa5500';g.fillRect(x-1,y+h+1,w+2,1)}
function field(){g.save();g.beginPath();g.rect(0,OY,VW,H*T);g.clip();g.drawImage(wallImg,0,OY);
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){const v=dots[y][x];if(v===1){g.fillStyle='#ffff55';g.fillRect(x*T+7,y*T+OY+7,3,3);g.fillStyle='#aa5500';g.fillRect(x*T+7,y*T+OY+10,3,1)}else if(v===2)g.drawImage(SPR.spark[0],x*T,y*T+OY)}
 for(const i of items){shadow(i.x*T,i.y*T+OY);g.drawImage(SPR[i.k],i.x*T,i.y*T+OY-2)}
 const L=[];
 for(const b of boom)L.push([py(b),()=>put(b,(x,y)=>{shadow(x,y);man(b.id,x,y-6,1,b.d>=0&&b.stop<=0,b.f<0,b.fake?.6:1);})]);
 for(const b of bugs)if(!(b.out>0))L.push([py(b),()=>put(b,(x,y)=>{shadow(x,y);g.drawImage(SPR[p.vibe>0?'bugB':'bug'][(G.t*5|0)%2],sn(x),sn(y)+(b.wait>0?-3:0))})]);
 // captives follow the hero, joined by a cable
 const pts=chainPts();let lx=px(p)*T+8,ly=py(p)*T+OY+8;
 pts.forEach(([x,y],i)=>{const X=x*T,Y=y*T+OY,ax=lx,ay=ly;L.push([y-.01,()=>{if(Math.abs(X+8-ax)<60){g.strokeStyle='#ffaa00';g.lineWidth=1;g.beginPath();g.moveTo(ax,ay);g.lineTo(X+8,Y+8);g.stroke()}shadow(X,Y);man(chain[i].id,X,Y-6,1,p.mv)}]);lx=X+8;ly=Y+8});
 L.push([py(p)+.01,()=>put(p,(x,y)=>{shadow(x,y);if(p.vibe>0&&p.mv)for(let i=3;i;i--){g.globalAlpha=.35;g.drawImage(SPR.hero_x[i-1],sn(x-DX[p.d]*i*5),sn(y-6-DY[p.d]*i*5));g.globalAlpha=1}
  man('hero',x,y-6,1,p.mv,p.f<0,p.hurt>0?.55:1);if(p.boost>0){g.fillStyle='#55ff55';g.fillRect(sn(x)-2,sn(y)+3,2,7);g.fillRect(sn(x)+16,sn(y)+3,2,7)}})]);
 drawCage(1);let front=0;L.sort((a,b)=>a[0]-b[0]);for(const[y,f]of L){if(!front&&y>9){drawCage(0);front=1}f()}if(!front)drawCage(0);
 bubbles();
 if(p.vibe>0){const m=MODELS[G.mi],w=m[0].length*8+6,x=sn(Math.max(1,Math.min(VW-w-1,px(p)*T+8-w/2))),y=sn(Math.max(OY+1,py(p)*T+OY-22));g.fillStyle='#000';g.fillRect(x,y,w,12);g.fillStyle=m[1];g.fillRect(x+1,y+1,w-2,10);text(g,m[0],x+3,y+2,'#000');g.fillStyle='#000';g.fillRect(x,y+12,w,3);g.fillStyle='#fff';g.fillRect(x+1,y+12,sn((w-2)*Math.min(1,p.vibe/6.5)),2)}
 for(const f of fx){if(f.vx!=null){g.fillStyle=f.c;g.fillRect(sn(f.x),sn(f.y),2,2)}else{const w=f.s.length*8,x=Math.max(2,Math.min(VW-w-2,f.x-w/2)),y=Math.max(OY+2,f.y-10-Math.min(f.t,.5)*22);text(g,f.s,x+1,y+1,'#000');text(g,f.s,x,y,f.c)}}
 g.restore()}
// small speech boxes above (or below) the boomers
function bubbles(){const used=[];
 for(const b of boom){const w0=b.stop>0?(b.id==='vince'&&b.busy?'HOW DO I EXIT?':b.id==='andy'&&b.busy?'I USE ARCH!':'...'):b.say>0?b.words:'';if(!w0){b.box='';continue}
  const bx=px(b)*T+8,by=py(b)*T+OY,w=w0.length*8+6,h=13,x=sn(Math.max(1,Math.min(VW-w-1,bx-w/2))),at=up=>sn(up?by-22:by+18),hit=y=>y<OY+1||y+h>MB-1||used.some(u=>x<u[0]+u[2]&&x+w>u[0]&&y<u[1]+u[3]&&y+h>u[1]);
  // the side is chosen once for each line, so a box never jumps about
  if(b.box!==w0){b.box=w0;b.up=!hit(at(1))||hit(at(0))}
  const up=b.up,y=at(up),tx=sn(Math.max(x+3,Math.min(x+w-6,bx-1)));used.push([x,y,w,h]);
  g.fillStyle='#000';g.fillRect(x,y,w,h);g.fillRect(tx-1,up?y+h:y-2,5,2);g.fillStyle='#fff';g.fillRect(x+1,y+1,w-2,h-2);g.fillRect(tx,up?y+h-1:y-1,3,2);text(g,w0,x+3,y+3,b.stop>0?'#0000aa':'#aa0000')}}
function chainPts(){const o=[],path=[[px(p),py(p)],...(p.q>0||p.d<0?trail:trail)];let i=0,acc=0;for(let n=1;n<=chain.length;n++){const goal=n*.85;let r=null;while(i<path.length-1){const[a,b]=path[i],[c,d]=path[i+1];const l=Math.abs(a-c)+Math.abs(b-d);if(l>1.5){i++;continue}if(acc+l>=goal){const k=l?(goal-acc)/l:0;r=[a+(c-a)*k,b+(d-b)*k];break}acc+=l;i++}o.push(r||path[path.length-1])}return o}

function logo(y){const D=(s,x,yy,k)=>{for(let i=6;i;i--)text(g,s,x+i*.7,yy+i*.7,i>4?'#550000':'#aa0000',k);text(g,s,x,yy,'#ffff55',k)};D('BOOMER',6,y,6);
 for(let i=6;i;i--)text(g,'CODE',55+i*.7,y+47+i*.7,i>4?'#004444':'#008888',6);text(g,'CODE',55,y+47,'#55ffff',6)}
const BOOT=['BOOMER-BIOS V1.9.91','(C) BEFORE YOU WERE BORN','','CPU : 486 DX 33 MHZ','RAM : 640K. OUGHT TO BE ENOUGH.','AI  : NOT FOUND. GOOD.','','C:\\>CD VIBES','C:\\VIBES>BOOMER.EXE','LOADING...'];
let hits=[];
function button(s,y,id,c='#55ff55',w=200){const x=152-w/2;g.fillStyle='#555';g.fillRect(x+3,y+3,w,24);g.fillStyle=c;g.fillRect(x,y,w,24);ctext(g,s,y+8,'#000');hits.push({x,y,w,h:24,id})}
function draw(){hits=[];g.fillStyle='#000';g.fillRect(0,0,VW,VH);const s=G.st,t=G.t;
 if(s==='boot'){let n=t*48|0;BOOT.forEach((l,i)=>{if(n>0){text(g,l.slice(0,n),12,16+i*14,i<2?'#fff':i>6?'#55ff55':'#aaa')}n-=l.length+5});if((t*4|0)%2){g.fillStyle='#aaa';g.fillRect(12,16+BOOT.length*14,8,8)}return}
 if(s==='title'){g.fillStyle='#0000aa';g.fillRect(0,0,VW,214);g.fillStyle='#000088';for(let y=0;y<214;y+=4)g.fillRect(0,y,VW,1);
  logo(12);
  // the chase
  g.fillStyle='#555';g.fillRect(0,196,VW,18);g.fillStyle='#aaa';g.fillRect(0,196,VW,2);
  const run=t*62%760-230,ids=['carl','rita','gary','vince','stan'];
  ids.forEach((id,i)=>man(id,run+96+i*46,138,3,1));man('hero',run-6,138,3,1);
  if(run>-60&&run<200){g.fillStyle='#fff';g.fillRect(Math.max(4,run+92),118,92,14);text(g,'AI IS SLOP!',Math.max(4,run+92)+3,121,'#aa0000')}
  g.fillStyle='#aaaaaa';g.fillRect(0,VH-13,VW,13);text(g,'SHAREWARE. COPY ME!',6,VH-10,'#000');text(g,'HI '+String(G.hi).padStart(6,'0'),226,VH-10,'#0000aa');ctext(g,'YOU ARE THE VIBE CODER.',222,'#ff55ff');ctext(g,'CATCH THE BOOMER CODERS.',234);ctext(g,'DRAG THEM TO THE CAGE.',246);
  const row=[['bug','DODGE'],['spark','POWER'],['duck','STOPS'],['card','TOKENS']];row.forEach(([k,l],i)=>{const x=14+i*74,m=SPR[k];g.drawImage(m[0]||m,x,266);text(g,l,x+18,270,'#aaa')});
  button('START GAME',292,'start','#ffff55');
  if(G.best>0&&G.best>=1)button('START AT LEVEL '+(Math.min(G.best,LV.length-1)+1),324,'cont','#55ffff');else ctext(g,'HOLD ARROWS, OR DRAG A FINGER',326,'#aaaaaa');
  ;return}
 if(s==='intro'){const c=cfg(),id=G.card;text(g,'C:\\OFFICE>FIND /BOOMERS',8,8,'#aaaaaa');g.translate(0,18);ctext(g,'LEVEL '+(G.lv+1),16,'#aaa',2);ctext(g,c.n,40,'#ffff55',c.n.length>12?2:2);
  if(id){g.fillStyle='#ffdd99';g.fillRect(32,68,240,226);g.fillStyle='#aa5500';g.fillRect(36,72,232,2);g.fillRect(36,288,232,2);ctext(g,'WANTED',80,'#550000',3);g.fillStyle='#ddaa66';g.fillRect(100,108,104,104);man(id,112,110,5,0);g.fillStyle='#ffdd99';g.fillRect(100,212,104,4);
   ctext(g,CAST[id].n,218,'#aa0000',CAST[id].n.length>14?1:2);WANTED[id].forEach((l,i)=>wrap(l,27).forEach((m,j)=>ctext(g,m,238+i*24+j*10,i?'#000':'#553300')))}
  else{c.who.forEach((k,i)=>man(k,152+(i-c.who.length/2)*42,150,2,1));ctext(g,c.who.length+' BOOMERS. NO MERCY.',210,'#fff')}
  if(t>.5)ctext(g,'TAP OR PRESS ANY KEY',316,'#55ff55');g.setTransform(K,0,0,K,0,0);hits.push({x:0,y:0,w:VW,h:VH,id:'go'});return}
 field();hud();talk();
 if(s==='ready'){box(62,116,180,40,'#ffff55');ctext(g,'HOLD AN ARROW TO MOVE',132)}
 if(s==='pause'){box(62,150,180,56);ctext(g,'PAUSED',164,'#ffff55');ctext(g,'COFFEE BREAK',182);hits.push({x:0,y:0,w:VW,h:VH,id:'unpause'})}
 if(s==='clear'){box(32,202,240,124,'#55ff55');ctext(g,'ALL CAGED!',216,'#55ff55',2);ctext(g,'TOKENS LEFT  +'+G.bonus,244);ctext(g,'BOOMERS CAGED '+G.caged,258);ctext(g,'"MERGED WITHOUT REVIEW"',274,'#ff55ff');if(t>.7){button('NEXT LEVEL',290,'next','#ffff55',160)}}
 if(s==='over'){g.fillStyle='#000c';g.fillRect(0,0,VW,VH);g.fillStyle='#000';g.fillRect(0,312,VW,48);box(12,46,280,262,'#ff5555','#0000aa');ctext(g,'USAGE LIMIT',60,'#ffff55',3);ctext(g,'REACHED',88,'#ffff55',3);ctext(g,'YOUR TOKENS RESET IN 4H 59M',118,'#aaaaaa');
  const rk=rank();ctext(g,'SCORE '+G.score,138,'#fff',2);ctext(g,'BOOMERS CAGED: '+G.caged,160,'#55ff55');ctext(g,'LONGEST LINE: '+G.maxChain,172,'#55ff55');ctext(g,'YOUR JOB TITLE',192,'#aaaaaa');ctext(g,rk,204,'#ff55ff',rk.length>17?1:2);
  if(t>.6){button('TRY AGAIN',230,'again','#ffff55');button(CANSHARE?'SHARE MY SCORE':G.copied?'COPIED! GO PASTE IT':'COPY MY SCORE',264,'copy','#55ffff')}else hits=[];ctext(g,'NO BOOMERS WERE HARMED.',324,'#aaaaaa');ctext(g,'THEY GOT A FREE TRIAL.',336,'#aaaaaa')}}
const rank=()=>RANKS.filter(r=>G.caged>=r[0]).pop()[1];

/* ---------- flow ---------- */
function newGame(lv){Object.assign(G,{score:0,caged:0,maxChain:0,tok:100,lv,copied:0});dispatchEvent(new Event('newgame'));intro()}
function intro(){G.st='intro';G.t=0;const w=cfg().who;G.card=null;for(const id of w)if(!G.seen[id]){G.card=id;G.seen[id]=1;break}G.moved=0;loadLevel();Snd.music('title')}
function act(id){if(id==='start')newGame(0);else if(id==='cont')newGame(Math.min(G.best,LV.length-1));else if(id==='go'){if(G.t>.35){G.st='ready';G.t=0;say('hero',pick(HERO.go),2)}}
 else if(id==='next'){if(G.t>.7){G.lv++;intro()}}else if(id==='again'){G.seen={};newGame(0)}else if(id==='unpause')pause(false);
 else if(id==='copy'){const s=`I caged ${G.caged} boomer coders in BOOMER CODE.\nScore: ${G.score}. Job title: ${rank()}.\nThen I ran out of tokens. Beat that: https://boomercode.grittech.io`;if(CANSHARE){navigator.share({text:s}).catch(()=>{});return}const done=()=>{G.copied=1};const old=()=>{const a=document.createElement('textarea');a.value=s;document.body.append(a);a.select();try{if(document.execCommand('copy'))done()}catch(e){}a.remove();cv.focus()};try{navigator.clipboard.writeText(s).then(done,old)}catch(e){old()}}}
let paused='';function pause(on){letGo();if(on&&(G.st==='play'||G.st==='ready')){paused=G.st;G.st='pause';Snd.music('')}else if(!on&&G.st==='pause')G.st=paused}
function toTitle(){G.st='title';G.t=0;Snd.music('title')}
function confirm_(){if(G.st==='boot')toTitle();else if(G.st==='title')act('start');else if(G.st==='intro')act('go');else if(G.st==='clear')act('next');else if(G.st==='over'&&G.t>.6)act('again');else if(G.st==='pause')pause(false)}
function steer(d){Snd.start();if(G.st==='ready'){G.st='play';G.moved=1}if(G.st==='play'){held=[d,...held.filter(k=>k!==d)].slice(0,2)}else if(G.st==='boot'||G.st==='intro')confirm_()}
const letGo=d=>{held=d==null?[]:held.filter(k=>k!==d)};

const KEY={ArrowUp:0,KeyW:0,ArrowRight:1,KeyD:1,ArrowDown:2,KeyS:2,ArrowLeft:3,KeyA:3};
// true while the reader is in the text below the game: keys then scroll the page as usual
const away=()=>scrollY>innerHeight*.4;
addEventListener('scroll',()=>{if(away())pause(true)},{passive:true});
addEventListener('keydown',e=>{if(away())return;if(e.metaKey||e.ctrlKey||e.altKey)return;if(e.target.tagName==='BUTTON'&&(e.code==='Enter'||e.code==='Space'))return;Snd.start();const d=KEY[e.code];if(d!=null){e.preventDefault();if(!e.repeat)steer(d)}
 else if(e.code==='Enter'||e.code==='Space'){e.preventDefault();if(!e.repeat)confirm_()}else if(e.code==='KeyP'||e.code==='Escape')pause(G.st!=='pause');else if(e.code==='KeyM')sound()});
addEventListener('keyup',e=>{const d=KEY[e.code];if(d!=null)letGo(d)});
let sw=null;
addEventListener('pointerdown',e=>{if(e.pointerType==='touch'&&!document.body.classList.contains('touch')){document.body.classList.add('touch');fit()}if(e.target.closest('button,#info,a'))return;Snd.start();sw={x:e.clientX,y:e.clientY,m:0}});
addEventListener('pointermove',e=>{if(!sw||e.target.closest?.('#pad'))return;const x=e.clientX-sw.x,y=e.clientY-sw.y;if(Math.max(Math.abs(x),Math.abs(y))>16){if(G.st==='play'||G.st==='ready'){letGo();steer(Math.abs(x)>Math.abs(y)?(x>0?1:3):(y>0?2:0))}sw={x:e.clientX,y:e.clientY,m:1}}});
addEventListener('pointerup',e=>{const s=sw;sw=null;if(s)letGo();if(!s||s.m||e.target.closest?.('button'))return;if(G.st==='boot')return confirm_();const r=cv.getBoundingClientRect(),x=(e.clientX-r.left)/r.width*VW,y=(e.clientY-r.top)/r.height*VH;const h=hits.find(h=>x>=h.x-6&&x<=h.x+h.w+6&&y>=h.y-4&&y<=h.y+h.h+4);if(h){Snd.key();act(h.id)}});
addEventListener('pointercancel',()=>{sw=null;letGo()});
const pad=document.getElementById('pad'),pb=[...pad.children];
const press=e=>{const r=pad.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2;if(Math.max(Math.abs(x),Math.abs(y))<12)return;const d=Math.abs(x)>Math.abs(y)?(x>0?1:3):(y>0?2:0);pb.forEach(b=>b.classList.toggle('on',+b.dataset.d===d));if(e.type==='pointerdown'||held[0]!==d){letGo();steer(d)}};
pad.addEventListener('pointerdown',e=>{pad.setPointerCapture(e.pointerId);press(e)});pad.addEventListener('pointermove',e=>{if(pad.hasPointerCapture(e.pointerId))press(e)});for(const k of['pointerup','pointercancel'])pad.addEventListener(k,()=>{pb.forEach(b=>b.classList.remove('on'));letGo()});
addEventListener('contextmenu',e=>{if(!e.target.closest('#info'))e.preventDefault()});
const sb=document.getElementById('snd');const lab=()=>sb.textContent=Snd.on?'Sound on':'Sound off';function sound(){Snd.toggle();lab()}sb.onclick=()=>{sound();cv.focus()};lab();
document.getElementById('pause').onclick=()=>{Snd.start();pause(G.st!=='pause');cv.focus()};
addEventListener('blur',()=>{letGo();pause(true)});document.addEventListener('visibilitychange',()=>{if(document.hidden){pause(true);Snd.suspend()}else if(navigator.userActivation?.hasBeenActive)Snd.start()});

function fit(){const t=document.body.classList.contains('touch'),land=innerWidth>innerHeight&&innerHeight<=560;const bw=t?22:52,bh=(t?15:32)+44;let aw=innerWidth-bw-(t?8:24)-(t&&land?230:0),ah=innerHeight-bh-(t?(land?8:228):24);const dpr=devicePixelRatio||1,z=Math.max(.6,Math.min(aw/VW,ah/VH))*dpr;
 // sharp screens get the exact size; ordinary screens get a whole pixel size when it is nearly as big
 const q=dpr<1.5&&!t&&Math.floor(z)>z*.87?Math.floor(z):z;K=Math.max(1,Math.ceil(q-.02));cv.width=VW*K;cv.height=VH*K;g.setTransform(K,0,0,K,0,0);g.imageSmoothingEnabled=false;cv.style.width=VW*q/dpr+'px';cv.style.height=VH*q/dpr+'px';cv.style.imageRendering=q===K?'pixelated':'auto'}
if(matchMedia('(pointer:coarse)').matches)document.body.classList.add('touch');addEventListener('resize',fit);fit();
let last=0,hand=0;function frame(n){const dt=Math.min(.05,(n-last)/1000||0);last=n;if(!hand){step(dt);if(G.st==='boot'&&G.t>5.2)toTitle();draw()}requestAnimationFrame(frame)}requestAnimationFrame(frame);
window.BC={G,step,draw,act,steer,letGo,hold(a){held=a},manual(){hand=1},makeMap,LV,get s(){return{p,boom,bugs,chain,items,dots,map,dist,pen}},open,bfs,DX,DY,W,intro};
}
