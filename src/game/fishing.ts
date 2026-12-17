import { harborTime } from "./home";
import { readSlot, writeSlot } from "./storage";
import { dockAction, type Game } from "./dungeon";

export const species = [
  ["灯芯鱼","Wick fish",8,9,0,.6],["潮纹鲈","Tide perch",11,13,0,2],
  ["夜渗银鱼","Seep silver",16,22,1,1],["深渊琉璃鱼","Glassfish",22,42,2,4],
  ["月影锦鲤","Moonveil koi",28,65,3,8],["银鳞鱼","Silverscale",10,12,0,1],
  ["蓝纹鲈鱼","Bluefin perch",17,29,1,5],["雷鳍鱼","Stormfin",24,52,2,7],
  ["幽月鱼","Ghost moon",30,79,3,12],["深海巨鲲","Abyss leviathan",45,165,4,180],
  ["小肥鱼","Little Fat Fish",33,99,5,6]
] as const;
export const colors=["#b9e2ed","#78efbf","#98adff","#ffbc63","#fa8baa","#e89eff"];
export const hints=[
  ["全天","Any time"],["清晨","Dawn"],["雨天","Rain"],["深夜","Night"],
  ["雨夜","Rainy night"],["大肥鱼出战，黄昏垂钓","Dusk as Big Fat Fish"]
] as const;
export type Gear="rod"|"line"|"bait";
export type Journal=Record<Gear,number>&{records:{count:number;best:number}[]};
const key="rogue-tide-v1";
const valid=(v:Journal)=>["rod","line","bait"].every(k=>{
  const n=v[k as Gear];return Number.isInteger(n)&&n>=0&&n<=3;
})&&Array.isArray(v.records)&&v.records.length===species.length&&v.records.every(r=>
  r&&Number.isSafeInteger(r.count)&&r.count>=0&&Number.isFinite(r.best)&&r.best>=0);
export function journal():Journal{
  return readSlot(key,valid)??readSlot(key+"-backup",valid)??{
    rod:0,line:0,bait:0,records:species.map(()=>({count:0,best:0}))
  };
}
export function cost(level:number){return 35*(level+1)}
export function upgrade(g:Game,k:Gear){
  const j=journal(),price=cost(j[k]);
  if(j[k]>=3)return g;
  const next=dockAction(g,price,0);
  if(next===g)return g;
  j[k]++;
  return writeSlot(key,j,valid)?next:g;
}
export function chooseFish(j:Journal,fat:boolean,now=Date.now(),roll=Math.random()){
  const {phase,rain}=harborTime(now);
  const weights=[21,20,9,5,3,18,phase===0?22:0,rain?19:0,phase===3?15:0,
    rain&&phase===3?16:0,fat&&phase===2?24:0].map((n,i)=>n*(species[i]![4]?1+j.bait*.25:1));
  let r=roll*weights.reduce((a,b)=>a+b,0);
  return Math.max(0,weights.findIndex(n=>(r-=n)<0));
}
export function cast(j:Journal,fat:boolean,now=Date.now()){
  const id=chooseFish(j,fat,now),rank=species[id]![4];
  return {id,rank,phase:"cast" as "cast"|"hook"|"wait"|"bite"|"fight"|"lost"|"snap"|"miss"|"land",
    timer:1.05,wait:1.6+Math.random()*2,elapsed:0,tension:48,progress:0,force:0,burst:0,
    weight:Math.round(species[id]![5]*(.45+Math.random()*.55)*100)/100,
    rod:j.rod,line:j.line};
}
export type Cast=ReturnType<typeof cast>;
export function tick(a:Cast,dt:number,held:boolean,rng=Math.random){
  if(a.phase==="cast"||a.phase==="hook"){
    a.timer-=dt;
    if(a.timer<=0){
      a.phase=a.phase==="cast"?"wait":"fight";
      a.timer=a.wait;
    }
    return;
  }
  if(a.phase==="wait"||a.phase==="bite"){
    a.timer-=dt;
    if(a.timer<=0){a.phase=a.phase==="wait"?"bite":"miss";a.timer=1.65}
    return;
  }
  if(a.phase!=="fight")return;
  a.elapsed+=dt;
  a.burst-=dt;
  if(a.burst<=0){
    a.burst=.42+rng()*.72;
    const surge=rng()<.22+.065*a.rank;
    a.force=surge?16+4*a.rank:-(4+rng()*12);
  }
  const pull=Math.sin(a.elapsed*(2+a.id*.43))*8+a.force;
  a.tension+=dt*((held?41:-43)+pull)/(1+a.line*.13);
  if(a.tension>=100){a.phase="snap";return}
  if(a.tension<=0||a.elapsed>=32){a.phase="lost";return}
  const safe=a.tension>=22&&a.tension<=80;
  const speed=held&&safe?(Math.abs(a.tension-52)<12?1.35:1):safe?(a.force>15?-.23:0):-.55;
  a.progress=Math.max(0,a.progress+dt*speed*(35+5*a.rod)/(1+.29*a.rank));
  if(a.progress>=100)a.phase="land";
}
export function land(g:Game,a:Cast){
  if(a.phase!=="land")return g;
  const j=journal(),r=j.records[a.id]!,first=r.count===0;
  const [nameZh,nameEn,heal,price]=species[a.id]!;
  const fish={nameZh,nameEn,heal,price,weight:a.weight};
  const next=dockAction(g,0,0,fish,first?10:0);
  if(next===g)return g;
  r.count++;r.best=Math.max(r.best,a.weight);
  if(!writeSlot(key,j,valid))return g;
  return next;
}
