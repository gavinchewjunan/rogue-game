import {readFileSync} from 'node:fs';
import {stripTypeScriptTypes} from 'node:module';
import assert from 'node:assert/strict';
const src=readFileSync('src/components/rogue-game.tsx','utf8');
const art=src.slice(src.indexOf('const guardianTitles='),src.indexOf('const folkAtlas='));
const [render,pose]=Function("loadCanvasImage",stripTypeScriptTypes(art)+";return [guardianSprite,guardianPose]")(url=>{
  const bytes=readFileSync("public"+url);
  return {complete:true,naturalWidth:bytes.readUIntLE(24,3)+1,naturalHeight:bytes.readUIntLE(27,3)+1};
});
let draws=0;
const c={save(){},restore(){},translate(){},scale(){},drawImage(_,x,y,w,h,dx,dy,dw,dh){
  assert.ok(x>=0&&y>=0&&w>40&&h>25&&x+w<=800&&y+h<=480);
  assert.equal(dy+dh,0);
  draws++;
}};
for(let k=0;k<7;k++)for(let stage=1;stage<=3;stage++)for(let i=0;i<5;i++)
  for(const left of [true,false])assert.ok(render(c,k,stage,i,0,0,100,left));
assert.equal(draws,210);
assert.equal(pose(true,false,true,.25),2);
assert.equal(pose(false,true,true,.25),3);
console.log("210 guardian draws passed");
