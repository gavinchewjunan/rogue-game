// node tests/phase34.mjs
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
registerHooks({resolve(name,ctx,next) {
  return next(["./storage","./home"].includes(name) ? name+".ts" : name, ctx);
}});
const {harborForecast,harborTime}=await import("../src/game/home.ts");
for(let now=0;now<1440000;now+=1000){
  const f=harborForecast(now);
  for(const [delay,check] of [[f.rainIn,t=>t.rain],[f.nightIn,t=>t.phase===3]]){
    const at=now+1000*delay;
    assert.ok(check(harborTime(at)));
    if(delay) assert.ok(!check(harborTime(at-1)));
  }
  assert.notEqual(harborTime(now+1000*f.changesIn).phase,f.phase);
}
assert.equal(harborForecast(119999).rainIn,1);
console.log("Three harbor days and subsecond boundary passed");
