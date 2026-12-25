// Storm Wings: the land. Folded mountains along the way, then rain carves them (droplets), then rock slides. gcc -O3 -march=native -ffast-math -fopenmp land.c -o land -lm
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <string.h>
#define N 2048
#define W 12288.f
#define M (W/N)
typedef float F; static F *h,*pd,*pw,*py,*ps; static F path[4096][4],riv[1024][4];static F*rl,*rd0,*rw;
static unsigned hs(int x,int y,int s){unsigned n=x*374761393u+y*668265263u+s*2147483647u;n=(n^(n>>13))*1274126177u;return n^(n>>16);}
static F gr(int x,int y,int s,F dx,F dy){unsigned a=hs(x,y,s)&7;static const F G[8][2]={{1,0},{-1,0},{0,1},{0,-1},{.707,.707},{-.707,.707},{.707,-.707},{-.707,-.707}};return G[a][0]*dx+G[a][1]*dy;}
static F ns(F x,F y,int s){int i=floorf(x),j=floorf(y);F f=x-i,g=y-j,u=f*f*f*(f*(f*6-15)+10),v=g*g*g*(g*(g*6-15)+10);F a=gr(i,j,s,f,g),b=gr(i+1,j,s,f-1,g),c=gr(i,j+1,s,f,g-1),d=gr(i+1,j+1,s,f-1,g-1);return 1.5f*(a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v);}
static F fb(F x,F y,int o,int s){F v=0,a=.5;for(int i=0;i<o;i++){v+=a*ns(x,y,s+i);F t=x*1.6f-y*1.2f;y=x*1.2f+y*1.6f;x=t;a*=.5f;}return v;}
static F rd(F x,F y,int o,int s){F v=0,a=.5,p=1;for(int i=0;i<o;i++){F n=1-fabsf(ns(x,y,s+i));n*=n;v+=a*n*p;p=n<1?n:1;F t=x*1.6f-y*1.2f;y=x*1.2f+y*1.6f;x=t;a*=.5f;}return v;}
static F cl(F x,F a,F b){return x<a?a:x>b?b:x;} static F sm(F a,F b,F x){x=cl((x-a)/(b-a),0,1);return x*x*(3-2*x);} static F mx(F a,F b,F t){return a+(b-a)*t;}
static F at(F*a,F x,F y){x=cl(x,0,N-1.001f);y=cl(y,0,N-1.001f);int i=x,j=y;F f=x-i,g=y-j;F*q=a+j*N+i;return (q[0]*(1-f)+q[1]*f)*(1-g)+(q[N]*(1-f)+q[N+1]*f)*g;}
int main(int ac,char**av){
  int drops=ac>3?atoi(av[3]):1600000; h=malloc(N*N*4);pd=malloc(N*N*4);pw=malloc(N*N*4);py=malloc(N*N*4);ps=malloc(N*N*4);FILE*f=fopen(av[1],"rb");if(fread(path,16,4096,f)!=4096)return 1;fclose(f);f=fopen("/home/claude/work/w/river.f32","rb");if(fread(riv,16,1024,f)!=1024)return 1;fclose(f);rl=malloc(N*N*4);rd0=malloc(N*N*4);rw=malloc(N*N*4);
  #pragma omp parallel for schedule(dynamic,16)
  for(int j=0;j<N;j++)for(int i=0;i<N;i++){F x=(i+.5f)*M-W/2,z=(j+.5f)*M-W/2;F bd=1e9,bw=0,by=0;int bk=0;for(int k=0;k<4096;k+=2){F dx=x-path[k][0],dz=z-path[k][2],d=sqrtf(dx*dx+dz*dz)-path[k][3];if(d<bd){bd=d;bw=path[k][3];by=path[k][1];bk=k;}}pd[j*N+i]=bd;pw[j*N+i]=bw;py[j*N+i]=by;ps[j*N+i]=bk/4096.f;F rb=1e9;int ri=0;for(int k=0;k<1024;k++){F dx=x-riv[k][0],dz=z-riv[k][1],d=dx*dx+dz*dz;if(d<rb){rb=d;ri=k;}}rd0[j*N+i]=sqrtf(rb);rl[j*N+i]=riv[ri][2];rw[j*N+i]=riv[ri][3];}
  #pragma omp parallel for schedule(dynamic,16)
  for(int j=0;j<N;j++)for(int i=0;i<N;i++){F x=(i+.5f)*M-W/2,z=(j+.5f)*M-W/2;int q=j*N+i;F wx=x+260*fb(x*.0011f,z*.0011f,4,11),wz=z+260*fb(x*.0011f+7,z*.0011f,4,23);
    F ri=rd(wx*.00046f,wz*.00046f,7,3),bg=fb(wx*.00028f+3,wz*.00028f,3,41),d=pd[q],w=pw[q]; F k=1-expf(-fmaxf(d,0)/(w<120?230.f:430.f));
    F mt=(260+980*ri+260*bg)*(.75f+.5f*sm(-6144,6144,-z*.4f+x*.2f)); F sunk=sm(-2900,-2100,x)*(1-sm(900,1700,x))*sm(-3700,-4500,z); mt*=1-.66f*sunk; F fl=py[q]-95; if(fl<14)fl=14; {F vk=(1-sm(-2300,-1900,x))*sm(-1900,-1500,z); fl=mx(fl,rl[q]+7,vk);}
    F hill=26*fb(x*.0022f,z*.0022f,5,77)+9*fb(x*.009f,z*.009f,3,5); F v=fl+hill*sm(-w,-w*.2f,d)*.9f+hill*.35f; 
    v=mx(v,fmaxf(mt,fl+40),k);
    // the wall of needles: the sun stands behind it
    F gz=z+1780+70*fb(x*.004f,z*.004f,3,61),gx=x+2860; F wall=expf(-gz*gz/(2*150*150))*sm(1750,1150,fabsf(gx)); F col=0;{F cx=x*.0105f,cz=z*.0105f;int ci=floorf(cx),cj=floorf(cz);F b1=9;F hv=0;for(int a=-1;a<=1;a++)for(int b=-1;b<=1;b++){unsigned r=hs(ci+a,cj+b,91);F px=ci+a+(r&255)/255.f,pz=cj+b+((r>>8)&255)/255.f,dd=(px-cx)*(px-cx)+(pz-cz)*(pz-cz);if(dd<b1){b1=dd;hv=((r>>16)&255)/255.f;}}col=(1-sm(.10f,.62f,sqrtf(b1)))*(.45f+.75f*hv);}
    F slit=sm(24,46,fabsf(gx+18*fb(z*.006f,3,2,9))); F nd=wall*(150+430*col)*sm(1500,300,fabsf(gx)); v=mx(v,v*(1-wall*.6f)+nd*1.0f+60*wall,wall*slit); if(fabsf(gx)<46&&fabsf(gz)<520)v=mx(fminf(v,70+20*fb(x*.02f,z*.02f,3,4)),v,slit);
    // the canyon: red rock in steps
    F s=ps[q]; F cn=sm(.715f,.735f,s)*(1-sm(.925f,.945f,s)); if(cn>0){F p=(330+150*fb(x*.0014f,z*.0014f,4,19))*(1-expf(-fmaxf(d+10*fb(x*.012f,z*.012f,4,8),0)/26.f)); F st=34; F t=p/st,fr=t-floorf(t); p=(floorf(t)+sm(.25f,.85f,fr))*st; F fz=20+6*fb(x*.01f,z*.01f,3,2); v=mx(v,fz+p+ (d>300?(mt*.25f)*sm(300,900,d):0),cn*(1-sm(700,1300,d)));}
    // lake, bay, city
    F lx=(x+850)/1900,lz=(z+3480)/900; F lr=sqrtf(lx*lx+lz*lz)+.16f*fb(x*.0012f,z*.0012f,4,66); F lk=1-sm(.80f,1.02f,lr); v=mx(v,-46,lk); v=mx(v,fminf(v,5+6*fb(x*.004f,z*.004f,3,7)),(1-sm(1.0f,1.10f,lr))*(1-lk)*.8f);
    {F gd=1e9;for(int k=2300;k<2700;k+=4){}F u=ps[q];(void)gd;F ch=sm(560,760,x)*(1-sm(1425,1440,x+(z+3300)*.10f))*(1-sm(118,190,d+w)); v=mx(v,-16,ch);}
    F bx=(x-3050)/1500,bz=(z-3300)/1050; F br=sqrtf(bx*bx+bz*bz)+.14f*fb(x*.0013f+9,z*.0013f,4,67); F bk=1-sm(.82f,1.02f,br); v=mx(v,-40,bk);
    F cx=fmaxf(fabsf(x-3200)-980,0),cz=fmaxf(fmaxf(-1720-z,z-2230),0),cd=sqrtf(cx*cx+cz*cz)+60*fb(x*.003f,z*.003f,3,12); F ct=1-sm(0,420,cd); v=mx(v,8,ct*(1-bk*sm(2050,2300,z)));
    // the dam stands in a wall of rock; the hill over the tunnel has to be high enough
    F tn=1e9;int tk=0;for(int k=0;k<4096;k+=8){F u=k/4096.f;if(path[k][3]>85||path[k][0]<1300||path[k][2]>-1900)continue;F dx=x-path[k][0],dz=z-path[k][2],dd=dx*dx+dz*dz;if(dd<tn){tn=dd;tk=k;}}tn=sqrtf(tn); if(tn<900&&x>1480&&z<-1950){F up=210+130*fb(x*.0021f,z*.0021f,4,15)+140*rd(x*.0016f,z*.0016f,4,33);v=fmaxf(v,up*(1-sm(300,900,tn))*sm(1440,1700,x+ (z+3300)*.12f)*sm(-1930,-2160,z));}
    F e=fmaxf(fabsf(x),fabsf(z)); v+=520*sm(5000,6100,e)*(.6f+ri)*(1-bk)*(1-lk)*(1-.7f*sunk); h[q]=v; }
  // rain
  F*h0=malloc(N*N*4);memcpy(h0,h,N*N*4); int R=3; static F bw[7][7];F bs=0;for(int a=-R;a<=R;a++)for(int b=-R;b<=R;b++){F d=1-sqrtf(a*a+b*b)/(R+.5f);bw[a+R][b+R]=d>0?d:0;bs+=bw[a+R][b+R];}
  F*flow=calloc(N*N,4);
  #pragma omp parallel for schedule(dynamic,4096)
  for(int n=0;n<drops;n++){unsigned r=hs(n,n>>7,777),r2=hs(n,n>>3,1777);F x=(r&0xffffff)/16777216.f*(N-3)+1,y=(r2&0xffffff)/16777216.f*(N-3)+1,dx=0,dy=0,v=1,w=1,s=0;for(int k=0;k<90;k++){int i=x,j=y;F f=x-i,g=y-j;F*q=h+j*N+i;F a=q[0],b=q[1],c=q[N],d=q[N+1];F gx=((b-a)*(1-g)+(d-c)*g)/M,gy=((c-a)*(1-f)+(d-b)*f)/M,hh=(a*(1-f)+b*f)*(1-g)+(c*(1-f)+d*f)*g;dx=dx*.12f-gx*.88f;dy=dy*.12f-gy*.88f;F l=sqrtf(dx*dx+dy*dy);if(l<1e-5f)break;dx/=l;dy/=l;F nx=x+dx,ny=y+dy;if(nx<R+1||ny<R+1||nx>N-R-3||ny>N-R-3)break;F nh=at(h,nx,ny),dh=nh-hh;
      #pragma omp atomic
      flow[j*N+i]+=w;
      if(hh<-2)break; F cap=fmaxf(-dh/M,.012f)*v*w*7.5f; if(s>cap||dh>0){F dp=dh>0?fminf(dh,s):(s-cap)*.28f;s-=dp;q[0]+=dp*(1-f)*(1-g);q[1]+=dp*f*(1-g);q[N]+=dp*(1-f)*g;q[N+1]+=dp*f*g;}else{F er=fminf((cap-s)*.30f,-dh);for(int a2=-R;a2<=R;a2++)for(int b2=-R;b2<=R;b2++){F e=er*bw[a2+R][b2+R]/bs;h[(j+a2)*N+i+b2]-=e;}s+=er;}
      v=sqrtf(fmaxf(0,v*v-dh*.9f));if(v>9)v=9;w*=.985f;x=nx;y=ny;}}
  // loose rock slides down
  for(int it=0;it<14;it++){F*t=malloc(N*N*4);memcpy(t,h,N*N*4);
    #pragma omp parallel for
    for(int j=1;j<N-1;j++)for(int i=1;i<N-1;i++){int q=j*N+i;F s=0;for(int k=0;k<4;k++){int o=k==0?1:k==1?-1:k==2?N:-N;F d=t[q]-t[q+o],lim=M*1.75f;if(d>lim)s-=(d-lim)*.12f;else if(d<-lim)s+=(-d-lim)*.12f;}h[q]=t[q]+s;}free(t);}
  // keep the way, the city, the lake bed and the needles
  #pragma omp parallel for
  for(int j=0;j<N;j++)for(int i=0;i<N;i++){int q=j*N+i;F x=(i+.5f)*M-W/2,z=(j+.5f)*M-W/2;F cx=fmaxf(fabsf(x-3200)-960,0),cz=fmaxf(fmaxf(-1700-z,z-2120),0);F c=1-sm(0,120,sqrtf(cx*cx+cz*cz));h[q]=mx(h[q],8,c);F s=ps[q],cn=sm(.72f,.735f,s)*(1-sm(.925f,.94f,s))*(1-sm(120,420,pd[q]));h[q]=mx(h[q],h0[q],cn*.72f);F gz=z+1780;F nn=expf(-gz*gz/(2*230*230))*(1-sm(900,1500,fabsf(x+2860)));h[q]=mx(h[q],h0[q],nn*.75f);{F dd=rd0[q]+7*fb(x*.013f,z*.013f,3,71),wd=rw[q]; if(z<5180&&z>-1690){F b=1-sm(wd*.75f,wd+26,dd); F bed=rl[q]-1.2f-3.2f*(1-sm(0,wd,dd)); F bank=rl[q]+2.2f; F t=dd<wd?mx(bed,bank,sm(wd*.7f,wd+3,dd)):bank; h[q]=dd<wd+3?mx(fminf(h[q],t),t,.9f*b):mx(h[q],t,b);}}if(h[q]<-60)h[q]=-60;}
  f=fopen(av[2],"wb");fwrite(h,4,N*N,f);fwrite(flow,4,N*N,f);fwrite(pd,4,N*N,f);fwrite(ps,4,N*N,f);
  // how much sky every place sees: the horizon in 16 directions
  F*ao=malloc(N*N*4);
  #pragma omp parallel for schedule(dynamic,16)
  for(int j=0;j<N;j++)for(int i=0;i<N;i++){F s=0;for(int k=0;k<16;k++){F a=k*.3927f,cx=cosf(a),cy=sinf(a),mxs=0,r=1.5f;for(int t=0;t<14;t++){int x=i+cx*r,y=j+cy*r;if(x<0||y<0||x>=N||y>=N)break;F e=(h[y*N+x]-h[j*N+i])/(r*M);if(e>mxs)mxs=e;r*=1.42f;}s+=1-mxs/sqrtf(1+mxs*mxs);}ao[j*N+i]=s/16;}
  fwrite(ao,4,N*N,f);fclose(f);return 0;}
