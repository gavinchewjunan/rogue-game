// node tests/phase19.mjs (Node 24)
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
const {loadHome,saveHome}=await import("../src/game/home.ts");
const home=loadHome();
saveHome({...home,petBond:4});
saveHome({...home,petBond:6});
data.set("rogue-home","{");
assert.equal(loadHome().petBond,4);
data.set("rogue-save",JSON.stringify({version:1,classId:"archer",gold:82}));
assert.equal(continueGame().gold,82);
const hero=newGame("wizard");
hero.gold=55;
assert.ok(saveProgress(hero));
data.set("rogue-save","broken");
assert.equal(continueGame().gold,82);
assert.ok(saveProgress(hero));
assert.ok(saveProgress(hero));
assert.equal(JSON.parse(data.get("rogue-save-backup")).gold,82);
const write=localStorage.setItem;
localStorage.setItem=()=>{throw Error("quota")};
hero.gold++;
assert.equal(saveProgress(hero),false);
localStorage.setItem=write;
assert.equal(continueGame().gold,55);
const {safeCell}=await import("../src/game/frames.ts");
const pixels=new Uint8ClampedArray(512*512*4);
globalThis.document={createElement:()=>({getContext:()=>({drawImage(){},getImageData:()=>({data:pixels})})})};
const atlas={naturalWidth:512,naturalHeight:512,complete:true};
assert.equal(safeCell({...atlas},0),-1);
pixels.fill(255,512*128*4,512*256*4);
assert.equal(safeCell(atlas,1),4);
assert.equal(safeCell(atlas,7),7);
for(const id of ["knight","archer","wizard","assassin","cleric","berserker","fatfish"]){
  const enter=()=>{
    const town=newGame(id);
    town.room={id:"gate",x:.5,y:.55};
    const result=liveTick(town,{x:0,y:0,interact:true},1/60);
    assert.equal(result.zone,"dungeon");
    return result;
  };
  let g=enter(), ranged=false;
  const frames=id==="fatfish"?108000:3600;
  for(let i=0;i<frames;i++){
    if(g.zone!=="dungeon"||g.over)g=enter();
    if(g.draft?.length)g=chooseBlessing(g,g.draft[0]);
    if(g.rest)g=nextWave(g);
    if(g.fork){const gate=g.fork.gates[0],h=g.actors.find(a=>a.id===g.playerId);g=tickFork(g,h,gate,liveTick);continue;}
    const p=g.actors.find(a=>a.id===g.playerId);
    assert.ok(Number.isFinite(p.hp+p.x+p.y+g.clock));
    g=liveTick(g,{x:Math.cos(i/80),y:Math.sin(i/80),dodge:i%100===0,skill:i%120===0?p.skills[0]:null,toggleMode:i%90===0},1/60);
    ranged ||= g.fatfishMode==="ranged";
  }
  if(id==="fatfish")assert.ok(ranged);
  console.log(id,frames,"ticks passed");
}
function tickFork(g,h,gate,liveTick){
  return liveTick(g,{x:gate.x-h.x,y:gate.y-h.y,interact:true},1/60);
}
