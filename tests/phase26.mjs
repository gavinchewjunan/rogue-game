// node tests/phase26.mjs (Node 24)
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
const base=arena();
const roll=Math.random;
try{
  Math.random=()=>.17;
  const g=nextWave({...base,rest:true});
  assert.equal(g.actors.find(a=>a.id===g.contract.target).kind,"cultist");
  assert.equal(nextWave({...g,wave:4,rest:true}).contract,undefined);
}finally{Math.random=roll}
function run(target,until,chain=0){
  const g=arena(),e=g.actors[1];
  g.contract={target:target?e.id:null,until:g.clock+until};
  g.chain=chain;g.chainUntil=g.clock+2;
  e.hp=1;
  return tick(g);
}
const win=run(true,9),expired=run(true,-1);
assert.ok(win.contract?.paid);
assert.equal(expired.contract,undefined);
assert.equal(win.gold-expired.gold,18);
assert.equal(win.falls[0].kind,"spider");
assert.ok(run(false,9,2).contract?.paid);
assert.equal(run(false,9,0).contract,undefined);
assert.equal(tick(win).gold,win.gold);
console.log("Phase 26 OK");
import {readFileSync} from "node:fs";
import {stripTypeScriptTypes} from "node:module";
const source=readFileSync("src/components/rogue-game.tsx","utf8");
const art=source.slice(source.indexOf("const monsterArt="),source.indexOf("const creatureRows:"));
const [draw,kinds]=Function("loadCanvasImage",stripTypeScriptTypes(art)+";return [monsterFrame,monsterKinds]")(url=>{
  const file=readFileSync("public"+url);
  assert.equal(file.toString("ascii",8,12),"WEBP");
  assert.equal(file.readUIntLE(24,3)+1,768);
  assert.equal(file.readUIntLE(27,3)+1,384);
  return {complete:true,naturalWidth:768};
});
assert.equal(kinds.length,9);
for(const kind of kinds){
  let edge=0;
  const ctx={save(){},restore(){},scale(){},translate(){},drawImage(_,x,y,w,h){
    assert.equal(x,edge);assert.ok(w>0&&y>=0&&y+h<=384);edge+=w;
  }};
  for(let i=0;i<6;i++)assert.ok(draw(ctx,kind,i,0,0,100,false));
  assert.equal(edge,768);
}
console.log("54 frame bounds passed");
