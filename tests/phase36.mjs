// node tests/phase36.mjs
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
import test from "node:test";
function duel(){
  const g=arena(),[p,b]=g.actors;
  Object.assign(b,{rank:"boss",mana:10,x: p.x+1});
  g.actors.push({...b,id:9999,x:p.x+.45,rank:"normal"});
  return g;
}
function evade(g,sourceId=g.actors[1].id){
  const [p]=g.actors;
  Object.assign(g,{iframe:.25,perfectLeft:.13,attackCd:.12});
  g.shots=[{sourceId,x:p.x,y:p.y,vx:0,vy:0,dmg:5,life:1}];
  return tick(g);
}
function hit(g){g.attackCd=0;return tick(g)}
test("two precise counters prioritize boss over closer mob and break guard",()=>{
  let g=hit(evade(duel()));
  assert.equal(g.actors[1].pressure,40);
  assert.equal(g.counterUntil,undefined);
  g=hit(evade(g));
  assert.ok(g.actors[1].brokenUntil>g.clock);
  assert.equal(g.actors[1].riposteUntil,undefined);
});
test("out-of-range boss keeps counter until expiry",()=>{
  let g=duel();
  g.actors[1].x+=4;
  g=hit(evade(g));
  assert.ok(g.counterUntil>g.clock);
  assert.ok(g.actors[2].hp<5000);
  g.clock+=1.5;
  g=tick(g);
  assert.equal(g.counterTarget,undefined);
});
test("expired chain and ordinary dodges cannot trigger instant break",()=>{
  let g=hit(evade(duel()));
  g.clock+=6.1;
  g=hit(evade(g));
  assert.equal(g.actors[1].pressure,80);
  g=hit(evade(g,9999));
  assert.equal(g.counterUntil,undefined);
  assert.equal(g.actors[1].pressure,80);
});
test("boss eruption marks the source and ranged basin clears intervening mob",()=>{
  let g=duel();
  const [p,b]=g.actors;
  p.classId="fatfish";g.fatfishMode="ranged";
  g.iframe=.25;g.perfectLeft=.13;g.attackCd=.12;
  g.hazards=[{sourceId:b.id,x:p.x,y:p.y,r:1,kind:"vent",life:1,arm:0,tick:.2}];
  g=tick(g);
  assert.equal(g.counterTarget,b.id);
  g=hit(g);
  for(let i=0;i<25&&g.counterTarget!=null;i++)g=tick(g);
  assert.equal(g.actors[1].pressure,40);
  assert.equal(g.actors[2].hp,5000);
});
