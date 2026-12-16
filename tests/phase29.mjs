// node tests/phase29.mjs (Node 24)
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
const {collection,activeSet,player,usePocket,setText,compareGear,weaponTraits,power,guardOf,unequip,cacheRarity}=await import("../src/game/dungeon.ts");
for(const [n,rank] of [[0,"legend"],[.119,"legend"],[.12,"epic"],[.5,"rare"]])assert.equal(cacheRarity(n),rank);
for(let k=0;k<7;k++){
 let g=newGame("knight","zh");
 g.pocket[0]={id:"a",kind:"sealed",tier:k*5+5,relic:true,cacheRoll:.04};
 g.pocket[1]={...g.pocket[0],id:"b",cacheRoll:.5};
 assert.equal(usePocket(g,0).pocket[0].kind,"sealed");
 g.focus="hearth";
 g=usePocket(g,0);
 assert.ok(g.pocket[0].weapon.sovereign);
 assert.equal(g.lootFx.item.kind,"weapon");
 g=usePocket(g,1,"armor");
 assert.equal(g.pocket[1].armor.rarity,"rare");
 g=usePocket(g,0);
 assert.ok(compareGear(player(g),g.pocket[1],"zh").includes(setText(k,"zh")));
 g=usePocket(g,1);
 const p=player(g);
 assert.equal(activeSet(p),k);
 assert.equal(power(p)-power({...p,armor:null}),[1,0,4,3,1,2,2][k]);
 assert.equal(guardOf(p)-guardOf({...p,armor:null}),3+[1,4,0,1,2,1,0][k]);
 assert.ok(saveProgress(g));
 assert.equal(activeSet(player(continueGame("zh"))),k);
 assert.equal(activeSet(player(unequip(g,"armor"))),-1);
 assert.equal((collection()>>(2*k))&3,3);
}
assert.equal(collection(),16383);
for(const id of ["knight","archer","wizard","assassin","cleric","berserker","fatfish","hajimi"]){
 const p=player(newGame(id));p.weapon.rarity="legend";
 for(const lang of ["zh","en"])assert.ok(weaponTraits(p.weapon,lang).includes(" / "));
}
console.log("Cache choices, 7 sets, gear deltas, save/load, 14 discoveries and 8 traits passed");
