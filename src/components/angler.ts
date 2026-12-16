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
  const surge=(s?.force??0)>15;
  const pulse=r.hero==="hajimi"?.38*cos(2*r.turn):r.hero==="berserker"?.27*sin(r.turn):.09*sin(r.turn);
  const target=f?(pull?style.rpm*tau/60*(1+pulse):surge?-5.1:-2.7):0;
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

export function hands(c:Ctx,r:Rig,left:CanvasImageSource,right:CanvasImageSource,x:number,y:number,angle:number,reach:number,t:number,hajimi?:CanvasImageSource){
  const manicure=r.hero==="hajimi"?hajimi:undefined;
  const style=styles[r.hero],col=style.trim,i=style.cell;
  const sx=(i%4)*360,sy=Math.floor(i/4)*360;
  const roll=pose(r,t)[3];
  function disk(x:number,y:number,radius:number,color:string){
    c.fillStyle=color;c.beginPath();c.arc(x,y,radius,0,tau);c.fill();
  }
  function stroke(x:number,y:number,u:number,v:number,width:number,ink:string){
    c.strokeStyle=ink;c.lineWidth=width;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke();
  }
  // Socket and butt centers in the 240-unit source cells. Rotate around the grip,
  // then attach the reel foot just below the little finger.
  const {socket,butt,grip,theta,axleX,axleY}=reelFrame(r,angle);
  c.save();c.translate(x,y);c.rotate(theta);
  c.lineCap="round";
  const sleeve=["#526382","#2f4727","#40216e","#241836","#c8aa79","#7d2423","#192a58","#603281"][i]!;
  c.save();c.scale(grip,grip);
  stroke(-137,111,-342,346,85,"#170e24");stroke(-137,111,-342,346,78,sleeve);
  stroke(-29,55,6,71,15,"#351624");stroke(6,71,58,58,15,"#351624");
  stroke(-29,55,6,71,10,"#c47729");stroke(6,71,58,58,10,"#c47729");
  stroke(-28,52,6,68,3,"#ffe695");stroke(6,68,58,55,3,"#ffe695");
  disk(5,71,5,"#632811");disk(5,70,3,"#ffdc76");
  if(manicure)c.drawImage(manicure,0,0,360,360,-178,-94,240,240);
  else c.drawImage(left,sx+2,sy+1,356,355,1.33-(socket+butt)/2,.67-94,237.33,236.67);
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
  stroke(170,143,330,300,78,sleeve);
  if(manicure)c.drawImage(manicure,360,0,360,360,-21,-55,240,240);
  else c.drawImage(right,sx+2,sy+2,356,356,-19,-55,238,238);
  c.restore();
}

export function lineMeter(c:Ctx,tx:number,ty:number,bx:number,by:number,s:Cast,zh:boolean){
  const value=Math.min(100,Math.max(0,s.tension)),progress=Math.min(100,Math.max(0,s.progress));
  const x=Math.round(Math.max(tx,bx)+29),y=Math.round(Math.min(300,Math.max(95,(ty+by)/2-55)));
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
