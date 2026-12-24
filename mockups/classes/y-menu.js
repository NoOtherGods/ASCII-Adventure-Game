// ---------- The front page: a campfire outside the inn. The people round the fire are your save. ----------
const Title=(()=>{
const TW=560,TH=384,FX=280,GY=232,FZ=44,GW=160,GH=240,GX=FX-72,GT=50;
let on=false,A,B,FA,tx=null,pr,bufs=null,vw=0,vh=0,k=1,org=[0,0],born=0,going=null,seats=[],pt=[0,0,0,0],look2=[0,0],aim=[0,0],emb=[],ov,shot=null,passer=null,logT=0,tap=null,chirp=0;
// --- painting ---
const put1=(x,y,c,z,Y,nx,ny,id=10)=>{x|=0;y|=0;if(x<0||y<0||x>=TW||y>=TH)return;const j=(y*TW+x)*4;A[j]=clamp(c[0],0,255);A[j+1]=clamp(c[1],0,255);A[j+2]=clamp(c[2],0,255);A[j+3]=id;B[j]=128+nx*127;B[j+1]=128+ny*127;B[j+2]=clamp(z+64,0,255);B[j+3]=clamp(Y,0,255)};
const wall=(x0,x1,Y0,Y1,z,f)=>{for(let Y=Y0;Y<Y1;Y++)for(let x=x0;x<x1;x++){const r=f(x,Y);if(r)put1(FX+x,GY+z-Y,r.c,r.z??z,Y,r.nx||0,r.ny||0,r.id)}};
const tone1=(c,v)=>[c[0]*v,c[1]*v,c[2]*v];
const stone=(x,Y,s=0,base=[104,98,104])=>{const r=Math.floor(Y/6),o=(r&1)*5+(R(r,3,s)*4|0),w=11,cx=Math.floor((x+400+o)/w),u=(x+400+o)%w,v=((Y%6)+6)%6;if(!u||!v)return{c:tone1(base,.32),ny:-.3};const t=.72+R(cx,r,s)*.5+(N(x*.4,Y*.4,s)-.5)*.3,hue=R(cx,r,s+9);return{c:[base[0]*t*(hue<.3?1.08:1),base[1]*t,base[2]*t*(hue>.7?1.12:1)],nx:u==1?-.6:u==w-1?.6:(R(x,Y,s)-.5)*.25,ny:v==5?.7:v==1?-.6:(R(Y,x,s)-.5)*.25}};
const wood=(x,Y,up,s=0)=>{const g=up?N(x*1.3,Y*.12,s):N(x*.12,Y*1.3,s),t=.62+g*.6;return{c:[86*t,56*t,38*t],nx:up?(R(x,3,s)-.5)*.5:0,ny:up?0:(R(Y,3,s)-.5)*.5}};
const plaster=(x,Y)=>{const t=.86+(N(x*.12,Y*.15,5)-.5)*.35+(R(x,Y,5)-.5)*.07;return{c:[178*t,160*t,132*t],nx:(N(x*.5,Y*.5,6)-.5)*.3,ny:(N(x*.5,Y*.5,7)-.5)*.3}};
const shingle=(x,v,s=0)=>{const r=Math.floor(v/4),o=(r&1)*3,cx=Math.floor((x+600+o)/6),u=(x+600+o)%6,q=((v%4)+4)%4,t=.6+R(cx,r,s)*.55,moss=N(x*.06,v*.12,s+4)>.62;const b=moss?[64,82,54]:R(cx,r,s+2)<.2?[88,58,62]:[74,64,84];return{c:tone1(b,(q==0?.42:t)*(u==0?.6:1)),nx:u==0?-.5:(R(cx,r,s+5)-.5)*.5,ny:q==0?.1:.72}};
// a window: warm glass if somebody is up, a cold pane if not
function win(x0,Y0,w,h,z,lit){for(let Y=-2;Y<h+2;Y++)for(let x=-2;x<w+2;x++){const X=x0+x,V=Y0+Y,out=x<0||Y<0||x>=w||Y>=h,bar=!out&&(x==(w>>1)||w>18&&(x==(w>>2)||x==w-(w>>2)-1)||Y==(h*.55|0));if(out||bar){const q=wood(X,V,x<0||x>=w,3);put1(FX+X,GY+z-V+(0),tone1(q.c,Y==-2?1.5:.95),z+(out?1:0),V,x<0?-.6:x>=w?.6:0,Y<0?.7:Y>=h?-.5:0)}else{const d=Math.hypot(x-w/2,(Y-h*.35)*1.1)/w,t=1-d*.75;put1(FX+X,GY+z-V,lit?[255*t,168*t,74*t]:[30,38,62],z,V,0,0,lit?30:31)}}
 if(lit)for(let x=-1;x<=w;x++)if(R(x0+x,1,8)<.8){const n=1+R(x0+x,2,8)*2|0;for(let i=0;i<n;i++)put1(FX+x0+x,GY+z+3-Y0-i-1,R(x,i,9)<.25?[196,60,70]:[52,86,46],z+3,Y0+i,(R(x,i,4)-.5),.6)}}
function barrel(x,z,h=15,w=11){for(let Y=0;Y<h;Y++)for(let u=0;u<w;u++){const n=(u-w/2+.5)/(w/2),b=1-Math.pow((Y-h/2)/(h/2),2)*.12;if(Math.abs(n)>b)continue;const hoop=Y==3||Y==h-4,q=wood(x+u,Y,1,7);put1(FX+x+u,GY+z-Y,hoop?[92,96,108]:tone1(q.c,1.15-(u%3==0?.3:0)),z+Math.sqrt(Math.max(0,1-n*n))*3,Y,n*.85,0)}for(let v=0;v<3;v++)for(let u=1;u<w-1;u++)put1(FX+x+u,GY+z-h-v,v==1&&u>1&&u<w-2?[64,42,30]:[112,76,50],z-v,h,0,.9)}
function crate(x,z,w,h){for(let Y=0;Y<h;Y++)for(let u=0;u<w;u++){const e=u<2||u>w-3||Y<2||Y>h-3||Math.abs(u/w-Y/h)<.09,q=wood(x+u,Y,!e,11);put1(FX+x+u,GY+z-Y,tone1(q.c,e?1.35:.85),z,Y,u<2?-.4:u>w-3?.4:0,Y>h-3?.5:0)}for(let v=0;v<5;v++)for(let u=0;u<w;u++)put1(FX+x+u,GY+z-h-v,tone1([116,80,52],.8+R(u,v>>1,3)*.3),z-v,h,0,.9)}
function pine(x,z,H,s){const cx=FX+x,b=GY+z;for(let Y=0;Y<H*.22;Y++)for(let u=-2;u<=2;u++)put1(cx+u,b-Y,tone1([70,50,40],.7+R(u,Y>>2,s)*.5),z,Y,u*.35,0);
 const tiers=Math.max(5,H/11|0);for(let i=0;i<tiers;i++){const f=i/tiers,Yb=H*(.12+f*.8),hh=H*.24*(1-f*.45),ww=H*.23*(1-f*.86)+2;for(let v=0;v<hh;v++){const w=ww*(1-v/hh)*(1+.22*(R(v,i,s)-.5))+.5;for(let u=-w|0;u<=w;u++){const e=Math.abs(u)/(w+1),n=N((cx+u)*.55,(Yb+v)*.5,s+i);if(e>.72&&n<.45||v<2&&R(u,i*9+v,s)<.5)continue;const t=.45+n*.7+(v/hh)*.25-(1-f)*.08;put1(cx+u+(N(i,3,s)-.5)*3,b-Yb-v,[40*t,76*t,58*t],z+(1-e)*5,Yb+v,clamp(u/(w+1),-1,1)*.75,.35+(n-.5)*.7,60)}}}}
function leaves(x0,x1,Y0,Y1,z,d,s){for(let Y=Y0;Y<Y1;Y++)for(let x=x0;x<x1;x++){const n=N(x*.18,Y*.13,s);if(n>d(x,Y)&&R(x,Y,s)<.82){const t=.55+R(x,Y,s+1)*.75;put1(FX+x,GY+z-Y,R(x,Y,s+2)<.07?[150,64,52]:[42*t,84*t,46*t],z+1,Y,(R(x,Y,s+3)-.5)*1.4,(R(x,Y,s+4)-.4))}}}
function paint(){A=new Uint8Array(TW*TH*4);B=new Uint8Array(TW*TH*4);
 // ground: a yard of packed earth, a cobbled path, grass everywhere else
 for(let y=198;y<TH;y++)for(let x=0;x<TW;x++){const z=y-GY,X=x-FX,n=N(x*.05,y*.11,2),n2=N(x*.3,y*.55,3),yard=1-clamp(Math.hypot(X/128,(z-34)/62)+(n-.5)*.6,0,1.4),pathX=-26+(z<44?z*.1:4+(z-44)*(-.55)),onP=Math.abs(X-pathX)<13+(n-.5)*8+z*.06&&z>0;
  let c,nx=(N(x*.6+1,y*.9,4)-N(x*.6-1,y*.9,4))*.5,ny=.8,nyy;if(onP&&z>-2){const r=Math.floor(y/5),o=(r&1)*4+R(r,1)*3,u=(x+o)%8|0,v=y%5,t=.62+R(Math.floor((x+o)/8),r,5)*.5;if(!u||!v)c=[34,28,28];else{c=[112*t,102*t,104*t];nx=u==1?-.5:u==7?.5:0;ny=v==1?.95:.7}}
  else if(yard>.12+n2*.22){const t=.6+n2*.4+n*.25;c=[104*t,76*t,56*t];if(R(x,y,6)<.02)c=[140,128,120]}
  else{const t=.5+n2*.55+n*.35;c=[52*t,84*t,46*t];const g=R(x,y>>1,7);if(g<.12)c=[84*t,122*t,60*t];if(R(x,y,8)<.0035)c=R(x,1)<.5?[190,180,220]:[220,170,90];nx=(R(x,y,9)-.5)*.6}
  put1(x,y,c,z,0,nx,ny)}
 // pools of last night's rain
 for(const[px,pz,a,b]of[[6,69,30,8],[-74,60,30,7],[56,72,40,9],[-118,34,26,5],[18,98,46,9],[104,38,24,5],[-150,86,40,8]])for(let y=-b-3;y<=b+3;y++)for(let x=-a-6;x<=a+6;x++){const d=Math.hypot(x/a,y/b)+(N((x+px)*.12,(y+pz)*.3,12)-.5)*.7;if(d<1)put1(FX+px+x,GY+pz+y,d>.9?[46,36,32]:[16,20,28],pz+y,0,0,1,d>.9?10:40)}
 pine(-226,-12,150,1);pine(-150,-24,96,2);pine(-188,-4,132,3);pine(-262,8,120,4);pine(196,-6,146,5);pine(166,-22,104,6);pine(236,6,128,7);pine(262,-16,110,8);
 // fence
 for(const[a,b]of[[-262,-118],[150,275]])for(let x=a;x<b;x++){const z=12,p=(x-a)%22<3;for(const Y of p?[...Array(17).keys()]:[7,8,13,14]){const q=wood(x,Y,p,13);put1(FX+x,GY+z-Y+(p?0:Math.sin(x*.14)*.8),q.c,z,Y,p?((x-a)%22-1)*.5:0,p?0:Y%2?.6:-.2)}}
 // side wing
 wall(66,128,0,30,-8,(x,Y)=>{const b=(x+400)%7==0,q=wood((x+400)/7|0,Y,1,17);return{c:tone1(q.c,b?.4:.9+(N(x,Y*.1,2)-.5)*.4),nx:b?.4:0}});
 for(let v=0;v<30;v++)for(let x=62-0;x<134-v*.25;x++){const q=shingle(x,v,31);put1(FX+x,GY-2-28-v,q.c,-2-v*.45,28+v*.55,q.nx,q.ny)}
 for(let Y=0;Y<22;Y++)for(let x=84;x<106;x++){const e=x<86||x>103||Y>19;put1(FX+x,GY-8-Y,e?[104,70,46]:[10,9,13],-8,Y,0,0)}for(let i=0;i<220;i++){const x=87+R(i,1,41)*16,Y=R(i,2,41)*7*(1-Math.abs(x-95)/11);put1(FX+x,GY-7-Y,tone1([196,156,72],.6+R(i,3,41)*.6),-6,Y,(R(i,4)-.5),.5)}
 // the inn: stone below, timber and plaster above
 wall(-92,70,0,35,0,(x,Y)=>stone(x,Y,1));
 for(let Y=0;Y<35;Y++)for(const e of[-92,64])for(let x=0;x<6;x++){const q=stone(x*2,Y*1.0,4,[128,120,122]);put1(FX+e+x,GY+1-Y,q.c,1,Y,x==0?-.6:x==5?.6:0,q.ny)}
 wall(-94,72,37,67,3,(x,Y)=>{const u=(x+94)%27,V=Y-37,vert=u<3,mid=V==14||V==15,edge=V<2||V>27,cell=(x+94)/27|0,dg=(cell==0||cell==5)&&Math.abs((cell?u:27-u)-V*.95)<1.7&&V<28;if(vert||mid||edge||dg){const q=wood(x,Y,vert,19);return{c:tone1(q.c,.92),z:4,nx:vert?u==0?-.6:u==2?.6:0:0,ny:!vert&&(V==15||V==1)?.6:q.ny}}return plaster(x,Y)});
 wall(-95,73,34,38,5,(x,Y)=>{const q=wood(x,Y,0,21);return{c:tone1(q.c,Y==37?1.3:.8),ny:Y==37?.8:Y==34?-.6:0}});for(let x=-90;x<72;x+=9)for(let Y=31;Y<34;Y++)for(let u=0;u<4;u++)put1(FX+x+u,GY+5-Y,[74,48,34],5,Y,u?.3:-.5,-.3);
 // main roof, sagging a little in the middle
 for(let v=0;v<48;v++)for(let x=-101+v*.12;x<79-v*.12;x++){const sag=Math.sin((x+101)/180*3.14)*2*(v/48),q=shingle(x,v,33),z=9-v*.5,Y=62+v*.52;put1(FX+x,GY+9-62-v*.98+sag,v<2?[58,40,32]:q.c,z,Y,q.nx,v<2?-.3:q.ny)}for(let x=-96;x<74;x++)for(let i=0;i<3;i++)put1(FX+x,GY-100-i+Math.sin((x+101)/180*3.14)*2,tone1([112,82,72],(x+200)%8==0?.4:i==2?1.1:.8),-14,88,0,.9);
 // chimney
 for(let Y=0;Y<32;Y++)for(let x=0;x<15;x++){const q=stone(x+3,Y,6,[122,98,92]),cap=Y>27;put1(FX+44+x-(cap&&x==0?1:0),GY-88-Y+4,cap?tone1([138,128,128],.8+R(x,Y)*.3):q.c,-4,82+Y,x<2?-.7:x>12?.7:q.nx,cap&&Y==31?.9:q.ny)}
 // the gable
 {const gx=-14,hw=25,z=8,base=60,pk=97;for(let Y=base;Y<pk;Y++){const w=hw*(1-(Y-base)/(pk-base));for(let x=-w|0;x<=w;x++){const fr=Math.abs(x)<1.5&&Y>82||Y<base+2||Math.abs(Math.abs(x)-(w-5))<1.2,q=fr?wood(x,Y,1,23):plaster(x+99,Y);put1(FX+gx+x,GY+z-Y,q.c,z,Y,q.nx,q.ny)}}
  for(let i=0;i<=hw+5;i++)for(const s of[-1,1])for(let t=0;t<7;t++){const Y=pk+4-i*(pk-base)/hw-t,q=t<2?shingle(i,t,35):wood(i,t,0,25);put1(FX+gx+s*i,GY+z+4-Y,tone1(q.c,t<2?1.15:t==6?.6:1.1),z+4,Y,s*.5,t<2?.75:-.1)}
  for(let Y=-6;Y<=6;Y++)for(let x=-6;x<=6;x++){const d=Math.hypot(x,Y);if(d<6.6){const e=d>4.9||x==0||Y==0;put1(FX+gx+x,GY+z-73-Y,e?[96,64,42]:[255-d*18,170-d*14,80-d*8],z+(e?1:0),73+Y,e?x/8:0,e?Y/8:0,e?10:30)}}}
 win(-80,47,13,12,3,0);win(-53,47,13,12,3,1);win(24,47,13,12,3,1);win(51,47,13,12,3,0);
 win(-82,12,24,14,1,1);win(14,12,26,14,1,1);
 // the door stands open
 for(let Y=0;Y<30;Y++)for(let x=-12;x<=12;x++){const a=Math.hypot(x,Math.max(0,Y-19)*1.05);if(a>12||(Y<19&&Math.abs(x)>12))continue;const e=Y<19?Math.abs(x)>8.5:a>8.8,X=FX-34+x;if(e){const q=stone(x*3+Y*5,Y*1.3,8,[134,124,124]);put1(X,GY+2-Y,q.c,2,Y,x<0?-.4:.4,.2)}else if(x<-3&&Y<27){const q=wood(x*2,Y,1,27);put1(X,GY-Y,tone1(q.c,Y%9==4?1.6:1.1),0,Y,.5,0)}else{const t=1-Y*.016;put1(X,GY-Y,[255*t,160*t,66*t],0,Y,0,0,32)}}
 for(let z=1;z<8;z++)for(let x=-13;x<=13;x++)put1(FX-34+x,GY+z-(z<4?2:1)+1,tone1([140,132,134],.7+R(x>>2,z>>1,3)*.35-(z==3||z==7?.35:0)),z,z<4?2:1,0,z==3||z==7?0:.95);
 leaves(-94,-58,0,64,4,(x,Y)=>x>-86&&x<-54&&Y>9&&Y<29||x>-84&&x<-64&&Y>44&&Y<62?2:.36+(x+94)*.011+Math.abs(Y-26)*.003,51);leaves(52,72,14,66,4,(x,Y)=>x<67&&Y>44&&Y<62?2:.74-(x-52)*.017,53);
 // sign over the door, on an iron arm
 for(let x=0;x<19;x++)for(let i=0;i<2;i++)put1(FX-16+x,GY+10-41-i,[70,72,84],10,41,0,i?.8:-.4);
 for(let Y=0;Y<13;Y++)for(let x=0;x<17;x++){const e=!x||x==16||!Y||Y==12,fl=Math.abs(x-8)<(Y<3?2.6:Y<6?3.4:Y<9?2.2:1.1)&&Y>1&&Y<11;put1(FX-17+x,GY+11-26-Y,fl?(Math.abs(x-8)<1.3&&Y<6?[255,226,130]:[240,120,44]):e?[130,90,54]:[58,38,40],11,26+Y,0,0,fl?30:10)}for(const x of[-14,-4])for(let i=0;i<2;i++)put1(FX+x,GY+10-39-i,[120,120,132],10,39,0,0);
 for(let Y=0;Y<8;Y++)for(let x=0;x<6;x++)put1(FX+5+x,GY+11-21-Y,Y==0||Y>5||x==0||x==5?[60,58,70]:[255,206,120],11,21+Y,0,0,Y==0||Y>5||x==0||x==5?10:30);for(let i=0;i<5;i++)put1(FX+7,GY+10-29-i,[80,78,90],10,29,0,0);
 // odds and ends
 barrel(-108,6);barrel(-119,10);barrel(-113,17,13,11);crate(-138,6,15,12);barrel(56,10,14,10);
 for(let r=0;r<4;r++)for(let i=0;i<8-r;i++){const cx=108+i*5+r*2.5,cy=2+r*4;for(let v=-2;v<=2;v++)for(let u=-2;u<=2;u++)if(u*u+v*v<6)put1(FX+cx+u,GY+4-cy-v,u*u+v*v<2?[176,130,82]:u*u+v*v<4?[146,100,62]:[104,72,50],4,cy+v,u*.3,v*.35)}
 // cartwheel against the wall
 for(let v=-9;v<=9;v++)for(let u=-9;u<=9;u++){const d=Math.hypot(u,v),a=Math.atan2(v,u);if(d<9.4&&(d>7||d<2||Math.abs(Math.sin(a*4))<.9/Math.max(1,d*.55)&&Math.abs(Math.sin(a*4))<.3))put1(FX+76+u,GY+2-9-v,tone1([128,88,56],.7+R(u,v)*.4),2,9+v,u/12,v/12)}
 // signpost on the road
 for(let Y=0;Y<36;Y++)for(let x=0;x<3;x++)put1(FX-172+x,GY+44-Y,wood(x,Y,1,29).c,44,Y,(x-1)*.6,0);for(const[Y0,d,w]of[[26,1,22],[18,-1,18]])for(let Y=0;Y<6;Y++)for(let x=0;x<w-Math.abs(Y-2.5)*1.2;x++)put1(FX-170+d*(x-4),GY+45-Y0-Y,tone1(wood(x,Y,0,30+Y0).c,Y==5?1.6:x%7==3&&Y>1&&Y<4?.5:1.25),45,Y0+Y,0,Y==5?.7:0);
 // the fire pit
 for(let i=0;i<15;i++){const a=i/15*6.283,x=Math.cos(a)*15,z=FZ+Math.sin(a)*6.5,s=3+R(i,1,61)*1.6;for(let v=-s;v<=s;v++)for(let u=-s;u<=s;u++)if(u*u/(s*s)+v*v/(s*s*.7)<1){const t=.7+R(i,2,61)*.4;put1(FX+x+u,GY+z-2-v,[112*t,104*t,106*t],z+1,2+v,u/s*.8,v/s*.8)}}
 for(let v=-4;v<=4;v++)for(let u=-11;u<=11;u++)if(u*u/121+v*v/18<1)put1(FX+u,GY+FZ+v-1,R(u,v,62)<.55?[255,96,22]:[44,26,22],FZ+v,0,0,1,R(u,v,62)<.55?20:10);
 for(const[a,b,c1,d]of[[-12,2,5,9],[12,3,-5,10],[-7,-3,8,6],[7,5,-10,2]])for(let i=0;i<=26;i++){const f=i/26,x=a+(c1-a)*f,Y=1+(d)*f;for(let w=0;w<3;w++)put1(FX+x,GY+FZ+b-Y-w,f>.35&&R(i>>1,w,64)<.45?[255,92,24]:tone1([74,48,36],.5+w*.3),FZ+b,Y+w,0,w-1,f>.35&&R(i>>1,w,64)<.45?20:10)}
 // hills and woods, one inside another
 FA=new Uint8Array(TW*TH*4);const F=(x,y,l,g)=>{if(x<0||y<0||x>=TW||y>=TH)return;const j=((y|0)*TW+(x|0))*4;FA[j]=l*80;FA[j+1]=g;FA[j+3]=255};
 for(let x=0;x<TW;x++){const h=180-N(x*.012,1,71)*30-N(x*.05,1,72)*6;for(let y=h|0;y<215;y++)F(x,y,1,clamp((y-h)*5,0,255))}
 for(const[l,y0,am,hh,n]of[[2,186,20,20,150],[3,206,14,34,120]])for(let i=0;i<n;i++){const x=R(i,l,73)*TW,b=y0-N(x*.02,l,74)*am+14,H=hh*(.6+R(i,l,75)*.8);for(let v=0;v<H;v++){const w=(H-v)*.22*(1-.45*((v%5)/5))+.6;for(let u=-w;u<=w;u++)F(x+u,b-v,l,clamp(v*4,0,255))}for(let y=b|0;y<218;y++)for(let u=-9;u<9;u++)F(x+u,y,l,0)}
}
// --- the people: sat on a log, in their own clothes ---
const FRW=48,FRH=28;let atlas;
function sit(slot,c,flip){const O=(x,y,p)=>{x=slot*FRW+(flip?FRW-1-x:x);const j=(y*FRW*6+x)*4;if(x<0||y<0||y>=FRH)return;atlas[j]=p[0];atlas[j+1]=p[1];atlas[j+2]=p[2];atlas[j+3]=255};
 for(let y=0;y<9;y++)for(let x=4;x<44;x++){const e=x<8||x>39;const t=.6+N(x*.2,y*1.6,81)*.6-(y>6?.3:0)+(y==0?.35:0);if((x<5||x>42)&&(y<1||y>7))continue;O(x,19+y,e?(Math.hypot(x<8?x-6:x-41,y-4)<1.6?[196,150,98]:[158,114,72]):[92*t,64*t,46*t])}
 if(!c)return;const r=CLS[c].row,px=(x,y)=>{const j=((r+2)*20+y)*64*4+x*4;return spr[j+3]?[spr[j],spr[j+1],spr[j+2]]:null},leg=px(8,17)||[60,54,80],boot=px(8,19)||[40,30,40],D=17;for(let y=0;y<17;y++)for(let x=0;x<16;x++){const p=px(x,y);if(p)O(x+D,y+4,p)}
 for(let x=7;x<15;x++)for(let y=0;y<4;y++)O(D+x,19+y,y==0||y==3?[28,22,30]:leg);for(let y=0;y<5;y++)for(let x=12;x<16;x++)O(D+x,22+y,x==12||x==15?[28,22,30]:leg);for(let x=12;x<18;x++)for(let y=0;y<2;y++)O(D+x,26+y,y?[24,18,26]:boot)}
function gather(){atlas=new Uint8Array(FRW*6*FRH*4);const s=saved(),a=s?s.cls||'mage':CLS[mine]?mine:'mage',b=s?(s.mate===undefined?'rook':s.mate):null;sit(0,a&&CLS[a]?a:null,0);sit(1,b&&CLS[b]?b:null,1);
 // the cat, curled up and breathing
 const cat=[['..............','....kkkk..k.k.','..kkooookkokok','.koOoOooOkoook','koooooooookOok','kooOooOoookkk.','kwoooooooooook','.kwwkkkkkkkkk.'],['....kkkk......','..kkooookk.k.k','.koOoOooOkkoko','koooooooookook','kooOooOoookOok','koooooooookkk.','kwoooooooooook','.kwwkkkkkkkkk.']],cp={k:[46,24,24],o:[226,128,56],O:[176,84,36],w:[250,230,206]};for(let f=0;f<2;f++)cat[f].forEach((q,y)=>[...q].forEach((c,x)=>{const p=cp[c];if(!p)return;const j=((y+20)*FRW*6+(2+f)*FRW+x+17)*4;atlas[j]=p[0];atlas[j+1]=p[1];atlas[j+2]=p[2];atlas[j+3]=255}));
 // someone to walk past the windows
 const w=any(Object.keys(CLS));for(let y=0;y<20;y++)for(let x=0;x<16;x++){const j=((CLS[w].row+2)*20+y)*64*4+x*4;if(spr[j+3])atlas[((y+8)*FRW*6+4*FRW+x+16)*4+3]=255}
 seats=[{x:-28,z:26,c:a},{x:28,z:26,c:b}];if(tx)put(tx.S,FRW*6,FRH,atlas);$('tgo').hidden=!s;if(s){const n=c=>c&&CLS[c]?CLS[c].n:'';$('tgo').innerHTML=`Continue<small>Round ${s.pick?s.n+1:s.n}, ${n(a)}${n(b)?' and '+n(b):', alone'}</small>`}$('tnew').className=s?'':'hot1'}
// --- shaders ---
const HEAD=`#version 300 es
precision highp float;precision highp int;precision highp sampler2D;out vec4 o;
float h1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float n2(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*n2(p);p=p*2.03+7.1;a*=.5;}return s;}
float by(ivec2 p){int x=p.x&3,y=p.y&3;int m[16]=int[16](0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5);return(float(m[y*4+x])+.5)/16.;}
const vec2 G=vec2(${GW}.,${GH}.);
`;
const SRC={
adv:`uniform sampler2D uV,uQ;uniform float uD;uniform vec4 uK;void main(){vec2 p=gl_FragCoord.xy,v=texelFetch(uV,ivec2(p),0).xy;o=texture(uQ,(p-uD*v)/G)*uK;}`,
force:`uniform sampler2D uV,uQ;uniform float uD,uT,uW;uniform vec4 uP;
float cu(ivec2 p){return texelFetch(uV,p+ivec2(1,0),0).y-texelFetch(uV,p-ivec2(1,0),0).y-texelFetch(uV,p+ivec2(0,1),0).x+texelFetch(uV,p-ivec2(0,1),0).x;}
void main(){ivec2 p=ivec2(gl_FragCoord.xy);vec2 v=texelFetch(uV,p,0).xy,f=vec2(p);vec4 q=texelFetch(uQ,p,0);
 v.y-=uD*(q.x*300.+q.y*26.);float up=1.-f.y/G.y;v.x+=uD*(uW*(4.+up*26.)*(.3+min(1.,q.y*2.))+(n2(vec2(f.x*.05,f.y*.05+uT*1.3))-.5)*(q.x*420.+q.y*60.));
 float c=cu(p);vec2 g=vec2(abs(cu(p+ivec2(1,0)))-abs(cu(p-ivec2(1,0))),abs(cu(p+ivec2(0,1)))-abs(cu(p-ivec2(0,1))));g/=length(g)+1e-3;v+=uD*7.*c*vec2(g.y,-g.x);
 vec2 d=f-uP.xy;v+=uP.zw*exp(-dot(d,d)/90.);
 v*=exp(-uD*.55);if(p.x<1||p.y<1||p.x>${GW-2}||p.y>${GH-2})v*=0.;o=vec4(clamp(v,-260.,260.),0,1);}`,
src:`uniform sampler2D uQ;uniform float uD,uT,uB;void main(){ivec2 p=ivec2(gl_FragCoord.xy);vec4 q=texelFetch(uQ,p,0);vec2 f=vec2(p);
 float cool=uD*(.8+q.x*.75+n2(f*.17+vec2(0,uT*3.))*1.1);float t=max(0.,q.x-cool);q.y+=(q.x-t)*.30*smoothstep(.75,.1,q.x);q.x=t;
 vec2 d=(f-vec2(72.,${GY+FZ-GT}.-4.))/vec2(10.+uB*3.,4.2);float s=exp(-dot(d,d)*1.4)*(.45+.95*n2(vec2(f.x*.32+uT*2.,uT*7.)))*(1.+uB*.8);q.x=max(q.x,min(s*1.25,1.6));
 vec2 c=(f-vec2(${FX+51-GX}.,${GY-118-GT}.))/vec2(4.5,3.);q.y+=uD*5.*exp(-dot(c,c))*(.5+n2(vec2(uT*1.7,3.)));
 q.y*=exp(-uD*.42);q.y=min(q.y,1.2);if(p.y<3||p.x<2||p.x>${GW-3})q*=.6;o=q;}`,
div:`uniform sampler2D uV;void main(){ivec2 p=ivec2(gl_FragCoord.xy);o=vec4(.5*(texelFetch(uV,p+ivec2(1,0),0).x-texelFetch(uV,p-ivec2(1,0),0).x+texelFetch(uV,p+ivec2(0,1),0).y-texelFetch(uV,p-ivec2(0,1),0).y));}`,
jac:`uniform sampler2D uP,uDv;void main(){ivec2 p=ivec2(gl_FragCoord.xy),m=ivec2(G)-1;float a=texelFetch(uP,clamp(p+ivec2(1,0),ivec2(0),m),0).x+texelFetch(uP,clamp(p-ivec2(1,0),ivec2(0),m),0).x+texelFetch(uP,clamp(p+ivec2(0,1),ivec2(0),m),0).x+texelFetch(uP,clamp(p-ivec2(0,1),ivec2(0),m),0).x;o=vec4((a-texelFetch(uDv,p,0).x)*.25);}`,
grad:`uniform sampler2D uV,uP;void main(){ivec2 p=ivec2(gl_FragCoord.xy),m=ivec2(G)-1;vec2 v=texelFetch(uV,p,0).xy;v-=.5*vec2(texelFetch(uP,min(p+ivec2(1,0),m),0).x-texelFetch(uP,max(p-ivec2(1,0),ivec2(0)),0).x,texelFetch(uP,min(p+ivec2(0,1),m),0).x-texelFetch(uP,max(p-ivec2(0,1),ivec2(0)),0).x);o=vec4(v,0,1);}`,
scene:`uniform sampler2D uA,uB,uFa,uS,uQ,uPv,uOv;uniform vec2 uO,uVs,uMo,uPar;uniform float uT,uFi,uBl,uW,uWarm;uniform vec4 uL[3],uC[3],uPs,uSh,uLa;uniform int uZ;
const float GY=${GY}.,FX=${FX}.;const vec3 FC=vec3(1.,.46,.14),WC=vec3(1.,.6,.27);
float mask(int i,vec2 u){ivec2 q=ivec2(floor(u));if(q.x<0||q.x>=${FRW}||q.y<0||q.y>=${FRH})return 0.;return texelFetch(uS,ivec2(i*${FRW}+q.x,${FRH-1}-q.y),0).a;}
// Does anyone round the fire stand between this point and the flame? Exact, so shadows climb the walls properly.
float seen(vec3 P,vec3 L){float v=1.,dz=L.z-P.z;for(int i=0;i<3;i++){for(int j=0;j<2;j++){float cz=uC[i].z+float(j)*3.-1.5;if(abs(dz)<.6)continue;float k=(cz-P.z)/dz;if(k<=.03||k>=.97)continue;vec3 q=mix(P,L,k);v*=1.-mask(int(uC[i].w),vec2(q.x-uC[i].x+${FRW/2}.,q.y));}}return v;}
float pane(vec3 P,vec4 r,float zi,float hi){float k=-P.z/(zi-P.z);if(P.z<1.)return 0.;vec2 q=mix(P.xy,vec2((r.x+r.y)*.5,hi),k);float s=1.+k*2.5;return smoothstep(r.x-s,r.x+s,q.x)*smoothstep(r.y+s,r.y-s,q.x)*smoothstep(r.z-s,r.z+s,q.y)*smoothstep(r.w+s,r.w-s,q.y);}
vec3 stars(vec2 p){vec3 c=vec3(0);float r=h1(floor(p));float band=exp(-pow((p.x*.42+p.y-268.)/46.,2.));float th=.9955-band*.012;if(r>th){float m=(r-th)/(1.-th),tw=.65+.35*sin(uT*(1.+m*4.)+r*900.);c=mix(vec3(.55,.7,1.),vec3(1.,.86,.66),h1(p+3.))*m*m*tw*1.15;}c+=vec3(.05,.055,.1)*band*(.35+fb(p*.045)*1.0);return c;}
vec3 sky(vec2 p,vec2 w){float y=clamp((p.y-40.)/165.,0.,1.);vec3 c=mix(vec3(.006,.011,.034),vec3(.035,.066,.13),y*y);c+=vec3(.09,.05,.05)*pow(y,6.)*.7;vec2 m=p-uMo;float d=length(m);
 float cl=fb(vec2(p.x*.013+uT*.012,p.y*.036)+2.)*.62+fb(vec2(p.x*.03+uT*.02,p.y*.075))*.38;float cv=smoothstep(.47,.72,cl);c+=stars(p)*(1.-cv)*smoothstep(205.,150.,p.y)*smoothstep(12.,60.,d);
 c+=vec3(.20,.27,.40)*(exp(-d/16.)*.55+exp(-d/60.)*.22);if(d<12.5){float cr=fb(m*.17+4.),lim=sqrt(max(0.,1.-d*d/156.));c=vec3(1.02,.98,.86)*(.72+.35*lim)*(cr>.52?.74:1.)*(cr>.62?.86:1.)*1.15;}
 float rim=clamp((fb(vec2(p.x*.013+uT*.012,p.y*.036)+2.+m*.0016/ (1.+d*.01))*.62+.19)-cl+.16,0.,1.);c=mix(c,vec3(.022,.032,.06)+vec3(.42,.5,.66)*exp(-d/46.)*(.25+rim)+vec3(.02,.026,.045)*rim*3.,cv*.86);
 if(uSh.w>0.){vec2 a=p-uSh.xy,dr=vec2(.92,.39);float al=dot(a,dr),cr=abs(dot(a,vec2(-dr.y,dr.x)));if(al<0.&&al>-34.&&cr<.8)c+=vec3(.8,.9,1.2)*(1.+al/34.)*uSh.w;}return c;}
vec3 lit(vec3 P,vec3 n,vec3 al,float ao,float dith){vec3 c=vec3(0);
 for(int i=0;i<3;i++){vec3 L=uL[i].xyz-P;float d2=dot(L,L);vec3 l=L/sqrt(d2);float nl=clamp(dot(n,l)*.82+.18,0.,1.);if(nl<.002)continue;c+=FC*uL[i].w*nl*uFi*(1350./(d2+260.)+2300./(d2+3600.))*(1.-smoothstep(150.,270.,sqrt(d2)))*seen(P+n*.8,uL[i].xyz)/3.;}
 vec3 L=uLa.xyz-P;float d2=dot(L,L);c+=WC*uLa.w*170./(d2+40.)*clamp(dot(n,normalize(L))*.7+.3,0.,1.);
 float w=pane(P,vec4(FX-42.,FX-26.,1.,27.),-26.,24.)*1.5+pane(P,vec4(FX-82.,FX-58.,12.,26.),-24.,34.)+pane(P,vec4(FX+14.,FX+40.,12.,26.),-24.,34.);c+=WC*w*.62*exp(-P.z/42.)*(n.z*.3+max(0.,n.y))*uWarm;
 float shd=0.;{float q=P.z+6.,sx=P.x-FX+q*.42,sy=P.y+q*.95;if(P.z>-6.&&(sx>-98.&&sx<76.&&sy<90.||sx>=76.&&sx<132.&&sy<44.))shd=1.;}
 vec3 mc=vec3(.32,.46,.78);c+=mc*(max(0.,n.y*.8+n.x*sign(uMo.x-P.x)*.35-n.z*.25)*(1.-shd)*.5+.075*ao);return al*c*ao;}
void main(){vec2 v=gl_FragCoord.xy,p=floor(v)+uO;ivec2 ip=ivec2(p),mx=ivec2(${TW-1},${TH-1});ip=clamp(ip,ivec2(0),mx);float di=by(ivec2(v));vec3 c;vec3 P;float id;
 vec4 a=texelFetch(uA,ip,0),b=texelFetch(uB,ip,0);{float s=(sin(uT*.9+p.x*.03+p.y*.012)+sin(uT*1.7+p.x*.05))*.5+uW*.7,H=max(0.,GY-p.y-14.);ivec2 q=clamp(ip+ivec2(int(floor(s*H*.017+.5)),0),ivec2(0),mx);vec4 a2=texelFetch(uA,q,0);if(int(a2.a*255.+.5)==60){a=a2;b=texelFetch(uB,q,0);}else if(int(a.a*255.+.5)==60)a.a=0.;}
 id=floor(a.a*255.+.5);P=vec3(p.x,b.a*255.,b.b*255.-64.);vec3 n=vec3((b.rg-.5)*2.02,0);n.z=sqrt(max(0.,1.-dot(n.xy,n.xy)));vec3 al=a.rgb*a.rgb;float ao=1.;bool bg=id<.5;
 if(P.y<.5&&P.z>=0.&&P.z<9.&&abs(p.x-FX+11.)<83.)ao=.45+P.z*.061;
 int who=-1;for(int i=0;i<3;i++){vec4 k=uC[i];vec2 u=vec2(p.x-k.x+${FRW/2}.,GY+k.z-p.y);float br=k.y;if(k.w<1.5&&u.y>9.)u.y+=br;if(mask(int(k.w),u)>.5&&(bg||P.z<k.z+1.)){vec4 s=texelFetch(uS,ivec2(int(k.w)*${FRW}+int(u.x),${FRH-1}-int(u.y)),0);al=s.rgb*s.rgb;bg=false;id=10.;who=i;ao=1.;P=vec3(p.x,u.y,k.z);float l=mask(int(k.w),u-vec2(2,0))+mask(int(k.w),u-vec2(4,0)),r=mask(int(k.w),u+vec2(2,0))+mask(int(k.w),u+vec2(4,0)),up=mask(int(k.w),u+vec2(0,2)),dn=mask(int(k.w),u-vec2(0,2));n=normalize(vec3((l-r)*.42,(dn-up)*.5,.62));}
  else if(P.y<.5&&!bg){vec2 q=vec2((p.x-k.x)/(k.w<1.5?22.:8.),(P.z-k.z)/4.);ao*=1.-.6*smoothstep(1.2,.3,length(q));}}
 if(bg){vec2 s=p;c=sky(s,p);vec4 f=texelFetch(uFa,clamp(ip,ivec2(0),mx),0);for(int l=0;l<1;l++)if(f.a>.5){float y=floor(f.r*255./80.+.5);vec3 t=y<1.5?vec3(.026,.042,.082):y<2.5?vec3(.015,.027,.048):vec3(.007,.014,.022);float m=fb(vec2(p.x*.02+uT*.03*y,p.y*.06+y*5.));float lo=1.-f.g;c=t+vec3(.05,.075,.12)*smoothstep(.3,.8,m)*lo*lo*(4.-y)*.5+vec3(.05,.07,.1)*exp(-abs(p.x-uMo.x)/60.)*(4.-y)*.12;}P=vec3(p.x,60.,-60.);}
 else if(id>39.5&&id<40.5){float r=n2(vec2(p.x*.2,p.y*.8+uT*1.4))-.5,dx=floor(r*3.);float Y=p.y-GY;vec2 q=vec2(p.x+dx,2.*GY-p.y+2.)-uO;c=vec3(.008,.012,.022);if(q.y>0.&&q.x>0.&&q.x<uVs.x)c+=texelFetch(uPv,ivec2(q),0).rgb*.62;else c+=sky(vec2(p.x+dx,2.*GY-p.y),p)*.6;
  for(int i=0;i<2;i++){float y=Y-uC[i].z;if(y>=0.&&P.z>uC[i].z&&mask(int(uC[i].w),vec2(p.x+dx-uC[i].x+${FRW/2}.,y))>.5)c=texelFetch(uPv,clamp(ivec2(vec2(p.x+dx,GY+uC[i].z-y)-uO),ivec2(0),ivec2(uVs)-1),0).rgb*.6;}
  if(P.z>${FZ}.){vec2 g=vec2(p.x+dx-${GX}.,GY+${FZ}.-(Y-${FZ}.)-${GT}.);vec4 f=texelFetch(uQ,ivec2(clamp(g,vec2(0),G-1.)),0);c+=FC*vec3(1.,1.15,1.6)*smoothstep(.1,.8,f.x)*2.6;}
  vec3 h=normalize(normalize(uL[0].xyz-P)+vec3(0,.6,.8));c+=FC*uFi*pow(max(0.,dot(normalize(vec3(r*.5,1.,r*.3)),h)),40.)*.5;}
 else if(id>19.5&&id<20.5){float g=.45+.55*n2(p*.35+vec2(0,uT*1.1));c=vec3(1.9,.42,.05)*g*g*(.7+uFi*.5)+al*.02;}
 else if(id>29.5&&id<32.5&&id!=31.){float s=0.;if(uPs.w>0.){vec2 u=vec2(uPs.z>0.?p.x-uPs.x+24.:uPs.x+24.-p.x,P.y-uPs.y);s=mask(4,u);}float fl=.9+.1*sin(uT*7.+p.x*.02)*n2(vec2(uT*3.,1.));c=al*vec3(1.6,1.35,1.)*fl*(1.-s*.8)*uWarm+al*.03;}
 else{if(who>=0)al=al*1.35+.012;c=lit(P,n,al,ao,di);if(who>=0)c+=al*FC*uFi*.5;if(id>30.5&&id<31.5)c+=vec3(.02,.034,.07)*step(.7,fract((p.x+P.y)*.05))+FC*uFi*.05;}
 if(!bg){float dd=clamp((-P.z-4.)/60.,0.,1.);c=mix(c,vec3(.02,.034,.06),dd*.6);}
 // smoke, then flame
 vec2 g=p-vec2(${GX}.,${GT}.);if(g.x>0.&&g.y>0.&&g.x<G.x&&g.y<G.y&&P.z<${FZ+2}.){vec4 f=texelFetch(uQ,ivec2(g),0);vec2 d=vec2(p.x-FX,p.y-(GY+${FZ-14}.));float lf=uFi*1700./(dot(d,d)+900.);float s=1.-exp(-f.y*1.5);s=floor(s*7.+di)/7.;c=mix(c,vec3(.17,.16,.18)*(FC*lf*1.25+vec3(.24,.33,.52)*.62),clamp(s,0.,1.)*.62);
  float t=clamp(f.x,0.,1.3)*6.3+(di-.5)*.75;vec3 k=t<1.?vec3(0):t<2.?vec3(.42,.035,.006):t<3.?vec3(1.25,.17,.015):t<4.?vec3(2.1,.55,.045):t<5.2?vec3(3.,1.3,.17):vec3(3.6,2.5,.85);if(t>=1.)c=c*(t<2.?.75:t<3.?.4:.12)+k*.92;}
 // light hanging in the air, with everyone's shadow cut through it
 float zz=max(P.z,-30.),st=(86.-zz)/float(uZ);vec3 vo=vec3(0);for(int i=0;i<uZ;i++){float z=zz+(float(i)+di)*st,Y=z+GY-p.y;if(Y<0.||Y>120.)continue;vec3 q=vec3(p.x,Y,z),L=uL[0].xyz-q;float d2=dot(L,L),de=(.25+exp(-Y/16.)*1.1)*(.4+1.2*n2(vec2(p.x*.045-uT*.22,Y*.08+z*.05)));vo+=FC*uFi*seen(q,uL[0].xyz)*de*st*2.6/(d2+240.);vec3 M=uLa.xyz-q;vo+=WC*uLa.w*de*st*.35/(dot(M,M)+60.);}c+=vo*.34;
 {float y=p.y-GY,m=fb(vec2(p.x*.018+uT*.05,p.y*.07+sin(uT*.05)*2.)),lay=exp(-abs(y+6.)/17.)*smoothstep(60.,170.,abs(p.x-FX))+exp(-abs(y-120.)/40.)*.35;c+=vec3(.045,.066,.105)*smoothstep(.35,.8,m)*lay;}
 {float up=uVs.y-1.-v.y,sw=sin(uT*1.1+p.x*.04)*1.6+uW*2.,X=p.x*1.0+sw*up*.09+uO.x*.35;float g=floor(X/2.),hh=1.+n2(vec2(g*.09,3.))*9.+h1(vec2(g,5.))*9.*step(.35,h1(vec2(g,8.)));if(up<hh){float f=up/hh;c=mix(vec3(.004,.008,.009),vec3(.006,.014,.012),f)+FC*uFi*.035*f*f*exp(-abs(p.x-FX)/60.);}}
 vec4 e=texelFetch(uOv,ivec2(v),0);c+=e.rgb*e.rgb*e.a*5.;o=vec4(max(c,0.),1);}`,
blur:`uniform sampler2D uI;uniform vec2 uR,uDi;uniform float uTh;void main(){vec2 u=gl_FragCoord.xy/uR;vec3 c=vec3(0);float w=0.;for(int i=-5;i<=5;i++){float g=exp(-float(i*i)/11.);vec3 s=texture(uI,u+uDi*float(i)/uR).rgb;c+=max(vec3(0),s-uTh)*g;w+=g;}o=vec4(min(c/w,vec3(6.)),1);}`,
fin:`uniform sampler2D uI,uB1,uB2,uQ,uTi,uFo;uniform vec2 uR,uVs,uO,uTp;uniform float uSc,uT,uIn,uOut,uTs,uFi,uZo;uniform int uMd;
float gm(int g,vec2 u){return texture(uFo,(vec2(g%16,g/16)+clamp(u,.04,.96))/vec2(16.,8.)).r;}
float st(vec2 q){if(q.x<0.||q.y<0.||q.x>=128.||q.y>=16.)return 0.;return texelFetch(uTi,ivec2(q),0).r;}
void main(){vec2 s=vec2(gl_FragCoord.x,uR.y-gl_FragCoord.y);vec2 dc=vec2(${FX-34}.,${GY-12}.)-uO;vec2 f=s/uSc;f=mix(f,dc+(f-dc)/(1.+uZo*3.5),step(.0001,uZo));
 vec2 g=f+uO-vec2(${GX}.,${GT}.);float he=0.;if(g.x>4.&&g.y>4.&&g.x<G.x-4.&&g.y<G.y-12.){float t=texture(uQ,(g+vec2(0,12))/G).x+texture(uQ,(g+vec2(0,5))/G).x;he=min(t,1.);f.x+=(n2(vec2(g.x*.12,g.y*.22+uT*9.))-.5)*he*1.6*step(texture(uQ,g/G).x,.2);}
 vec2 q=floor(f)+.5,fr=fract(f)-.5;vec2 aa=clamp((abs(fr)-.5)*uSc*(1.+uZo*3.)+.5,0.,.5)*sign(fr);vec3 c=texture(uI,(q+aa)/uVs).rgb;vec3 b1=texture(uB1,f/uVs).rgb,b2=texture(uB2,f/uVs).rgb;
 vec2 ce=vec2(3.,4.);vec2 k=floor((f+uO)/ce),u=(f+uO)/ce-k,cc=(k+.5)*ce;vec2 gg=cc-vec2(${GX}.,${GT}.);
 if(uMd==0){if(gg.x>2.&&gg.y>2.&&gg.x<G.x-2.&&gg.y<G.y-2.){vec4 d=texture(uQ,gg/G);float a=smoothstep(.06,.5,d.y)*smoothstep(.35,.1,d.x);if(a>.02){float n=d.y*1.4+h1(k+floor(uT*3.))*.18;int ch=n<.16?14:n<.3?26:n<.44?94:n<.6?95:96;vec2 z=vec2(gg.x-72.,gg.y-${GY+FZ-14-GT}.);c+=gm(ch,u)*a*(vec3(1.,.45,.14)*uFi*260./(dot(z,z)+700.)+vec3(.05,.07,.115));}}}
 else{vec3 av=texture(uI,(cc-uO)/uVs).rgb;float m=max(av.r,max(av.g,av.b)),n=pow(m,.42)+(h1(k)-.5)*.1;int ch=n<.12?0:n<.2?14:n<.28?7:n<.36?26:n<.46?94:n<.56?11:n<.68?10:n<.85?5:32;c=c*.3+av*gm(ch,u)*2.1;}
 c+=b1*.34+b2*.42;
 // the name, still burning
 {vec2 t=(s-uTp)/uTs;vec2 ti=floor(t);float on=clamp(uIn*1.5-.35-t.x/115.*.9,0.,1.);if(t.x>-6.&&t.x<112.&&t.y>-16.&&t.y<20.&&on>0.){float ed=st(ti),he=0.;for(int i=1;i<11;i++){float fi=float(i);vec2 w=ti+vec2(floor((n2(vec2(ti.x*.3,(ti.y+fi)*.25+uT*3.2))-.5)*fi*.7+.5),fi);he=max(he,st(w)*(1.-fi/(3.+8.*n2(vec2(ti.x*.35,uT*2.1)))));}
   float sh=max(st(ti-vec2(1,1)),st(ti-vec2(0,1)));vec3 hot=mix(vec3(2.6,1.55,.5),vec3(1.5,.32,.04),clamp((12.-ti.y)/13.+.25*(n2(ti*.4+vec2(0,uT*1.6))-.5),0.,1.));float fk=.72+.28*uFi;float ig=smoothstep(0.,.5,on)*(1.+2.5*smoothstep(1.,.3,on));
   if(ed>.5){float up=st(ti+vec2(0,-1));c=mix(c,hot*fk*ig*(up<.5?1.35:1.),min(1.,on*3.));}else{c*=1.-.75*sh*on;if(he>0.){float qz=floor(he*4.+h1(ti+floor(uT*12.))*.7)/4.;c+=vec3(1.5,.33,.035)*qz*qz*on*fk*(ti.y<0.?1.:.6);}}}
  vec2 d=max(abs(t-vec2(52.,7.))-vec2(48.,4.),0.);c+=vec3(1.,.3,.06)*exp(-length(d)/9.)*.085*uFi*uIn;}
 c*=smoothstep(0.,1.,uIn*1.3);c=c*1.25;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);c=pow(clamp(c,0.,1.),vec3(1./2.15));float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,1.12);c=mix(c,c*vec3(.94,1.,1.08),smoothstep(.4,.05,l)*.6);
 vec2 vg=s/uR-.5;c*=1.-dot(vg,vg)*.62;c+=(h1(gl_FragCoord.xy+fract(uT)*71.)-.5)/90.;c=mix(c,vec3(1.,.62,.28),smoothstep(.55,1.,uZo)*.85);c*=1.-uOut;o=vec4(c,1);}`};
let cu;const go=n=>{cu=pr[n];gl.useProgram(cu.p)},L=n=>n in cu.u?cu.u[n]:cu.u[n]=gl.getUniformLocation(cu.p,n),f1=(n,v)=>gl.uniform1f(L(n),v),f2=(n,a,b)=>gl.uniform2f(L(n),a,b);
const tex1=m=>{let i=0;for(const n in m){const l=L(n);if(l==null)continue;gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,m[n]);gl.uniform1i(l,i++)}gl.activeTexture(gl.TEXTURE15)},to=t=>{gl.bindFramebuffer(gl.FRAMEBUFFER,t.b);gl.viewport(0,0,t.w,t.h);gl.drawArrays(gl.TRIANGLES,0,3)};
const wipe=t=>{gl.bindFramebuffer(gl.FRAMEBUFFER,t.b);gl.clearColor(0,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT)};
const LET={F:['###########','.###.....##','.###......#','.###...#...','.###..##...','.#######...','.###..##...','.###...#...','.###.......','.###.......','.###.......','.###.......','######.....'],I:['#####',...Array(11).fill('.###.'),'#####'],R:['#########..','.###...###.','.###....###','.###....###','.###...###.','.#######...','.###.###...','.###..###..','.###..###..','.###...###.','.###...###.','.###....###','#####....##'],E:['###########','.###.....##','.###......#','.###...#...','.###..##...','.#######...','.###..##...','.###...#...','.###.......','.###......#','.###.....##','.###....###','###########'],L:['#####......',...Array(8).fill('.###.......'),'.###......#','.###.....##','.###....###','###########'],G:['...#####.#.','.###...###.','.###.....#.','###......#.','###........','###........','###...#####','###....###.','###....###.','###....###.','.###...###.','.###..####.','...####..#.'],H:['#####.#####',...Array(4).fill('.###...###.'),'.#########.',...Array(6).fill('.###...###.'),'#####.#####'],T:['###########','##..###..##','#...###...#',...Array(9).fill('....###....'),'..#######..']};
function make(){if(tx)return;paint();pr={};for(const n in SRC){const p=gl.createProgram();gl.attachShader(p,mk(gl.VERTEX_SHADER,`#version 300 es
void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(p,0,1);}`));gl.attachShader(p,mk(gl.FRAGMENT_SHADER,HEAD+SRC[n]));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(n+gl.getProgramInfoLog(p));pr[n]={p,u:{}}}
 tx={A:tex(),B:tex(),F:tex(),S:tex(),O:tex(),T:tex()};put(tx.A,TW,TH,A);put(tx.B,TW,TH,B);put(tx.F,TW,TH,FA);const t=new Uint8Array(128*16*4);let x=0;for(const c of'FIRELIGHT'){const g=LET[c];g.forEach((r,y)=>[...r].forEach((q,i)=>{if(q=='#')t[(y*128+x+i)*4]=255}));x+=g[0].length+2}put(tx.T,128,16,t);
 const h=()=>hfbo(GW,GH);tx.v=[h(),h()];tx.q=[h(),h()];tx.p=[h(),h()];tx.d=h();[...tx.v,...tx.q,...tx.p,tx.d].forEach(wipe)}
function fit(){const w=cv.width,h=cv.height,wide=w>h*1.05;k=Math.max(h/(TH-2),w/(TW-24),wide?h/192:w/156);const W2=Math.ceil(w/k)+2,H2=Math.ceil(h/k)+2;if(W2!=vw||H2!=vh){vw=W2;vh=H2;if(bufs)for(const b of Object.values(bufs).flat()){gl.deleteFramebuffer(b.b);gl.deleteTexture(b.t)}const q=(a,b)=>hfbo(Math.max(2,a|0),Math.max(2,b|0));bufs={s:[q(vw,vh),q(vw,vh)],a:[q(vw/2,vh/2),q(vw/2,vh/2)],b:[q(vw/5,vh/5),q(vw/5,vh/5)]};bufs.s.forEach(wipe);ov=new Uint8Array(vw*vh*4)}
 const px=wide?.635:.5,by=wide?35:Math.max(35,vh*.31);org=[clamp(FX-vw*px,0,TW-vw),clamp(GY+FZ+by-vh,0,TH-vh)].map(v=>v|0);return wide}
const dot1=(x,y,r,g,b,a)=>{x=(x-org[0])|0;y=(y-org[1])|0;if(x<0||y<0||x>=vw||y>=vh)return;const j=(y*vw+x)*4;ov[j]=r;ov[j+1]=g;ov[j+2]=b;ov[j+3]=Math.max(ov[j+3],a*255)};
const flies=[...Array(16)].map((_,i)=>({x:R(i,1,91)*TW,y:210+R(i,2,91)*90,s:R(i,3,91)*9}));
let fi=1,wind=0,lag=0,low=0;
function run1(t,dt){make();lag=lag*.97+dt*.03;if(lag>.028&&t-born>5&&low<2){low++;lag=0}const wide=fit();if(!born)born=t;const age=t-born,In=calm<1?1:Math.min(1,age/2.6),d=Math.min(dt,1/30)||1/60;gl.disable(gl.BLEND);
 wind=(N(t*.13,1,95)-.45)*1.5;logT=Math.max(0,logT-dt*.8);const fl=.86+.2*(N(t*6,2,96)-.5)*2*calm+.14*(N(t*15,3,96)-.5)*2*calm+logT*.5;fi+=(fl*Math.min(1,age/1.2+.15)-fi)*Math.min(1,dt*18);
 // fluid
 const{v,q,p}=tx,sw=a=>a.reverse();go('adv');f1('uD',d);tex1({uV:v[0].t,uQ:v[0].t});gl.uniform4f(L('uK'),1,1,1,1);to(v[1]);sw(v);
 go('force');f1('uD',d);f1('uT',t);f1('uW',wind);gl.uniform4f(L('uP'),pt[0]-GX,pt[1]-GT,pt[2],pt[3]);tex1({uV:v[0].t,uQ:q[0].t});to(v[1]);sw(v);pt[2]*=.5;pt[3]*=.5;
 go('div');tex1({uV:v[0].t});to(tx.d);go('jac');for(let i=0;i<[16,10,6][low];i++){tex1({uP:p[0].t,uDv:tx.d.t});to(p[1]);sw(p)}go('grad');tex1({uV:v[0].t,uP:p[0].t});to(v[1]);sw(v);
 go('adv');f1('uD',d);tex1({uV:v[0].t,uQ:q[0].t});gl.uniform4f(L('uK'),1,1,1,1);to(q[1]);sw(q);go('src');f1('uD',d);f1('uT',t);f1('uB',logT);tex1({uQ:q[0].t});to(q[1]);sw(q);
 // sparks and fireflies
 ov.fill(0);if(emb.length<90&&Math.random()<dt*(7+logT*160))emb.push({x:FX+rnd(-7,7),y:GY+FZ-rnd(4,14),vx:rnd(-9,9),vy:-rnd(26,60),a:0,l:rnd(1.2,3.6),s:rnd(0,99)});
 emb=emb.filter(e=>{e.a+=dt;if(e.a>e.l)return false;e.vx+=((N(e.x*.04,e.y*.04+t*.4,97)-.5)*120+wind*14-e.vx*.8)*dt;e.vy+=((N(e.x*.04+9,e.y*.04-t*.4,98)-.55)*70-e.vy*.35)*dt;e.x+=e.vx*dt;e.y+=e.vy*dt;const f=1-e.a/e.l,tw=.6+.4*Math.sin(t*14+e.s);dot1(e.x,e.y,255,90+f*120,20+f*50,f*tw);return true});
 for(const f of flies){const x=f.x+Math.sin(t*.23+f.s)*22+Math.sin(t*.7+f.s*3)*6,y=f.y+Math.sin(t*.31+f.s*2)*9,b=Math.max(0,Math.sin(t*1.1+f.s*5));if(Math.hypot(x-FX,y-GY-FZ)>52)dot1(x,y,150,235,90,b*b*.5)}
 for(let i=0;i<3;i++){const a=t*(3+i)+i*2;dot1(FX+8+Math.sin(a)*6+Math.sin(a*2.3)*3,GY+10-29+Math.cos(a*1.3)*5,240,220,180,.35)}
 put(tx.O,vw,vh,ov);
 if(!shot&&Math.random()<dt*.09)shot={x:org[0]+rnd(.2,.9)*vw,y:org[1]+rnd(4,vh*.2),a:0};if(shot){shot.a+=dt;shot.x+=190*dt;shot.y+=80*dt;if(shot.a>.8)shot=null}
 if(!passer&&Math.random()<dt*.22){const w=any([[-92,-46,8],[2,52,8],[-60,-32,42],[16,46,42]]),r=Math.random()<.5;passer={x:FX+(r?w[0]:w[1]),e:FX+(r?w[1]:w[0]),y:w[2],d:r?1:-1}}if(passer){passer.x+=passer.d*13*dt;if((passer.x-passer.e)*passer.d>0)passer=null}
 aim[0]+=(look2[0]-aim[0])*Math.min(1,dt*3);
 const s=bufs.s,L0=[];for(let i=0;i<3;i++)L0.push(FX+(N(t*7,i,99)-.5)*9*calm+(i-1)*2.2,9+i*2+(N(t*8,i+4,99)-.5)*6*calm+logT*5,FZ+(N(t*6,i+8,99)-.5)*4*calm,1);
 go('scene');tex1({uA:tx.A,uB:tx.B,uFa:tx.F,uS:tx.S,uQ:q[0].t,uPv:s[0].t,uOv:tx.O});f2('uO',...org);f2('uVs',vw,vh);f2('uMo',...(wide?[FX+Math.min(116,vw*.3),136]:[FX+vw*.27,Math.max(org[1]+66,96)]));f1('uT',t%3000);f1('uFi',fi);f1('uW',wind);f1('uWarm',Math.min(1,Math.max(0,age-.3)));gl.uniform4fv(L('uL'),L0);gl.uniform1i(L('uZ'),rich?[12,7,4][low]:3);
 const br=o=>Math.sin(t*1.5+o)>.55?1:0;gl.uniform4fv(L('uC'),[FX-28,br(0),26,0,FX+28,br(2),26,1,FX+27,0,50,2+(Math.sin(t*1.7)>.1?1:0)]);gl.uniform4f(L('uPs'),passer?passer.x:0,passer?passer.y:0,passer?passer.d:1,passer?1:0);gl.uniform4f(L('uSh'),shot?shot.x:0,shot?shot.y:0,0,shot?Math.sin(shot.a/.8*3.14):0);gl.uniform4f(L('uLa'),FX+8,24,14,1*(.9+.1*Math.sin(t*8)));to(s[1]);sw(s);
 go('blur');const bl=(a,b,x,y,th)=>{tex1({uI:a.t});f2('uR',b.w,b.h);f2('uDi',x,y);f1('uTh',th);to(b)};bl(s[0],bufs.a[0],1,0,.55);bl(bufs.a[0],bufs.a[1],0,1,0);bl(bufs.a[1],bufs.b[0],1,0,0);bl(bufs.b[0],bufs.b[1],0,1,0);
 go('fin');tex1({uI:s[0].t,uB1:bufs.a[1].t,uB2:bufs.b[1].t,uQ:q[0].t,uTi:tx.T,uFo:T.uFont});const w=cv.width,h=cv.height,css=w/cv.clientWidth;let ts,tp;if(wide){ts=Math.max(1,Math.round(w*.36/104));tp=[w*.045+(parseFloat(getComputedStyle($('ttl')).left)-14||0)*css,h*.13]}else{ts=Math.max(1,Math.floor(w*.86/104));tp=[(w-ts*104)/2,h*.11]}
 let zo=0,ou=0;if(going){going.t=t-(going.s??=t);const f=Math.min(1,going.t/(calm<1?.3:1.25));zo=calm<1?0:f*f*f;ou=calm<1?f:Math.max(0,(f-.8)*5)}
 f2('uR',w,h);f2('uVs',vw,vh);f2('uO',...org);f1('uSc',k);f1('uT',t%3000);f1('uIn',In);f1('uOut',ou);f1('uFi',fi);f1('uZo',zo);f1('uTs',ts);f2('uTp',tp[0]|0,tp[1]|0);gl.uniform1i(L('uMd'),mode);gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,w,h);gl.drawArrays(gl.TRIANGLES,0,3);
 night(dt,t);if(ou>.999){const f=going.f;going=null;close();f()}}
// crickets, an owl a long way off, and the fire spitting
function night(dt,t){if(!AC||!snd||AC.state!='running')return;chirp-=dt;if(chirp<0){chirp=rnd(.5,1.6);const f=rnd(4100,4700);for(let i=0;i<3;i++)tone(f,f,.035,.0035,null,i*.06,'sine',.004)}if(Math.random()<dt*.03)for(const[o,l]of[[0,.35],[.5,.18],[.72,.5]])tone(392,370,l,.012,null,o,'sine',.06);if(Math.random()<dt*2.6)tone(rnd(900,2600),200,.025,rnd(.004,.02),null,0,'square',.001)}
const world=e=>{const r=cv.getBoundingClientRect(),c=cv.width/r.width/k;return[(e.clientX-r.left)*c+org[0],(e.clientY-r.top)*c+org[1]]};
cv.addEventListener('pointerdown',e=>{if(!on)return;e.stopImmediatePropagation();audio();const[x,y]=world(e);tap=[x,y];if(Math.hypot(x-FX,(y-(GY+FZ-16))*.7)<17){logT=1;pt=[FX,GY+FZ-8,rnd(-30,30),-150];sfx('hit');for(let i=0;i<46;i++)emb.push({x:FX+rnd(-8,8),y:GY+FZ-rnd(3,16),vx:rnd(-46,46),vy:-rnd(30,120),a:0,l:rnd(.8,3),s:rnd(0,99)});return}
 for(const s of seats)if(s.c&&Math.abs(x-s.x-FX)<13&&Math.abs(y-(GY+s.z-13))<17){const l=HELLO[s.c]||['“Evening.”'];s.n=((s.n??-1)+1)%l.length;$('tsay').textContent=l[s.n];clearTimeout(s.h);s.h=setTimeout(()=>$('tsay').textContent='',4200)}},true);
cv.addEventListener('pointermove',e=>{if(!on)return;e.stopImmediatePropagation();const[x,y]=world(e);if(tap){pt=[x,y,clamp((x-tap[0])*14,-160,160),clamp((y-tap[1])*14,-160,160)];tap=[x,y]}},true);
for(const n of['pointerup','pointercancel'])cv.addEventListener(n,e=>{if(on){tap=null;e.stopImmediatePropagation()}},true);
function open(){run=null;shut();on=true;born=0;going=null;gather();document.body.classList.add('title');$('tm').hidden=false;$('topt').hidden=true;$('tmain').hidden=false;menuOpen(false);size()}
function close(){on=false;$('tm').hidden=true;document.body.classList.remove('title');fresh=1;size()}
const leave=f=>{if(going)return;audio();sfx('whoosh');going={t:0,f};$('tm').hidden=true};
return{open,close,frame:run1,leave,get on(){return on},gather}})();
// buttons
const askNew=()=>{const s=saved();if(s)panel(`<h2>Start over?</h2><p>${CLS[s.cls||'mage'].n}’s run on round ${s.pick?s.n+1:s.n} will be gone.</p><div class="row"><button data-i="x">Keep it</button><button data-i="tnew">Start over</button></div>`);else Title.leave(newRun)};
$('tnew').onclick=askNew;$('tgo').onclick=()=>{const s=saved();if(s)Title.leave(()=>beginRun(s))};
let shaky=read1('shake')??1;
const optRow=()=>[['snd','Sound',snd?'On':'Off'],['art','Art',mode?'All letters':'Pixels and letters'],['rich','Lighting',rich?'Full':'Simple'],['shk','Screen shake',shaky?'On':'Off'],['bodies','Characters',SHOW.bodies?'New':'Old'],['motion','Movement',['Stiff','Cartoony','Heavy','Heavy + ragdoll'][SHOW.motion]],['fire','Fire',SHOW.fire?'Rolling':'Simple'],...(Track.HERE?[['share','Save my fights',Track.on()?'On':'Off']]:[]),...(document.documentElement.requestFullscreen?[['full','Full screen',document.fullscreenElement?'On':'Off']]:[])];
function options(){$('tmain').hidden=true;$('topt').hidden=false;$('topt').innerHTML=optRow().map(([i,n,v])=>`<button data-o="${i}"><span>${n}</span><i>${v}</i></button>`).join('')+'<button data-o="back">Back</button>'}
$('tset').onclick=options;$('topt').onclick=async e=>{const b=e.target.closest('button');if(!b)return;const o=b.dataset.o;if(o=='back'){$('topt').hidden=true;$('tmain').hidden=false;return}if(o=='snd')$('snd').click();if(o=='art'){mode^=1;ui()}if(o=='rich')$('rch').click();if(o=='fire'){SHOW.fire=SHOW.bend=SHOW.shim=SHOW.fire?0:1;keep1('show2',SHOW)}if(o=='bodies'||o=='motion'){SHOW[o]=o=='bodies'?SHOW.bodies?0:1:(SHOW.motion+1)%4;keep1('show2',SHOW);for(const k in faces)delete faces[k]}if(o=='share')Track.flip();if(o=='shk'){shaky^=1;keep1('shake',shaky)}if(o=='full')try{await(document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen())}catch{}keep1('opts',{snd,mode,rich});options()};
$('home').onclick=()=>{Title.open()};
