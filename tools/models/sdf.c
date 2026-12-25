// Sculpting with soft shapes: every shape is a row of numbers, they melt into each other. gcc -O3 -march=native -ffast-math -fopenmp -shared -fPIC sdf.c -o sdf.so -lm
#include <math.h>
// row: type, ax,ay,az, bx,by,bz, ra,rb, (quat x,y,z,w), k, op, r,g,b, mirror  -> 18 numbers
#define NF 18
static inline float len3(float x,float y,float z){return sqrtf(x*x+y*y+z*z);}
static float prim(const float*s,float x,float y,float z){
  int t=(int)s[0]; float px=x-s[1],py=y-s[2],pz=z-s[3];
  if(t==1){ // round cone from a to b
    float bx=s[4]-s[1],by=s[5]-s[2],bz=s[6]-s[3],r1=s[7],r2=s[8],l2=bx*bx+by*by+bz*bz,rr=r1-r2,a2=l2-rr*rr,il=1.f/l2;
    float yv=px*bx+py*by+pz*bz,zv=yv-l2,cx=px*l2-bx*yv,cy=py*l2-by*yv,cz=pz*l2-bz*yv,x2=cx*cx+cy*cy+cz*cz,y2=yv*yv*l2,z2=zv*zv*l2,k=(rr>0?1.f:rr<0?-1.f:0.f)*rr*rr*x2;
    if((zv>0?1.f:-1.f)*a2*z2>k) return sqrtf(x2+z2)*il-r2; if((yv>0?1.f:-1.f)*a2*y2<k) return sqrtf(x2+y2)*il-r1; return (sqrtf(x2*a2*il)+yv*rr)*il-r1; }
  float qx=-s[9],qy=-s[10],qz=-s[11],qw=s[12],tx=2*(qy*pz-qz*py),ty=2*(qz*px-qx*pz),tz=2*(qx*py-qy*px); float X=px+qw*tx+qy*tz-qz*ty,Y=py+qw*ty+qz*tx-qx*tz,Z=pz+qw*tz+qx*ty-qy*tx;
  if(t==2){ float a=s[4],b=s[5],c=s[6],k0=len3(X/a,Y/b,Z/c),k1=len3(X/(a*a),Y/(b*b),Z/(c*c)); return k1>1e-9f?k0*(k0-1.f)/k1:-fminf(a,fminf(b,c)); }
  if(t==3){ float r=s[7],a=fabsf(X)-s[4]+r,b=fabsf(Y)-s[5]+r,c=fabsf(Z)-s[6]+r,ma=fmaxf(a,0),mb=fmaxf(b,0),mc=fmaxf(c,0); return len3(ma,mb,mc)+fminf(fmaxf(a,fmaxf(b,c)),0)-r; }
  if(t==4){ float q=sqrtf(X*X+Z*Z)-s[7]; return sqrtf(q*q+Y*Y)-s[8]; }
  return 1e9f; }
float point(const float*P,int n,float x,float y,float z,float*col){ float d=1e3f,c0=.5f,c1=.5f,c2=.5f;
  for(int i=0;i<n;i++){ const float*s=P+i*NF; float e=prim(s,(s[17]>0.5f)?fabsf(x):x,y,z),k=s[13]; if(s[14]<0.5f){ float h=k>0?fmaxf(k-fabsf(d-e),0)/k:0, w; if(k>0){ w=.5f+.5f*(d-e)/k; w=w<0?0:w>1?1:w; } else w=e<d; if(s[15]>=0){ c0+=(s[15]-c0)*w; c1+=(s[16]-c1)*w; } d=fminf(d,e)-h*h*k*.25f; }
    else if(s[14]<1.5f){ float h=k>0?fmaxf(k-fabsf(d+e),0)/k:0; d=fmaxf(d,-e)+h*h*k*.25f; if(s[15]>=0){ float w=.5f-.5f*(d+e)/(k>0?k:1e-4f); w=w<0?0:w>1?1:w; c0+=(s[15]-c0)*w; c1+=(s[16]-c1)*w; } }
    else { float w=1.f-e/(k>1e-4f?k:1e-4f); w=w<0?0:w>1?1:w; w=w*w*(3-2*w); c0+=(s[15]-c0)*w; c1+=(s[16]-c1)*w; } }
  if(col){col[0]=c0;col[1]=c1;col[2]=c2;} return d; }
void grid(const float*P,int n,const float*o,float h,int nx,int ny,int nz,float*out){
#pragma omp parallel for schedule(dynamic,4)
  for(int i=0;i<nx;i+=8) for(int j=0;j<ny;j+=8) for(int k=0;k<nz;k+=8){ float c=point(P,n,o[0]+(i+3.5f)*h,o[1]+(j+3.5f)*h,o[2]+(k+3.5f)*h,0); int far=fabsf(c)>h*8*1.6f; for(int a=i;a<i+8&&a<nx;a++)for(int b=j;b<j+8&&b<ny;b++)for(int e=k;e<k+8&&e<nz;e++) out[((long)a*ny+b)*nz+e]=far?c:point(P,n,o[0]+a*h,o[1]+b*h,o[2]+e*h,0); } }
void points(const float*P,int n,const float*X,int m,float*d,float*col){
#pragma omp parallel for
  for(int i=0;i<m;i++) d[i]=point(P,n,X[i*3],X[i*3+1],X[i*3+2],col+i*3); }
