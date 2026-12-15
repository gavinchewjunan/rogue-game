// node tests/phase22.mjs (Node 24)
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
for(let i=0;i<100;i++){
  let g=arena();g.wave=1+Math.floor(i/2)%4;g.actors=[g.actors[0]];
  const wave=g.wave;
  g=tick(g);
  const gates=g.fork.gates;
  assert.equal(gates[0].x,16.5);assert.ok(gates[0].y<3);
  assert.ok(gates[1].x>31);assert.equal(gates[1].y,10.5);
  const gate=gates[i%gates.length];
  const hero=()=>g.actors.find(a=>a.id===g.playerId);
  Object.assign(hero(),{x:16,y:10});
  if(gates.every(a=>Math.hypot(a.x-16,a.y-10)>1.3)){
    g=tick(g,{interact:true});assert.ok(!g.fork.travel);
  }
  for(let j=0;j<400&&!g.fork.near;j++)g=tick(g,{x:gate.x-hero().x,y:gate.y-hero().y});
  assert.equal(g.fork.near.kind,gate.kind);
  assert.ok(!g.fork.travel);
  const before=g;
  g=tick(g,{interact:true});
  assert.ok(!before.fork.travel);
  for(let j=0;j<60;j++)g=tick(g,{x:1,interact:true});
  assert.equal(g.wave,wave);assert.equal(g.fork.travel.gate.kind,gate.kind);
  for(let j=0;j<6;j++)g=tick(g,{interact:true});
  assert.ok(!g.fork);assert.equal(g.wave,wave+1);
  assert.equal(!!g.draft,wave!==3);
  assert.equal(g.arena,{river:1,cave:0,secret:2}[gate.kind]);
  if(gate.room==="elite")assert.ok(g.elitePrize&&g.actors.some(a=>a.rank==="elite"));
}
console.log("100 fork transitions passed");

const {leaveCamp}=await import("../src/game/dungeon.ts");
for(const i of [0,1]){
  let g=arena();g.wave=5;g.actors=[g.actors[0]];
  g=leaveCamp(tick(g));
  const gate=g.fork.gates[i];
  Object.assign(g.actors[0],{x:gate.x,y:gate.y});
  g=tick(g,{interact:true});
  for(let j=0;j<66;j++)g=tick(g);
  assert.equal(g.zone,i?"town":"dungeon");
  if(!i)assert.equal(g.wave,6);
}
