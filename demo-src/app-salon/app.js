// Glow Room salon booking app (GRIT Technologies). Screens, data and behaviour.
{
/* ---------- helpers ---------- */
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const phone=$('#phone');
const buzz=()=>{try{navigator.vibrate&&navigator.vibrate(8)}catch(e){}};
const pad=n=>String(n).padStart(2,'0');
const dkey=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const dparse=k=>{const[y,m,d]=k.split('-').map(Number);return new Date(y,m-1,d)};
const addDays=(d,n)=>{const x=new Date(d);x.setDate(x.getDate()+n);return x};
const DOW=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'],MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const hash=s=>{let h=2166136261;for(const c of s)h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0};
const t12=t=>{let[h,m]=t.split(':').map(Number);const ap=h>=12?'pm':'am';h=h%12||12;return `${h}:${pad(m)}${ap}`};
const addMin=(t,n)=>{let[h,m]=t.split(':').map(Number);m+=n;h+=Math.floor(m/60);m%=60;return `${pad(h)}:${pad(m)}`};

/* ---------- icons ---------- */
const P={
home:'<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>',
spark:'<path d="M12 3l1.8 5.4L19 10l-5.2 1.6L12 17l-1.8-5.4L5 10l5.2-1.6zM19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z"/>',
cal:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M8 3v4M16 3v4M3 10h18"/>',
user:'<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>',
search:'<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
heart:'<path d="M12 20s-7-4.4-9-9a4.8 4.8 0 0 1 9-3 4.8 4.8 0 0 1 9 3c-2 4.6-9 9-9 9z"/>',
plus:'<path d="M12 5v14M5 12h14"/>',back:'<path d="M15 5l-7 7 7 7"/>',
star:'<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',pin:'<path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/>',
check:'<path d="m5 12.5 4.5 4.5L19 7"/>',x:'<path d="M6 6l12 12M18 6 6 18"/>',chev:'<path d="m9 5 7 7-7 7"/>',down:'<path d="m6 9 6 6 6-6"/>',
bell:'<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 20a2 2 0 0 0 4 0"/>',chat:'<path d="M4 5h16v11H9l-5 4z"/>',
filter:'<path d="M4 6h16M7 12h10M10 18h4"/>',share:'<path d="M12 3v12M7 8l5-5 5 5M5 14v6h14v-6"/>',
crown:'<path d="M3 8l4 4 5-7 5 7 4-4-2 11H5z"/>',gift:'<rect x="3" y="9" width="18" height="12" rx="2"/><path d="M12 9v12M3 13h18M12 9S9 3 6.5 5 9 9 12 9zm0 0s3-6 5.5-4S15 9 12 9z"/>',
moon:'<path d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z"/>',card:'<rect x="2" y="5" width="20" height="14" rx="3"/><path d="M2 10h20"/>',
globe:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.5 3 14.5 0 18M12 3c-3 3.5-3 14.5 0 18"/>',
img:'<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="10" r="2"/><path d="m21 16-5-5-9 9"/>',
send:'<path d="M4 12 20 4l-6 16-3-7z"/>',nav:'<path d="M3 11 21 3l-8 18-2-8z"/>',refresh:'<path d="M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7"/>',trash:'<path d="M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14"/>',
nails:'<rect x="6" y="11" width="12" height="10" rx="3"/><path d="M9 11V8h6v3M10.5 8V3h3v5M9 15h6"/>',
hair:'<circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M20 4 8.1 15.9M14.5 14.5 20 20M8.1 8.1 12 12"/>',
lash:'<path d="M3 12c3-4 15-4 18 0M5 11 3.5 8M9 9.5 8.5 6M15 9.5l.5-3.5M19 11l1.5-3M3 12c3 4 15 4 18 0"/><circle cx="12" cy="12" r="2.5"/>',
skin:'<path d="M12 3c4 4 6 7 6 10a6 6 0 0 1-12 0c0-3 2-6 6-10z"/>',
spa:'<path d="M12 20c-5 0-8-3-9-7 3 0 6 1 9 4 3-3 6-4 9-4-1 4-4 7-9 7zM12 17c-2-3-2-7 0-11 2 4 2 8 0 11z"/>',
brush:'<path d="M15 3l6 6-8 8-6-6zM7 11l-3 3c-1 1-1 4-1 7 3 0 6 0 7-1l3-3"/>'};
const I=(n,s=20,w=1.8,fill=false)=>`<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="${fill?'currentColor':'none'}" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round">${P[n]}</svg>`;

/* ---------- data ---------- */
const CITIES={London:{s:'£',r:.79},Dubai:{s:'AED ',r:3.67},'New York':{s:'$',r:1},Paris:{s:'€',r:.92},Singapore:{s:'S$',r:1.34},Sydney:{s:'A$',r:1.52}};
const CATS=[{id:'nails',l:'Nails',ic:'nails',a:'#efc9cc',b:'#c98d94'},{id:'hair',l:'Hair',ic:'hair',a:'#eccdbf',b:'#b98a77'},{id:'lashes',l:'Lash & brow',ic:'lash',a:'#e6ccd6',b:'#a87e92'},{id:'skin',l:'Skin',ic:'skin',a:'#f2d8d4',b:'#c39a96'},{id:'massage',l:'Massage',ic:'spa',a:'#ead6cc',b:'#ae8c7e'},{id:'makeup',l:'Makeup',ic:'brush',a:'#efc2c0',b:'#b9747a'}];
const SALONS=[
{id:'halo',name:'Halo Nail Room',sign:'Nail Room',scr:'Halo studio',tag:'Sculpted gel, 3D art and chrome',cats:['nails'],rt:4.9,rv:1284,km:.8,open:'10:00 to 21:00',closed:1,c1:'#e3b7ba',c2:'#9e5d68',n:'#f3e3d9',addr:'Level 18, Skyline Tower',staff:['mia','zara','yuki'],about:'A pink-lit rooftop studio known for structured gel, hand-painted 3D art and mirror chrome. Every set starts with a five-minute design chat.'},
{id:'velour',name:'Velour Hair Atelier',sign:'Velour',scr:'hair atelier',tag:'Colour, cuts and silk press',cats:['hair'],rt:4.8,rv:932,km:1.4,open:'09:00 to 20:00',closed:0,c1:'#ddb5a2',c2:'#966655',n:'#f3e3d9',addr:'12 Arcade Lane',staff:['leila','sofia','chloe'],about:'Lived-in colour, precision cuts and glossing treatments in a warm amber salon with a champagne bar.'},
{id:'lacquer',name:'Lash & Lacquer',sign:'Lash',scr:'and lacquer',tag:'Lash lifts, brows and nails',cats:['lashes','nails'],rt:4.7,rv:611,km:2.1,open:'10:00 to 19:00',closed:2,c1:'#dcbac8',c2:'#8a5e74',n:'#f3e3d9',addr:'4 Garden Mews',staff:['noor','aisha','zara'],about:'Lash lifts, hybrid sets, brow lamination and quick manicures. Fast, precise, very pink.'},
{id:'petal',name:'Petal Skin Lab',sign:'Petal',scr:'skin lab',tag:'Facials and glass-skin rituals',cats:['skin'],rt:4.9,rv:780,km:2.6,open:'09:00 to 19:00',closed:0,c1:'#ebcbc8',c2:'#a07471',n:'#f3e3d9',addr:'88 Harbour Road',staff:['yuki','chloe','aisha'],about:'Clinical-grade facials with a calm spa feel: hydrafacials, LED therapy and the signature glass-skin ritual.'},
{id:'mirror',name:'Mirror Mirror',sign:'Mirror',scr:'makeup bar',tag:'Event makeup and blowouts',cats:['makeup','hair'],rt:4.6,rv:455,km:3.0,open:'08:00 to 22:00',closed:3,c1:'#e0aeae',c2:'#8c4f56',n:'#f3e3d9',addr:'2 Opera Square',staff:['sofia','noor','leila'],about:'Soft glam, bridal trials and blowouts, open early and late for event days.'},
{id:'still',name:'Still Water Spa',sign:'Still',scr:'water spa',tag:'Massage and body rituals',cats:['massage','skin'],rt:4.8,rv:1022,km:4.2,open:'10:00 to 22:00',closed:0,c1:'#dcc4b9',c2:'#8a6b60',n:'#f3e3d9',addr:'The Glasshouse, Pier 3',staff:['aisha','yuki','mia'],about:'Hot stone, lymphatic and deep-tissue massage beside a candlelit plunge pool.'}];
const SVC={
halo:[['nails','Manicure 3D','90 min · structured gel, 3D patterns',58,90],['nails','Chrome almond set','75 min · mirror chrome, any shade',52,75],['nails','Classic gel manicure','45 min · cuticle care and gel colour',34,45],['nails','French glazed','60 min · micro French with glaze',44,60],['nails','Luxe pedicure','60 min · scrub, mask and gel',48,60],['nails','Nail art add-on','15 min · per hand-painted nail',4,15]],
velour:[['hair','Cut and blow dry','60 min · consultation and style',65,60],['hair','Balayage','180 min · toner and gloss included',210,180],['hair','Silk press','90 min · heat-protected and glossy',85,90],['hair','Root touch-up','75 min · single process',78,75],['hair','Gloss treatment','30 min · shine and tone refresh',40,30]],
lacquer:[['lashes','Lash lift and tint','50 min · lasts 6 to 8 weeks',62,50],['lashes','Hybrid lash set','120 min · soft wispy',120,120],['lashes','Brow lamination','45 min · with shape and tint',55,45],['nails','Express gel','30 min · shape and gel',28,30]],
petal:[['skin','Glass-skin ritual','75 min · signature facial',130,75],['skin','Hydrafacial','60 min · cleanse, extract, hydrate',150,60],['skin','LED therapy','30 min · calm and repair',45,30],['skin','Dermaplaning','40 min · smooth and bright',70,40]],
mirror:[['makeup','Soft glam','60 min · lashes included',85,60],['makeup','Bridal trial','90 min · full look and notes',140,90],['hair','Blowout','45 min · bouncy volume',48,45],['hair','Updo','60 min · event styling',75,60]],
still:[['massage','Hot stone massage','75 min · full body',120,75],['massage','Lymphatic drainage','60 min · de-puff',105,60],['massage','Deep tissue','60 min · focused pressure',98,60],['skin','Body polish','45 min · scrub and oil',70,45]]};
const STY={mia:{n:'Mia Laurent',r:'Nail artist',a:'#c98d94',b:'#c98d94',rt:4.9,f:'12.4k'},zara:{n:'Zara Okafor',r:'3D nail art',a:'#a8636d',b:'#a8636d',rt:5.0,f:'31k'},yuki:{n:'Yuki Tanaka',r:'Chrome and skin',a:'#b39aa6',b:'#b39aa6',rt:4.8,f:'8.9k'},leila:{n:'Leila Haddad',r:'Colourist',a:'#c39283',b:'#c39283',rt:4.9,f:'19k'},sofia:{n:'Sofia Marín',r:'Stylist',a:'#b9747a',b:'#b9747a',rt:4.7,f:'6.1k'},chloe:{n:'Chloe Park',r:'Aesthetician',a:'#a98f8a',b:'#a98f8a',rt:4.8,f:'4.4k'},noor:{n:'Noor Al-Sayed',r:'Lash and brow',a:'#a87e92',b:'#a87e92',rt:4.9,f:'22k'},aisha:{n:'Aisha Rahman',r:'Therapist',a:'#c4a08e',b:'#c4a08e',rt:4.8,f:'3.2k'}};
const INS=[
{id:'i1',t:'Cherry blossom',tags:['Cherry blossom','Cute'],st:'flower',c:['#f1cdd1','#ffffff','#c98d94'],bg:['#f7e4e5','#ebc7cb'],by:'zara',lk:2840,h:1.25},
{id:'i2',t:'Pink chrome',tags:['Chrome','Lucky girl'],st:'chrome',c:['#d9a3aa','#fff','#a8636d'],bg:['#3a2327','#56343a'],by:'yuki',lk:5120,h:1},
{id:'i3',t:'Micro French',tags:['French','Minimal'],st:'french',c:['#ecd8cf','#fbf6f2','#fff'],bg:['#efe5de','#dccbc0'],by:'mia',lk:3310,h:1.15},
{id:'i4',t:'Strawberry glaze',tags:['Glazed','Cute'],st:'glazed',c:['#e3a8ae','#fff','#f3d3d6'],bg:['#f6e1e2','#e5bcc0'],by:'mia',lk:1990,h:1},
{id:'i5',t:'Aura sunset',tags:['Aura','Y2K'],st:'aura',c:['#ecc0b4','#fff','#c98d94'],bg:['#f3dad3','#e2b9b0'],by:'zara',lk:4470,h:1.3},
{id:'i6',t:'Polka pop',tags:['Cute','Y2K'],st:'dots',c:['#c98d94','#fbf2f2','#ffffff'],bg:['#f8eaea','#eccfd1'],by:'noor',lk:1210,h:1.05},
{id:'i7',t:'Berry ombre',tags:['Ombre','Lucky girl'],st:'ombre',c:['#f2d8da','#9e4b58','#fff'],bg:['#3a2327','#56343a'],by:'zara',lk:2650,h:1.2},
{id:'i8',t:'Milky nude',tags:['Minimal','Glazed'],st:'glazed',c:['#eed8cf','#fff','#ffffff'],bg:['#efe4dd','#dac6bc'],by:'mia',lk:3880,h:1},
{id:'i9',t:'Lilac chrome',tags:['Chrome','Aura'],st:'chrome',c:['#cdbfc4','#fff','#9a8590'],bg:['#e6dfe1','#cbbec3'],by:'yuki',lk:2290,h:1.15},
{id:'i10',t:'Red cherry',tags:['Cherry blossom','Lucky girl'],st:'flower',c:['#8e3f3a','#f6ece6','#ffffff'],bg:['#efe1dc','#d6bfb8'],by:'noor',lk:6020,h:1.25},
{id:'i11',t:'Peach French',tags:['French','Cute'],st:'french',c:['#ecd3c4','#c98f78','#fff'],bg:['#f2e6dd','#dfc8b9'],by:'zara',lk:1540,h:1},
{id:'i12',t:'Hot pink ombre',tags:['Ombre','Y2K'],st:'ombre',c:['#f3dde0','#b9606d','#fff'],bg:['#f3dfe0','#e0b8bd'],by:'mia',lk:3730,h:1.1}];
const TAGS=['Cherry blossom','Cute','Lucky girl','Chrome','French','Minimal','Glazed','Aura','Ombre','Y2K'];
const REVS=[['Hana K.','Tokyo',5,'Booked at midnight for the next morning. The inspo board meant zero explaining, my set came out exactly like the photo.'],['Amara O.','Lagos',5,'Gorgeous space and the deposit flow is so clear. Got a reminder and a confirmation within minutes.'],['Elena R.','Madrid',4,'Lovely team, slightly behind schedule but the result was worth it.'],['Priya S.','Toronto',5,'The stylist asked about my inspo before I even sat down. Five stars.']];

/* ---------- state ---------- */
const KEY='glowroom.v4';
const today=new Date();today.setHours(0,0,0,0);
const seed=()=>({ob:false,name:'',city:'London',theme:'light',cat:null,favs:['halo'],saved:['i2','i5'],follow:['zara'],notif:true,member:false,pts:640,bookings:[
{id:'b1',salon:'halo',svc:[0],sty:'zara',insp:['i1','i5','i10','i4'],date:dkey(addDays(today,2)),time:'17:00',total:58,dep:29,status:'confirmed',rated:false,note:'',chat:[]},
{id:'b2',salon:'velour',svc:[0],sty:'leila',insp:[],date:dkey(addDays(today,-12)),time:'11:00',total:65,dep:33,status:'done',rated:false,note:'',chat:[]},
{id:'b3',salon:'petal',svc:[2],sty:'chloe',insp:[],date:dkey(addDays(today,-40)),time:'15:30',total:45,dep:23,status:'done',rated:true,note:'',chat:[]}],uploads:[]});
let S;
try{S=window.claude?.hot?.data?.S||JSON.parse(localStorage.getItem(KEY))}catch(e){}
if(!S||!S.bookings)S=seed();
let F=null; // booking flow
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}};
window.claude?.hot?.snapshot?.(()=>({S}));
const sal=id=>SALONS.find(s=>s.id===id);
const C=()=>CITIES[S.city]||CITIES.London;
const money=(usd,exact)=>{const c=C(),v=usd*c.r;return c.s+(exact?(Math.ceil(v)-.01).toFixed(2):Math.round(v).toLocaleString())};

/* ---------- images: optional real photos from img/ (see manifest) ---------- */
let IMG=new Set();
const pic=(k,fb,cls='',st='')=>`<div class="ph ${cls}" style="${st}">${fb}${IMG.has(k)?`<img src="img/${k}.jpg" alt="" loading="lazy">`:''}</div>`;
const cover=s=>pic('salon-'+s.id,`<div class="cover" style="--c1:${s.c1};--c2:${s.c2};--n:${s.n}"><div class="neon">${esc(s.sign)}</div><div class="scr">${esc(s.scr)}</div></div>`);
const av=(id,sz=48)=>{const t=STY[id];if(!t)return `<div class="av" style="width:${sz}px;height:${sz}px">${I('spark',sz*.45)}</div>`;return `<div class="av" style="width:${sz}px;height:${sz}px;--a:${t.a};--b:${t.b};font-size:${sz*.4}px">${t.n.split(' ').map(w=>w[0]).join('')}${IMG.has('stylist-'+id)?`<img src="img/stylist-${id}.jpg" alt="">`:''}</div>`};

/* procedural nail art */
const nail=(it)=>{
  if(it.up)return `<img src="${it.up}" alt="" style="width:100%;height:100%;object-fit:cover">`;
  if(IMG.has('inspo-'+it.id))return `<img src="img/inspo-${it.id}.jpg" alt="" style="width:100%;height:100%;object-fit:cover">`;
  const id='n'+it.id,[b,t,a]=it.c,H=Math.round(200*it.h);
  const N='M-13 18C-13-14-6-38 0-46 6-38 13-14 13 18 13 26-13 26-13 18Z';
  let fill=b,extra='';
  if(it.st==='ombre')fill=`url(#${id}g)`;
  if(it.st==='chrome')fill=`url(#${id}c)`;
  if(it.st==='aura')fill=`url(#${id}a)`;
  if(it.st==='french')extra=`<ellipse cx="0" cy="-48" rx="24" ry="30" fill="${t}"/>`;
  if(it.st==='dots')extra=[[-6,-20],[5,-8],[-4,4],[6,-30]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="3" fill="${t}"/>`).join('');
  if(it.st==='flower')extra=`<g transform="translate(2,-12)">${[0,72,144,216,288].map(r=>`<ellipse rx="3.2" ry="5.5" cy="-5" fill="${t}" transform="rotate(${r})"/>`).join('')}<circle r="2.4" fill="${a}"/></g>`;
  const fingers=[[48,H*.62,-20,0],[84,H*.5,-7,1],[120,H*.48,6,2],[156,H*.58,19,3]];
  const skin=it.bg[0]==='#3a2327'?['#c98e72','#a86d55']:['#f2c7ae','#dba185'];
  return `<svg viewBox="0 0 200 ${H}" preserveAspectRatio="xMidYMid slice" style="width:100%;height:100%"><defs>
  <linearGradient id="${id}b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${it.bg[0]}"/><stop offset="1" stop-color="${it.bg[1]}"/></linearGradient>
  <linearGradient id="${id}s" x1="0" x2="1"><stop offset="0" stop-color="${skin[1]}"/><stop offset=".35" stop-color="${skin[0]}"/><stop offset="1" stop-color="${skin[1]}"/></linearGradient>
  <linearGradient id="${id}g" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="${b}"/><stop offset="1" stop-color="${t}"/></linearGradient>
  <linearGradient id="${id}c" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset=".35" stop-color="#fff"/><stop offset=".55" stop-color="${b}"/><stop offset=".8" stop-color="${a}"/><stop offset="1" stop-color="#fff"/></linearGradient>
  <radialGradient id="${id}a" cy=".35"><stop offset="0" stop-color="${a}"/><stop offset=".6" stop-color="${b}"/><stop offset="1" stop-color="${t}"/></radialGradient>
  <clipPath id="${id}k"><path d="${N}"/></clipPath></defs>
  <rect width="200" height="${H}" fill="url(#${id}b)"/><circle cx="160" cy="30" r="60" fill="#fff" opacity=".18"/>
  ${fingers.map(([x,y,r,i])=>`<g transform="translate(${x} ${y}) rotate(${r})"><rect x="-17" y="-4" width="34" height="${H}" rx="17" fill="url(#${id}s)"/><g clip-path="url(#${id}k)"><rect x="-20" y="-50" width="40" height="80" fill="${fill}"/>${(it.st==='flower'&&i%2)||it.st!=='flower'?extra:''}</g><path d="M-8 6C-9-12-5-30 0-38" stroke="#fff" stroke-width="2.5" fill="none" opacity=".55" stroke-linecap="round"/></g>`).join('')}
  </svg>`};

/* ---------- island toast ---------- */
let itm;
const toast=(title,body='',icon='check')=>{const isl=$('#island');$('.ib',isl).innerHTML=`<span class="dot">${I(icon,20,2.2)}</span><span><b>${esc(title)}</b><small>${esc(body)}</small></span>`;isl.classList.add('open');buzz();clearTimeout(itm);itm=setTimeout(()=>isl.classList.remove('open'),3200)};
$('#island').onclick=()=>$('#island').classList.remove('open');

/* ---------- theme ---------- */
const applyTheme=()=>{const r=document.documentElement.dataset.theme;const dark=S.theme==='night'||(S.theme==='auto'&&(r?r==='dark':matchMedia('(prefers-color-scheme: dark)').matches));phone.classList.toggle('day',!dark)};
new MutationObserver(applyTheme).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});

const ARW='<span class="knob"><svg viewBox="0 0 32 32" width="28" height="28"><path fill="url(#gbA)" d="M4 15a1 1 0 0 0 1 1h19.586l-4.292 4.292a1 1 0 0 0 1.414 1.414l6-6a.99.99 0 0 0 .292-.702V15c0-.13-.026-.26-.078-.382a.99.99 0 0 0-.216-.324l-6-6a1 1 0 0 0-1.414 1.414L24.586 14H5a1 1 0 0 0-1 1z"/></svg></span>';
const deco=r=>$$('button.btn.pri',r).forEach(b=>{if(!b.querySelector('.knob,.ld'))b.insertAdjacentHTML('beforeend',ARW)});
new MutationObserver(()=>deco(phone)).observe(phone,{childList:true,subtree:true});
/* ---------- router ---------- */
let stack=[],tab='home';
const R={};
const tabsEl=$('#tabs'),pagesEl=$('#pages');
const mk=(name,arg,cls='')=>{const el=document.createElement('div');el.className='page '+cls;el.dataset.v=name;el._arg=arg;pagesEl.appendChild(el);draw(el);return el};
const draw=el=>{const st=el.scrollTop;el.innerHTML=R[el.dataset.v](el._arg,el);deco(el);el._after&&el._after(el);el.scrollTop=st;tabsEl.classList.toggle('hide',stack.length>1||['book'].includes(stack.at(-1)?.dataset.v))};
const top_=()=>stack.at(-1);
const refresh=()=>{save();stack.forEach(draw);drawTabs()};
const go=(name,arg)=>{buzz();const prev=top_();const el=mk(name,arg,'in solid');prev&&prev.classList.add('under');stack.push(el);drawTabs();el.addEventListener('animationend',()=>el.classList.remove('in'),{once:true})};
const back=()=>{if(stack.length<2)return;buzz();const el=stack.pop();el.classList.add('out');const p=top_();p.classList.remove('under');draw(p);el.addEventListener('animationend',()=>el.remove(),{once:true});drawTabs()};
const setTab=t=>{tab=t;stack.forEach(e=>e.remove());stack=[mk(t,null,'fade')];drawTabs()};
let lastX=0;const TABS=[['home','home'],['inspo','spark'],['bookings','cal'],['profile','user']];
const drawTabs=()=>{const i=TABS.findIndex(t=>t[0]===tab);const up=S.bookings.some(b=>b.status==='unconfirmed');tabsEl.innerHTML=`<i class="blob"><b></b></i>`+TABS.map(([t,ic])=>`<button class="t ${t===tab?'on':''}" data-tab="${t}" aria-label="${t}">${I(ic,22,1.9)}${t==='bookings'&&up?'<i class="bd"></i>':''}</button>`).join('');const bl=$('.blob',tabsEl);bl.style.transition='none';bl.style.transform=`translateX(${lastX}px)`;requestAnimationFrame(()=>requestAnimationFrame(()=>{const b=$$('.t',tabsEl)[i];const x=b.offsetLeft;bl.style.transition='';bl.style.transform=`translateX(${x}px)`;if(x!==lastX){bl.classList.add('mv');setTimeout(()=>bl.classList.remove('mv'),620)}lastX=x}));tabsEl.classList.toggle('hide',stack.length>1)};

/* ---------- views ---------- */
const greet=()=>{const h=new Date().getHours();return h<12?'Good morning':h<18?'Good afternoon':'Good evening'};
const upcoming=()=>S.bookings.filter(b=>['confirmed','unconfirmed'].includes(b.status)&&new Date(dparse(b.date).getTime()+toMin(b.time)*6e4)>new Date()).sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time));
const toMin=t=>{const[h,m]=t.split(':').map(Number);return h*60+m};
const dur=b=>b.svc.reduce((s,i)=>s+SVC[b.salon][i][4],0);
const svcNames=b=>b.svc.map(i=>SVC[b.salon][i][1]).join(', ');
const fdate=k=>{const d=dparse(k);return `${DOW[d.getDay()]} ${d.getDate()} ${MON[d.getMonth()]}`};
const stars=n=>'★'.repeat(Math.round(n))+'☆'.repeat(5-Math.round(n));
const statusPill=s=>({unconfirmed:'<span class="pill warn">Unconfirmed</span>',confirmed:'<span class="pill ok">Confirmed</span>',cancelled:'<span class="pill bad">Cancelled</span>',done:'<span class="pill">Completed</span>'}[s]);

R.home=(a,el)=>{el._after=e=>{const h=$('#feat',e);if(!h)return;const cf=()=>{const c=h.scrollLeft+h.clientWidth/2;for(const card of h.children){if(!card.offsetWidth)continue;const m=card.offsetLeft+card.offsetWidth/2;const o=Math.max(-1.6,Math.min(1.6,(m-c)/card.offsetWidth));card.style.transform=`rotateY(${-o*30}deg) scale(${1-Math.abs(o)*.12}) translateZ(${-Math.abs(o)*50}px)`;card.style.zIndex=10-Math.round(Math.abs(o)*5);card.style.filter=`brightness(${1-Math.abs(o)*.25})`}};h.scrollLeft=el._fl||0;h.onscroll=()=>{el._fl=h.scrollLeft;requestAnimationFrame(cf)};cf()};
  const nx=upcoming()[0];
  const list=SALONS.filter(s=>!S.cat||s.cats.includes(S.cat));
  let cd='';
  if(nx){const ms=dparse(nx.date).getTime()+toMin(nx.time)*6e4-Date.now();const d=Math.floor(ms/864e5),h=Math.floor(ms%864e5/36e5),m=Math.floor(ms%36e5/6e4);cd=`<div class="cd"><span>${d}<small>days</small></span><span>${h}<small>hrs</small></span><span>${m}<small>min</small></span></div>`}
  return `<div class="rise">
  <div class="top" style="--i:0"><div><div class="sub">${greet()}</div><h1 class="disp shine" style="font-size:40px">${esc(S.name||'Gorgeous')}</h1></div><span class="sp"></span>
    <button class="loc glass tap" data-act="city">${I('pin',16)}${esc(S.city)}</button>
    <button class="ib-btn glass" data-act="notifs" aria-label="Notifications">${I('bell',20)}</button></div>
  <button class="search glass tap" style="--i:1" data-go="search">${I('search',20)}<span>Search salons, services, looks</span><span class="f">${I('filter',18)}</span></button>
  ${nx?`<div class="next glass live" style="--i:2" data-go="ticket" data-arg="${nx.id}">${pic('salon-'+nx.salon,`<div class="cover" style="--c1:${sal(nx.salon).c1};--c2:${sal(nx.salon).c2};--n:${sal(nx.salon).n};--fs:16px"><div class="neon">${esc(sal(nx.salon).sign)}</div></div>`)}<div class="bd"><div class="row"><span class="lbl">Next appointment</span><span class="sp"></span>${statusPill(nx.status)}</div><b>${esc(svcNames(nx))}</b><div class="sub">${fdate(nx.date)} · ${t12(nx.time)} · ${esc(sal(nx.salon).name)}</div>${cd}</div></div>`:''}
  <div class="sec" style="--i:3"><h2 class="h2">Treat <em>yourself</em></h2></div>
  <div class="hs cats" style="--i:3">${CATS.map((c,k)=>`<button class="cat ${S.cat===c.id?'on':''}" data-cat="${c.id}"><span class="orb" style="--a:${c.a};--b:${c.b};--k:${k}">${IMG.has('cat-'+c.id)?`<img src="img/cat-${c.id}.jpg" alt="">`:`<span style="color:#fff">${I(c.ic,26,1.7)}</span>`}</span>${c.l}</button>`).join('')}</div>
  <div class="sec" style="--i:4"><h2 class="h2">${S.cat?CATS.find(c=>c.id===S.cat).l:'Featured'} <em>near you</em></h2><a data-go="all">See all</a></div>
  <div class="hs" id="feat" style="--i:4">${list.map(s=>`<div class="feat" data-salon="${s.id}">${cover(s)}<span class="pill rt">${I('star',12,2,true)} ${s.rt}</span><button class="ib-btn glass fav" data-fav="${s.id}" aria-label="Favourite">${I('heart',20,1.9,S.favs.includes(s.id))}</button><div class="meta glass"><b>${esc(s.name)}</b><div style="font-size:12px;opacity:.85">${esc(s.tag)}</div><div class="row" style="font-size:12px;margin-top:6px;gap:8px">${I('pin',13)} ${s.km} km<span class="sp"></span>from ${money(Math.min(...SVC[s.id].map(x=>x[3]).filter(x=>x>10)))}</div></div></div>`).join('')||'<div class="empty">No salons in this category yet.</div>'}</div>
  ${S.member?'':`<div class="ad glass" style="--i:5"><div class="ph">${IMG.has('ad')?'<img src="img/ad.jpg" alt="">':''}</div><div style="flex:1"><div class="lbl">Sponsored</div><b>Rose cuticle oil, 2 for 1</b><div class="sub">Shop the salon favourite</div></div><button class="chip glass" data-act="plus">Remove ads</button></div>`}
  <div class="sec" style="--i:6"><h2 class="h2">Trending <em>inspo</em></h2><a data-tab-go="inspo">Explore</a></div>
  <div class="hs" style="--i:6">${INS.slice(0,8).map(it=>`<div class="mini ph" data-ins="${it.id}" style="border-radius:24px">${nail(it)}</div>`).join('')}</div>
  <div class="sec" style="--i:7"><h2 class="h2">All <em>salons</em></h2><span class="sub">${list.length} open now</span></div>
  <div class="list" style="--i:7">${list.map(s=>`<div class="it glass" data-salon="${s.id}">${cover(s)}<div style="flex:1"><b>${esc(s.name)}</b><div class="sub">${esc(s.tag)}</div><div class="row sub" style="gap:6px;margin-top:4px"><span class="stars">★</span>${s.rt} (${s.rv}) · ${s.km} km</div></div>${I('chev',18)}</div>`).join('')}</div>
  </div>`};

R.all=()=>`<div class="row"><button class="ib-btn glass" data-back>${I('back')}</button><h1 class="h2">All salons</h1></div><div class="list rise" style="margin-top:18px">${SALONS.map((s,i)=>`<div class="it glass" style="--i:${i}" data-salon="${s.id}">${cover(s)}<div style="flex:1"><b>${esc(s.name)}</b><div class="sub">${esc(s.tag)}</div><div class="sub">${s.km} km · open ${s.open}</div></div>${I('chev',18)}</div>`).join('')}</div>`;

R.favs=()=>{const l=SALONS.filter(s=>S.favs.includes(s.id));return `<div class="row"><button class="ib-btn glass" data-back>${I('back')}</button><h1 class="h2">Favourite salons</h1></div><div class="list rise" style="margin-top:18px">${l.map((s,i)=>`<div class="it glass" style="--i:${i}" data-salon="${s.id}">${cover(s)}<div style="flex:1"><b>${esc(s.name)}</b><div class="sub">${esc(s.tag)}</div></div><button class="ib-btn" data-fav="${s.id}" style="color:var(--rose)">${I('heart',20,1.9,true)}</button></div>`).join('')||'<div class="empty">Tap the heart on any salon to keep it here.</div>'}</div>`};

R.search=(a,el)=>{el._after=e=>{const i=$('#q',e);i.value=el._q||'';if(!el._focused){el._focused=1;setTimeout(()=>i.focus(),350)}};const q=(el._q||'').toLowerCase().trim();
  const ss=q?SALONS.filter(s=>(s.name+s.tag+s.cats.join()).toLowerCase().includes(q)):[];
  const sv=q?SALONS.flatMap(s=>SVC[s.id].map((x,i)=>({s,x,i}))).filter(o=>o.x[1].toLowerCase().includes(q)):[];
  const ins=q?INS.filter(it=>(it.t+it.tags.join()).toLowerCase().includes(q)):[];
  return `<div class="row"><button class="ib-btn glass" data-back>${I('back')}</button><div class="search glass" style="margin:0;flex:1;height:48px">${I('search',18)}<input id="q" placeholder="Try chrome, balayage, facial" style="border:0;background:none;outline:none;flex:1;font-size:16px" autocomplete="off"></div></div>
  ${!q?`<div class="sec"><span class="lbl">Popular right now</span></div><div style="display:flex;flex-wrap:wrap;gap:8px">${['Chrome','Lash lift','Balayage','French','Facial','Hot stone','Glazed','Soft glam'].map(t=>`<button class="chip glass" data-q="${t}">${t}</button>`).join('')}</div>`:''}
  ${ss.length?`<div class="sec"><span class="lbl">Salons</span></div><div class="list">${ss.map(s=>`<div class="it glass" data-salon="${s.id}">${cover(s)}<div style="flex:1"><b>${esc(s.name)}</b><div class="sub">${esc(s.tag)}</div></div></div>`).join('')}</div>`:''}
  ${sv.length?`<div class="sec"><span class="lbl">Services</span></div>${sv.map(o=>`<div class="svc glass" style="border-radius:22px;padding:12px 14px;margin-bottom:8px;cursor:pointer" data-qs="${o.s.id}:${o.i}"><div style="flex:1"><b>${esc(o.x[1])}</b><div class="sub">${esc(o.s.name)} · ${esc(o.x[2])}</div></div><b>${money(o.x[3])}</b></div>`).join('')}`:''}
  ${ins.length?`<div class="sec"><span class="lbl">Looks</span></div><div class="hs">${ins.map(it=>`<div class="mini ph" data-ins="${it.id}">${nail(it)}</div>`).join('')}</div>`:''}
  ${q&&!ss.length&&!sv.length&&!ins.length?`<div class="empty">Nothing for “${esc(q)}” yet.</div>`:''}`};

R.salon=(id,el)=>{const s=sal(id),t=el._t||0;
  el._after=e=>{const h=$('.hero .ph',e);e.onscroll=()=>{const y=e.scrollTop;h.style.transform=`translateY(${y*.45}px) scale(${1+Math.max(0,-y)/400})`}};
  const sel=F&&F.salon===id?F.svc:[];
  const body=[
  ()=>SVC[id].map((x,i)=>`<div class="svc"><div style="flex:1"><b>${esc(x[1])}</b><div class="sub">${esc(x[2])}</div></div><b style="margin-right:6px">${money(x[3])}</b><button class="add ${sel.includes(i)?'on':''}" data-svc="${id}:${i}" aria-label="Add">${I(sel.includes(i)?'check':'plus',18,2.2)}</button></div>`).join(''),
  ()=>`<div class="staff">${s.staff.map(k=>`<div class="stf glass"><span class="ring">${av(k,64)}</span><b style="display:block;margin-top:8px">${STY[k].n}</b><div class="sub">${STY[k].r}</div><div class="sub"><span class="stars">★</span> ${STY[k].rt} · ${STY[k].f} followers</div><button class="chip ${S.follow.includes(k)?'on':'glass'}" style="margin-top:10px;height:32px" data-follow="${k}">${S.follow.includes(k)?'Following':'Follow'}</button></div>`).join('')}</div>`,
  ()=>`<div class="row" style="margin-bottom:6px"><span class="disp">${s.rt}</span><div><div class="stars">${stars(s.rt)}</div><div class="sub">${s.rv.toLocaleString()} verified reviews</div></div></div>${REVS.map(r=>`<div class="rev"><div class="row"><b>${r[0]}</b><span class="sub">${r[1]}</span><span class="sp"></span><span class="stars">${stars(r[2])}</span></div><div style="margin-top:4px">${r[3]}</div></div>`).join('')}`,
  ()=>`<p style="margin-top:0">${esc(s.about)}</p><div class="opt" style="cursor:default">${I('pin')}<span>${esc(s.addr)}, ${esc(S.city)}</span></div><div class="opt" style="cursor:default">${I('clock')}<span>Open ${s.open}, closed ${['Sundays','Mondays','Tuesdays','Wednesdays'][s.closed]}</span></div><div class="opt" data-act="dir">${I('nav')}<span>Get directions</span><span class="sp"></span>${I('chev',16)}</div>`][t]();
  const n=sel.length,tot=sel.reduce((a,i)=>a+SVC[id][i][3],0);
  return `<div class="hero">${cover(s)}<div class="hbar"><button class="ib-btn glass" data-back aria-label="Back">${I('back')}</button><span class="sp"></span><button class="ib-btn glass" data-act="share" aria-label="Share">${I('share',19)}</button><button class="ib-btn glass" data-fav="${id}" aria-label="Favourite">${I('heart',20,1.9,S.favs.includes(id))}</button></div></div>
  <div class="panel glass"><div class="row"><div style="flex:1"><h1 class="disp" style="font-size:32px">${esc(s.name)}</h1><div class="sub">${esc(s.tag)}</div></div></div>
  <div class="row sub" style="margin-top:10px;gap:14px;flex-wrap:wrap"><span><span class="stars">★</span> ${s.rt} (${s.rv})</span><span>${I('pin',14)}</span><span style="margin-left:-10px">${s.km} km</span><span class="pill ok">Open now</span></div>
  <div class="seg" style="--n:4"><i class="th" style="width:calc((100% - 8px)/4);transform:translateX(${t*100}%)"></i>${['Services','Team','Reviews','About'].map((x,i)=>`<button class="${i===t?'on':''}" data-stab="${i}">${x}</button>`).join('')}</div>
  <div class="stepw" style="min-height:300px">${body}</div></div>
  <div class="sbar glass ${n?'show':''}"><div style="flex:1"><b>${n} service${n===1?'':'s'}</b><div class="sub">${money(tot)} · ${sel.reduce((a,i)=>a+SVC[id][i][4],0)} min</div></div><button class="btn pri" data-act="startflow">Book now</button></div>
`};

/* ---------- booking flow ---------- */
const steps=()=>{const s=sal(F.salon);const a=['svc','sty'];if(s.cats.includes('nails')||s.cats.includes('lashes'))a.push('ins');a.push('time','pay');return F.resched?['time','pay']:a};
const newFlow=(salon,o={})=>{F={salon,svc:[],sty:null,insp:[],date:null,time:null,note:'',pay:'apple',promo:'',promoOk:false,step:0,dir:1,tags:[],...o}};
const fTotal=()=>{const sub=F.svc.reduce((a,i)=>a+SVC[F.salon][i][3],0);const disc=(F.promoOk?.1:0)*sub+(S.member?.15:0)*sub;const tot=sub-disc;return{sub,disc,tot,dep:S.member?0:Math.round(tot*50)/100}};
const slotsFor=(dk)=>{const out=[];const now=new Date();for(let m=600;m<=1170;m+=30){const t=`${pad(m/60|0)}:${pad(m%60)}`;const past=dk===dkey(now)&&m<=now.getHours()*60+now.getMinutes()+30;const taken=hash(F.salon+(F.sty||'any')+dk+t)%3===0;out.push({t,off:past||taken})}return out};
R.book=()=>{if(!F)return '';const st=steps(),k=st[F.step],s=sal(F.salon);
  const titles={svc:['Choose services','Pick one or more'],sty:['Choose your stylist','Or let us match you'],ins:['Add Inspo','The reference for your stylist'],time:[F.resched?'Pick a new time':'Pick a time','Live availability'],pay:[F.resched?'Confirm new time':'Review and pay','Almost yours']};
  let body='',ok=true;
  if(k==='svc'){ok=F.svc.length>0;body=`<div class="glass card" style="padding:4px 16px">${SVC[F.salon].map((x,i)=>`<div class="svc"><div style="flex:1"><b>${esc(x[1])}</b><div class="sub">${esc(x[2])}</div></div><b style="margin-right:6px">${money(x[3])}</b><button class="add ${F.svc.includes(i)?'on':''}" data-fsvc="${i}">${I(F.svc.includes(i)?'check':'plus',18,2.2)}</button></div>`).join('')}</div>`}
  if(k==='sty'){ok=!!F.sty;body=`<div class="staff"><div class="stf glass ${F.sty==='any'?'on live':''}" data-sty="any"><span class="ring"><div class="av" style="width:64px;height:64px">${I('spark',28)}</div></span><b style="display:block;margin-top:8px">Anyone</b><div class="sub">Earliest available</div></div>${s.staff.map(k=>`<div class="stf glass ${F.sty===k?'on live':''}" data-sty="${k}"><span class="ring">${av(k,64)}</span><b style="display:block;margin-top:8px">${STY[k].n}</b><div class="sub">${STY[k].r}</div><div class="sub"><span class="stars">★</span> ${STY[k].rt}</div></div>`).join('')}</div>`}
  if(k==='ins'){const sty=F.sty&&F.sty!=='any'?F.sty:s.staff[0];const items=[...S.uploads.map(u=>({id:u.id,up:u.src,t:'Your photo',tags:[]})),...INS.filter(it=>!F.tags.length||F.tags.some(t=>it.tags.includes(t)))];
    body=`<div class="hs" style="gap:8px;padding-bottom:12px">${TAGS.map(t=>`<button class="chip ${F.tags.includes(t)?'on':'glass'}" data-ftag="${t}">${t}${F.tags.includes(t)?I('x',14,2.2):''}</button>`).join('')}</div>
    <div class="ins"><div class="artist"><span class="ring">${av(sty,64)}</span><b>${STY[sty].n}</b><span style="font-size:11px;opacity:.85">${STY[sty].f} followers</span><button class="chip" style="background:#2b0f1d;color:#fff;height:30px" data-follow="${sty}">${S.follow.includes(sty)?'Following':'Follow'}</button></div>
    <div class="up" data-act="upload">${I('img',26)}Upload your own<span class="sub" style="font-weight:500">Screenshots welcome</span></div>
    ${items.map(it=>`<div class="insc ${F.insp.includes(it.id)?'on':''}" data-fins="${it.id}"><div class="ph">${nail(it)}</div><button class="hrt" data-save="${it.id}" aria-label="Save">${I('heart',18,2,S.saved.includes(it.id))}</button><span class="pls">${I('plus',16,2.4)}</span></div>`).join('')}</div>
    <p class="fine">${F.insp.length?F.insp.length+' added. ':''}Inspo is optional, skip if you like.</p>`}
  if(k==='time'){if(!F.date){let d=new Date(today);while(d.getDay()===s.closed)d=addDays(d,1);F.date=dkey(d)}ok=!!F.time;const dd=dparse(F.date);const sl=slotsFor(F.date);const grp=[['Morning',0,4],['Afternoon',4,14],['Evening',14,99]];
    body=`<div class="row" style="margin-bottom:10px"><span class="h2">${MON[dd.getMonth()]} ${dd.getFullYear()}</span><span class="sp"></span><span class="sub">${s.open}</span></div>
    <div class="hs dates" id="dates">${Array.from({length:28},(_,i)=>{const d=addDays(today,i),kk=dkey(d);return `<button class="dt ${kk===F.date?'on':'glass'}" data-date="${kk}" ${d.getDay()===s.closed?'disabled':''}>${i===0?'Today':DOW[d.getDay()]}<b>${d.getDate()}</b></button>`}).join('')}</div>
    ${grp.map(([g,a,b])=>{const x=sl.slice(a,b);return `<div class="lbl" style="margin:14px 2px 8px">${g}</div><div class="slots">${x.map(o=>`<button class="sl ${F.time===o.t?'on':'glass'}" data-time="${o.t}" ${o.off?'disabled':''}>${t12(o.t).replace(/:00/,'')}</button>`).join('')}</div>`}).join('')}`}
  if(k==='pay'){const T=fTotal();const svc=SVC[F.salon][F.svc[0]];const ins=F.insp.map(id=>INS.find(i=>i.id===id)||{...S.uploads.find(u=>u.id===id),up:S.uploads.find(u=>u.id===id)?.src}).filter(x=>x&&(x.c||x.up));const d=dparse(F.date);
    body=`<div class="glass card rcard live"><div class="rtop">${pic('salon-'+F.salon,`<div class="cover" style="--c1:${s.c1};--c2:${s.c2};--n:${s.n};--fs:18px"><div class="neon">${esc(s.sign)}</div></div>`)}<div style="flex:1;padding-top:4px"><span class="pill">Unconfirmed</span><b style="display:block;margin-top:8px;font-size:16px">${esc(svc[1])}${F.svc.length>1?` +${F.svc.length-1}`:''}</b><div style="font-size:12px;opacity:.85">${esc(s.name)}</div><div class="row" style="gap:8px;margin-top:8px">${F.sty==='any'?'':av(F.sty,30)}<span style="font-size:12px">Stylist: ${F.sty==='any'?'Earliest available':STY[F.sty].n}</span></div></div></div>
    <div class="row" style="padding:16px 18px;align-items:flex-start"><div style="flex:1"><div class="lbl">Added inspo</div><div class="row" style="gap:6px;margin-top:8px">${ins.length?`<div class="stack">${ins.slice(0,4).map(it=>`<div>${nail(it)}</div>`).join('')}</div>${ins.length>4?`<span class="sub">+${ins.length-4} more</span>`:''}`:'<span class="sub">None</span>'}</div></div><div style="width:1px;align-self:stretch;background:var(--hair)"></div><div style="flex:1;padding-left:14px"><div class="lbl">Selected date</div><b style="display:block;margin-top:6px">${DOW[d.getDay()]} ${pad(d.getDate())}.${pad(d.getMonth()+1)}.${String(d.getFullYear()).slice(2)}</b><span class="sub">${t12(F.time)} to ${t12(addMin(F.time,F.svc.reduce((a,i)=>a+SVC[F.salon][i][4],0)))}</span></div></div></div>
    ${F.resched?'':`<div class="lbl" style="margin:18px 2px 8px">Note for your stylist</div><textarea class="inp" id="note" placeholder="Allergies, length, shape...">${esc(F.note)}</textarea>
    <div class="lbl" style="margin:16px 2px 8px">Promo code</div><div class="row"><input class="inp" id="promo" placeholder="Try GLOW10" value="${esc(F.promo)}" autocomplete="off"><button class="btn ghost" data-act="promo" style="height:50px">${F.promoOk?I('check',18,2.4):'Apply'}</button></div>
    <div class="lbl" style="margin:16px 2px 8px">Pay with</div><div class="pay">${[['apple','Apple Pay'],['google','Google Pay'],['card','Card •• 4242'],['salon','Pay at salon']].map(([k2,l])=>`<button class="pm glass ${F.pay===k2?'on':''}" data-pm="${k2}">${I(k2==='card'?'card':k2==='salon'?'pin':'check',18)}${l}</button>`).join('')}</div>
    <div class="glass card" style="margin-top:16px"><div class="kv"><span>Subtotal</span><span>${money(T.sub)}</span></div>${T.disc?`<div class="kv" style="color:var(--rose)"><span>${S.member?'Glow+ 15%':''}${S.member&&F.promoOk?' and ':''}${F.promoOk?'GLOW10':''}</span><span>−${money(T.disc)}</span></div>`:''}<div class="kv t"><span>Total</span><span>${money(T.tot)}</span></div><div class="kv"><span class="sub">Deposit due now</span><b>${money(T.dep)}</b></div></div>`}`}
  const T=fTotal();
  const cta=k==='pay'?(F.resched?'Confirm new time':T.dep&&F.pay!=='salon'?`Pay ${money(T.dep)} deposit`:'Confirm booking'):k==='ins'&&!F.insp.length?'Skip for now':'Continue';
  return `<div class="fhead glass" style="border-radius:0 0 30px 30px;border-top:0"><button class="ib-btn glass" data-fback aria-label="Back">${I('back')}</button><div style="flex:1"><div class="prog">${st.map((_,i)=>`<i class="${i<=F.step?'on':''}"></i>`).join('')}</div><b class="h2" style="font-size:22px;display:block">${titles[k][0]}</b><span class="sub">${titles[k][1]} · ${esc(s.name)}</span></div></div>
  <div class="stepw ${F.dir<0?'back':''}" style="margin-top:16px">${body}</div>
  <div class="fcta glass"><button class="btn pri w" data-fnext ${ok?'':'disabled'}>${cta}</button>${k==='pay'&&!F.resched?`<p class="fine">${S.member?'Glow+ members book with no deposit.':'By confirming the reservation, a deposit of 50% of the amount due will be charged.'} Free cancellation up to 24 hours before.</p>`:''}</div>`};

R.inspo=(a,el)=>{const mode=el._m||0;const tg=el._tags||[];let l=mode?INS.filter(i=>S.saved.includes(i.id)):INS;if(tg.length)l=l.filter(i=>tg.some(t=>i.tags.includes(t)));
  return `<div class="rise"><div class="row" style="--i:0"><div style="flex:1"><h1 class="disp">Inspo <em>board</em></h1><div class="sub">Save looks, then add them to any booking</div></div><button class="ib-btn glass" data-go="search">${I('search')}</button></div>
  <div class="seg" style="--i:1"><i class="th" style="width:calc((100% - 8px)/2);transform:translateX(${mode*100}%)"></i><button class="${mode?'':'on'}" data-imode="0">Explore</button><button class="${mode?'on':''}" data-imode="1">Saved · ${S.saved.length}</button></div>
  <div class="hs" style="--i:2;gap:8px">${TAGS.map(t=>`<button class="chip ${tg.includes(t)?'on':'glass'}" data-itag="${t}">${t}</button>`).join('')}</div>
  <div class="masonry" style="--i:3">${l.map(it=>`<div data-ins="${it.id}" style="aspect-ratio:1/${it.h}">${nail(it)}<span class="tag">${esc(it.t)}</span><button class="ib-btn" data-save="${it.id}" style="position:absolute;top:4px;right:4px;color:#fff">${I('heart',20,2,S.saved.includes(it.id))}</button></div>`).join('')}</div>
  ${!l.length?`<div class="empty">${mode?'Nothing saved yet. Tap a heart to keep a look.':'No looks for these tags.'}</div>`:''}</div>`};

R.bookings=(a,el)=>{const m=el._m||0;const up=upcoming();const past=S.bookings.filter(b=>!up.includes(b)).sort((a,b)=>(b.date+b.time).localeCompare(a.date+a.time));const l=m?past:up;
  return `<div class="rise"><h1 class="disp" style="--i:0">My <em>bookings</em></h1>
  <div class="seg" style="--i:1"><i class="th" style="width:calc((100% - 8px)/2);transform:translateX(${m*100}%)"></i><button class="${m?'':'on'}" data-bmode="0">Upcoming · ${up.length}</button><button class="${m?'on':''}" data-bmode="1">Past · ${past.length}</button></div>
  ${l.map((b,i)=>{const s=sal(b.salon);return `<div class="glass card" style="--i:${i+2};margin-bottom:12px;cursor:pointer;padding:12px" data-go="ticket" data-arg="${b.id}"><div class="row">${pic('salon-'+b.salon,`<div class="cover" style="--c1:${s.c1};--c2:${s.c2};--n:${s.n};--fs:13px"><div class="neon">${esc(s.sign)}</div></div>`,'','width:64px;height:64px;border-radius:20px;flex:none')}<div style="flex:1"><div class="row" style="gap:6px">${statusPill(b.status)}</div><b style="display:block;margin-top:4px">${esc(svcNames(b))}</b><div class="sub">${fdate(b.date)} · ${t12(b.time)} · ${esc(s.name)}</div></div></div>${m&&b.status==='done'?`<div class="row" style="margin-top:10px;gap:8px">${b.rated?'<span class="sub">Thanks for rating</span>':`<button class="chip glass" data-rate="${b.id}">${I('star',14)} Rate visit</button>`}<span class="sp"></span><button class="chip on" data-rebook="${b.id}">Book again</button></div>`:''}</div>`}).join('')||`<div class="empty" style="--i:2">${I('cal',40,1.2)}<p>${m?'No past visits yet.':'Nothing booked. Your next glow-up is a tap away.'}</p>${m?'':'<button class="btn pri" data-tab-go="home">Find a salon</button>'}</div>`}</div>`};

const qr=id=>{let h=hash(id),c='';for(let y=0;y<21;y++)for(let x=0;x<21;x++){const f=(x<7&&y<7)||(x>13&&y<7)||(x<7&&y>13);let on;if(f){const fx=x>13?x-14:x,fy=y>13?y-14:y;on=fx===0||fx===6||fy===0||fy===6||(fx>1&&fx<5&&fy>1&&fy<5)}else{h=Math.imul(h^(x*31+y),2654435761)>>>0;on=h%2}if(on)c+=`<rect x="${x}" y="${y}" width="1" height="1"/>`}return `<svg viewBox="0 0 21 21" class="qr" fill="#2b0f1d" shape-rendering="crispEdges">${c}</svg>`};
R.ticket=(id)=>{const b=S.bookings.find(x=>x.id===id);if(!b)return '<div class="empty">Booking not found</div>';const s=sal(b.salon);const p={unconfirmed:.0,confirmed:.5,done:1,cancelled:0}[b.status];const act=['confirmed','unconfirmed'].includes(b.status)&&upcoming().includes(b);
  const ins=b.insp.map(k=>INS.find(i=>i.id===k)||(S.uploads.find(u=>u.id===k)&&{up:S.uploads.find(u=>u.id===k).src})).filter(Boolean);
  return `<div class="row"><button class="ib-btn glass" data-back>${I('back')}</button><h1 class="h2" style="flex:1">Your booking</h1>${statusPill(b.status)}</div>
  <div class="glass tk rise" style="margin-top:16px"><div style="--i:0">${cover(s)}</div><div style="padding:18px 20px;--i:1"><b style="font-size:18px">${esc(svcNames(b))}</b><div class="sub">${esc(s.name)} · ${esc(s.addr)}</div>
  <div class="row" style="margin-top:14px;gap:16px"><div><div class="lbl">Date</div><b>${fdate(b.date)}</b></div><div><div class="lbl">Time</div><b>${t12(b.time)}</b></div><div><div class="lbl">Length</div><b>${dur(b)} min</b></div></div>
  <div class="row" style="margin-top:14px">${b.sty==='any'?'':av(b.sty,40)}<div style="flex:1"><div class="lbl">Stylist</div><b>${b.sty==='any'?'Earliest available':STY[b.sty].n}</b></div>${ins.length?`<div class="stack">${ins.slice(0,4).map(it=>`<div>${nail(it)}</div>`).join('')}</div>`:''}</div>
  ${b.status!=='cancelled'?`<div class="tl" style="--p:${p}"><span class="on"><i></i>Requested</span><span class="${p>=.5?'on':''}"><i></i>Confirmed</span><span class="${p>=1?'on':''}"><i></i>Completed</span></div>`:''}</div>
  <div class="cut"></div><div style="padding:18px 20px;text-align:center">${qr(b.id)}<div class="sub" style="margin-top:8px">Show this at reception · #${b.id.toUpperCase()}</div><div class="kv t" style="text-align:left"><span>Total ${money(b.total)}</span><span class="sub" style="font-weight:600">${b.dep?`${money(b.dep)} deposit paid`:'No deposit'}</span></div></div></div>
  ${act?`<div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin-top:14px"><button class="btn ghost" data-chat="${b.id}">${I('chat',18)}Message</button><button class="btn ghost" data-act="dir">${I('nav',18)}Directions</button><button class="btn ghost" data-resched="${b.id}">${I('refresh',18)}Reschedule</button><button class="btn ghost" style="color:#c98a7e" data-cancel="${b.id}">${I('x',18)}Cancel</button></div>`:''}
  ${b.status==='done'&&!b.rated?`<button class="btn pri w" style="margin-top:14px" data-rate="${b.id}">Rate your visit, earn 50 points</button>`:''}
  ${b.status!=='unconfirmed'&&!act?`<button class="btn ghost w" style="margin-top:10px" data-rebook="${b.id}">Book again</button>`:''}`};

const tier=p=>p>=2500?['Diamond',2500,5000]:p>=1000?['Gold',1000,2500]:['Rose',0,1000];
R.profile=()=>{const [tn,lo,hi]=tier(S.pts);const nxt=hi-S.pts;
  return `<div class="rise"><div class="row" style="--i:0"><span class="ring"><div class="av" style="width:62px;height:62px;font-size:24px">${esc((S.name||'G')[0].toUpperCase())}</div></span><div style="flex:1"><h1 class="disp" style="font-size:30px">${esc(S.name||'Gorgeous')}</h1><div class="sub">${S.member?'Glow+ member':'Free plan'} · ${esc(S.city)}</div></div><button class="ib-btn glass" data-act="rename" aria-label="Edit name">${I('brush',18)}</button></div>
  <div class="holo tilt" style="margin-top:20px;--i:1"><div class="row"><span class="chip-ic"></span><b style="font:400 20px Italiana,serif;letter-spacing:.1em">GLOW ROOM</b><span class="sp"></span><span class="pill" style="background:rgba(255,255,255,.6)">${I('crown',12,2)} ${tn}</span></div><div style="margin-top:34px" class="lbl">Glow points</div><div class="pts">${S.pts.toLocaleString()}</div><div class="bar"><i style="width:${Math.min(100,(S.pts-lo)/(hi-lo)*100)}%"></i></div><div style="font-size:12px;margin-top:6px;opacity:.7">${nxt>0?`${nxt} points to ${tn==='Rose'?'Gold':'Diamond'}`:'Top tier'} · 10 points per ${C().s.trim()}1 spent</div></div>
  ${S.member?`<div class="glass card row" style="--i:2;margin-top:14px"><span class="ib-btn" style="background:var(--acc);color:#fff">${I('crown',20)}</span><div style="flex:1"><b>Glow+ is active</b><div class="sub">No deposits, 15% off, no ads</div></div><button class="chip glass" data-act="unplus">Manage</button></div>`:`<div class="plus" style="--i:2;margin-top:14px" data-act="plus"><div class="row"><div style="flex:1;position:relative;z-index:1"><b style="font:400 26px var(--disp)">Glow+</b><div style="opacity:.8;font-size:13px">No deposits, 15% off every visit, priority slots and no ads.</div></div><span class="btn pri" style="height:42px;padding:0 16px;z-index:1">Try free</span></div></div>`}
  <div class="glass card" style="--i:3;margin-top:14px;padding:4px 16px">
  <button class="opt" data-go="favs">${I('heart')}<span style="flex:1">Favourite salons</span><span class="sub">${S.favs.length}</span>${I('chev',16)}</button>
  <button class="opt" data-act="savedins">${I('spark')}<span style="flex:1">Saved inspo</span><span class="sub">${S.saved.length}</span>${I('chev',16)}</button>
  <button class="opt" data-act="invite">${I('gift')}<span style="flex:1">Invite a friend, both get 200 points</span>${I('chev',16)}</button>
  <button class="opt" data-act="cards">${I('card')}<span style="flex:1">Payment methods</span>${I('chev',16)}</button></div>
  <div class="glass card" style="--i:4;margin-top:14px;padding:4px 16px">
  <button class="opt" data-act="city">${I('globe')}<span style="flex:1">City and currency</span><span class="sub">${esc(S.city)}</span>${I('chev',16)}</button>
  <button class="opt" data-act="theme">${I('moon')}<span style="flex:1">Appearance</span><span class="sub">${{auto:'Automatic',light:'Blush',night:'Evening'}[S.theme]}</span>${I('chev',16)}</button>
  <button class="opt" data-act="notif">${I('bell')}<span style="flex:1">Reminders</span><span class="tog ${S.notif?'on':''}"></span></button>
  <button class="opt" data-act="reset" style="color:#c98a7e">${I('trash')}<span style="flex:1">Reset demo</span></button></div>
  <p class="fine" style="--i:5">Glow Room demo · sample salons and prices</p></div>`};

/* ---------- sheets ---------- */
const sheet=(html,onOpen)=>{const w=$('#sheets');w.innerHTML=`<div class="scrim"></div><div class="sheet glass"><div class="grab"></div>${html}</div>`;deco(w);const sc=$('.scrim',w),sh=$('.sheet',w);requestAnimationFrame(()=>{sc.classList.add('show');sh.classList.add('show')});sc.onclick=closeSheet;
  let y0=null,dy=0;sh.addEventListener('pointerdown',e=>{if(sh.scrollTop>0||e.target.closest('input,textarea,button,.msgs'))return;y0=e.clientY;sh.style.transition='none'});
  sh.addEventListener('pointermove',e=>{if(y0==null)return;dy=Math.max(0,e.clientY-y0);sh.style.transform=`translateY(${dy}px)`});
  const up=()=>{if(y0==null)return;sh.style.transition='';if(dy>90)closeSheet();else sh.style.transform='';y0=null;dy=0};sh.addEventListener('pointerup',up);sh.addEventListener('pointercancel',up);
  onOpen&&onOpen(sh);buzz()};
const closeSheet=()=>{const w=$('#sheets'),sh=$('.sheet',w);if(!sh)return;sh.style.transform='translateY(110%)';$('.scrim',w).classList.remove('show');setTimeout(()=>{if(!$('.sheet.show:not([style*="110%"])',w))w.innerHTML=''},450)};

const insSheet=id=>{const it=INS.find(i=>i.id===id);sheet(`<div style="border-radius:28px;overflow:hidden;aspect-ratio:1/1.1">${nail(it)}</div><div class="row" style="margin-top:14px"><div style="flex:1"><h2 class="h2">${esc(it.t)}</h2><div class="sub">${it.tags.join(' · ')} · ${it.lk.toLocaleString()} saves</div></div><button class="ib-btn glass" data-save="${it.id}" style="color:var(--rose)">${I('heart',22,2,S.saved.includes(it.id))}</button></div>
  <div class="row glass card" style="margin-top:14px;padding:10px 14px">${av(it.by,42)}<div style="flex:1"><b>${STY[it.by].n}</b><div class="sub">${STY[it.by].r}</div></div><button class="chip ${S.follow.includes(it.by)?'on':'glass'}" data-follow="${it.by}">${S.follow.includes(it.by)?'Following':'Follow'}</button></div>
  <button class="btn pri w" style="margin-top:14px" data-booklook="${it.id}">Book this look</button>`)};

const plusSheet=()=>{let pl=1;const h=()=>`<div style="text-align:center"><span class="ib-btn" style="margin:0 auto;width:64px;height:64px;background:var(--acc);color:#fff">${I('crown',30)}</span><h2 class="disp" style="margin-top:12px">Glow+</h2><p class="sub">Beauty on your terms</p></div>
  ${['No deposits on any booking','15% off every service','Priority access to peak slots','Members-only inspo drops','No ads, ever'].map(x=>`<div class="row" style="padding:7px 0">${I('check',18,2.4)}<span>${x}</span></div>`).join('')}
  <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin-top:14px">${[['Monthly',9.99,'per month',''],['Yearly',79.99,'per year','Save 33%']].map(([n,p,u,b],i)=>`<div class="plan glass ${pl===i?'on':''}" data-plan="${i}">${b?`<span class="pill" style="position:absolute;top:-10px;right:10px;background:var(--acc);color:#fff">${b}</span>`:''}<div class="lbl">${n}</div><b style="font-size:22px">${money(p,1)}</b><div class="sub">${u}</div></div>`).join('')}</div>
  <button class="btn pri w" style="margin-top:16px" data-act="buyplus">Start 7-day free trial</button><p class="fine">Cancel any time. Demo purchase, nothing is charged.</p>`;
  sheet(h(),sh=>{sh.addEventListener('click',e=>{const p=e.target.closest('[data-plan]');if(p){pl=+p.dataset.plan;sh.innerHTML='<div class="grab"></div>'+h();deco(sh)}})})};

const chatSheet=id=>{const b=S.bookings.find(x=>x.id===id),s=sal(b.salon);if(!b.chat.length)b.chat.push({me:0,t:`Hi ${S.name||'there'}! Looking forward to seeing you on ${fdate(b.date)}. Any questions before your visit?`});
  const h=()=>`<div class="row" style="margin-bottom:8px">${pic('salon-'+b.salon,`<div class="cover" style="--c1:${s.c1};--c2:${s.c2};--n:${s.n};--fs:10px"><div class="neon">${esc(s.sign)}</div></div>`,'','width:44px;height:44px;border-radius:50%;flex:none')}<div><b>${esc(s.name)}</b><div class="sub"><span style="color:#2fbf71">●</span> Usually replies in minutes</div></div></div><div class="msgs" id="msgs">${b.chat.map(m=>`<div class="msg ${m.me?'me':'them'}">${esc(m.t)}</div>`).join('')}</div><div class="hs" style="gap:6px;padding-bottom:8px">${['Can I add nail art?','Running 10 min late','Is parking nearby?'].map(q=>`<button class="chip glass" data-quick="${q}">${q}</button>`).join('')}</div><form class="row" id="cf"><input class="inp" id="cm" placeholder="Message" autocomplete="off"><button class="ib-btn" style="background:var(--rose);color:#fff" aria-label="Send">${I('send',18)}</button></form>`;
  const replies={'nail art':'Of course! We have time for up to 4 art nails in your slot. Just show us your inspo.','late':'No worries, we will hold your slot for 15 minutes.','parking':'Yes, there is paid parking right below the building, and we validate 2 hours.'};
  sheet(h(),sh=>{const send=t=>{if(!t.trim())return;b.chat.push({me:1,t});save();render();const m=$('#msgs',sh);m.insertAdjacentHTML('beforeend','<div class="msg them typing"><span></span><span></span><span></span></div>');m.scrollTop=1e5;setTimeout(()=>{const k=Object.keys(replies).find(k=>t.toLowerCase().includes(k));b.chat.push({me:0,t:k?replies[k]:'Got it, thank you! We will see you soon.'});save();render();toast(s.name,'Replied to your message','chat')},1300)};
    const render=()=>{sh.innerHTML='<div class="grab"></div>'+h();const m=$('#msgs',sh);m.scrollTop=1e5;$('#cf',sh).onsubmit=e=>{e.preventDefault();send($('#cm',sh).value)};$$('[data-quick]',sh).forEach(q=>q.onclick=()=>send(q.dataset.quick))};render()});save()};

const rateSheet=id=>{let n=5,tg=[];const h=()=>`<h2 class="h2" style="text-align:center">How was your visit?</h2><div class="row" style="justify-content:center;gap:6px;margin:16px 0">${[1,2,3,4,5].map(i=>`<button data-st="${i}" style="color:${i<=n?'#ffb020':'var(--ink3)'};transition:transform .3s var(--spring);transform:scale(${i<=n?1.1:1})">${I('star',36,1.5,i<=n)}</button>`).join('')}</div><div style="display:flex;flex-wrap:wrap;gap:8px;justify-content:center">${['Spotless','On time','Matched my inspo','Friendly','Worth it'].map(t=>`<button class="chip ${tg.includes(t)?'on':'glass'}" data-rt="${t}">${t}</button>`).join('')}</div><textarea class="inp" id="rtx" style="margin-top:14px" placeholder="Tell others about it (optional)"></textarea><button class="btn pri w" style="margin-top:14px" data-act="sendrate">Post review, +50 points</button>`;
  sheet(h(),sh=>{sh.addEventListener('click',e=>{const s=e.target.closest('[data-st]'),t=e.target.closest('[data-rt]');if(s){n=+s.dataset.st;const v=$('#rtx',sh).value;sh.innerHTML='<div class="grab"></div>'+h();$('#rtx',sh).value=v}if(t){const x=t.dataset.rt;tg=tg.includes(x)?tg.filter(y=>y!==x):[...tg,x];const v=$('#rtx',sh).value;sh.innerHTML='<div class="grab"></div>'+h();$('#rtx',sh).value=v}if(e.target.closest('[data-act=sendrate]')){const b=S.bookings.find(x=>x.id===id);b.rated=true;S.pts+=50;closeSheet();refresh();toast('Review posted','+50 Glow points','star');burst()}})})};

const burst=()=>{const cols=['#e3b5b9','#c9998a','#f6dcdd','#1a1214','#b0707a','#ffffff'];for(let i=0;i<40;i++){const e=document.createElement('i');e.className='spark';const a=Math.random()*Math.PI*2,r=120+Math.random()*180;e.style.cssText=`left:50%;top:40%;background:${cols[i%6]};--x:${Math.cos(a)*r}px;--y:${Math.sin(a)*r}px;--r:${Math.random()*720}deg;border-radius:${i%3?'50%':'3px'};z-index:120`;phone.appendChild(e);setTimeout(()=>e.remove(),1500)}};

/* ---------- flow actions ---------- */
const startFlow=(salon,o)=>{if(!F||F.salon!==salon||o)newFlow(salon,o);F.step=0;F.dir=1;if(F.svc.length&&!F.resched)F.step=1;go('book')};
const fnext=()=>{const st=steps(),k=st[F.step];if(k==='pay')return confirmPay();F.step++;F.dir=1;buzz();draw(top_());top_().scrollTop=0};
const fback=()=>{if(F.step===0||(F.resched&&F.step===0))return back();F.step--;F.dir=-1;buzz();draw(top_());top_().scrollTop=0};
const confirmPay=()=>{const btn=$('[data-fnext]');if(!F.resched){const n=$('#note');if(n)F.note=n.value}btn.innerHTML='<span class="ld"><i></i><i></i><i></i></span>';btn.style.pointerEvents='none';
  setTimeout(()=>{const T=fTotal();let b;
    if(F.resched){b=S.bookings.find(x=>x.id===F.resched);b.date=F.date;b.time=F.time;b.status='unconfirmed'}
    else{b={id:'b'+Date.now().toString(36).slice(-5),salon:F.salon,svc:[...F.svc],sty:F.sty,insp:[...F.insp],date:F.date,time:F.time,total:Math.round(T.tot*100)/100,dep:F.pay==='salon'?0:T.dep,status:'unconfirmed',rated:false,note:F.note,chat:[]};S.bookings.push(b)}
    const pts=F.resched?0:Math.round(T.tot*10);S.pts+=pts;const resched=F.resched;F=null;save();
    const s=sal(b.salon);const ov=document.createElement('div');ov.className='done';ov.innerHTML=`<div class="chk"><svg width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round"><path d="m5 12.5 4.5 4.5L19 7"/></svg></div><h1 class="disp" style="margin-top:34px">${resched?'Rescheduled':'You are booked'}</h1><p class="sub" style="max-width:260px">${esc(s.name)} will confirm ${fdate(b.date)} at ${t12(b.time)} shortly.${pts?` You earned <b style="color:var(--rose)">${pts} Glow points</b>.`:''}</p><div style="display:grid;gap:10px;width:100%;margin-top:22px"><button class="btn pri w" data-done="${b.id}">View booking</button><button class="btn ghost w" data-done="">Back home</button></div>`;phone.appendChild(ov);deco(ov);burst();buzz();
    ov.onclick=e=>{const d=e.target.closest('[data-done]');if(!d)return;ov.style.transition='opacity .4s';ov.style.opacity=0;setTimeout(()=>ov.remove(),400);tab=d.dataset.done?'bookings':'home';setTab(tab);if(d.dataset.done)go('ticket',d.dataset.done)};
    setTimeout(()=>{const bb=S.bookings.find(x=>x.id===b.id);if(bb&&bb.status==='unconfirmed'){bb.status='confirmed';save();refresh();toast(`${s.name} confirmed`,`${svcNames(bb)} · ${fdate(bb.date)}, ${t12(bb.time)}`,'check')}},7000)},1400)};

/* ---------- events ---------- */
phone.addEventListener('click',e=>{
  const t=e.target.closest('[data-tab],[data-go],[data-back],[data-salon],[data-fav],[data-cat],[data-ins],[data-save],[data-follow],[data-stab],[data-svc],[data-act],[data-fsvc],[data-sty],[data-ftag],[data-fins],[data-date],[data-time],[data-pm],[data-fnext],[data-fback],[data-imode],[data-itag],[data-bmode],[data-rate],[data-rebook],[data-chat],[data-resched],[data-cancel],[data-booklook],[data-tab-go],[data-q],[data-qs],[data-thm],[data-city],[data-yes]');
  if(!t)return;const d=t.dataset,pg=top_();
  if(d.save){e.stopPropagation();const id=d.save;S.saved=S.saved.includes(id)?S.saved.filter(x=>x!==id):[...S.saved,id];pop(t,S.saved.includes(id));t.style.transform='scale(1.4)';setTimeout(()=>t.style.transform='',250);buzz();refresh();if($('.sheet')&&t.closest('.sheet'))t.innerHTML=I('heart',22,2,S.saved.includes(id));return}
  if(d.fav){e.stopPropagation();S.favs=S.favs.includes(d.fav)?S.favs.filter(x=>x!==d.fav):[...S.favs,d.fav];pop(t,S.favs.includes(d.fav));buzz();if(S.favs.includes(d.fav))toast('Saved to favourites',sal(d.fav).name,'heart');refresh();return}
  if(d.follow){e.stopPropagation();S.follow=S.follow.includes(d.follow)?S.follow.filter(x=>x!==d.follow):[...S.follow,d.follow];refresh();if(t.closest('.sheet')){t.className='chip '+(S.follow.includes(d.follow)?'on':'glass');t.textContent=S.follow.includes(d.follow)?'Following':'Follow'}return}
  if(d.tab){if(d.tab===tab&&stack.length===1){pg.scrollTo({top:0,behavior:'smooth'});return}buzz();setTab(d.tab);return}
  if(d.tabGo){closeSheet();setTab(d.tabGo);return}
  if(d.back!==undefined){back();return}
  if(d.go){go(d.go,d.arg);return}
  if(d.salon){go('salon',d.salon);return}
  if(d.cat){S.cat=S.cat===d.cat?null:d.cat;buzz();refresh();return}
  if(d.ins){insSheet(d.ins);return}
  if(d.stab){pg._t=+d.stab;buzz();draw(pg);return}
  if(d.svc){const[sid,i]=d.svc.split(':');if(!F||F.salon!==sid)newFlow(sid);const n=+i;F.svc=F.svc.includes(n)?F.svc.filter(x=>x!==n):[...F.svc,n];buzz();draw(pg);return}
  if(d.qs){const[sid,i]=d.qs.split(':');newFlow(sid);F.svc=[+i];go('salon',sid);return}
  if(d.q){pg._q=d.q;draw(pg);return}
  if(d.fsvc!==undefined){const n=+d.fsvc;F.svc=F.svc.includes(n)?F.svc.filter(x=>x!==n):[...F.svc,n];buzz();F.dir=0;draw(pg);return}
  if(d.sty){F.sty=d.sty;buzz();F.dir=0;F.time=null;draw(pg);return}
  if(d.ftag){F.tags=F.tags.includes(d.ftag)?F.tags.filter(x=>x!==d.ftag):[...F.tags,d.ftag];F.dir=0;draw(pg);return}
  if(d.fins){F.insp=F.insp.includes(d.fins)?F.insp.filter(x=>x!==d.fins):[...F.insp,d.fins];buzz();F.dir=0;draw(pg);return}
  if(d.date){F.date=d.date;F.time=null;F.dir=0;buzz();const sl=$('#dates',pg).scrollLeft;draw(pg);$('#dates',pg).scrollLeft=sl;return}
  if(d.time){F.time=d.time;F.dir=0;buzz();const sl=$('#dates',pg).scrollLeft;draw(pg);$('#dates',pg).scrollLeft=sl;return}
  if(d.pm){F.pay=d.pm;F.note=$('#note')?.value||F.note;F.promo=$('#promo')?.value||F.promo;F.dir=0;draw(pg);return}
  if(d.fnext!==undefined){fnext();return}
  if(d.fback!==undefined){fback();return}
  if(d.imode){pg._m=+d.imode;draw(pg);return}
  if(d.itag){const a=pg._tags||[];pg._tags=a.includes(d.itag)?a.filter(x=>x!==d.itag):[...a,d.itag];draw(pg);return}
  if(d.bmode){pg._m=+d.bmode;draw(pg);return}
  if(d.rate){rateSheet(d.rate);return}
  if(d.rebook){const b=S.bookings.find(x=>x.id===d.rebook);newFlow(b.salon,{svc:[...b.svc],sty:b.sty,insp:[...b.insp]});startFlow(b.salon);return}
  if(d.chat){chatSheet(d.chat);return}
  if(d.resched){const b=S.bookings.find(x=>x.id===d.resched);newFlow(b.salon,{svc:[...b.svc],sty:b.sty,insp:[...b.insp],resched:b.id,date:b.date});F.step=0;go('book');return}
  if(d.cancel){sheet(`<h2 class="h2" style="text-align:center">Cancel this booking?</h2><p class="sub" style="text-align:center">Your ${money(S.bookings.find(x=>x.id===d.cancel).dep)} deposit will be refunded in full.</p><button class="btn dark w" data-yes="${d.cancel}">Yes, cancel</button><button class="btn ghost w" style="margin-top:8px" data-act="close">Keep it</button>`);return}
  if(d.yes){const b=S.bookings.find(x=>x.id===d.yes);b.status='cancelled';closeSheet();refresh();toast('Booking cancelled','Deposit refund is on its way','x');return}
  if(d.booklook){closeSheet();newFlow('halo',{insp:[d.booklook]});setTimeout(()=>go('salon','halo'),250);toast('Look added','Pick a service at Halo Nail Room','spark');return}
  if(d.thm){S.theme=d.thm;applyTheme();closeSheet();refresh();return}
  if(d.city){S.city=d.city;closeSheet();refresh();toast('Prices now in '+C().s.trim(),d.city,'globe');return}
  const a=d.act;
  if(a==='startflow'){startFlow(pg._arg);return}
  if(a==='close'){closeSheet();return}
  if(a==='city'){sheet(`<h2 class="h2">Your city</h2><p class="sub">Prices show in the local currency.</p>${Object.keys(CITIES).map(c=>`<button class="opt" data-city="${c}">${I('pin')}<span style="flex:1">${c}</span><span class="sub">${CITIES[c].s.trim()}</span>${S.city===c?I('check',18,2.4):''}</button>`).join('')}`);return}
  if(a==='theme'){sheet(`<h2 class="h2">Appearance</h2>${[['auto','Automatic'],['light','Blush'],['night','Evening']].map(([k,l])=>`<button class="opt" data-thm="${k}">${I(k==='night'?'moon':k==='light'?'spark':'refresh')}<span style="flex:1">${l}</span>${S.theme===k?I('check',18,2.4):''}</button>`).join('')}`);return}
  if(a==='notif'){S.notif=!S.notif;refresh();toast(S.notif?'Reminders on':'Reminders off',S.notif?'We will nudge you 24h and 2h before':'','bell');return}
  if(a==='notifs'){const up=upcoming();sheet(`<h2 class="h2">Notifications</h2>${up.map(b=>`<div class="opt" data-go="ticket" data-arg="${b.id}">${I('cal')}<span style="flex:1">${esc(sal(b.salon).name)} · ${fdate(b.date)} ${t12(b.time)}<div class="sub">${b.status==='confirmed'?'Confirmed, see you there':'Waiting for the salon to confirm'}</div></span></div>`).join('')}<div class="opt">${I('spark')}<span style="flex:1">New drop: Lilac chrome is trending<div class="sub">2 hours ago</div></span></div><div class="opt">${I('gift')}<span style="flex:1">You have ${S.pts} Glow points<div class="sub">Redeem at checkout soon</div></span></div>`,sh=>sh.addEventListener('click',e=>{if(e.target.closest('[data-go]'))closeSheet()}));return}
  if(a==='plus'){plusSheet();return}
  if(a==='buyplus'){S.member=true;closeSheet();refresh();burst();toast('Welcome to Glow+','No deposits, 15% off, no ads','crown');return}
  if(a==='unplus'){sheet(`<h2 class="h2">Glow+</h2><p class="sub">Your membership renews monthly. In the real app this opens the App Store or Google Play subscription page.</p><button class="btn dark w" data-act="endplus">End membership (demo)</button>`);return}
  if(a==='endplus'){S.member=false;closeSheet();refresh();toast('Membership ended','You can rejoin any time','crown');return}
  if(a==='rename'){sheet(`<h2 class="h2">Your name</h2><form id="rf"><input class="inp" id="rn" value="${esc(S.name)}" style="margin:14px 0" autocomplete="off"><button class="btn pri w">Save</button></form>`,sh=>{$('#rf',sh).onsubmit=ev=>{ev.preventDefault();S.name=$('#rn',sh).value.trim().slice(0,24);closeSheet();refresh()}});return}
  if(a==='savedins'){setTab('inspo');top_()._m=1;draw(top_());return}
  if(a==='invite'){const code='GLOW-'+(S.name||'FRIEND').toUpperCase().replace(/[^A-Z]/g,'').slice(0,6);navigator.clipboard?.writeText(`Book your next glow-up with my code ${code}`).then(()=>toast('Invite copied',code,'gift'),()=>toast('Your code',code,'gift'))||toast('Your code',code,'gift');return}
  if(a==='cards'){sheet(`<h2 class="h2">Payment methods</h2><div class="opt">${I('check')}<span style="flex:1">Apple Pay</span><span class="sub">Default</span></div><div class="opt">${I('check')}<span style="flex:1">Google Pay</span></div><div class="opt">${I('card')}<span style="flex:1">Visa •• 4242</span><span class="sub">12/29</span></div><p class="fine">Live payments connect through Stripe in the real build.</p>`);return}
  if(a==='reset'){sheet(`<h2 class="h2">Reset demo?</h2><p class="sub">Clears bookings, saves and your name.</p><button class="btn dark w" data-act="doreset">Reset</button>`);return}
  if(a==='doreset'){S=seed();F=null;save();closeSheet();boot();return}
  if(a==='dir'){toast('Opening maps',sal(pg._arg)?.addr||'Directions','nav');return}
  if(a==='share'){navigator.clipboard?.writeText(`${sal(pg._arg).name} on Glow Room`).catch(()=>{});toast('Link copied',sal(pg._arg).name,'share');return}
  if(a==='promo'){const v=($('#promo').value||'').trim().toUpperCase();F.promo=v;F.note=$('#note')?.value||F.note;F.promoOk=v==='GLOW10';F.dir=0;draw(pg);toast(F.promoOk?'GLOW10 applied':'Code not found',F.promoOk?'10% off your total':'Try GLOW10',F.promoOk?'gift':'x');return}
  if(a==='upload'){$('#file').click();return}
});
phone.addEventListener('input',e=>{if(e.target.id==='q'){const pg=top_();pg._q=e.target.value;const pos=e.target.selectionStart;draw(pg);const i=$('#q',pg);i.focus();i.setSelectionRange(pos,pos)}if(e.target.id==='note'&&F)F.note=e.target.value;if(e.target.id==='promo'&&F)F.promo=e.target.value});
$('#file').onchange=e=>{const f=e.target.files[0];if(!f)return;const r=new FileReader();r.onload=()=>{const im=new Image();im.onload=()=>{const c=document.createElement('canvas'),k=320/Math.max(im.width,im.height);c.width=im.width*k;c.height=im.height*k;c.getContext('2d').drawImage(im,0,0,c.width,c.height);const id='u'+Date.now().toString(36);S.uploads.unshift({id,src:c.toDataURL('image/jpeg',.8)});S.uploads=S.uploads.slice(0,6);F&&F.insp.push(id);save();F.dir=0;draw(top_());toast('Photo added','Your stylist will see it','img')};im.src=r.result};r.readAsDataURL(f);e.target.value=''};

/* micro-interactions */
const JEL='.btn,.ib-btn,.chip,.add,.sl,.dt,.pm,.cat,#tabs .t,.stf,.plan,.loc';
phone.addEventListener('pointerdown',e=>{const j=e.target.closest(JEL);if(!j||j.disabled)return;j.classList.remove('jel');void j.offsetWidth;j.classList.add('jel');j.addEventListener('animationend',()=>j.classList.remove('jel'),{once:true})});
phone.addEventListener('pointermove',e=>{const g=e.target.closest('.glass');if(!g)return;const r=g.getBoundingClientRect(),k=r.width/g.offsetWidth||1;g.style.setProperty('--x',(e.clientX-r.left)/k+'px');g.style.setProperty('--y',(e.clientY-r.top)/k+'px')});
const pop=(el,on)=>{if(!on||!el)return;const pr=phone.getBoundingClientRect(),k=pr.width/phone.offsetWidth||1,r=el.getBoundingClientRect();const cx=(r.left+r.width/2-pr.left)/k,cy=(r.top+r.height/2-pr.top)/k;for(let i=0;i<9;i++){const p=document.createElement('i');p.className='pt';const a=i/9*Math.PI*2;p.style.cssText=`position:absolute;left:${cx}px;top:${cy}px;--x:${Math.cos(a)*38}px;--y:${Math.sin(a)*38}px;color:${['#c98d94','#c9998a','#1a1214'][i%3]}`;p.innerHTML=I('heart',i%2?10:13,2,true);phone.appendChild(p);setTimeout(()=>p.remove(),850)}};
/* tilt + holo */
phone.addEventListener('pointermove',e=>{const c=e.target.closest('.tilt');if(!c)return;const r=c.getBoundingClientRect(),x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height;if(c.classList.contains('holo')){c.style.setProperty('--rx',(x-.5)*16+'deg');c.style.setProperty('--ry',(.5-y)*16+'deg');c.style.setProperty('--mx',x)}else c.style.transform=`perspective(900px) rotateY(${(x-.5)*10}deg) rotateX(${(.5-y)*10}deg)`});
phone.addEventListener('pointerout',e=>{const c=e.target.closest('.tilt');if(c&&!c.contains(e.relatedTarget)){c.style.transform='';c.style.setProperty('--rx','0deg');c.style.setProperty('--ry','0deg')}});

/* ---------- onboarding ---------- */
const onboarding=()=>{const ob=document.createElement('div');ob.className='ob';let city=S.city;
  ob.innerHTML=`<div class="slides" id="sl">
  <div class="sl1"><div class="art"><div class="neonbox">${pic('onboard-1','<div class="cover" style="--c1:#e3b7ba;--c2:#6e3a44;--n:#f3e3d9;--fs:52px"><div class="neon">Glow</div><div class="scr">room</div></div>','','position:absolute;inset:0')}</div></div><h1>Book beauty in <em>three taps</em></h1><p>The best nail, hair, lash and skin studios near you, with live availability.</p></div>
  <div class="sl1"><div class="art">${[INS[1],INS[4],INS[0]].map((it,i)=>`<div class="flt" style="left:${[10,110,190][i]}px;top:${[40,0,70][i]}px;transform:rotate(${[-10,4,12][i]}deg);--r2:${[-6,8,16][i]}deg;animation-delay:${-i*1.5}s">${nail(it)}</div>`).join('')}</div><h1>Bring your <em>inspo</em></h1><p>Save looks you love and add them to your booking, so your stylist sees exactly what you want.</p></div>
  <div class="sl1"><h1 style="margin-top:auto">Let us get you <em>glowing</em></h1><p>What should we call you?</p><input class="inp" id="obn" placeholder="Your first name" autocomplete="off" maxlength="24"><p style="margin-top:16px">Where are you?</p><div style="display:flex;flex-wrap:wrap;gap:8px">${Object.keys(CITIES).map(c=>`<button class="chip ${c===city?'on':''}" data-obc="${c}">${c}</button>`).join('')}</div></div></div>
  <div class="dots">${[0,1,2].map(i=>`<i class="${i?'':'on'}"></i>`).join('')}</div><button class="btn pri w" id="obgo">Next</button>`;
  phone.appendChild(ob);phone.classList.add('obm');deco(ob);const sl=$('#sl',ob);let idx=0;
  sl.onscroll=()=>{idx=Math.round(sl.scrollLeft/sl.clientWidth);$$('.dots i',ob).forEach((d,i)=>d.classList.toggle('on',i===idx));$('#obgo',ob).firstChild.textContent=idx===2?'Start glowing':'Next'};
  ob.onclick=e=>{const c=e.target.closest('[data-obc]');if(c){city=c.dataset.obc;$$('[data-obc]',ob).forEach(x=>x.classList.toggle('on',x===c))}
    if(e.target.closest('#obgo')){if(idx<2){sl.scrollTo({left:sl.clientWidth*(idx+1),behavior:'smooth'});return}S.name=$('#obn',ob).value.trim()||'';S.city=city;S.ob=true;save();ob.classList.add('bye');phone.classList.remove('obm');setTimeout(()=>ob.remove(),600);boot();setTimeout(()=>toast(`Welcome${S.name?', '+S.name:''}`,'Your first booking earns double points','spark'),700)}}};


/* ---------- showcase panel ---------- */
const fit=()=>{const w=innerWidth,h=innerHeight;if(w<600){document.documentElement.style.setProperty('--k',1);return}const top=w<900?64:24;const aw=w<900?w-32:Math.min(w*.46,w-600);const k=Math.max(.45,Math.min(1,(h-top-24)/866,aw/412));document.documentElement.style.setProperty('--k',k)};
addEventListener('resize',fit);fit();
const endOb=()=>{const ob=$('.ob');if(ob){S.ob=true;save();ob.remove();phone.classList.remove('obm')}};
const jump=j=>{endOb();closeSheet();$$('.done').forEach(x=>x.remove());
  if(j==='home')setTab('home');
  if(j==='salon'){setTab('home');go('salon','halo')}
  if(j==='book'){setTab('home');newFlow('halo',{svc:[0]});go('salon','halo');setTimeout(()=>startFlow('halo'),350)}
  if(j==='inspo')setTab('inspo');
  if(j==='bookings')setTab('bookings');
  if(j==='profile')setTab('profile');
  if(j==='plus'){setTab('profile');setTimeout(plusSheet,300)}
  document.body.classList.remove('sp')};
const syncPanel=()=>{$$('[data-th]').forEach(b=>b.classList.toggle('on',b.dataset.th===(S.theme==='auto'?'light':S.theme)));const c=$('#cfgCity');if(c)c.value=S.city};
const cs=$('#cfgCity');if(cs){cs.innerHTML=Object.keys(CITIES).map(c=>`<option>${c}</option>`).join('');cs.onchange=()=>{S.city=cs.value;refresh()}}
$('#pitch')?.addEventListener('click',e=>{const j=e.target.closest('[data-j]');if(j)jump(j.dataset.j);const t=e.target.closest('[data-th]');if(t){S.theme=t.dataset.th;applyTheme();refresh();syncPanel()}if(e.target.closest('#cfgReset')){S=seed();F=null;save();closeSheet();$$('.ob,.done').forEach(x=>x.remove());boot();onboarding();syncPanel()}if(e.target.closest('#closeP'))document.body.classList.remove('sp')});
$('#openP')?.addEventListener('click',()=>document.body.classList.add('sp'));
setInterval(syncPanel,1000);syncPanel();
/* ---------- boot ---------- */
const clk=()=>{const d=new Date();$('#clock').textContent=`${d.getHours()}:${pad(d.getMinutes())}`};clk();setInterval(clk,15000);
setInterval(()=>{const p=top_();if(p&&p.dataset.v==='home')draw(p)},60000);
function boot(){applyTheme();setTab(tab==='book'?'home':tab)}
fetch('img/manifest.json').then(r=>r.ok?r.json():[]).catch(()=>[]).then(list=>{IMG=new Set(list||[]);if(IMG.has('bg')){const b=document.createElement('img');b.className='bgimg';b.src='img/bg.jpg';b.alt='';phone.insertBefore(b,phone.firstChild);}boot();if(!S.ob)onboarding()});
}
