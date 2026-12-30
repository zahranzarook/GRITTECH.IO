// Six pretend phones play whole team matches against the real server code. In workers/village-life:
//   npx wrangler dev --port 8799 --host localhost:8799     and in a second window     npm i --no-save ws && node test/team.mjs
const H='http://localhost:8799', A={Origin:'https://localhost'};
import WS from 'ws';
const wait=ms=>new Promise(r=>setTimeout(r,ms)); let bad=0; const ok=(c,t)=>{ if(!c){bad++;console.log('FAIL',t)} else console.log('ok  ',t)};
export const make=async(q,h=A)=>{const r=await fetch(`${H}/room?team=1&${q}`,{method:'POST',headers:h});return r.ok?(await r.json()).code:r.status};
export function phone(code,name,id=name+Math.random(),team=1,grounds=2){const p={name,id,log:[],p:0,s:null,close:0};p.ws=new WS(`${H.replace('http','ws')}/room/${code}`,{headers:A});p.send=m=>p.ws.send(JSON.stringify(m));
 p.ws.on('open',()=>p.send({t:'hi',id,name,team,grounds}));p.ws.on('message',d=>{const m=JSON.parse(d);p.log.push(m);if(m.t==='you')p.p=m.p;if(m.t==='team')p.s=m;p.on?.(m)});p.ws.on('close',c=>p.close=c);p.ws.on('error',()=>{});return p}
const names=a=>a.map(x=>x.name);
async function play(phones,res){let g=0;while(phones.find(p=>p.ws.readyState===1).s.phase==='play'&&g++<400){const live=phones.filter(p=>p.ws.readyState===1),s=live[0].s,k=`${s.epoch}.${s.n}`,b=live.find(p=>p.p===s.bat);if(!b){await wait(20);continue}b.send({t:'res',k,r:res(s)});let z=0;while(live[0].s.n===s.n&&live[0].s.epoch===s.epoch&&z++<500)await wait(2)}return g}
const c=await make('format=all&overs=1&ground=city&rules=village'); ok(typeof c==='string','app can make a team match '+c);
ok(await make('format=all&overs=1',{Origin:H})!==403,'computer test allowed'); ok(await make('x=1',{Origin:'https://evil.com'})===403,'other sites refused');
const P=[];for(const n of ['Zed','Ann','Bob','Cat','Dan','Eve']){P.push(phone(c,n));await wait(80)} await wait(150);
ok(P[0].s.who.length===6&&[0,1].every(k=>P[0].s.who.filter(w=>w.side===k).length===3),'six join, three each');ok(!JSON.stringify(P[0].s).includes(P[0].id),'secret ids stay on the server');
const x=phone(c,'Late');await wait(100);ok(x.close===4001,'seventh is refused');const old=phone(c,'Old',undefined,undefined);await wait(100);ok(old.close===4005||old.close===4001,'old app told');
const look=await(await fetch(`${H}/room/${c}`,{headers:A})).json();ok(look.team===1&&look.full,'look '+JSON.stringify(look));
P[1].send({t:'side',p:P[0].p,side:1});await wait(50);ok(P[0].s.who[0].side===0,'only the host moves others');P[1].send({t:'side',side:0});await wait(50);ok(P[0].s.who[1].side===0,'player switches team');P[1].send({t:'start'});await wait(50);ok(P[0].s.phase==='lobby','only host starts');P[0].send({t:'mix'});await wait(50);ok(P[0].s.who.filter(w=>w.side===0).length===3,'shuffle keeps teams even');
{const own=P[0].s.who.find(w=>w.p===P[1].p).side,say=async(p,side,name)=>{p.send({t:'call',side,name});await wait(50);return [P[0].s.names[side],p.log.at(-1).why]};ok((await say(P[1],own,'  Galle   Tigers!! '))[0]==='Galle Tigers','a player names their team');ok((await say(P[1],1-own,'Mine'))[0]==='','not the other team');ok((await say(P[0],1-own,'galle tigers'))[1]==='name','two teams with one name refused');ok((await say(P[1],own,'fuck off'))[1]==='name'&&P[0].s.names[own]==='Galle Tigers','rude name refused');ok((await say(P[0],1-own,'ගමේ කොල්ලෝ'))[0].length>3,'Sinhala name, by the host '+P[0].s.names)}
P[0].send({t:'set',size:4});await wait(50);ok(P[0].s.size===6,'never fewer places than players');P[0].send({t:'start'});await wait(80);const s0=P[0].s;ok(s0.phase==='play'&&s0.bat&&s0.bowl&&s0.who.find(w=>w.p===s0.bat).side!==s0.who.find(w=>w.p===s0.bowl).side,'starts, batter and bowler from different teams');
const bat=P.find(p=>p.p===s0.bat),bowl=P.find(p=>p.p===s0.bowl),w=P.find(p=>p!==bat&&p!==bowl);bowl.send({t:'pk',k:`${s0.epoch}.${s0.n}`,f:[1]});w.send({t:'del',k:`${s0.epoch}.${s0.n}`});await wait(50);ok(w.log.at(-1).t==='pk'&&w.log.at(-1).w===bowl.p,'watchers get the ball');ok(!bat.log.some(m=>m.t==='del'),'watchers cannot bowl');
const seen=new Set(),bo=new Set();let i=0;await play(P,s=>{seen.add(s.bat);bo.add(s.bowl);i++;return i%9===4?{out:'BOWLED',runs:0}:i%11===0?{wide:true,runs:1}:{runs:i%4}});
const e=P[0].s;ok(e.phase==='end'&&seen.size===6&&bo.size===6,`everyone batted and bowled, ${i} balls`);ok(e.inn.every(I=>I.turn===3)&&Object.values(e.card).reduce((a,c)=>a+c.b,0)===e.inn[0].balls+e.inn[1].balls,'score adds up '+JSON.stringify(e.inn));
{const {teamSheet}=await import('../public/scoresheet.js'),q=teamSheet(e,['A','B']);ok(e.inn.every((I,i)=>I.log.reduce((n,[,,r,x])=>n+r+(x==='w'),0)===I.runs&&q.teams[i].I.bowl.reduce((n,o)=>n+o.r,0)===I.runs&&q.teams[i].I.men.every(m=>m.r===e.card[m.k].r&&m.b===e.card[m.k].b)),'every ball is kept, and the score card agrees with the totals')}
P[0].send({t:'lobby'});await wait(50);ok(P[0].s.phase==='lobby','back to the lobby');P[0].send({t:'set',format:'inn',overs:3,rules:'international'});await wait(50);P[0].send({t:'start'});await wait(80);ok(P[0].s.first!==e.first,'other team bats first');
let j=0;await play(P,()=>({runs:++j%7===0?0:1,out:j%7===0?'CAUGHT':''}));const f=P[0].s;ok(f.phase==='end'&&(f.inn[1].wk===3||f.inn[1].balls===18||f.inn[1].runs>f.inn[0].runs),'real innings ends '+JSON.stringify(f.inn));
// people going missing
const c2=await make('format=all&overs=1&size=4');const Q=[];for(const n of ['A','B','C','D']){Q.push(phone(c2,'P'+n));await wait(60)}await wait(80);Q[0].send({t:'start'});await wait(60);let s=Q[0].s,b=Q.find(p=>p.p===s.bat),z=Q.find(p=>p!==b);b.ws.terminate();await wait(100);ok(z.s.who.find(q=>q.p===b.p).on===false&&z.s.bat===b.p,'lost phone is shown, ball waits');z.send({t:'late',p:b.p,k:`${z.s.epoch}.${z.s.n}`});await wait(60);ok(z.s.bat===b.p,'not replaced at once');
await wait(15500);z.send({t:'late',p:b.p,k:`${z.s.epoch}.${z.s.n}`});await wait(80);ok(z.s.bat&&z.s.bat!==b.p&&z.s.who.find(q=>q.p===z.s.bat).side===z.s.who.find(q=>q.p===b.p).side,'team mate takes over');
const b2=phone(c2,'PX',b.id);await wait(100);ok(b2.p===b.p&&z.s.who.find(q=>q.p===b.p).on,'same player comes back');Q[Q.indexOf(b)]=b2;
const live=Q.filter(p=>p.ws.readyState===1),bb=live.find(p=>p.p===z.s.bat);bb.send({t:'res',k:`${z.s.epoch}.${z.s.n}`,r:{runs:2}});await wait(80);ok(b2.s.bat===b.p,'and gets the next ball');
const h=live.find(p=>p.p===z.s.host);h.ws.close(1000);await wait(100);const y=live.find(p=>p!==h);ok(y.s.host!==h.p&&y.s.phase==='play','host leaves, match goes on');
const one=y.s.who.find(q=>q.p!==y.s.host&&q.on);const host=live.find(p=>p.p===y.s.host);host.send({t:'kick',p:one.p});await wait(80);ok(live.find(p=>p.p===one.p).close===4006,'host removes someone');
// the friend match still works as before
const r=await(await fetch(`${H}/room?overs=2&rules=village`,{method:'POST',headers:A})).json();const F=['a','b'].map(n=>{const p={log:[]};p.ws=new WS(`ws://localhost:8799/room/${r.code}`,{headers:A});p.ws.on('open',()=>p.ws.send(JSON.stringify({t:'hi',id:n,name:n,v:2,grounds:1})));p.ws.on('message',d=>p.log.push(JSON.parse(d)));return p});await wait(300);ok(F.every(p=>p.log.some(m=>m.t==='go'&&m.wkts===3)),'one to one friend match still starts');
// the three grounds of 28 Dec: an app that does not have them is asked to update
for(const g of ['khettarama','pallekele','dambulla']){const c=await make(`format=all&overs=1&ground=${g}`),n=phone(c,'New'),o=phone(c,'Old',undefined,1,1);await wait(250);ok(n.s?.ground===g&&n.s.rules==='international'&&o.close===4005,'ground '+g);n.send({t:'open',on:true});await wait(150);const has=async q=>(await(await fetch(H+'/open'+q,{headers:A})).json()).some(m=>m.code===c);ok(await has('')&&!await has('?world'),g+' is listed, but not in Village Cricket');n.ws.close()}

// the list of matches anyone may join
{
const list=async(q='',h=A)=>{const r=await fetch(H+'/open'+q,{headers:h});return r.ok?r.json():r.status};
const c=await make('format=all&overs=1&ground=galle'),P=[phone(c,'Host')];await wait(200);P.push(phone(c,'Two'));await wait(200);
ok(!(await list()).some(m=>m.code===c),'private match is not listed');P[1].send({t:'open',on:true});await wait(150);ok(!(await list()).some(m=>m.code===c),'only the host can open it');
P[0].send({t:'open',on:true});await wait(200);let l=(await list()).find(m=>m.code===c);ok(l&&l.players===2&&l.left===15,'listed '+JSON.stringify(l));ok(!(await list('?world')).some(m=>m.code===c),'Galle is not shown in Village Cricket');
P[0].send({t:'txt',x:'hello'});P[1].send({t:'say',i:1});await wait(150);ok(!P[1].log.some(m=>m.t==='txt'),'no typed chat with strangers');
P.push(phone(c,'Three'));await wait(200);ok((await list()).find(m=>m.code===c).players===3,'count follows');
P[0].send({t:'open',on:false});await wait(200);ok(!(await list()).some(m=>m.code===c),'host closes it');P[0].send({t:'open',on:true});await wait(150);
P[0].send({t:'start'});await wait(150);ok(P[0].s.phase==='lobby','nobody can start before everyone is in');P[0].send({t:'set',size:3});await wait(200);ok(P[0].s.size===3&&!(await list()).some(m=>m.code===c),'the host lowers the number, and the full match leaves the list');P[0].send({t:'start'});await wait(200);ok(P[0].s.phase==='play','now it starts');
const d=await make('format=inn&overs=3'),h=phone(d,'Solo');await wait(200);h.send({t:'open',on:true});await wait(200);ok((await list()).some(m=>m.code===d),'second match listed');const h2=phone(d,'Guest');await wait(200);h2.send({t:'cancel'});await wait(150);ok(h.s.phase==='lobby','a guest cannot cancel');h.send({t:'cancel'});await wait(300);ok(h2.close===4007,'the host cancels, everyone is told');ok(!(await list()).some(m=>m.code===d)&&(await fetch(H+'/room/'+d,{headers:A})).status===404,'and the link is over');
const d2=await make('format=inn&overs=3'),g=phone(d2,'Solo');await wait(200);g.send({t:'open',on:true});await wait(200);g.ws.close(1000);await wait(300);ok(!(await list()).some(m=>m.code===d2),'gone when nobody is there');

}
console.log(bad?`${bad} FAILED`:'ALL PASS');process.exit()
