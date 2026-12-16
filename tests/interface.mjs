// node tests/interface.mjs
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
const {newGame,offerEmbers,equipFromBag,loadMeta,saveProgress,continueGame}=await import("../src/game/dungeon.ts");
const hero=g=>g.actors.find(a=>a.id===g.playerId);
data.set("rogue-meta",JSON.stringify({embers:12}));
let g=newGame("knight","zh");
assert.equal(offerEmbers(g,"edge"),g);
assert.equal(loadMeta().embers,12);
g.focus="hearth";
const {atk,maxHp,weapon}=hero(g);
g=offerEmbers(offerEmbers(g,"edge"),"vitality");
assert.equal(loadMeta().embers,0);
assert.equal(hero(g).atk,atk+1);
assert.equal(hero(g).maxHp,maxHp+4);
assert.equal(offerEmbers(g,"edge"),g);
g.pocket[0]={id:"test",kind:"potion",heal:10};
assert.equal(equipFromBag(g,0),g);
g.pocket[1]={id:"test2",kind:"weapon",weapon:{...weapon,bonus:99}};
g=equipFromBag(g,1);
assert.deepEqual(g.pocket[1].weapon,weapon);
assert.equal(hero(g).weapon.bonus,99);
assert.ok(saveProgress(g));
for(const lang of ["en","zh"]){
  const restored=continueGame(lang);
  assert.equal(restored.zone,"town");
  assert.equal(hero(restored).weapon.bonus,99);
  assert.equal(hero(restored).atk,atk+1);
  assert.equal(hero(restored).maxHp,maxHp+4);
}
assert.equal(hero(newGame("knight")).atk,atk+1);
console.log("Shrine, equipment swap, checkpoint and new-run bonuses passed");
