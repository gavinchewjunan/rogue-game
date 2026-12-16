// node tests/drops.mjs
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
const count=g=>g.actors.filter(a=>a.kind==="chest").length+g.pocket.filter(a=>a?.kind==="sealed").length;
for(const rank of ["normal","elite","boss","elite-boss"]){
 for(const full of [false,true]){
  let g=arena();g.pet=undefined;g.runes=[];g.gold=0;
  if(full)g.pocket.fill({id:"x",kind:"potion",heal:1});
  const boss=rank.includes("boss");
  if(boss)g.floor=g.wave=rank==="boss"?5:15;
  Object.assign(g.actors[1],{rank,hp:1});
  g=tick(g);
  if(!boss){
    assert.equal(g.gold,(rank==="elite"?8:3)+g.floor);
    assert.equal(g.falls[0].coins,g.gold);
  }
  for(let i=0;i<60;i++)g=tick(g);
  assert.equal(count(g),boss?1:0);
  if(boss)assert.ok(g.rest);
 }
}
const den=arena();den.elitePrize=true;den.actors[1].hp=1;
const done=tick(den);
assert.equal(count(done),0);
assert.equal(done.gold-den.gold,done.falls[0].coins+35);
console.log("Gold and boss-only caches passed");
