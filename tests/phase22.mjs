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
const {awakenings,evolve,extract}=await import("../src/game/dungeon.ts");
for(const id of Object.keys(awakenings)){
  let g=arena(id);
  assert.equal(tick(g,{awaken:true}).awake,0);
  for(let i=0;i<600 && g.charge!==100;i++){
    g.actors[1].x=g.actors[0].x+.55;
    g=tick(g);
  }
  assert.equal(g.charge,100,id);
  g.attackCd=0;
  g.actors[1].x=g.actors[0].x+.55;
  g.actors.push({...g.actors[1],id:999,x:g.actors[1].x+.6});
  const p=g.actors[0];
  p.hp=5;p.mana=0;
  g=tick(g,{awaken:true});
  assert.equal(g.awake,6);assert.equal(g.charge,0);
  if(id==="knight")assert.ok(g.actors[1].statuses.some(s=>s.id==="exposed"));
  if(id==="wizard"){assert.equal(g.element,1);assert.equal(g.actors[0].mana,p.maxMana);}
  if(id==="cleric")assert.equal(g.actors[0].hp,14);
  if(id==="archer"||id==="fatfish")assert.ok(g.actors[2].hp<5000);
  if(id==="berserker")assert.ok(g.attackCd<.32);
  if(id==="assassin")assert.ok(tick(g,{dodge:true}).dodgeCd<.4);
  if(id==="fatfish"){
    g.attackCd=0;
    g.actors[1].x=g.actors[0].x+3;g.actors[2].x=g.actors[0].x+4;
    const ranged=tick(g,{toggleMode:true});
    assert.equal(ranged.basinShots[0].splash,1.55);
  }
  g.attackCd=20;
  for(let i=0;i<400;i++)g=tick(g);
  assert.equal(g.awake,0);
  assert.equal(evolve(g,"flow"),g);
  g.wave=5;g.rest=true;
  const up=evolve(g,"power");assert.equal(evolve(up,"flow").evolution,"power");
  assert.equal(extract(up).evolution,undefined);
  console.log(id,"charge, activation, effect, expiry, evolution OK");
}
Math.random=()=>.55;
const h=arena();h.attackCd=4;
const skill=h.actors[0].skills[0];
const cast=path=>tick({...h,evolution:path},{skill});
const normal=cast(undefined),flow=cast("flow"),power=cast("power");
assert.ok(flow.actors[0].stamina>normal.actors[0].stamina||flow.actors[0].mana>normal.actors[0].mana);
assert.ok(power.actors[1].hp<normal.actors[1].hp);
const {specialize,ultimateName}=await import("../src/game/dungeon.ts");
for(const id of [...Object.keys(awakenings),"salvo"]){
  const ranged=id==="salvo";
  const g=arena(ranged?"fatfish":id);
  g.charge=100;g.attackCd=20;
  const active=tick(g,{awaken:true});
  assert.ok(!active.spent);
  const cast=tick(active,{awaken:true,toggleMode:ranged});
  assert.ok(cast.spent);
  assert.equal(cast.ultFx.toss,ranged);
  assert.ok(cast.actors[1].hp<5000);
  const again=tick(cast,{awaken:true});
  assert.equal(again.actors[1].hp,cast.actors[1].hp);
  assert.equal(again.ultFx.start,cast.ultFx.start);
  const noTarget=structuredClone(active);
  noTarget.actors[1].x+=12;
  assert.ok(!tick(noTarget,{awaken:true}).spent);
  const camp={...g,rest:true,wave:10};
  for(const path of ["power","flow"]){
    const branch=evolve(camp,path);
    assert.equal(specialize({...branch,wave:5},"burst").mastery,undefined);
    const burst=specialize(branch,"burst");
    assert.equal(specialize(burst,"tempo").mastery,"burst");
    const boosted=tick({...active,mastery:burst.mastery},{awaken:true,toggleMode:ranged});
    assert.ok(boosted.actors[1].hp<cast.actors[1].hp);
    const tempo=specialize(branch,"tempo");
    assert.equal(tick({...cast,awake:.0001,mastery:tempo.mastery}).charge,35);
    assert.equal(extract(tempo).mastery,undefined);
  }
  console.log(id,ultimateName(cast,cast.actors[0]),"single cast, no target, mastery OK");
}
const rest={...arena(),wave:5,rest:true,charge:72};
assert.equal(nextWave(rest).charge,72);
