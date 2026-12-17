import type {ClassId} from "../game/dungeon";
import type {Cast} from "../game/fishing";

type Ctx=CanvasRenderingContext2D;
const {sin,cos,PI}=Math;
const tau=2*PI;
export type Rig={hero:ClassId;turn:number;speed:number;grip:number;zh:boolean};
export function rig(hero:ClassId,zh=false):Rig{return {hero,turn:-.55,speed:0,grip:0,zh}}
type Motion={cell:number;trim:string;rpm:number;size:number;reach:number;
  pose:(beat:number,pull:number,time:number)=>[number,number,number,number]};
// Each pose returns grip travel, lift, rod pitch and wrist roll.
const styles:Record<ClassId,Motion>={
  knight:{cell:0,trim:"#9cccff",rpm:63,size:1.06,reach:1.02,
    pose:(b,p)=>[-6*p,-11*p+2*cos(b),-.1*p,.06*sin(b)]},
  archer:{cell:1,trim:"#96de79",rpm:84,size:1,reach:.9,
    pose:(b,p)=>[-13*p+4*sin(b),-5*p,-.09*p+.035*cos(b),-.12+.11*cos(b)]},
  wizard:{cell:2,trim:"#65edff",rpm:55,size:1,reach:1,
    pose:(b,p,t)=>[5*cos(t*3),-8*p+6*sin(t*3),-.12*p+.04*sin(b),.12*sin(b+.8)]},
  assassin:{cell:3,trim:"#cb94ff",rpm:98,size:.96,reach:.8,
    pose:(b,p)=>[6*p,-7*p*Math.max(0,sin(2*b)),.06-.12*p,-.13+.06*sin(2*b)]},
  cleric:{cell:4,trim:"#ffea95",rpm:51,size:1,reach:1.09,
    pose:(b,p)=>[4*sin(b),-7*p-5*cos(b),-.1*p-.03*cos(b),.06+.09*sin(b)]},
  berserker:{cell:5,trim:"#ff8654",rpm:68,size:1.13,reach:1.13,
    pose:(b,p)=>[-15*p,-18*p*Math.abs(sin(b/2)),.06-.21*p,.14*sin(b)]},
  fatfish:{cell:6,trim:"#82c2ff",rpm:76,size:.95,reach:.88,
    pose:(b,p,t)=>[7*sin(b),-6*p+3*sin(t*5),-.11*p+.04*sin(b*2),-.07+.14*sin(b+.9)]},
  hajimi:{cell:7,trim:"#f9b0ff",rpm:89,size:1,reach:.86,
    pose:(b,p)=>[-5*p+5*cos(2*b),-10*p-5*Math.abs(sin(2*b)),.04-.15*p+.05*cos(b),.14*cos(2*b)]}
};
export function drive(r:Rig,s:Cast|null,held:boolean,dt:number){
  const style=styles[r.hero],f=s?.phase==="fight",pull=f&&held;
  const pulse=r.hero==="hajimi"?.38*cos(2*r.turn):r.hero==="berserker"?.27*sin(r.turn):.09*sin(r.turn);
  const target=f?(pull?style.rpm*tau/60*(1+pulse):0):0;
  r.speed+=(target-r.speed)*(1-Math.exp(-dt*19));
  r.turn=(r.turn+r.speed*dt)%tau;
  r.grip+=(Number(pull)-r.grip)*(1-Math.exp(-dt*12));
}
export function pose(r:Rig,time:number){return styles[r.hero].pose(r.turn,r.grip,time)}

export function reelFrame(r:Rig,angle:number){
  const style=styles[r.hero],i=style.cell;
  const socket=i===6?218:i===7?220:219,butt=i===7?138:137;
  const grip=1.02*style.size,theta=angle+Math.atan2(162,socket-butt);
  const axleX=57*grip,axleY=58*grip;
  // Thread unwinds from the back edge of the spool, behind the rotating crank.
  const u=axleX-15,v=axleY-26;
  return {socket,butt,grip,theta,axleX,axleY,
    lineX:u*cos(theta)-v*sin(theta),lineY:u*sin(theta)+v*cos(theta)};
}

export function hands(c:Ctx,r:Rig,grips:CanvasImageSource,x:number,y:number,angle:number,reach:number,t:number){
  const style=styles[r.hero],col=style.trim,i=style.cell;
  const sx=(i%4)*168,sy=Math.floor(i/4)*292;
  const roll=pose(r,t)[3];
  function disk(x:number,y:number,radius:number,color:string){
    c.fillStyle=color;c.beginPath();c.arc(x,y,radius,0,tau);c.fill();
  }
  function stroke(x:number,y:number,u:number,v:number,width:number,ink:string){
    c.strokeStyle=ink;c.lineWidth=width;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke();
  }
  // Socket and butt centers in the 240-unit source cells. Rotate around the grip,
  // then attach the reel foot just below the little finger.
  const {grip,theta,axleX,axleY}=reelFrame(r,angle);
  c.save();c.translate(x,y);c.rotate(theta);
  c.lineCap="round";
  const sleeve=["#526382","#2f4727","#40216e","#241836","#c8aa79","#7d2423","#192a58","#603281"][i]!;
  c.save();c.scale(grip,grip);
  stroke(-91,143,-252,395,85,"#170e24");stroke(-91,143,-252,395,78,sleeve);
  stroke(-29,55,6,71,15,"#351624");stroke(6,71,58,58,15,"#351624");
  stroke(-29,55,6,71,10,"#c47729");stroke(6,71,58,58,10,"#c47729");
  stroke(-28,52,6,68,3,"#ffe695");stroke(6,68,58,55,3,"#ffe695");
  disk(5,71,5,"#632811");disk(5,70,3,"#ffdc76");
  c.imageSmoothingEnabled=true;
  c.drawImage(grips,sx,sy,165,289,-117,-135,178,313);
  c.restore();
  c.translate(axleX,axleY);
  const turn=r.turn, radius=37*style.reach;
  c.save();c.scale(.87,1);
  disk(-17,0,41,"#150e1a");disk(-17,0,38,"#ba722f");disk(-13,0,36,"#184554");
  for(let k=-13;k<0;k+=3){c.strokeStyle="#44a298";c.lineWidth=1.6;c.beginPath();c.arc(k,0,34,1.65,4.61);c.stroke()}
  for(const [d,ink] of [[39,"#241326"],[36,"#ffc359"],[33,"#9e4e25"],[29,"#172b40"]] as const)disk(0,0,d,ink);
  c.rotate(turn);
  for(let k=0;k<8;k++){
    c.rotate(tau/8);stroke(0,0,28,0,6,"#a65429");stroke(0,-1,28,-1,3,"#ffc867");
    disk(31,0,1.6,col);
  }
  disk(0,0,13,"#e69739");disk(0,0,9,"#422031");
  stroke(0,0,radius,0,12,"#1d1123");stroke(0,0,radius,0,8,"#b87638");stroke(0,-2,radius,-2,3,"#ffe398");
  disk(0,0,6,col);disk(radius,0,10,"#311727");disk(radius,0,7,"#ecad3c");
  c.restore();c.restore();
  if(reach<=0)return;
  const u=axleX+.87*radius*cos(turn),v=axleY+radius*sin(turn);
  const px=x+u*cos(theta)-v*sin(theta),py=y+u*sin(theta)+v*cos(theta);
  c.save();c.translate(px+115*(1-reach),py+230*(1-reach));
  c.rotate(.2+roll+.06*sin(turn));
  c.scale(style.size*1.35,style.size*1.35);
  stroke(84,142,184,352,66,sleeve);
  c.imageSmoothingEnabled=true;
  c.drawImage(grips,sx,sy+584,147,289,-24,-141,154,305);
  c.restore();
}

export function lineMeter(c:Ctx,tx:number,ty:number,bx:number,by:number,s:Cast,zh:boolean){
  const value=Math.min(100,Math.max(0,s.tension)),progress=Math.min(100,Math.max(0,s.progress));
  const x=Math.round(Math.min(703,Math.max(tx,bx)+48)),y=Math.round(Math.min(300,Math.max(95,(ty+by)/2-55)));
  c.save();c.translate(x,y);c.fillStyle="#081326df";c.strokeStyle="#ffdb91";c.lineWidth=1.6;
  c.beginPath();c.roundRect(-8,-28,96,160,12);c.fill();c.stroke();
  c.font="bold 15px system-ui";c.textAlign="center";c.fillStyle="#ffe6b2";
  c.fillText(zh?"张力":"Tension",40,-9);
  for(const [n,h,col] of [[0,100,"#ee6456"],[22,58,"#409e83"],[40,24,"#9aefae"]] as const){
    c.fillStyle=col;c.fillRect(4,100-n-h,13,h);
  }
  c.fillStyle="#ffffff";c.shadowColor="#06111b";c.shadowBlur=4;
  c.fillRect(0,98-value,21,4);c.beginPath();c.moveTo(19,100-value);c.lineTo(27,94-value);c.lineTo(27,106-value);c.fill();c.shadowBlur=0;
  c.font="bold 19px system-ui";c.fillStyle=value<22||value>80?"#ff9f8b":"#d2ffe3";c.fillText(Math.round(value)+"%",54,26);
  c.lineWidth=4;c.strokeStyle="#385268";c.beginPath();c.arc(54,68,23,0,tau);c.stroke();
  c.strokeStyle="#78e3ff";c.beginPath();c.arc(54,68,23,-PI/2,tau*progress/100-PI/2);c.stroke();
  c.fillStyle="#dcf8ff";c.font="bold 14px system-ui";c.fillText(Math.round(progress)+"%",54,73);
  c.fillText(zh?"收线":"Reeled",54,117);c.restore();
}

// Shape the windup and wrist follow-through inside the common cast and hook windows.
export function flourish(hero:ClassId,wind:number,throwing:number,hook:number){
  switch(hero){
    case "knight":return [-6*wind,-6*hook,-.04*wind];
    case "archer":return [17*throwing,-8*wind,-.09*hook];
    case "wizard":return [12*sin(wind*PI),-18*throwing,-.11*throwing];
    case "assassin":return [19*throwing,9*wind,.17*wind+.04*throwing];
    case "cleric":return [8*wind,-11*wind,-.09*wind];
    case "berserker":return [-14*wind+13*throwing,-14*hook,-.13*wind+.12*throwing];
    case "fatfish":return [8*sin(throwing*PI),-9*throwing,.08*sin(hook*tau)];
    case "hajimi":return [9*sin(hook*PI),-12*sin(throwing*PI),.11*sin(wind*tau)];
  }
}

// Keep the guide and the start of the fishing line on the same rotating bail.
export function astralFrame(r:Rig,angle:number){
 const u=82,v=34;
 return {lineX:u*cos(angle)-v*sin(angle),lineY:u*sin(angle)+v*cos(angle)};
}
export function astralHands(c:Ctx,r:Rig,sheet:CanvasImageSource,gear:CanvasImageSource,parts:CanvasImageSource,spoolArt:CanvasImageSource,x:number,y:number,a:number,reach:number,tight:boolean,amount:number){
 const ink="#291d32",gold="#dfae65",light="#fff1bc",z=r.turn;
 c.save();c.translate(x,y);c.rotate(a);c.lineCap="round";
 function stroke(ax:number,ay:number,bx:number,by:number,w:number,col:string){
  c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.moveTo(ax,ay);c.lineTo(bx,by);c.stroke();
 }
 function ring(x:number,y:number,w:number,h:number,col:string){
  c.fillStyle=col;c.beginPath();c.ellipse(x,y,w,h,0,0,tau);c.fill();
 }
 function barrel(x:number,y:number,w:number,h:number,palette:string[]){
  const g=c.createLinearGradient(0,y-h,0,y+h);
  palette.forEach((v,i)=>g.addColorStop(i/(palette.length-1),v));
  c.beginPath();c.roundRect(x,y-h,w,2*h,Math.min(5,w/2));c.fillStyle=g;c.fill();c.lineWidth=1.4;c.strokeStyle=ink;c.stroke();
 }
 const gilt=["#8c483a","#ffe6a3","#fff9d1","#efbf70","#a56847","#603543"],carbon=["#18182f","#676288","#363551","#131529","#363148"],cork=["#a55e37","#ffe1a9","#e9ac65","#b46837","#703725"];
 barrel(-204,0,235,12,carbon);barrel(-210,0,98,15,cork);
 barrel(-217,0,14,17,carbon);barrel(-208,0,5,16,gilt);
 // Hardware painted in one palette. Anchor every arm to its two actual bearings.
 function link(ax:number,ay:number,bx:number,by:number,second=false){
  const length=Math.hypot(bx-ax,by-ay);
  c.save();c.translate(ax,ay);c.rotate(Math.atan2(by-ay,bx-ax));
  if(second)c.drawImage(parts,64,288,1396,157,-length*.054,-6.8,length*1.108,14.5);
  else c.drawImage(parts,62,18,1410,214,-length*.071,-9,length*1.142,18);
  c.restore();
 }
 // The foot supports the housing at two points, behind the rotor.
 for(const [width,color] of [[11,ink],[9,"#a37243"],[8,"#fff0ba"],[6,"#57386b"]] as const){
  c.beginPath();c.moveTo(20,8);c.bezierCurveTo(15,27,-8,23,-6,59);
  c.lineWidth=width;c.strokeStyle=color;c.stroke();
 }
 c.drawImage(parts,104,487,1320,250,-12,-14,60,28);
 const off=2.1*sin(amount*22),rad=16+amount*6.6;
 const left=43+off,right=67+off,entry=55+off+8*sin(22*amount),rim=70-rad;
 // Wide rotor skirt, short recessed spool and drag cap share one axis.
 barrel(2,70,41,23,carbon);
 barrel(19,70,17,28,carbon);
 barrel(29,70,4,28,gilt);
 c.drawImage(spoolArt,134,151,243,308,18,49,20,42);
 c.drawImage(spoolArt,524,109,616,412,left-1,rim,26,rad*2);
 c.drawImage(spoolArt,134,0,388,632,17+off,41,27,58);
 c.drawImage(spoolArt,1154,0,236,632,right-1,41,16,58);
 for(let j=0;j<6;j++){
   const v=(amount*10+j/6)%1;
   stroke(left+1,70-rad*cos(v*PI),right-1,70-rad*cos(v*PI)+.35,.55,"#fff7f288");
 }
 // A short arched bail starts at the rotor shoulder rather than the crank.
 c.save();c.translate(27,47);c.rotate(.012);
 c.drawImage(spoolArt,0,636,1536,382,-2.4,-27,62.5,32);
 c.restore();
 ring(27,47,5,5,ink);ring(27,47,4,4,gold);ring(27,47,2.5,2.5,"#453570");
 stroke(82,34,entry,rim,2.6,"#493454");stroke(82,34,entry,rim,1.32,"#fff7dc");
 stroke(entry,rim,entry+1,70+rad-1,1,"#fffbe8");
 const travel=amount*44%1;
 ring(82+(entry-82)*travel,34+(rim-34)*travel,1.2,1.2,light);
 c.save();c.rotate(.78);c.scale(.65,.65);
 if(r.hero==="archer")c.translate(tight?-54:-49,0);
 const fabric=["#213587","#354521","#56418b","#2e1c41","#e6d7cf","#882431","#18285c","#682c90"][styles[r.hero].cell]!;
 // Continue the forearm behind the painted cuff, past the viewport edge.
 stroke(-258,161,-690,356,113,ink);stroke(-258,161,-690,356,106,fabric);
 stroke(-294,196,-465,614,142,ink);stroke(-294,196,-465,614,136,fabric);
 stroke(-245,238,-410,640,7,gold);
 if(tight)c.drawImage(sheet,0,319,410,313,-383,-28,422,322);
 else c.drawImage(sheet,0,0,410,311,-389,-25,422,320);
 c.restore();
 // Project a circular crank around a fixed drive shaft. The crank does not
 // reverse while the drag slips.
 // Round side cover. Project a short drive shaft toward the camera.
 ring(1,70,32,32,ink);ring(1,70,30.5,30.5,gold);
 c.save();c.beginPath();c.arc(1,70,30,0,tau);c.clip();
 c.drawImage(gear,553,392,500,500,-31,38,64,64);c.restore();
 const px=1,py=112,nx=px+29*cos(z),ny=py+18*sin(z);
 link(1,70,px,py,true);
 ring(1,70,5,5,"#99623f");ring(1,70,4,4,gold);ring(0,69,2,2,light);
 link(px,py,nx,ny);
 const kx=nx+9,ky=ny+29;
 stroke(nx,ny,kx,ky,7,ink);stroke(nx,ny,kx,ky,4,gold);
 c.translate(kx,ky);c.rotate(-a);
 c.save();c.rotate(a+Math.atan2(29,9));
 c.drawImage(parts,390,767,664,244,-26,-10,42,20);c.restore();
 if(reach>0){
  c.translate(386*(1-reach),207*(1-reach)+23*sin(PI*reach));
  c.rotate(.55+.08*sin(z));c.scale(.61,.61);
  stroke(326,129,620,462,145,ink);stroke(326,129,620,462,138,fabric);
  stroke(292,172,580,508,6,gold);
  // The transparent cutout follows the negative space between thumb and index.
  const gaps:Record<ClassId,number[][]>={
   wizard:[[0, 76], [33, 73], [50, 63], [60, 58], [85, 59], [85, 72], [61, 75], [48, 80], [42, 88], [47, 95], [67, 106], [0, 111]],
   archer:[[0,28],[41,28],[38,37],[62,39],[48,43],[39,48],[40,56],[47,64],[0,68]],
   knight:[[0, 73], [30, 70], [47, 60], [79, 57], [78, 72], [61, 75], [50, 79], [43, 89], [53, 99], [70, 111], [0, 112]],
   assassin:[[0, 77], [31, 75], [56, 59], [86, 60], [84, 73], [65, 75], [49, 81], [42, 89], [53, 98], [70, 108], [0, 111]],
   cleric:[[0, 77], [34, 75], [57, 62], [88, 61], [84, 72], [64, 74], [48, 81], [43, 87], [48, 94], [70, 105], [0, 111]],
   berserker:[[0, 76], [31, 74], [60, 61], [87, 61], [84, 72], [64, 74], [51, 80], [44, 94], [50, 104], [72, 115], [0, 118]],
   fatfish:[[0, 76], [35, 72], [59, 61], [88, 61], [84, 72], [60, 76], [45, 82], [41, 89], [49, 98], [70, 108], [0, 111]],
   hajimi:[[0, 78], [30, 71], [40, 69], [60, 59], [88, 59], [84, 72], [61, 75], [42, 85], [42, 88], [60, 101], [75, 106], [0, 111]],
  };
  const bow=r.hero==="archer";
  c.scale(1.315,1.315);c.translate(bow?-36:-48,bow?-46:-79);
  c.beginPath();c.rect(-1,-51,402,314);
  gaps[r.hero].forEach(([u,v],i)=>i?c.lineTo(u!,v!):c.moveTo(u!,v!));
  c.closePath();c.clip("evenodd");
  c.drawImage(sheet,560,0,400,312,0,-50,400,312);
 }
 c.restore();
}
