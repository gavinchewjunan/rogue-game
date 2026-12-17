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

// Keep the guide and the start of the fishing line on the same rotating bail.
export function astralFrame(r:Rig,angle:number){
  const a=angle+.45,s=sin(a),c=cos(a);
  const hubX=17*c-136*s,hubY=17*s+136*c;
  const spin=2*r.turn+2.33;
  const u=44+39*cos(spin),v=-60+24*sin(spin)-23;
  return {a,hubX,hubY,spin,lineX:hubX+u*c-v*s,lineY:hubY+u*s+v*c};
}
export function astralHands(c:Ctx,r:Rig,sheet:CanvasImageSource,x:number,y:number,angle:number,reach:number,tight:boolean){
  const {a,hubX:h,hubY:k,lineX:gx,lineY:gy,spin}=astralFrame(r,angle);
  c.save();c.translate(x,y);c.lineCap="round";c.imageSmoothingEnabled=true;
  function brass(ax:number,ay:number,bx:number,by:number,w:number){
    c.beginPath();c.moveTo(ax,ay);c.lineTo(bx,by);
    for(const [width,col] of [[w+2,"#66394c"],[w,"#c68c68"],[w*.55,"#ffe2ae"]] as const){
      c.lineWidth=width;c.strokeStyle=col;c.stroke();
    }
  }
  function stud(px:number,py:number,size:number){
    c.beginPath();c.arc(px,py,size,0,tau);c.fillStyle="#eabd88";c.fill();
    c.strokeStyle="#734455";c.lineWidth=1;c.stroke();
    c.beginPath();c.arc(px-1,py-1,size*.42,0,tau);c.fillStyle="#fff4d2";c.fill();
  }
  c.save();c.rotate(a);brass(0,0,4,18,10);
  c.drawImage(sheet,550,319,300,317,-46,-.5,154,163);
  c.restore();
  const side=cos(spin);
  const bx=h+(44+44*side)*cos(a)+42*sin(a),by=k+(44+44*side)*sin(a)-42*cos(a);
  c.beginPath();c.moveTo(bx,by);c.quadraticCurveTo(gx+23*cos(spin),gy-12*sin(spin),gx,gy);
  c.strokeStyle="#734359";c.lineWidth=4;c.stroke();c.strokeStyle="#fbd8a2";c.lineWidth=2;c.stroke();
  stud(gx,gy,3);stud(bx,by,4);
  c.save();c.rotate(angle+.78);
  if(tight)c.drawImage(sheet,0,319,410,313,-383,-28,422,322);
  else c.drawImage(sheet,0,0,410,311,-389,-25,422,320);
  c.restore();
  const turn=r.turn,px=h+58,py=k+8;
  const ex=px+28*cos(turn),ey=py+38*sin(turn),nx=ex+36,ny=ey+11*sin(turn);
  brass(h,k,px,py,10);brass(px,py,ex,ey,7);brass(ex,ey,nx,ny,6);
  stud(h,k,8);stud(px,py,5);stud(ex,ey,4);stud(nx,ny,7);
  if(reach>0){
    c.translate(nx+432*(1-reach),ny+253*(1-reach));
    c.rotate(.31+.13*sin(turn));
    c.drawImage(sheet,560,0,400,312,-49,-175,526,410);
  }
  c.restore();
}
