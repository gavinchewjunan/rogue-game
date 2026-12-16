import type { Cast } from "../game/fishing";

const tau=Math.PI*2, sin=Math.sin, cos=Math.cos;
const clamp=(n:number)=>Math.max(0,Math.min(1,n));
const ease=(x:number)=>clamp(x)**2*(3-2*clamp(x));
const noise=(i:number)=>Math.abs(sin(i*125.87)*4781)%1;
const skies=[
  ["#354778","#fa9888","#ffe6ae","#568ca2","#112b49"],
  ["#2671a9","#70cdd7","#fff2c6","#3897a8","#102e4b"],
  ["#392958","#d96172","#ffbf7b","#845872","#141c3c"],
  ["#0d1239","#404984","#97b2d0","#324777","#080f2d"]
];
type Brush=CanvasRenderingContext2D;
function tools(c:Brush){
  function dot(x:number,y:number,r:number,h:number,color:string){
    c.fillStyle=color;c.beginPath();c.ellipse(x,y,r,h,0,0,tau);c.fill();
  }
  function shape(color:string,...xy:number[]){
    c.beginPath();c.moveTo(xy[0],xy[1]);
    for(let i=2;i<xy.length;i+=2)c.lineTo(xy[i],xy[i+1]);
    c.closePath();c.fillStyle=color;c.fill();
  }
  function bar(x:number,y:number,w:number,h:number,color:string){
    c.fillStyle=color;c.fillRect(x,y,w,h);
  }
  function glow(x:number,y:number,r:number,color:string){
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,color);g.addColorStop(1,"transparent");c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);
  }
  return {dot,shape,bar,glow};
}
// Paint the distant bank once per weather change.
export function bank(c:Brush,phase:number,rain:boolean){
  const {dot,shape,bar,glow}=tools(c),s=skies[phase]!,night=phase===3;
  const g=c.createLinearGradient(0,0,0,450);
  [0,.29,.45,.46,1].forEach((v,i)=>g.addColorStop(v,s[i]!));
  c.fillStyle=g;c.fillRect(0,0,800,450);
  if(night)for(let i=1;i<170;i++)dot(800*noise(i),168*noise(i+300),noise(i+5),.8,"#fffadebf");
  glow(486,109,148,night?"#bbdfff99":"#ffe08cdc");
  dot(486,109,32,32,night?"#e4f6ff":"#fff3bf");
  for(let i=0;i<46;i++)bar(840*noise(i)-60,20+noise(i+22)*120,16+noise(i+4)*127,1+noise(i+3)*4,"#ffe7da29");
  for(let j=0;j<3;j++){
    const col=["#52517c77","#33456b99","#1d3353ce"][j]!;
    for(let x=0;x<=800;x+=4){
      const y=103+j*32+sin(x/74+j)*20+sin(x/23)*8+noise(x)*5+55*Math.exp(-(((x-480)/110)**2));
      if(y<205)bar(x,y,4,205-y,col);
    }
  }
  for(let i=0;i<97;i++){
    const x=noise(i+10)*800;
    if(x>275&&x<602)continue;
    const h=(28+noise(i)*65)*(1-.55*sin(x/800*Math.PI));
    for(let j=0;j<4;j++)shape("#152c47",x,207-h+j*h*.18,x-h*(.12+.03*j),207-h*.56+j*h*.18,x+h*(.12+.03*j),207-h*.56+j*h*.18);
  }
  // Copper roofs, windows and beacon.
  for(let i=0;i<12;i++){
    const x=i<6?i*39:618+(i-6)*38,y=161+noise(i+51)*26;
    bar(x,y,45,211-y,"#2a253b");bar(x+27,y,17,211-y,"#533644");
    shape("#171b33",x-5,y,x+9,y-19,x+32,y-19,x+50,y);
    shape("#a85e55",x+18,y,x+32,y-19,x+46,y);
    for(let j=0;j<4;j++)bar(x+6+j*9,y+6,4,7,j%3?"#f8b25b":"#a35046");
  }
  shape("#dca274",643,197,655,92,675,92,691,197);
  shape("#644052",665,94,675,94,691,197,672,197);
  for(let j=0;j<3;j++)bar(659,114+j*23,5,10,"#3c283b");
  bar(646,90,38,6,"#221e35");bar(651,69,28,21,"#2d2333");
  for(let j=0;j<3;j++)bar(654+8*j,72,6,15,"#fff2ae");
  shape("#432636",644,69,665,49,686,69);bar(664,39,2,15,"#291c37");
  glow(665,79,53,"#ffc453c9");
  shape("#101d34",0,187,148,195,286,211,128,223,0,243);
  shape("#101b32",800,180,666,190,575,209,800,239);
  for(let j=0;j<17;j++){
    const x=j<9?12+j*27:606+(j-9)*27,y=202+noise(j)*9;
    glow(x,y,13,"#ffa74f9c");dot(x,y,2,2,"#ffda80");
  }
  if(rain)bar(0,0,800,450,"#14284159");
}

export function paintRiver(c:Brush,sky:HTMLCanvasElement,t:number,a:Cast|null,age:number,held:boolean,rain:boolean,night:boolean,fx:boolean){
  const {dot,shape,bar,glow}=tools(c),phase=a?.phase;
  const flight=phase==="cast",bite=phase==="bite",fight=phase==="fight",won=phase==="land",hook=phase==="hook";
  const tension=(a?.tension??50)/100,progress=clamp((a?.progress??0)/100);
  const jump=won?ease(age/.84):0;
  c.save();c.drawImage(sky,0,0,800,450);
  const beam=sin(t*.48);
  shape("#ffe4a21b",665,78,665+beam*440,49,665+beam*440,112);
  for(let i=1;i<(fx?720:220);i++){
    const x=800*noise(i)+sin(t+i)*5,y=211+noise(i+147)*231;
    const light=Math.abs(x-486)<12+(y-200)*.28*noise(i+5);
    bar(x,y,2+(y-190)*.09*noise(i+41),1.3,light?(night?"#b5e6ff70":"#ffe2a874"):i%3?"#abd9f023":"#080e292a");
  }
  for(let i=0;i<100;i++){
    const j=i%3,x=[665,128,208][j]!+sin(i*9+t)*17,y=222+noise(i)*104;
    bar(x,y,2+noise(i+17)*13,1.6,"#ffb35b66");
  }
  for(let i=0;i<4;i++){
    const x=290+i*24+((t*8)%380),y=85+i%2*14+sin(i+t)*4;
    const flap=sin(t*4+i)*4;
    shape("#23243a",x-7,y-flap,x,y,x+7,y-flap,x,y+2);
  }
  function ring(x:number,y:number,q:number,r:number){
    if(q<0||q>1)return;
    c.globalAlpha=(1-q)*.86;c.strokeStyle="#c0fbff";c.lineWidth=1.4;
    c.beginPath();c.ellipse(x,y,2+r*q,1+r*q*.24,0,0,tau);c.stroke();c.globalAlpha=1;
  }
  if(rain)for(let i=0;i<(fx?105:28);i++){
    const x=(noise(i)*800+800-t*74%800)%800,y=(noise(i+26)*450+t*460)%450;
    shape("#bde1f559",x,y,x-3,y+18,x-2,y+18);
    if(i%3===0)ring(noise(i)*800,230+noise(i+19)*185,(t*1.6+i*.37)%1,12);
  }
  // Near pier with timber grain, brass fittings and mooring rope.
  for(let i=0;i<5;i++){
    const y=373+i*21;
    shape("#21182b",0,y,170+i*55,y,226+i*55,y+21,0,y+21);
    shape("#674045",0,y,168+i*55,y,217+i*55,y+18,0,y+18);
    bar(0,y,168+i*55,2,"#bb7758");
    for(let j=0;j<9;j++)bar(noise(i*9+j)*(140+i*52),y+4+noise(j)*12,15,1,"#412536");
  }
  bar(26,312,50,82,"#2c2031");bar(58,313,16,80,"#684041");
  dot(51,312,25,8,"#a96648");dot(51,312,19,6,"#674043");
  for(let i=0;i<4;i++)bar(21,328+i*6,60,5,"#ca8c56");
  const flick=flight?ease((age-.21)/.26):1,air=flight?ease((age-.34)/.71):1;
  const lift=flight?ease(age/.22)*(1-flick):0;
  const tug=hook?ease(age/.21):fight?1-ease(age/.4):0;
  const x=181-92*lift+36*(flight?flick*(1-air):0)-32*tug+sin(t*2)*2;
  const y=351-46*lift-45*tug-45*jump+sin(t*2.2)*3;
  const angle=-.78-lift*.97+(flight?.34*flick*(1-air):0)-tug*.34-(fight&&held?.17:0)-jump*.43;
  const bend=(fight?tension*97+sin(t*15)*4:bite?74:hook?80:28)+lift*37;
  const tx=x+320*cos(angle),ty=y+320*sin(angle)+bend;
  const wet=phase==="wait"||bite||hook||fight;
  const target=538-(fight||won?progress*173:0)+(fight?sin(t*3)*18:sin(t)*5);
  const bx=flight?tx+(target-tx)*air-48*lift+31*sin(air*Math.PI):wet||won?target+jump*36:tx+9*sin(t*1.6);
  const by=flight?ty+(1-air)*77+(276-ty)*air-149*sin(air*Math.PI):
    wet||won?275+sin(t*4)*3+(bite?19:0)+progress*36-jump*150-93*sin(jump*Math.PI):ty+77;
  if(wet||won){
    const fy=won?310:by;
    for(let i=0;i<3;i++)ring(bx,fy,(t*1.05+i/3)%1,fight?68:39);
    if(!won){
      c.save();c.translate(bx+(phase==="wait"?Math.min(128,a!.timer*98):12*sin(t*6)),fy+9);
      c.scale(1,.39);c.fillStyle="#07172a83";dot(0,0,32,12,"#07172a83");
      shape("#07172a83",24,0,48,-13+sin(t*9)*7,48,13+sin(t*9)*7);c.restore();
    }
    if(!fight||a!.force>15){
      const q=fight?age%.53:age;
      ring(bx,fy,q,92);
      if(q<.62)for(let i=0;i<(fx?21:7);i++){
        const dy=q*(130+noise(i)*172)-500*q*q;
        if(dy>0)dot(bx+sin(i*4)*q*158,fy-dy,1.8,3,"#d1fbffcf");
      }
    }
  }
  // Quadratic flex increases toward the tip. Loose line bows between guides and float.
  c.lineCap="round";
  c.beginPath();c.moveTo(tx,ty);c.quadraticCurveTo((tx+bx)/2,(ty+by)/2+(fight?8:flight?22:40),bx,by);
  c.strokeStyle="#f8f5d9cf";c.lineWidth=1.5;c.stroke();
  for(const [width,col] of [[8,"#1b1226"],[4,"#ad633c"],[1.5,"#ffd18b"]] as const){
    c.strokeStyle=col;c.lineWidth=width;c.beginPath();c.moveTo(x,y);
    c.quadraticCurveTo(x+160*cos(angle),y+160*sin(angle)-width*.2,tx,ty);c.stroke();
  }
  for(let i=1;i<=5;i++){
    const u=i/5;dot(x+320*cos(angle)*u,y+320*sin(angle)*u+bend*u*u,5,5,"#251f33");
    dot(x+320*cos(angle)*u,y+320*sin(angle)*u+bend*u*u,3,3,"#f3b85e");
  }
  if(!won){
    glow(bx,by,24,bite?"#ff6544":"#ffb94a50");
    bar(bx-1,by-25,2,25,"#ffce6b");dot(bx,by-8,6,11,"#ff583d");dot(bx,by-4,6,5,"#fff1bd");
    if(bite){
      const yy=by-71+sin(age*17)*5;
      glow(bx,yy,44,"#ff743cc9");dot(bx,yy,22,22,"#ffcc63");
      c.font="bold 32px sans-serif";c.textAlign="center";c.fillStyle="#47212b";c.fillText("!",bx,yy+11);
    }
  }else{
    c.save();c.translate(bx,by);c.rotate(.28*sin(t*9)+jump*1.5);
    const color=["#96d9ea","#65e9b6","#9da0ff","#f8ad50","#ff7198","#c789ff"][a!.rank]!;
    const scale=.7+.12*a!.rank;c.scale(scale,scale);
    glow(0,0,92,color+"a6");shape(color,24,0,63,-21,54,0,63,23);
    shape(color,-14,-12,14,-32,24,-9);dot(0,0,41,21,color);dot(-4,7,34,12,"#fff0beab");
    for(let i=0;i<4;i++)shape("#12244270",-9+i*10,-17,-2+i*10,-16,-4+i*10,4);
    dot(-25,-5,6,6,"#141828");dot(-27,-7,2,2,"white");c.restore();
  }
  // Forearm, stitched cuff, leather wrap, reel, fingers and thumb.
  c.save();c.translate(x,y);c.rotate(angle+.8);
  shape("#0a1327",-326,220,-46,1,-4,37,-225,319);
  shape("#244662",-317,222,-50,8,-24,28,-275,264);
  shape("#438891",-315,216,-48,5,-42,12,-302,227);
  shape("#bd783d",-70,21,-46,-3,1,47,-25,73);
  shape("#f7c570",-60,12,-51,3,-5,53,-14,61);
  c.strokeStyle="#231b29";c.lineWidth=21;c.beginPath();c.moveTo(-53,57);c.lineTo(42,-44);c.stroke();
  c.strokeStyle="#995739";c.lineWidth=12;c.stroke();
  dot(45,8,24,24,"#171729");dot(45,8,19,19,"#ca8744");dot(45,8,15,15,"#243850");
  const spin=fight&&held?t*12:.4;
  dot(45+cos(spin)*14,8+sin(spin)*14,6,6,"#ffe1a2");
  shape("#8e493b",-44,7,-25,-20,4,-23,20,17,-11,42,-27,34);
  for(let i=0;i<4;i++){
    dot(19-i*9,-9+i*10,11,12,"#a55039");dot(18-i*9,-12+i*10,10,10,"#efaa68");
    dot(20-i*9,-16+i*10,6,3,"#ffda97");
  }
  c.rotate(-.75);dot(-8,-19,29,12,"#bf6443");dot(-7,-22,27,10,"#f4b678");dot(10,-24,8,5,"#ffe2b0");
  c.restore();c.restore();
}
