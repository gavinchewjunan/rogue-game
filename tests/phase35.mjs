// node tests/phase35.mjs
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
registerHooks({resolve(name,ctx,next) {
  return next(["./storage","./home","./dungeon"].includes(name) ? name+".ts" : name, ctx);
}});
const data = new Map();
Object.defineProperty(globalThis,"localStorage",{value:{
  getItem:key=>data.get(key)??null,
  setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)
}});
const {cast,journal,chooseFish,tick,land,upgrade}=await import("../src/game/fishing.ts");
const {newGame,dockAction,saveProgress,continueGame,sellPocket}=await import("../src/game/dungeon.ts");
const j=journal();
const ids=(slot,fat=false)=>new Set(Array.from({length:1000},(_,i)=>chooseFish(j,fat,slot*120000,i/1000)));
for(let i=0;i<12;i++){
  const pool=ids(i);
  assert.equal(pool.has(9),i%4===3&&i%3===1);
  assert.equal(pool.has(7),i%3===1);
  assert.equal(pool.has(6),i%4===0);
  assert.equal(pool.has(8),i%4===3);
  assert.equal(pool.has(10),false);
  assert.equal(ids(i,true).has(10),i%4===2);
}
const fight=()=>({...cast(j,false),phase:"fight",id:9,rank:4,weight:123});
for(const [action,result] of [[()=>true,"snap"],[()=>false,"lost"],[a=>a.tension<52,"land"]]){
  const a=fight();
  for(let i=0;i<1100;i++)tick(a,.033,action(a),()=>.6);
  assert.equal(a.phase,result);
}
const bad=cast(j,false);tick(bad,1.1);assert.equal(bad.phase,"wait");tick(bad,4);tick(bad,2);assert.equal(bad.phase,"miss");
let g=newGame("knight","zh");
g.gold=300;
assert.equal(upgrade(g,"rod"),g);
g.focus="dock";
const player=g=>g.actors.find(a=>a.id===g.playerId);
const energy=player(g).stamina;
g=dockAction(g,0,2);
assert.equal(player(g).stamina,energy-2);
for(let n=1;n<=3;n++){g=upgrade(g,"rod");assert.equal(journal().rod,n)}
assert.equal(upgrade(g,"rod"),g);
assert.equal(g.gold,90);
const a={...fight(),phase:"land"};
g=land(g,a);
assert.equal(g.gold,100);
const slot=g.pocket.findIndex(it=>it?.kind==="fish");
assert.equal(g.pocket[slot].weight,123);
assert.ok(saveProgress(g));
assert.equal(continueGame().pocket[slot].weight,123);
assert.equal(sellPocket(g,slot).gold,265);
g.pocket.fill(g.pocket[slot]);
g=land(g,{...a,weight:95});
assert.equal(g.gold,265);
assert.deepEqual(journal().records[9],{count:2,best:123});
console.log("Weather, secret catch, tension, gear, first reward, saves, sale and full bag passed");
const hooked={...fight(),phase:"hook",timer:.46};
tick(hooked,.25,true);
assert.equal(hooked.phase,"hook");
assert.equal(hooked.tension,48);
tick(hooked,.22,false);
assert.equal(hooked.phase,"fight");
assert.equal(hooked.elapsed,0);
console.log("Cast flight, bite timeout and hook grace passed");
