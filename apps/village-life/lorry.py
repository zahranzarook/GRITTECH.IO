# our own scrap lorry: a slow diesel, a rattle of plastic chairs and two toots of an old horn
import numpy as np, os, subprocess
R=44100; T=12; n=R*T; t=np.arange(n)/R; g=np.random.default_rng(4)
def lp(x,k): 
    c=np.cumsum(np.concatenate([[0],x])); return (c[k:]-c[:-k])/k
def noise(k): x=lp(g.normal(size=n+k-1),k); return x/x.std()
f=11.5+.8*np.sin(t*.7)+.5*np.sin(t*2.1); ph=np.cumsum(f)/R; b=ph%1
thud=np.exp(-b*9)*(np.sin(2*np.pi*62*b/f)+.5*np.sin(2*np.pi*118*b/f))
eng=thud*(1+.25*noise(900))+.16*noise(60)*np.exp(-b*5)+.1*np.sin(2*np.pi*ph*4)
rat=np.zeros(n)
for s in g.uniform(.3,T-.5,34):
    i=int(s*R); m=int(.09*R); q=np.arange(m)/R; h=g.uniform(700,1900); rat[i:i+m]+=g.uniform(.2,1)*np.exp(-q*70)*(np.sin(2*np.pi*h*q)+.5*np.sin(2*np.pi*h*2.3*q))
horn=np.zeros(n)
for s,d in ((3.2,.28),(3.62,.75),(8.4,.9)):
    i=int(s*R); m=int(d*R); q=np.arange(m)/R; e=np.minimum(1,np.minimum(q/.03,(d-q)/.09)); w=sum(np.sin(2*np.pi*(p*k)*q*(1+.002*np.sin(30*q)))/k**.8 for p in (311,392) for k in (1,2,3,4,5)); horn[i:i+m]+=np.tanh(w*.8)*e
x=.5*eng+.1*rat+.33*horn; x*=np.minimum(1,np.minimum(t/1.5,(T-t)/2)); x=x/abs(x).max()*.8
subprocess.run(['ffmpeg','-y','-loglevel','error','-f','f32le','-ar',str(R),'-ac','1','-i','-','-af','highpass=f=45,lowpass=f=5200,aecho=0.8:0.6:38:0.2,volume=6dB,alimiter=limit=0.7','-b:a','80k',os.path.join(os.path.dirname(os.path.abspath(__file__)), 'lorry.mp3')],input=x.astype('<f4').tobytes(),check=True)
