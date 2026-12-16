// node tests/phase27.mjs (Node 24)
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
const {usePocket,weaponLabel}=await import("../src/game/dungeon.ts");
for(let wave=5;wave<=35;wave+=5){
  const start=arena("fatfish");
  start.actors.length=1;
  let g=nextWave({...start,rest:true,wave:wave-1});
  const boss=()=>g.actors.find(a=>a.rank.includes("boss"));
  const x=boss().x;
  for(let i=0;i<50;i++)g=tick(g);
  assert.equal(boss().x,x);
  boss().hp=Math.ceil(boss().maxHp*.55);
  for(let i=0;i<10;i++)g=tick(g);
  assert.equal(boss().phase,2);
  assert.ok(g.hazards.some(h=>h.fractured));
  g.iframe=10;
  for(let i=0;i<74;i++)g=tick(g);
  assert.ok(g.hazards.some(h=>h.fractured&&h.kind==="seep"));
  boss().hp=Math.floor(boss().maxHp*.14);
  g=tick(g);
  assert.equal(boss().phase,3);
  g.actors=g.actors.filter(a=>a.id===g.playerId||a.rank.includes("boss"));
  const hero=g.actors.find(a=>a.id===g.playerId);
  Object.assign(boss(),{hp:1,x:hero.x+.45,y:hero.y,statuses:[{id:"stun",turns:5}]});
  g.arrivals=[];g.attackCd=0;g.awake=2;g.hazards=[];g.shots=[];
  g=tick(g);
  assert.ok(g.execution);
  assert.ok(!g.rest);
  for(let i=0;i<42;i++)g=tick(g);
  assert.ok(g.rest&&!g.execution);
  assert.equal(g.hazards.length,0);
  assert.equal(g.actors.filter(a=>a.name==="guardian chest").length+g.pocket.filter(it=>it?.relic).length,1);
  g.zone="town";g.focus="hearth";g.pocket[0]={kind:"sealed",tier:wave,relic:true,id:"test"};
  const random=Math.random;
  try{
    Math.random=()=>.04;
    const w=usePocket(g,0).pocket[0].weapon;
    assert.equal(w.rarity,"legend");
    assert.ok(weaponLabel(w,"zh").includes("王冠"));
  }finally{Math.random=random}
}
console.log("7 guardians, fractures, execution, rest and crown drops passed");
