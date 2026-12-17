{
const IC={
home:'M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z',
search:'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM20 20l-4-4',
heart:'M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z',
mail:'M4 6h16v12H4zM4 7l8 6 8-6',
chat:'M5 5h14v10H9l-4 4z',
user:'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c1-4 4.5-6 8-6s7 2 8 6',
crown:'M4 19h16M5 16 3 7l5 4 4-6 4 6 5-4-2 9z',
check:'M5 12.5l4.5 4.5L19 7',
lock:'M7 11V8a5 5 0 0 1 10 0v3M5 11h14v10H5z',
x:'M6 6l12 12M18 6 6 18',
back:'M15 5l-7 7 7 7',
filter:'M4 6h16M7 12h10M10 18h4',
send:'M4 12 20 4l-6 16-3-7z',
shield:'M12 3l8 3v6c0 4.5-3.4 8.2-8 9-4.6-.8-8-4.5-8-9V6zM8.5 12l2.5 2.5 4.5-5',
flag:'M5 21V4h11l-2 4 2 4H5',
eye:'M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z',
bell:'M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 21h4',
dots:'M5 12h.01M12 12h.01M19 12h.01',
star:'M12 3.5l2.6 5.3 5.9.9-4.25 4.15 1 5.85L12 16.95 6.75 19.7l1-5.85L3.5 9.7l5.9-.9z',
pin:'M12 21s-7-6.2-7-12a7 7 0 0 1 14 0c0 5.8-7 12-7 12zM12 7a2 2 0 1 0 0 4 2 2 0 0 0 0-4z',
cap:'M2 9l10-5 10 5-10 5zM6 11v5c3 2 9 2 12 0v-5',
bag:'M4 8h16v12H4zM9 8V5h6v3',
phone:'M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z',
bolt:'M13 2 4 14h7l-1 8 9-12h-7z',
cam:'M4 7h4l2-3h4l2 3h4v13H4zM12 10a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z',
trash:'M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14',
out:'M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10',
ban:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM5.6 5.6l12.8 12.8',
chev:'M9 5l7 7-7 7',
users:'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2 20c.8-3.5 3.6-5 7-5s6.2 1.5 7 5M16 4.5a3.5 3.5 0 0 1 0 6.5M18 15c2 .6 3.4 2.2 4 5',
rings:'M3 14.5a5 5 0 1 0 10 0 5 5 0 1 0-10 0M11 14.5a5 5 0 1 0 10 0 5 5 0 1 0-10 0M12 2.5l2 2.5-2 2.5-2-2.5z',
edit:'M4 20h4L19 9l-4-4L4 16zM13 7l4 4',
doc:'M6 3h9l4 4v14H6zM14 3v5h5M9 13h7M9 17h7',
};
const ic=(n,s=22,w=1.8)=>`<svg class="i" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${IC[n]}"/></svg>`;
const verI=()=>`<span class="ver" title="Verified">${ic('shield',18,2)}</span>`;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

/* illustrated portraits */
const SK=['#f2c9a8','#e3b08a','#cc9169','#ad7651','#8c5b3d'];
const HC=['#191110','#2b1a14','#3c2418','#4b3123'];
const BGS=[['#f6dccb','#e8b9a2'],['#dde6f2','#b8c7de'],['#efe2c4','#d8be8c'],['#dbeae2','#b3d1c1'],['#f2d6de','#dca9b8'],['#e7ddf0','#c5b4dc']];
let gid=0;
function face(L){
  const sk=SK[L.s],hc=HC[L.h||0],id='g'+(gid++),hj=L.hj;let back='',front='',neck='';
  if(L.st==='long'||L.st==='wavy')back=`<path d="M52 100c0-34 22-56 48-56s48 22 48 56v86c0 8-8 12-16 12H68c-8 0-16-4-16-12z" fill="${hc}"/>`;
  if(L.st==='bun')back=`<circle cx="100" cy="52" r="21" fill="${hc}"/>`;
  if(L.st==='hijab')back=`<path d="M44 112c0-40 24-66 56-66s56 26 56 66c0 26-6 46-14 58l18 20H40l18-20c-8-12-14-32-14-58z" fill="${hj}"/>`;
  const sh=`<path d="M14 240c4-44 38-62 86-62s82 18 86 62z" fill="${L.o}"/><path d="M100 178c-20 0-36 4-48 10 14 10 30 14 48 14s34-4 48-14c-12-6-28-10-48-10z" fill="#000" opacity=".08"/>`;
  if(L.st!=='hijab')neck=`<path d="M84 134h32v42c-6 9-26 9-32 0z" fill="${sk}"/><path d="M84 148c10 9 22 9 32 0v-14H84z" fill="#000" opacity=".13"/>`;
  const ears=L.st==='hijab'?'':`<ellipse cx="62" cy="110" rx="7" ry="11" fill="${sk}"/><ellipse cx="138" cy="110" rx="7" ry="11" fill="${sk}"/>`;
  const head=`<ellipse cx="100" cy="104" rx="38" ry="46" fill="${sk}"/><path d="M100 58c21 0 38 20 38 46s-17 46-38 46c12-10 20-28 20-46s-8-36-20-46z" fill="#000" opacity=".07"/>`;
  if(L.st==='short')front=`<path d="M60 104c-3-33 16-52 40-52s44 17 40 52c-4-15-10-25-18-29-12 6-34 8-52 4-6 6-8 14-10 25z" fill="${hc}"/>`;
  if(L.st==='long'||L.st==='bun')front=`<path d="M60 104c-2-34 18-52 40-52s42 18 40 52c-8-16-22-30-42-34-10 14-24 26-38 34z" fill="${hc}"/>`;
  if(L.st==='wavy')front=`<path d="M58 110c-4-36 18-58 42-58s46 22 42 58c-6-20-18-32-30-36-4 10-20 18-34 18-8 0-14 6-20 18z" fill="${hc}"/>`;
  if(L.st==='hijab')front=`<path d="M58 106c0-31 18-52 42-52s42 21 42 52c-6-23-22-37-42-37s-36 14-42 37z" fill="${hj}"/><path d="M60 112c3 28 18 44 40 44s37-16 40-44l8 46c-12 16-28 24-48 24s-36-8-48-24z" fill="${hj}"/><path d="M60 112c3 28 18 44 40 44s37-16 40-44l2 12c-6 26-22 40-42 40s-36-14-42-40z" fill="#000" opacity=".1"/>`;
  const beard=L.bd?`<path d="M63 110c2 28 17 42 37 42s35-14 37-42c-6 13-12 19-18 21-6-6-32-6-38 0-6-2-12-8-18-21z" fill="${hc}" opacity=".93"/>`:'';
  const ft=`<path d="M79 95q7-5 14 0M107 95q7-5 14 0" stroke="${hc}" stroke-width="3.2" fill="none" stroke-linecap="round"/><ellipse cx="86" cy="106" rx="3.8" ry="4.4" fill="#23150f"/><ellipse cx="114" cy="106" rx="3.8" ry="4.4" fill="#23150f"/><circle cx="87.3" cy="104.6" r="1.1" fill="#fff"/><circle cx="115.3" cy="104.6" r="1.1" fill="#fff"/><path d="M100 110q-3 10 0 12" stroke="#000" stroke-opacity=".2" stroke-width="2.2" fill="none" stroke-linecap="round"/><path d="M90 129q10 7 20 0" stroke="${L.bd?'#f3e2dc':'#8c3b35'}" stroke-width="3" fill="none" stroke-linecap="round"/>${L.g==='f'?`<ellipse cx="78" cy="120" rx="7" ry="4" fill="#e2687a" opacity=".16"/><ellipse cx="122" cy="120" rx="7" ry="4" fill="#e2687a" opacity=".16"/>`:''}`;
  return `<svg viewBox="0 0 200 240" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${L.bg[0]}"/><stop offset="1" stop-color="${L.bg[1]}"/></linearGradient></defs><rect width="200" height="240" fill="url(#${id})"/><circle cx="165" cy="38" r="62" fill="#fff" opacity=".16"/>${back}${sh}${neck}${ears}${head}${front}${beard}${ft}</svg>`;
}

const HAS={};
const pic=p=>HAS[p.id]?`<img src="${HAS[p.id]}" alt="" loading="lazy">`:face(p.look);
const art=(k,i)=>HAS[k]?`<img class="ea" src="${HAS[k]}" alt="">`:`<div class="cw">${ic(i,28)}</div>`;
/* sample profiles */
const RAW=[
['f1','Layla Haddad','f',27,162,'Dubai','UAE','Islam','Arab','Arabic','MD','Physician','Parent',1,1,0,'Physician at a Dubai hospital. Calm and family-oriented, I love cooking on weekends and reading. Looking for a practising, kind partner who values family.','Father: retired engineer · Mother: teacher · 1 brother',{s:1,st:'hijab',hj:'#7a2b46',o:'#c9a46a',bg:0}],
['f2','Sofia Martins','f',28,165,'Lisbon','Portugal','Christianity','Catholic','Portuguese','MArch','Architect','Self',1,1,0,'Architect who restores old townhouses. I enjoy coastal walks, music and long conversations. Hoping to meet someone honest and easy-going.','Father: carpenter · Mother: nurse · 1 sister',{s:0,h:2,st:'long',o:'#b03a5b',bg:3}],
['f3','Mei Lin Chen','f',26,160,'Vancouver','Canada','Buddhism','East Asian','Mandarin','BSc Computer Science','Software engineer','Parent',1,0,1,'Software engineer at a fintech start-up. Traditional values, modern outlook. I play piano and love hiking.','Father: restaurant owner · Mother: accountant · 1 brother',{s:0,h:0,st:'long',o:'#c27a1e',bg:2}],
['f4','Nur Aisyah Rahman','f',29,158,'Kuala Lumpur','Malaysia','Islam','Malay','Malay','ACCA','Accountant','Self',1,0,1,'Chartered accountant. Practising, independent and very close to my family.','Father: business owner · Mother: homemaker · 2 sisters',{s:1,st:'hijab',hj:'#2f5d62',o:'#e3d3b8',bg:1}],
['f5','Grace Okafor','f',26,168,'Lagos','Nigeria','Christianity','Protestant','English','BEd','Teacher','Sibling',0,0,0,'Secondary school teacher. Church choir on Sundays, books and good food the rest of the week.','Father: civil servant · Mother: tailor · 2 brothers',{s:4,h:0,st:'wavy',o:'#3d6a9a',bg:4}],
['f6','Priya Sharma','f',30,161,'London','United Kingdom','Hinduism','South Asian','Hindi','MPharm','Pharmacist','Parent',1,0,0,'Pharmacist running our family pharmacy. I like baking, yoga and quiet weekends with family.','Father: pharmacist · Mother: retired teacher · 1 brother',{s:2,h:1,st:'bun',o:'#2f6d4f',bg:0}],
['f7','Elena Petrova','f',27,170,'Toronto','Canada','Christianity','Orthodox','English','MSc Data Science','Data analyst','Self',1,1,0,'Data analyst in Toronto. I love cooking for friends, ice skating and travelling.','Father: engineer · Mother: accountant · 1 sister',{s:0,h:3,st:'long',o:'#5b3f8a',bg:5}],
['f8','Amira Yilmaz','f',26,163,'Istanbul','Turkey','Islam','Turkish','Turkish','BA Interior Design','Interior designer','Parent',0,0,1,'Interior designer with a small studio. Creative, cheerful and family-first.','Father: hotelier · Mother: homemaker · 3 siblings',{s:0,st:'hijab',hj:'#c58b3a',o:'#f0e6d8',bg:4}],
['f9','Ananya Iyer','f',28,159,'Sydney','Australia','Hinduism','South Asian','English','BSc Nursing','Registered nurse','Relative',1,0,0,'Nurse at a Sydney hospital. Warm, practical and a big fan of cricket.','Father: business owner · Mother: homemaker · 1 brother',{s:3,h:0,st:'wavy',o:'#b03a5b',bg:2}],
['f10','Isabella Moreno','f',31,166,'New York','United States','Christianity','Catholic','Spanish','JD','Lawyer','Self',1,1,0,'Lawyer in New York. I value honesty, humour and good food. Looking for a partner who is ambitious and kind.','Father: doctor · Mother: lecturer · 1 sister',{s:1,h:1,st:'long',o:'#1f5f6b',bg:1}],
['m1','Omar Al-Farsi','m',30,178,'Riyadh','Saudi Arabia','Islam','Arab','Arabic','BSc Engineering','Civil engineer','Parent',1,1,0,'Civil engineer on infrastructure projects. Practising, calm, and I enjoy football and family trips.','Father: retired engineer · Mother: teacher · 2 sisters',{s:2,h:0,st:'short',bd:1,o:'#f0e6d8',bg:1}],
['m2','Daniel Mensah','m',31,180,'London','United Kingdom','Christianity','Protestant','English','MBA','Bank manager','Self',1,0,0,'Relationship manager at a bank. Weekend footballer and a decent cook. Looking for an understanding life partner.','Father: pastor · Mother: nurse · 1 brother',{s:4,h:0,st:'short',o:'#3d4a7a',bg:2}],
['m3','Arjun Mehta','m',29,175,'Toronto','Canada','Hinduism','South Asian','Hindi','MD','Doctor','Parent',1,1,0,'Family doctor in Toronto. I love music, cycling and cooking for my family.','Father: lawyer · Mother: teacher · 1 sister',{s:2,h:0,st:'short',o:'#e3d3b8',bg:0}],
['m4','Hamza Siddiqui','m',32,180,'Dubai','UAE','Islam','South Asian','Urdu','BSc IT','IT consultant','Self',1,0,1,'IT consultant in Dubai. Practising, love travelling and good conversations.','Father: business owner · Mother: homemaker · 1 brother, 1 sister',{s:2,h:0,st:'short',bd:1,o:'#2c2c30',bg:3}],
['m5','Kenji Watanabe','m',30,174,'Sydney','Australia','Buddhism','East Asian','Japanese','PhD','University lecturer','Self',0,0,0,'Lecturer in chemistry. Bookish, calm and fond of the outdoors.','Father: retired principal · Mother: nurse · 1 sister',{s:0,h:0,st:'short',o:'#6b4a2e',bg:5}],
['m6','Lucas Ferreira','m',33,179,'São Paulo','Brazil','Christianity','Catholic','Portuguese','BA Hospitality','Hotel manager','Sibling',1,0,0,'Hotel manager. Friendly, hardworking and family-minded.','Father: chef · Mother: homemaker · 2 sisters',{s:1,h:1,st:'short',o:'#c27a1e',bg:4}],
['m7','Yusuf Bello','m',29,182,'London','United Kingdom','Islam','African','English','MPharm','Pharmacist','Parent',1,1,0,'Pharmacist in London. Practising, easy-going, love the outdoors.','Father: trader · Mother: homemaker · 1 brother',{s:4,h:0,st:'short',bd:1,o:'#3d6a9a',bg:2}],
['m8','Rohan Kapoor','m',28,176,'New York','United States','Hinduism','South Asian','Hindi','BEng Software','Software engineer','Self',1,0,1,'Software engineer in New York. Badminton, films and family dinners.','Father: accountant · Mother: pharmacist · 1 sister',{s:2,h:0,st:'short',o:'#b03a5b',bg:1}],
['m9','Mateo García','m',31,177,'Madrid','Spain','Christianity','Catholic','Spanish','MSc Finance','Accountant','Relative',0,0,0,'Accountant in Madrid. Simple, honest and close to my parents.','Father: retired teacher · Mother: homemaker · 1 brother',{s:0,h:2,st:'short',o:'#2f6d4f',bg:0}],
['m10','Adam Rahman','m',27,174,'Kuala Lumpur','Malaysia','Islam','Malay','Malay','BBA','Business owner','Parent',1,0,0,'Run a family export business. Practising, ambitious and fond of travel.','Father: exporter · Mother: homemaker · 2 brothers',{s:1,h:0,st:'short',bd:1,o:'#e3d3b8',bg:3}],
];
const ecat=e=>/PhD/.test(e)?'Doctorate':/^M(Sc|BA|Pharm|Arch)/.test(e)?"Master's degree":/ACCA|CPA|^MD|^JD/.test(e)?'Professional qualification':/HND/.test(e)?'Diploma':"Bachelor's degree";
const P=RAW.map(r=>{const[id,n,g,age,h,city,ctry,rel,com,lang,edu,job,by,ver,prem,priv,about,fam,L]=r;return{id,n,g,age,h,city,ctry,rel,com,lang,edu,ec:ecat(edu),job,by,ver:!!ver,prem:!!prem,priv:!!priv,about,fam,look:{...L,g,bg:BGS[L.bg]}}});
const byId=id=>P.find(p=>p.id===id);
const first=n=>String(n||'').split(' ')[0];

/* editions and options */
const ED={
 rishta:{name:'Rishta',tag:'Global, all faiths',line:'Marriage proposals, the family way',b:'#6b1830',a:'#c9a45c',ok:p=>true},
 nikah:{name:'Barakah',tag:'Muslim nikah edition',line:'Halal proposals for nikah, with family',b:'#0f5c4a',a:'#c9a45c',ok:p=>p.rel==='Islam',rel:['Islam']},
 christian:{name:'Covenant',tag:'Christian edition',line:'Christian marriage proposals, family first',b:'#2e4a86',a:'#d4b06a',ok:p=>p.rel==='Christianity',rel:['Christianity']},
 hindu:{name:'Vivah',tag:'Hindu edition',line:'Hindu marriage proposals, family first',b:'#b0441a',a:'#f0b429',ok:p=>p.rel==='Hinduism',rel:['Hinduism']},
};
const RELS=['Islam','Christianity','Hinduism','Buddhism','Judaism','Sikhism','Other'];
const COMS={Islam:['Arab','South Asian','Malay','Turkish','African','Persian','Other'],Christianity:['Catholic','Protestant','Orthodox','Other'],Hinduism:['South Asian','Other'],Buddhism:['East Asian','South Asian','Southeast Asian','Other'],Judaism:['Ashkenazi','Sephardi','Other'],Sikhism:['South Asian','Other'],Other:['Other']};
const LANGS=['English','Arabic','Urdu','Hindi','Malay','Turkish','French','Spanish','Portuguese','Mandarin','Japanese','Swahili','Other'];
const CTRY=['UAE','Saudi Arabia','Qatar','United Kingdom','United States','Canada','Australia','Malaysia','Turkey','Nigeria','Portugal','Spain','Brazil','India','Pakistan','Other'];
const EDUS=['Diploma',"Bachelor's degree","Master's degree",'Doctorate','Professional qualification'];
const PRICES={USD:[14.99,24.99,39.99],EUR:[13.99,22.99,36.99],GBP:[12.99,21.99,34.99],AED:[59,99,159]};
const ftin=cm=>{const t=Math.round(cm/2.54);return `${Math.floor(t/12)} ft ${t%12} in`};
const money=(n,c)=>{try{return new Intl.NumberFormat('en',{style:'currency',currency:c,maximumFractionDigits:2}).format(n)}catch(e){return c+' '+n}};
const REPLIES=["That's lovely to hear. My parents were happy with your family details too.","Would your family be free for a short video call this weekend?","Sure. Sunday evening works well for us. Shall I share my father's number here?","Thank you. I'll let my family know and get back to you today."];

/* state */
const KEY='grit-rishta-demo-v2';
const fresh=()=>({route:'welcome',p:{},hist:[],cfg:{ed:'rishta',name:'Rishta',b:'',lim:2,cur:'USD'},me:null,prem:false,plan:1,boost:false,day:'',sentN:0,req:{},chats:{},short:[],blocked:[],viewers:[],f:{a1:21,a2:40,rel:'Any',ctry:'Any',com:'Any',lang:'Any',ec:'Any',q:''},onb:null,step:0,review:false,notif:{p:true,a:true,m:true},sheet:null});
let S;
try{S=Object.assign(fresh(),JSON.parse(localStorage.getItem(KEY))||{})}catch(e){S=fresh()}
S.sheet=null;
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}};
const today=()=>new Date().toDateString();
const tick=()=>{if(S.day!==today()){S.day=today();S.sentN=0}};
const ed=()=>ED[S.cfg.ed]||ED.rishta;
const left=()=>Math.max(0,S.cfg.lim-S.sentN);

const view=document.getElementById('view'),sheetEl=document.getElementById('sheet'),toastEl=document.getElementById('toast');

/* helpers */
function pool(){const m=S.me;return P.filter(p=>(!m||p.g!==m.g)&&ed().ok(p)&&!S.blocked.includes(p.id))}
function score(p){const m=S.me;if(!m)return 80;let s=60;if(p.rel===m.rel)s+=15;if(p.ctry===m.ctry)s+=8;if(p.city===m.city)s+=3;if(p.age>=m.pref.a1&&p.age<=m.pref.a2)s+=8;if(p.ver)s+=2;s+=(p.id.charCodeAt(1)*7+p.age)%5;return Math.min(s,98)}
const rq=id=>S.req[id];
const accepted=id=>rq(id)&&rq(id).st==='accepted';
const hidden=p=>p.priv&&!accepted(p.id)&&!S.prem;
function photo(p,cls='',lockText=true){
  if(p==='me'){const m=S.route==='build'&&S.onb?S.onb:S.me;return `<div class="ph ${cls}">${m.photo?`<img src="${m.photo}" alt="">`:face(m.look)}</div>`}
  const h=hidden(p),bi=h&&HAS['b:'+p.id];
  return `<div class="ph ${cls} ${h&&!bi?'bl':''}">${bi?`<img src="${bi}" alt="">`:pic(p)}${h&&lockText?`<div class="lk">${ic('lock',20,2)}<span>Photo protected</span></div>`:''}</div>`;
}
const head=(title,backTo=true,right='')=>`<div class="hd">${backTo?`<button class="ib" data-a="back" aria-label="Back">${ic('back',24,2)}</button>`:''}<h2>${title}</h2>${right}</div>`;
function nav(cur){
  const inN=Object.values(S.req).filter(r=>r.dir==='in'&&r.st==='pending').length;
  const unread=Object.keys(S.chats).filter(id=>S.chats[id].unread).length;
  const it=[['home','home','Home'],['search','search','Search'],['requests','mail','Requests',inN],['chats','chat','Chats',unread],['me','user','Me']];
  return `<nav class="nav">${it.map(([r,i,l,n])=>`<button data-a="tab" data-v="${r}" aria-current="${cur===r}">${ic(i,21)}<span class="nl">${l}</span>${n?`<span class="dot">${n}</span>`:''}</button>`).join('')}</nav>`;
}
const brandMark=(s=24)=>HAS.logo?`<img src="${HAS.logo}" alt="" style="width:${s+6}px;height:${s+6}px;object-fit:contain">`:`<span style="color:var(--a)">${ic('rings',s,1.7)}</span>`;

/* screens */
const SC={};
SC.welcome=()=>{
  const ids=['f2','m3','f1'];
  const a2=(k,i)=>HAS[k]?`<img src="${HAS[k]}" alt="">`:`<div class="cw" style="width:120px;height:120px;border-radius:50%;background:var(--tint);color:var(--bt);display:grid;place-items:center">${ic(i,52,1.4)}</div>`;
  const L=ed().line.split(' '),hl=`${esc(L.slice(0,-2).join(' '))} <em>${esc(L.slice(-2).join(' '))}</em>`;
  const duo=`<div class="duo"><div class="dc d1">${pic(byId('m3'))}<span><b>Arjun, 31</b><small>Toronto</small></span></div><div class="dc d2">${pic(byId('f2'))}<span><b>Sofia, 28</b><small>Lisbon</small></span><i class="hb">${ic('heart',16,2.2)}</i></div><i class="mb">${ic('chat',14,2)}</i></div>`;
  const sl=[[duo,hl,'Create a profile for yourself or someone in your family, and meet people your family will love too.'],
   [a2('empty-requests','mail'),'Proposals, not swipes','Send a respectful proposal. Chat opens only once it is accepted.'],
   [a2('approved','shield'),'Private by default','Photos stay blurred and contact details stay hidden until you decide.']];
  return `<div class="wel"><div class="wtop"><span class="brand">${brandMark(30)}${esc(S.cfg.name)}</span></div>
  <div class="slides" data-auto="1">${sl.map(([a,t,d],i)=>`<section class="sl ${i?'il':'p0'}"><div class="sa">${a}</div><h1>${t}</h1><p>${d}</p></section>`).join('')}</div>
  ${dots(sl.length)}
  <div class="wb"><button class="btn go" data-a="go" data-v="signup"><i class="gi">${ic('heart',14,2.2)}</i><span>Create a free account</span><i class="ga">›</i></button>
  <button class="btn ln" data-a="demo">Explore with a sample profile</button>
  <p class="fine" style="text-align:center;margin:0">Members must be 18 or older.</p></div></div>`;
};
const dots=n=>`<div class="dots">${Array.from({length:n},(_,i)=>`<button data-a="slide" data-v="${i}" aria-label="Slide ${i+1}" aria-current="${i===0}"></button>`).join('')}</div>`;
SC.signup=()=>{const em=S.p.mode==='email';return `${head('Create account')}<div class="scr pad">
  <div class="seg"><button data-a="mode" data-v="phone" aria-pressed="${!em}">Phone</button><button data-a="mode" data-v="email" aria-pressed="${em}">Email</button></div>
  ${em?`<label class="fl"><span>Email</span><input class="in" id="suEmail" type="email" placeholder="you@example.com" autocomplete="email"></label><label class="fl"><span>Password</span><input class="in" id="suPass" type="password" placeholder="At least 8 characters"></label>`
  :`<label class="fl"><span>Mobile number</span><div style="display:flex;gap:8px"><select class="in" id="suCc" style="width:110px"><option>+1</option><option>+44</option><option>+971</option><option>+966</option><option>+60</option><option>+90</option><option>+234</option><option>+61</option><option>+91</option></select><input class="in" id="suPhone" type="tel" inputmode="numeric" placeholder="555 0123"></div></label><p class="fine" style="margin:-6px 0 14px">We'll text you a 4-digit code.</p>`}
  <label class="cb"><input type="checkbox" id="age18"><span>I confirm the person this profile is for is 18 or older, and I agree to the Terms of use and Privacy policy.</span></label>
  ${S.p.err?`<p class="err">${S.p.err}</p>`:''}
  <button class="btn" data-a="signup">Continue</button>
  <p class="fine" style="text-align:center;margin-top:16px">Religion, community and family details are sensitive personal data. They are only shown to signed-in members, as you choose in privacy settings.</p></div>`};
SC.otp=()=>`${head('Verify')}<div class="scr pad"><h3 style="margin:8px 0 6px;font-size:20px">Enter your code</h3><p class="mut" style="margin:0 0 18px">${S.p.mode==='email'?'We sent a 4-digit code to your email.':'We sent a 4-digit code by SMS.'}</p>
  <input class="in" id="otp" inputmode="numeric" maxlength="4" placeholder="••••" style="font-size:28px;letter-spacing:.5em;text-align:center;height:64px">
  <p class="fine" style="margin:10px 0 18px">Demo: type any 4 digits.</p>${S.p.err?`<p class="err">${S.p.err}</p>`:''}<button class="btn" data-a="otp">Verify</button></div>`;
SC.for=()=>{const o=S.p.for||'',g=S.p.g||'';const F=[['Self','Myself'],['Son','My son'],['Daughter','My daughter'],['Brother','My brother'],['Sister','My sister'],['Relative','A relative or friend']];
  const needG=o==='Self'||o==='Relative';
  return `${head('Profile for')}<div class="scr pad"><h3 style="margin:4px 0 6px;font-size:20px">Who is this profile for?</h3><p class="mut" style="margin:0 0 16px">Parents and siblings can manage a profile on someone's behalf. It shows as "Managed by parent" and so on.</p>
  <div class="opts">${F.map(([v,l])=>`<button class="opt" data-a="for" data-v="${v}" aria-pressed="${o===v}"><b>${l}</b><small>Managed by ${v==='Self'?'self':v==='Son'||v==='Daughter'?'parent':v==='Relative'?'relative':'sibling'}</small></button>`).join('')}</div>
  ${needG?`<h3 class="sec" style="margin:20px 0 10px">Gender</h3><div class="seg"><button data-a="gen" data-v="m" aria-pressed="${g==='m'}">Male</button><button data-a="gen" data-v="f" aria-pressed="${g==='f'}">Female</button></div>`:''}
  <button class="btn" data-a="forNext" ${o&&(!needG||g)?'':'disabled'} style="margin-top:18px">Continue</button></div>`};

const STEPS=['Basic details','Religion and community','Education and career','Family and about','Photos and privacy','Partner preferences'];
function fld(k,label,type,opts,ph){
  const v=k.split('.').reduce((o,x)=>o?.[x],S.onb);
  const id='f_'+k.replace('.','_');
  if(type==='sel')return `<label class="fl"><span>${label}</span><select class="in" id="${id}" data-k="${k}">${opts.map(o=>{const[val,lab]=Array.isArray(o)?o:[o,o];return `<option value="${esc(val)}" ${String(val)===String(v)?'selected':''}>${esc(lab)}</option>`}).join('')}</select></label>`;
  if(type==='area')return `<label class="fl"><span>${label}</span><textarea class="in" id="${id}" data-k="${k}" placeholder="${ph||''}">${esc(v)}</textarea></label>`;
  return `<label class="fl"><span>${label}</span><input class="in" id="${id}" data-k="${k}" ${type==='num'?'type="number" inputmode="numeric" min="18" max="70"':'type="text"'} value="${esc(v)}" placeholder="${ph||''}"></label>`;
}
SC.build=()=>{
  const st=S.step,o=S.onb,rels=ed().rel||RELS;let body='';
  if(st===0)body=fld('n','Full name','text',0,o.by==='Self'?'Your name':'Their name')+fld('age','Age','num')+fld('h','Height','sel',Array.from({length:51},(_,i)=>[145+i,`${ftin(145+i)} (${145+i} cm)`]))+fld('mar','Marital status','sel',['Never married','Divorced','Widowed','Awaiting divorce'])+`<div class="row2">${fld('ctry','Country','sel',CTRY)}${fld('city','City','text',0,'e.g. London')}</div>`;
  if(st===1)body=fld('rel','Religion','sel',rels)+fld('com','Community','sel',COMS[o.rel]||['Other'])+fld('lang','Mother tongue','sel',LANGS)+`<p class="fine">Caste and sect fields are switched off by default. Each community edition can turn them on.</p>`;
  if(st===2)body=fld('ec','Highest education','sel',EDUS)+fld('edu','Degree or field','text',0,'e.g. BSc Computer Science')+fld('job','Profession','text',0,'e.g. Software engineer')+fld('inc','Annual income (optional)','sel',['Prefer not to say','Under $25k','$25k to $60k','$60k to $120k','Over $120k']);
  if(st===3)body=fld('ft','Family type','sel',['Nuclear family','Joint family'])+fld('fam','Family details','text',0,'Parents\' occupations, siblings')+fld('about','About','area',0,'A few lines about personality, work, values and what you are looking for');
  if(st===4)body=`<div style="display:flex;gap:14px;align-items:center;margin-bottom:16px">${photo('me','" style="width:110px;height:138px;border-radius:18px;flex:none')}<div><p style="margin:0 0 10px;font-size:15px">Add a clear, recent photo. Profiles with photos get far more replies.</p><label class="btn gh sm" style="display:inline-flex">${ic('cam',18)} Upload photo<input type="file" accept="image/*" id="upl" hidden></label></div></div>
    <h3 style="font-size:15px;margin:6px 0 10px">Who can see photos?</h3>
    ${[['all','Everyone signed in','Shown to all members'],['accepted','Blur until a proposal is accepted','Recommended for family-managed profiles'],['premium','Premium members and accepted matches','Others see a blurred photo']].map(([v,t,s])=>`<label class="radio"><input type="radio" name="priv" value="${v}" data-k="priv" ${o.priv===v?'checked':''}><span><b>${t}</b><small>${s}</small></span></label>`).join('')}`;
  if(st===5){const ages=Array.from({length:33},(_,i)=>18+i);body=`<p class="mut" style="margin:0 0 14px;font-size:15px">We use this for daily match suggestions.</p><div class="row2">${fld('pref.a1','Age from','sel',ages)}${fld('pref.a2','Age to','sel',ages)}</div>${fld('pref.rel','Religion','sel',['Same as mine','Any religion'])}${fld('pref.ctry','Living in','sel',['Any country','Same country as me'])}${fld('pref.ec','Minimum education','sel',['Any',...EDUS])}`}
  return `${head(S.p.edit?'Edit profile':'Build profile')}<div style="background:var(--sf);padding:12px 0 14px;border-bottom:1px solid var(--ln)"><p style="margin:0 16px 8px;font-size:13.5px" class="mut">Step ${st+1} of ${STEPS.length}</p><h3 style="margin:0 16px 10px;font-size:20px">${STEPS[st]}</h3><div class="prog"><i style="width:${(st+1)/STEPS.length*100}%"></i></div></div>
  <div class="scr pad">${body}${S.p.err?`<p class="err">${S.p.err}</p>`:''}</div>
  <div class="foot">${st>0?`<button class="btn ln" style="width:40%" data-a="stepBack">Back</button>`:''}<button class="btn" data-a="stepNext">${st===STEPS.length-1?(S.p.edit?'Save changes':'Submit profile'):'Continue'}</button></div>`;
};
SC.done=()=>`<div class="scr"><div class="okc">${HAS.approved?`<img class="ea big" src="${HAS.approved}" alt="">`:`<div class="cw">${ic('shield',40,1.8)}</div>`}<h1>Profile submitted</h1><p>Our team reviews every new profile, usually within 24 hours. You can browse matches while you wait.</p><p class="fine">Demo: approval comes through in a few seconds.</p></div><div class="pad"><button class="btn" data-a="tab" data-v="home">Start browsing</button></div></div>`;

SC.home=()=>{
  tick();const m=S.me,ps=pool().slice().sort((a,b)=>score(b)-score(a));
  const daily=ps.slice(0,6).sort((a,b)=>hidden(a)-hidden(b)),newm=ps.slice(6).concat(ps.slice(0,2)).slice(0,5);
  const hr=new Date().getHours(),gr=hr<12?'Good morning':hr<17?'Good afternoon':'Good evening';
  const comp=[m.n,m.about,m.photo||1,m.fam,m.job,m.edu].filter(Boolean).length;const pct=Math.round(comp/(m.photo?6:7)*100);
  const inN=Object.values(S.req).filter(r=>r.dir==='in'&&r.st==='pending').length;
  return `<div class="hd"><span class="brand">${esc(S.cfg.name)}</span><span class="loc">${ic('pin',13,2)}${esc(m.city)}</span><span style="flex:1"></span><button class="ib" data-a="tab" data-v="search" aria-label="Filters">${ic('filter',20)}</button><button class="ib" data-a="tab" data-v="requests" aria-label="Notifications">${ic('bell')}${inN?`<span class="dot">${inN}</span>`:''}</button></div>
  <div class="scr">
  ${S.review?`<div class="note">${ic('shield',20)}<span><b>Profile under review.</b> Members will see your profile once it's approved.</span></div>`:''}
  <div class="hi"><h1>${gr}, ${esc(first(m.n))}</h1><p>${m.by==='Self'?'Your profile':'Profile managed by you as '+m.by.toLowerCase()} · ${S.prem?`<span class="crown" style="display:inline">Premium</span>`:`${left()} of ${S.cfg.lim} free proposals left today`}</p>
  <div class="meter"><span>Profile ${pct}% complete</span><i style="--w:${pct}%"></i></div></div>
  <div class="stories"><button class="sto me" data-a="tab" data-v="me"><span class="rg">${photo('me')}<i>+</i></span><small>You</small></button>${newm.map(p=>`<button class="sto" data-a="prof" data-v="${p.id}"><span class="rg">${photo(p,'',false)}</span><small>${esc(first(p.n))}</small></button>`).join('')}</div>
  <h3 class="sec">Today's matches <small>Swipe through</small></h3>
  <div class="car" data-auto="1">${daily.map((p,i)=>`<div class="mc" role="button" tabindex="0" data-a="prof" data-v="${p.id}">${photo(p,'',false)}<span class="pct">${score(p)}% match</span><div class="mt"><b>${esc(first(p.n))}, ${p.age} ${p.ver?`<span class="vb">${ic('check',11,3)}</span>`:''}</b><small>${esc(p.job)} · ${esc(p.city)}</small><span class="tags"><span>${esc(p.rel)}</span>${p.ec?`<span>${esc(p.ec.split(' ')[0])}</span>`:''}${p.by!=='Self'?'<span>Family</span>':''}</span><span class="acts"><button class="ab" data-a="pass" data-v="${(i+1)%daily.length}" aria-label="Pass">${ic('x',20,2.2)}</button><button class="ab ${S.short.includes(p.id)?'on':''}" data-a="short" data-v="${p.id}" aria-label="Shortlist">${ic('star',19,2)}</button><button class="ab lv" data-a="propose" data-v="${p.id}" aria-label="Send proposal">${ic('heart',22,2.2)}</button><button class="ab" data-a="prof" data-v="${p.id}" aria-label="View profile">${ic('chat',19,2)}</button></span></div></div>`).join('')}</div>${dots(daily.length)}
  ${S.prem?'':`<button class="up" data-a="go" data-v="premium"><span class="cw">${ic('crown',24)}</span><span><b>Go Premium</b><small>Unlimited proposals, contact details, chat with any match and protected photos.</small></span></button>`}
  <h3 class="sec">Who viewed you <small>${S.viewers.length} this week</small></h3>
  <div class="list"><button class="lc" data-a="go" data-v="viewers" style="align-items:center"><div style="display:flex">${S.viewers.slice(0,4).map((id,i)=>`<div class="ph ${S.prem||HAS['b:'+id]?'':'bl'}" style="width:44px;height:44px;border-radius:50%;margin-left:${i?-12:0}px;border:2px solid var(--sf)">${!S.prem&&HAS['b:'+id]?`<img src="${HAS['b:'+id]}" alt="">`:pic(byId(id))}</div>`).join('')}</div><span class="tx" style="padding:0"><b style="font-size:15px">${S.prem?'See who viewed your profile':'Members viewed your profile'}</b><span class="l">${S.prem?'Updated today':'Premium shows you who'}</span></span>${ic('chev',20)}</button></div>
  <h3 class="sec">New members <small>Joined this week</small></h3>
  <div class="list" style="padding-bottom:20px">${newm.map(card).join('')}</div>
  </div>${nav('home')}`;
};
function card(p){const r=rq(p.id);return `<button class="lc" data-a="prof" data-v="${p.id}">${photo(p,'',false)}<span class="tx"><b>${esc(p.n)} ${p.ver?verI():''}</b><span class="l">${p.age} yrs · ${ftin(p.h)} · ${esc(p.city)}</span><span class="l">${esc(p.job)} · ${esc(p.rel)}</span><span class="tg"><span class="chip b">${score(p)}% match</span>${p.prem?`<span class="chip g">${ic('crown',14,2)} Premium</span>`:''}${r?`<span class="st ${r.st==='accepted'?'a':r.st==='pending'?'p':'d'}">${r.st==='accepted'?'Accepted':r.dir==='in'&&r.st==='pending'?'Sent you a proposal':r.st==='pending'?'Proposal sent':'Declined'}</span>`:''}</span></span></button>`}

SC.search=()=>{
  const f=S.f,q=(f.q||'').toLowerCase();
  let ps=pool().filter(p=>p.age>=f.a1&&p.age<=f.a2&&(f.rel==='Any'||p.rel===f.rel)&&(f.ctry==='Any'||p.ctry===f.ctry)&&(f.com==='Any'||p.com===f.com)&&(f.lang==='Any'||p.lang===f.lang)&&(f.ec==='Any'||p.ec===f.ec)&&(!q||(p.n+' '+p.job+' '+p.city+' '+p.edu).toLowerCase().includes(q)));
  ps.sort((a,b)=>(score(b)+(b.prem?6:0))-(score(a)+(a.prem?6:0)));
  const act=[f.rel!=='Any'&&f.rel,f.ctry!=='Any'&&f.ctry,f.com!=='Any'&&f.com,f.lang!=='Any'&&f.lang,f.ec!=='Any'&&f.ec,(f.a1!==21||f.a2!==40)&&`Age ${f.a1} to ${f.a2}`].filter(Boolean);
  return `<div class="hd"><h2>Search</h2></div><div class="sbar"><input class="in" id="q" placeholder="Name, profession or city" value="${esc(f.q)}" autocomplete="off"><button class="ib" data-a="sheet" data-v="filters" aria-label="Filters">${ic('filter')}${act.length?`<span class="dot">${act.length}</span>`:''}</button></div>
  <div class="scr"><div class="fchips">${act.length?act.map(a=>`<span class="chip b">${esc(a)}</span>`).join('')+`<button class="chip" style="border:0" data-a="clearF">Clear</button>`:`<span class="chip">Any age 21 to 40</span><span class="chip">All ${ed().rel?'communities':'religions'}</span><span class="chip">All countries</span>`}</div>
  <p class="fine" style="margin:6px 16px 10px">${ps.length} ${ps.length===1?'profile':'profiles'} · premium members are shown first</p>
  <div class="list" id="results" style="padding-bottom:20px">${ps.length?ps.map(card).join(''):`<div class="empty"><div class="cw">${ic('search',28)}</div><b>No matches</b>Try widening the age range or clearing a filter.</div>`}</div></div>${nav('search')}`;
};

SC.profile=()=>{
  const p=byId(S.p.id);if(!p)return SC.home();
  const r=rq(p.id),sl=S.short.includes(p.id),m=S.me;
  const pr=[['Age',`${p.age>=m.pref.a1&&p.age<=m.pref.a2}`,`${m.pref.a1} to ${m.pref.a2}`],['Religion',`${m.pref.rel==='Any religion'||p.rel===m.rel}`,m.pref.rel==='Any religion'?'Any':m.rel],['Living in',`${m.pref.ctry==='Any country'||p.ctry===m.ctry}`,m.pref.ctry==='Any country'?'Any country':m.ctry]];
  let contact;
  if(accepted(p.id)&&S.prem)contact=`<dl class="kv"><dt>Phone</dt><dd>+1 555 01${10+P.indexOf(p)}</dd><dt>Email</dt><dd style="overflow-wrap:anywhere">${first(p.n).toLowerCase()}.family@example.com</dd><dt>Contact person</dt><dd>${p.by==='Self'?first(p.n):p.by==='Parent'?'Father':p.by}</dd></dl>`;
  else if(accepted(p.id))contact=`<div class="lockbox"><span class="cw">${ic('lock',20)}</span><span style="flex:1">Proposal accepted. Upgrade to see phone and email.</span><button class="btn sm gold" data-a="go" data-v="premium">Unlock</button></div>`;
  else contact=`<div class="lockbox"><span class="cw">${ic('lock',20)}</span><span>Shared with premium members after ${first(p.n)} accepts your proposal.</span></div>`;
  let main;
  if(!r)main=`<button class="btn" data-a="propose" data-v="${p.id}">${ic('send',19)} Send proposal</button>`;
  else if(r.dir==='in'&&r.st==='pending')main=`<button class="btn ln" style="flex:1" data-a="decline" data-v="${p.id}">Decline</button><button class="btn" style="flex:1.3" data-a="accept" data-v="${p.id}">Accept proposal</button>`;
  else if(r.st==='accepted')main=`<button class="btn" data-a="chat" data-v="${p.id}">${ic('chat',19)} Open chat</button>`;
  else if(r.st==='pending')main=`<button class="btn gh" disabled>Proposal sent · waiting for reply</button>`;
  else main=`<button class="btn ln" disabled>Proposal declined</button>`;
  return `<div class="scr"><div class="hero">${photo(p)}<div class="grad"></div><div class="tb"><button class="ib" data-a="back" aria-label="Back">${ic('back',24,2)}</button><button class="ib" data-a="sheet" data-v="more" aria-label="More">${ic('dots',24,3)}</button></div>
  <div class="nm"><h1>${esc(p.n)} ${p.ver?`<span style="color:#7cc4ff;display:inline-flex">${ic('shield',22,2)}</span>`:''}</h1><p>${p.age} yrs · ${ftin(p.h)} · ${esc(p.city)}, ${esc(p.ctry)}</p></div></div>
  <div class="facts"><span class="mring"><svg viewBox="0 0 36 36" width="44" height="44"><circle cx="18" cy="18" r="15.5" pathLength="100" fill="none" stroke="var(--ln)" stroke-width="3"/><circle cx="18" cy="18" r="15.5" pathLength="100" fill="none" stroke="var(--a)" stroke-width="3" stroke-linecap="round" stroke-dasharray="100" style="--o:${100-score(p)}" transform="rotate(-90 18 18)"/></svg><b>${score(p)}%</b><small>match</small></span>${p.ver?`<span class="chip">${ic('shield',15)} Verified</span>`:`<span class="chip">Not yet verified</span>`}<span class="chip">${ic('users',15)} Managed by ${p.by==='Self'?'self':p.by.toLowerCase()}</span>${p.prem?`<span class="chip g">${ic('crown',14,2)} Premium</span>`:''}</div>
  <div class="card"><h4>${ic('user',18)} About ${esc(first(p.n))}</h4><p>${esc(p.about)}</p></div>
  <div class="card"><h4>${ic('doc',18)} Basic details</h4><dl class="kv"><dt>Marital status</dt><dd>Never married</dd><dt>Religion</dt><dd>${esc(p.rel)}</dd><dt>Community</dt><dd>${esc(p.com)}</dd><dt>Mother tongue</dt><dd>${esc(p.lang)}</dd><dt>Lives in</dt><dd>${esc(p.city)}, ${esc(p.ctry)}</dd></dl></div>
  <div class="card"><h4>${ic('cap',18)} Education and career</h4><dl class="kv"><dt>Education</dt><dd>${esc(p.edu)}</dd><dt>Profession</dt><dd>${esc(p.job)}</dd></dl></div>
  <div class="card"><h4>${ic('users',18)} Family</h4><p>${esc(p.fam)}</p></div>
  <div class="card"><h4>${ic('heart',18)} Matches your preferences</h4>${pr.map(([k,ok,v])=>`<div class="mrow"><span>${k}: ${esc(v)}</span><span class="${ok==='true'?'y':'n'}">${ok==='true'?ic('check',18,2.4):'No'}</span></div>`).join('')}</div>
  <div class="card"><h4>${ic('phone',18)} Contact details</h4>${contact}</div>
  <p class="fine" style="text-align:center;margin:16px 16px 20px">Sample profile for this demo.</p></div>
  <div class="act"><button class="ib ${sl?'on':''}" data-a="short" data-v="${p.id}" aria-label="Shortlist" aria-pressed="${sl}">${ic('heart',24)}</button>${main}</div>`;
};

SC.requests=()=>{
  const t=S.p.tab||'in',all=Object.entries(S.req).map(([id,r])=>({p:byId(id),...r})).filter(x=>x.p&&!S.blocked.includes(x.p.id)).sort((a,b)=>b.t-a.t);
  const L={in:all.filter(x=>x.dir==='in'&&x.st==='pending'),out:all.filter(x=>x.dir==='out'&&x.st!=='accepted'),ok:all.filter(x=>x.st==='accepted')};
  const it=L[t];
  const row=x=>{const p=x.p;return `<div class="rq"><button class="top" data-a="prof" data-v="${p.id}">${photo(p,'',false)}<span style="flex:1"><b style="display:flex;align-items:center;gap:5px">${esc(p.n)} ${p.ver?verI():''}</b><span class="fine">${p.age} · ${esc(p.job)} · ${esc(p.city)}</span></span>${t==='out'?`<span class="st ${x.st==='pending'?'p':'d'}">${x.st==='pending'?'Pending':'Declined'}</span>`:''}</button>
   ${t==='in'?`<p class="msg">${p.by==='Self'?'':'Sent by '+(p.by==='Parent'?'parent':p.by.toLowerCase())+'. '}"Our family liked ${esc(first(S.me.n))}'s profile and would like to take this forward."</p><div class="row2"><button class="btn ln sm" style="width:100%" data-a="decline" data-v="${p.id}">Decline</button><button class="btn sm" style="width:100%" data-a="accept" data-v="${p.id}">Accept</button></div>`:''}
   ${t==='ok'?`<div class="row2"><button class="btn gh sm" style="width:100%" data-a="prof" data-v="${p.id}">View profile</button><button class="btn sm" style="width:100%" data-a="chat" data-v="${p.id}">Chat</button></div>`:''}</div>`};
  const em={in:['mail','No new proposals','Proposals from other members show up here.','empty-requests'],out:['send','Nothing sent yet','Send a proposal from any profile you like.','empty-requests'],ok:['heart','No accepted proposals yet','When a proposal is accepted, chat unlocks here.','empty-chats']}[t];
  return `<div class="hd"><h2>Requests</h2></div><div class="tabs">${[['in','Received'],['out','Sent'],['ok','Accepted']].map(([k,l])=>`<button data-a="rtab" data-v="${k}" aria-pressed="${t===k}">${l} (${L[k].length})</button>`).join('')}<span class="tind" style="--i:${TI}"></span></div>
  <div class="scr"><div class="stack pad">${t==='out'&&!S.prem?`<div class="note" style="margin:0">${ic('send',20)}<span>${left()} of ${S.cfg.lim} free proposals left today. Resets at midnight.</span></div>`:''}${it.length?it.map(row).join(''):`<div class="empty">${art(em[3],em[0])}<b>${em[1]}</b>${em[2]}</div>`}</div></div>${nav('requests')}`;
};

SC.chats=()=>{
  const ids=Object.keys(S.req).filter(id=>accepted(id)&&!S.blocked.includes(id)).sort((a,b)=>{const la=(S.chats[a]||[]).slice(-1)[0],lb=(S.chats[b]||[]).slice(-1)[0];return (lb?lb.at:0)-(la?la.at:0)});
  return `<div class="hd"><h2>Chats</h2></div><div class="scr">${ids.length?ids.map(id=>{const p=byId(id),c=S.chats[id]||[],l=c.slice(-1)[0];return `<button class="cl" data-a="chat" data-v="${id}">${photo(p,'',false)}<span class="tx"><b>${esc(p.n)}</b><small>${l?esc((l.from==='me'?'You: ':'')+l.t):canChat(id)?'Say hello':'Upgrade to start this chat'}</small></span>${c.unread?`<span class="dot" style="position:static">1</span>`:''}</button>`}).join(''):`<div class="empty">${art('empty-chats','chat')}<b>No chats yet</b>Chat unlocks when a proposal is accepted, so every conversation starts with both families' consent.</div>`}</div>${nav('chats')}`;
};
function canChat(id){const p=byId(id);return S.prem||(p.prem&&(S.chats[id]||[]).some(m=>m.from==='them'))}
const tm=t=>new Date(t).toLocaleTimeString([],{hour:'numeric',minute:'2-digit'});
SC.chat=()=>{
  const p=byId(S.p.id),c=S.chats[p.id]||[];if(c.unread){delete c.unread}
  const ok=canChat(p.id);
  return `<div class="hd"><button class="ib" data-a="back" aria-label="Back">${ic('back',24,2)}</button><button data-a="prof" data-v="${p.id}" style="display:flex;align-items:center;gap:10px;border:0;background:transparent;flex:1;text-align:left;padding:0">${photo(p,'av',false)}<span><b style="display:block;font-size:16px">${esc(p.n)}</b><small class="mut" style="font-size:13px">Proposal accepted</small></span></button><button class="ib" data-a="sheet" data-v="more" aria-label="More">${ic('dots',24,3)}</button></div>
  <div class="scr" id="msgs"><div class="msgs"><div class="sys">Proposal accepted. Keep it respectful: families may read along. Report anything that feels wrong.</div>${c.map(m=>`<div class="bub ${m.from==='me'?'me':''}">${esc(m.t)}<time>${tm(m.at)}</time></div>`).join('')}${S.p.typing?`<div class="typing">${esc(first(p.n))} is typing…</div>`:''}</div></div>
  ${ok?`<form class="comp" id="cform"><input class="in" id="cmsg" placeholder="Write a message" autocomplete="off"><button class="ib" aria-label="Send">${ic('send',20,2)}</button></form>`
  :`<div class="foot" style="flex-direction:column;gap:8px"><p class="fine" style="margin:0;text-align:center">Free members can reply when a premium member writes first. Upgrade to start this chat.</p><button class="btn gold" data-a="go" data-v="premium">${ic('crown',19,2)} See Premium</button></div>`}`;
};

SC.premium=()=>{
  const pr=PRICES[S.cfg.cur],mo=[3,6,12],pl=S.plan;
  if(S.prem)return `${head('Premium')}<div class="scr"><div class="okc"><div class="cw">${ic('crown',40)}</div><h1>You're Premium</h1><p>${mo[S.plan]} month plan · renews automatically unless cancelled.</p></div><div class="pad stack"><button class="btn" data-a="tab" data-v="home">Back to matches</button><button class="btn ln" data-a="cancelPrem">Cancel subscription (demo)</button></div></div>`;
  return `<div class="scr"><div class="pw" ${HAS.premium?`style="background:linear-gradient(color-mix(in srgb,var(--b) 30%,transparent),color-mix(in srgb,var(--b) 88%,#000)),url(${HAS.premium}) center/cover"`:''}><button class="ib" data-a="back" aria-label="Close">${ic('x',24,2)}</button><div class="cw">${ic('crown',32)}</div><h1>${esc(S.cfg.name)} Premium</h1><p>Find the right match sooner</p></div>
  <div class="ben">${[['send','Unlimited proposals every day'],['phone','Phone and email after acceptance'],['chat','Start chats with any accepted match'],['eye','See protected photos and who viewed you'],['bolt','Boost: appear higher in search'],['filter','Advanced filters: community, language, education']].map(([i,t])=>`<div>${ic(i,20)}<span>${t}</span></div>`).join('')}</div>
  <div class="plans">${mo.map((m,i)=>`<label class="plan">${i===2?'<span class="tagb">Best value</span>':''}<input type="radio" name="plan" value="${i}" ${pl===i?'checked':''} data-a="plan"><span class="tx"><b>${m} months</b><small>${money(pr[i]/m,S.cfg.cur)} a month</small></span><span class="pr">${money(pr[i],S.cfg.cur)}</span></label>`).join('')}</div>
  <div style="padding:0 16px 12px"><button class="btn gold" data-a="buy">Continue · ${money(pr[pl],S.cfg.cur)}</button></div>
  <p class="terms">Charged ${money(pr[pl],S.cfg.cur)} for ${mo[pl]} months through your App Store or Google Play account. Renews automatically at the same price unless you cancel at least 24 hours before the period ends. Manage or cancel any time in your store account settings. Demo only: no payment is taken.</p></div>`;
};

SC.me=()=>{
  const m=S.me;
  const R=(a,v,i,t,s,x='')=>`<button class="mi" data-a="${a}" data-v="${v}"><span class="lic">${ic(i,21)}</span><span class="tx">${t}${s?`<small>${s}</small>`:''}</span>${x||ic('chev',18)}</button>`;
  const crownX=S.prem?ic('chev',18):`<span class="crown">${ic('crown',18,2)}</span>`;
  const privL={all:'Everyone signed in',accepted:'Blurred until accepted',premium:'Premium and accepted matches'}[m.priv];
  return `<div class="hd"><h2>Me</h2></div><div class="scr"><div class="mehead">${photo('me')}<div><b>${esc(m.n)} ${m.ver?verI():''}</b><div class="fine">${m.age} · ${esc(m.city)} · ${esc(m.job||'')}</div><div class="fine">${S.review?'Under review':'Approved and visible'} · managed by ${m.by==='Self'?'self':'you'}</div></div></div>
  ${S.prem?`<div class="note">${ic('crown',20)}<span><b>Premium member.</b> ${[3,6,12][S.plan]} month plan.</span></div>`:`<button class="up" data-a="go" data-v="premium"><span class="cw">${ic('crown',24)}</span><span><b>Upgrade to Premium</b><small>${left()} of ${S.cfg.lim} free proposals left today</small></span></button>`}
  <div class="menu">${R('edit','','edit','Edit profile','Basics, family, about, photos')}${R('editPref','','heart','Partner preferences',`Age ${m.pref.a1} to ${m.pref.a2} · ${m.pref.rel}`)}${R('sheet','privacy','lock','Photo privacy',privL)}</div>
  <div class="menu">${R('go','viewers','eye','Who viewed my profile',`${S.viewers.length} this week`,crownX)}${R('boost','','bolt','Boost my profile',S.boost?'Boost active: shown higher for 24 hours':'Appear higher in search for 24 hours',S.prem?`<span class="sw ${S.boost?'on':''}"></span>`:crownX)}${R('go','shortlist','heart','Shortlist',`${S.short.length} saved`)}</div>
  <div class="menu">${R('sheet','notif','bell','Notifications','Proposals, acceptances and messages')}${R('go','blocked','ban','Blocked members',`${S.blocked.length}`)}${R('sheet','terms','doc','Terms and privacy','')}</div>
  <div class="menu">${R('logout','','out','Log out','')}<button class="mi red" data-a="sheet" data-v="delete"><span class="lic">${ic('trash',21)}</span><span class="tx">Delete account<small>Removes your profile, photos and chats</small></span></button></div>
  <p class="fine" style="text-align:center;margin:18px">${esc(S.cfg.name)} · demo build by GRIT Technologies</p></div>${nav('me')}`;
};
SC.viewers=()=>`${head('Who viewed you')}<div class="scr">${S.prem?'':`<div class="note">${ic('crown',20)}<span>Upgrade to see who viewed your profile.</span></div>`}<div class="list" style="padding-top:14px">${S.viewers.map(id=>{const p=byId(id);return S.prem?card(p):`<div class="lc">${`<div class="ph ${HAS['b:'+p.id]?'':'bl'}">${HAS['b:'+p.id]?`<img src="${HAS['b:'+p.id]}" alt="">`:pic(p)}</div>`}<span class="tx"><b>${esc(first(p.n))[0]}••••</b><span class="l">${p.age} yrs · ${esc(p.city)}</span></span></div>`}).join('')}</div>${S.prem?'':`<div class="pad"><button class="btn gold" data-a="go" data-v="premium">See Premium</button></div>`}</div>`;
SC.shortlist=()=>`${head('Shortlist')}<div class="scr"><div class="list" style="padding-top:14px">${S.short.length?S.short.map(id=>card(byId(id))).join(''):`<div class="empty">${art('empty-shortlist','heart')}<b>No one saved yet</b>Tap the heart on a profile to keep it here.</div>`}</div></div>`;
SC.blocked=()=>`${head('Blocked members')}<div class="scr"><div class="list" style="padding-top:14px">${S.blocked.length?S.blocked.map(id=>{const p=byId(id);return `<div class="lc" style="align-items:center">${photo(p,'av',false)}<span class="tx"><b>${esc(p.n)}</b></span><button class="btn ln sm" data-a="unblock" data-v="${id}">Unblock</button></div>`}).join(''):`<div class="empty"><div class="cw">${ic('ban',28)}</div><b>No blocked members</b>Blocked members can't see your profile or contact you.</div>`}</div></div>`;

/* sheets */
const SH={};
SH.filters=()=>{const f=S.f,ages=Array.from({length:33},(_,i)=>18+i),lk=!S.prem;
  const sel=(k,l,o,locked)=>`<label class="fl"><span style="display:flex;justify-content:space-between">${l}${locked?`<span class="crown">${ic('crown',16,2)}</span>`:''}</span><select class="in" id="ff_${k}" data-f="${k}" ${locked?'disabled':''}>${o.map(x=>`<option ${String(f[k])===String(x)?'selected':''}>${esc(x)}</option>`).join('')}</select></label>`;
  const coms=[...new Set(pool().map(p=>p.com))];
  return `<h3>Filters</h3><p>Basic filters are free. Advanced filters come with Premium.</p><div class="row2">${sel('a1','Age from',ages)}${sel('a2','Age to',ages)}</div>${sel('rel','Religion',['Any',...(ed().rel||RELS)])}${sel('ctry','Living in',['Any',...CTRY])}
  <h3 style="font-size:16px;margin:8px 0 10px">Advanced</h3>${lk?`<button class="note" style="margin:0 0 12px;border:0;width:100%;text-align:left" data-a="go" data-v="premium">${ic('crown',20)}<span>Unlock community, language and education filters with Premium.</span></button>`:''}
  ${sel('com','Community',['Any',...coms],lk)}${sel('lang','Mother tongue',['Any',...LANGS],lk)}${sel('ec','Education',['Any',...EDUS],lk)}
  <div class="row2" style="margin-top:6px"><button class="btn ln" data-a="clearF">Reset</button><button class="btn" data-a="closeSheet">Show results</button></div>`};
SH.propose=()=>{const p=byId(S.sheet.id);return `<h3>Send a proposal to ${esc(first(p.n))}?</h3><p>${p.by==='Self'?esc(first(p.n))+' manages this profile.':'This profile is managed by '+(p.by==='Parent'?'a parent':'a '+p.by.toLowerCase())+'.'} They'll see your profile and can accept or decline.</p>
  <label class="fl"><span>Add a short note (optional)</span><textarea class="in" id="pnote" maxlength="240" style="height:90px">${S.me.rel==='Islam'?'Assalamu alaikum. ':'Hello. '}Our family liked your profile and would like to take this forward.</textarea></label>
  ${S.prem?'':`<p class="fine" style="margin:-4px 0 14px">This uses 1 of your ${left()} free proposals left today.</p>`}<button class="btn" data-a="sendProp" data-v="${p.id}">${ic('send',19)} Send proposal</button>`};
SH.limit=()=>`<div style="text-align:center"><div class="empty" style="padding:10px 0 6px"><div class="cw">${ic('send',28)}</div></div><h3>That's today's free proposals</h3><p>Free members can send ${S.cfg.lim} ${S.cfg.lim===1?'proposal':'proposals'} a day. More are available at midnight, or send as many as you like with Premium.</p><div class="stack"><button class="btn gold" data-a="go" data-v="premium">${ic('crown',19,2)} See Premium</button><button class="btn ln" data-a="closeSheet">Maybe later</button></div></div>`;
SH.more=()=>{const id=S.p.id,p=byId(id);return `<h3>${esc(p.n)}</h3><div class="menu" style="margin:10px 0 0"><button class="mi" data-a="short" data-v="${id}"><span class="lic">${ic('heart',21)}</span><span class="tx">${S.short.includes(id)?'Remove from shortlist':'Add to shortlist'}</span></button><button class="mi" data-a="sheet" data-v="report"><span class="lic">${ic('flag',21)}</span><span class="tx">Report profile<small>Fake profile, abuse or something else</small></span></button><button class="mi red" data-a="sheet" data-v="block"><span class="lic">${ic('ban',21)}</span><span class="tx">Block ${esc(first(p.n))}<small>They won't see you or contact you</small></span></button></div>`};
SH.report=()=>`<h3>Report ${esc(first(byId(S.p.id).n))}</h3><p>Reports go to the moderation team and stay private.</p>${['Fake profile or impersonation','Inappropriate photos','Harassment or abuse','Already married or not genuine','Asking for money','Something else'].map((r,i)=>`<label class="radio"><input type="radio" name="rr" ${i===0?'checked':''}><span><b>${r}</b></span></label>`).join('')}<button class="btn" data-a="report">Send report</button>`;
SH.block=()=>`<h3>Block ${esc(first(byId(S.p.id).n))}?</h3><p>They won't be able to see your profile, send you proposals or message you. You can unblock from settings.</p><div class="row2"><button class="btn ln" data-a="closeSheet">Cancel</button><button class="btn" style="background:#c62f3b" data-a="block">Block</button></div>`;
SH.privacy=()=>`<h3>Photo privacy</h3><p>Choose who sees your photos clearly. Everyone else sees a blurred photo.</p>${[['all','Everyone signed in'],['accepted','Blur until a proposal is accepted'],['premium','Premium members and accepted matches']].map(([v,t])=>`<label class="radio"><input type="radio" name="pv" value="${v}" data-a="setPriv" ${S.me.priv===v?'checked':''}><span><b>${t}</b></span></label>`).join('')}<button class="btn" data-a="closeSheet">Done</button>`;
SH.notif=()=>`<h3>Notifications</h3><p>Push notifications on your phone.</p><div class="menu" style="margin:0 0 14px">${[['p','New proposals'],['a','Proposal accepted'],['m','New messages']].map(([k,l])=>`<button class="mi" data-a="notif" data-v="${k}"><span class="tx">${l}</span><span class="sw ${S.notif[k]?'on':''}"></span></button>`).join('')}</div><button class="btn" data-a="closeSheet">Done</button>`;
SH.terms=()=>`<h3>Terms and privacy</h3><p>Members must be 18 or older. Religion, community and family details are sensitive personal data: they are shown only to signed-in members, and photos and contact details follow your privacy settings. You can download or delete your data at any time.</p><p class="fine">Each client publishes their own terms and privacy policy. This text is a placeholder for the demo.</p><button class="btn" data-a="closeSheet">Close</button>`;
SH.delete=()=>`<h3>Delete your account?</h3><p>This permanently removes your profile, photos, proposals and chats. If you have Premium, cancel it in your store account so you aren't charged again.</p><div class="row2"><button class="btn ln" data-a="closeSheet">Keep account</button><button class="btn" style="background:#c62f3b" data-a="delAcc">Delete</button></div>`;

/* render */
let NAV='fade',ENTER=false,TI=0,PTI=0;
const RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
const RISE='.hi,.note,.up,.car,.lc,.card,.rq,.menu,.cl,.plan,.ben>div,.mehead,.empty,.okc,.facts,.opt,.radio,.fl';
function fitP(){const d=document.getElementById('device');if(!d)return;if(innerWidth<600){d.style.zoom='';return}const top=innerWidth<900?42:0;d.style.zoom=Math.min(1,(innerHeight-top-32)/844,(innerWidth-24)/390).toFixed(3)}
addEventListener('resize',fitP);setTimeout(fitP);
setInterval(()=>{const c=document.getElementById('clk');if(c){const t=new Date();c.textContent=`${t.getHours()%12||12}:${String(t.getMinutes()).padStart(2,'0')}`}},15000);
function render(){
  const r=S.route,fn=SC[r]||SC.welcome,key=r+(S.p.id||'');
  if(r==='requests'){PTI=TI;TI=['in','out','ok'].indexOf(S.p.tab||'in')}
  const old=view.lastElementChild,same=view.dataset.r===key;
  const sc=old&&old.querySelector('.scr'),keep=same&&sc?sc.scrollTop:0;
  const hz=same&&old?[...old.querySelectorAll('.car,.slides')].map(e=>e.scrollLeft):[];
  const pg=document.createElement('div');pg.className='pg';pg.innerHTML=fn();
  if(same||!old||RM){view.replaceChildren(pg)}
  else{
    const d=NAV;[...view.children].forEach(c=>{if(c!==old)c.remove()});
    old.className='pg out-'+d;old.inert=true;pg.classList.add('in-'+d);view.appendChild(pg);
    setTimeout(()=>old.remove(),d==='fade'?320:460);setTimeout(()=>pg.classList.remove('in-'+d),480);
  }
  if(!RM&&(ENTER||(!same&&NAV==='fade'))){pg.classList.add('enter');pg.querySelectorAll(RISE).forEach((e,i)=>e.style.animationDelay=Math.min(i,9)*45+'ms');setTimeout(()=>pg.classList.remove('enter'),1100)}
  ENTER=false;NAV='fade';view.dataset.r=key;
  const ns=pg.querySelector('.scr');if(ns)ns.scrollTop=r==='chat'?ns.scrollHeight:keep;
  pg.querySelectorAll('.car,.slides').forEach((e,i)=>{if(hz[i])e.scrollLeft=hz[i];setupSlider(e)});
  const ti=pg.querySelector('.tind');if(ti&&PTI!==TI){ti.style.setProperty('--i',PTI);requestAnimationFrame(()=>requestAnimationFrame(()=>ti.style.setProperty('--i',TI)));PTI=TI}
  renderSheet();save();
}
function renderSheet(){
  const k=S.sheet&&SH[S.sheet.t]?S.sheet.t+(S.sheet.id||''):'';
  if(!k){sheetEl.className='';sheetEl.innerHTML='';sheetEl.dataset.k='';return}
  const body=`<div class="grab" aria-hidden="true"><i></i></div>${SH[S.sheet.t]()}`;
  if(sheetEl.dataset.k===k&&sheetEl.querySelector('.sh')){sheetEl.querySelector('.sh').innerHTML=body;return}
  sheetEl.innerHTML=`<div class="bk" data-a="closeSheet"></div><div class="sh" role="dialog" aria-modal="true">${body}</div>`;sheetEl.className='on';sheetEl.dataset.k=k;
}
function closeSheet(){
  if(!S.sheet)return;
  if(RM||!sheetEl.querySelector('.sh')){S.sheet=null;renderSheet();return}
  sheetEl.classList.add('closing');setTimeout(()=>{S.sheet=null;renderSheet()},240);
}
/* sliders: dots, scale effect, autoplay */
function slideIdx(el){const kids=[...el.children],c=el.scrollLeft+el.clientWidth/2;let b=0,bd=1e9;kids.forEach((k,i)=>{const d=Math.abs(k.offsetLeft+k.offsetWidth/2-c);if(d<bd){bd=d;b=i}});return b}
function paintSlider(el){
  const i=slideIdx(el),dd=el.nextElementSibling;
  if(dd&&dd.classList.contains('dots'))[...dd.children].forEach((d,j)=>d.setAttribute('aria-current',j===i));
  if(el.classList.contains('car')&&!RM){const c=el.scrollLeft+el.clientWidth/2;[...el.children].forEach(k=>{const d=Math.min(1,Math.abs(k.offsetLeft+k.offsetWidth/2-c)/k.offsetWidth);k.style.transform=`scale(${1-d*.09})`;k.style.opacity=1-d*.35})}
}
function goSlide(el,i){const k=el.children[i];if(k)el.scrollTo({left:k.offsetLeft-(el.clientWidth-k.offsetWidth)/2,behavior:RM?'auto':'smooth'})}
function setupSlider(el){
  paintSlider(el);let raf=0;
  el.addEventListener('scroll',()=>{if(!raf)raf=requestAnimationFrame(()=>{raf=0;paintSlider(el)})},{passive:true});
  if(el.dataset.auto&&!RM){let stop=false;['pointerdown','wheel','touchstart'].forEach(ev=>el.addEventListener(ev,()=>stop=true,{passive:true}));
    const t=setInterval(()=>{if(!el.isConnected){clearInterval(t);return}if(stop||S.sheet)return;const n=el.children.length;goSlide(el,(slideIdx(el)+1)%n)},4800)}
}
let tT;
function toast(msg,act){toastEl.innerHTML=`${ic('bell',20)}<span>${msg}</span>${act?`<button data-a="${act[0]}" data-v="${act[1]}">${act[2]}</button>`:''}`;toastEl.className='on';clearTimeout(tT);tT=setTimeout(()=>toastEl.className='',act?5200:3200)}
function go(r,p={}){NAV='fwd';if(S.route!==r||JSON.stringify(S.p)!==JSON.stringify(p)){S.hist.push({r:S.route,p:S.p});S.hist=S.hist.slice(-25)}S.route=r;S.p=p;S.sheet=null;render()}
function tab(r){NAV='fade';S.hist=[];S.route=r;S.p={};S.sheet=null;render()}

/* onboarding + seeding */
function demoUser(){
  const e=S.cfg.ed;
  const base={g:'m',age:29,h:178,mar:'Never married',ctry:'United Kingdom',city:'London',ec:"Bachelor's degree",edu:'BSc Software Engineering',job:'Software engineer',inc:'$60k to $120k',by:'Parent',ft:'Nuclear family',priv:'accepted',look:{s:2,h:0,st:'short',o:'#1f5f6b',bg:BGS[1],g:'m'},pref:{a1:23,a2:31,rel:'Same as mine',ctry:'Any country',ec:'Any'}};
  base.photo=HAS.m1||'';
  if(e==='christian')return {...base,photo:HAS.m9||'',n:'James Carter',rel:'Christianity',com:'Protestant',lang:'English',look:{...base.look,s:0,h:2},fam:'Father: engineer · Mother: teacher · 1 sister',about:'Software engineer at a fintech company in London. Faithful, close to family, and I enjoy football, hiking and good food.'};
  if(e==='hindu')return {...base,photo:HAS.m8||'',n:'Rahul Verma',rel:'Hinduism',com:'South Asian',lang:'Hindi',fam:'Father: retired banker · Mother: homemaker · 1 brother',about:'Software engineer in London. Simple, honest and close to my parents. I enjoy cricket, travel and cooking.'};
  return {...base,n:'Karim Hassan',rel:'Islam',com:'Arab',lang:'Arabic',look:{...base.look,bd:1},fam:'Father: businessman · Mother: homemaker · 2 sisters',about:'Software engineer at a fintech company in London. Practising, simple and close to family. I enjoy football, travelling and good food.'};
}
function seed(){
  const o=pool().slice().sort((a,b)=>score(b)-score(a));
  S.req={};S.chats={};S.short=[];S.viewers=[];
  const pr=o.find(p=>p.prem)||o[0];
  if(pr){S.req[pr.id]={dir:'in',st:'accepted',t:Date.now()-3.6e6};S.chats[pr.id]=[{from:'them',t:`Hello! Thank you for accepting our proposal. My family would like to know a little more about ${first(S.me.n)}'s family. Is it okay to talk here first?`,at:Date.now()-3.4e6}];S.chats[pr.id].unread=1}
  const rest=o.filter(p=>p!==pr);
  rest.slice(1,3).forEach((p,i)=>S.req[p.id]={dir:'in',st:'pending',t:Date.now()-(i+1)*7.2e6});
  S.viewers=rest.slice(2,6).map(p=>p.id);
}
function startOnb(){
  const f=S.p.for,g=f==='Son'||f==='Brother'?'m':f==='Daughter'||f==='Sister'?'f':S.p.g;
  const rel=(ed().rel||RELS)[0];
  S.onb={n:'',g,age:27,h:g==='m'?173:160,mar:'Never married',ctry:'United Kingdom',city:'',rel,com:COMS[rel][0],lang:'English',ec:"Bachelor's degree",edu:'',job:'',inc:'Prefer not to say',by:f==='Self'?'Self':f==='Son'||f==='Daughter'?'Parent':f==='Relative'?'Relative':'Sibling',ft:'Nuclear family',fam:'',about:'',priv:'accepted',photo:'',look:{s:2,h:1,st:g==='m'?'short':'long',o:'#8e1b3f',bg:BGS[g==='m'?1:4],g},pref:{a1:g==='m'?22:26,a2:g==='m'?30:35,rel:'Same as mine',ctry:'Any country',ec:'Any'}};
  S.step=0;go('build',{});
}
function finishOnb(){
  const edit=S.p.edit;S.me=JSON.parse(JSON.stringify(S.onb));S.onb=null;
  if(edit){toast('Profile updated');go('me');return}
  S.prem=false;S.boost=false;S.sentN=0;S.day=today();S.review=true;seed();S.hist=[];S.route='done';S.p={};render();
  setTimeout(()=>{if(S.me&&S.review){S.review=false;S.me.ver=true;toast('Your profile was approved and is now visible to members');render()}},9000);
}

/* actions */
const A={
 go:v=>go(v),tab:v=>tab(v),back:()=>{const h=S.hist.pop();NAV='back';if(h){S.route=h.r;S.p=h.p;S.sheet=null;render()}else tab(S.me?'home':'welcome')},
 mode:v=>{S.p={...S.p,mode:v,err:''};render()},
 signup:()=>{if(!document.getElementById('age18').checked){S.p={...S.p,err:'Please confirm the member is 18 or older.'};render();return}go('otp',{mode:S.p.mode})},
 otp:()=>{const v=(document.getElementById('otp').value||'').trim();if(!/^\d{4}$/.test(v)){S.p={...S.p,err:'Enter the 4-digit code.'};render();return}go('for',{})},
 for:v=>{S.p={...S.p,for:v};render()},gen:v=>{S.p={...S.p,g:v};render()},forNext:()=>startOnb(),
 stepBack:()=>{S.step--;S.p={...S.p,err:''};render()},
 stepNext:()=>{const o=S.onb;S.p={...S.p,err:''};
   if(S.step===0){if(!o.n.trim()){S.p.err='Please add a name.';render();return}if(!(+o.age>=18)){S.p.err='Members must be 18 or older.';render();return}if(!o.city.trim())o.city='London'}
   if(S.step===2&&!o.job.trim())o.job='Professional';
   if(+o.pref.a1>+o.pref.a2){S.p.err='"Age from" must be lower than "Age to".';render();return}
   if(S.step<STEPS.length-1){S.step++;render();view.querySelector('.scr').scrollTop=0}else finishOnb()},
 demo:()=>{S.me=demoUser();S.prem=false;S.boost=false;S.sentN=0;S.day=today();S.review=false;S.me.ver=true;seed();tab('home');setTimeout(()=>toast('You are browsing as a sample member. Try sending a proposal.'),400)},
 prof:v=>go('profile',{id:v}),
 sheet:v=>{S.sheet={t:v,id:S.p.id};renderSheet()},closeSheet:()=>closeSheet(),pass:(v,t)=>{goSlide(t.closest('.car'),+v)},slide:(v,t)=>{const el=t.closest('.dots').previousElementSibling;goSlide(el,+v)},
 propose:v=>{tick();if(!S.prem&&left()<=0){S.sheet={t:'limit'};render();return}S.sheet={t:'propose',id:v};render()},
 sendProp:v=>{tick();if(!S.prem&&left()<=0){S.sheet={t:'limit'};render();return}
   const p=byId(v);S.req[v]={dir:'out',st:'pending',t:Date.now()};if(!S.prem)S.sentN++;S.sheet=null;render();
   toast(`Proposal sent to ${esc(first(p.n))}.${S.prem?'':` ${left()} free left today.`}`);
   if(p.ver)setTimeout(()=>{const r=S.req[v];if(!r||r.st!=='pending')return;r.st='accepted';r.t=Date.now();if(p.prem){S.chats[v]=[{from:'them',t:`Thank you for the proposal. ${p.by==='Self'?'I':'Our family'} would be happy to talk.`,at:Date.now()}];S.chats[v].unread=1}else S.chats[v]=S.chats[v]||[];
     toast(`${esc(first(p.n))} accepted your proposal. Chat is open.`,['chat',v,'Open']);render()},7000)},
 accept:v=>{S.req[v].st='accepted';S.req[v].t=Date.now();S.chats[v]=S.chats[v]||[];toast(`You accepted ${esc(first(byId(v).n))}'s proposal. Chat is open.`,['chat',v,'Chat']);render()},
 decline:v=>{S.req[v].st='declined';toast('Proposal declined. They will be told politely.');render()},
 rtab:v=>{S.p={tab:v};ENTER=true;render()},
 chat:v=>{if(S.chats[v])delete S.chats[v].unread;go('chat',{id:v})},
 short:v=>{const i=S.short.indexOf(v);if(i>=0){S.short.splice(i,1);toast('Removed from shortlist')}else{S.short.push(v);toast('Added to shortlist')}S.sheet=null;render()},
 report:()=>{S.sheet=null;toast('Thank you. The moderation team will review this report within 24 hours.');render()},
 block:()=>{const id=S.p.id;S.blocked.push(id);S.sheet=null;toast(`${esc(first(byId(id).n))} is blocked.`);tab('home')},
 unblock:v=>{S.blocked=S.blocked.filter(x=>x!==v);render()},
 plan:(v,t)=>{S.plan=+t.value;render()},
 buy:()=>{S.prem=true;toast('Welcome to Premium. Everything is unlocked.');render()},
 cancelPrem:()=>{S.prem=false;S.boost=false;toast('Subscription cancelled (demo).');tab('me')},
 clearF:()=>{S.f={a1:21,a2:40,rel:'Any',ctry:'Any',com:'Any',lang:'Any',ec:'Any',q:''};render()},
 edit:()=>{S.onb=JSON.parse(JSON.stringify(S.me));S.step=0;go('build',{edit:1})},
 editPref:()=>{S.onb=JSON.parse(JSON.stringify(S.me));S.step=5;go('build',{edit:1})},
 setPriv:(v,t)=>{S.me.priv=t.value;save()},
 notif:v=>{S.notif[v]=!S.notif[v];render()},
 boost:()=>{if(!S.prem){go('premium');return}S.boost=!S.boost;toast(S.boost?'Boost on. You\'ll show higher in search for 24 hours.':'Boost off.');render()},
 logout:()=>{S.hist=[];S.route='welcome';S.p={};render()},
 delAcc:()=>{const c=S.cfg;S=fresh();S.cfg=c;render();toast('Account deleted.')},
};
document.getElementById('app').addEventListener('click',e=>{
  const t=e.target.closest('[data-a]');if(!t)return;
  if(t.tagName==='INPUT'&&t.type==='radio'){A[t.dataset.a]&&A[t.dataset.a](t.dataset.v,t,e);return}
  if(t.closest('label')&&t.tagName==='LABEL')return;
  e.preventDefault();if(t.closest('#toast'))toastEl.className='';
  A[t.dataset.a]&&A[t.dataset.a](t.dataset.v,t,e);
});
document.getElementById('app').addEventListener('input',e=>{
  const t=e.target;
  if(t.dataset.k&&S.onb){const ks=t.dataset.k.split('.');let o=S.onb;while(ks.length>1)o=o[ks.shift()];o[ks[0]]=t.type==='number'||/a[12]$/.test(t.dataset.k)?+t.value:t.value;
    if(t.dataset.k==='rel'){S.onb.com=(COMS[t.value]||['Other'])[0];render()}else save()}
  if(t.id==='q'){S.f.q=t.value;const sc=view.querySelector('.scr'),pos=t.selectionStart;render();const q=document.getElementById('q');q.focus();try{q.setSelectionRange(pos,pos)}catch(x){}}
});
document.getElementById('app').addEventListener('change',e=>{
  const t=e.target;
  if(t.dataset.f){S.f[t.dataset.f]=/a[12]/.test(t.dataset.f)?+t.value:t.value;render()}
  if(t.id==='upl'&&t.files[0]){const fr=new FileReader();fr.onload=()=>{const img=new Image();img.onload=()=>{const c=document.createElement('canvas'),k=Math.min(1,480/Math.max(img.width,img.height));c.width=img.width*k;c.height=img.height*k;c.getContext('2d').drawImage(img,0,0,c.width,c.height);S.onb.photo=c.toDataURL('image/jpeg',.8);render()};img.src=fr.result};fr.readAsDataURL(t.files[0])}
});
document.getElementById('app').addEventListener('submit',e=>{
  e.preventDefault();const inp=document.getElementById('cmsg'),v=inp.value.trim();if(!v)return;
  const id=S.p.id;(S.chats[id]=S.chats[id]||[]).push({from:'me',t:v,at:Date.now()});render();
  const n=S.chats[id].filter(m=>m.from==='me').length;
  setTimeout(()=>{if(S.route==='chat'&&S.p.id===id){S.p.typing=1;render()}},900);
  setTimeout(()=>{S.chats[id].push({from:'them',t:REPLIES[(n-1)%REPLIES.length],at:Date.now()});if(S.route==='chat'&&S.p.id===id){S.p.typing=0}else S.chats[id].unread=1;render();const f=document.getElementById('cmsg');if(f&&S.route==='chat')f.focus()},2600);
  const f=document.getElementById('cmsg');if(f)f.focus();
});

/* rebrand panel */
const edsEl=document.getElementById('eds');
function paintPanel(){
  edsEl.innerHTML=Object.entries(ED).map(([k,e])=>`<button type="button" data-ed="${k}" aria-pressed="${S.cfg.ed===k}"><i style="background:${e.b}"></i><span><span>${e.name}</span><small>${e.tag}</small></span></button>`).join('');
  document.getElementById('cfgName').value=S.cfg.name;
  document.getElementById('cfgCol').value=S.cfg.b||ed().b;
  document.getElementById('cfgLim').value=String(S.cfg.lim);
  document.getElementById('cfgCur').value=S.cfg.cur;
  document.getElementById('pName').textContent=S.cfg.name;
  document.title=S.cfg.name+' matrimony app demo';
  const r=document.documentElement.style;r.setProperty('--b',S.cfg.b||ed().b);r.setProperty('--a',ed().a);
}
const INC=['Phone OTP or email sign-up with an 18+ gate','Profiles managed by self, parent or sibling','Six-step profile builder with partner preferences','Daily matches with a match score','Search with free and premium filters','Proposals with a daily free limit','Received, sent and accepted requests','Chat that unlocks after acceptance','Premium paywall: 3, 6 and 12 months','Photo blur and privacy settings','Block, report and delete account','Who viewed me and profile boost'];
document.getElementById('inc').innerHTML=INC.map(t=>`<li>${ic('check',18,2.4)}<span>${t}</span></li>`).join('');
edsEl.addEventListener('click',e=>{const b=e.target.closest('[data-ed]');if(!b)return;const k=b.dataset.ed;S.cfg.ed=k;S.cfg.name=ED[k].name;S.cfg.b='';
  if(S.me&&!S.p.edit){const was=S.me.n;if(['Karim Hassan','James Carter','Rahul Verma'].includes(was)){S.me=demoUser();S.me.ver=true;seed()}}
  if(S.route==='profile'&&!pool().some(p=>p.id===S.p.id)){S.hist=[];S.route='home';S.p={}}
  paintPanel();render()});
document.getElementById('cfgName').addEventListener('input',e=>{S.cfg.name=e.target.value.trim()||ed().name;document.getElementById('pName').textContent=S.cfg.name;render()});
document.getElementById('cfgCol').addEventListener('input',e=>{S.cfg.b=e.target.value;paintPanel();save()});
document.getElementById('cfgLim').addEventListener('change',e=>{S.cfg.lim=+e.target.value;render()});
document.getElementById('cfgCur').addEventListener('change',e=>{S.cfg.cur=e.target.value;render()});
document.getElementById('cfgReset').addEventListener('click',()=>{const c=S.cfg;S=fresh();S.cfg=c;render();document.body.classList.remove('sp')});
document.getElementById('openP').addEventListener('click',()=>document.body.classList.add('sp'));
document.getElementById('closeP').addEventListener('click',()=>document.body.classList.remove('sp'));

/* scroll effects: header shadow + hero parallax */
view.addEventListener('scroll',e=>{const sc=e.target;if(!sc.classList||!sc.classList.contains('scr'))return;
  if(sc._r)return;sc._r=requestAnimationFrame(()=>{sc._r=0;const y=sc.scrollTop,pg=sc.closest('.pg'),hd=pg&&pg.querySelector('.hd');if(hd)hd.classList.toggle('sc',y>4);
  const im=!RM&&sc.querySelector('.hero .ph:not(.bl)>img,.hero .ph:not(.bl)>svg');if(im)im.style.transform=y>=0?`translate3d(0,${y*.38}px,0)`:`scale(${1-y/380})`})},true);
/* drag the sheet down to close */
sheetEl.addEventListener('pointerdown',e=>{const g=e.target.closest('.grab');if(!g)return;const sh=sheetEl.querySelector('.sh');const y0=e.clientY;let dy=0;g.setPointerCapture(e.pointerId);sh.style.animation='none';sh.style.transition='none';
  const mv=ev=>{dy=Math.max(0,ev.clientY-y0);sh.style.transform=`translate3d(0,${dy}px,0)`};
  const up=()=>{g.removeEventListener('pointermove',mv);g.removeEventListener('pointerup',up);g.removeEventListener('pointercancel',up);
    if(dy>80){sh.style.transition='transform .22s ease-in';sh.style.transform='translate3d(0,100%,0)';sheetEl.querySelector('.bk').style.cssText='transition:opacity .22s;opacity:0';setTimeout(()=>{S.sheet=null;renderSheet()},220)}
    else{sh.style.transition='transform .3s cubic-bezier(.2,.9,.3,1.1)';sh.style.transform=''}};
  g.addEventListener('pointermove',mv);g.addEventListener('pointerup',up);g.addEventListener('pointercancel',up)});

if(!S.me&&!['welcome','signup','otp','for','build'].includes(S.route))S.route='welcome';
if(S.route==='build'&&!S.onb)S.route=S.me?'home':'welcome';
paintPanel();render();
const ASSETS=[...P.map(p=>[p.id,'img/'+p.id+'.jpg']),...P.map(p=>['b:'+p.id,'img/b/'+p.id+'.jpg']),...['welcome','premium','panel','pattern','empty-requests','empty-chats','empty-shortlist','approved','app-icon'].map(k=>[k,'img/'+k+'.jpg']),['logo','img/logo.png']];

let rT;
ASSETS.forEach(([k,src])=>{const im=new Image();im.onload=()=>{HAS[k]=src;const r=document.documentElement.style;if(k==='pattern')r.setProperty('--pat',`url(${src})`);if(k==='panel')r.setProperty('--panel',`url(${src})`);if(k==='app-icon'){const pi=document.getElementById('pIcon');pi.src=src;pi.hidden=false}clearTimeout(rT);rT=setTimeout(()=>{if(!view.querySelector('input:focus,textarea:focus'))render()},120)};im.src=src});
}
