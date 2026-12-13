/* Grit Prompter voice follow.
   Speech recognition runs on the phone with Vosk (vendor/vosk-0.0.8-grit1.js). Your voice never leaves the phone.
   The first time, the free English speech model (about 40 MB) is downloaded once and kept on the phone. */
(function(root){
'use strict';
const MODEL_KEY='grit-en-us-0.15';
/* Rhasspy's copy of the official Vosk small English model (zip), and vosk-browser's own copy (tar.gz) as a backup */
const SRC_ZIP='https://huggingface.co/rhasspy/vosk-models/resolve/main/en/vosk-model-small-en-us-0.15.zip';
const SRC_TGZ='https://ccoreilly.github.io/vosk-browser/models/vosk-model-small-en-us-0.15.tar.gz';
const FLAG='tp.vmodel';

/* ---------- words ---------- */
function norm(w){
  w=String(w).toLowerCase().replace(/[‘’ʼ`]/g,"'").replace(/[^a-z0-9']/g,'').replace(/^'+|'+$/g,'');
  if(/^\d+$/.test(w))return'#'; /* numbers are said in many ways, so they can be skipped */
  return w;
}
/* script text -> list of word pieces with the index of the visible word they belong to */
function splitWords(text){
  const parts=String(text).split(/(\s+)/),words=[],toks=[];
  for(const p of parts){
    if(!p||/^\s+$/.test(p))continue;
    const wi=words.length;words.push(p);
    for(const piece of p.split(/[-–—/]+/)){const n=norm(piece);if(n)toks.push({w:n,wi});}
  }
  return{parts,words,toks};
}
function grammar(toks){
  const set=new Set();for(const t of toks)if(t.w!=='#'&&/[a-z]/.test(t.w))set.add(t.w);
  return JSON.stringify([...set,'[unk]']);
}

/* ---------- following the script ----------
   Each update gets every word heard since the last pause. They are lined up with the script from where
   that stretch began, so a word the recogniser corrects later doesn't leave the place wrong.
   - a word up to 2 words ahead is taken at once (skipped or swallowed words)
   - further ahead (up to NEAR) it needs the next heard word to agree
   - much further (up to FAR) it needs the next two heard words to agree
   - going back is allowed only to re-read: three heard words in a row matching up to BACK words behind */
const NEAR=10,FAR=80,BACK=40;
function same(a,b){
  if(a===b)return true;
  if(a.length>=5&&b.length>=5){const s=a.length<b.length?a:b,l=a.length<b.length?b:a;if(l.startsWith(s)&&l.length-s.length<=2)return true;}
  return false;
}
function Matcher(toks){this.t=toks.map(x=>x.w);this.cur=-1;this.base=-1;}
Matcher.prototype.reset=function(i){this.cur=this.base=(i==null?-1:i);};
Matcher.prototype.agree=function(ws,i,k,need){
  const t=this.t;let q=k,got=0;
  for(let j=i+1;j<ws.length&&got<need;j++){
    let f=-1;for(let m=q+1;m<=q+3&&m<t.length;m++)if(same(t[m],ws[j])){f=m;break;}
    if(f<0)return false;q=f;got++;
  }
  return got>=need;
};
Matcher.prototype.align=function(ws,from){
  const t=this.t;let p=from;
  for(let i=0;i<ws.length;i++){
    const w=ws[i];let hit=-1;
    for(let k=p+1;k<=Math.min(t.length-1,p+NEAR);k++)if(same(t[k],w)){hit=k;break;}
    if(hit>=0&&(hit-p-1<=2||this.agree(ws,i,hit,1))){p=hit;continue;}
    for(let k=p+1;k<=Math.min(t.length-1,p+FAR);k++)if(same(t[k],w)&&this.agree(ws,i,k,2)){p=k;break;}
  }
  return p;
};
Matcher.prototype.update=function(words,final){
  const ws=words.map(norm).filter(w=>w&&w!=='unk'&&w!=='#');
  let p=this.align(ws,this.base);
  if(p>this.cur)this.cur=p;
  else if(ws.length>=3){
    /* re-reading an earlier line: the last three heard words, in a row, just behind */
    const t=this.t,a=ws[ws.length-3],b=ws[ws.length-2],c=ws[ws.length-1];
    for(let k=this.cur-1;k>=Math.max(2,this.cur-BACK);k--){
      if(same(t[k],c)&&same(t[k-1],b)&&same(t[k-2],a)){this.cur=k;break;}
    }
  }
  if(final)this.base=this.cur;
  return this.cur;
};

/* ---------- zip -> tar.gz (the format the speech engine reads) ---------- */
async function inflate(u8){
  const s=new Blob([u8]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
  return new Uint8Array(await new Response(s).arrayBuffer());
}
function tarHeader(name,size,dir){
  const h=new Uint8Array(512),enc=new TextEncoder();
  const put=(off,len,str)=>{const b=enc.encode(str);h.set(b.subarray(0,len),off);};
  const oct=(off,len,n)=>put(off,len,n.toString(8).padStart(len-1,'0')+'\0');
  let prefix='';
  if(enc.encode(name).length>100){const cut=name.lastIndexOf('/',Math.min(name.length-1,154));prefix=name.slice(0,cut);name=name.slice(cut+1);}
  put(0,100,name);oct(100,8,dir?0o755:0o644);oct(108,8,0);oct(116,8,0);oct(124,12,dir?0:size);
  oct(136,12,Math.floor(Date.now()/1000));h.fill(32,148,156);h[156]=dir?53:48;
  put(257,6,'ustar\0');put(263,2,'00');put(345,155,prefix);
  let sum=0;for(let i=0;i<512;i++)sum+=h[i];put(148,8,sum.toString(8).padStart(6,'0')+'\0 ');
  return h;
}
async function zipToTarGz(buf){
  const u8=new Uint8Array(buf),v=new DataView(u8.buffer,u8.byteOffset,u8.byteLength);
  let e=-1;for(let i=u8.length-22;i>=Math.max(0,u8.length-65558);i--)if(v.getUint32(i,true)===0x06054b50){e=i;break;}
  if(e<0)throw new Error('not a zip file');
  const count=v.getUint16(e+10,true);let o=v.getUint32(e+16,true);
  const dec=new TextDecoder(),out=[];
  for(let n=0;n<count;n++){
    if(v.getUint32(o,true)!==0x02014b50)throw new Error('bad zip directory');
    const method=v.getUint16(o+10,true),csize=v.getUint32(o+20,true),nlen=v.getUint16(o+28,true),
      xlen=v.getUint16(o+30,true),clen=v.getUint16(o+32,true),loc=v.getUint32(o+42,true);
    const name=dec.decode(u8.subarray(o+46,o+46+nlen));o+=46+nlen+xlen+clen;
    if(name.includes('..'))continue;
    if(name.endsWith('/')){out.push(tarHeader(name,0,true));continue;}
    const start=loc+30+v.getUint16(loc+26,true)+v.getUint16(loc+28,true);
    const raw=u8.subarray(start,start+csize);
    const data=method===0?raw:method===8?await inflate(raw):null;
    if(!data)throw new Error('zip method '+method);
    out.push(tarHeader(name,data.length,false),data);
    const padN=(512-data.length%512)%512;if(padN)out.push(new Uint8Array(padN));
  }
  out.push(new Uint8Array(1024));
  const gz=new Blob(out).stream().pipeThrough(new CompressionStream('gzip'));
  return new Response(gz).blob();
}

/* ---------- loading the engine and the model ---------- */
function loadScript(){
  if(root.Vosk)return Promise.resolve();
  return new Promise((res,rej)=>{const s=document.createElement('script');s.src='vendor/vosk-0.0.8-grit1.js';s.onload=()=>res();
    s.onerror=()=>rej(new Error('engine'));document.head.appendChild(s);});
}
function openModel(url){
  return new Promise((res,rej)=>{
    const m=new root.Vosk.Model(url,-1);let done=false;
    const fin=err=>{if(done)return;done=true;clearTimeout(tm);if(err){try{m.worker&&m.worker.terminate();}catch(e){}rej(err);}else res(m);};
    const tm=setTimeout(()=>fin(new Error('timeout')),10*60*1000);
    m.on('load',msg=>msg&&msg.result?fin():fin(new Error('load')));
    m.on('error',msg=>fin(new Error((msg&&msg.error)||'error')));
  });
}
async function fetchAll(url,onP){
  const r=await fetch(url);if(!r.ok)throw new Error('http '+r.status);
  const total=+r.headers.get('content-length')||0;
  if(!r.body||!r.body.getReader)return new Uint8Array(await r.arrayBuffer());
  const rd=r.body.getReader(),parts=[];let got=0;
  for(;;){const {done,value}=await rd.read();if(done)break;parts.push(value);got+=value.length;onP&&onP(got,total);}
  const all=new Uint8Array(got);let at=0;for(const p of parts){all.set(p,at);at+=p.length;}
  return all;
}
let loading=null;
function prepare(onStatus){
  if(loading)return loading;
  const say=(s,a,b)=>{try{onStatus&&onStatus(s,a,b);}catch(e){}};
  loading=(async()=>{
    say('engine');await loadScript();
    try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist();}catch(e){}
    if(localStorage.getItem(FLAG)==='1'){
      say('opening');
      try{return await openModel(SRC_TGZ+'#'+MODEL_KEY);}catch(e){localStorage.removeItem(FLAG);}
    }
    let m;
    try{
      say('download',0,0);
      const zip=await fetchAll(SRC_ZIP,(a,b)=>say('download',a,b));
      say('unpack');
      const url=URL.createObjectURL(await zipToTarGz(zip));
      say('install');
      try{m=await openModel(url+'#'+MODEL_KEY);}finally{URL.revokeObjectURL(url);}
    }catch(e){
      say('download2');
      m=await openModel(SRC_TGZ+'#'+MODEL_KEY);
    }
    localStorage.setItem(FLAG,'1');
    return m;
  })();
  loading.catch(()=>{loading=null;});
  return loading;
}

root.GritVoice={norm,splitWords,grammar,Matcher,zipToTarGz,prepare,MODEL_KEY};
})(typeof window!=='undefined'?window:globalThis);
