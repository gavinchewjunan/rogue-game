// node tests/phase24-2.mjs (Node 24)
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
const {catProgress,trailBest,trailSpeed}=await import("../src/game/dungeon.ts");
let g=newGame();
function step(input={}){g=tick(g,input)}
function press(){step({interact:true})}
function visit(){
 for(let i=0;i<450&&!g.trial;i++)step({x:-1});
 assert.equal(g.trial.stage,"shrine");
 for(let i=0;i<130;i++)step({x:1});
 press();
}
function jump(){
 const a=g.trial;
 step({dodge:a.crystals.some(c=>c.d>a.distance&&c.d-a.distance<.39*trailSpeed(a.distance))});
}
visit();step({endless:true});assert.equal(g.trial.stage,"talk");
press();press();press();assert.equal(g.trial.hp,2);
while(g.trial.stage==="run")jump();
assert.equal(catProgress(),1);
step({exitTrial:true});visit();assert.equal(g.trial.stage,"ready");
const initial=g.gold;
step({endless:true});
for(let i=0;i<60*120;i++){
 jump();assert.equal(g.trial.stage,"run");assert.ok(g.trial.crystals.length<=15);
}
assert.equal(g.gold,initial+96);
assert.equal(g.trial.score,1200);
while(g.trial.stage==="run")step();
assert.equal(g.trial.stage,"result");assert.equal(catProgress(),1);
const best=trailBest(),gold=g.gold;
assert.ok(best>=1200);
for(let i=0;i<120;i++)step();
assert.equal(g.gold,gold);
step({endless:true});for(let i=0;i<660;i++)jump();
step({exitTrial:true});assert.equal(g.gold,gold+8);assert.equal(trailBest(),best);
saveProgress(g);g=continueGame();assert.equal(g.gold,gold+8);
visit();press();assert.equal(g.trial.stage,"duel");
console.log("First clear gate, revisit, 120s endless, score, rewards, loss, exit, reload, duel passed");
