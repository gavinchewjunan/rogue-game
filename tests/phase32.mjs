// node tests/phase32.mjs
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
const {loadHome,saveHome,setPet,recordKill,petLevel,petVisible}=await import("../src/game/home.ts");
const {adoptPet,player}=await import("../src/game/dungeon.ts");
const legacy={...loadHome(),pet:"rat",petBond:7};delete legacy.companions;
saveHome(legacy);
assert.equal(loadHome().companions.rat.bond,7);
let town=newGame();town.focus="kennel";town.gold=100;
town=adoptPet(town,"dragon");assert.equal(loadHome().pet,"rat");
town=adoptPet(town,"moth");assert.equal(town.gold,70);
town=adoptPet(town,"rat");assert.equal(town.gold,70);assert.equal(loadHome().petBond,7);
for(let i=0;i<3;i++)recordKill(true,5);
assert.ok(petVisible(loadHome(),"dragon"));
town=adoptPet(town,"dragon");assert.equal(loadHome().pet,"dragon");
for(let i=0;i<40;i++)recordKill(false,1);
assert.equal(petLevel(loadHome().companions.dragon.xp),5);
for(const id of ["dragon","rat","moth","dove"]){
 setPet(id);
 let g=arena();assert.equal(g.pet,id);g.attackCd=8;g.terrain=[];
 g.companion={x:player(g).x,y:player(g).y,next:0,left:false};
 const normal=tick(g),boost=tick({...g,awake:4});
 assert.ok(normal.actors[1].hp<5000&&boost.actors[1].hp<normal.actors[1].hp);
 assert.ok(boost.companion.next<normal.companion.next);
 assert.equal(g.companion.next,0);
 assert.equal(normal.actors[1].hp,tick(normal).actors[1].hp);
 g.actors[1].hp=1;
 const cleared=tick(g);
 assert.ok(cleared.fork);assert.equal(cleared.chain,1);
 assert.equal(cleared.actors.filter(a=>a.kind==="chest").length,0);
}
let g=arena();g.terrain=[];g.attackCd=9;
const shoot=(s,dmg)=>{s.shots=[{x:player(s).x,y:player(s).y,vx:0,vy:0,dmg,life:1}];return tick(s)};
g=shoot(g,2);assert.ok(g.guard);
g.hurtUntil=0;g=shoot(g,500);
assert.ok(player(g).alive&&!g.guard&&g.iframe>0);
console.log("Migration, free swaps, unlock, evolution, 4 attacks, synergy and dove rescue passed");
setPet("dragon");
g=arena();g.wave=g.floor=5;g.terrain=[];g.attackCd=8;
Object.assign(g.actors[1],{rank:"boss",hp:1,phase:3});
g.companion={x:player(g).x,y:player(g).y,next:0,left:false};
g=tick(g);assert.ok(g.execution);
for(let i=0;i<55;i++)g=tick(g);
assert.ok(g.rest);
assert.equal(g.actors.filter(a=>a.kind==="chest").length+g.pocket.filter(it=>it?.relic).length,1);
import {readFileSync} from "node:fs";
import {stripTypeScriptTypes} from "node:module";
const src=readFileSync("src/components/rogue-game.tsx","utf8");
const block=src.slice(src.indexOf("const petArt="),src.indexOf("function paintCompanion("));
const draw=Function("loadCanvasImage",stripTypeScriptTypes(block)+";return petFrame")(url=>{
 const buf=readFileSync("public"+url);
 assert.equal(buf.readUIntLE(24,3)+1,768);assert.equal(buf.readUIntLE(27,3)+1,512);
 return {complete:true,naturalWidth:768};
});
let count=0;
const ctx={save(){},translate(){},scale(){},restore(){},drawImage(_,x,y,w,h){
 assert.ok(x>=0&&y>=0&&w>100&&h>100&&x+w<=768&&y+h<=512);count++;
}};
for(let i=0;i<4;i++)for(let pose=0;pose<3;pose++)for(const evo of [false,true])
 for(const left of [false,true])draw(ctx,i,pose,evo,0,0,48,left);
assert.equal(count,48);
console.log("Boss last-hit, single cache, and 48 sprite draws passed");
