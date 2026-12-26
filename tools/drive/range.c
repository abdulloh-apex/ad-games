// mountains on the horizon: a land of ridges, carved by rain, pictured all around from its middle with the light of our sky. gcc -O3 -march=native -ffast-math -fopenmp range.c -o range -lm
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <string.h>
#define N 2048
#define M 12.f
typedef float F; static F*h;
static unsigned hs(int x,int y,int s){unsigned n=x*374761393u+y*668265263u+s*2147483647u;n=(n^(n>>13))*1274126177u;return n^(n>>16);}
static F gr(int x,int y,int s,F dx,F dy){unsigned a=hs(x,y,s)&7;static const F G[8][2]={{1,0},{-1,0},{0,1},{0,-1},{.707,.707},{-.707,.707},{.707,-.707},{-.707,-.707}};return G[a][0]*dx+G[a][1]*dy;}
static F ns(F x,F y,int s){int i=floorf(x),j=floorf(y);F f=x-i,g=y-j,u=f*f*f*(f*(f*6-15)+10),v=g*g*g*(g*(g*6-15)+10);F a=gr(i,j,s,f,g),b=gr(i+1,j,s,f-1,g),c=gr(i,j+1,s,f,g-1),d=gr(i+1,j+1,s,f-1,g-1);return 1.5f*(a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v);}
static F fb(F x,F y,int o,int s){F v=0,a=.5;for(int i=0;i<o;i++){v+=a*ns(x,y,s+i);F t=x*1.6f-y*1.2f;y=x*1.2f+y*1.6f;x=t;a*=.5f;}return v;}
static F rd(F x,F y,int o,int s){F v=0,a=.5,p=1;for(int i=0;i<o;i++){F n=1-fabsf(ns(x,y,s+i));n*=n;v+=a*n*p;p=n<1?n:1;F t=x*1.6f-y*1.2f;y=x*1.2f+y*1.6f;x=t;a*=.5f;}return v;}
static F cl(F x,F a,F b){return x<a?a:x>b?b:x;} static F sm(F a,F b,F x){x=cl((x-a)/(b-a),0,1);return x*x*(3-2*x);}
static F at(F x,F y){x=cl(x/M+N/2,0,N-1.01f);y=cl(y/M+N/2,0,N-1.01f);int i=x,j=y;F f=x-i,g=y-j;F*q=h+j*N+i;return (q[0]*(1-f)+q[1]*f)*(1-g)+(q[N]*(1-f)+q[N+1]*f)*g;}
int main(int c,char**a){ // out sky elev az seed height snowline treeline r0 expo haze
 F el=atof(a[3])*M_PI/180,az=atof(a[4])*M_PI/180;int sd=atoi(a[5]);F HT=atof(a[6]),SN=atof(a[7]),TR=atof(a[8]),R0=atof(a[9]),hz=atof(a[10]);F s[3]={sinf(az)*cosf(el),sinf(el),-cosf(az)*cosf(el)};
 float*sky=malloc(2048*640*12);FILE*f=fopen(a[2],"rb");if(fread(sky,12,2048*640,f)<1)return 1;fclose(f); F sun[3]={atof(a[11]),atof(a[12]),atof(a[13])},amb[3]={atof(a[14]),atof(a[15]),atof(a[16])};
 h=malloc(N*N*4);
 #pragma omp parallel for schedule(dynamic,16)
 for(int j=0;j<N;j++)for(int i=0;i<N;i++){F x=(i-N/2)*M,z=(j-N/2)*M,r=sqrtf(x*x+z*z);F wx=x+420*fb(x*.0006f,z*.0006f,4,sd),wz=z+420*fb(x*.0006f+9,z*.0006f,4,sd+7);F k=rd(wx*.00026f,wz*.00026f,8,sd+20),b=fb(wx*.00015f,wz*.00015f,3,sd+40);F e=sm(R0,R0*3.2f,r);h[j*N+i]=HT*(powf(k,1.5f)*1.25f*(.75f+.7f*b)+.10f)*e*(.55f+.45f*sm(R0*2,R0*5,r));}
 int DR=1100000; // rain, with a few cells of width
 for(int d=0;d<DR;d++){unsigned r=hs(d,d>>7,99);F x=2+(r&0xffff)/65535.f*(N-5),y=2+(r>>16)/65535.f*(N-5),dx=0,dy=0,v=1,w=1,sed=0;for(int t=0;t<56;t++){int i=x,j=y;F u=x-i,q=y-j;F*p=h+j*N+i;F gx=(p[1]-p[0])*(1-q)+(p[N+1]-p[N])*q,gy=(p[N]-p[0])*(1-u)+(p[N+1]-p[1])*u;dx=dx*.12f-gx*.88f;dy=dy*.12f-gy*.88f;F l=sqrtf(dx*dx+dy*dy);if(l<1e-5f)break;dx/=l;dy/=l;F h0=p[0]*(1-u)*(1-q)+p[1]*u*(1-q)+p[N]*(1-u)*q+p[N+1]*u*q;F nx=x+dx,ny=y+dy;if(nx<2||ny<2||nx>N-4||ny>N-4)break;int i2=nx,j2=ny;F u2=nx-i2,q2=ny-j2;F*p2=h+j2*N+i2;F h1=p2[0]*(1-u2)*(1-q2)+p2[1]*u2*(1-q2)+p2[N]*(1-u2)*q2+p2[N+1]*u2*q2,dh=h1-h0;F cap=fmaxf(-dh/M,.01f)*v*w*7.f;if(sed>cap||dh>0){F dp=dh>0?fminf(dh,sed):(sed-cap)*.25f;sed-=dp;p[0]+=dp*(1-u)*(1-q);p[1]+=dp*u*(1-q);p[N]+=dp*(1-u)*q;p[N+1]+=dp*u*q;}else{F e=fminf((cap-sed)*.28f,-dh);sed+=e;for(int b=-1;b<=2;b++)for(int g=-1;g<=2;g++){F k=(b==0||b==1)&&(g==0||g==1)?.13f:.04f;h[(j+b)*N+i+g]-=e*k;}}v=sqrtf(fmaxf(v*v-dh*.25f,.05f));w*=.975f;x=nx;y=ny;}}
 enum{W=4096,H=512};float*o=calloc(W*H*4,4);const F E0=-2,E1=15;
 F hc[256][3];for(int i=0;i<256;i++){for(int k=0;k<3;k++){F t=0;for(int y=560;y<574;y++)for(int x=0;x<8;x++)t+=sky[(y*2048+i*8+x)*3+k];hc[i][k]=t/112;}} for(int p=0;p<10;p++){F b[3]={hc[255][0],hc[255][1],hc[255][2]};for(int i=0;i<256;i++)for(int k=0;k<3;k++){F t=hc[i][k];hc[i][k]=(b[k]+t*2+hc[(i+1)&255][k])/4;b[k]=t;}}
 #pragma omp parallel for schedule(dynamic,8)
 for(int x=0;x<W;x++){F ph=(x+.5f)/W*2*M_PI-M_PI,dx=sinf(ph),dz=-cosf(ph);F fx=(x+.5f)/16-.5f;int i0=((int)floorf(fx)+256)&255,i1=(i0+1)&255;F ff=fx-floorf(fx);F HZ[3];for(int k=0;k<3;k++)HZ[k]=hc[i0][k]*(1-ff)+hc[i1][k]*ff;
  int y=H*2-1;F t=R0*.8f;F pt=t; // from the bottom up, two rays a pixel
  while(y>=0&&t<12200){F e=(E1-(E1-E0)*(y+.5f)/(H*2))*M_PI/180,te=tanf(e);F X=dx*t,Z=dz*t,hh=at(X,Z);if(hh<=te*t+40){pt=t;t+=fmaxf(3.f,t*.0011f);continue;}
   F lo=pt,hi=t;for(int k=0;k<4;k++){F m=(lo+hi)/2;if(at(dx*m,dz*m)>te*m+40)hi=m;else lo=m;}F T=hi;X=dx*T;Z=dz*T;hh=at(X,Z);F q=M*1.f;F nx=at(X-q,Z)-at(X+q,Z),nz=at(X,Z-q)-at(X,Z+q),ny=2*q;F d1=fb(X*.03f,Z*.03f,4,7),d2=fb(X*.03f+5,Z*.03f,4,17);nx+=d1*9;nz+=d2*9;F l=1/sqrtf(nx*nx+ny*ny+nz*nz);nx*=l;ny*=l;nz*=l;
   F sh=1;{F st=30,sy=hh+4;F xx=X,zz=Z;for(int k=0;k<70;k++){xx+=s[0]*st;zz+=s[2]*st;sy+=s[1]*st;st*=1.045f;F g=sy-at(xx,zz);if(g<0){sh=0;break;}sh=fminf(sh,.25f+g/(st*.7f));}sh=cl(sh,0,1);}
   F vw=fmaxf(at(X+90,Z),0);F ao=cl(1-(at(X+70,Z)+at(X-70,Z)+at(X,Z+70)+at(X,Z-70)-4*hh)*.0032f,.45f,1.15f);
   F n1=fb(X*.004f,Z*.004f,5,31),n2=fb(X*.045f,Z*.045f,3,51);F snow=sm(-.12f,.12f,(hh-SN)/600+(ny-.72f)*1.5f+n1*.5f)*sm(.42f,.62f,ny+n2*.12f),tree=sm(-.10f,.10f,(TR-hh)/500+n1*.55f)*sm(.50f,.66f,ny+n2*.2f);
   F C[3]={.155f+.06f*n1,.145f+.055f*n1,.135f+.05f*n1};F g=.6f+.8f*(n2+.3f);F Tc[3]={.034f*g,.050f*g,.026f*g},Sn[3]={.80f,.83f,.88f};if(SN<200){Tc[0]=.09f*g+.10f*snow;Tc[1]=.10f*g+.10f*snow;Tc[2]=.09f*g+.11f*snow;}
   for(int k=0;k<3;k++){C[k]=C[k]*(1-tree)+Tc[k]*tree;F sk=snow*(1-tree*.75f);C[k]=C[k]*(1-sk)+Sn[k]*sk;}
   F nl=fmaxf(nx*s[0]+ny*s[1]+nz*s[2],0)*sh;F mu=dx*s[0]*cosf(e)+dz*s[2]*cosf(e)+s[1]*sinf(e);F tr=expf(-T*hz*.00013f*expf(-hh*.00045f));
   for(int k=0;k<3;k++){F L=C[k]*(sun[k]*22*nl/3.14159f+amb[k]*(.55f+.45f*ny)*ao*1.05f);F kk=k==0?.90f:k==1?1.f:1.12f;F tt=powf(tr,kk);L=L*tt+HZ[k]*(1-tt);float*p=o+((y/2)*W+x)*4;p[k]+=L*.5f;}o[((y/2)*W+x)*4+3]+=.5f;y--; }
 }
 f=fopen(a[1],"wb");fwrite(o,16,W*H,f);fclose(f);printf("%s ok\n",a[1]);}
