// Generate the original panorama used behind the power lines. Run with node and sharp.
const sharp = require('sharp');
const W=2048, H=1152, water=965, pixels=Buffer.alloc(W*H*3);
let seed=17291;
function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
const field=Float32Array.from({length:65536},()=>rand());
const smooth=t=>t*t*(3-2*t), mix=(a,b,t)=>a+(b-a)*t, clamp=v=>Math.max(0,Math.min(1,v));
function noise(x,y){
  const i=Math.floor(x),j=Math.floor(y),u=smooth(x-i),v=smooth(y-j);
  const a=(j&255)*256,b=((j+1)&255)*256,l=i&255,r=(i+1)&255;
  return mix(mix(field[a+l],field[a+r],u),mix(field[b+l],field[b+r],u),v);
}
function fbm(x,y){
  let n=0,a=.52;
  for(let i=0;i<7;i++){n+=a*noise(x,y);[x,y]=[x*1.78+y*.98,y*1.78-x*.98];a*=.49}
  return n;
}
const stops=[[0,2,7,26],[.27,7,28,77],[.52,21,66,139],[.73,75,115,187],[.90,198,135,149],[1,255,183,102]];
function set(x,y,c,a=1){
 if(x<0||x>=W||y<0||y>=H)return;
 let k=3*(x+y*W);for(let i=0;i<3;i++)pixels[k+i]=Math.round(255*clamp(mix(pixels[k+i],c[i],a)/255));
}
function glow(x,y,r,c,power,squash=1){
 for(let j=Math.max(0,Math.floor(y-r*squash));j<=Math.min(H-1,y+r*squash);j++){
  for(let i=Math.max(0,Math.floor(x-r));i<=Math.min(W-1,x+r);i++){
   const d=((i-x)**2+((j-y)/squash)**2)/(r*r);
   if(d>=1)continue;
   let k=3*(i+j*W),a=(1-d)**3*power;
   for(let b=0;b<3;b++)pixels[k+b]=Math.min(255,pixels[k+b]+c[b]*a);
  }
 }
}
for(let y=0;y<water;y++){
 const v=y/water,k=stops.findIndex(s=>s[0]>v),a=stops[k-1],b=stops[k];
 const sky=[1,2,3].map(i=>mix(a[i],b[i],(v-a[0])/(b[0]-a[0])));
 for(let x=0;x<W;x++){
  const u=x/W,d=1/(1.26-v),xx=(u-.5)*d*4,yy=d*2.55;
  const n=fbm(xx+noise(xx,yy)*.54,yy+12), cloud=smooth(clamp((n-.42)*3.6));
  const light=Math.exp(-((u-.82)**2*17+(v-.93)**2*8));
  const rim=Math.exp(-((n-.46)**2)*350)*v*v,grain=rand()*3-1.5;
  set(x,y,sky.map((c,i)=>mix(c+[65,20,-12][i]*light,[7,17,44][i]+v*[28,38,45][i],cloud*.82)
   +rim*[30,19,7][i]+grain));
 }
}
for(let j=0;j<700;j++){
 const x=rand()*W,y=rand()*H*.58;
 glow(x,y,.6+rand()*1.5,[170,209,255],rand()*.86);
}
const gold=[255,171,73],cool=[99,170,255],white=[244,243,213];
glow(1660,852,405,gold,.48,.6);
for(let i=0;i<3;i++){
 for(let x=0;x<W;x++){
  const h=Math.round(884+i*39-100*fbm(x/250,25*i)-rand()*4);
  for(let y=h;y<water;y++)set(x,y,[[51,57,102],[25,41,80],[8,20,51]][i],.68+i*.13);
 }
}
function rect(x,y,w,h,c){for(let j=0;j<h;j++)for(let i=0;i<w;i++)set(x+i,y+j,c)}
const lamps=[];
for(let z=0;z<3;z++){
 let x=0;
 while(x<W){
  const w=6+Math.floor(rand()*(17+z*8)),h=9+Math.floor((rand()**3)*107+rand()*27)+(rand()<.04?69:0);
  const bottom=883+40*z,top=bottom-h,shade=rand()*7;
  const wall=[23-10*z+shade,41-15*z+shade,76-24*z+shade];
  rect(x,top,w,h,wall);rect(x,top,Math.round(w*.26),h,wall.map(c=>c*.67));
  rect(x+2,top-4,Math.floor(w*.55),4,wall);
  if(h>98){
   rect(x+4,top-17,1,17,wall);
   glow(x+4,top-17,4,[255,39,12],.32);set(x+4,top-17,[255,71,44]);
  }
  const tint=rand()>.56?gold:cool;
  for(let j=top+3;j<bottom;j+=4+z)for(let i=x+2;i<x+w-2;i+=4){
   if(rand()<.46)continue;
   const col=rand()>.82?white:tint;
   const bright=rand()**2*.93+.04;
   set(i,j,col,bright);set(i+1,j,col,bright*.78);
   if(bright>.64)glow(i,j,5,col,.14);
  }
  x+=w+Math.floor(rand()*7);
 }
}
for(let i=0;i<1250;i++){
 const x=Math.floor(rand()*W),y=961-Math.floor(rand()**3*48);
 const c=rand()>.3?gold:cool;
 glow(x,y,3+rand()*14,c,.24,.5);set(x,y,white);
 if(i%3===0)lamps.push([x,c,rand()]);
}
for(let y=water;y<H;y++)for(let x=0;x<W;x++){
 const v=(y-water)/(H-water);
 const j=Math.round(y-water+rand()*17),i=Math.round(x+(1+v*8)*(noise(x/31,y*2)-.5)*7);
 const off=3*((water-1-j)*W+Math.max(0,Math.min(W-1,i)));
 set(x,y,[0,1,2].map(k=>[3,13,30][k]+pixels[off+k]*(.6-.41*v)));
}
for(const [x,c,b] of lamps){
 for(let y=water;y<H;y++){
  const v=(y-water)/(H-water);
  if(rand()<.46)continue;
  glow(x+(rand()-.5)*(8+v*26),y,2+v*7,c,b*(1-v)*.46,.19);
 }
}
sharp(pixels,{raw:{width:W,height:H,channels:3}}).webp({quality:88}).toFile('dist/assets/crepuscule.webp');
