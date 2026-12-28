// All pictures are drawn from these letters. One letter = one pixel.
// Heads and bodies are written as a left half and mirrored.
const EGA={0:'#000000',1:'#0000aa',2:'#00aa00',3:'#00aaaa',4:'#aa0000',5:'#aa00aa',6:'#aa5500',7:'#aaaaaa',
 8:'#555555',9:'#5555ff',a:'#55ff55',b:'#55ffff',c:'#ff5555',d:'#ff55ff',e:'#ffff55',f:'#ffffff'};
const SKIN='#ffb888',SKIN2='#d98a5a';
const mir=r=>r.map(s=>s+[...s].reverse().join(''));

const HEADS={
hero:["....hhhh","..hhhhhh",".hhhhhhh",".hhhhhhh","cchhshhs","ccssssss","cckkkkkk","cckfkkkk","..kkkkss","..ssssss","..ssssmm"],
carl:["........","...sssss","..ssssss",".wssssss",".wwsssss",".wwkkkks",".wwkffkk","..wkfkks","..sswwww","..swwwww","...sssmm"],
gary:["........","...hhhhh","..hhhhhh",".hhsssss",".hsKKsss",".hskkkks","..skffkk","..skfkks","..hsssss","..hhhhhh","...hhhmm"],
rita:["...hhhhh",".hhhhhhh","hhhhhhhh","hhhhssss","hhssssss","hhkkkkss","hhkffkkk","hhkfkkss","hhssssss",".hssssss","..eserrr"],
vince:["....hhhh","..hhhhhh",".hhhhhhh",".hhsssss",".hssssss",".hskkkks",".hskffkk",".hskfkks",".hhhhhhh",".hhhhmmm","..hhhhhh"],
stan:["........","....ssss","..ssssss","..ssssss",".hKKKsss",".hkkkkss",".hkffkkk",".hkfkkss","..ssssss","..sshhhh","...shmmm"],
andy:["...hhhhh","..hhhhhh",".hhhhhhh",".hhhhhhh",".hhshhsh","..ssssss","..skfsss","..skkssx","..ssssss","..zssszz","...zzmmm"],
};
const BODY={
hero:["..pppppp",".ppPpppp",".ppPnnnn",".ppPnggn",".sspnnnn","...Ppppp"],
shirt:["..ttttur",".tttxtur",".tttxttr",".tttxttr",".ssxtttr","...bbbye"],
dress:["..tttttt",".ttttttt",".ttxtttt",".ttxtttt",".sstttxx","...ttttt"],
tee:["..tttttt",".tttttff",".ttxttff",".ttxtttt",".ssxtttt","...ttttt"],
};
const LEGS=[["...bbb....bbb...","...bbb....bbb...","..oooo....oooo.."],["...bbb....bbb...","...bbb....oooo..","..oooo.........."]];
LEGS.push(LEGS[1].map(s=>[...s].reverse().join('')));

const CAST={
hero:{n:'VIBE CODER',head:'hero',body:'hero',pal:{h:'#5a2a10',c:EGA.b,m:'#8a3020',p:EGA[5],P:'#770077',n:'#aaaaaa',g:EGA.a,b:EGA[9],o:EGA.f}},
carl:{n:'COBOL CARL',head:'carl',body:'shirt',pal:{w:EGA.f,m:SKIN2,t:EGA.f,u:EGA[7],x:EGA.c,r:EGA[4],b:EGA[6],y:'#331100',o:'#331100'}},
gary:{n:'GOTO GARY',head:'gary',body:'shirt',pal:{h:EGA[8],K:EGA[8],m:'#8a3020',t:EGA.b,u:EGA[3],x:EGA[3],r:EGA[1],b:EGA[8],y:'#000',o:'#000'}},
stan:{n:'DUPLICATE DAVE',head:'stan',body:'shirt',pal:{h:EGA[6],K:'#6a3300',m:'#8a3020',t:EGA.e,u:'#cccc22',x:EGA[6],r:EGA[2],b:'#7a4a20',y:'#331100',o:'#331100'}},
rita:{n:'REGEX RITA',head:'rita',body:'dress',pal:{h:EGA.c,e:EGA.e,r:EGA[4],t:EGA[2],x:'#006600',b:SKIN,o:EGA[4]}},
vince:{n:'VIM VINCE',head:'vince',body:'tee',pal:{h:EGA[7],m:'#777777',t:EGA[2],f:EGA.a,x:'#006600',b:EGA[1],o:EGA[6]}},
andy:{n:'ARCH ANDY',head:'andy',body:'tee',pal:{h:'#222222',z:'#774422',m:'#8a3020',t:'#222222',x:'#000',b:EGA[1],o:EGA[7]}},
};
function paint(rows,pal,w){const c=document.createElement('canvas');c.width=w||rows[0].length;c.height=rows.length;const g=c.getContext('2d');
 rows.forEach((r,y)=>[...r].forEach((ch,x)=>{if(ch==='.'||ch===' ')return;g.fillStyle=pal[ch]||(ch==='s'?SKIN:ch==='k'?'#000':ch==='f'?'#fff':EGA[ch])||'#f0f';g.fillRect(x,y,1,1)}));return c}
const SPR={};
for(const id in CAST){const k=CAST[id];SPR[id]=LEGS.map(L=>paint([...mir(HEADS[k.head]),...mir(BODY[k.body]),...L],k.pal));
 // a flat colour copy, used for the vibe trail and for ghosts
 SPR[id+'_x']=['#ff55ff','#55ffff','#ffff55'].map(col=>{const c=document.createElement('canvas');c.width=16;c.height=20;const g=c.getContext('2d');g.drawImage(SPR[id][0],0,0);g.globalCompositeOperation='source-in';g.fillStyle=col;g.fillRect(0,0,16,20);return c})}
const bugRows=(a)=>mir(a?["........","..k.....","...k....","....kkkk","k..krrrr",".kkrrkkr","..krfkrr","kkkrfkrr","..krrrrk",".kkrkrrk","k..krrrr","...kkrrr","..k..kkk",".k......"]
 :["........","...k....","...k....","....kkkk",".k.krrrr","..krrkkr","kkkrfkrr","..krfkrr","kkkrrrrk","..krkrrk",".kkkrrrr","k..kkrrr","...k.kkk","..k....."]);
SPR.bug=[0,1].map(a=>paint(bugRows(a),{k:EGA[4],r:EGA.c}));
SPR.bugB=[0,1].map(a=>paint(bugRows(a),{k:EGA[1],r:EGA[9]}));
SPR.duck=paint(["................","......kkkk......",".....keeeek.....","....keefkeek....","....keekkeecc...","....keeeeecccc..","....keeeeekk....",".k...keeeek.....","kek.keeeeeek....","keekeeeeeeeek...","keeeeee66eeek...",".keeeeee66eek...","..keeeeeeeek....","...kkkkkkkk....."],{});
SPR.can=paint(["................",".....777777.....","....77788777....","....aaaaaaaa....","....a22aa22a....","....aa2222aa....","....aaa22aaa....","....aa2222aa....","....a22aa22a....","....aaaaaaaa....","....a000000a....","....aaaaaaaa....","....77777777....",".....888888....."],{});
SPR.card=paint(["................","................",".99999999999999.","9999999999999999","0000000000000000","0000000000000000","9999999999999999","99eeee9999999999","99e6ee9999999999","99eeee99fff99ff9","9999999999999999",".99999999999999.","................","................"],{});
SPR.spark=[0,1].map(a=>paint(mir(a?["........",".......d",".......d","......df","......df","....ddff","..ddffff","..ddffff","....ddff","......df","......df",".......d",".......d","........"]
 :["........","........",".......b",".......b","......bf","......bf","...bbfff","...bbfff","......bf","......bf",".......b",".......b","........","........"]),{}));

// text
const GL=[...Array(95)].map((_,i)=>[...Array(8)].map((_,j)=>parseInt(FONT8.substr(i*16+j*2,2),16)));
const tint={};
function sheet(col){if(tint[col])return tint[col];const c=document.createElement('canvas');c.width=760;c.height=8;const g=c.getContext('2d');g.fillStyle=col;
 GL.forEach((r,i)=>r.forEach((b,y)=>{for(let x=0;x<8;x++)if(b>>x&1)g.fillRect(i*8+x,y,1,1)}));return tint[col]=c}
function text(g,s,x,y,col='#fff',k=1){const sh=sheet(col);s=String(s);for(let i=0;i<s.length;i++){const n=s.charCodeAt(i)-32;if(n>0&&n<95)g.drawImage(sh,n*8,0,8,8,Math.round(x+i*8*k),Math.round(y),8*k,8*k)}}
const ctext=(g,s,y,col,k=1,cx=152)=>text(g,s,cx-String(s).length*4*k,y,col,k);
