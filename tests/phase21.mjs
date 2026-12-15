// node tests/phase21.mjs (Node 24)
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
const {rollDraft,redrawBlessings,blessings,pairs,dodgeCost,extract}=await import("../src/game/dungeon.ts");
assert.equal(blessings.length,24);
assert.equal(pairs.length,10);
const seen=new Set();
for(let i=0;i<1000;i++){
  const runes=Array.from({length:i%19},(_,j)=>6+j);
  const draft=rollDraft({runes,wave:i%10+1});
  const g={runes,draft,wave:4};
  const reroll=redrawBlessings(g);
  assert.equal(redrawBlessings(reroll),reroll);
  assert.equal(new Set([...draft,...reroll.draft]).size,6);
  for(const group of [draft,reroll.draft]){
    assert.equal(group.length,3);
    assert.ok(group.filter(n=>n>=18).length<=1);
    for(const id of group){
      seen.add(id);
      assert.ok(!runes.includes(id)&&blessings[id]);
    }
  }
  assert.equal(chooseBlessing(g,999),g);
  assert.equal(chooseBlessing(g,draft[0]).runes.at(-1),draft[0]);
}
assert.equal(seen.size,24);
for(const id of seen){
  let g=arena();g.runes=[id];
  for(let i=0;i<100;i++)g=tick(g);
  assert.ok(Number.isFinite(g.actors[0].hp+g.actors[1].hp));
  assert.ok(!extract(g).runes?.length);
}
let g=arena();g.runes=[6,7,8,11];
g.actors.push({...g.actors[1],id:999,x:g.actors[1].x+1});
g=tick(g);
assert.equal(g.actors[2].hp,4992);
assert.ok(g.actors[2].statuses.some(s=>s.id==="slow"));
assert.equal(g.actors[1].burnTicks,2);
assert.equal(dodgeCost({runes:[10,11]}),3);
assert.equal(dodgeCost({runes:[20]}),6);
g=arena();g.runes=[11];g.actors[0].hp-=8;
g.actors=[g.actors[0]];
g=tick(g);
assert.equal(g.draft.length,3);
assert.equal(g.actors[0].hp,g.actors[0].maxHp-4);
assert.equal(tick(g),g);
console.log("Draft, redraw, all cards, extraction, fusion, wave heal and pause passed");
