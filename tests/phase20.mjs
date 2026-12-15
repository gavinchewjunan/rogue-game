// node tests/phase20.mjs (Node 24)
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
function shoot(g){
  const {x,y}=g.actors[0];
  g.shots=Array.from({length:3},()=>({x,y,vx:0,vy:0,life:1,dmg:2}));
}
for(const id of ["knight","archer","wizard","assassin","cleric","berserker","fatfish"]){
  let g=arena(id);
  const n=id==="knight"?4:3;
  for(let i=1;i<=n;i++){
    g.actors[1].x=g.actors[0].x+.55;
    do {g=tick(g)} while(g.combo?.count!==i && g.clock<4);
    assert.equal(g.combo?.count,i,id);
  }
  assert.ok(g.impacts.some(f=>f.heavy));
  assert.equal(g.stopTime,.078);
  shoot(g);g=tick(g);
  assert.equal(g.combo,undefined);
  console.log(id,"finisher + interruption OK");
}
let g=tick(arena());
assert.ok(g.swing);
shoot(g);g=tick(g,{dodge:true});
assert.equal(g.swing,undefined);
assert.equal(g.impacts.filter(f=>f.style==="dodge").length,1);
assert.equal(g.slowTime,.34);
assert.ok(g.dash>0);
g=arena();g.iframe=.45;
shoot(g);g=tick(g);
assert.ok(!g.slowTime);
g=arena();g.dodgeCd=.045;g.attackCd=2;
g=tick(g,{dodge:true});assert.ok(!g.dash);
g=tick(tick(g));assert.ok(g.dash>0);
for(let i=0;i<9;i++)g=tick(g);
assert.ok(g.iframe>0);
shoot(g);g=tick(g);assert.ok(!g.slowTime);
g=arena("fatfish");g.fatfishMode="ranged";
g.actors.push({...g.actors[1],id:9999});
g.actors[1].x+=.22;g.actors[2].x+=.22;
g=tick(g);assert.ok(!g.combo);
for(let i=0;i<5;i++)g=tick(g);
assert.equal(g.combo.count,1);
assert.ok(g.actors[1].hp<5000&&g.actors[2].hp<5000);
console.log("dodge, cancel, buffer, perfect window, basin splash OK");
