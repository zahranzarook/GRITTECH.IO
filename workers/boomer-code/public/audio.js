// PC speaker style sound. Everything is made from square waves, nothing is loaded.
const Snd=(()=>{let ac,out,on=true,timer,next=0,step=0,mode='';
 try{on=localStorage.getItem('bc_snd')!=='0'}catch(e){}
 const f=n=>440*2**((n-69)/12);
 function start(){if(!ac){const A=window.AudioContext||window.webkitAudioContext;if(!A)return;ac=new A();out=ac.createGain();out.gain.value=on?.5:0;out.connect(ac.destination);timer=setInterval(tick,50)}if(ac.state!=='running')ac.resume().catch(()=>{})}
 function beep(hz,t,d,v=.12,type='square',to){if(!ac)return;const o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(hz,t);if(to)o.frequency.exponentialRampToValueAtTime(to,t+d);g.gain.setValueAtTime(v,t);g.gain.setValueAtTime(v,t+d*.7);g.gain.linearRampToValueAtTime(0,t+d);o.connect(g).connect(out);o.start(t);o.stop(t+d+.02)}
 const seq=(ns,d,v)=>{if(!ac)return;const t=ac.currentTime+.01;ns.forEach((n,i)=>n&&beep(f(n),t+i*d,d*.9,v))};
 // two songs: 16 steps a bar. 0 = rest
 const S={
  title:{bpm:112,b:[45,0,45,57,0,45,0,55, 41,0,41,53,0,41,0,52, 48,0,48,60,0,48,0,59, 43,0,43,55,0,43,47,50],
   m:[69,0,72,76,0,74,72,0, 69,0,65,69,0,72,0,0, 67,0,72,76,0,79,76,0, 74,0,71,67,0,71,74,0]},
  play:{bpm:138,b:[40,52,40,52,40,52,43,55, 45,57,45,57,45,57,43,55, 40,52,40,52,40,52,47,59, 48,60,48,60,47,59,46,58],
   m:[64,0,0,67,0,0,71,0, 69,0,67,0,64,0,0,0, 64,0,0,67,0,71,0,74, 72,0,71,0,67,0,66,0, 76,0,0,74,0,0,71,0, 69,0,71,0,69,67,0,0, 64,0,67,0,71,0,76,0, 72,71,0,67,66,0,63,0]},
  vibe:{bpm:176,b:[48,60,48,60,48,60,48,60,53,65,53,65,55,67,55,67],m:[72,76,79,84,79,76,72,76,77,81,84,81,79,83,86,83]}};
 function tick(){if(!ac||!on||!mode||ac.state!=='running'){next=0;return}const s=S[mode],d=30/s.bpm;if(next<ac.currentTime)next=ac.currentTime+.05;
  while(next<ac.currentTime+.15){const b=s.b[step%s.b.length],m=s.m[step%s.m.length];if(b)beep(f(b),next,d*.6,.05,'triangle'),beep(f(b),next,d*.4,.022);if(m)beep(f(m),next,d*.8,.035);next+=d;step++}}
 return{start,get on(){return on},toggle(){on=!on;try{localStorage.setItem('bc_snd',on?'1':'0')}catch(e){}start();if(out)out.gain.value=on?.5:0;return on},
  music(m){if(m!==mode){mode=m;step=0}},suspend(){ac&&ac.suspend()},
  dot(i){ac&&beep(i%2?520:660,ac.currentTime,.035,.04)},grab(){seq([60,64,67,72],.045,.12)},cage(n){seq([48,60,64,67,72,76,79,84].slice(0,4+n),.06,.13)},
  hit(){ac&&beep(400,ac.currentTime,.4,.16,'sawtooth',50)},vibe(){seq([60,67,72,79,84,91],.05,.12)},item(){seq([72,79,84],.06,.12)},squash(){ac&&beep(200,ac.currentTime,.14,.14,'square',900)},
  tele(){ac&&(beep(1400,ac.currentTime,.12,.09,'square',200),beep(200,ac.currentTime+.12,.12,.09,'square',1400))},
  win(){seq([60,64,67,72,0,67,72,76,79,84],.09,.13)},lose(){seq([67,66,65,64,0,60,0,48],.16,.13)},key(){ac&&beep(1100,ac.currentTime,.015,.05)},warn(){ac&&beep(880,ac.currentTime,.07,.07)}}})();
