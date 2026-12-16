// node tests/phase31.mjs
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
registerHooks({resolve(name,ctx,next) {
  return next(["./storage","./home"].includes(name) ? name+".ts" : name, ctx);
}});
const data = new Map();
Object.defineProperty(globalThis,"localStorage",{value:{
  getItem:key=>data.get(key)??null,
  setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)
}});
const {newGame,saveProgress,continueGame,liveTick,chooseBlessing,nextWave}=await import("../src/game/dungeon.ts");
const idle={x:0,y:0,dodge:false,interact:false,skill:null};
const tick=(g,input={})=>liveTick(g,{...idle,...input},1/60);
function arena(id="knight"){
  const town=newGame(id);
  town.room={id:"gate",x:.5,y:.55};
  const g=tick(town,{interact:true});
  const p=g.actors.find(a=>a.id===g.playerId);
  const enemy=g.actors.find(a=>a.kind==="spider");
  Object.assign(enemy,{x:p.x+.55,y:p.y,hp:5000,maxHp:5000,xp:20,statuses:[{id:"stun",turns:10}]});
  g.actors=[p,enemy];g.arrivals=[];g.iframe=0;
  return g;
}
const {player,racePoints,tileIndex}=await import("../src/game/dungeon.ts");
function setup(cell){
 const g=arena(),p=player(g);
 g.terrain=[{cell,x:p.x+.5,y:p.y}];g.attackCd=10;g.charge=0;
 return g;
}
for(let n=0;n<35;n++){
 const g=nextWave({...arena(),wave:n,rest:true});
 if(g.wave%5===0)assert.equal(g.terrain.length,0);
 else for(const o of g.terrain){
   assert.ok(g.tiles[tileIndex(Math.floor(o.x),Math.floor(o.y))]);
   assert.ok(Math.hypot(o.x-player(g).x,o.y-player(g).y)>=3);
 }
}
for(const cell of [0,1,2,3,5,6,8,9,10]){
 const g=setup(cell);
 let next=tick(g,{interact:true});
 assert.equal(g.terrain[0].cell,cell);
 if(cell<4)assert.equal(next.terrain[0].cell,11);
 if(cell===0){
   for(let j=0;j<60;j++)next=tick(next);
   assert.ok(next.actors[1].hp<5000);
 }
 if(cell===2)assert.ok(next.charge>=12);
 if(cell===3)assert.equal(tick(next,{interact:true}).gold,g.gold+6);
 if(cell===5||cell===6)assert.ok(next.hazards.some(h=>h.arm>0));
 if(cell===8||cell===9)assert.ok(player(next).hp<player(g).hp);
 if(cell===10)assert.ok(next.glide);
}
for(const event of [12,13,14])for(const x of [7.5,25.5]){
 let g=arena();g.actors.length=1;g=tick(g);
 g.chamber={x,event};g.gold=50;
 Object.assign(player(g),{x,y:16.5,hp:15,maxHp:50});
 g=tick(g,{interact:true});
 assert.ok(g.chamber.open);
 for(let n=0;n<50;n++)g=tick(g,{y:1});
 assert.ok(player(g).y>19);
 g=tick(g,{interact:true});
 if(event===14){
   const overdue=tick({...g,clock:g.clock+10});
   assert.ok(overdue.chamber.done);assert.equal(overdue.gold,50);
   for(const [tx,ty] of racePoints){
     for(let i=0;i<200&&Math.hypot(tx-player(g).x,ty-player(g).y)>.2;i++)
       g=tick(g,{x:tx-player(g).x,y:ty-player(g).y});
   }
 }
 assert.ok(g.chamber.done);
 assert.equal(tick(g,{interact:true}).gold,event===14?95:event===13?35:100);
 assert.ok(!g.actors.some(a=>a.kind==="chest"));
}
console.log("Terrain, traps, both alcoves, deals and timed routes passed");
