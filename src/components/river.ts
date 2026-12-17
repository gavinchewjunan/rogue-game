import {astralHands,astralFrame,reelFrame,flourish,hands,lineMeter,pose,type Rig} from "./angler";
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
export type PierArt={astral?:CanvasImageSource;grips?:CanvasImageSource;lure?:CanvasImageSource;shore?:CanvasImageSource;fish?:CanvasImageSource};
export function bank(c:Brush,phase:number,rain:boolean,art:PierArt={}){
  if(art.shore){
    c.save();c.drawImage(art.shore,0,0,800,450);
    const tint=c.createLinearGradient(0,0,0,450);
    tint.addColorStop(0,["#ffac8855","#fff3b20a","#ed646591","#080837be"][phase]!);
    tint.addColorStop(.52,["#faac8033","#24709809","#fa884059","#151644a6"][phase]!);
    tint.addColorStop(1,["#19305987","#0034556b","#3013548a","#0a1232cc"][phase]!);
    c.fillStyle=tint;c.fillRect(0,0,800,450);
    if(rain){c.fillStyle="#16264d55";c.fillRect(0,0,800,450)}
    const {glow,dot}=tools(c);
    if(phase!==1){
      c.globalCompositeOperation="lighter";
      for(const x of [33,62,94,137,172,205,229,258,285,328,531,563,592,612,639,675,709,735,771]){
        const y=x>310&&x<590?160:147+sin(x)*9;
        glow(x,y,phase===3?25:15,"#ff9d3e99");dot(x,y,1.4,2,"#fff796");
      }
    }
    c.restore();return;
  }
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

export function paintRiver(c:Brush,sky:HTMLCanvasElement,t:number,a:Cast|null,age:number,held:boolean,rain:boolean,night:boolean,fx:boolean,art:PierArt,rig:Rig){
  const {dot,shape,bar,glow}=tools(c),phase=a?.phase;
  const flight=phase==="cast",bite=phase==="bite",fight=phase==="fight",won=phase==="land",hook=phase==="hook";
  const tension=(a?.tension??50)/100,progress=clamp((a?.progress??0)/100);
  const jump=won?ease(age/.84):0;
  c.save();c.drawImage(sky,0,0,800,450);
  if(art.shore){
    // Offset individual reflection strips, leaving architecture and banks stationary.
    const scale=sky.width/800;
    if(fx)for(let y=192;y<450;y+=4){
      const left=y<216?330:y>355?105:5;
      const shift=(sin(y*.31+t*2)+sin(y*.12-t*1.4))*(.44+(y-192)*.005);
      c.drawImage(sky,left*scale,y*scale,(800-2*left)*scale,4*scale,left+shift,y,800-2*left,4);
    }
    for(let i=0;i<(fx?76:22);i++){
      const x=70+noise(i+5)*660,y=216+noise(i+400)*194;
      const sparkle=Math.max(0,sin(t*2.7+i*43))**12;
      if(sparkle<.08)continue;
      c.globalAlpha=sparkle*.9;
      bar(x-3,y,7,1.4,"#fffcd2");bar(x,y-3,1.3,7,"#fffcd2");
      if(fx)glow(x,y,10,"#c3ffffae");
    }
    c.globalAlpha=1;
    if(fx){
      for(let i=0;i<30;i++){
        const life=(t*.13+noise(i+8))%1;
        const x=(i%2?650:20)+noise(i)*155+sin(t*.8+i)*29-80*life;
        const y=life*(240+noise(i+38)*170);
        c.save();c.translate(x,y);c.rotate(t*1.8+i);c.globalAlpha=1-life**4;
        dot(0,0,1.1+2*Math.abs(sin(i+t*2)),4,i%3?"#ff95bc":"#ffe8e5");
        bar(-1,-2,1,4,"#ef6096");c.restore();
      }
      for(let i=0;i<22;i++){
        const q=(i*.31+t*1.7)%1;
        dot(450+sin(i*54)*12,148+q*31,1,2,"#e0ffff7a");
        dot(450+sin(i*3)*16,181-q*5,2,1,"#f3ffff98");
      }
    }
    if(night)for(let i=0;i<19;i++){
      const x=40+noise(i)*720+sin(t+i)*12,y=120+noise(i+35)*91+sin(t*.9+i)*7;
      glow(x,y,8+4*sin(t*3+i),"#f9e8549c");dot(x,y,1,1,"#fffca8");
    }
  }else{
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
  if(!art.shore){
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
  }
  const flick=flight?ease((age-.21)/.26):1,air=flight?ease((age-.34)/.71):1;
  const lift=flight?ease(age/.22)*(1-flick):0;
  const tug=hook?ease(age/.21):fight?1-ease(age/.4):0;
  const [shift,liftY,pitch]=pose(rig,t);
  const weight=fight?ease(age/.36):0;
  const [dx,dy,twist]=flourish(rig.hero,lift,flight?flick*(1-air):0,tug);
  const follow=flight?flick*(1-air):0;
  const mage=rig.hero==="wizard"?art.astral:undefined;
  const x=(mage?210:132)+dx+shift*weight-52*lift+12*follow-23*tug+sin(t*2)*2;
  const y=(mage?265:317)+dy+liftY*weight-29*lift-32*tug-33*jump+sin(t*2.2)*3;
  // A longer blank points out over the water. Only foreshorten during the
  // overhead cast, hook set and final lift, never when paying out line.
  const span=(mage?495:530)-227*lift-74*tug-98*jump;
  const bend=(fight?32+tension*109+sin(t*15)*4:bite?102:hook?90:30)+lift*34;
  const aim=-.545+twist-lift*.96+follow*.18-tug*.24+pitch*weight*.66-jump*.19;
  const angle=Math.max(-1.50,aim,-Math.asin(Math.min(1,(y+bend-21)/span)));
  const tx=x+span*cos(angle),ty=y+span*sin(angle)+bend;
  const wet=phase==="wait"||bite||hook||fight;
  const target=643-(fight||won?progress*204:0)+(fight?sin(t*3)*18:sin(t)*5);
  const bx=flight?tx+(target-tx)*air-27*lift+31*sin(air*Math.PI):wet||won?target+jump*36:tx+9*sin(t*1.6);
  const by=flight?ty+(1-air)*77+(276-ty)*air-122*sin(air*Math.PI):
    wet||won?275+sin(t*4)*3+(bite?19:0)+progress*36-jump*150-93*sin(jump*Math.PI):ty+77;
  if(wet||won){
    const fy=won?310:by;
    for(let i=0;i<3;i++)ring(bx,fy,(t*1.05+i/3)%1,fight?68:39);
    if(!won){
      c.save();c.translate(bx+(phase==="wait"?Math.min(138,32+a!.timer*75):12*sin(t*6)),fy+(phase==="wait"?34:9));
      c.rotate(.19*sin(t*5));c.scale(1,.5);
      if(art.fish&&a){
        c.globalAlpha=.38;
        c.drawImage(art.fish,a.id%4*256,Math.floor(a.id/4)*256,256,256,-41,-38,82+6*sin(t*8),76);
      }else{dot(0,0,32,12,"#07172a83");
      shape("#07172a83",24,0,48,-13+sin(t*9)*7,48,13+sin(t*9)*7);}c.restore();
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
  // Follow the local tangent of the flexing blank, including the guide eyes.
  const enamel=["#144969","#127059","#49328c","#472957","#e3bc76","#9c2632","#21569c","#753b95"][
    ["knight","archer","wizard","assassin","cleric","berserker","fatfish","hajimi"].indexOf(rig.hero)]??"#144969";
  const gold="#ffc367",ink="#211126",ice="#99ffff";
  function glint(px:number,py:number,size:number){
    if(!fx||size<.6)return;
    glow(px,py,size*2,"#6cfffba0");
    shape("#ffffe3",px-size,py,px-1,py-1,px,py-size*1.4,px+1,py-1,px+size,py,px+1,py+1,px,py+size*1.4,px-1,py+1);
  }
  function station(u:number){
    const theta=Math.atan2(span*sin(angle)+bend*2*u,span*cos(angle));
    return {px:x+span*cos(angle)*u,py:y+span*sin(angle)*u+bend*u*u,theta,w:8.1-6.5*u};
  }
  function strip(a:number,b:number,top:number,base:number,col:string){
    c.fillStyle=col;c.beginPath();
    for(const side of [top,base]){
      for(let j=0;j<=18;j++){
        const u=a+(b-a)*(side===top?j:18-j)/18;
        const {px,py,theta,w}=station(u);
        c.lineTo(px-sin(theta)*side*w,py+cos(theta)*side*w);
      }
    }
    c.closePath();c.fill();
  }
  strip(mage?0:.10,1,-1.2,1.2,ink);
  strip(mage?0:.10,1,-.94,.91,enamel);
  strip(mage?0:.10,1,.25,.88,"#071627a0");
  strip(mage?0:.10,1,-.7,-.5,"#ffdb8b");
  strip(mage?0:.10,1,-.39,-.16,"#dbfff59e");
  const guides=[.31,.465,.605,.73,.84,.93,1];
  for(const u of [.245,.26,.275,.36,.375,.39,.405,.42,.52,.535,.55,.66,.675]){
    const {px,py,theta,w}=station(u);
    c.save();c.translate(px,py);c.rotate(theta);
    shape("#4d2133",-4,-w,0,-w,5,w,1,w);
    shape("#e9b453",-3,-w,-1,-w,4,w,2,w);
    c.restore();
  }
  const eyes:{x:number;y:number}[]=[];
  for(const u of guides){
    const {px,py,theta,w}=station(u);
    const scale=.93-.37*u,off=w+7*scale;
    eyes.push({x:px-sin(theta)*off,y:py+cos(theta)*off});
    c.save();c.translate(px,py);c.rotate(theta);
    shape(ink,-9*scale,0,0,off+3,9*scale,0);
    shape(gold,-6*scale,1,0,off+1,6*scale,1);
    for(const [radius,width,col] of [[4.8,3.2,ink],[4.5,1.5,gold]] as const){
      c.beginPath();c.ellipse(0,off,radius*scale,radius*scale,0,0,tau);c.strokeStyle=col;c.lineWidth=width;c.stroke();
    }
    c.restore();
  }
  const end=eyes[eyes.length-1]!;
  // Silk pays out through the guides. Tight lines have much less sag.
  const floatY=by-(won?0:wet?14:17);
  const sag=won?4:fight?3+(1-tension)*22:hook?6:flight?18+sin(air*Math.PI)*18:wet?31:7;
  const cx=(end.x+bx)/2+(wet||won?0:sin(4*t)*9),cy=(end.y+floatY)/2+sag;
  const spool=mage?astralFrame(rig,angle):reelFrame(rig,angle);
  c.beginPath();c.moveTo(x+spool.lineX,y+spool.lineY);
  for(const eye of eyes)c.lineTo(eye.x,eye.y);
  c.quadraticCurveTo(cx,cy,bx,floatY);
  c.lineCap="round";c.lineJoin="round";
  const silk=c.createLinearGradient(end.x,end.y,bx,floatY);
  silk.addColorStop(0,"#ffecad");silk.addColorStop(.4,ice);silk.addColorStop(1,"#fffbd5");
  c.strokeStyle="#032839d9";c.lineWidth=3.25;c.stroke();
  c.strokeStyle=silk;c.lineWidth=1.55;c.stroke();
  if(fx){
    for(let i=0;i<3;i++){
      const u=(i/3+1+((t*.25-rig.turn/tau)%1))%1,v=1-u;
      glint(v*v*end.x+2*u*v*cx+u*u*bx,v*v*end.y+2*u*v*cy+u*u*floatY,
        (fight?3.5:2.8)*sin(u*Math.PI));
    }
  }
  const collar=.21;
  for(const u of [collar,...guides]){
    const {px,py,theta,w}=station(u),r=w+1.6;
    c.save();c.translate(px,py);c.rotate(theta);
    const len=u===collar?12:3+w*.7;
    bar(-len,-r-1,len*2,2*r+2,ink);
    bar(1-len,-r,2*len-2,2*r,"#914623");
    bar(1-len,-r,2*len-2,r*.85,gold);
    bar(1-len,1-r,2*len-2,1.4,"#fffcca");
    for(const dx of [2-len,len-3])bar(dx,-r,1.4,r*2,"#ffd676");
    if(u<.47){
      const d=u===collar?17:8;
      if(d>10){
        for(const side of [-1,1]){
          c.save();c.scale(1,side);
          shape(ink,-14,1,-13,-9,-2,-14,23,-16,11,-6,-3,-1);
          shape(gold,-12,0,-11,-8,-2,-12,20,-14,9,-6,-3,-1);
          shape("#a15823",-8,-4,1,-10,14,-12,7,-8);
          shape("#fff3b1",-9,-8,-3,-12,19,-14,-1,-10);
          c.restore();
        }
      }
      shape(ink,-d,0,0,-r-2,d,0,0,r+2);
      shape(gold,2-d,0,0,-r,d-2,0,0,r);
      shape("#075778",4-d,0,0,2-r,d-4,0,0,r-2);
      shape("#43e9ee",4-d,0,0,2-r,d-4,0,0,1);
      glint(-2,-2,5*Math.max(0,sin(t*3+u*12))**4);
    }
    c.restore();
  }
  if(!won){
    
    const scale=wet?.87:1.07;
    const tilt=flight?sin(Math.PI*air)*.9:(fight?.24*sin(t*9):.11*sin(t*3.8));
    const tailX=bx+sin(t*3.1)*(wet?8:14)-(flight?32*sin(air*Math.PI):0);
    const tailY=by+32+sin(t*4)*3;
    if(!fight&&!hook&&!bite&&art.lure){
      c.save();
      c.globalAlpha=wet?.79:1;
      c.beginPath();c.moveTo(bx,by);c.lineTo(tailX,tailY);
      c.strokeStyle="#123a4e";c.lineWidth=2.5;c.stroke();
      c.strokeStyle="#ffe4ae";c.lineWidth=1;c.stroke();
      c.translate(tailX,tailY);c.rotate(.23*sin(t*4.3)+tilt);
      const size=wet?51:68;
      // The eyelet stays fixed while the feathered tail flicks.
      for(let j=0;j<16;j++){
        const q=Math.max(0,(j-9)/6);
        const flutter=q*q*sin(t*10-q*2)*3;
        c.drawImage(art.lure,384+24*j,0,24,384,size*(j/16-.38),-size*.33+flutter,size/16+.32,size);
      }
      c.restore();
    }
    glow(bx,by-9,26,bite?"#ff6629bd":"#ffcb4b50");
    c.save();c.translate(bx,by);c.rotate(tilt);c.scale(scale,scale);
    if(art.lure){
      c.drawImage(art.lure,0,0,384,384,-27,-45,54,54);
      glint(-2,-19,3+2*sin(t*4));
    }else{
      dot(0,-10,10,15,ink);dot(0,-10,8,13,"#ef462c");bar(-7,-9,14,4,gold);
    }
    c.restore();
    if(wet){
      dot(bx,by+4,13,2,"#08294488");
      bar(bx-12,by+1,24,1.2,"#efffff");
      if(fx)for(let i=0;i<4;i++)bar(bx-6+sin(t*4+i)*3,by+5+i*3,12-i*2,1.5,i%2?"#ffb4679c":"#ff52498c");
    }
    if(bite){
      const yy=by-71+sin(age*17)*5;
      glow(bx,yy,44,"#ff743cc9");dot(bx,yy,22,22,"#ffcc63");
      c.font="bold 32px sans-serif";c.textAlign="center";c.fillStyle="#47212b";c.fillText("!",bx,yy+11);
    }
  }else{
    c.save();c.translate(bx,by);c.rotate(.28*sin(t*9)+jump*1.5);
    const color=["#96d9ea","#65e9b6","#9da0ff","#f8ad50","#ff7198","#c789ff"][a!.rank]!;
    const scale=.92+.11*a!.rank;c.scale(scale,scale);
    glow(0,0,105,color+"bb");
    if(art.fish&&a){
      if(fx)for(let i=0;i<16;i++){
        const q=(age*1.2+noise(i+9))%1;
        const r=36+q*62,dx=cos(i*2.4)*r,dy=sin(i*2.4)*r;
        c.globalAlpha=1-q;bar(dx-3,dy,7,1.5,"#fff2ad");bar(dx,dy-3,1.5,7,color);
      }
      c.globalAlpha=1;
      // The body lifts from the mouth while the tail continues to thrash.
      c.rotate(.19*sin(t*11));c.translate(27,0);
      for(let i=0;i<32;i++){
        const q=i/32;
        const wag=q*q*sin(t*16-q*6)*11;
        c.drawImage(art.fish,a.id%4*256+i*8,Math.floor(a.id/4)*256,8,256,-64+i*4,-64+wag,4.25,128);
      }
    }else{shape(color,24,0,63,-21,54,0,63,23);
    shape(color,-14,-12,14,-32,24,-9);dot(0,0,41,21,color);dot(-4,7,34,12,"#fff0beab");
    for(let i=0;i<4;i++)shape("#12244270",-9+i*10,-17,-2+i*10,-16,-4+i*10,4);
    dot(-25,-5,6,6,"#141828");dot(-27,-7,2,2,"white");}c.restore();
  }
  if(fight&&a)lineMeter(c,tx,ty,bx,by,a,rig.zh);
  if(mage||art.grips){
    const reach=hook?ease(age/.36):fight?1:won||phase==="lost"||phase==="snap"?1-ease(age/.34):0;
    if(mage)astralHands(c,rig,mage,x,y,angle,reach,hook?age>.045:reach>0);
    else if(art.grips)hands(c,rig,art.grips,x,y,angle,reach,t);
    c.restore();return;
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
