# Storm Wings: the jets. python3 jets.py [names] [size]. Own shapes, no real aircraft.
import bpy, sys, os, json, math, time
from jetshop import *
from mathutils.bvhtree import BVHTree
from mathutils import Vector
from PIL import Image
sys.path.insert(0,'../models'); from pack import pack
OUT='/home/claude/rivals/wings/models/'; os.makedirs(OUT,exist_ok=True)
def fin(j,x,y,st,ang,part='body',cut=None,flap=None,mir=True,n=(20,10),ax=None): a=math.radians(ang); return j.wing(st,(x,y,0),(math.sin(a),math.cos(a),0),(math.cos(a),-math.sin(a),0) if ang>=0 else (math.cos(a),-math.sin(a),0),part,cut,flap,mir,n,'fin',True,ax)
def sparrow():
    j=Jet('sparrow',3); j.body([(-7.2,.0,.02,.02,.02,2),(-6.5,.0,.18,.16,.17,2),(-5.4,.03,.39,.35,.36,2.1),(-4.2,.07,.55,.50,.50,2.2),(-3.0,.10,.65,.62,.60,2.3),(-1.3,.12,.80,.86,.70,2.4),(1.0,.12,.90,.82,.74,2.5),(3.4,.10,.84,.72,.70,2.4),(5.2,.08,.70,.64,.64,2.1),(6.3,.08,.60,.60,.60,2)],(-4.75,-1.25,.46,.50,.50,.80)); j.canopy()
    j.intake([(-1.7,.98,-.02,.26,.40,3.4),(-.4,.96,-.02,.30,.44,3.2),(1.2,.90,.0,.30,.44,2.8),(3.2,.74,.05,.24,.40,2.4),(4.8,.52,.08,.14,.34,2.2)],rake=.35,rakex=.35)
    j.nozzle(0,.08,6.2,.58,.95); j.wing([(.55,-1.5,5.0,-.12,.05),(1.2,-.4,5.0,-.12,.046),(5.0,4.15,5.35,-.16,.034)],part='body',cut=(1.35,4.3,.80),flap='fl',n=(28,20)); j.wing([(.5,-3.6,-2.3,.34,.05),(2.05,-2.35,-1.85,.44,.035)],part='ca',n=(18,8),ax=((.5,.34,-2.75),(1.5,.1,0)))
    fin(j,0,.60,[(0,2.2,6.0,0,.05),(.5,3.1,6.05,0,.048),(2.55,5.3,6.75,0,.035)],0,cut=(.45,2.1,.74),flap='ru',mir=False,n=(20,12)); fin(j,.42,-.45,[(0,4.0,5.6,0,.05),(.62,4.9,5.7,0,.04)],152,n=(14,5))
    j.rod((0,0,-7.1),(0,0,-8.05),[.022,.012,.010,.004],(8,5),False); j.rod((5.02,-.16,3.55),(5.02,-.16,5.75),[.01,.055,.065,.06,.045,.03],(10,8)); j.x['pyl']=[[2.5,-.30,2.4],[3.7,-.30,3.4]]; j.light((5.05,-.16,4.4),0); j.light((0,3.15,6.7),1); j.x['tip']=[5.05,-.16,5.6]
    j.stat=dict(L=14.4,seat=[0,.36,-2.75],eye=[0,1.02,-2.95])
    def paint(q,X):
        x,y,z=X[...,0],X[...,1],X[...,2]; ln=-.10+.16*np.sin((z+7)*.24)-.035*(z+2); b=q['tag'] in('body','intake'); w=q['tag']=='wing'; f=q['tag']=='fin'; m2=np.zeros_like(x); ac=np.zeros_like(x); bk=np.zeros_like(x)
        if b: m2=smooth(.012,-.012,y-ln); ac=smooth(.075,.055,np.abs(y-ln-.13)); bk=np.maximum(smooth(-6.62,-6.66,z),smooth(.30,.28,x)*smooth(-6.6,-6.58,z)*smooth(-4.5,-4.6,z)*(y>.1))
        if w: d=x+.18*(z-2.6); m2=smooth(4.72,4.74,d); ac=np.maximum(smooth(.10,.085,np.abs(d-4.5)),0); 
        if q['part']=='ca': m2=m2*0+smooth(1.5,1.52,x); ac=smooth(.06,.05,np.abs(x-1.38))
        if f: m2=smooth(1.9,1.92,y+.12*(z-5)); ac=smooth(.09,.075,np.abs(y+.12*(z-5)-1.72))
        return m2,ac,bk
    j.paint=paint; return j
def kestrel():
    j=Jet('kestrel',5); j.body([(-8.4,-.05,.02,.02,.02,2),(-7.6,-.03,.22,.19,.20,2),(-6.3,.04,.46,.40,.42,2.1),(-5.0,.12,.60,.56,.54,2.2),(-3.6,.18,.68,.66,.60,2.3),(-1.8,.20,.80,.74,.60,2.5),(.6,.18,1.05,.62,.55,2.9),(3.2,.14,1.15,.50,.50,3.2),(5.4,.10,1.02,.38,.42,3.0),(7.2,.08,.62,.20,.24,2.6)],(-5.7,-1.7,.50,.56,.60,.86)); j.canopy()
    j.intake([(-1.9,1.22,-.12,.40,.44,4.2),(-.4,1.22,-.10,.43,.48,4.0),(1.6,1.12,-.03,.48,.52,3.2),(4.2,.92,.04,.54,.55,2.4),(6.3,.80,.06,.55,.55,2.05)],rake=.62,rakex=.0); j.nozzle(.80,.06,6.2,.55,1.0)
    j.wing([(.6,-4.3,4.6,.12,.030),(1.05,-3.0,4.6,.12,.032),(1.65,-.6,4.6,.10,.042),(5.7,2.95,4.45,-.02,.034)],cut=(1.95,4.7,.78),flap='fl',n=(28,22)); j.wing([(1.35,4.9,7.3,.0,.04),(3.5,6.7,7.75,-.06,.032)],part='st',n=(18,10),ax=((1.35,.0,6.3),(1.5,-.04,0)))
    fin(j,1.30,.42,[(0,2.9,6.1,0,.045),(2.45,5.35,6.75,0,.034)],20,cut=(.35,2.0,.72),flap='ru',n=(20,12)); fin(j,1.25,-.30,[(0,4.3,5.9,0,.05),(.5,5.0,6.0,0,.04)],160,n=(12,4))
    j.rod((0,-.05,-8.3),(0,-.05,-9.3),[.024,.013,.010,.004],(8,5),False); j.rod((5.72,-.02,2.3),(5.72,-.02,5.1),[.012,.06,.07,.065,.05,.035],(10,8)); j.x['pyl']=[[2.7,-.14,2.0],[4.0,-.14,2.9]]; j.light((5.76,-.02,3.6),0); j.light((2.14,2.75,6.7),1); j.x['tip']=[5.76,-.02,5.0]
    j.stat=dict(L=16.4,seat=[0,.46,-3.7],eye=[0,1.12,-3.95])
    def paint(q,X):
        x,y,z=X[...,0],X[...,1],X[...,2]; b=q['tag'] in('body','intake'); m2=np.zeros_like(x); ac=m2*0; bk=m2*0
        if b: d=z*.32+np.abs(x)*.9+y*.5; m2=np.maximum(smooth(.0,.02,z*.45+x*1.1-1.35)*smooth(4.4,4.38,z+x),smooth(-.02,-.04,y+.02*z+.12)); ac=smooth(.075,.06,np.abs(z*.45+x*1.1-1.22))*(y>-.1); bk=np.maximum(smooth(-7.7,-7.74,z),smooth(.34,.32,x)*smooth(-5.4,-5.5,z)*(y>.15))
        elif q['tag']=='wing' and q['part'] in('body','fl'): d=z-.62*x; m2=smooth(.0,.02,d-.25)*smooth(1.12,1.10,d); ac=smooth(.08,.065,np.abs(d+.0)); m2=np.maximum(m2,smooth(5.05,5.07,x))
        elif q['part']=='st': m2=smooth(2.6,2.62,x)
        elif q['tag']=='fin': m2=smooth(1.9,1.92,y+.2*(z-5)); ac=smooth(.08,.065,np.abs(y+.2*(z-5)-1.75))
        return m2,ac,bk
    j.paint=paint; return j
def manta():
    j=Jet('manta',8); j.body([(-6.9,.0,.03,.02,.02,2),(-6.2,.02,.36,.15,.15,2.0),(-5.0,.08,.80,.36,.30,2.0),(-3.6,.14,1.15,.62,.42,1.9),(-1.8,.18,1.55,.82,.50,1.8),(.6,.16,1.90,.78,.52,1.8),(3.0,.12,1.80,.62,.46,1.9),(5.0,.08,1.30,.42,.36,2.1),(6.2,.06,.80,.26,.26,2.3)],(-4.9,-1.3,.52,.52,.46,.84)); j.canopy()
    j.intake([(-1.1,1.12,.52,.42,.24,3.6),(.2,1.12,.52,.44,.27,3.4),(2.0,1.02,.42,.46,.32,2.8),(4.0,.84,.26,.50,.42,2.3),(5.4,.70,.12,.46,.46,2.05)],rake=-.75,rakex=.0,deep=1.6); j.nozzle(.68,.10,5.3,.47,.9)
    j.wing([(.9,-4.9,4.6,.06,.045),(2.3,-1.9,4.5,.02,.046),(4.2,1.0,4.6,-.10,.036),(6.5,4.6,5.7,-.42,.03)],cut=(1.9,4.0,.84),flap='fl',n=(30,24)); fin(j,6.45,-.44,[(0,4.6,5.75,0,.04),(1.1,5.5,6.2,0,.034)],12,n=(16,6)); fin(j,1.55,.40,[(0,3.2,5.4,0,.045),(1.55,4.9,5.95,0,.034)],34,cut=(.2,1.3,.7),flap='ru',n=(18,8))
    j.x['pyl']=[[2.6,-.30,1.4],[3.8,-.34,2.4]]; j.light((6.5,-.40,4.9),0); j.light((2.4,1.65,5.9),1); j.x['tip']=[6.6,.5,6.1]
    j.stat=dict(L=13.6,seat=[0,.42,-2.95],eye=[0,1.02,-3.2])
    def paint(q,X):
        x,y,z=X[...,0],X[...,1],X[...,2]; m2=x*0; ac=x*0; bk=x*0
        if q['tag'] in('body','intake','wing') and q['part'] in('body','fl'): d=np.sqrt(((x-0)/1.0)**2+0)-(.55+.42*(z+5)+.10*np.sin(z*1.3)); e=x-.62*(z+5.2)*.9; up=y>(-.02-.06*x); m2=smooth(.0,.03,-(x-.40*(z+4.0)))*smooth(-3.6,-3.55,z)*up*0+smooth(.0,.03,x-.28*(z+6.6)-.35)*up; ac=smooth(.09,.07,np.abs(x-.28*(z+6.6)-.22))*up; m2=np.maximum(m2,0); spots=np.sin(x*4.1+np.sin(z*2.2)*1.3)*np.sin(z*3.3+np.cos(x*2.1)*1.4); ac=np.maximum(ac,smooth(.80,.84,spots)*up*(x>.28*(z+6.6)+.75)); bk=smooth(-6.3,-6.34,z)
        if q['tag']=='fin': m2=m2+1; ac=smooth(.05,.04,np.abs(z-5.6)); m2=m2*(1-ac)
        return m2,ac,bk
    j.paint=paint; return j
def scythe():
    j=Jet('scythe',11); j.body([(-8.2,-.12,.02,.02,.02,2),(-7.4,-.10,.20,.16,.17,2),(-6.0,-.02,.44,.38,.38,2.1),(-4.7,.08,.58,.54,.50,2.2),(-3.2,.14,.68,.66,.58,2.4),(-1.2,.16,.86,.74,.60,2.6),(1.2,.14,1.02,.62,.56,2.8),(3.6,.10,1.00,.50,.50,2.8),(5.6,.08,.86,.42,.44,2.5),(6.6,.08,.70,.36,.38,2.3)],(-5.4,-1.5,.47,.54,.50,.82)); j.canopy()
    j.intake([(-1.6,1.10,.02,.34,.42,3.0),(0,1.10,.02,.38,.46,3.0),(2.0,1.00,.04,.42,.50,2.7),(4.4,.82,.07,.46,.50,2.2),(5.9,.72,.08,.48,.48,2.05)],rake=.45,rakex=.40); j.nozzle(.72,.08,5.8,.50,1.0)
    j.wing([(.7,-1.2,4.9,.06,.045),(1.4,1.2,4.9,.06,.044),(5.6,-.9,1.0,.22,.034),(5.9,-.55,.95,.23,.03)],cut=(1.7,4.9,.78),flap='fl',n=(28,22)); j.wing([(.62,-4.4,-2.5,.20,.045),(2.5,-2.7,-1.95,.30,.034)],part='ca',n=(18,8),ax=((.6,.2,-3.1),(1.6,.09,0)))
    fin(j,1.05,.38,[(0,2.7,6.2,0,.045),(.5,3.7,6.3,0,.044),(2.3,6.0,7.2,0,.034)],-14,cut=(.55,1.95,.70),flap='ru',n=(20,12)); fin(j,.95,-.30,[(0,3.9,5.6,0,.05),(.55,4.8,5.7,0,.04)],150,n=(12,4))
    j.rod((0,-.12,-8.1),(0,-.12,-9.4),[.024,.012,.009,.004],(8,5),False); j.x['pyl']=[[2.6,-.08,2.4],[3.9,-.02,1.6]]; j.light((5.95,.23,.2),0); j.light((.55,2.60,7.1),1); j.x['tip']=[5.95,.23,.9]
    j.stat=dict(L=15.6,seat=[0,.40,-3.4],eye=[0,1.04,-3.65])
    def paint(q,X):
        x,y,z=X[...,0],X[...,1],X[...,2]; m2=x*0; ac=x*0; bk=x*0
        if q['tag'] in('body','intake'): d=y-.10-.30*np.sin((z+8.2)/14*np.pi*1.5)*.6; m2=smooth(.01,-.01,d); ac=np.maximum(smooth(.045,.032,np.abs(d-.10)),smooth(.022,.012,np.abs(d-.20))); bk=np.maximum(smooth(-7.45,-7.5,z),smooth(.32,.30,x)*smooth(-5.1,-5.2,z)*(y>.0))
        elif q['tag']=='wing': k=(x*2.0+z*.9)%1.5; m2=smooth(3.3,3.32,x)*(q['part']!='ca'); ac=smooth(3.0,3.02,x)*smooth(3.3,3.28,x)*(q['part']!='ca')+(q['part']=='ca')*smooth(1.9,1.92,x)
        elif q['tag']=='fin': m2=smooth(1.0,1.02,y+.35*(6-z)*.6); ac=smooth(.07,.055,np.abs(y+.35*(6-z)*.6-.86))
        return m2,ac,bk
    j.paint=paint; return j
def mistral():
    j=Jet('mistral',14); j.body([(-9.2,-.06,.02,.02,.02,2),(-8.3,-.04,.25,.21,.22,2),(-6.8,.03,.52,.45,.46,2.1),(-5.4,.10,.66,.62,.60,2.2),(-3.4,.16,.78,.72,.66,2.4),(-1.2,.18,1.05,.78,.55,2.8),(1.4,.16,1.35,.60,.42,3.4),(4.0,.12,1.30,.44,.34,3.8),(6.2,.10,1.10,.26,.24,3.6),(7.6,.08,.80,.10,.12,3.0)],(-6.5,-1.9,.54,.60,.66,.92)); j.canopy()
    j.intake([(-2.3,1.42,-.10,.42,.54,4.6),(-.7,1.44,-.10,.46,.58,4.2),(1.6,1.40,-.04,.54,.62,3.2),(4.4,1.28,.02,.62,.63,2.3),(6.6,1.22,.04,.64,.64,2.03)],rake=.85,rakex=.0); j.nozzle(1.22,.04,6.5,.63,1.1)
    j.wing([(.8,-5.0,3.9,.22,.030),(1.7,-2.4,3.9,.24,.036),(2.6,-.4,3.9,.24,.045),(2.95,.6,3.7,.24,.04)],n=(26,14)); j.wing([(2.35,.5,3.35,.26,.040),(3.2,.55,3.30,.26,.040),(8.6,2.95,4.15,.20,.032)],part='wg',n=(26,22),ax=((2.55,.24,2.0),(0,1,0)))
    j.wing([(1.75,5.6,8.2,.05,.04),(4.1,7.6,8.7,-.02,.032)],part='st',n=(18,10),ax=((1.75,.05,7.1),(1.5,-.04,0))); fin(j,1.55,.50,[(0,3.6,7.0,0,.045),(2.75,6.5,7.8,0,.034)],7,cut=(.4,2.2,.72),flap='ru',n=(20,12)); fin(j,1.45,-.50,[(0,5.0,6.8,0,.05),(.55,5.7,6.9,0,.04)],168,n=(12,4))
    j.rod((0,-.06,-9.1),(0,-.06,-10.0),[.026,.013,.010,.004],(8,5),False); j.x['pyl']=[[2.0,-.35,1.2],[2.75,-.0,2.2]]; j.light((8.6,.20,3.4),0); j.light((1.9,3.25,7.7),1); j.x['tip']=[8.65,.20,4.1]; j.x['swing']=1
    j.stat=dict(L=18,seat=[0,.52,-4.2],eye=[0,1.20,-4.45])
    def paint(q,X):
        x,y,z=X[...,0],X[...,1],X[...,2]; m2=x*0; ac=x*0; bk=x*0
        if q['tag'] in('body','intake'): d=y+.10+.05*(z+3); m2=smooth(.01,-.01,d); ac=smooth(.10,.08,np.abs(y-.32+.01*z))*smooth(-7.6,-7.5,z)*smooth(5.5,5.4,z)*(x>.3); bk=np.maximum(smooth(-8.35,-8.4,z),smooth(.36,.34,x)*smooth(-6.2,-6.3,z)*(y>.1))
        elif q['tag']=='wing': m2=(q['part']=='wg')*smooth(7.4,7.42,x)+(q['part']=='st')*smooth(3.2,3.22,x); ac=(q['part']=='wg')*np.maximum(smooth(.14,.12,np.abs(x-7.1)),smooth(.05,.035,np.abs(x-6.8)))+(q['part']=='body')*smooth(.10,.08,np.abs(z-.72*x-.2))
        elif q['tag']=='fin': m2=smooth(1.2,1.22,y-.4*(z-6))*smooth(2.9,2.88,y); ac=smooth(2.92,2.94,y)
        return m2,ac,bk
    j.paint=paint; return j
def comet():
    j=Jet('comet',17); j.body([(-8.8,.0,.015,.015,.015,2),(-7.6,.02,.17,.16,.16,2),(-6.0,.05,.36,.34,.33,2),(-4.2,.09,.50,.50,.45,2.1),(-2.4,.13,.62,.62,.55,2.1),(0,.14,.78,.78,.68,2.1),(2.6,.12,.88,.86,.80,2.05),(5.0,.10,.90,.86,.84,2),(6.8,.10,.80,.80,.80,2)],(-4.4,-1.0,.41,.44,.50,.76)); j.canopy()
    j.intake([(-1.0,.0,-.66,.52,.20,3.2),(.3,.0,-.70,.56,.26,3.0),(2.2,.0,-.66,.58,.34,2.6),(4.6,.0,-.42,.58,.42,2.2)],rake=.9,rakex=0,mir=False,deep=1.5); j.nozzle(0,.10,6.7,.78,1.15,leaves=16)
    j.wing([(.5,-1.6,5.4,-.02,.034),(1.3,1.0,5.5,-.05,.036),(3.6,4.5,5.9,-.30,.03)],cut=(1.3,3.1,.80),flap='fl',n=(28,16)); fin(j,0,.70,[(0,1.6,6.5,0,.045),(.5,3.0,6.6,0,.044),(2.5,5.7,7.3,0,.034)],0,cut=(.5,2.0,.72),flap='ru',mir=False,n=(20,12)); fin(j,3.58,-.30,[(0,4.5,5.9,0,.04),(.75,5.2,6.2,0,.034)],-8,n=(14,5)); fin(j,.5,-.50,[(0,4.2,6.4,0,.045),(1.0,5.5,6.7,0,.034)],140,n=(14,6))
    j.rod((0,0,-8.7),(0,0,-9.9),[.02,.011,.009,.004],(8,5),False); j.x['pyl']=[[1.7,-.24,3.6],[2.6,-.32,4.4]]; j.light((3.62,-.28,5.0),0); j.light((0,3.2,7.2),1); j.x['tip']=[3.5,.45,6.1]
    j.stat=dict(L=16.5,seat=[0,.36,-2.5],eye=[0,.98,-2.7])
    def paint(q,X):
        x,y,z=X[...,0],X[...,1],X[...,2]; m2=x*0; ac=x*0; bk=x*0
        if q['tag'] in('body','intake'): t=(z+8)/15; fl=.35*np.sin(y*7+z*.6)+.25*np.sin(y*13-z*.9); m2=smooth(-.02,.02,z-1.2-1.6*fl); ac=smooth(-.02,.02,z+.9-2.0*fl)*(1-m2); bk=np.maximum(smooth(-7.75,-7.8,z),smooth(.24,.22,x)*smooth(-4.1,-4.2,z)*(y>.1))
        elif q['tag']=='wing': f=.4*np.sin(x*4.2)+.2*np.sin(x*9); m2=smooth(0,.03,z-3.6-.5*x*.6-f*.8); ac=smooth(0,.03,z-2.9-.5*x*.6-f*.9)*(1-m2)
        elif q['tag']=='fin': f=.4*np.sin(y*4.6)+.2*np.sin(y*9.4); m2=smooth(0,.03,z-5.2-.35*y-f*.7); ac=smooth(0,.03,z-4.6-.35*y-f*.8)*(1-m2)
        return m2,ac,bk
    j.paint=paint; return j
def abyss():
    j=Jet('abyss',21); j.body([(-9.0,.0,.03,.02,.02,1.6),(-8.0,.02,.34,.16,.14,1.45),(-6.4,.08,.72,.38,.30,1.4),(-4.8,.14,.98,.60,.42,1.4),(-3.0,.18,1.22,.80,.50,1.4),(-.6,.18,1.55,.84,.52,1.45),(2.0,.16,1.75,.70,.48,1.5),(4.6,.12,1.60,.52,.40,1.6),(6.6,.08,1.15,.34,.30,1.8),(7.8,.06,.80,.20,.20,2)],(-6.1,-1.9,.50,.52,.46,.84)); j.canopy()
    j.intake([(-2.2,1.42,-.02,.42,.36,1.9),(-.6,1.45,-.0,.46,.40,1.9),(1.8,1.34,.02,.50,.44,1.9),(4.6,1.06,.05,.52,.46,2.0),(6.4,.88,.06,.50,.46,2.1)],rake=.5,rakex=.75); j.nozzle(.86,.06,6.4,.52,1.05,sq=1.12)
    j.wing([(.9,-6.4,5.0,.08,.026),(1.6,-3.6,5.4,.06,.032),(2.6,-.6,5.9,.03,.040),(5.4,3.6,5.6,-.10,.030),(6.5,5.6,6.5,-.16,.028)],cut=(2.7,5.2,.80),flap='fl',n=(30,26)); fin(j,1.75,.40,[(0,2.6,6.4,0,.040),(1.2,4.4,6.9,0,.036),(2.7,7.0,8.0,0,.03)],33,cut=(.5,2.0,.70),flap='ru',n=(20,12)); j.wing([(1.55,6.2,8.4,.02,.035),(3.6,8.2,9.2,-.10,.03)],part='st',n=(18,9),ax=((1.55,.02,7.4),(1.5,-.08,0)))
    fin(j,1.2,-.30,[(0,4.6,6.6,0,.04),(.7,6.0,7.0,0,.034)],140,n=(12,5)); j.x['pyl']=[[2.7,-.22,2.6],[3.9,-.26,3.6]]; j.light((6.45,-.14,6.0),0); j.light((3.22,2.6,7.9),1); j.x['tip']=[6.55,-.16,6.4]
    j.stat=dict(L=17.4,seat=[0,.44,-4.0],eye=[0,1.06,-4.25])
    def paint(q,X):
        x,y,z=X[...,0],X[...,1],X[...,2]; m2=x*0; ac=x*0; bk=x*0
        if q['tag'] in('body','intake'): d=np.abs(x-.10*(z+9)-.22); ac=smooth(.030,.018,d)*(z>-8.2)*(y>.1); e=np.abs(y-.10+.0*z); ac=np.maximum(ac,smooth(.028,.016,e)*(q['tag']=='body')); k=np.abs(((z*.8+x*1.2)%2.4)-1.2); ac=np.maximum(ac,smooth(.035,.022,k)*(x>.10*(z+9)+.5)*(y>.15)*(q['tag']=='body')); m2=smooth(0,.03,x-.10*(z+9)-.22)
        elif q['tag']=='wing': f=np.interp(x,[.9,1.6,2.6,5.4,6.5],[-6.4,-3.6,-.6,3.6,5.6]); ac=np.maximum(smooth(.055,.035,np.abs(z-f-.16)),smooth(.04,.025,np.abs(((x*1.0-z*.45)%1.9)-.95))*smooth(.5,.52,z-f)*(x>1.9)); m2=smooth(.16,.2,z-f)
        elif q['tag']=='fin': ac=smooth(.04,.025,np.abs((y*1.3+z*.5)%1.5-.75)); m2=m2+1
        return m2,ac,bk
    j.paint=paint; return j
ALL=dict(sparrow=sparrow,kestrel=kestrel,manta=manta,scythe=scythe,mistral=mistral,comet=comet,abyss=abyss)
# ------------------------------------------------------------ from sheets to a model
def grid(q,nu,nv):
    u,v=np.meshgrid(np.linspace(0,1,nu+1),np.linspace(0,1,nv+1)); return q['P'](u,v),u,v
def normals(X,wrap,seam):
    du=np.gradient(X,axis=1); dv=np.gradient(X,axis=0)
    if wrap: d=(X[:,1]-X[:,-2])/2; du[:,0]=du[:,-1]=d
    n=np.cross(dv,du); l=np.linalg.norm(n,axis=-1,keepdims=True); n=np.where(l>1e-9,n/np.maximum(l,1e-9),np.nan)
    for i in range(3): # poles take the direction of the row beside them
        b=np.isnan(n[...,0]).all(axis=1); 
        for r in np.where(b)[0]: s=n[min(r+1,len(n)-1)] if r<len(n)//2 else n[r-1]; n[r]=np.nanmean(s,axis=0)
    n=np.nan_to_num(n); n/=np.linalg.norm(n,axis=-1,keepdims=True)+1e-9; return n
def build(name,N=2048,hi=1.,make=None):
    t0=time.time(); j=(make or ALL[name])(); S=j.S; pad=5
    def fit(D):
        L=[]; 
        for i,q in enumerate(S): L.append((max(12,int(q['h']*D*q['den']))+2*pad,max(12,int(q['w']*D*q['den']))+2*pad,i))
        L.sort(reverse=True); x=y=r=0; pos={}
        for h,w,i in L:
            if w>N: return None
            if x+w>N: y+=r; x=0; r=0
            if y+h>N: return None
            pos[i]=(x,y,w,h); x+=w; r=max(r,h)
        return pos
    # tall sheets lie down if that packs better: simple search for the best scale
    a,b=20.,900.; best=None
    for _ in range(26):
        m=(a+b)/2; p=fit(m)
        if p: a,best=m,p
        else: b=m
    D=a; M=np.zeros((N,N,3),np.float32); SF=np.zeros((N,N,3),np.float32); SF[...]=(1,.5,.5); HH=np.zeros((N,N),np.float32); parts={}; ALLV=[]; rec=[]
    for i,q in enumerate(S):
        x,y,w,h=best[i]; iw,ih=w-2*pad,h-2*pad; Dq=iw/q['w']; u=((np.arange(w)-pad+.5)/iw); v=((np.arange(h)-pad+.5)/ih); U,V=np.meshgrid(clip(u,.0005,.9995),clip(v,.0005,.9995)); X=q['P'](U,V); g,rv,tn=lines(q,iw,ih,max(Dq,1),j.r); f=lambda a: np.pad(a,pad,mode='edge'); g,rv,tn=f(g),f(rv),f(tn)
        m2,ac,bk=j.paint(q,X); me=np.zeros_like(m2); ro=.34+.05*tn; li=.5+.022*tn; k=q['tag']
        n0=gaussian_filter(np.random.default_rng(i).normal(size=(h//6+2,w//6+2)),1.5); n0/=n0.std()+1e-6; n0=zoom(n0,6,order=1)[:h,:w]; ro=ro+.035*n0
        if k in('noz',): me[:]=1; m2*=0; ac*=0; ro=.30+.06*tn; li=.40-.17*V+.04*np.sin(U*TAU*16)**2; bk*=0
        if k in('nozin','hot'): me[:]=1; m2*=0; ac*=0; li[:]=.20; ro[:]=.5; bk*=0
        if k=='metal': me[:]=1; m2*=0; ac*=0; li[:]=.42; bk*=0
        if k=='duct': m2*=0; ac*=0; li=.42*(1-V)**1.5+.03; bk*=0
        if k=='fan': me[:]=1; m2*=0; ac*=0; bk*=0; r_=V; li=.05+.14*(np.sin(U*TAU*24+r_*5)>.0)*(r_>.28)+.10*(r_<.26); 
        if q['kind']=='wing' and not getattr(j,'beast',0): c=np.abs(2*U-1); le=smooth(.035,.028,c) if q['part'] not in('fl','ru') else c*0; me=np.maximum(me,le); m2=m2*(1-le); ac=ac*(1-le); li=li*(1-le)+.40*le
        if k=='intake': le=smooth(.012,.009,V*q['h']/q['h']); me=np.maximum(me,le); 
        li=li*(1-bk)+.035*bk; ro=ro*(1-bk)+.62*bk; m2=m2*(1-bk); ac=ac*(1-bk)*1.; me=me*(1-bk)
        # soot behind the engines, streaks of air
        if k in('body','intake','wing') and not getattr(j,'beast',0): so=smooth(j.K.o[0,0]*0+4.6,7.2,X[...,2])*(.35 if k!='wing' else .12); li=li*(1-.35*so); 
        st=gaussian_filter(rv+g*.6,(max(2.,Dq*.10),.8)); ro=clip(ro+.10*clip(st*2)); li=li*(1-.16*clip(st*1.6))
        li=li*(1+getattr(j,'net',0)*(gaussian_filter(rv,1.)-.5)) if q['kind']=='scales' else li; H=(-.0060*gaussian_filter(g,.6)-.0022*gaussian_filter(rv,.45)) if q['kind'] not in('scales','rays') else .10*gaussian_filter(rv,.8)-.05*gaussian_filter(g,.8); cav=1-.62*clip(gaussian_filter(g,.55)*1.25)-.25*clip(rv)
        s=np.s_[y:y+h,x:x+w]; M[s]=np.stack([m2,ac,me],-1); SF[s]=np.stack([cav,ro,li],-1); HH[s]=H*Dq
        rec.append((q,(x+pad,y+pad,iw,ih)))
    # ---- light meshes, two sizes
    vs=[]; 
    def emit(lod):
        P={}
        for q,(x,y,w,h) in rec:
            nu,nv=q['n']; 
            if lod: nu,nv=max(4,round(nu*.5/2)*2 if nu>6 else nu),max(1,round(nv*.42)) if nv>4 else nv
            X,u,v=grid(q,nu,nv); n=normals(X,q['wrapu'],0); k=q['tag']; c=X.mean(1,keepdims=True); o=(n*(X-c)).sum()
            if k in('duct','nozin'): o=-o
            if k=='fan': o=-n[...,2].sum()
            if k=='hot': o=n[...,2].sum()
            if q['kind']=='edge': o=(n*(X-X.mean((0,1)))).sum()
            fl=o<0; n=-n if fl else n
            if k=='body' and q['mir']: n[:,0,0]=n[:,-1,0]=0; n/=np.linalg.norm(n,axis=-1,keepdims=True)+1e-9
            uv=np.stack([(x+u*w)/N,(y+v*h)/N],-1); a=np.arange((nu+1)*(nv+1)).reshape(nv+1,nu+1); A,B,C,E=a[:-1,:-1].ravel(),a[:-1,1:].ravel(),a[1:,:-1].ravel(),a[1:,1:].ravel(); T=np.concatenate([np.stack([A,C,B],1),np.stack([B,C,E],1)]); X_=X.reshape(-1,3); nn=n.reshape(-1,3)
            f=np.cross(X_[T[:,1]]-X_[T[:,0]],X_[T[:,2]]-X_[T[:,0]]); 
            if (f*nn[T[:,0]]).sum()<0: T=T[:,::-1]
            ar=np.linalg.norm(f,axis=1); T=T[ar>1e-7]
            for sd in((1,-1) if q['mir'] else (1,)):
                p=q['part'] if q['part']=='body' else (q['part']+('R' if sd>0 else 'L') if q['mir'] else q['part']); d=P.setdefault(p,dict(p=[],n=[],uv=[],i=[],o=0)); m=np.array([sd,1,1]); d['p'].append(X_*m); d['n'].append(nn*m); d['uv'].append(uv.reshape(-1,2)); d['i'].append((T if sd>0 else T[:,::-1])+d['o']); d['o']+=len(X_)
        return {k:dict(p=np.concatenate(d['p']),n=np.concatenate(d['n']),uv=np.concatenate(d['uv']),i=np.concatenate(d['i'])) for k,d in P.items()}
    A=emit(0); B=emit(1)
    # frame of the glass: small tubes
    def tubes(d,L,uvp):
        for pts,r in L:
            t=np.gradient(pts,axis=0); t/=np.linalg.norm(t,axis=1,keepdims=True)+1e-9; e=np.cross(t,[0.01,1,0.02]); e/=np.linalg.norm(e,axis=1,keepdims=True)+1e-9; f=np.cross(t,e); a=np.linspace(0,TAU,7)[:-1]; m=len(pts); X=(pts[:,None]+r*(np.cos(a)[None,:,None]*e[:,None]+np.sin(a)[None,:,None]*f[:,None])).reshape(-1,3); n=(np.cos(a)[None,:,None]*e[:,None]+np.sin(a)[None,:,None]*f[:,None]).reshape(-1,3); I=[]
            for i in range(m-1):
                for q in range(6): b=(q+1)%6; I+=[[i*6+q,(i+1)*6+q,i*6+b],[i*6+b,(i+1)*6+q,(i+1)*6+b]]
            I=np.array(I); g=np.cross(X[I[:,1]]-X[I[:,0]],X[I[:,2]]-X[I[:,0]]); I=I[:,::-1] if (g*n[I[:,0]]).sum()<0 else I; o=len(d['p']); d['p']=np.concatenate([d['p'],X]); d['n']=np.concatenate([d['n'],n]); d['uv']=np.concatenate([d['uv'],np.tile(uvp,(len(X),1))]); d['i']=np.concatenate([d['i'],I+o])
    if hasattr(j,'glass'): dark=[(q,r) for q,r in rec if q['tag']=='duct'][0][1]; dk=np.array([(dark[0]+dark[2]*.5)/N,(dark[1]+dark[3]*.93)/N]); tubes(A['body'],j.frames,dk); tubes(B['body'],j.frames[:2],dk)
    # shade: how much sky every point sees (rays in Blender)
    allp=np.concatenate([m['p'] for m in A.values()]); o=0; ai=[]
    for m in A.values(): ai.append(m['i']+o); o+=len(m['p'])
    bv=BVHTree.FromPolygons([tuple(p) for p in allp.tolist()],[tuple(t) for t in np.concatenate(ai).tolist()]); r=np.random.default_rng(1); R=r.normal(size=(40,3)); R/=np.linalg.norm(R,axis=1,keepdims=True)
    for L in(A,B):
        for k,m in L.items():
            c=np.ones(len(m['p']),np.float32)
            for a,(p,n) in enumerate(zip(m['p'],m['n'])):
                d=R*np.sign(R@n)[:,None]+n*.35; h=0; w=0; s=Vector(p+n*.02)
                for q in d[:26]:
                    hit=bv.ray_cast(s,Vector(q),2.6)
                    if hit[0] is not None: h+=1-hit[3]/2.6*.6
                c[a]=1-h/26
            m['c']=np.repeat(np.clip(c*1.12-.06,.04,1)[:,None],3,1)
    gx=np.gradient(HH,axis=1)*1.; gy=np.gradient(HH,axis=0)*1.; k=1/np.sqrt(1+gx*gx+gy*gy); NM=np.stack([.5-.5*gx*k,.5-.5*gy*k,.5+.5*k],-1)
    im=lambda a: Image.fromarray((clip(a)*255+.5).astype(np.uint8)); im(M).save(OUT+name+'_m.webp',quality=82,method=6); im(SF).save(OUT+name+'_s.webp',quality=84,method=6); im(NM).save(OUT+name+'_n.webp',quality=84,method=6)
    if not hasattr(j,'glass'):
        parts={**A,**{k+'_lo':v for k,v in B.items()}}; j.x.update(j.stat); sz=pack(OUT+name+'.adm',parts,j.x); print(name,'px/m',round(D),'tris',sum(len(m['i']) for m in A.values()),'low',sum(len(m['i']) for m in B.values()),sz//1024,'KB'); return
    G,(gu,gv)=j.glass; X,u,v=grid(dict(P=G),gu,gv); n=normals(X,False,0); n*=np.sign((n*(X-X.mean(1,keepdims=True))).sum()); a=np.arange((gu+1)*(gv+1)).reshape(gv+1,gu+1); T=np.concatenate([np.stack([a[:-1,:-1].ravel(),a[1:,:-1].ravel(),a[:-1,1:].ravel()],1),np.stack([a[:-1,1:].ravel(),a[1:,:-1].ravel(),a[1:,1:].ravel()],1)]); X_=X.reshape(-1,3); nn=n.reshape(-1,3); f=np.cross(X_[T[:,1]]-X_[T[:,0]],X_[T[:,2]]-X_[T[:,0]]); T=T[:,::-1] if (f*nn[T[:,0]]).sum()<0 else T
    parts={**A,'glass':dict(p=X_,n=nn,i=T),**{k+'_lo':v for k,v in B.items()}}; j.x.update(j.stat); sz=pack(OUT+name+'.adm',parts,j.x); print(name,'px/m',round(D),'tris',sum(len(m['i']) for m in A.values()),'low',sum(len(m['i']) for m in B.values()),sz//1024,'KB',round(time.time()-t0),'s')
if __name__=='__main__':
    n=[a for a in sys.argv[1:] if a in ALL] or list(ALL); N=int(sys.argv[-1]) if sys.argv[-1].isdigit() else 2048
    for a in n: build(a,N)
