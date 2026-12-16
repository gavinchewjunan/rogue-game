// node tests/phase24-3.mjs (Node 24)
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
const {CLASSES,catProgress}=await import("../src/game/dungeon.ts");
data.set("rogue-star-cat-v1","1");
for(const {id} of CLASSES){
 let g=newGame(id);
 const step=(input={})=>{g=tick(g,input)};
 for(let i=0;i<400&&!g.trial;i++)step({x:-1});
 assert.equal(g.trial.stage,"shrine");
 const start=g.trial.x;
 for(let i=0;i<60;i++)step({x:1});
 const speed=g.trial.x-start;
 step({x:-1});step();
 const left=g.trial.left;
 for(let i=0;i<180&&g.trial.x<.59;i++)step({x:1});
 step({interact:true});step({interact:true});
 assert.equal(g.trial.stage,"duel");
 Object.assign(g.trial,{hp:1,mark:.22,cycle:1.11,height:.19,vy:1,cool:.28,moving:true});
 step();
 assert.equal(g.trial.stage,"ready");
 const height=g.trial.height;
 assert.equal(g.trial.hp,3);assert.equal(g.trial.cool,0);
 const spawn=g.trial.x;
 step({x:-1});assert.ok(g.trial.x<spawn&&g.trial.left);
 step({x:1});assert.ok(!g.trial.left);
 step({interact:true});assert.equal(g.trial.stage,"duel");
 Object.assign(g.trial,{hp:1,shot:g.trial.x,cycle:.7});
 step({interact:true});assert.equal(g.trial.stage,"ready");
 assert.equal(tick(g,{endless:true}).trial.endless,true);
 step({exitTrial:true});
 assert.ok(!g.trial&&g.zone==="town");
 const x=g.actors[0].x,t=g.clock;
 for(let i=0;i<30;i++)step({x:1});
 assert.ok(g.clock>t&&g.actors[0].x>x+1);
 assert.equal(catProgress(),1);
 console.log(id,{speed,left,height,returned:g.actors[0].x});
 assert.equal(height,0);assert.equal(left,true);assert.ok(speed>.17&&speed<.21);
}
