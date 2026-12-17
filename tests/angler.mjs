import assert from "node:assert/strict";
import {rig,pose,drive,flourish} from "../src/components/angler.ts";
const profiles=new Set(),casts=new Set();
for(const hero of ["knight","archer","wizard","assassin","cleric","berserker","fatfish","hajimi"]){
  const r=rig(hero),fight={phase:"fight",force:0};
  for(let i=0;i<60;i++)drive(r,fight,true,1/60);
  assert.ok(r.speed>0&&r.grip>.99);
  profiles.add(JSON.stringify(pose(r,.8)));
  casts.add(JSON.stringify(flourish(hero,.65,.2,.3)));
  for(let i=0;i<20;i++)drive(r,fight,false,1/60);
  assert.ok(r.speed>=0&&r.speed<.03&&r.grip<.1);
  const free=r.speed;
  for(let i=0;i<20;i++)drive(r,{...fight,force:22},false,1/60);
  assert.ok(r.speed>=0&&r.speed<free);
  for(let i=0;i<60;i++)drive(r,null,false,1/60);
  assert.ok(Math.abs(r.speed)<.001);
}
assert.equal(profiles.size,8);assert.equal(casts.size,8);
console.log("Eight distinct grips and casting poses, anti-reverse, surge and braking passed");
