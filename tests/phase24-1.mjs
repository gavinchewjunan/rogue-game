// node tests/phase24-1.mjs (Node 24)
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
const {awakenings,evolve,extract}=await import("../src/game/dungeon.ts");
const {specialize,leaveCamp}=await import("../src/game/dungeon.ts");
const {readFileSync}=await import("node:fs");
const {stripTypeScriptTypes}=await import("node:module");
const ui=readFileSync(new URL("../src/components/rogue-game.tsx",import.meta.url),"utf8");
const frameCode=ui.slice(ui.indexOf("function awakenedFrame("),ui.indexOf("const cascadeColors"));
const drawFrame=Function("awakenedSheets","safeCell",stripTypeScriptTypes(frameCode)+";return awakenedFrame")(Object.fromEntries(Object.keys(awakenings).map(id=>[id,{}])),(_,i)=>i);
function frame(g,pose){
  let frame;
  const ctx={save(){},restore(){},translate(){},scale(){},drawImage(_,x,y){frame=x/128+y/32}};
  drawFrame(ctx,g,g.actors[0].classId,0,0,64,pose,0);return frame;
}
let frozen=0, stopped=0;
for(const id of [...Object.keys(awakenings),"salvo"]){
  for(const wave of [1,5,10]){
    let g=arena(id==="salvo"?"fatfish":id);
    if(id==="salvo")g.fatfishMode="ranged";
    g.wave=wave;g.charge=100;g.actors[1].hp=1;
    if(wave===10)g.evolution="flow";
    g=tick(g,{awaken:true});
    for(let i=0;i<10&&!g.rest&&!g.fork;i++)g=tick(g);
    assert.ok(g.rest||g.fork,id);
    const start=g,frames=new Set();
    for(let j=0;j<90;j++){
      g=tick(g,{x:1,awaken:true,dodge:true});
      if(j>=45)frames.add(frame(g,wave>1?"idle":"run"));
    }
    if(g.clock===start.clock)stopped++;
    if(frames.size<2||[...frames].some(n=>Math.floor(n/4)!==(wave>1?0:1)))frozen++;
    if(wave>1){
      assert.equal(g.actors[0].x,start.actors[0].x);
      assert.equal(g.gold,start.gold);
      g=wave===5?evolve(g,"power"):specialize(g,"tempo");
      assert.equal(wave===5?g.evolution:g.mastery,wave===5?"power":"tempo");
      g=leaveCamp(g);assert.ok(g.fork);
    }
    assert.equal(g.awake,start.awake);
    const x=g.actors[0].x;
    g=tick(g,{x:-1});assert.ok(g.actors[0].x<x);
  }
}
console.log({stopped,frozen});
assert.equal(stopped+frozen,0);
for(const id of [...Object.keys(awakenings),"salvo"]){
  const ranged=id==="salvo";
  let g=arena(ranged?"fatfish":id);
  if(ranged)g.fatfishMode="ranged";
  g.wave=5;g.charge=100;g.attackCd=2;
  g=tick(g,{awaken:true});
  g.actors[1].hp=1;
  g=tick(g,{awaken:true});
  assert.ok(g.rest&&g.ultFx,id);
  const before=g;
  for(let i=0;i<780;i++)g=tick(g);
  assert.equal(g.ultFx,undefined);assert.equal(g.swing,undefined);
  assert.equal(g.awake,before.awake);assert.ok(g.spent);
  assert.equal(g.gold,before.gold);
  g=leaveCamp(evolve(g,"flow"));
  for(let i=0;i<260&&!g.fork.near;i++)g=tick(g,{y:-1});
  assert.equal(g.fork.near.kind,"cave");
  g=tick(g,{interact:true});
  for(let i=0;i<68;i++)g=tick(g);
  assert.equal(g.wave,6);assert.equal(g.evolution,"flow");
  assert.equal(g.gold,before.gold);
  assert.ok(g.awake<before.awake);
  assert.ok(frame(g,"idle")<4);
}
console.log("All classes and Basin Salvo: ultimate kill, long rest, progression, exit and combat resume passed");
