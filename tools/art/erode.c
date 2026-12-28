// The slow part of erode.py: running water, sliding rubble and droplets on a square height map that repeats at its edges.
// gcc -O3 -march=native -shared -fPIC erode.c -o erode.so -lm
#include <math.h>
#include <stdlib.h>
#include <string.h>
typedef struct{float h;int i;}Q;
static Q*hp;static int hn;
static void push(float h,int i){int k=hn++;while(k){int p=(k-1)/2;if(hp[p].h<=h)break;hp[k]=hp[p];k=p;}hp[k].h=h;hp[k].i=i;}
static Q pop(void){Q r=hp[0],x=hp[--hn];int k=0;for(;;){int c=2*k+1;if(c>=hn)break;if(c+1<hn&&hp[c+1].h<hp[c].h)c++;if(hp[c].h>=x.h)break;hp[k]=hp[c];k=c;}hp[k]=x;return r;}
static unsigned rs=12345;static float rnd(void){rs^=rs<<13;rs^=rs>>17;rs^=rs<<5;return(rs>>8)/16777216.f;}
static const int DX[8]={1,-1,0,0,1,1,-1,-1},DY[8]={0,0,1,-1,1,-1,1,-1};
// Rivers: every cell drains to its lowest neighbour (hollows fill first), then the bed is cut by  k * area^m * slope  (implicit, Braun and Willett 2013).
// Ac: a stream needs at least this much land above it (m2). fill: how much mud settles in closed hollows. out: 1 where water leaves the land. K: how soft the rock is. area: filled with the drained area in cells
void rivers(float*h,int n,const unsigned char*out,const float*K,float dt,float m,float cell,float fill,float Ac,float*area){float a0=powf(Ac,m);int N=n*n,M=n-1;hp=malloc(sizeof(Q)*(N+8));hn=0;
 int*rec=malloc(4*N),*ord=malloc(4*N);unsigned char*done=calloc(N,1);float*w=malloc(4*N);int c=0;
 for(int i=0;i<N;i++){w[i]=h[i];if(out[i]){done[i]=1;rec[i]=i;push(h[i],i);}}
 while(hn){Q q=pop();int i=q.i,x=i%n,y=i/n;ord[c++]=i;int s=rand()&7;for(int a=0;a<8;a++){int d=(a+s)&7,j=((y+DY[d])&M)*n+((x+DX[d])&M);if(done[j])continue;done[j]=1;w[j]=h[j]>w[i]?h[j]:w[i]+1e-4f;push(w[j],j);}}
 // steepest way down on the filled land
 for(int i=0;i<N;i++){if(out[i])continue;int x=i%n,y=i/n;float b=-1;for(int d=0;d<8;d++){int j=((y+DY[d])&M)*n+((x+DX[d])&M);float s=(w[i]-w[j])*(d<4?1.f:.7071f)*(.85f+.3f*rnd());if(s>b){b=s;rec[i]=j;}}}
 for(int i=0;i<N;i++){area[i]=1;h[i]+=(w[i]-h[i])*fill;}for(int k=c-1;k>=0;k--){int i=ord[k];if(rec[i]!=i)area[rec[i]]+=area[i];}
 for(int k=0;k<c;k++){int i=ord[k],j=rec[i];if(i==j)continue;int dx=abs(i%n-j%n),dy=abs(i/n-j/n);float l=(dx&&dy?1.4142f:1.f)*cell,f=K[i]*dt*fmaxf(0,powf(area[i]*cell*cell,m)-a0)/l;if(h[i]>h[j])h[i]=(h[i]+f*h[j])/(1+f);}
 free(hp);free(rec);free(ord);free(done);free(w);}
// Loose ground steeper than t (height per metre) slides down until it rests. mob: how much of the ground is loose there
void slide(float*h,int n,const float*t,const float*mob,float cell,int it){int N=n*n,M=n-1;float*d=malloc(4*N);
 for(int q=0;q<it;q++){memset(d,0,4*N);for(int i=0;i<N;i++){int x=i%n,y=i/n;float s=0,mx=0,e[8];int jj[8];for(int a=0;a<8;a++){int j=jj[a]=((y+DY[a])&M)*n+((x+DX[a])&M);float g=h[i]-h[j]-t[i]*cell*(a<4?1.f:1.4142f);e[a]=g>0?g:0;s+=e[a];if(g>mx)mx=g;}
   if(s>0){float m=mx*.27f*mob[i];d[i]-=m;for(int a=0;a<8;a++)if(e[a]>0)d[jj[a]]+=m*e[a]/s;}}
  for(int i=0;i<N;i++)h[i]+=d[i];}free(d);}
static inline float bil(const float*h,int n,float x,float y,float*gx,float*gy){int M=n-1,i=(int)floorf(x),j=(int)floorf(y);float u=x-i,v=y-j;i&=M;j&=M;int i1=(i+1)&M,j1=(j+1)&M;float a=h[j*n+i],b=h[j*n+i1],c=h[j1*n+i],d=h[j1*n+i1];
 *gx=(b-a)*(1-v)+(d-c)*v;*gy=(c-a)*(1-u)+(d-b)*u;return(a*(1-u)+b*u)*(1-v)+(c*(1-u)+d*u)*v;}
static void add(float*h,int n,float x,float y,float a){int M=n-1,i=(int)floorf(x),j=(int)floorf(y);float u=x-i,v=y-j;i&=M;j&=M;int i1=(i+1)&M,j1=(j+1)&M;h[j*n+i]+=a*(1-u)*(1-v);h[j*n+i1]+=a*u*(1-v);h[j1*n+i]+=a*(1-u)*v;h[j1*n+i1]+=a*u*v;}
// Droplets with sediment: capacity grows with slope, speed and water; above it they drop their load, below it they dig (within a small brush).
// where: chance to start in a cell. dry=1: grains instead of water. They need a steep start, run straight and stop where the slope is gentle
void drops(float*h,int n,int count,const float*where,const float*K,float cell,float inertia,float cap,float ero,float dep,float evap,int life,int R,float minT,int dry,int seed){int M=n-1;rs=seed*7919+1;
 int nb=0;int bx[400],by[400];float bw[400],sw=0;for(int j=-R;j<=R;j++)for(int i=-R;i<=R;i++){float w=1-sqrtf(i*i+j*j)/(R+.5f);if(w>0){bx[nb]=i;by[nb]=j;bw[nb++]=w;sw+=w;}}
 int*li=malloc(4*n*n),nl=0;float top=1e-6f;for(int i=0;i<n*n;i++)if(where[i]>top)top=where[i];for(int i=0;i<n*n;i++)if(where[i]>top*.004f)li[nl++]=i;if(!nl){free(li);return;}for(int k=0;k<nb;k++)bw[k]/=sw;
 for(int q=0;q<count;q++){float x,y;int g=0;int o;do o=li[(int)(rnd()*.99999f*nl)];while(rnd()*top>where[o]&&++g<400);x=o%n+rnd()-.5f;y=o/n+rnd()-.5f;float dx=0,dy=0,v=1,w=1,s=0,gx,gy;
  for(int l=0;l<life;l++){float ho=bil(h,n,x,y,&gx,&gy);dx=dx*inertia-gx*(1-inertia);dy=dy*inertia-gy*(1-inertia);float L=sqrtf(dx*dx+dy*dy);if(L<1e-5f)break;dx/=L;dy/=L;
   float nx=x+dx,ny=y+dy,a,b,hn2=bil(h,n,nx,ny,&a,&b),dh=hn2-ho,sl=-dh/cell;
   if(dh>0){float a=s<dh?s:dh;add(h,n,x,y,a);s-=a;if(s<=0&&dh>.05f)break;v*=.6f;}
   else{float c=dry?(sl-minT)*v*cap:fmaxf(sl,.004f)*v*w*cap;if(s>c){float a=(s-(c>0?c:0))*dep;if(dry&&c<=0)a=s*.25f+.001f;if(a>s)a=s;add(h,n,x,y,a);s-=a;}
    else{int ix=(int)floorf(x+.5f),iy=(int)floorf(y+.5f);float a=(c-s)*ero*K[(iy&M)*n+(ix&M)];if(a>-dh*.8f)a=-dh*.8f;for(int k=0;k<nb;k++)h[((iy+by[k])&M)*n+((ix+bx[k])&M)]-=a*bw[k];s+=a;}}
   v=sqrtf(fmaxf(.05f,v*v*(dry?.93f:.9f)+sl*2.2f));if(v>4)v=4;w*=1-evap;x=nx;y=ny;if(dry&&s<1e-4f&&sl<minT&&l>4)break;}
  if(s>0)add(h,n,x,y,dry?s:s*.3f);}free(li);}
