// node tests/phase33.mjs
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
const {loadHome,saveHome,recordKill,harborTime,furnish,waterPlot,harvestPlot}=await import("../src/game/home.ts");
data.set("rogue-home",JSON.stringify({plots:[{echo:"ward",grow:1}],pet:"rat",petBond:2,bossKills:4}));
assert.equal(loadHome().trophies,0);
assert.equal(furnish("rug").rug,0);
assert.equal(harborTime(120000).rain,true);
const real=Date.now;
Date.now=()=>120000;
assert.equal(waterPlot(0).plots[0].grow,3);
Date.now=real;
harvestPlot(0);harvestPlot(0);
assert.equal(loadHome().produce,1);
saveHome({...loadHome(),homeLevel:3,produce:5});
assert.equal(furnish("rug").rug,1);
furnish("display",["剑","Sword"]);
assert.equal(loadHome().display[1],"Sword");
assert.equal(furnish("feed",[],0).companions.rat.xp,5);
assert.equal(furnish("feed",[],60000).produce,4);
assert.equal(furnish("visit",[],360000).star,false);
recordKill(false,5);
assert.equal(loadHome().trophies,0);
for(let w=5;w<=35;w+=5)recordKill(true,w);
assert.equal(loadHome().trophies,127);
assert.equal(furnish("visit",[],0).star,false);
assert.equal(furnish("visit",[],360000).star,true);
assert.equal(furnish("visit",[],360000).produce,2);
assert.equal(furnish("feed",[],480000).produce,2);
const next=loadHome();next.companions.rat.xp=12;saveHome(next);assert.equal(furnish("feed",[],480000).produce,1);
console.log("Legacy, rain, harvest, decor, trophies, daily feeding and night quest passed");
