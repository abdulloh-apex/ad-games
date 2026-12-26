// offline sky: single scattering air + ray marched clouds, saved as float rgb (equirect, y from +90 to -10 deg)
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <string.h>
#define W 2048
#define H 640
typedef struct{float x,y,z;}V; static V v(float a,float b,float c){V r={a,b,c};return r;} static V add(V a,V b){return v(a.x+b.x,a.y+b.y,a.z+b.z);} static V mul(V a,float k){return v(a.x*k,a.y*k,a.z*k);} static V mm(V a,V b){return v(a.x*b.x,a.y*b.y,a.z*b.z);} static float dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;} static V nrm(V a){return mul(a,1/sqrtf(dot(a,a)));} static float cl(float x,float a,float b){return x<a?a:x>b?b:x;} static float sst(float a,float b,float x){x=cl((x-a)/(b-a),0,1);return x*x*(3-2*x);}
static float hsh(int x,int y,int z){unsigned h=x*374761393u+y*668265263u+z*2147483647u*7u+z*1274126177u;h=(h^(h>>13))*1274126177u;h^=h>>16;return (h&0xffffff)/16777215.f;}
static float vn(V p){int x=floorf(p.x),y=floorf(p.y),z=floorf(p.z);float a=p.x-x,b=p.y-y,c=p.z-z;a=a*a*(3-2*a);b=b*b*(3-2*b);c=c*c*(3-2*c);
#define L(p,q,t) ((p)+((q)-(p))*(t))
 return L(L(L(hsh(x,y,z),hsh(x+1,y,z),a),L(hsh(x,y+1,z),hsh(x+1,y+1,z),a),b),L(L(hsh(x,y,z+1),hsh(x+1,y,z+1),a),L(hsh(x,y+1,z+1),hsh(x+1,y+1,z+1),a),b),c);}
static float fbm(V p,int o){float s=0,a=.5,t=0;for(int i=0;i<o;i++){s+=a*vn(p);t+=a;a*=.5;p=v(p.x*2.03+3.1,p.y*2.03+1.7,p.z*2.03+7.3);}return s/t;}
static const float RE=6360e3,RA=6440e3; static float sph(V o,V d,float r){float b=dot(o,d),c=dot(o,o)-r*r,D=b*b-c;if(D<0)return -1;D=sqrtf(D);return -b+D;}
static V bR={5.8e-6,13.5e-6,33.1e-6}; static float bM,HR=8000,HM=1200,g=.78;
static V trans(V o,V d){float t=sph(o,d,RA)/12;float r=0,m=0;for(int i=0;i<12;i++){V p=add(o,mul(d,t*(i+.5f)));float h=sqrtf(dot(p,p))-RE;if(h<0)h=0;r+=expf(-h/HR)*t;m+=expf(-h/HM)*t;}float oz=r*.6f; return v(expf(-(bR.x*r+bM*1.1f*m+.65e-6f*oz)),expf(-(bR.y*r+bM*1.1f*m+1.88e-6f*oz)),expf(-(bR.z*r+bM*1.1f*m+.085e-6f*oz)));}
static V air(V d,V s,float maxt,V*tr){V o=v(0,RE+300,0);float T=sph(o,d,RA);float gr=-1;{float b=dot(o,d),c=dot(o,o)-RE*RE,D=b*b-c;if(D>0&&-b-sqrtf(D)>0)gr=-b-sqrtf(D);}if(gr>0)T=gr;if(maxt>0&&maxt<T)T=maxt;int N=24;float mu=dot(d,s),pr=.0597f*(1+mu*mu),pm=.1194f*(1-g*g)*(1+mu*mu)/((2+g*g)*powf(1+g*g-2*g*mu,1.5f));V R=v(0,0,0),M=v(0,0,0);float r=0,m=0,pt=0;for(int i=0;i<N;i++){float t1=T*powf((i+1.f)/N,2.2f),dt=t1-pt,t=pt+dt*.5f;pt=t1;V p=add(o,mul(d,t));float h=sqrtf(dot(p,p))-RE;if(h<0)h=0;float hr=expf(-h/HR)*dt,hm=expf(-h/HM)*dt;r+=hr;m+=hm;V l=trans(p,s);V a=v(l.x*expf(-(bR.x*r+bM*1.1f*m)),l.y*expf(-(bR.y*r+bM*1.1f*m)),l.z*expf(-(bR.z*r+bM*1.1f*m)));R=add(R,mul(a,hr));M=add(M,mul(a,hm));}
 if(tr)*tr=v(expf(-(bR.x*r+bM*1.1f*m)),expf(-(bR.y*r+bM*1.1f*m)),expf(-(bR.z*r+bM*1.1f*m)));
 V c=add(mul(mm(R,bR),pr),mul(M,bM*pm)); V ms=mul(mm(R,bR),.035f); /* a little light that bounced more than once */ return add(c,ms);}
static float cov,den,base,top,scl,wisp,seed; static float cloud(V p,int o){float h=(p.y-base)/(top-base);if(h<0||h>1)return 0;V q=v(p.x/scl+seed,p.y/scl*1.25f,p.z/scl+seed*.7f);float w=fbm(mul(q,.22f),3);float n=fbm(q,o);float k=sst(0,.13f,h)*sst(1,.45f+.4f*w,h);float d=n*.72f+w*.42f-(1-cov)*.86f-(1-k)*.32f;return cl(d*5.5f,0,1)*den;}
int main(int c,char**a){ // name elev azim turb cov den base top scl wisp seed warm
 float el=atof(a[2])*M_PI/180,az=atof(a[3])*M_PI/180;bM=atof(a[4])*2.1e-5f;cov=atof(a[5]);den=atof(a[6]);base=atof(a[7]);top=atof(a[8]);scl=atof(a[9]);wisp=atof(a[10]);seed=atof(a[11]);V s=v(sinf(az)*cosf(el),sinf(el),-cosf(az)*cosf(el));V o0=v(0,RE+300,0),sunT=trans(add(o0,v(0,2000,0)),s),sunG=trans(o0,s);float I=22;
 V amb=v(0,0,0);for(int i=0;i<60;i++){float y=(i%6+.5f)/6,ph=i*2.399f,r=sqrtf(1-y*y);amb=add(amb,air(v(r*cosf(ph),y,r*sinf(ph)),s,0,0));}amb=mul(amb,I/60);
 float*f=malloc(W*H*12);
 #pragma omp parallel for schedule(dynamic,4)
 for(int y=0;y<H;y++)for(int x=0;x<W;x++){float th=(90-100.f*(y+.5f)/H)*M_PI/180,ph=(x+.5f)/W*2*M_PI-M_PI;V d=v(sinf(ph)*cosf(th),sinf(th),-cosf(ph)*cosf(th));V dd=d;if(dd.y<.004f){dd.y=.004f;dd=nrm(dd);}V C=mul(air(dd,s,0,0),I);float mu=dot(dd,s);
  if(cov>0.01f){float t0=(base-300)/dd.y,t1=(top-300)/dd.y;/* bend of the earth */ {float R2=RE+base,b=dot(o0,dd),q=dot(o0,o0)-R2*R2;t0=-b+sqrtf(b*b-q);R2=RE+top;q=dot(o0,o0)-R2*R2;t1=-b+sqrtf(b*b-q);}if(t0<90000){int N=70;float L=t1-t0;if(L>30000)L=30000;float dt=L/N,T=1;V S=v(0,0,0);float j=hsh(x,y,77);float hg=.72f;float p1=.0796f*(1-hg*hg)/powf(1+hg*hg-2*hg*mu,1.5f),p2=.0796f*(1-.04f)/powf(1.04f+.4f*mu,1.5f),pf=p1*.55f+p2*.6f;float wt=0,wd=0;
   for(int i=0;i<N&&T>.01f;i++){float t=t0+(i+j)*dt;V p=mul(dd,t);p.y=sqrtf((p.x*p.x+p.z*p.z)+(p.y+RE+300)*(p.y+RE+300))-RE;float e=cloud(p,6);if(e<=.002f)continue;float od=0,st=(top-base)*.05f;for(int k=0;k<6;k++){V q=add(p,mul(s,st*(k+.5f)*(1+k*.45f)));od+=cloud(q,4)*st*(1+k*.45f);}od*=.028f;float h=(p.y-base)/(top-base);float pw=1-.75f*expf(-e*9);V li=add(mul(sunT,I*(expf(-od)*pf+.32f*expf(-od*.22f)*.12f+.035f*expf(-od*.07f))*pw*1.15f),mul(amb,.075f+.13f*h));float x1=1-expf(-e*.028f*dt);S=add(S,mul(li,x1*T));wt+=t*x1*T;wd+=x1*T;T*=1-x1;}
   if(wd>0){V tr;V in=mul(air(dd,s,wt/wd,&tr),I);C=add(mul(C,T),add(mm(S,tr),mul(in,1-T)));}}}
  if(wisp>0){float t=7600/(dd.y+.06f);V p=v(dd.x*t/3300+seed,seed,dd.z*t/9000);float n=fbm(v(p.x+fbm(mul(p,.7f),3)*1.6f,p.y,p.z),6),m=fbm(v(p.x*.25f,3,p.z*.25f),3);float k=sst(.46f,.85f,n)*sst(.35f,.62f,m)*wisp*sst(0,.18f,dd.y);C=add(mul(C,1-k*.5f),mul(sunT,k*I*(.02f+.035f*powf(cl(mu,0,1),4))));}
  float*q=f+(y*W+x)*3;q[0]=C.x;q[1]=C.y;q[2]=C.z;}
 FILE*F=fopen(a[1],"wb");fwrite(f,12,W*H,F);fclose(F);printf("%s sun %.3f %.3f %.3f amb %.3f %.3f %.3f\n",a[1],sunG.x,sunG.y,sunG.z,amb.x,amb.y,amb.z);}
