import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {stripTypeScriptTypes} from "node:module";
import {registerHooks} from "node:module";
registerHooks({resolve(n,c,next){return next(["./home","./storage"].includes(n)?n+".ts":n,c)}});
const {awakenings}=await import("../src/game/dungeon.ts");
const ui=readFileSync(new URL("../src/components/rogue-game.tsx",import.meta.url),"utf8");
const code=ui.slice(ui.indexOf("function drawAura("),ui.indexOf("function paintUltimate("));
const draw=Function("awakenings",stripTypeScriptTypes(code)+";return drawAura")(awakenings);
const render= (id,t,quiet=false,state={})=>{
 const ops=[];
 const ctx=new Proxy({},{get:(_,name)=>(...args)=>{
  for(const n of args)if(typeof n==="number")assert.ok(Number.isFinite(n));
  ops.push(name);if(name==="createRadialGradient")return {addColorStop(){}};
 }});
 draw(ctx,{zone:"dungeon",awake:6-t,awakeStart:10,clock:10+t,...state},id,40,60,52,quiet);
 if(ops.length){assert.equal(ops[0],"save");assert.equal(ops.at(-1),"restore");}
 assert.ok(!ops.includes("drawImage"));
 return ops;
};
for(const id of Object.keys(awakenings)){
 assert.ok(render(id,.1).includes("ellipse"));
 assert.ok(!render(id,.6).includes("ellipse"));
 assert.ok(render(id,5.95).includes("fill"));
 assert.ok(!render(id,.1,true).includes("ellipse"));
 assert.deepEqual(render(id,6),[]);
 assert.deepEqual(render(id,2,false,{fork:{travel:{}}}),[]);
 assert.deepEqual(render(id,1,false,{zone:"town"}),[]);
}
assert.ok(ui.indexOf("drawAura(ctx")<ui.indexOf("for(const foe of g.actors)"));
console.log("8 classes: burst, sustain, fade, travel, town and reduced motion passed");
