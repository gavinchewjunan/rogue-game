// node tests/phase25.mjs (Node 24)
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
const {ultimatePreview,awakenings}=await import("../src/game/dungeon.ts");
for(const name of [...Object.keys(awakenings),"salvo"]){
 const g=arena(name==="salvo"?"fatfish":name);
 if(name==="salvo")g.fatfishMode="ranged";
 const [p,first]=g.actors;
 g.awake=4;g.attackCd=3;
 const range=ultimatePreview(g,p).range;
 for(let i=1;i<=11;i++)g.actors.push({...first,id:800+i,x:p.x+.6+i*.16,hp:i===4?400:5000});
 g.actors.push({...first,id:900,x:p.x+range+.1});
 const predicted=ultimatePreview(g,p);
 assert.equal(predicted.targets.length,{knight:8,archer:6,wizard:6,assassin:1,cleric:6,berserker:10,hajimi:9,fatfish:8,salvo:6}[name]);
 if(name==="assassin")assert.equal(predicted.targets[0].id,804);
 const actual=tick(g,{awaken:true});
 assert.deepEqual(actual.ultFx.points,predicted.targets.map(({x,y})=>({x,y})));
 assert.equal(actual.spent,true);
 g.actors=[p,g.actors.at(-1)];
 assert.equal(ultimatePreview(g,p).targets.length,0);
 assert.ok(!tick(g,{awaken:true}).spent);
 if(name==="cleric"){
   p.hp-=7;
   assert.equal(ultimatePreview(g,p).healing,7);
   const healed=tick(g,{awaken:true});
   assert.equal(healed.actors[0].hp,p.maxHp);
   assert.equal(healed.spent,true);
 }
}
const {playImpact}=await import("../src/game/feedback.ts");
const tones=[];
const param={setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}};
const audio={state:"running",currentTime:10,createGain:()=>({gain:param,connect(){}}),createOscillator:()=>({frequency:param,connect:x=>x,start(){tones.push(1)},stop(){}})};
const cue=(prev,next)=>playImpact(audio,prev,{zone:"dungeon",...next});
cue({charge:99},{charge:100});cue({charge:100},{charge:100});
cue({awake:1.51},{awake:1.5});cue({awake:1.5},{awake:1.4});
cue({awake:1.51},{awake:1.5,spent:true});
cue({awake:1.51},{awake:1.5,rest:true});
assert.equal(tones.length,2);
console.log("Target forecasts, low-HP priority, out-of-range, healing and audio transitions passed");
