import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {stripTypeScriptTypes} from "node:module";
const ui=readFileSync(new URL("../src/components/rogue-game.tsx",import.meta.url),"utf8");
const classes="knight archer assassin cleric wizard berserker fatfish hajimi".split(" ").map(id=>({id}));
const code=ui.slice(ui.indexOf("const awakenedSheets:"),ui.indexOf("const cascadeColors"));
const dispatch=ui.slice(ui.indexOf("    const transformed=a.kind"),ui.indexOf("    const flash = a.kind"));
const draw=Function("CLASSES","loadCanvasImage","safeCell",stripTypeScriptTypes(code)+
  "return function(ctx,g,a,playerPose,attackProgress){const actorX=0,actorY=0,tile=50;"+stripTypeScriptTypes(dispatch)+";return drawn;}")(classes,path=>path,(_,i)=>i);
assert.ok(!ui.includes("paintAwakening"));
let total=0;
for(const {id} of classes){
 for(let row=0;row<(id==="hajimi"?8:3);row++)for(let i=0;i<4;i++)for(const dir of [-1,1]){
  const progress=(i+.5)/4,clock=row===0?progress:row===1?progress*.4:10;
  const g={clock,awake:4,aimX:dir,starMode:row===3};
  if(row===4)g.awakeStart=clock-progress*.48;
  if(row===5)g.castFx={time:clock-progress*.42};
  if(row===6)g.ultFx={start:clock-progress*.72};
  if(row===7)g.hurtUntil=clock+.32*(1-progress);
  const calls=[];
  const ctx={save(){},restore(){},translate(){},scale(){},drawImage(path,x,y){calls.push([path,x/128+y/32])}};
  assert.ok(draw(ctx,g,{kind:"player",classId:id},["idle","run","attack","attack","idle","idle","idle","hurt"][row],progress));
  assert.deepEqual(calls,[[`/aw-${id}${row>=4?"-magic":""}.webp`,row%4*4+i]]);
  total++;
 }
}
console.log(total,"single-layer draws passed, both directions, 32 Hajimi cells");
