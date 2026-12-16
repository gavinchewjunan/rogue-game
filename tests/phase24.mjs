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
const {catProgress,hurdles,trailSpeed}=await import("../src/game/dungeon.ts");
let g=newGame();
function step(input={}){g=tick(g,input)}
function press(){step({interact:true})}
for(let i=0;i<400&&!g.trial;i++)step({x:-1});
assert.equal(g.trial?.stage,"shrine");
press();assert.equal(g.trial.stage,"shrine");
for(let i=0;i<130;i++)step({x:1});
for(let i=0;i<4;i++)press();
assert.equal(g.trial.stage,"run");
while(g.trial.stage==="run")step();
assert.equal(g.trial.stage,"lost");assert.equal(catProgress(),0);
press();
while(g.trial.stage==="run"){
 const a=g.trial;
 step({dodge:hurdles.some(d=>d>a.distance&&d-a.distance<.39*trailSpeed(a.distance))});
}
assert.equal(g.trial.stage,"ready");assert.equal(catProgress(),1);
press();
for(let i=0;i<1500&&g.trial.stage==="duel";i++)step();
assert.equal(g.trial.stage,"ready");assert.equal(catProgress(),1);press();
for(let i=0;i<1800&&g.trial.stage==="duel";i++){const a=g.trial;step({x:a.cycle>.55&&a.cycle<1.14?(a.mark>.55?-1:1):1,dodge:a.cycle>.22&&a.cycle<.31,interact:i%27===0});}
assert.equal(g.trial.stage,"won");assert.equal(catProgress(),2);
press();assert.ok(!g.trial);
g=newGame("hajimi");saveProgress(g);assert.equal(continueGame().actors[0].classId,"hajimi");
g.room={id:"gate",x:.5,y:.55};press();
const p=g.actors[0],e=g.actors.find(a=>a.kind==="spider");
Object.assign(e,{x:p.x+3,y:p.y,hp:500,maxHp:500});g.actors=[p,e];
step({toggleMode:true});assert.ok(g.starMode&&g.actors[1].hp<500);
step({skill:"cleave"});assert.ok(g.castFx);
g.charge=100;step({awaken:true});step({awaken:true});assert.equal(g.ultFx.id,"hajimi");
console.log("Hajimi trial, retries, unlock, save, comet, nova and ultimate passed");
