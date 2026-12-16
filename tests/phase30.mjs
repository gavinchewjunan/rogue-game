// node tests/phase30.mjs (Node 24)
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
function shoot(g){
  const {x,y}=g.actors[0];
  g.shots=Array.from({length:3},()=>({x,y,vx:0,vy:0,life:1,dmg:2}));
}
let g=arena();
g.attackCd=1;shoot(g);
g=tick(g,{dodge:true});
assert.ok(g.counterUntil>g.clock);
g.attackCd=g.dash=0;
g.actors[1].x=g.actors[0].x+.55;
g.actors[1].y=g.actors[0].y;
g=tick(g);
assert.ok(g.impacts.some(i=>i.cue==="counter"));
assert.equal(g.counterUntil,undefined);
assert.ok(g.actors[1].recoilUntil>g.clock);
function fight(){
 const s=arena();
 s.wave=s.floor=5;
 Object.assign(s.actors[1],{rank:"boss",pressure:90,phase:1,plan:{kind:"burst",angles:[0]},mana:.2,statuses:[]});
 return tick(s);
}
g=fight();
assert.ok(g.actors[1].brokenUntil>g.clock);
assert.ok(!g.actors[1].plan);
assert.equal(g.shots.length,0);
assert.equal(g.impacts.at(-1).cue,"break");
const x=g.actors[1].x;
for(let i=0;i<45;i++)g=tick(g);
assert.ok(g.actors[1].brokenUntil>g.clock);
assert.equal(g.shots.length,0);
g.actors[1].hp=399;g.actors[1].x=g.actors[0].x+.55;g.attackCd=0;
g=tick(g);
assert.equal(g.impacts.at(-1).cue,"execute");
assert.ok(g.execution);
for(let i=0;i<50;i++)g=tick(g);
assert.ok(g.rest);
assert.equal(g.actors.filter(a=>a.kind==="chest").length+g.pocket.filter(i=>i?.relic).length,1);
g=fight();g.attackCd=8;g.iframe=9;
for(let i=0;i<145;i++)g=tick(g);
assert.ok(g.actors[1].brokenUntil<g.clock&&g.actors[1].braceUntil>g.clock);
g.attackCd=0;g=tick(g);
assert.equal(g.actors[1].pressure,0);
console.log("Counter, stagger, guard break, execution, cache and recovery passed");
