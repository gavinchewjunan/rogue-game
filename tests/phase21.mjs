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
const {fuse,canFuse,freeStacks,rollDraft,redrawBlessings,blessings,pairs,dodgeCost,extract}=await import("../src/game/dungeon.ts");
assert.equal(blessings.length,60);
assert.equal(pairs.length,10);
const seen=new Set();
for(let i=0;i<1000;i++){
  const runes=Array.from({length:i%19},(_,j)=>6+j);
  const draft=rollDraft({runes,wave:i%10+1});
  const g={runes,draft,wave:4,actors:[]};
  const reroll=redrawBlessings(g);
  assert.equal(redrawBlessings(reroll),reroll);
  assert.equal(new Set([...draft,...reroll.draft]).size,6);
  for(const group of [draft,reroll.draft]){
    assert.equal(group.length,3);
    assert.ok(group.filter(n=>n>=18&&n<24).length<=1);
    for(const id of group){
      seen.add(id);
      assert.ok(!runes.includes(id)&&blessings[id]);
    }
  }
  assert.equal(chooseBlessing(g,999),g);
  assert.equal(chooseBlessing(g,draft[0]).runes.at(-1),draft[0]);
}
assert.equal(seen.size,60);
for(const id of seen){
  let g=arena();g.runes=[id];
  for(let i=0;i<100;i++)g=tick(g);
  assert.ok(Number.isFinite(g.actors[0].hp+g.actors[1].hp));
  assert.ok(!extract(g).runes?.length);
}
let g=arena();g.runes=[6,7,8,11];g=fuse(g,3,0,.1);
g.actors.push({...g.actors[1],id:999,x:g.actors[1].x+1});
g=tick(g);
assert.equal(g.actors[2].hp,4992);
assert.ok(!g.actors[2].statuses.some(s=>s.id==="slow"));
assert.equal(g.actors[1].burnTicks,2);
assert.equal(dodgeCost({runes:[10,11]}),4);
assert.equal(dodgeCost({runes:[20]}),6);
g=arena();g.runes=[11];g.actors[0].hp-=8;
g.actors=[g.actors[0]];
g=tick(g);
assert.ok(g.fork);
Object.assign(g.actors[0],{x:16.5,y:2.5});
g.fork.gates[0].room="vault";
g=liveTick(g,{...idle,interact:true},1/60);
for(let i=0;i<66;i++)g=tick(g);
assert.equal(g.draft.length,3);
assert.equal(g.actors[0].hp,g.actors[0].maxHp-4);
assert.equal(tick(g),g);
console.log("Draft, redraw, all cards, extraction, fusion, wave heal and pause passed");
const {rarity}=await import("../src/game/dungeon.ts");
for (const [tier,count] of Object.entries({Basic:36,Epic:12,Legendary:6,Curse:6}))
  assert.equal(blessings.filter((_,i)=>rarity(i,false)===tier).length,count);
let seed=9187;
Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
for(const wave of [1,4,12]){
  const rates={};let link=0;
  for(let i=0;i<5000;i++){
    const draft=rollDraft({wave,runes:[6]});
    for(const n of draft){
      const name=rarity(n,false);
      rates[name]=(rates[name]??0)+1;
    }
    if(draft.some(n=>[7,8,11].includes(n)))link++;
  }
  assert.ok(link>1500);
  console.log(wave,rates,"matches",link);
}
for(let school=0;school<6;school++){
  let g=arena();g.runes=[6+school,24+school,48+school];
  g.actors.push({...g.actors[1],id:999,x:g.actors[1].x+1});
  for(let i=0;i<600;i++){
    g.actors[1].x=g.actors[0].x+.5;
    g=tick(g);
    assert.ok((g.fusionFx??[]).length<=8);
  }
  console.log("school",school,"10s total damage",10000-g.actors[1].hp-g.actors[2].hp);
}
const full={wave:45,runes:Array.from({length:54},(_,i)=>i+6)};
const offer=rollDraft(full);
assert.equal(new Set([...offer,...rollDraft(full,offer)]).size,6);
g=arena();g.wave=5;g.draft=[59,11,37];g.actors[0].hp-=12;g.actors[0].mana=0;
assert.equal(chooseBlessing(g,59).actors[0].hp,g.actors[0].maxHp-2);
assert.equal(chooseBlessing(g,11).actors[0].hp,g.actors[0].maxHp-8);
assert.equal(g.actors[0].hp,g.actors[0].maxHp-12);
for(const [i,[a,b]] of pairs.entries()){
  const base={...arena(),runes:[a,b,59]};
  for(const [risk,threshold] of [[0,.85],[1,.4]]){
    const win=fuse(base,i,risk,threshold-.0001);
    assert.equal(win.fused[i],risk+1);
    assert.equal(canFuse(win,i),false);
    assert.equal(freeStacks(win,a),0);
    assert.deepEqual(fuse(base,i,risk,threshold).runes,[59]);
    assert.deepEqual(base.runes,[a,b,59]);
    assert.equal(fuse(win,i,0,0),win);
    if(i===8)assert.equal(dodgeCost(win),risk?2:3);
    if(i===3||i===4){
      win.actors.push({...win.actors[1],id:999,x:win.actors[1].x+1});
      const target=tick(win).actors[2];
      if(i===3)assert.equal(target.hp,risk?4984:4992);
      else assert.equal(target.statuses.find(s=>s.id==="slow").turns,risk?2.5:1);
    }
  }
}
g=fuse({...arena(),runes:[6,7,8]},3,1,0);
assert.equal(canFuse(g,4),false);
assert.equal(canFuse(g,9),false);
assert.deepEqual(fuse({...arena(),runes:[0,4,4]},0,0,.9).runes,[4]);
console.log("All 10 recipes: two odds boundaries, material loss and locks passed");
const {draftRecipes}=await import("../src/game/dungeon.ts");
for(const [i,[a,b]] of pairs.entries()){
  for(const [old,pick] of [[a,b],[b,a]]){
    const before={...arena(),runes:[old],draft:[pick,45,46]};
    assert.deepEqual(draftRecipes(before,pick),[i]);
    const kept=chooseBlessing(before,pick);
    assert.equal(kept.draft,undefined);
    assert.deepEqual(kept.runes,[old,pick]);
    assert.deepEqual(before.runes,[old]);
    assert.deepEqual(fuse(kept,i,1,.99).runes,[]);
    assert.equal(fuse(kept,i,0,.1).fused[i],1);
  }
}
assert.deepEqual(draftRecipes({...arena(),runes:[7,8,11],draft:[6,45,46]},6),[3,5,9]);
console.log("Immediate card choices, keep, success, failure and multiple paths passed");
