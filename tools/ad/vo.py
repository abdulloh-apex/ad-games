import sys; sys.path.insert(0,'/home/claude/work/tts')
import numpy as np, soundfile as sf, json
from kokoro_onnx import Kokoro
from scipy.signal import resample_poly
k=Kokoro('/home/claude/work/tts/kokoro-v1.0.onnx','/home/claude/work/tts/voices-v1.0.bin')
V=k.get_voice_style('am_michael')*.55+k.get_voice_style('am_onyx')*.45
L=[('a1','Three players are hiding in this picture.',.94),('a2','You have three seconds.',.92),('a3','Too late.',.84),('b1','This is AD Games.',.88),('b2','One website.',.94),('b3','Twenty-eight games.',.94),('b4','Nothing to install.',.94),
('c1','Rift Rush drops you into an arena, with a weapon in your hand.',1.0),('c2','And somebody already knows where you are.',.9),('c3','Crystal blades.',.9),('c4','Powers that throw you over the wall.',1.0),('c5','First to five rounds.',.95),
('d1','Not in the mood for a fight?',.98),('d2','Score one.',.92),('d3','Spike one.',.92),('d4','Dunk one, on a friend.',.95),('d5','Or stand in the goal,',.96),('d6','and guess left.',.88),
('e1','Every win pays you in keys.',1.0),('e2','Keys buy skins,',.98),('e3','bundles,',.95),('e4','whole new bodies.',.95),
('f1','And then, there is this one.',.86),('f2','Nine hundred ninety-nine trillion keys.',.92),('f3','For the hat.',.86),('f4','Nobody has ever bought it.',.88),('f5','Somebody will be first.',.86),
('g1','AD Games.',.88),('g2','Free, in your browser.',.92),('g3','Come and find out.',.9),('h1','Oh, and by the way.',.98),('h2','There were four.',.88)]
D={}
for i,t,s in L:
    x,sr=k.create(t,voice=V,speed=s,lang='en-us'); w=np.where(np.abs(x)>.01)[0]; x=x[max(0,w[0]-240):w[-1]+1400].copy(); x[-900:]*=np.linspace(1,0,900); x=resample_poly(x,2,1); sf.write(f'snd/vo_{i}.wav',x,48000); D[i]=round(len(x)/48000,3)
json.dump(D,open('snd/vo.json','w')); print(D,round(sum(D.values()),1))
