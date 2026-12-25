// Storm Wings: ground materials that repeat without a seam. Six fields of 512: grass, forest floor, rock, gravel, snow, red stone. Out: colour and (normal x, normal y, height)
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <string.h>
#define S 512
typedef float F;
static unsigned hs(int x,int y,int s){unsigned n=x*374761393u+y*668265263u+s*2147483647u;n=(n^(n>>13))*1274126177u;return n^(n>>16);}
static F r01(int x,int y,int s){return (hs(x,y,s)&0xffff)/65535.f;} static int md(int a,int p){a%=p;return a<0?a+p:a;}
static F cl(F x,F a,F b){return x<a?a:x>b?b:x;} static F sm(F a,F b,F x){x=cl((x-a)/(b-a),0,1);return x*x*(3-2*x);} static F mx(F a,F b,F t){return a+(b-a)*t;}
static F gd(int x,int y,int px,int py,int s,F dx,F dy){F a=r01(md(x,px),md(y,py),s)*6.2832f;return cosf(a)*dx+sinf(a)*dy;}
static F n2(F x,F y,int px,int py,int s){int i=floorf(x),j=floorf(y);F f=x-i,g=y-j,u=f*f*f*(f*(f*6-15)+10),v=g*g*g*(g*(g*6-15)+10);F a=gd(i,j,px,py,s,f,g),b=gd(i+1,j,px,py,s,f-1,g),c=gd(i,j+1,px,py,s,f,g-1),d=gd(i+1,j+1,px,py,s,f-1,g-1);return 1.5f*(a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v);}
static F fb(F u,F v,int p,int o,int s,F g){F r=0,a=.5;for(int i=0;i<o;i++){r+=a*n2(u*p,v*p,p,p,s+i);p*=2;a*=g;}return r;}
static F rg(F u,F v,int p,int q,int o,int s){F r=0,a=.5;for(int i=0;i<o;i++){F n=1-fabsf(n2(u*p,v*q,p,q,s+i));r+=a*n*n;p*=2;q*=2;a*=.5f;}return r;}
static void wo(F u,F v,int p,int q,int s,F*f1,F*f2,F*id){F x=u*p,y=v*q;int i=floorf(x),j=floorf(y);*f1=*f2=9;for(int a=-1;a<=1;a++)for(int b=-1;b<=1;b++){int X=md(i+a,p),Y=md(j+b,q);F px=i+a+r01(X,Y,s),py=j+b+r01(X,Y,s+1),d=sqrtf((px-x)*(px-x)+(py-y)*(py-y));if(d<*f1){*f2=*f1;*f1=d;*id=r01(X,Y,s+2);}else if(d<*f2)*f2=d;}}
static F H[6][S*S];static F C[6][S*S][3];
static void put(int l,int q,F r,F g,F b){C[l][q][0]=r;C[l][q][1]=g;C[l][q][2]=b;}
int main(int c,char**v){
  // blades of grass and needles: many short strokes
  for(int l=0;l<2;l++){F*h=H[l];for(int k=0;k<(l?52000:90000);k++){F x=r01(k,1,l)*S,y=r01(k,2,l)*S,a=l?r01(k,3,l)*6.283f:(-1.57f+(r01(k,3,l)-.5f)*2.4f),L=l?5+r01(k,4,l)*8:4+r01(k,4,l)*11,z=.25f+.75f*r01(k,5,l),bend=(r01(k,6,l)-.5f)*.12f;F cn=l?0:fb(x/S,y/S,5,4,40,.55f);for(F t=0;t<L;t+=.5f){int i=md((int)x,S),j=md((int)y,S);F e=z*(l?.8f:(.35f+.65f*t/L))*(1+cn*.5f);int q=j*S+i;if(e>h[q]){h[q]=e;F m=r01(k,7,l),d=.35f+.75f*e;if(!l){F dry=sm(.62f,1,m+cn*.6f);put(0,q,mx(.21f,.42f,dry)*d+.02f,mx(.33f,.39f,dry)*d+.03f,mx(.075f,.15f,dry)*d);}else{F g=m>.72f;put(1,q,mx(.24f,.13f,g)*d,mx(.165f,.21f,g)*d,mx(.095f,.06f,g)*d);}}x+=cosf(a);y+=sinf(a);a+=bend;}}
    for(int q=0;q<S*S;q++)if(h[q]==0)l?put(1,q,.06f,.045f,.028f):put(0,q,.07f,.085f,.028f);}
  // moss and small flowers
  for(int k=0;k<420;k++){F x=r01(k,1,90)*S,y=r01(k,2,90)*S,R=1.3f+r01(k,3,90)*1.3f;int w=r01(k,4,90)>.5f;for(int a=-3;a<=3;a++)for(int b=-3;b<=3;b++)if(a*a+b*b<R*R){int q=md((int)y+b,S)*S+md((int)x+a,S);if(w)put(0,q,.78f,.76f,.68f);else put(0,q,.74f,.60f,.12f);H[0][q]=1;}}
  for(int j=0;j<S;j++)for(int i=0;i<S;i++){int q=j*S+i;F u=(i+.5f)/S,v=(j+.5f)/S;F wu=u+.03f*fb(u,v,4,4,3,.5f),wv=v+.03f*fb(u,v,4,4,13,.5f);
    {F m=sm(.02f,.28f,fb(u,v,6,5,60,.55f));C[1][q][0]=mx(C[1][q][0],.12f*(.5f+H[1][q]),m*.7f);C[1][q][1]=mx(C[1][q][1],.17f*(.5f+H[1][q]),m*.7f);C[1][q][2]=mx(C[1][q][2],.05f,m*.7f);F s=1+.5f*fb(u,v,4,5,70,.6f);for(int k=0;k<3;k++)C[0][q][k]*=s;}
    // rock: broken slabs, beds that lean, cracks
    {F h=0,cr=1,tn=0;F bed=wv+.05f*fb(wu,wv,3,3,21,.5f);int PX[3]={3,8,21},PY[3]={5,13,34};F A[3]={1.f,.42f,.17f};for(int s=0;s<3;s++){F x=(wu+s*.21f)*PX[s],y=(bed+.35f*wu*(s==0?0:1)*0+s*.13f)*PY[s];int ii=floorf(x),jj=floorf(y);F b1=9,b2=9;F gx=0,gy=0,hh=0,rx=0,ry=0;for(int a=-1;a<=1;a++)for(int b=-1;b<=1;b++){int X=md(ii+a,PX[s]),Y=md(jj+b,PY[s]);F px=ii+a+r01(X,Y,31+s*9),py=jj+b+r01(X,Y,32+s*9),dx=x-px,dy=y-py,d=fabsf(dx)*.75f+fabsf(dy)+.35f*fabsf(dx+dy);if(d<b1){b2=b1;b1=d;hh=r01(X,Y,33+s*9);gx=r01(X,Y,34+s*9)-.5f;gy=r01(X,Y,35+s*9)-.5f;rx=dx;ry=dy;}else if(d<b2)b2=d;}h+=A[s]*(hh*.55f+gx*rx*.9f+gy*ry*1.1f);tn+=A[s]*(hh-.5f);cr*=1-(s==0?.30f:.20f)*(1-sm(0,.07f,b2-b1));}h=h*.5f+.30f*(rg(wu,bed,5,9,6,50)-.4f)+.10f*fb(u,v,26,4,55,.6f);H[2][q]=h;F t=.72f+.13f*tn+.22f*fb(u,v,7,5,80,.6f);F ir=sm(.10f,.5f,fb(u,v,5,5,84,.6f));F d=cr*(.80f+.42f*h);F li=sm(.18f,.42f,fb(u,v,18,4,88,.6f))*.16f;put(2,q,(mx(.40f,.44f,ir)*t+li*.2f)*d,(mx(.385f,.365f,ir)*t+li*.21f)*d,(mx(.375f,.295f,ir)*t+li*.16f)*d);}
    // gravel: stones of three sizes lying on each other
    {F h=0,r=.3f,g=.28f,b=.25f;for(int k=0;k<4;k++){int p=k==0?64:k==1?38:k==2?22:11;F f1,f2,id;wo(wu,wv,p,p,100+k*7,&f1,&f2,&id);if(k&&id<(k==1?.45f:k==2?.62f:.78f))continue;F R=.30f+.18f*fmodf(id*17,1);F ds=f1+.10f*fb(u,v,p*2,2,140,.5f);if(ds<R){F z=sqrtf(1-ds*ds/(R*R))*(9.f/p)+k*.12f;if(z>h){h=z;F t=.55f+.5f*fmodf(id*31,1);F w=fmodf(id*53,1);r=mx(.50f,.44f,w)*t;g=mx(.475f,.44f,w)*t;b=mx(.43f,.445f,w)*t;}}}F s=.42f+.6f*cl(h*1.5f,0,1);H[3][q]=h;put(3,q,r*s,g*s,b*s);}
    // snow: wind has combed it
    {F w=v+.05f*fb(u,v,3,4,160,.5f);F h=.35f*rg(wu,w,4,16,4,161)+.30f*fb(u,v,4,5,170,.5f)+.05f*fb(u,v,60,2,175,.5f);H[4][q]=h;F t=.90f+.12f*(h-.2f)+.02f*(r01(i,j,9)-.5f);put(4,q,.86f*t,.905f*t,.965f*t);}
    // red stone in thin beds
    {F y=v+.035f*fb(u,v,3,4,180,.55f);F b0=y*24,fr=b0-floorf(b0);int k=md((int)floorf(b0),24);F hd=r01(k,0,181),st=r01(k,1,181);F f1,f2,id;wo(wu+hd,y,4,24,190,&f1,&f2,&id);F cr=mx(.55f,1,sm(0,.05f,f2-f1));F h=.45f*hd+.22f*sm(0,.25f,fr)*sm(1,.8f,fr)+.16f*cr+.25f*fb(u,y,9,5,195,.6f);H[5][q]=h;F d=(.55f+.45f*sm(0,.18f,fr))*(.62f+.38f*cr)*(.75f+.5f*h);F t=st>.8f;put(5,q,mx(mx(.52f,.42f,hd),.60f,t)*d,mx(mx(.255f,.185f,hd),.44f,t)*d,mx(mx(.145f,.105f,hd),.30f,t)*d);}
  }
  static unsigned char A[S*2][S*3][3],B[S*2][S*3][3];F st[6]={5.5f,4.5f,11,9,9,13};
  for(int l=0;l<6;l++){F lo=9,hi=-9;for(int q=0;q<S*S;q++){if(H[l][q]<lo)lo=H[l][q];if(H[l][q]>hi)hi=H[l][q];}for(int j=0;j<S;j++)for(int i=0;i<S;i++){F gx=(H[l][j*S+md(i+1,S)]-H[l][j*S+md(i-1,S)])*st[l]*.5f,gy=(H[l][md(j+1,S)*S+i]-H[l][md(j-1,S)*S+i])*st[l]*.5f,n=1/sqrtf(1+gx*gx+gy*gy);int X=(l%3)*S+i,Y=(l/3)*S+j,q=j*S+i;for(int k=0;k<3;k++){F x=cl(C[l][q][k],0,1);x=x<.0031308f?12.92f*x:1.055f*powf(x,1/2.4f)-.055f;A[Y][X][k]=x*255+.5f;}B[Y][X][0]=cl(-gx*n*.5f+.5f,0,1)*255;B[Y][X][1]=cl(-gy*n*.5f+.5f,0,1)*255;B[Y][X][2]=(H[l][q]-lo)/(hi-lo)*255;}}
  FILE*f=fopen("/home/claude/work/w/gc.rgb","wb");fwrite(A,1,sizeof A,f);fclose(f);f=fopen("/home/claude/work/w/gn.rgb","wb");fwrite(B,1,sizeof B,f);fclose(f);
  // cloud and spot noise: soft, fine, cells
  static unsigned char Z[S][S][3];for(int j=0;j<S;j++)for(int i=0;i<S;i++){F u=(i+.5f)/S,v=(j+.5f)/S,f1,f2,id,g1,g2;F a=fb(u,v,4,8,300,.55f),b=fb(u,v,14,6,320,.6f);wo(u+.02f*a,v+.02f*b,9,9,340,&f1,&f2,&id);wo(u,v,22,22,350,&g1,&g2,&id);F e=1-f1*.72f-g1*.28f;Z[j][i][0]=cl(a*.95f+.5f,0,1)*255;Z[j][i][1]=cl(b*.95f+.5f,0,1)*255;Z[j][i][2]=cl(e,0,1)*255;}
  f=fopen("/home/claude/work/w/gz.rgb","wb");fwrite(Z,1,sizeof Z,f);fclose(f);return 0;}
