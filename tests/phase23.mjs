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
  assert.ok(gates[1].x>30);assert.equal(gates[1].y,10.25);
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
for(let wave=1;wave<=35;wave++){
  let g=arena();
  g.wave=wave;g.actors=[g.actors[0]];
  const p=g.actors[0];
  Object.assign(p,{x:16.5,y:10.5,stamina:0});
  g.dodgeCd=.7;
  p.weapon.level=3;
  p.armor={nameZh:"测试",nameEn:"Test",rarity:"rare",bonus:3};
  p.charm={...p.armor,stat:"stamina"};
  g.pocket[0]={id:"test-box",kind:"sealed",tier:wave};
  g=tick(g);
  assert.equal(g.actors[0].stamina,p.maxStamina);
  assert.equal(g.dodgeCd,0);
  if(wave%5){assert.ok(!g.fork.gates.some(a=>a.room==="home"));continue;}
  g=leaveCamp(g);
  assert.ok(g.fork.gates.some(a=>a.kind==="stairs"&&a.y>19));
  g=tick(g,{interact:true});assert.ok(!g.fork.travel);
  for(let j=0;j<190&&!g.fork.near;j++)g=tick(g,{y:1});
  assert.equal(g.fork.near.room,"home");
  g=tick(g,{interact:true});
  for(let j=0;j<66;j++)g=tick(g);
  assert.equal(g.zone,"town");
  saveProgress(g);
  for(const state of [g,continueGame("en")]){
    const hero=state.actors.find(a=>a.id===state.playerId);
    for(const key of ["weapon","armor","charm"])assert.deepEqual(hero[key],p[key]);
    assert.equal(state.pocket[0].id,"test-box");
  }
}
console.log("35 wave resets and 7 walk-out extractions with gear reload passed");
