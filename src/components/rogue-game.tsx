import { playImpact } from "../game/feedback";
import { safeCell } from "../game/frames";
import { useCallback, useEffect, useRef, useState } from "react";
import { harborForecast, harborTime, furnish, petLevel, petVisible, homeUpgradeCost, PETS, loadHome, type Home } from "../game/home";
import {
  CLASSES, catProgress,
  passageNames, route, residents, villageDeal,
  MAP_H,
  MAP_W,
  SKILL_INFO,
  actorLabel,
  attackRange,
  battleAttack,
  battleFlee,
  battleGuard,
  battleHeal,
  battleSkill,
  buy,
  castSkill,
  classBlurb,
  className,
  changeClass,
  closeShop,
  loadChest,
  activeSet, setText, collection, cacheRarity, rarityName, itemLabel, forge, forgeCost, compareGear, weaponTraits, originOf, exchangeCache,
  loadLang,
  dropPocket,
  setQuick,
  storePocket,
  takeChest,
  usePocket,
  awakenings, ultimates, ultimatePreview, ultimateName, specialize, evolve, leaveCamp, blessings, chooseBlessing, pairs, draftRecipes, canFuse, freeStacks, odds, greater, fuse, rarity, schools, dodgeCost, redrawBlessings,
  adoptPet,
  upgradeHearth,
  castLine,
  openCrate,
  claimFavor,
  cookPocket,
  sellPocket,
  tendPlot,
  wager,
  META_TRACKS,
  offerEmbers, equipFromBag,
  loadMeta,
  metaCost,
  liveTick,
  regions, regionIndex, racePoints,
  newGame,
  offerLabel,
  power,
  guardOf,
  continueGame,
  saveProgress,
  loadProgress,
  unequip,
  rememberLang,
  setLanguage,
  skillName,
  statusName,
  step,
  tileIndex,
  weaponLabel,
  type ClassId,
  type Game,
  type Kind,
  type Lang,
  type MetaId,
  type MetaState,
  type SkillId,
} from "@/game/dungeon";

const INK = "#120e0b";
const FLOOR_LIT = "#6b5844";
const FLOOR_DIM = "#2a231c";
const WALL_LIT = "#3d342b";
const WALL_DIM = "#1a1512";
const EMBER = "#e07a3d";
const PARCHMENT = "#e7d7b8";
const BLOOD = "#c4513a";

// Four 128px cells per row. All feet share a baseline at y=103.
const paintedSheets:Record<string,HTMLImageElement|null> = Object.fromEntries(
  ["archer","wizard","assassin","cleric","berserker"].map(id=>[id,loadCanvasImage("/"+id+"-frames.webp")])
);
paintedSheets.knight = loadCanvasImage("/knight-cobalt.webp");
// Retain the embedded pixel animation for offline or failed loads.
const heroCells = new Map<string, HTMLCanvasElement>();
function paintHero(ctx: CanvasRenderingContext2D, id:string, size:number, clock:number, progress:number, pose:"idle"|"run"|"attack"|"hurt") {
  if(id==="hajimi"){catSprite(ctx,0,53,size*1.23,0,clock*4%4);return;}
  const sheet=paintedSheets[id];
  if(sheet?.complete && sheet.naturalWidth===512 && sheet.naturalHeight===512){
    const row=pose==="attack"?2:pose==="hurt"?3:pose==="run"?1:0;
    const frame=row>=2 ? Math.min(3,Math.max(0,Math.floor(progress*4))) :
      Math.floor(clock*(row===1?10:3.5))%4;
    const cellIndex = safeCell(sheet, row * 4 + frame);
    if (cellIndex >= 0) {
    const span=Math.round(size*1.92);
    ctx.save();
    ctx.imageSmoothingEnabled=true;
    ctx.imageSmoothingQuality="high";
    ctx.drawImage(sheet,(cellIndex%4)*128,Math.floor(cellIndex/4)*128,128,128,-Math.round(span/2),-Math.round(span*.59),span,span);
    ctx.restore();
    return;
    }
  }
  if(id==="knight"){
    if(!drawFrameAtlas(ctx,KNIGHT_FRAMES,size,clock,pose,progress))
      drawClassHero(ctx,id,size,clock,pose==="attack"?progress:0,pose);
    return;
  }
  const run=pose==="run", hit=pose==="hurt", strike=pose==="attack";
  const f=strike?Math.min(5,Math.floor(progress*7)):Math.floor(clock*(run?12:hit?9:4))%6;
  const key=id+pose+f;
  let cell=heroCells.get(key);
  if(!cell){
    cell=document.createElement("canvas");
    cell.width=cell.height=40;
    const c=cell.getContext("2d")!;
    const ink="#10101f", gold="#d9964d", sun="#ffe59b", steel="#d2f6ff";
    const palettes:Record<string,string[]>={
      archer:["#123237","#176054","#34a379","#99edaa"],
      wizard:["#26194b","#503590","#9464de","#64efff"],
      assassin:["#231936","#49375e","#986795","#ff779b"],
      cleric:["#344761","#829cba","#fff3d6","#fff9a6"],
      berserker:["#451d2c","#992d38","#ec5940","#ffbf50"]
    };
    const [dark,mid,lit,gem]=palettes[id]??palettes.archer;
    const bow=id==="archer", mage=id==="wizard", priest=id==="cleric", axe=id==="berserker";
    const step=run?[0,2,3,0,-2,-3][f]:0;
    const pull=strike?[1,4,6,6,0,0][f]:0;
    const swing=strike?[-3,-5,-3,2,6,3][f]:0;
    const rise=run?(step? -1:0):strike?(f<3?1:0):f>2?1:0;
    const box=(x:number,y:number,w:number,h:number,color:string)=>{c.fillStyle=color;c.fillRect(x,y,w,h)};
    const line=(x:number,y:number,u:number,v:number,color:string,w=1)=>{
      const n=Math.max(1,Math.abs(x-u),Math.abs(y-v));
      for(let i=0;i<=n;i++)box(Math.round(x+(u-x)*i/n),Math.round(y+(v-y)*i/n),w,w,color);
    };
    const jewel=(x:number,y:number,color:string)=>{
      box(x-1,y-2,3,5,ink);box(x-2,y-1,5,3,ink);
      box(x-1,y,3,1,color);box(x,y-1,1,3,color);box(x,y,1,1,"white");
    };
    // Planted boots and trailing split cloak
    for(const k of [-1,1]){
      const x=17+k*(3+step), y=32-(k*step<0?2:0);
      line(17+k*3,26,x,y-2,ink,5);box(x,y,6,3,ink);box(x+1,y,4,1,gold);
    }
    c.translate(hit?-2:strike&&f===4?1:0,rise);
    const tail=run?1:f<3?4:5;
    for(let i=0;i<13;i++){
      const x=11-Math.floor((11-tail)*i/12);
      box(x,17+i,12,1,ink);box(x+1,17+i,10,1,dark);
      box(x+2,17+i,2,1,i===11?gold:mid);
    }
    if(bow){
      for(let i=0;i<3;i++){
        line(5+i*2,10-i,12+i,22,gold);
        line(4+i*2,9-i,5+i*2,11-i,steel);
      }
      line(7,16,11,23,ink,4);line(8,16,12,23,"#985139",2);
    }
    box(11,16,14,13,ink);box(12,17,12,10,mid);box(13,19,4,8,dark);
    box(21,19,2,8,lit);line(13,18,22,25,gold,2);
    box(12,24,12,2,ink);box(18,24,3,2,sun);
    for(const x of [9,22]){
      box(x,17,6,6,ink);box(x+1,18,4,3,mid);box(x+1,18,4,1,axe?steel:lit);
    }
    // Layered hood, recessed face and lit cowl
    for(let i=0;i<13;i++){
      const d=[5,3,2,1,1,0,0,0,0,0,1,2,3][i];
      box(9+d,5+i,18-2*d,1,ink);
      if(i)box(10+d,5+i,16-2*d,1,i<3?lit:mid);
      if(i>3)box(10+d,5+i,3,1,dark);
    }
    box(15,10,10,6,ink);box(17,9,6,1,ink);
    box(16,13,9,3,dark);box(17,12,3,1,gem);box(23,12,2,1,gem);
    line(13,13,17,8,lit);line(18,8,25,11,lit);
    box(13,16,12,2,mid);box(16,16,8,1,lit);jewel(16,18,sun);
    if(mage){
      for(let i=0;i<9;i++){
        const x=10+Math.floor(i/2);
        box(x-i,1+i,5+i*2,1,ink);box(x-i+1,1+i,3+i*2,1,i===7?gold:mid);
        box(x+2,1+i,2,1,lit);
      }
      box(5,9,24,2,ink);box(7,9,20,1,lit);jewel(20,8,gem);
    }else if(axe||priest){
      for(const k of [-1,1]){
        line(17+k*7,9,17+k*10,6,ink,4);line(18+k*10,7,18+k*11,3,ink,3);
        line(18+k*7,9,18+k*10,6,axe?sun:steel,2);line(19+k*10,7,19+k*11,4,steel);
      }
      box(11,8,15,2,gold);jewel(20,8,gem);
    }else{
      line(12,8,6,4,ink,3);line(13,8,7,4,gem,2);line(13,9,7,8,lit);
    }
    if(bow){
      const x=29+(pull?1:0), y=20+(run?Math.sign(step):0), grip=24-pull;
      line(24,19,x,y,ink,3);line(24,20,x,20,mid,2);
      for(const k of [-1,1]){
        line(grip,y,x-3,y+k*11,steel);
        for(let i=0;i<12;i++){
          const a=x+[1,2,2,2,2,1,1,0,-1,-2,-3,-3][i];
          box(a-1,y+k*i,4,1,ink);box(a,y+k*i,2,1,i%4?gold:sun);
        }
      }
      line(11,21,grip,19,ink,4);line(12,21,grip,20,lit,2);
      if(!strike||f<4){
        const tip=Math.min(39,grip+16);
        box(grip,y,tip-grip,1,sun);box(tip-2,y-1,2,3,steel);box(tip,y,1,1,steel);
      }
      box(grip-1,y,3,2,gold);box(x,y-1,3,3,sun);
    }else if(mage||priest||axe){
      const x=28+Math.round(swing/2), y=10+swing;
      line(26,31,x,y,ink,3);line(27,30,x+1,y,gold);
      if(axe){
        box(x-3,y-3,10,7,ink);box(x+3,y-5,5,11,ink);
        box(x-2,y-2,8,5,"#73839c");box(x+4,y-4,3,9,steel);box(x+4,y-2,1,5,"#99afc5");
      }else if(priest){
        box(x-1,y-5,4,12,gold);box(x-4,y-2,10,4,gold);box(x,y-4,1,10,sun);
      }else{
        for(const k of [-1,1])line(x,y+3,x+k*4,y-3,gold,2);
        box(x+3,y-5+f%3,1,1,gem);
      }
      jewel(x,y,gem);box(25,20,4,3,gold);box(26,20,3,1,sun);
    }else{
      for(const k of [-1,1]){
        const x=18+k*8,y=22+k*swing;
        line(x,y,x+k*7,y-7,ink,3);line(x+1,y,x+1+k*7,y-7,steel,2);
        line(x-1,y-2,x+3,y+2,gold);box(x,y,3,3,mid);
      }
    }
    if(hit&&f%2===0){c.globalCompositeOperation="source-atop";box(0,0,40,40,"#ff947755");}
    heroCells.set(key,cell);
  }
  ctx.save();ctx.imageSmoothingEnabled=false;
  const span=Math.round(size*1.48);
  ctx.drawImage(cell,Math.round(-span*.48),Math.round(-span*.72),span,span);
  ctx.restore();
}

function HeroPortrait({id}:{id:string}){
  const ref=useRef<HTMLCanvasElement>(null);
  useEffect(()=>{
    const c=ref.current?.getContext("2d");
    if(!c)return;
    const render=()=>{
      c.clearRect(0,0,200,200);
      c.save();c.translate(100,126);
      const time = performance.now()/1000;
      if (id !== "fatfish" || !maidFrame(c,128,time,"idle",0,false,false))
        paintHero(c,id,132,time,0,"idle");
      c.restore();
    };
    render();
    const timer=window.setInterval(render,125);
    return ()=>window.clearInterval(timer);
  },[id]);
  return <canvas ref={ref} width={200} height={200} className="title-character-art" style={{imageRendering:"pixelated"}} aria-hidden="true"/>;
}

const KNIGHT_FRAMES = typeof Image !== "undefined" ? new Image() : null;
if (KNIGHT_FRAMES) KNIGHT_FRAMES.src = "/knight-frames.webp";

let previousPlayerSample: { x: number; y: number } | null = null;
let playerMotionUntil = 0;

const COPY = {
  en: {
    tag: "Vault",
    floor: "floor",
    pick: "Pick a fighter. Foes drop gold, bosses drop caches.",
    descendAs: "Enter town as",
    battle: "Battle",
    armor: "armor",
    you: "You",
    foe: "Foe",
    none: "no status",
    attack: "Attack",
    heal: "Heal · 4 mana",
    guard: "Guard",
    flee: "Flee",
    stam: "stamina",
    mana: "mana",
    store: "Store",
    hold: "You hold",
    gold: "gold",
    leave: "Leave",
    fall: "You fall",
    onFloor: "on floor",
    deepest: "Deepest reach",
    again: "Back to town",
    another: "Choose another hero",
    life: "Life",
    stamina: "Stamina",
    manaBar: "Mana",
    atk: "Attack",
    log: "Log",
    idle: "Pick a class.",
    wait: "Wait",
    stairs: "Descend the stairs",
    find: "Find the stairs",
    vault: "Turn-based vault",
  },
  zh: {
    tag: "地库",
    floor: "层",
    pick: "选择角色。小怪掉金币，首领掉秘匣。",
    descendAs: "进入城镇",
    battle: "战斗",
    armor: "护甲",
    you: "你",
    foe: "敌人",
    none: "无状态",
    attack: "攻击",
    heal: "治疗 · 4 法力",
    guard: "格挡",
    flee: "逃跑",
    stam: "体力",
    mana: "法力",
    store: "商店",
    hold: "你持有",
    gold: "金币",
    leave: "离开",
    fall: "你倒下了",
    onFloor: "倒在第",
    deepest: "最深到达",
    again: "回到城镇",
    another: "重选英雄",
    life: "生命",
    stamina: "体力",
    manaBar: "法力",
    atk: "攻击",
    log: "记录",
    idle: "选择职业。",
    wait: "等待",
    stairs: "走下楼梯",
    find: "寻找楼梯",
    vault: "回合制地库",
  },
} as const;

function EmberShop({ lang, meta, onBuy }: { lang: Lang; meta: MetaState; onBuy: (id: MetaId) => void }) {
  return (
    <div className="mt-4">
      <p className="text-xs text-muted">{lang === "zh" ? `余烬 ${meta.embers} · 已深入 ${meta.runs} 次` : `Embers ${meta.embers} · ${meta.runs} runs`}</p>
      <div className="mt-2 grid gap-2">
        {META_TRACKS.map((track) => {
          const rank = meta.ranks[track.id] ?? 0;
          const maxed = rank >= track.max;
          const cost = metaCost(track.id, rank);
          return (
            <button
              key={track.id}
              type="button"
              disabled={maxed || meta.embers < cost}
              onClick={() => onBuy(track.id)}
              className="flex h-12 items-center justify-between rounded-card border border-line px-3 text-left text-xs disabled:opacity-40"
            >
              <span>
                <span className="block text-sm text-fg">{lang === "zh" ? track.zh : track.en}</span>
                <span className="text-muted">
                  {lang === "zh" ? track.gainZh : track.gainEn} · {rank}/{track.max}
                </span>
              </span>
              <span className="text-muted">{maxed ? (lang === "zh" ? "已满" : "Max") : cost}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function LangSwitch({ lang, onPick }: { lang: Lang; onPick: (lang: Lang) => void }) {
  return (
    <div className="flex gap-1">
      {(["en", "zh"] as const).map((id) => (
        <button
          key={id}
          type="button"
          onClick={() => onPick(id)}
          className={`h-8 rounded-card px-3 text-xs ${lang === id ? "bg-ember text-bg" : "bg-surface-2 text-muted"}`}
        >
          {id === "en" ? "English" : "中文"}
        </button>
      ))}
    </div>
  );
}
const MOSS = "#7d9a62";
const ASH = "#8d8378";

const COLORS: Record<Kind, string> = {
  player: PARCHMENT,
  rat: ASH,
  spider: "#6e8b74",
  skeleton: "#cbbfa8",
  goblin: MOSS,
  cultist: "#8b6bb5",
  orc: BLOOD,
  wraith: "#9aa7c2",
  brute: "#a3543a",
  champion: "#e8c56b",
  potion: EMBER,
  chest: "#d4a24a",
  merchant: "#d4a24a",
};

function loadCanvasImage(src: string): HTMLImageElement | null {
  if (typeof Image === "undefined") return null;
  const image = new Image();
  image.src = src;
  return image;
}


const FATFISH_HERO = loadCanvasImage("/fatfish.png");

function shade(n: number) {
  return ((n * 73856093) ^ 0x9e3779b9) >>> 0;
}

function drawHeldWeapon(ctx: CanvasRenderingContext2D, classId: string, s: number, clock = 0, attack = 0) {
  ctx.save();
  ctx.translate(s * 0.34, s * 0.02);
  ctx.rotate(0.5 + Math.sin(clock * 4.2) * 0.055 - attack * 0.72);
  ctx.strokeStyle = PARCHMENT;
  ctx.fillStyle = EMBER;
  ctx.lineWidth = Math.max(1.3, s * 0.07);
  ctx.lineCap = "round";
  if (classId === "archer") {
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.22, -1.2, 1.2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.18);
    ctx.lineTo(0, s * 0.18);
    ctx.stroke();
  } else if (classId === "wizard") {
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.28);
    ctx.lineTo(0, s * 0.22);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, -s * 0.32, s * 0.07, 0, Math.PI * 2);
    ctx.fill();
  } else if (classId === "assassin") {
    ctx.beginPath();
    ctx.moveTo(-s * 0.08, -s * 0.26);
    ctx.lineTo(s * 0.02, s * 0.2);
    ctx.moveTo(s * 0.08, -s * 0.2);
    ctx.lineTo(-s * 0.02, s * 0.26);
    ctx.stroke();
  } else if (classId === "cleric") {
    ctx.beginPath();
    ctx.arc(0, -s * 0.08, s * 0.1, Math.PI, 0);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.22);
    ctx.lineTo(0, -s * 0.08);
    ctx.stroke();
  } else if (classId === "fatfish-ranged") {
    // The thrown-form basin reads as a crafted iron weapon, not a plain oval.
    ctx.strokeStyle = "#eaf4ff"; ctx.fillStyle = "#8f9eb4";
    ctx.shadowColor = "#9bcfff"; ctx.shadowBlur = s * (0.08 + attack * 0.12);
    ctx.beginPath(); ctx.ellipse(0,-s*.07,s*.27,s*.16,0,0,Math.PI*2); ctx.fill(); ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = "#53647d"; ctx.lineWidth = Math.max(1, s * .035);
    ctx.beginPath(); ctx.ellipse(0,-s*.07,s*.205,s*.105,0,0,Math.PI*2); ctx.stroke();
    ctx.strokeStyle = "#dce8f5"; ctx.lineWidth = Math.max(1.3, s * .045);
    ctx.beginPath(); ctx.moveTo(-s*.09,s*.055); ctx.lineTo(s*.09,s*.055); ctx.stroke();
    ctx.fillStyle = "#dce8f5"; ctx.fillRect(-s*.035,s*.035,s*.07,s*.07);
    ctx.strokeStyle = "rgba(255,255,255,.78)";
    ctx.beginPath(); ctx.arc(-s*.04,-s*.1,s*.17,-2.7,-1.65); ctx.stroke();
  } else if (classId === "fatfish") {
    ctx.fillStyle = "#aeb8c8";
    ctx.strokeStyle = "#e8edf5";
    ctx.lineWidth = Math.max(2, s * 0.07);
    ctx.beginPath();
    ctx.ellipse(0, -s * 0.08, s * 0.24, s * 0.13, 0, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(0, -s * 0.08, s * 0.16, s * 0.07, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = "#6f7894"; ctx.fillRect(-s * 0.035, s * 0.02, s * 0.07, s * 0.25);
  } else if (classId === "berserker") {
    ctx.beginPath();
    ctx.ellipse(0, -s * 0.08, s * 0.16, s * 0.08, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, s * 0.24);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.34);
    ctx.lineTo(0, s * 0.2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-s * 0.08, -s * 0.08);
    ctx.lineTo(s * 0.08, -s * 0.08);
    ctx.stroke();
  }
  // Readable class-specific attack tells. These are short-lived accents
  // layered on the weapon, not a replacement for the existing combat logic.
  if (attack > 0.04 && ["archer","wizard","assassin","cleric","berserker"].includes(classId)) {
    const power = Math.min(1, attack);
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha = 0.28 + power * 0.62;
    if (classId === "archer") {
      // Drawstring tension and a nocked arrow with a bright arrowhead.
      ctx.strokeStyle = "#e7f0bd"; ctx.lineWidth = Math.max(1.2,s*.025);
      ctx.beginPath(); ctx.moveTo(-s*.19,0); ctx.lineTo(0,-s*.015); ctx.lineTo(s*.19,0); ctx.stroke();
      ctx.strokeStyle = "#ffe2a0"; ctx.beginPath(); ctx.moveTo(0,-s*.02); ctx.lineTo(s*.34,-s*.02); ctx.stroke();
      ctx.fillStyle = "#fff0c5"; ctx.beginPath(); ctx.moveTo(s*.4,-s*.02); ctx.lineTo(s*.31,-s*.075); ctx.lineTo(s*.31,s*.035); ctx.closePath(); ctx.fill();
      ctx.shadowColor = "#d9ef9b"; ctx.shadowBlur = s*.18;
    } else if (classId === "wizard") {
      // A charged crystal and a rotating arcane ring.
      ctx.fillStyle = "#b9eaff"; ctx.shadowColor = "#71caff"; ctx.shadowBlur = s*(.18+power*.24);
      ctx.beginPath(); ctx.arc(0,-s*.32,s*(.075+power*.055),0,Math.PI*2); ctx.fill();
      ctx.strokeStyle = "#9bdfff"; ctx.lineWidth = Math.max(1,s*.025);
      ctx.beginPath(); ctx.ellipse(0,-s*.32,s*.2,s*.075,clock*2,0,Math.PI*2); ctx.stroke();
    } else if (classId === "assassin") {
      // Two short crossing trails imply a rapid double strike.
      ctx.strokeStyle = "#d9b4ff"; ctx.lineWidth = Math.max(1.5,s*.055);
      ctx.beginPath(); ctx.moveTo(-s*.25,-s*.2); ctx.quadraticCurveTo(0,-s*.02,s*.25,s*.19);
      ctx.moveTo(s*.22,-s*.22); ctx.quadraticCurveTo(0,-s*.02,-s*.22,s*.2); ctx.stroke();
      ctx.shadowColor = "#bd83f2"; ctx.shadowBlur = s*.16;
    } else if (classId === "cleric") {
      // Holy seal flash with four cardinal rays.
      ctx.strokeStyle = "#ffe8a6"; ctx.lineWidth = Math.max(1.2,s*.035);
      ctx.beginPath(); ctx.arc(0,-s*.08,s*(.14+power*.1),0,Math.PI*2); ctx.stroke();
      for(let i=0;i<4;i++){const a=i*Math.PI/2+clock*.4;ctx.beginPath();ctx.moveTo(Math.cos(a)*s*.18,-s*.08+Math.sin(a)*s*.18);ctx.lineTo(Math.cos(a)*s*.31,-s*.08+Math.sin(a)*s*.31);ctx.stroke();}
      ctx.shadowColor = "#ffe08a"; ctx.shadowBlur = s*.2;
    } else if (classId === "berserker") {
      // Heavy axe head silhouette with ember sparks on the downswing.
      ctx.fillStyle = "#d9c3a3"; ctx.strokeStyle = "#ff9a68"; ctx.lineWidth = Math.max(1,s*.025);
      ctx.beginPath(); ctx.moveTo(s*.02,-s*.12); ctx.lineTo(s*.24,-s*.22); ctx.lineTo(s*.3,-s*.02); ctx.lineTo(s*.17,s*.12); ctx.lineTo(s*.02,s*.06); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.shadowColor = "#f16d48"; ctx.shadowBlur = s*.2;
      for(let i=0;i<3;i++){const a=clock*5+i*2.1;ctx.fillStyle="#ffb16c";ctx.fillRect(Math.cos(a)*s*.3,Math.sin(a)*s*.2,s*.035,s*.035);}
    }
    ctx.restore();
  }
  ctx.restore();
}

const FOE_ICON: Record<string, string[]> = {
  rat: ["..aa..", ".a..a.", "aaaaaa", ".a..a.", "..aa.."],
  spider: ["a.a.a.", ".aaa..", "a.a.a.", "..a...", "a...a."],
  skeleton: [".aaaa.", "a.aa.a", ".aaaa.", "..aa..", ".a..a."],
  goblin: [".aaaa.", "aa..aa", ".aaaa.", "aa..aa", ".a..a."],
  cultist: ["..aa..", ".aaaa.", "aa..aa", ".aaaa.", "..aa.."],
  orc: ["aaaaaa", "a.aa.a", "aaaaaa", ".a..a.", "aa..aa"],
  wraith: [".aaaa.", "a.aa.a", ".aaaa.", "a....a", ".a..a."],
  brute: ["aaaaaa", "a.aa.a", "aaaaaa", "aa..aa", "a.aa.a"],
  champion: [".a..a.", "aaaaaa", "a.aa.a", ".aaaa.", "..aa.."],
};

const CLASS_ICON: Record<string, string[]> = {
  knight: ["...aa...","..aaaa..",".aaaaaa.","aaaaaaaa",".aaaaaa.","..aaaa..","...aa..."],
  archer: ["a......a",".a....a.","..a..a..","...aa...","..a..a..",".a....a.","a......a"],
  wizard: ["...a....","..aaa...",".aaaaa..","..aaa...",".a.a.a..","...a....","..a.a..."],
  assassin: ["a......a",".a....a.","..a..a..","...aa...","...aa...","..a..a..",".a....a."],
  cleric: ["...a....","...a....","aaaaaaaa","...aaa..","...a.a..","...a....","...a...."],
  berserker: ["..a..a..",".aaaaaa.","aaaaaaaa",".aaaaaa.","..aaaa..","...aa...","..a..a.."],
  fatfish: ["..aaaa..",".aaaaaa.","aa.aa.aa","..aaaa..",".a.aa.a.","..aaaa.."],
};

function drawPixelIcon(ctx: CanvasRenderingContext2D, rows: string[], fill: string, accent: string, px: number) {
  const h = rows.length;
  const w = rows[0]?.length ?? 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const ch = rows[y]?.[x];
      if (!ch || ch === ".") continue;
      ctx.fillStyle = ch === "a" ? fill : accent;
      ctx.fillRect((x - w / 2) * px, (y - h / 2) * px, px, px);
    }
  }
}

const CLASS_ACCENT: Record<string, string> = { knight:"#b7c5d2", archer:"#8ebc9d", wizard:"#9c91d7", assassin:"#a58abf", cleric:"#e0c887", berserker:"#bd7658", fatfish:"#b9d8f4" };
const CLASS_BADGE_SHEET = "data:image/webp;base64,UklGRiASAABXRUJQVlA4IBQSAADwXACdASrwAKAAPtVapU2oJSMvLJiraeAaiWMcZ5oC/AXMrPk7XXK/XmLNj/6jSGQTbphUsr9aE4EeZf/gUkQPCQq3Bt4lSmIV/5ynPhQPSs4mwbxZDg7IJWWoEPgJt/P3wiKgTFTYV4jRpgf6goBqPneSIgf+IKW9yGIpwgN1IIiEJIOExDXyxtdH0um4AF4PkZdL5+B6WVZS1xsXYt2h7bs3nWhWBDIkNpgZujOAdx2NBrNKwnadFWZvIDjrUe0WQ8qRZr55vo22rp0M+/mTGcK3/llPpqDutBMflsScSZeCmBwe1oc/Mda5Z9b/QixIm2xSf68OPpC+gu9Rd4vEVR4a539GbFERlKDDqiwXGjSt7K4S1YnmqhjUlnp59OQUkKc3OUs8ZabkYH0sqQiNNkfXWijSCCUQPJK0ChE9k4nMwzJkOIYChEKBRCkvsk6Lx36t32TyAWW31xbpRXKMOnFDdlfC1leWBC/VnU9+pkGG+Z7Vb+7tXz/kriRSH30Jz3ucj8pbTwY24Tx8xvMeJkIdWbi7/ZHuujPkMnOf4mECdco/vi1lisjKkLg4Afvtnr2P5dnoDpGVAkdYpJE9GMVuhQh3qmwT176j/Fk0LUXO9bfPvgSbdmeEKE2A1WH9mJDuiMCVKeAGQdxD/k0F/vbWuwRZbSGdHZN8u8smhjSdyYGuJzwF1Jjub4kAGJXlClyT+hd+fcuJ17dFT7kt4zoc/bu4ABH2jFmgwx0cUroAkcF35V+QW8n7UBBp4+ysnmS7aKi+U9iWUQrLPG4Lv5HrONrKZtnqlmV/ENwOkkzd1YpUXYSSrq86511XljjypgVF2KiJo13knQn12q3WFdUXrqbNc9wGSQnOOaYpbzQXG8UMqhyfHytOldmFGlQWc3+GMce292Z9rCBLPUOmA1fGyvwpgFHF3SyWuvm6Ya5aw7D3uZvbO/RSwt0GsfRjWdm984F+X/hhsL/htnWfpQ/W0qenDJyzFgq0mbXQAAD++28BEpoaq3hzsPye70pi0KyYUSRJctMtFcArru5Ch17oUvTt6+RpoIp/eXQR4d3hS/m+HHIskNpNtr0z8Xpv3xUxKggDE9lQ0J5YuG8V2UHP2i1VHyBmno8xUSriPPqAQIlAFTzrb48OqhWfRyX+hqW4GmZL/TaMY5FedHBiZPTK2wD10FMZorz5J6ue+aSWtMhlmTZPKvIxZHSU4QlyfBHpyyQxjK97OnmW9xET6lmloLZYvkL0De813GK6TbFEJOcOZ8TJKzRgy/KJNEZ4zR9MNDn8x5DyrqrNXe7clF99V5dibML84uK32NqrUBZOFrkff07lXv+thMXJ01t/2Bgc525vllw+nwFP5HNZ5n4swBdIxVa/dRV3q3GcMB3hDxx3CI7Ym6uHg9M/6KBiky+okZ8q9C7qMqjTDwj0ohQp1hlHS1lRuitYxdG5I+/fuaeiAzFo7/4k/6IegQiiMk3v8scTrGum8VwXYomuADTnvN2aB4ki9hu/Gb8Yj+1Xz2VNX2sbvMp5yhY1JuJ52YadyVYUr8Kvep4L5Zr/qhUsk0kBMzvD/KFUeglLCqXzrUnhX215a5Erh/SE+/wda414/WSwvTgGX4fo94hpGyuw/m78TF5mmg52ocEeGMifp0En4TIcbBm8j7hjz87A2EoptbsNp2qzCSFDy9mbF+MeOMsC3yaxXloHKhUC4AD/9z8ZJrY7sujk6sMM9qqcTZdPf1sPxMHkOW3sTwzwEB+plPL3Bggn7/SSQzLCXOH4VxHdWMSEi2T8N3zKKWdYy1p4S1AMUY0fkIIxUHd0EotzH8A+QJS1bGID8MwVo5MOsod6hCkSWBgKSScfM7MOQtjJYG5YwSDO7/YrCk0K2j7hbeg7RkF/dF8NdR7PnVTxV5x81G7OhxsQ1HCMQFLG0plu2rOspKwusTp+8Xyc2528LDe5IxiHA54+9tPcm26nm59Uml/+8yh+zkpB0J6Hziw05j18vVHGL/4UNkBF6Vg0iNOOTJBxwn9o/aFVfaGFSkF+sucYZP7gsfQYXAE61ULpKL/HioXiqHfBJq1KZMrGPpPQAuWRYraVmMQkD/a63wzaleKQjgWg1rxza/oRsXK6V+nanaecM1HGKp4jpjPYF2piOZER+4U2N3xP5Du4X8jPBrlYrpx9VpRbgojsWUPNnk84UO1q8BI3op6O3CYIPZF7nZo6G/bRQoQKH7p8l/7mt3VnrTSbnjXu6NF8otvfViL3dJF+6w3Eu2Z9FXwzSArO2AkyHkrPqLHKCoB44c61cuepdLRzRtewvf4A98tvc+FuS4f+JoZVParTwZ7mSYk9i/Z4w3o6SD0i6NIPdlWJj9N12mfVrtDs+T4DVK3y5aLHvpciFUty6Gmjrm/9W4HvyOqT2F8OCfhWmcJkR4PR4BtYLJqfjk+lzzofi7WoXkX7JEwH0wdvDbQ/azrBGQOm7xCK+ykPe5F5SkOlmxfKC51n2bcafON+WQpjdrAVqu3iiTOkLps8jjx0e4hVS0XVKMaLBQIKJblBW9G9YJse/9gGs2kZTaIbYLcXsJD/pAllD23dCEFGd/hB+M76xb+T7T+V5wHjzbtTvZB7GwjQAfnvA8VmJOoBG0xZ6/BXzYOmmPpXCfHsY4gmuFp9qCmJNkX2KuM7QMdinL/z7tDoX1nyeYk+vjxZp4sDXzMuzTA0zfPMvOKVL9+OTqD7jE3iMJB6wObTzfP/f1UgrL5U44wcfEfHho/wq+hE2Er5TrZoBFRqHhC5DyBZYEIz9q+zyBvErm6L7e4btboQTjbHrBwUv9rs01UHR5UkY2yi0mkQ4bRCPLbZ2w6P+h4Gt79E8Qa1vfM7P0x4U7eZvaTiMPAbr0Cnk4va7VZI1Dqn0IsaoFgE2iTHKHQ/R4zJJhCE33aIx2J/ZKi8qcB/S81IR1CSa32uCuz3LBKpA5aqN7jL3KPXzFfdBIGvJQbT1LkoDJu/l3isStQXf1Mysdn84FAwUP9AuRdH3dRiO83ix4fYUk9qmuhb/e4svue7PmO3OCcqMGrUDfJp03XI1fuExPzKxj1wo76zv0BEl3aGE9qvRrxVrDOfvFCYWAcRhOuUsLULp7noKHpMryFY6fFxyqYTRJimwaNc4cNujwtG4VLhnIjYGwV7ggceBH7A3ysygjDss0bYUKnkvR36AZo493qlVDMr3BPdUrANWdQLhuD+2aGAxMJhu6XJKcvQvsgArVLu9TQO+A0nsi37qd1tIX+tkD22bxEw8LXxuEUL5fHzx+G8BbxhU5Q7CSqkZ4o5pqspj7SDhPMi+KRW8MjkD0WdzJWR7qcauZrdDNt0V+W5xKJwmPwZFQlX4n20vdiuGhp035N5Qi2lVxiEmKhNpR8ETIgw9SLn10WIwV9m5745b4jwuR/XPlfJLjw2dAhBqy87W4yjZ4PGZryx5PTVO4ODF8pTzMonpOSLVrmbRPUoDH6K7F9aBYoOQZAx+SXMFErCl3vTq2Pvt2gGBh7yHPowHpKwfBmcimJZxn6+P9eXx8VO8Eahenp3LSMmRy9nPUSALE2ZtdjZ8a/3ZKZh49F4NcVNVipVtji8WLPLhm2q7cd6oLe4CCh0POR7GW8qfqcEzaZ1B8L7RQnXVl9icRbTNwvRx7DNcp295TB1NXQb1vkzYWF/RMY59nSCNwTBjkZ9P6wqGp9dgys+yJXhDvPAaUgz8abiuak1dAxxGX9XXIqZ7MDoNYHeVja9v/y+LORe22lnDx4f0ljTgJgbLEAit85TSEs60vAYsGk3jrPBJxBxl2puVKuwYLyRdYkWmO1Mxu4OrxqyAM/0KJusjB4jFmrIXlAHJo73kT8SA7s9XMQvJwlmjBeTG4KFnfcbCt+OUs9oRZ4rJA61a18n3vkbIu8/DtaJJ4z2PRKVZWt6sS37mg2wfua7h7JoLbFWBBgON8h3IZgPHUQ7YdHWQ+VJkF5XIcl4Ra5vB3NTkuOEnEMHYhEInzrlRPIx6OV4Z0lPXv0wXxq7uhfjZMgbbi9VyMWR+QWqEeWt8HBYU7HwZr0wU84BpL2BaUrk/wgGLSLXYdAUdRIwmLXeqmijaE9d1FkVTXCOtTJBedH1QiYOD/Cg8yMRI6s0nalhGACIC3UEdS1R/Sv5atNJK7H8kQbbsBqG9+Rg/+Fy9RkwQ/i0Nj1ylrpfbCVw9hAiyAS8v+vYGwUV943Qp0Q6d12+gtraUBcXS4SGuwkRa9FqqIv+93aBQobmC8VDeozNb7j2s/Fl9OOzt5nSF+heEsP19efdQAZs0hV91wfQa3n9zj34A+g2cOsTNRHKHGSW10b6mfmfn2t162Sa1qJk17hbO/iwHWEyIHOqTEL+10JDmh3wEE8ZZ1jSZxss5UpbBEMhhgqukSj6bUu4Rc6JnwoABpv5NusWwo3oOnNAbwRx9tapG8Oe2XHYENcMagnLYZkShSp37uWn+r1wfox06NspZ1YD2h5SD8ObStsCO/Wstphc9bAa/PxVMTVYnlUD9EQtxyXAL9yhgsM6/LI6roJLDXpnPkrV0YG6KC/Xg2Ggtu3ADmHLnQtfFP49cePOmn9/1rpLOEqPF9OitYY6IkthFHjBfAczs0mrvIKmyw0+wOmit1QclUmMLLOw0bd22Sxrk36GEAS3U4xXow89muXgVSpl+yR8sufsSf6yKY4+ilMBpoaKGNbOtTsquE1NcLpSa1lPIAMsWPvc+EqUJT3nbl4dkpCpnoJeCE/XSC34EWb5A3ZEphD2qix6eloe27idb5568F+OtXPL4q4TTHd1N0DR03oAT2YGX4RjuE3j8xOnX9sOxENOTWsn5VQhUyvt5rBAuB8eKzlOCTD/jOHN83O3FdC6zlx3yCrsmHh8/DOqV5zGEFSeARFaMp7Ev30id/eYRivUf1BHCbWxjiKyKmFTveEYpJw4SEkkh8QBBn5uaJsNX6fHHiauxeAac/mUZdhnWUhNu6tyXwJ38orr7FZgTTOXKwqEbzWBtPCC3izSGzrdOWEmUHKtNpJLGgQR7klUSYtzN75R6dpdz+412z+gGvhs+NCggSY3UjgU56YRAzehNUGw2Rpf5zsVWdYsW55erT19Uzbs2dwGUw/0vbfNUi5CXQpt4oY0wWlZHWsNO/Z1PgMUdCMcoE+C//6pMIcDXM8Uc38uKbXtG1Lqz3zOPNtosG9OuURdC0YeRTtaJhoVCuXXIjAHGVQLkMdcVffh3HPBJFh+4OpgkAxeZZvy2ES+ZXEJi6f7/hYPmuyR7TPyrH8C3s6klaFCWdQbHSSBRHC468IMDqsqwkPFqFTVdy7HkWpuk4hGhSMPO9J28vujaPWcvMZFFLastb3vqCwId3M4nxsHzQwc41MgDMMz0f2DzxdsAIxrBobwvJxHxXevJS635VRXTOubyIpEmidRAyIQXyQEgHbYaQLJFVCYph3ZlSlT8cVFpQ8CwwlYfiLR/Swb3C3DTNDYzyB48z/qLT/ar/IOBPiMNCoFlpqsgPUndF6JNPtz8bzb7+GubCzYbEBwQmUn3SVJn+lRfVa4zNEGDQRk4EtF+svog64hj5XutVPfz07LFFcXi+JTkx6gKF7q8I/o9I/aOtLswD3Qikn9Uxn7gKfHw9woElsbIi9DD8h68uWii/h5uAD6Gm0CEZBlMm3O0PCk5YxSdZsVNHj5vigGlCOsqgkW+FPNJYhGXWSrmkjgjNYk7tO0pM6UBL8kMsu21Mxf2ume/nMrFeeGoS1U5jVEW21KpbP4uU6Hka7lAiKX538cmKBU3Sq+wtkqMtE4weitBqMaYB+Aq2Owzdi4+Yabikove+OGO1DWGRApdu68RHTZkOL/nVVX6mFuB1XewMuNj9FblBbl5gkbpHNYkSzKImcXproJiTxi/slAqCcMfYDjccTt6Wkpse52fuIkRhF16MUuVDaQ7joTtE4EcFh6sPa2ozYwufgp0fQTm81QKp4PEm8CnJorjJOA65phx3Y03vZTrDvyqFrGlw8dHQxdk0RiBCY86IPd+SD15cf9lln173FkvqyZB1BUKEXssXsYekRGjQKrZDOSikY51S3p+xG8VXp1ADQ2+9i8//+/rE66tjUMSSDlbRgFDKEHpn1Ob6/0Nx33BgFS+CccBcdIMsoO3DhGQYsE4G78Gsx0NqMEkLR9/HDPk9xpr7i1iQAAAA==";
const CLASS_BADGE_POS: Record<string, string> = {
  knight: "0% 0%", archer: "50% 0%", wizard: "100% 0%",
  assassin: "0% 100%", cleric: "50% 100%", berserker: "100% 100%",
};
function ClassBadge({ id }: { id: string }) {
  if(id==="hajimi")return <span className="inline-block h-16 w-16" style={{background:"url(/hajimi.webp) 0 0 / 400% 400%"}}/>;
  if (id === "fatfish") return <PixelMark id={id} />;
  return <span
    className="class-portrait-badge"
    role="img"
    aria-label={id}
    style={{
      backgroundImage: `url("${CLASS_BADGE_SHEET}")`,
      backgroundPosition: CLASS_BADGE_POS[id] ?? "0% 0%",
    }}
  />;
}

function PixelMark({ id }: { id: string }) {
  const rows = CLASS_ICON[id] ?? CLASS_ICON.knight!;
  const px = 4;
  const w = (rows[0]?.length ?? 8) * px;
  const h = rows.length * px;
  return (
    <svg className="pixel-mark" viewBox={`0 0 ${w} ${h}`} aria-hidden>
      <defs><linearGradient id={`sigil-${id}`} x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stopColor={CLASS_ACCENT[id] ?? "#d9ad70"}/><stop offset="100%" stopColor="#6d392b"/></linearGradient></defs>
      <rect width={w} height={h} rx="4" fill="#100d0d" />
      <rect x="1" y="1" width={w-2} height={h-2} rx="3" fill="none" stroke={CLASS_ACCENT[id] ?? "#d9ad70"} strokeOpacity=".5" />
      {rows.flatMap((row, y) =>
        [...row].map((ch, x) => (ch === "." ? null : <rect key={`${x}-${y}`} x={x * px} y={y * px} width={px} height={px} fill={ch === "a" ? `url(#sigil-${id})` : "#f3d9ad"} />)),
      )}
    </svg>
  );
}

function drawSwing(ctx: CanvasRenderingContext2D, classId: string, aimX: number, aimY: number, cd: number, tile: number) {
  const max = classId === "archer" ? 0.38 : 0.48;
  const progress = Math.max(0, Math.min(1, 1 - cd / max));
  if (progress < 0.04) return;
  const ang = Math.atan2(aimY, aimX);
  const reach = tile * (0.72 + Math.sin(progress * Math.PI) * 0.42);
  const px = Math.max(2, Math.floor(tile * 0.105));
  const color = classId === "fatfish" ? "#dce8ff" : classId === "wizard" ? "#9ecbff" : classId === "cleric" ? "#fff0bd" : classId === "berserker" ? "#ff8a45" : classId === "assassin" ? "#c8a9ff" : classId === "archer" ? "#a9d7ee" : "#ffe0aa";
  ctx.save();
  ctx.rotate(ang);
  ctx.globalCompositeOperation = "lighter";
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  const fade = Math.sin(Math.min(1, progress * 1.18) * Math.PI * 0.5);
  if (classId === "archer" || classId === "wizard") {
    const x = reach * (0.42 + progress * 0.45);
    const y = Math.sin(progress * Math.PI * 2) * tile * 0.08;
    ctx.shadowColor = color;
    ctx.shadowBlur = tile * 0.34;
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.28 + fade * 0.72;
    ctx.beginPath(); ctx.arc(x, y, px * (classId === "wizard" ? 2.4 : 1.6), 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(2, tile * 0.075);
    ctx.beginPath(); ctx.moveTo(x - tile * 0.38, y - tile * 0.04); ctx.lineTo(x + tile * 0.18, y + tile * 0.04); ctx.stroke();
    if (classId === "wizard") {
      for (let i = 0; i < 6; i++) {
        const a = i * Math.PI / 3 + progress * 5;
        ctx.fillRect(x + Math.cos(a) * tile * 0.18, y + Math.sin(a) * tile * 0.18, px, px);
      }
    }
  } else if (classId === "fatfish") {
    const sweep = -1.18 + progress * 2.15;
    ctx.shadowColor = "#b8d9ff"; ctx.shadowBlur = tile * 0.42;
    ctx.strokeStyle = "rgba(174,207,244,0.26)"; ctx.lineWidth = tile * 0.42;
    ctx.beginPath(); ctx.arc(tile * 0.08, 0, tile * 0.78, sweep - 0.38, sweep + 0.38); ctx.stroke();
    ctx.strokeStyle = "rgba(239,247,255," + (0.35 + fade * 0.65) + ")";
    ctx.lineWidth = Math.max(2, tile * 0.105);
    ctx.beginPath(); ctx.arc(tile * 0.08, 0, tile * 0.8, sweep - 0.34, sweep + 0.34); ctx.stroke();
    ctx.save(); ctx.translate(Math.cos(sweep) * tile * 0.8, Math.sin(sweep) * tile * 0.8); ctx.rotate(sweep);
    ctx.fillStyle = "#e7f1ff"; ctx.fillRect(-tile * 0.22, -tile * 0.14, tile * 0.44, tile * 0.28);
    ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 2; ctx.strokeRect(-tile * 0.22, -tile * 0.14, tile * 0.44, tile * 0.28); ctx.restore();
    for (let i = 0; i < 5; i++) {
      const a = sweep + (i - 2) * 0.18, d = tile * (0.72 + (i % 2) * 0.16);
      ctx.fillStyle = "#e8f4ff"; ctx.fillRect(Math.cos(a) * d, Math.sin(a) * d, px * 1.3, px * 1.3);
    }
  } else {
    const arcStart = -1.08 + progress * 1.35, arcEnd = arcStart + 1.05;
    ctx.shadowColor = color; ctx.shadowBlur = tile * 0.38;
    ctx.strokeStyle = color; ctx.globalAlpha = 0.18 + fade * 0.72;
    ctx.lineWidth = tile * (classId === "berserker" ? 0.2 : 0.12);
    ctx.beginPath(); ctx.arc(tile * 0.08, 0, reach * 0.86, arcStart, arcEnd); ctx.stroke();
    ctx.globalAlpha = 0.78 * fade; ctx.lineWidth = Math.max(2, tile * 0.045);
    ctx.beginPath(); ctx.arc(tile * 0.08, 0, reach, arcStart + 0.08, arcEnd - 0.08); ctx.stroke();
    if (classId === "assassin") {
      ctx.beginPath(); ctx.moveTo(tile * 0.28, -tile * 0.26); ctx.lineTo(reach * 0.9, tile * 0.1);
      ctx.moveTo(tile * 0.28, tile * 0.26); ctx.lineTo(reach * 0.9, -tile * 0.1); ctx.stroke();
    } else if (classId === "cleric") {
      for (let i = 0; i < 8; i++) { const a = progress * 3 + i * Math.PI / 4, d = tile * (0.48 + (i % 2) * 0.14); ctx.fillRect(Math.cos(a) * d, Math.sin(a) * d, px * 1.4, px * 1.4); }
    } else if (classId === "berserker") {
      ctx.fillStyle = "#ffd09a";
      for (let i = 0; i < 4; i++) { const a = arcStart + i * 0.24; ctx.fillRect(Math.cos(a) * reach, Math.sin(a) * reach, px * 2, px * 2); }
    }
  }
  ctx.restore();
}
function drawClassHero(ctx: CanvasRenderingContext2D, classId: string, s: number, clock: number, attack = 0, pose: "idle" | "run" | "attack" | "hurt" = "idle") {
  const pulse = 0.5 + Math.sin(clock * 3.2) * 0.5;
  // Four deliberately authored pose beats create a crisp pixel-animation cadence.
  const runFrames = [0, 0.82, 0, -0.82];
  const runFrame = Math.floor(clock * 10) % 4;
  const stride = pose === "run" ? runFrames[runFrame]! : pose === "idle" ? Math.sin(Math.floor(clock * 4) * Math.PI / 2) * 0.12 : 0;
  const attackFrames = [0.12, 0.72, 1, 0.28];
  const attackFrame = Math.min(3, Math.floor(Math.max(0, Math.min(.999, attack)) * 4));
  const attackSwing = pose === "attack" ? attackFrames[attackFrame]! : 0;
  const hurtBeat = pose === "hurt" ? Math.floor(clock * 14) % 2 : 0;
  const palette: Record<string, { main: string; dark: string; light: string; accent: string }> = {
    knight: { main:"#526a86", dark:"#1b2b3d", light:"#c6d0d8", accent:"#e4bd79" },
    archer: { main:"#496d4d", dark:"#1c3327", light:"#9eaa76", accent:"#c6a36b" },
    wizard: { main:"#66508e", dark:"#2a1d45", light:"#b6a2e4", accent:"#8bcbef" },
    assassin: { main:"#493b58", dark:"#17131f", light:"#a58bb7", accent:"#c58af0" },
    cleric: { main:"#d5c6a2", dark:"#51402e", light:"#fff0c9", accent:"#f4ce73" },
    berserker: { main:"#765044", dark:"#2c1b1a", light:"#bda58c", accent:"#e26a4c" },
  };
  const c = palette[classId] ?? palette.knight!;
  const w = s * 0.78, h = s * 1.42;
  ctx.save();
  const attackDrive = pose === "attack" ? attackSwing : 0;
  ctx.translate((attackDrive*s*.075) - hurtBeat*s*.025, -s*.12 + Math.abs(stride)*s*.035 - attackDrive*s*.055);
  ctx.rotate(-attackDrive*.13 + stride*.018 + (pose === "hurt" ? (hurtBeat ? -.055 : .055) : 0));
  // Cape and cloth sway independently to keep the silhouette alive.
  const capeSway = stride*s*.055 + attackDrive*s*.08;
  // The world renderer already draws a grounded contact shadow beneath
  // every actor. Avoid a second oversized black ellipse in class sprites.
  ctx.fillStyle = c.dark;
  ctx.beginPath();
  ctx.moveTo(-w*.27,-s*.18); ctx.lineTo(-w*.52+capeSway,s*.48); ctx.lineTo(-w*.12,s*.36);
  ctx.lineTo(0,s*.56); ctx.lineTo(w*.18,s*.36); ctx.lineTo(w*.52-capeSway,s*.48); ctx.lineTo(w*.27,-s*.18); ctx.closePath(); ctx.fill();
  ctx.fillStyle = c.main;
  ctx.beginPath(); ctx.moveTo(-w*.28,-s*.1); ctx.lineTo(-w*.36,s*.42); ctx.lineTo(0,s*.5); ctx.lineTo(w*.36,s*.42); ctx.lineTo(w*.28,-s*.1); ctx.closePath(); ctx.fill();
  // Legs and boots.
  ctx.fillStyle = c.dark;
  for (const side of [-1, 1]) {
    ctx.save(); ctx.translate(side*s*.13, s*.28); ctx.rotate(side*stride*.24 + (attackDrive ? -attackDrive*.3 : 0) + (pose === "hurt" ? side*.12 : 0));
    ctx.fillRect(-s*.085,0,s*.17,s*.29);
    ctx.fillStyle = classId==="cleric" ? "#e8dfc8" : "#302722";
    ctx.fillRect(-s*.105,s*.23,s*.21,s*.12); ctx.restore();
  }
  // Animated arms swing with the gait; the weapon arm follows attacks.
  for (const side of [-1, 1]) {
    ctx.save(); ctx.translate(side*w*.28,-s*.12);
    const classAttackPose = classId === "archer" ? (side === 1 ? -attackSwing*1.45 : attackSwing*.12)
      : classId === "wizard" ? (side === 1 ? -attackSwing*.95 : -attackSwing*.38)
      : classId === "assassin" ? (side === 1 ? -attackSwing*1.5 : attackSwing*1.25)
      : classId === "cleric" ? (side === 1 ? -attackSwing*.75 : -attackSwing*.55)
      : (side === 1 ? -attackSwing*1.5 : attackSwing*.42);
    ctx.rotate(side*stride*.25 + classAttackPose + (pose === "hurt" ? side*(hurtBeat ? .42 : -.2) : 0));
    ctx.fillStyle=c.main; ctx.fillRect(-s*.075,0,s*.15,s*.34);
    ctx.fillStyle=c.dark; ctx.fillRect(-s*.09,s*.27,s*.18,s*.11);
    ctx.restore();
  }
  // Torso and shoulder armor.
  ctx.fillStyle = c.main;
  ctx.beginPath(); ctx.moveTo(-w*.31,-s*.22); ctx.lineTo(w*.31,-s*.22); ctx.lineTo(w*.25,s*.31); ctx.lineTo(-w*.25,s*.31); ctx.closePath(); ctx.fill();
  ctx.fillStyle = c.light;
  if(attackDrive>.05){
    ctx.globalAlpha=.16+attackDrive*.18;ctx.fillStyle=c.accent;
    ctx.fillRect(-w*.36,-s*.2,w*.72,s*.08);ctx.globalAlpha=1;
  }
  if(classId==="knight" || classId==="berserker") {
    ctx.fillRect(-w*.38,-s*.22,w*.22,s*.17); ctx.fillRect(w*.16,-s*.22,w*.22,s*.17);
    ctx.strokeStyle=c.accent;ctx.lineWidth=Math.max(1,s*.035);ctx.strokeRect(-w*.27,-s*.16,w*.54,s*.4);
  } else {
    ctx.fillStyle=c.dark;ctx.beginPath();ctx.moveTo(-w*.34,-s*.2);ctx.lineTo(-w*.52,s*.02);ctx.lineTo(-w*.22,s*.1);ctx.closePath();ctx.fill();
    ctx.beginPath();ctx.moveTo(w*.34,-s*.2);ctx.lineTo(w*.52,s*.02);ctx.lineTo(w*.22,s*.1);ctx.closePath();ctx.fill();
  }
  // Layered armor bevels and stitched seams improve the pixel silhouette.
  ctx.fillStyle="rgba(255,255,255,.12)";ctx.fillRect(-w*.22,-s*.19,w*.44,s*.035);
  ctx.fillStyle="rgba(0,0,0,.22)";ctx.fillRect(-w*.22,s*.24,w*.44,s*.045);
  ctx.strokeStyle="rgba(245,226,190,.32)";ctx.lineWidth=Math.max(1,s*.018);ctx.beginPath();ctx.moveTo(-w*.22,-s*.12);ctx.lineTo(-w*.18,s*.22);ctx.moveTo(w*.22,-s*.12);ctx.lineTo(w*.18,s*.22);ctx.stroke();
  // Raised collar, belt hardware and tiny material glints give each
  // costume a readable hand-crafted pixel-art finish at gameplay scale.
  ctx.fillStyle=c.dark;
  ctx.fillRect(-w*.24,s*.19,w*.48,s*.075);
  ctx.fillStyle=c.accent;
  ctx.fillRect(-s*.045,s*.185,s*.09,s*.085);
  ctx.fillStyle="rgba(255,244,218,.22)";
  ctx.fillRect(-w*.29,-s*.2,w*.12,s*.045);
  ctx.fillRect(w*.17,-s*.2,w*.12,s*.045);
  ctx.fillStyle="rgba(8,7,9,.22)";
  ctx.fillRect(-w*.31,s*.28,w*.62,s*.035);
  // Class insignia / chest detail.
  ctx.fillStyle=c.accent;
  if(classId==="cleric"){ctx.fillRect(-s*.035,-s*.12,s*.07,s*.28);ctx.fillRect(-s*.13,-s*.02,s*.26,s*.07);}
  else if(classId==="wizard"){ctx.beginPath();ctx.arc(0,s*.01,s*.09,0,Math.PI*2);ctx.fill();ctx.strokeStyle=c.light;ctx.lineWidth=1;ctx.beginPath();ctx.arc(0,s*.01,s*.15,0,Math.PI*2);ctx.stroke();}
  else if(classId==="knight"){ctx.beginPath();ctx.moveTo(0,-s*.13);ctx.lineTo(s*.11,-s*.04);ctx.lineTo(0,s*.11);ctx.lineTo(-s*.11,-s*.04);ctx.closePath();ctx.fill();}
  else if(classId==="archer"){ctx.strokeStyle=c.accent;ctx.lineWidth=s*.045;ctx.beginPath();ctx.moveTo(-s*.15,-s*.12);ctx.lineTo(s*.15,s*.18);ctx.stroke();}
  else if(classId==="assassin"){ctx.beginPath();ctx.moveTo(-s*.14,-s*.03);ctx.lineTo(0,s*.13);ctx.lineTo(s*.14,-s*.03);ctx.strokeStyle=c.accent;ctx.lineWidth=s*.045;ctx.stroke();}
  else {ctx.fillRect(-s*.12,-s*.02,s*.24,s*.07);ctx.fillRect(-s*.035,-s*.14,s*.07,s*.28);}
  // Head, hood / helmet / hair.
  ctx.fillStyle=classId==="cleric"?"#d8b99a":"#9b806c";
  ctx.beginPath();ctx.arc(0,-s*.37,s*.19,0,Math.PI*2);ctx.fill();
  ctx.fillStyle=c.dark;
  if(classId==="knight"){
    ctx.beginPath();ctx.moveTo(-s*.22,-s*.37);ctx.lineTo(-s*.16,-s*.62);ctx.lineTo(s*.16,-s*.62);ctx.lineTo(s*.22,-s*.37);ctx.lineTo(s*.15,-s*.2);ctx.lineTo(-s*.15,-s*.2);ctx.closePath();ctx.fill();
    ctx.fillStyle=c.light;ctx.fillRect(-s*.15,-s*.4,s*.3,s*.045);ctx.fillStyle=c.accent;ctx.fillRect(-s*.025,-s*.37,s*.05,s*.025);
  } else {
    ctx.beginPath();ctx.moveTo(-s*.24,-s*.29);ctx.lineTo(-s*.2,-s*.55);ctx.lineTo(0,-s*.72);ctx.lineTo(s*.2,-s*.55);ctx.lineTo(s*.24,-s*.29);ctx.lineTo(s*.14,-s*.19);ctx.lineTo(-s*.14,-s*.19);ctx.closePath();ctx.fill();
    if(classId==="archer"||classId==="assassin"){ctx.fillStyle=c.light;ctx.fillRect(-s*.12,-s*.35,s*.24,s*.035);}
    else {ctx.fillStyle=c.accent;ctx.beginPath();ctx.arc(0,-s*.37,s*.055,0,Math.PI*2);ctx.fill();}
  }
  // Distinct class silhouettes: layered materials, readable face gear and
  // signature ornaments. Kept inside the existing animated body transform.
  if (classId === "archer") {
    // Forest-leather chest harness and shoulder mantle.
    ctx.strokeStyle = "#c4a477"; ctx.lineWidth = Math.max(1.2, s*.045);
    ctx.beginPath(); ctx.moveTo(-w*.22,-s*.17); ctx.lineTo(w*.18,s*.2);
    ctx.moveTo(w*.22,-s*.17); ctx.lineTo(-w*.18,s*.2); ctx.stroke();
    ctx.fillStyle = "#8a633f"; ctx.fillRect(-w*.3,s*.08,w*.6,s*.055);
    ctx.fillStyle = "#d6bd8d"; ctx.fillRect(-s*.035,s*.07,s*.07,s*.075);
    ctx.fillStyle = "#263b2c"; ctx.beginPath(); ctx.moveTo(-s*.22,-s*.3); ctx.lineTo(-s*.18,-s*.61); ctx.lineTo(0,-s*.7); ctx.lineTo(s*.18,-s*.61); ctx.lineTo(s*.22,-s*.3); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "#a9bd83"; ctx.lineWidth = Math.max(1,s*.025); ctx.stroke();
    // Three fletched arrows on the back quiver.
    ctx.fillStyle = "#d2b27c"; ctx.fillRect(-s*.39,-s*.48,s*.075,s*.52);
    for(let i=0;i<3;i++){ctx.fillStyle="#d8d0b0";ctx.fillRect(-s*.4+i*s*.025,-s*.52,s*.035,s*.11);}
  } else if (classId === "wizard") {
    // Layered arcane mantle, broad pointed hat and floating runic gems.
    ctx.fillStyle = "#3a285d"; ctx.beginPath(); ctx.moveTo(-w*.32,-s*.18); ctx.lineTo(-w*.48,s*.42); ctx.lineTo(0,s*.52); ctx.lineTo(w*.48,s*.42); ctx.lineTo(w*.32,-s*.18); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "#9b82d1"; ctx.lineWidth = Math.max(1,s*.025); ctx.stroke();
    ctx.fillStyle = "#33234f"; ctx.beginPath(); ctx.moveTo(-s*.29,-s*.52); ctx.lineTo(-s*.12,-s*.68); ctx.lineTo(s*.06,-s*.98); ctx.lineTo(s*.17,-s*.66); ctx.lineTo(s*.29,-s*.52); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#9fdcff"; ctx.shadowColor = "#77caff"; ctx.shadowBlur = s*(.12+pulse*.16);
    ctx.beginPath(); ctx.arc(s*.06,-s*.68,s*.045,0,Math.PI*2); ctx.fill(); ctx.shadowBlur = 0;
    ctx.strokeStyle = "#9fdcff"; ctx.lineWidth = Math.max(1,s*.018);
    ctx.beginPath(); ctx.arc(0,s*.02,s*(.2+pulse*.025),clock*.3,clock*.3+Math.PI*1.55); ctx.stroke();
    for(let i=0;i<3;i++){const a=clock*.55+i*Math.PI*2/3;ctx.fillStyle="#b9eaff";ctx.fillRect(Math.cos(a)*s*.34,Math.sin(a)*s*.25-s*.02,s*.035,s*.035);}
  } else if (classId === "assassin") {
    // Wrapped lower-face mask, asymmetrical shoulder plates and twin daggers.
    ctx.fillStyle = "#17131f"; ctx.fillRect(-s*.15,-s*.34,s*.3,s*.12);
    ctx.fillStyle = "#d5c2df"; ctx.fillRect(-s*.105,-s*.375,s*.045,s*.025); ctx.fillRect(s*.06,-s*.375,s*.045,s*.025);
    ctx.strokeStyle = "#b78bd4"; ctx.lineWidth = Math.max(1,s*.025);
    ctx.beginPath(); ctx.moveTo(-w*.32,-s*.18); ctx.lineTo(-w*.53,s*.02); ctx.lineTo(-w*.25,s*.1);
    ctx.moveTo(w*.32,-s*.18); ctx.lineTo(w*.45,-s*.02); ctx.stroke();
    ctx.fillStyle = "#2a2034"; ctx.beginPath(); ctx.moveTo(-s*.2,-s*.59); ctx.lineTo(0,-s*.78); ctx.lineTo(s*.23,-s*.56); ctx.lineTo(s*.15,-s*.28); ctx.lineTo(-s*.16,-s*.28); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "#b78bd4"; ctx.stroke();
    ctx.fillStyle = "#c58af0"; ctx.globalAlpha=.65+.25*pulse; ctx.fillRect(-s*.13,s*.16,s*.26,s*.025); ctx.globalAlpha=1;
  } else if (classId === "cleric") {
    // Ivory stole, gold piping, and a softly pulsing sacred halo.
    ctx.fillStyle = "#e7dcc0"; ctx.beginPath(); ctx.moveTo(-w*.2,-s*.17); ctx.lineTo(-s*.04,-s*.02); ctx.lineTo(-s*.16,s*.34); ctx.lineTo(-s*.3,s*.26); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#c9a85e"; ctx.fillRect(-s*.19,s*.22,s*.045,s*.08);
    ctx.strokeStyle = "#f5d987"; ctx.lineWidth = Math.max(1.2,s*.035);
    ctx.beginPath(); ctx.ellipse(0,-s*.62,s*.28,s*.09,-.08,Math.PI,Math.PI*2); ctx.stroke();
    ctx.globalAlpha=.22+.18*pulse; ctx.fillStyle="#ffe7a3"; ctx.beginPath(); ctx.arc(0,-s*.42,s*.38,0,Math.PI*2); ctx.fill(); ctx.globalAlpha=1;
    ctx.fillStyle="#fff2d0"; ctx.fillRect(-s*.025,-s*.12,s*.05,s*.23);
  } else if (classId === "berserker") {
    // Fur mantle, scarred iron mask and asymmetric warpaint.
    ctx.fillStyle="#4a2b25"; ctx.beginPath(); ctx.moveTo(-w*.34,-s*.2); ctx.lineTo(-w*.58,s*.12); ctx.lineTo(-w*.35,s*.2); ctx.lineTo(-w*.18,s*.02); ctx.closePath(); ctx.fill();
    ctx.fillStyle="#b69a7d";
    for(let i=0;i<5;i++){ctx.beginPath();ctx.moveTo(-w*.48+i*s*.075,s*.02);ctx.lineTo(-w*.43+i*s*.075,s*.25);ctx.lineTo(-w*.37+i*s*.075,s*.05);ctx.closePath();ctx.fill();}
    ctx.fillStyle="#33201d"; ctx.fillRect(-s*.18,-s*.43,s*.36,s*.13);
    ctx.fillStyle="#f18a59"; ctx.fillRect(-s*.12,-s*.39,s*.07,s*.025); ctx.fillRect(s*.05,-s*.39,s*.07,s*.025);
    ctx.fillStyle="#5b3028"; ctx.beginPath(); ctx.moveTo(-s*.2,-s*.51); ctx.lineTo(-s*.34,-s*.79); ctx.lineTo(-s*.1,-s*.63); ctx.lineTo(s*.08,-s*.63); ctx.lineTo(s*.32,-s*.82); ctx.lineTo(s*.22,-s*.49); ctx.closePath(); ctx.fill();
    ctx.strokeStyle="#d17a56"; ctx.lineWidth=Math.max(1,s*.03); ctx.stroke();
    ctx.strokeStyle="#e26a4c"; ctx.lineWidth=Math.max(1,s*.035); ctx.beginPath(); ctx.moveTo(-s*.1,-s*.18); ctx.lineTo(s*.13,s*.2); ctx.stroke();
  }
  // Weapon props pivot around the weapon-side grip instead of floating
  // rigidly beside the body. The same attack beat drives the arm and weapon.
  ctx.save();
  ctx.translate(s*.35,-s*.04);
  ctx.rotate(-attackDrive*.88 + stride*.075 + (pose === "hurt" ? .12 : 0));
  ctx.translate(-s*.35,s*.04);
  // Class-specific silhouette props.
  ctx.lineWidth=Math.max(1.5,s*.045);ctx.lineCap="round";ctx.lineJoin="round";
  if(classId==="knight"){
    ctx.fillStyle=c.dark;ctx.beginPath();ctx.moveTo(-s*.42,-s*.17);ctx.lineTo(-s*.65,-s*.1);ctx.lineTo(-s*.61,s*.2);ctx.lineTo(-s*.39,s*.29);ctx.lineTo(-s*.31,s*.02);ctx.closePath();ctx.fill();ctx.strokeStyle=c.light;ctx.stroke();
    ctx.strokeStyle=c.light;ctx.beginPath();ctx.moveTo(s*.38,-s*.2);ctx.lineTo(s*.56,s*.3);ctx.stroke();
  } else if(classId==="archer"){
    ctx.strokeStyle=c.accent;ctx.beginPath();ctx.arc(s*.45,0,s*.3,-1.25,1.25);ctx.stroke();ctx.strokeStyle=c.light;ctx.beginPath();ctx.moveTo(s*.54,-s*.29);ctx.lineTo(s*.54,s*.29);ctx.stroke();
    ctx.fillStyle="#8a633f";ctx.fillRect(-s*.37,-s*.32,s*.09,s*.38);
  } else if(classId==="wizard"){
    ctx.strokeStyle=c.accent;ctx.lineWidth=s*.055;ctx.beginPath();ctx.moveTo(s*.47,-s*.55);ctx.lineTo(s*.42,s*.54);ctx.stroke();
    ctx.shadowColor=c.accent;ctx.shadowBlur=s*(.15+pulse*.15);ctx.fillStyle=c.accent;ctx.beginPath();ctx.arc(s*.47,-s*.57,s*.1,0,Math.PI*2);ctx.fill();ctx.shadowBlur=0;
  } else if(classId==="assassin"){
    ctx.strokeStyle=c.light;ctx.lineWidth=s*.055;ctx.beginPath();ctx.moveTo(-s*.48,-s*.08);ctx.lineTo(-s*.65,s*.23);ctx.moveTo(s*.43,-s*.08);ctx.lineTo(s*.61,s*.22);ctx.stroke();
  } else if(classId==="cleric"){
    ctx.strokeStyle=c.accent;ctx.lineWidth=s*.045;ctx.beginPath();ctx.arc(0,-s*.48,s*.29,Math.PI*1.08,Math.PI*1.92);ctx.stroke();
    ctx.shadowColor=c.accent;ctx.shadowBlur=s*.2;ctx.fillStyle=c.accent;ctx.beginPath();ctx.arc(s*.35,-s*.04,s*.09,0,Math.PI*2);ctx.fill();ctx.shadowBlur=0;
  } else {
    ctx.strokeStyle=c.accent;ctx.lineWidth=s*.07;ctx.beginPath();ctx.moveTo(s*.38,-s*.06);ctx.lineTo(s*.62,s*.38);ctx.stroke();
    ctx.fillStyle="#b9a18a";ctx.beginPath();ctx.moveTo(s*.52,s*.15);ctx.lineTo(s*.78,s*.02);ctx.lineTo(s*.85,s*.32);ctx.lineTo(s*.61,s*.45);ctx.closePath();ctx.fill();ctx.strokeStyle=c.accent;ctx.stroke();
  }
  ctx.restore();
  // A compact, class-tinted impact arc peaks on the strike frame. It is
  // deliberately separate from the weapon silhouette so the weapon stays crisp.
  if (pose === "attack" && attackDrive > .48) {
    const impact = Math.min(1, (attackDrive - .48) / .52);
    const tint = classId === "wizard" ? "#9bdcff"
      : classId === "cleric" ? "#ffe7a3"
      : classId === "assassin" ? "#d9a0ff"
      : classId === "archer" ? "#d9edaa"
      : classId === "berserker" ? "#ff9b68" : "#dcecff";
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha = impact * .72;
    ctx.strokeStyle = tint;
    ctx.lineWidth = Math.max(1.5, s * .045);
    ctx.shadowColor = tint;
    ctx.shadowBlur = s * .13;
    ctx.beginPath();
    ctx.arc(s*.24, -s*.02, s*(.38 + impact*.08), -1.05, .58);
    ctx.stroke();
    ctx.globalAlpha = impact * .32;
    ctx.lineWidth = Math.max(1, s*.018);
    ctx.beginPath();
    ctx.arc(s*.24, -s*.02, s*.5, -.92, .32);
    ctx.stroke();
    ctx.restore();
  }
}

function drawFrameAtlas(ctx: CanvasRenderingContext2D, sheet: HTMLImageElement | null, s: number, clock: number, pose: "idle" | "run" | "attack" | "hurt", attack: number) {
  if (!sheet?.complete || sheet.naturalWidth < 4 || sheet.naturalHeight < 4) return false;
  const row = pose === "idle" ? 0 : pose === "run" ? 1 : pose === "attack" ? 2 : 3;
  const frame = pose === "attack"
    ? Math.min(3, Math.max(0, Math.floor(attack * 4)))
    : pose === "hurt" ? Math.min(3, Math.floor((clock * 9) % 4))
    : Math.floor(clock * (pose === "run" ? 10 : 3.5)) % 4;
  const fw = sheet.naturalWidth / 4, fh = sheet.naturalHeight / 4;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  // drawGlyph has already translated the canvas to the actor's world
  // position, so destination coordinates must stay local to that origin.
  ctx.drawImage(sheet, frame * fw, row * fh, fw, fh, -s * .62, -s * .82, s * 1.24, s * 1.24);
  ctx.restore();
  return true;
}

const maidSheet=loadCanvasImage("/maid16.webp");
function maidFrame(c:CanvasRenderingContext2D,size:number,t:number,pose:string,u:number,left:boolean,toss:boolean,empty=false){
  if(!maidSheet?.complete||!maidSheet.naturalWidth)return false;
  let frame=[0,0,0,0,1,2,3,3,3,3,3,0][Math.floor(t*9)%12]??0;
  if(pose==="run")frame=4+Math.floor(t*11)%4;
  if(pose==="hurt")frame=8;
  if(pose==="attack")frame=toss?(u<.09?12:u<.29?13:u<.65?14:15):8+Math.min(3,Math.floor(u*4));
  if(empty&&frame<13)frame=14;
  frame = safeCell(maidSheet, frame);
  if (frame < 0) return false;
  const span=size*1.42;
  c.save();c.scale(left?-1:1,1);c.imageSmoothingEnabled=true;
  c.drawImage(maidSheet,frame%4*128,Math.floor(frame/4)*128,128,128,-span*.5,-span*.69,span,span);
  c.restore();return true;
}
const bossInk=["#9eff80","#4df6ff","#edafff","#ff7136","#a4deff","#cd82ff","#38eddb"];
function spell(c:CanvasRenderingContext2D,id:string,x:number,y:number,dx:number,dy:number,tile:number,u:number,skill=false){
  if(u<0||u>=1)return;
  const angle=Math.atan2(dy,dx),d=Math.hypot(dx,dy),pi=Math.PI;
  const ink:Record<string,string>={archer:"#79ffbf",wizard:"#78bcff",assassin:"#ea83ff",cleric:"#ffd065",berserker:"#ff592f",fatfish:"#62eaff"};
  const tint=ink[id];if(!tint)return;
  c.save();c.translate(x,y);c.scale(tile,tile);c.rotate(angle);
  c.globalAlpha=Math.min(1,(1-u)*2.5);c.lineCap="round";c.lineJoin="round";
  c.shadowColor=tint;c.shadowBlur=tile*.14;c.strokeStyle=tint;c.fillStyle=tint;
  const line=(pts:number[],w=.04,color=tint)=>{
    c.strokeStyle=color;c.lineWidth=w;c.beginPath();c.moveTo(pts[0]!,pts[1]!);
    for(let i=2;i<pts.length;i+=2)c.lineTo(pts[i]!,pts[i+1]!);c.stroke();
  };
  const ring=(r:number,start=0,end=2*pi)=>{c.beginPath();c.arc(0,0,r,start,end);c.stroke();};
  const travel=Math.min(1,u*3.5);
  if(id==="archer"){
    for(const j of (skill?[-1,0,1]:[0])){
      const h=j*.42*Math.sin(travel*pi),tip=d*travel;
      line([Math.max(0,tip-1.3),h,tip,h],.087);
      line([tip-.26,h-.12,tip,h,tip-.26,h+.12],.047,"#efffff");
      line([Math.max(0,tip-.78),h,tip,h],.025,"#ffffff");
    }
  }else if(id==="wizard"){
    const pts=[0,0];
    for(let i=1;i<12;i++)pts.push(d*i/12,.14*Math.sin(i*17+Math.floor(u*9)));
    pts.push(d,0);line(pts,.092);line(pts,.029,"#fff");
  }else if(id==="berserker"){
    c.lineWidth=.15;ring(1.1,-1.75+u,1.5+u);c.strokeStyle="#ffdc7e";c.lineWidth=.044;ring(1.25,-1.5+u,1.3+u);
    for(let j=-2;j<=2;j++)line([.66,j*.18,1.1,j*.27+.13,1.55+u*.6,j*.44],.033);
  }
  c.translate(d,0);c.rotate(-angle);
  if(id==="assassin"){
    for(const sign of [-1,1]){
      const end=Math.min(1,u*5-(sign>0?.8:0));if(end<0)continue;
      line([-.74,sign*.65,(end-.5)*1.48,sign*(.5-end)*1.3],.13);
      line([-.74,sign*.65,(end-.5)*1.48,sign*(.5-end)*1.3],.035,"#fff3ff");
    }
  }else if(id==="cleric"){
    line([0,-3,0,.38],.18);line([0,-2.7,0,.38],.065,"#fffce5");line([-.39,-.46,.39,-.46],.085,"#fffce5");
    c.scale(1,.43);c.lineWidth=.055;ring(.35+u*.62);
  }else if(id==="fatfish"){
    c.save();c.scale(1,.46);c.lineWidth=.06;ring(.2+u*1.18);c.strokeStyle="#dbfcff";ring(.1+u*.85);c.restore();
    for(let i=-3;i<=3;i++){c.beginPath();c.ellipse(i*u*.47,-Math.sin(u*pi)*(.55+.42*Math.cos(i*3)),.048,.12,i*.33,0,pi*2);c.fill();}
  }else if(id==="wizard"){
    c.rotate(u*3);c.lineWidth=.04;ring(.52);for(let j=0;j<2;j++){line([0,-.56,.49,.28,-.49,.28,0,-.56]);c.rotate(pi);}
  }
  if(id!=="archer"||travel===1)for(let j=0;j<9;j++){
    c.rotate(2*pi/9);const r=(.12+u*(j%3+1)*.28)*(skill?1.45:1);
    line([r,0,r+.12,0],.037,j%2?tint:"#fff");
  }
  c.restore();
}
function sigilFx(c:CanvasRenderingContext2D,k:number,x:number,y:number,r:number,u:number,blast:boolean){
  c.save();c.translate(x,y);c.scale(r,r);const tau=Math.PI*2;
  const ink=bossInk[k]??"#fff";c.strokeStyle=ink;c.fillStyle=ink;
  c.shadowColor=ink;c.shadowBlur=r*.13;c.lineWidth=.046;
  c.globalAlpha=blast?1-u:.85;
  if(!blast){
    c.beginPath();c.arc(0,0,1,0,tau);c.stroke();
    c.lineWidth=.09;c.beginPath();c.arc(0,0,.88,-tau/4,tau*(u-.25));c.stroke();
    c.globalAlpha=.13+u*.22;c.fillRect(-.09,-.32,.18,.64);
    c.globalAlpha=.75;c.scale(.43,.43);
  }else c.scale(.65+u*.62,.65+u*.62);
  const n=[5,4,2,8,6,3,3][k]??4;
  c.rotate(k===5?u*4:0);
  for(let i=0;i<n;i++){
    c.beginPath();
    if(k===0){c.moveTo(0,0);c.quadraticCurveTo(.67,-.25,.32,-1);c.lineTo(.16,-.48);c.lineTo(-.16,-.64);}
    if(k===1){c.moveTo(0,0);c.lineTo(.2,-.54);c.lineTo(0,-1.14);c.lineTo(-.2,-.54);c.closePath();}
    if(k===2){c.moveTo(-.16,0);c.lineTo(0,-1.24);c.lineTo(.16,0);c.moveTo(-.4,-.2);c.lineTo(.4,-.2);}
    if(k===3){c.moveTo(0,0);c.lineTo(.15,-.38);c.lineTo(-.06,-.51);c.lineTo(.11,-(i%2?.77:1.1));}
    if(k===4){c.moveTo(0,0);c.lineTo(0,-1);c.moveTo(-.22,-.78);c.lineTo(0,-.55);c.lineTo(.22,-.78);}
    if(k===5)c.arc(0,-.31,.52,0,4.1);
    if(k===6){const h=(i-1)*.48;c.moveTo(-.91,h);c.bezierCurveTo(-.35,h-.7,.17,h+.66,.91,h-.16);}
    c.stroke();if(k<3){c.globalAlpha*=.55;c.fill();c.globalAlpha/=.55;}
    if(k!==6)c.rotate(tau/n);
  }
  c.restore();
}

function drawGlyph(ctx: CanvasRenderingContext2D, kind: Kind, classId: string, cx: number, cy: number, s: number, rank: string, clock = 0, attack = 0, fatfishMode: "melee" | "ranged" = "melee", gKnightPose: "idle" | "run" | "attack" | "hurt" = "idle", facingLeft=false, hurtProgress=0) {
  ctx.save();
  ctx.translate(cx, cy);
  if(kind==="player"&&classId==="hajimi"){
    const row=gKnightPose==="attack"?2:gKnightPose==="run"?1:0;
    catSprite(ctx,0,s*.42,s*1.28,row,row===2?attack*4:clock*(row?11:4)%4,facingLeft);
    ctx.restore();return;
  }
  if(kind==="player"&&classId==="fatfish"&&maidFrame(ctx,s,clock,gKnightPose,attack,facingLeft,fatfishMode==="ranged")){ctx.restore();return;}
  const phase = clock * (kind === "player" ? 5.2 : 3.4) + cx * 0.031 + cy * 0.027;
  const breathing = Math.sin(phase);
  const bob = kind === "player" ? breathing * s * 0.045 : breathing * s * 0.026;
  ctx.translate(0, bob);
  if (kind !== "potion" && kind !== "chest" && kind !== "merchant") { const squash = 1 + breathing * (kind === "player" ? 0.018 : 0.012); ctx.scale(1 / squash, squash); }
  const color = COLORS[kind];
  const r = s * 0.28;
  // Do not paint a second sprite-level shadow for the player. The previous
  // ellipse was transformed together with class sprites and could become an
  // oversized dark patch for non-atlas classes.
  if (kind !== "player") {
    ctx.fillStyle = "rgba(0,0,0,0.24)";
    ctx.beginPath();
    ctx.ellipse(0, r * 0.95, r * 0.72, r * 0.2, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(1.4, s * 0.07);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  if (rank === "elite" || rank === "boss" || rank === "elite-boss") {
    ctx.strokeStyle = rank === "elite" ? EMBER : BLOOD;
    ctx.strokeRect(-r * 1.35, -r * 1.35, r * 2.7, r * 2.7);
    ctx.strokeStyle = color;
  }
  if (kind === "player") {
    // Player sprites must never inherit a transient alpha/composite/filter state
    // from previously drawn world effects (hit flashes, particles, etc.).
    // Such leaked canvas state presented as intermittent player disappearance.
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
    ctx.filter = "none";
    ctx.shadowBlur = 0;
    if (classId === "fatfish") {
      const heroImage = FATFISH_HERO;
      if (heroImage?.complete && heroImage.naturalWidth > 0) {
        const size = s * 2.35;
        const idleLift = Math.sin(phase * 0.72) * s * 0.025;
        // Big Fat Fish keeps its original portrait, with a buoyant body sway
        // and a little fin-like wobble; the iron basin is animated separately.
        ctx.save();
        ctx.rotate(Math.sin(clock * 3.1) * 0.035 - attack * 0.12);
        ctx.drawImage(heroImage, -size / 2, -size * 0.78 - idleLift, size, size);
        const fin = Math.sin(clock * 8.5) * s * .055;
        ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = .42; ctx.fillStyle = "#9bd9ee";
        ctx.beginPath();ctx.moveTo(-s*.48,-s*.24);ctx.lineTo(-s*.7-fin,-s*.04);ctx.lineTo(-s*.48,s*.02);ctx.closePath();ctx.fill();
        ctx.beginPath();ctx.moveTo(s*.46,-s*.22);ctx.lineTo(s*.67+fin,-s*.02);ctx.lineTo(s*.47,s*.04);ctx.closePath();ctx.fill();
        ctx.globalAlpha=.55;ctx.strokeStyle="#d8f4ff";ctx.lineWidth=Math.max(1,s*.035);ctx.beginPath();ctx.arc(0,-s*.38,s*.76,Math.PI*1.12,Math.PI*1.88);ctx.stroke();
        ctx.restore();
        ctx.fillStyle = "rgba(143,211,231,.8)";
        for (let i=0;i<2;i++) {
          const bx = -s*.28 + i*s*.55 + Math.sin(clock*2+i)*s*.035;
          const by = -s*.55 - ((clock*.22+i*.5)%1)*s*.18;
          ctx.globalAlpha = .45 + .35*Math.sin(clock*4+i);
          ctx.beginPath(); ctx.arc(bx,by,s*.025,0,Math.PI*2); ctx.fill();
        }
        ctx.globalAlpha = 1;
      } else {
        ctx.beginPath(); ctx.arc(0, -r * 0.2, r * 0.7, 0, Math.PI * 2); ctx.fill();
      }
    } else {
      if(facingLeft)ctx.scale(-1,1);
      paintHero(ctx,classId,s,clock,gKnightPose==='hurt'?hurtProgress:attack,gKnightPose);
    }
    // Base-class weapons are already part of their character renderer / knight atlas.
    // Drawing the generic overlay again caused two weapons to occupy the same hand.
    // Big Fat Fish keeps its separate animated iron-basin prop.
    if (classId === "fatfish") {
      drawHeldWeapon(ctx, fatfishMode === "ranged" ? "fatfish-ranged" : "fatfish", s, clock, attack);
    }
  } else if (kind === "potion") {
    ctx.fillRect(-r * 0.22, -r * 0.15, r * 0.44, r * 0.9);
    ctx.fillRect(-r * 0.12, -r * 0.5, r * 0.24, r * 0.35);
    ctx.fillStyle = INK;
    ctx.fillRect(-r * 0.08, r * 0.05, r * 0.16, r * 0.35);
  } else if (kind === "chest" || kind === "merchant") {
    ctx.fillRect(-r, -r * 0.2, r * 2, r * 1.05);
    ctx.fillStyle = kind === "merchant" ? PARCHMENT : INK;
    ctx.fillRect(-r * 0.9, -r * 0.55, r * 1.8, r * 0.4);
    ctx.fillStyle = INK;
    ctx.fillRect(-r * 0.12, r * 0.05, r * 0.24, r * 0.4);
  } else if (FOE_ICON[kind]) {
    const accent = rank === "elite" ? EMBER : rank === "boss" || rank === "elite-boss" ? "#ffd56a" : INK;
    drawPixelIcon(ctx, FOE_ICON[kind]!, color, accent, Math.max(3, Math.floor(s * 0.16)));
    // Lit eyes and a restrained rim highlight keep silhouettes readable.
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.fillStyle = rank === "boss" || rank === "elite-boss" ? "#ffe3a0" : "#ffb18b";
    ctx.shadowColor = rank === "boss" || rank === "elite-boss" ? "#ffbd62" : "#e87968";
    ctx.shadowBlur = s * (rank === "boss" || rank === "elite-boss" ? .16 : .08);
    ctx.fillRect(-s * .17, -s * .12, Math.max(2, s * .065), Math.max(2, s * .055));
    ctx.fillRect(s * .105, -s * .12, Math.max(2, s * .065), Math.max(2, s * .055));
    ctx.restore();
    if (rank === "boss" || rank === "elite-boss") {
      const horn = s * .22;
      ctx.fillStyle = rank === "elite-boss" ? "#d6c5a5" : "#f0c36e";
      ctx.beginPath();
      ctx.moveTo(-s*.2,-s*.28); ctx.lineTo(-s*.34,-s*.28-horn); ctx.lineTo(-s*.04,-s*.2); ctx.closePath(); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(s*.2,-s*.28); ctx.lineTo(s*.34,-s*.28-horn); ctx.lineTo(s*.04,-s*.2); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#fff0c4";
      ctx.fillRect(-s * 0.045, -s * 0.62, s * 0.09, s * 0.12);
    }
  } else {
    drawPixelIcon(ctx, FOE_ICON.goblin!, color, INK, Math.max(3, Math.floor(s * 0.16)));
  }
  ctx.restore();
}

const harbor = loadCanvasImage("/spring-harbor.webp");
const roomAtlas=loadCanvasImage("/harbor-rooms.webp");
const arenaAtlas=loadCanvasImage("/regional-arenas.webp");
const roomInfo=[
  ["hearth","炉火小屋","Hearth","炉火与余烬雕像","Hearth & shrine"],
  ["shop","海湾商店","Market","交易","Trade"],
  ["tailor","换角大厅","Guild","切换职业","Change class"],
  ["casino","紫藤厅","Casino","入座","Play"],
  ["kennel","伙伴之家","Pet lodge","照顾伙伴","Meet pets"],
  ["gate","遗迹前厅","Sanctum","穿越传送门","Enter portal"]
];
function panelArt(c:CanvasRenderingContext2D,img:HTMLImageElement|null,i:number,x:number,y:number,w:number,h:number){
  if(!img?.complete||!img.naturalWidth)return false;
  c.drawImage(img,(i%3)*512+3,Math.floor(i/3)*512+3,506,506,x,y,w,h);
  return true;
}
function roomAction(g:Game){
  const room=g.room!;
  const zh=g.lang==="zh",info=roomInfo.find(r=>r[0]===room.id)!;
  if(room.y>=.78)return zh?"返回小镇":"Return outside";
  if(room.y<=.62)return info[zh?3:4];
  return zh?"向上互动 · 向下离开":"Walk up to interact · Down to exit";
}
const petArt=loadCanvasImage("/companions.webp");
const petColors=["#ffc34b","#ff9568","#a9efff","#ce98ff"];
const petRows=[0,148,256,374,512];
const petColumns=[
 [0,128,250,381,506,630,768],[0,123,250,381,504,626,768],
 [0,124,243,380,504,625,768],[0,123,241,390,501,618,768]
];
function petFrame(c:CanvasRenderingContext2D,row:number,pose:number,evolved:boolean,x:number,y:number,size:number,left:boolean){
  if(!petArt?.complete||petArt.naturalWidth!==768||row<0)return;
  const col=pose+(evolved?3:0),cuts=petColumns[row]!;
  const sx=cuts[col]!,sy=petRows[row]!,sw=cuts[col+1]!-sx,sh=petRows[row+1]!-sy;
  c.save();c.translate(x,y);if(left)c.scale(-1,1);
  c.drawImage(petArt,sx,sy,sw,sh,-sw*size/256,-sh*size/256,sw*size/128,sh*size/128);
  c.restore();
}
function paintCompanion(c:CanvasRenderingContext2D,g:Game,ox:number,oy:number,s:number,fx:boolean){
  const a=g.companion;
  if(!a||!g.pet||g.fork?.travel)return;
  const row=PETS.findIndex(p=>p.id===g.pet),evolved=petLevel(g.petXp??0)===5;
  const t=g.clock,x=ox+(a.x+.5)*s,y=oy+(a.y+.5+(row===1?0:-.24+.05*Math.sin(t*6)))*s;
  const u=a.hit?Math.min(1,(t-a.hit.at)/.32):1;
  c.save();
  c.fillStyle="#100d2259";c.beginPath();c.ellipse(x,oy+(a.y+.73)*s,.22*s,.07*s,0,0,Math.PI*2);c.fill();
  if(fx&&a.hit&&u<1){
    const dx=ox+(a.hit.x+.5)*s-x,dy=oy+(a.hit.y+.5)*s-y;
    for(let j=0;j<5;j++){
      const v=Math.min(1,Math.max(0,u*1.7-j*.07));
      sparkle(c,x+dx*v,y+dy*v-s*.36*Math.sin(v*Math.PI),s*(.15-.02*j)*(1-u),petColors[row]!);
    }
  }
  if(g.awake&&fx){c.shadowColor=petColors[row]!;c.shadowBlur=s*.22;}
  petFrame(c,row,u<1?2:Math.floor(t*6)%2,evolved,x,y,s*(evolved?.76:.63),a.left);
  c.restore();
}
function HearthGallery({home:h,zh,labels,update}:{home:Home;zh:boolean;labels:string[];update:(h:Home)=>void}){
  const [time,setTime]=useState(()=>harborForecast());
  useEffect(()=>{
    const timer=window.setInterval(()=>setTime(harborForecast()),1000);
    return ()=>window.clearInterval(timer);
  },[]);
  const clock=(seconds:number)=>Math.floor(seconds/60)+":"+String(seconds%60).padStart(2,"0");
  const pet=h.pet?h.companions[h.pet]:null;
  const button="rounded-lg border border-amber-300/40 px-2 py-2 disabled:opacity-50";
  return <section className="space-y-2 rounded-xl border border-amber-300/30 bg-[#171524] p-3 text-xs text-amber-100">
    <div className="flex justify-between"><strong>{zh?"海湾小屋":"Harbor cottage"}</strong>
      <span>{(zh?["清晨","白昼","黄昏","深夜"]:["Dawn","Day","Dusk","Night"])[time.phase]} · {time.rain?(zh?"雨 · 浇水 +2":"Rain · Water +2"):(zh?"晴":"Clear")}</span></div>
    <div className="flex flex-wrap gap-x-4 gap-y-1 rounded bg-sky-950/60 p-2 tabular-nums text-sky-100">
      <span>{time.rain?(zh?"雨停":"Rain ends"):(zh?"降雨":"Rain starts")} · {clock(time.rainIn||time.changesIn)}</span>
      {!h.star&&<span>{time.nightIn?(zh?"入夜":"Nightfall"):(zh?"守灯人离开":"Keeper leaves")} · {clock(time.nightIn||time.changesIn)}</span>}
    </div>
    {!h.star&&<p>{zh?"星灯任务":"Star lantern"} · {zh?"小屋":"Cottage"} {h.homeLevel}/3 · {zh?"奖章":"Trophy"} {h.trophies?1:0}/1 · {zh?"回声果":"Fruit"} {Math.min(2,h.produce)}/2</p>}
    <p>{zh?"战利品墙 · 各区域首领":"Trophies · Regional bosses"}</p>
    <div className="grid grid-cols-4 gap-1">{regions.map((r,i)=>
      <span className="rounded bg-black/30 p-1 text-center" key={i} style={{color:h.trophies&(1<<i)?r[4]:"#9893a6"}}>
        {h.trophies&(1<<i)?"◆ ":"◇ "}{r[zh?2:3]}</span>)}</div>
    <div className="flex flex-wrap gap-2">
      <button type="button" className={button} disabled={h.homeLevel<1} onClick={()=>update(furnish("rug"))}>{zh?"Lv.1 换地毯":"Lv.1 Change rug"}</button>
      <button type="button" className={button} disabled={h.homeLevel<2} onClick={()=>update(furnish("display",labels))}>{zh?"Lv.2 展示当前武器":"Lv.2 Mount weapon replica"}</button>
    </div>
    {h.display.length>0&&<p>⚔ {h.display[zh?0:1]}</p>}
    <p>{zh?"回声果":"Echo fruit"} × {h.produce} · {zh?"每次收获 +1":" +1 per harvest"}</p>
    {pet&&<button type="button" className={button} disabled={!h.produce||time.day<=h.fed||(pet.xp>=40&&pet.bond>=10)}
      onClick={()=>update(furnish("feed"))}>{time.day<=h.fed?(zh?"今日已喂食":"Fed today"):(zh?"喂食 1 果 · +3 经验 / +1 羁绊":"Feed 1 fruit · +3 XP / +1 bond")} · {pet.xp}/40</button>}
    {h.star?<p>✦ {zh?"守灯人的星灯已点亮":"Keeper’s star lantern lit"}</p>:
      h.homeLevel===3&&time.phase===3?
      <button type="button" className={button} disabled={!h.trophies||h.produce<2} onClick={()=>update(furnish("visit"))}>
        {zh?"守灯人 · 展示一枚奖章并赠送两颗果实，换取星灯":"Keeper · Show a trophy and give 2 fruit for a star lantern"}</button>:
      <p>{zh?"Lv.3 阁楼 · 夜深时，有人提灯来访。":"Lv.3 Loft · A lantern bearer visits at night."}</p>}
  </section>
}

function renderRoom(c:CanvasRenderingContext2D,g:Game,w:number,h:number,lodge?:Home){
  const room=g.room!,i=roomInfo.findIndex(r=>r[0]===room.id),t=g.clock;
  const span=Math.floor(Math.min(w,h)),x=Math.floor((w-span)/2),y=Math.floor((h-span)/2);
  c.save();
  c.fillStyle="#180f1c";c.fillRect(0,0,w,h);
  if(w>span||h>span){
    c.globalAlpha=.28;
    panelArt(c,roomAtlas,i,0,0,w,h);
    c.globalAlpha=1;
  }
  c.translate(x,y);
  c.fillStyle="#684735";c.fillRect(0,0,span,span);
  panelArt(c,roomAtlas,i,0,0,span,span);
  if(i===0&&lodge){
    c.save();
    c.scale(span/200,span/200);
    if(lodge.homeLevel){
      c.fillStyle=["#792f40","#205962","#453975"][lodge.rug]!;
      c.fillRect(58,116,84,30);
      c.strokeStyle="#e1b569";c.lineWidth=1;c.strokeRect(61,119,78,24);
      c.fillStyle="#efd195";c.textAlign="center";c.font="bold 10px serif";c.fillText("◇   ✦   ◇",100,134);
    }
    if(lodge.homeLevel>=2){
      c.fillStyle="#28171c";c.fillRect(52,43,96,16);
      c.fillStyle="#edc984";c.textAlign="center";c.font="bold 7px serif";
      c.fillText(lodge.display[g.lang==="zh"?0:1]||"⚔",100,54,90);
    }
    if(lodge.homeLevel===3){
      c.fillStyle="#462634";c.fillRect(46,32,108,10);
      regions.forEach((r,j)=>{c.fillStyle=lodge.trophies&(1<<j)?r[4]:"#211929";c.fillRect(52+15*j,34,6,6);});
      if(lodge.star){
        c.shadowColor="#ffae49";c.shadowBlur=14;c.fillStyle="#ffe798";c.font="16px serif";
        c.fillText("✦",100,81+Math.sin(t*2)*2);
      }
    }
    c.restore();
  }
  const size=span*.105;
  for(const side of [-1,1]){
    const a=span*(.5+side*.18),b=span*.33;
    const glow=c.createRadialGradient(a,b,0,a,b,span*.22);
    glow.addColorStop(0,i===5?"#42fff87a":"#ffb7336a");glow.addColorStop(1,"#ffdf6800");
    c.globalAlpha=.7+.25*Math.sin(t*5+side);c.fillStyle=glow;c.fillRect(a-span*.22,b-span*.22,span*.44,span*.44);
  }
  c.globalAlpha=1;
  if(i===5){
    for(let j=0;j<24;j++){
      const angle=t*1.7+j*2.4,r=span*(.05+.05*Math.sin(j+t));
      c.fillStyle="#c9fffa";c.fillRect(span*.5+r*Math.cos(angle),span*.225+r*Math.sin(angle),3,3);
    }
  }
  if(i===1||i===3){
    if(i===1)folk(c,2,Math.floor(t)%5===0?3:0,span*.5,span*.395,size*1.12,false);
  }
  if(i===4&&lodge){
    PETS.forEach((pet,k)=>{
      if(!petVisible(lodge,pet.id))return;
      const info=lodge.companions[pet.id],u=t*1.4+k;
      const x=span*(.25+.16*k+.052*Math.sin(u)),y=span*(.47+.06*Math.cos(u*1.5));
      if(lodge.pet===pet.id){
        c.strokeStyle=petColors[k]!;c.beginPath();c.ellipse(x,y+size*.31,size*.41,size*.11,0,0,Math.PI*2);c.stroke();
      }
      petFrame(c,k,Math.floor(t*5+k)%2,petLevel(info?.xp??0)===5,x,y,size*.94,Math.cos(u)<0);
    });
  }
  const player=g.actors.find(a=>a.id===g.playerId)!;
  const px=span*room.x,py=span*room.y;
  c.fillStyle="#1c0e295e";c.beginPath();c.ellipse(px,py,size*.37,size*.09,0,0,Math.PI*2);c.fill();
  drawGlyph(c,"player",player.classId,px,py-size*.39,size,player.rank,t,0,g.fatfishMode??"melee",room.walking?"run":"idle",room.facing);
  drawVitals(c,player,px,py-size*1.23);
  c.textAlign="center";c.font="bold "+Math.max(13,Math.floor(span*.029))+"px system-ui";
  const name=roomInfo[i][g.lang==="zh"?1:2];
  c.strokeStyle="#241326";c.lineWidth=5;c.strokeText(name,span/2,span*.08);
  c.fillStyle="#fff1be";c.fillText(name,span/2,span*.08);
  c.restore();
}
function drawRegion(c:CanvasRenderingContext2D,g:Game,ox:number,oy:number,tile:number,w:number,h:number){
  const idx=regionIndex(g.wave),area=regions[idx],t=g.clock;
  if(!arenaAtlas?.complete||!arenaAtlas.naturalWidth)return false;
  c.save();
  c.fillStyle=["#101d1a","#1f1617","#181125","#240f17","#12233c","#120d29","#072932"][idx];c.fillRect(0,0,w,h);
  const width=tile*35,height=tile*23;
  panelArt(c,arenaAtlas,idx===6?1:idx,ox-tile*.5,oy-tile*.5,width,height);
  if(idx===6){
    c.fillStyle="#00678270";c.fillRect(0,0,w,h);
    c.strokeStyle="#97ffff48";c.lineWidth=2;
    for(let j=0;j<12;j++){
      c.beginPath();
      for(let n=0;n<=40;n++)c.lineTo(n*w/40,j*h/11+Math.sin(t+n*.43+j)*8);
      c.stroke();
    }
  }
  c.fillStyle=area[4];
  for(let j=0;j<48;j++){
    const u=shade(13+j*53)%1000/1000,v=shade(127+j*41)%1000/1000;
    const px=ox+u*tile*34+Math.sin(t+j)*tile*.33;
    const py=oy+((v*22+(idx===4?1:-1)*t*(.27+j%4*.1))%22+22)%22*tile;
    c.globalAlpha=.38+.24*Math.sin(t*2+j);
    c.fillRect(px,py,idx===0?5:2,idx===4?4:2);
  }
  c.restore();return true;
}

const guardianTitles=[
  ["荆棘王座","Throne of Thorns"],["地脉之心","Heart of Stone"],["背誓之刃","Oathbreaker"],
  ["焚城者","City Eater"],["永冬之翼","Wings of Winter"],["群星终焉","End of Stars"],["溺亡舰队","The Drowned Fleet"]
];
const guardianSheets=guardianTitles.map((_,i)=>loadCanvasImage("/guardian-"+i+".webp"));
const guardianCells:number[][][]=[
[[32, 7, 90, 124], [176, 10, 116, 118], [345, 5, 96, 125], [491, 18, 145, 110], [648, 79, 145, 53], [27, 153, 97, 130], [171, 157, 126, 124], [333, 149, 119, 134], [481, 165, 158, 118], [644, 219, 152, 70], [6, 306, 131, 150], [165, 313, 139, 141], [322, 301, 139, 154], [473, 317, 171, 136], [644, 371, 153, 88]],
[[23, 21, 99, 109], [177, 29, 111, 101], [316, 6, 123, 124], [465, 32, 157, 97], [634, 68, 161, 65], [13, 165, 114, 125], [171, 171, 119, 119], [312, 153, 131, 137], [459, 175, 167, 115], [630, 218, 167, 72], [1, 312, 134, 152], [160, 321, 140, 141], [307, 303, 144, 161], [451, 322, 186, 140], [637, 378, 163, 88]],
[[37, 18, 105, 125], [166, 34, 120, 107], [327, 13, 112, 130], [483, 39, 170, 102], [653, 67, 137, 76], [7, 167, 140, 129], [157, 177, 133, 118], [321, 163, 122, 133], [471, 189, 193, 105], [664, 221, 129, 77], [6, 322, 152, 143], [158, 332, 135, 132], [313, 320, 139, 145], [464, 338, 199, 126], [663, 368, 131, 99]],
[[28, 29, 109, 113], [179, 45, 118, 93], [329, 12, 110, 131], [474, 44, 154, 100], [643, 74, 150, 71], [18, 176, 125, 122], [174, 190, 129, 105], [325, 159, 118, 140], [467, 192, 170, 107], [638, 224, 158, 78], [8, 325, 141, 141], [165, 339, 145, 125], [317, 311, 131, 156], [455, 342, 195, 125], [650, 381, 147, 88]],
[[23, 5, 97, 127], [175, 16, 113, 116], [333, 4, 113, 128], [482, 19, 161, 113], [648, 78, 145, 56], [9, 148, 115, 138], [158, 158, 138, 128], [322, 148, 130, 139], [471, 162, 177, 125], [648, 208, 149, 78], [4, 300, 136, 160], [147, 311, 152, 149], [306, 300, 148, 162], [458, 312, 191, 148], [649, 370, 146, 89]],
[[35, 6, 82, 142], [168, 11, 127, 131], [332, 8, 121, 140], [487, 15, 152, 133], [648, 67, 147, 80], [28, 161, 92, 145], [164, 160, 127, 140], [327, 160, 122, 144], [478, 161, 161, 144], [641, 213, 157, 91], [15, 318, 115, 159], [154, 317, 147, 155], [316, 314, 140, 162], [472, 319, 172, 154], [644, 366, 153, 101]],
[[31, 30, 111, 115], [163, 42, 125, 102], [314, 14, 123, 130], [475, 44, 160, 99], [643, 84, 149, 63], [26, 174, 121, 121], [160, 182, 131, 112], [310, 163, 127, 132], [464, 190, 175, 104], [643, 222, 152, 74], [4, 319, 147, 141], [151, 333, 143, 124], [307, 314, 144, 144], [456, 334, 189, 124], [645, 379, 154, 81]]
];
function guardianPose(plan:boolean,attacking:boolean,moving:boolean,time:number){
  return plan?2:attacking?3:moving&&Math.floor(time*7)%2?1:0;
}
function guardianSprite(c:CanvasRenderingContext2D,k:number,phase:number,pose:number,x:number,feet:number,size:number,left:boolean){
  const art=guardianSheets[k];
  if(!art?.complete||art.naturalWidth!==800||art.naturalHeight!==480)return false;
  const row=(Math.min(3,Math.max(1,phase))-1)*5;
  const [sx,sy,w,h]=guardianCells[k]![row+pose]! as [number,number,number,number];
  const idle=guardianCells[k]![row]!;
  const ratio=size/Math.max(idle[3]!,idle[2]!*.82,w*.68);
  c.save();c.translate(x,feet);c.scale(left?-ratio:ratio,ratio);
  c.imageSmoothingEnabled=true;
  c.drawImage(art,sx,sy,w,h,-w*(pose===3?.41:.5),-h,w,h);
  c.restore();return true;
}
const folkAtlas=loadCanvasImage("/harbor-folk.webp");
const monsterArt=["wild","dark","heavy"].map(id=>loadCanvasImage("/foes-"+id+".webp"));
const monsterKinds=["rat","spider","goblin","skeleton","cultist","wraith","orc","brute","champion"];
// Individually measured column seams keep extended attacks in their own frames.
const seams=[
  [0,128,254,379,525,640,768],[0,128,254,383,520,636,768],[0,118,261,379,523,631,768],
  [0,128,256,385,526,640,768],[0,128,255,384,515,640,768],[0,128,256,375,517,642,768],
  [0,130,266,390,514,641,768],[0,128,256,379,515,640,768],[0,128,256,384,518,638,768]
];
function monsterFrame(c:CanvasRenderingContext2D,kind:Kind,frame:number,x:number,y:number,size:number,left:boolean){
  const i=monsterKinds.indexOf(kind),art=monsterArt[Math.floor(i/3)];
  if(!art?.complete||art.naturalWidth!==768)return false;
  const cuts=seams[i]!,sx=cuts[frame]!,width=cuts[frame+1]!-sx;
  c.save();c.translate(x,y);c.scale((left?-1:1)*size/128,size/128);
  c.imageSmoothingEnabled=true;
  c.drawImage(art,sx,128*(i%3),width,128,-width/2+(frame===3?12:0),i<3?-115:-108,width,128);
  c.restore();return true;
}
const creatureRows:Partial<Record<Kind,number>>={rat:3,spider:4,skeleton:5,goblin:6,cultist:7,orc:8,wraith:9,brute:10,champion:11,chest:19,merchant:2};
function folk(c:CanvasRenderingContext2D,row:number,frame:number,x:number,y:number,size:number,left:boolean){
  if(!folkAtlas?.complete||folkAtlas.naturalWidth!==512||folkAtlas.naturalHeight!==2560)return false;
  c.save();c.translate(x,y);if(left)c.scale(-1,1);
  c.imageSmoothingEnabled=true;c.imageSmoothingQuality="high";
  c.drawImage(folkAtlas,128*frame,128*row,128,128,-size*.5,-size*.91,size,size);
  c.restore();return true;
}
function drawHarbor(ctx:CanvasRenderingContext2D,g:Game,ox:number,oy:number,tile:number){
  const t=g.clock;
  ctx.save();
  ctx.translate(ox,oy);
  ctx.imageSmoothingEnabled=false;
  if(harbor?.complete && harbor.naturalWidth){
    ctx.drawImage(harbor,0,0,MAP_W*tile,MAP_H*tile);
  }else{
    for(let y=0;y<MAP_H;y++)for(let x=0;x<MAP_W;x++){
      ctx.fillStyle=g.tiles[tileIndex(x,y)]?"#eebf78":x>=28&&y>11?"#339faa":"#56854c";
      ctx.fillRect(x*tile,y*tile,tile,tile);
    }
  }
  ctx.save();
  ctx.scale(tile,tile);
  const hero=g.actors.find(a=>a.id===g.playerId)!;
  // The same camera transform drives the harbour art and the moving details.
  if(harbor?.complete&&harbor.naturalWidth){
    const patch=(x:number,y:number,w:number,h:number,dx:number,dy:number)=>{
      ctx.drawImage(harbor,x*harbor.naturalWidth/34,y*harbor.naturalHeight/22,w*harbor.naturalWidth/34,h*harbor.naturalHeight/22,x+dx,y+dy,w,h);
    };
    patch(30.07,16.04,2.66,1.24,Math.sin(t*.82)*.038,Math.sin(t*1.95)*.065);
    for(const [x,y] of [[8.94,4.5],[12.55,4],[21.54,2.7],[2.68,7.22],[11.12,11.35],[20.05,18.64],[28.23,1.64]]){
      ctx.save();
      ctx.beginPath();ctx.ellipse(x+.63,y+.84,.68,.91,0,0,Math.PI*2);ctx.clip();
      patch(x-.12,y-.12,1.56,2,.047*Math.sin(t*1.8+x),0);ctx.restore();
    }
    for(const [x,y,w,h] of [[6.71,7.11,.68,1.1],[17,6.79,1.22,1.3],[27.81,7.14,.62,1.13],[23.82,16.87,.68,1.13],[10.98,7.32,.57,.55]]){
      const open=Math.max(0,Math.min(1,(2-Math.hypot(hero.x-x,hero.y-y))*1.25));
      if(!open)continue;
      ctx.fillStyle="#281726";ctx.fillRect(x-w*open/2,y-h*.8,w*open,h*.8);
      ctx.fillStyle="#ffc660";ctx.fillRect(x-w*open/2,y-.05,w*open,.07);
    }
  }
  for(let j=0;j<13;j++){
    const a=28.55+(j%5)*.48,b=12.52+Math.floor(j/5)*.53;
    ctx.fillStyle="#ecffff99";ctx.fillRect(a+.12*Math.sin(t*1.3+j),b+.04*Math.sin(t*2+j),.26,.035);
  }
  for(const [x,y] of [[5,8.7],[9.6,8.75],[13,9],[18.8,8.8],[22.9,8.85],[12,11.55],[20,11.55]]){
    const fade=Math.min(1,Math.hypot(hero.x-x,hero.y-y)/1.2);
    ctx.save();ctx.globalAlpha=fade;
    for(let j=0;j<18;j++){
      const a=x+j*.053-.45,b=y+.07*Math.sin(j*7);
      ctx.fillStyle=j%3?"#609032":"#96c442";ctx.fillRect(a,b,.055,.14);
      ctx.fillStyle=j%2?"#c7dd59":"#fff2a0";ctx.fillRect(a+.05*Math.sin(t*2+j*.2+x),b-.055,.055,.07);
    }
    ctx.restore();
  }
  residents.forEach((entry,i)=>{
    const r=route(i,t),near=g.resident===i;
    ctx.save();ctx.translate(r.x,r.y);
    ctx.globalAlpha=Math.min(1,.32+Math.hypot(hero.x-r.x,hero.y-r.y));
    ctx.fillStyle="#38243b66";ctx.beginPath();ctx.ellipse(0,0,.3,.075,0,0,Math.PI*2);ctx.fill();
    folk(ctx,i,g.talking===i?0:r.frame,0,0,1.27,g.talking===i?hero.x<r.x:r.left);
    ctx.scale(1/tile,1/tile);ctx.globalAlpha=1;
    ctx.textAlign="center";ctx.font="bold "+Math.max(11,Math.round(tile*.31))+"px system-ui";
    ctx.strokeStyle="#2d1d27";ctx.lineWidth=3;
    const title=(near?"E · ":"")+entry[g.lang==="zh"?0:1];
    ctx.strokeText(title,0,-tile*1.25);ctx.fillStyle=near?"#ffdb6c":"#fff4ce";ctx.fillText(title,0,-tile*1.25);
    ctx.restore();
  });







  // Reflections stay in open water beyond the planks and boat.
  for(let i=0;i<45;i++){
    const phase=t*2.6+i*17;
    const x=29.8+shade(47*i+5)%405/100+.06*Math.cos(phase);
    const y=(i%2?12.5:17.55)+(shade(71*i+3)%145)/100;
    const pulse=Math.max(0,Math.sin(phase));
    ctx.globalAlpha=pulse*.85;
    ctx.fillStyle="#fffed9";
    ctx.fillRect(x,y,.04+pulse*.16,.034);
    if(i%4===0)ctx.fillRect(x+.08,y-.055,.034,.14);
  }
  for(const [x,y] of [[5.16,2.56],[8.1,2.68],[22.4,12.05],[28.33,2.87]]){
    for(let i=0;i<5;i++){
      const age=(t*.34+i*.2+x)%1;
      const width=.13+age*.28;
      ctx.globalAlpha=.42*(1-age);
      ctx.fillStyle="#fff8dd";
      ctx.fillRect(x+age*.55+.09*Math.sin(age*7+t)-width/2,y-age*1.8,width,width*.68);
    }
  }
  ctx.globalAlpha=1;
  for(const [x,y] of [[14.28,17.3],[17.67,17.3],[33.08,13.72],[21.53,14.6],[26.08,14.6],[15.81,5.8],[18.22,5.8]]){
    const r=.55+Math.sin(t*4+x)*.08;
    const glow=ctx.createRadialGradient(x,y,0,x,y,r);
    glow.addColorStop(0,"#fff9a7ac");glow.addColorStop(1,"#ffba3700");
    ctx.fillStyle=glow;ctx.fillRect(x-r,y-r,r*2,r*2);
  }
  // Windblown cherry petals.
  for(let i=0;i<50;i++){
    const x=(i*13.23+t*.24+Math.sin(t+i)*.12)%34,y=(i*7.73+t*(.3+i%3*.075))%22;
    ctx.fillStyle=i%2?"#ffd4e5":"#fff4bb";
    ctx.fillRect(x,y,.05+.05*Math.abs(Math.cos(t*3+i)),.06);
  }
  ctx.restore();
  const signs:[string,number,number,string,string][]=[
    ["hearth",6.65,4,"家","Home"],["kennel",11,5,"伙伴","Pets"],
    ["tailor",17,2.85,"换角大厅","Guild"],["shop",27,4.1,"商店","Shop"],
    ["farm",6.5,12.3,"回声田","Field"],["casino",23.8,13.5,"赌场","Casino"],
    ["dock",30.4,13.45,"码头","Pier"],["gate",16.5,15.3,"地牢","Vault"]
  ];
  const font=Math.max(11,Math.round(tile*.36));
  ctx.font="bold "+font+"px system-ui,sans-serif";
  ctx.textAlign="center";ctx.textBaseline="middle";
  for(const [id,x,y,zh,en] of signs){
    const near=id==="shop"?g.shopNear:g.place===id;
    const label=(near?"E  ":"")+(g.lang==="zh"?zh:en);
    const w=Math.ceil(ctx.measureText(label).width/2)+9,h=font+9;
    ctx.save();ctx.translate(Math.round(x*tile),Math.round(y*tile));
    ctx.fillStyle="#452636";ctx.fillRect(-w-2,-h-2,2*w+4,h+6);
    ctx.fillStyle=near?"#fffcc1":"#efbc73";ctx.fillRect(-w,-h,2*w,h+1);
    ctx.fillStyle=near?"#265841":"#683b30";ctx.fillRect(1-w,2-h,2*w-2,h-3);
    ctx.fillStyle="#fff6ce";ctx.fillText(label,0,1-h/2);
    ctx.restore();
  }
  ctx.restore();
}

// Work in tile units. All effect positions are frozen at cast time.
const awakenedSheets:Record<string,HTMLImageElement|null>=Object.fromEntries(
  [...CLASSES.map(hero=>hero.id),"hajimi-magic"].map(id=>[id,loadCanvasImage("/aw-"+id+".webp")])
);
function awakenedFrame(c:CanvasRenderingContext2D,g:Game,id:string,x:number,y:number,s:number,pose:string,progress:number){
  const cat=id==="hajimi";
  const cast=g.castFx?(g.clock-g.castFx.time)/.42:2;
  const special=g.ultFx?(g.clock-g.ultFx.start)/.72:(g.clock-(g.awakeStart??g.clock-6))/.48;
  let row=pose==="run"?1:0,frame=Math.floor(g.clock*(row?10:4))%4;
  let magic=false;
  if(cat&&(special<1||cast<1||pose==="hurt")){
    magic=true;
    row=special<1?(g.ultFx?2:0):cast<1?1:3;
    const phase=special<1?special:cast<1?cast:1-((g.hurtUntil??g.clock)-g.clock)/.32;
    frame=Math.max(0,Math.min(3,Math.floor(phase*4)));
  }else if(special<1){row=3;frame=Math.floor(special*4);}
  else if(cast<1||pose==="attack"){
    const ranged=cat?g.starMode:id==="fatfish"&&(cast<1?g.fatfishMode==="ranged":g.swing?.throwing);
    row=ranged?3:2;
    frame=Math.min(3,Math.floor((cast<1?cast:progress)*4));
  }else if(id==="fatfish"&&g.basinShots?.length){row=3;frame=3;}
  const sheet=awakenedSheets[magic?"hajimi-magic":id];
  if(!sheet)return false;
  const k=safeCell(sheet,row*4+frame);
  if(k<0)return false;
  c.save();c.translate(x,y+s*.41);if(g.aimX<0)c.scale(-1,1);
  if(!cat&&pose==="hurt"){c.rotate(-.15);c.filter="brightness(1.6)";}
  const size=s*(magic?1.95:id==="berserker"||id==="fatfish"?1.65:1.52);
  // Align the two cat atlases on the standing boot line; leave airborne poses intact.
  const baseline=magic?[.93,.90,.89,.88][row]!:cat?.95:1;
  c.drawImage(sheet,k%4*128,Math.floor(k/4)*128,128,128,-size/2,-size*baseline,size,size);
  c.restore();return true;
}

const cascadeColors=["#99f6ff","#81e6ff","#e69aff","#ff993f","#d8faff","#cc92ff","#7efaff"];
function paintPassages(c:CanvasRenderingContext2D,g:Game,ox:number,oy:number,s:number,w:number,h:number){
  const f=g.fork!,t=f.time,open=Math.min(1,t/.65);
  for(const a of f.gates){
    const x=ox+(a.x+.5)*s,y=oy+(a.y+.5)*s;
    const wet=a.kind==="river",secret=a.kind==="secret",zh=g.lang==="zh";
    const south=a.kind==="stairs",region=regionIndex(g.wave);
    const color=wet?cascadeColors[region]!:secret?"#dfafff":"#ffda88";
    c.save();c.translate(x,y);c.scale(s,s);c.globalAlpha=open;
    c.globalCompositeOperation="lighter";
    if(wet){
      // Follow the painted stream from its lip to the foam, within the east wall.
      for(let i=0;i<26;i++){
        const u=(i*.618+t*(region===3?.42:.85))%1;
        c.globalAlpha=open*Math.sin(Math.PI*u)*.48;c.fillStyle=color;
        c.fillRect(1.02+(i%9)*.13+.62*Math.sqrt(u),.06+u*2.8,.026,.09+.11*u);
      }
    }else if(!secret){
      const y0=south?.1:-.45;
      const glow=c.createRadialGradient(0,y0,0,0,y0,1.7);
      glow.addColorStop(0,"#ffcd7e45");glow.addColorStop(1,"#ff983000");
      c.fillStyle=glow;c.globalAlpha=open*(.76+.16*Math.sin(t*3));
      c.fillRect(-1.8,y0-1.8,3.6,3.6);
    }
    c.shadowColor=color;c.shadowBlur=6;c.fillStyle=color;
    for(let i=0;i<(secret?5:24);i++){
      const u=(t*.62+i*.381)%1;
      c.globalAlpha=open*Math.sin(Math.PI*u);
      c.fillRect(Math.sin(i*34+u)*(secret?.26:1.18),.42-u*(secret?.8:1.9),.037,.058);
    }
    c.restore();
    if(f.travel||(secret&&f.near!==a))continue;
    const off=x<54||x>w-54||y<48||y>h-48;
    const cx=off?(wet?w-65:w/2):x,cy=off?(wet?h*.48:south?h-148:42):Math.max(35,Math.min(h-52,y+(wet||south?-1.25:1.8)*s));
    const label=passageNames[a.room][zh?0:1];
    c.save();c.textAlign="center";c.font="bold 14px sans-serif";
    c.shadowBlur=5;c.shadowColor="#000";c.strokeStyle="#100e17";c.lineWidth=4;
    const title=off?(wet?label+"  →":south?"↓  "+label:"↑  "+label):label;
    c.strokeText(title,cx,cy);c.fillStyle=color;c.fillText(title,cx,cy);c.restore();
  }
}

const auraMotion=typeof window==="undefined"?null:window.matchMedia?.("(prefers-reduced-motion: reduce)");

// Draw the energy behind warnings and actors, without touching the hero sprite.
function drawAura(c:CanvasRenderingContext2D,g:Game,id:ClassId,x:number,y:number,tile:number,quiet:boolean){
  if(!g.awake||g.fork?.travel||g.zone!=="dungeon")return;
  const elapsed=Math.max(0,g.clock-(g.awakeStart??g.clock-1));
  const t=quiet?0:elapsed;
  const burst=quiet?0:Math.max(0,1-elapsed/.44);
  const alpha=Math.min(1,g.awake/.48)*(g.rest||g.fork? .52:1);
  const tint=awakenings[id][4];
  c.save();
  c.translate(x,y+tile*.31);c.scale(tile,tile);
  c.globalCompositeOperation="lighter";
  c.lineCap="round";
  if(burst>0){
    const r=1.94-1.55*burst*burst;
    c.strokeStyle=tint;c.lineWidth=.025+.055*burst;c.globalAlpha=.77*burst;
    c.beginPath();c.ellipse(0,0,r,r*.36,0,0,Math.PI*2);c.stroke();
    for(let i=0;i<14;i++){
      const a=i*Math.PI/7,dx=Math.cos(a),dy=Math.sin(a)*.78;
      c.lineWidth=i%2?.028:.048;
      c.beginPath();c.moveTo(dx*r*.68,dy*r*.68-.51);
      c.lineTo(dx*r,dy*r-.51);c.stroke();
    }
  }
  const pulse=1+.046*Math.sin(t*9)+.24*burst;
  c.scale(pulse,pulse);
  const halo=c.createRadialGradient(0,-.66,.28,0,-.66,1.17);
  halo.addColorStop(0,tint+"87");halo.addColorStop(.58,tint+"47");halo.addColorStop(1,tint+"00");
  c.fillStyle=halo;c.globalAlpha=alpha;c.fillRect(-1.2,-1.86,2.4,2.4);
  // Stagger the tapered edges so the silhouette climbs instead of blinking.
  for(let i=-4;i<=4;i++){
    const u=i/4,phase=t*8+i*2.13;
    const h=1.84-.91*u*u+.15*Math.sin(phase)+.09*Math.cos(phase*1.73);
    const tip=u*.94+.09*Math.sin(phase*.76);
    const base=u*.55;
    c.beginPath();c.moveTo(base-.19,0);
    c.quadraticCurveTo(u*.99-.23,-h*.46,tip,-h);
    c.quadraticCurveTo(u*.83+.16,-h*.41,base+.19,0);
    c.closePath();c.fillStyle=tint;c.globalAlpha=alpha*(quiet?.12:.22);c.fill();
    c.beginPath();c.moveTo(base,-.05);
    c.quadraticCurveTo(u*.97,-h*.44,tip,-h*.92);
    c.strokeStyle=i%2?tint:"#fff4cf";c.lineWidth=.028;
    c.globalAlpha=alpha*(quiet?.25:.49);c.stroke();
  }
  if(!quiet)for(let i=0;i<12;i++){
    const u=(t*(.82+.12*(i%4))+i*.618)%1;
    const px=(i%2?1:-1)*(.58+.27*u+.09*Math.sin(i+u*5));
    const py=-u*(1.38+.19*(i%3));
    c.globalAlpha=alpha*Math.sin(u*Math.PI)*.86;
    c.fillStyle=i%3?tint:"#fffbe0";
    c.fillRect(px,py,.034,.055+u*.066);
  }
  c.restore();
}

function paintUltimate(c:CanvasRenderingContext2D,g:Game,ox:number,oy:number,tile:number){
  const f=g.ultFx;
  if(!f)return;
  const u=Math.min(1,Math.max(0,(g.clock-f.start)/.72));
  if(u>=1)return;
  c.save();c.translate(ox+(f.x+.5)*tile,oy+(f.y+.5)*tile);c.scale(tile,tile);
  c.strokeStyle=awakenings[f.id][4];c.lineWidth=.06;c.globalAlpha=1-u*u;
  // Keep target impacts separate from the baked-in character animation.
  for(const pt of f.points){
    const dx=pt.x-f.x,dy=pt.y-f.y;
    c.save();c.translate(dx,dy);
    if(f.id==="hajimi"){
      const d=Math.max(0,1-u*2);
      sparkle(c,d*1.4,-d*4,.52,"#fff0a3");
      for(let j=0;j<7;j++)sparkle(c,u*Math.cos(j*.9),u*Math.sin(j*.9),.15,"#ed93ff");
    }else if(f.toss){
      const k=Math.sin(Math.PI*Math.min(1,u*1.15));
      c.translate(-dx*(1-k),-dy*(1-k)-Math.sin(k*Math.PI)*.9);c.rotate(14*u);
      c.fillStyle="#3e699a";c.fillRect(-.27,0,.54,.21);
      c.beginPath();c.ellipse(0,0,.34,.11,0,0,Math.PI*2);c.stroke();
    }else if(f.id==="wizard"){
      for(let j=0;j<3;j++){c.rotate(2*Math.PI/3);c.strokeStyle=["#ff8844","#86cdff","#ffe794"][j]!;c.beginPath();c.arc(0,0,.2+u,.1,1.8);c.stroke();}
    }else if(f.id==="assassin"){
      for(const side of [-1,1]){c.beginPath();c.moveTo(-side*u,-u);c.lineTo(side*u,u);c.stroke();}
    }else if(f.id==="archer"){
      for(let j=-1;j<=1;j++){const h=Math.max(0,1-u*4+j*.25);c.beginPath();c.moveTo(j*.23+1+h,-2-h*2);c.lineTo(j*.23+h,-h*2);c.stroke();}
    }else{
      c.rotate(f.id==="knight"?0:u*4);c.fillStyle=c.strokeStyle;c.fillRect(-.05,-1+u,.1,1.2);
    }
    c.restore();
  }
  c.restore();
}

function hitMark(c:CanvasRenderingContext2D,id:ClassId,x:number,y:number,size:number,u:number){
  c.save();c.translate(x,y);c.scale(size,size);
  c.globalAlpha*=1-u;
  c.lineWidth=.045;c.lineCap="round";c.strokeStyle=awakenings[id][4];
  const r=.16+.36*u;
  c.beginPath();
  switch(id){
    case "knight":c.moveTo(-r,r);c.quadraticCurveTo(0,-r*.36,r,-r);break;
    case "assassin":for(const sign of [-1,1]){c.moveTo(-r,sign*r);c.lineTo(r,-sign*r);}break;
    case "archer":for(const d of [-.18,0,.18]){c.moveTo(-r,d);c.lineTo(r,d*.3);}break;
    case "cleric":c.moveTo(0,-r);c.lineTo(0,r);c.moveTo(-r*.75,-.07);c.lineTo(r*.75,-.07);break;
    case "fatfish":for(const a of [r,r*.64]){c.moveTo(a,0);c.ellipse(0,0,a,a*.46,0,0,2*Math.PI);}break;
    case "berserker":for(const sign of [-1,1]){c.moveTo(0,0);c.lineTo(sign*r,.2);c.lineTo(sign*r*.45,-r);}break;
    case "wizard":case "hajimi":{
      const n=id==="wizard"?6:10;
      for(let j=0;j<=n;j++){
        const a=j*2*Math.PI/n+u,d=id==="hajimi"&&j%2?r*.36:r;
        c.lineTo(Math.cos(a)*d,Math.sin(a)*d);
      }
      break;
    }
  }
  c.stroke();c.restore();
}
function combatOverlay(c:CanvasRenderingContext2D,g:Game,w:number,h:number,ox:number,oy:number,tile:number,fullFx=true){
  c.save();
  const time=g.clock;
  const arrow=(x:number,y:number,color:string)=>{
    if(x>=12&&y>=12&&x<w-12&&y<h-12)return;
    const dx=x-w/2,dy=y-h/2;
    const k=Math.min((w/2-18)/Math.max(1,Math.abs(dx)),(h/2-18)/Math.max(1,Math.abs(dy)));
    let px=w/2+k*dx,py=h/2+k*dy;
    if(py<108&&px>w-156)py=111;
    if(py<54&&px<195)py=56;
    c.save();c.translate(px,py);c.rotate(Math.atan2(dy,dx));c.fillStyle=color;c.strokeStyle="#271120";c.lineWidth=2.5;
    c.beginPath();c.moveTo(9,0);c.lineTo(-7,7);c.lineTo(-4,0);c.lineTo(-7,-7);c.closePath();c.stroke();c.fill();c.restore();
  };
  // Mark only enemies the current form can hit. Keep telegraphs and bodies clear.
  const hero=g.actors.find(a=>a.id===g.playerId);
  if(hero&&g.awake&&!g.spent&&!g.rest&&!g.fork&&!g.draft){
    const {targets}=ultimatePreview(g,hero);
    const accent=g.awake<=1.5?"#ffb15d":awakenings[hero.classId][4];
    for(const target of targets){
      const x=ox+(target.x+.5)*tile,y=oy+(target.y+.5)*tile;
      if(x<10||x>w-10||y<10||y>h-10)continue;
      const r=tile*(target.rank.includes("boss")?.91:.53);
      c.save();c.translate(x,y);
      c.lineJoin="round";c.lineCap="round";c.beginPath();
      for(const side of [-1,1]){
        c.moveTo(side*r,-5);c.lineTo(side*(r+4),0);c.lineTo(side*r,5);
      }
      c.strokeStyle="#130f20";c.lineWidth=4;c.stroke();
      c.strokeStyle=accent;c.lineWidth=2;c.stroke();c.restore();
    }
  }
  for(const e of g.actors){
    if(!e.alive||e.kind==="player"||e.kind==="merchant"||e.kind==="chest"||e.kind==="potion")continue;
    arrow(ox+(e.x+.5)*tile,oy+(e.y+.5)*tile,e.rank.includes("boss")?"#f197ff":"#ff6b59");
  }
  for(const r of g.arrivals??[]){
    if(!r.marked)continue;
    const x=ox+(r.x+.5)*tile,y=oy+(r.y+.5)*tile;
    arrow(x,y,"#ffd659");c.strokeStyle="#ffda68";c.lineWidth=3;
    c.beginPath();c.arc(x,y,tile*(.32+.5*Math.max(0,r.due-time)),0,Math.PI*2);c.stroke();
    c.fillStyle="#ffdb6e";c.textAlign="center";c.font="bold 20px system-ui";c.fillText("!",x,y+6);
  }
  for(const f of g.fusionFx??[]){
    const u=Math.max(0,Math.min(1,1-(f.until-time)/.36));
    const palette=["#ffdd75","#90ceff","#7af7ca","#ff9148","#93f6ff","#ffe698","#ed7fb5","#ae9afd","#d5bcff","#ff9e74"];
    const r=tile*(.26+.72*u);
    c.save();
    c.translate(ox+(f.x+.5)*tile,oy+(f.y+.5)*tile);
    c.rotate((f.pair%2?1:-1)*u*1.8);
    c.globalAlpha=(1-u)*.8;c.strokeStyle=palette[f.pair]??"#fff";c.lineWidth=2;
    const steps=3+f.pair%5;
    for(let k=0;k<steps;k++){
      c.rotate(2*Math.PI/steps);
      c.beginPath();
      if(f.pair<3||f.pair===8)c.arc(0,0,r,0,4.5/steps);
      else if(f.pair===4||f.pair===9){c.moveTo(r*.48,0);c.lineTo(r,-3);c.lineTo(r*1.1,0);c.lineTo(r,3);c.closePath();}
      else {c.moveTo(r*.6,0);c.lineTo(r,-4);c.lineTo(r*1.2,2);}
      c.stroke();
    }
    c.restore();
  }
  for (const arc of g.arcs??[]) {
    c.save();
    c.globalAlpha=Math.max(0,Math.min(1,(arc.until-time)/.12));
    c.translate(ox+(arc.x+.5)*tile,oy+(arc.y+.5)*tile);
    c.rotate(Math.atan2(arc.ty-arc.y,arc.tx-arc.x));
    const length=Math.hypot(arc.tx-arc.x,arc.ty-arc.y)*tile;
    c.beginPath();c.moveTo(0,0);
    for(let i=1;i<8;i++)c.lineTo(length*i/8,Math.sin(i*2.6+time*40)*tile*.11);
    c.lineTo(length,0);
    c.strokeStyle=arc.fire?"#ff8033":"#73bcff";c.lineWidth=4;c.stroke();
    c.strokeStyle="#fffadd";c.lineWidth=1.5;c.stroke();
    c.restore();
  }
  if (g.combo) {
    const {count,limit,until}=g.combo;
    const full=count===limit;
    const remaining=(until-time)/((g.runes?.includes(46) ? .6 : 0)+(g.actors.find(a=>a.id===g.playerId)?.classId==="fatfish"?1.55:1.05));
    c.save();
    c.translate(w/2,h/2+tile*.96);
    c.globalAlpha=Math.min(1,Math.max(0,remaining*5));
    c.fillStyle="#100f19cc"; c.fillRect(-32,-5,64,12);
    for(let i=0;i<limit;i++){
      c.fillStyle=i>=count?"#534854":full?"#ffb545":"#9ceaff";
      c.fillRect(-29+i*60/limit,-2,60/limit-2,4);
    }
    c.fillStyle=full?"#ffd47d":"#a8d3da";
    c.fillRect(-29,4,58*Math.max(0,remaining),1);
    c.restore();
  }
  if(hero&&(g.counterUntil??0)>time){
    c.save();c.textAlign="center";c.font="bold 13px system-ui";c.fillStyle="#95fffc";
    c.strokeStyle="#132035";c.lineWidth=3;
    const label=g.lang==="zh"?"反击就绪":"COUNTER";
    const x=ox+(hero.x+.5)*tile,y=oy+(hero.y-.55)*tile;
    c.strokeText(label,x,y);c.fillText(label,x,y);c.fillRect(x-32,y+4,64*((g.counterUntil??time)-time)/1.4,2);c.restore();
  }
  for(const f of g.impacts??[]){
    const u=Math.min(1,Math.max(0,1-(f.until-time)/.52)),big=f.heavy||f.style==="crit"||f.style==="dodge";
    const x=ox+(f.x+.5)*tile,y=oy+(f.y+.5)*tile;
    c.globalAlpha=Math.min(1,(1-u)*2.8);
    c.fillStyle=f.style==="crit"?"#ffd555":f.style==="hurt"?"#ff7361":f.style==="dodge"?"#8afcff":"#fff6db";
    if(fullFx&&hero&&u<.56&&(f.style==="hit"||f.style==="crit"))hitMark(c,hero.classId,x,y,tile*(big?1.3:1),u/.56);
    if (fullFx&&(f.heavy || f.cue || f.style==="crit") && u<.58) {
      c.save(); c.translate(x,y);
      c.strokeStyle=f.heavy?"#ffaf47":"#fff7ba";
      c.lineWidth=1+tile*.06*(1-u);
      c.globalAlpha*=1-u/.58;
      for(let j=0;j<6;j++){
        c.rotate(Math.PI/3);
        c.beginPath();c.moveTo(tile*u,0);c.lineTo(tile*(u+.35),0);c.stroke();
      }
      c.restore();
    }
    if(fullFx&&u<.48)for(let j=0;j<9;j++){
      const a=j*2.4,r=(.14+u*1.65)*tile;
      c.fillRect(x+Math.cos(a)*r,y+Math.sin(a)*r,4,3);
    }
    const label=f.cue?({break:["破防","BREAK"],counter:["反击","COUNTER"],execute:["处决","EXECUTE"]}[f.cue][g.lang==="zh"?0:1]+" "+f.value):f.heavy?(g.lang==="zh"?"重击 ":"FINISH ")+f.value+(f.style==="crit"?"!":""):f.style==="dodge"?(g.lang==="zh"?"完美闪避":"PERFECT"):f.style==="crit"?f.value+"!":"−"+f.value;
    c.textAlign="center";c.font="900 "+Math.round((big?24:16)*(1+(fullFx?(f.style==="crit"?.48:.2)*Math.sin(Math.min(1,u*2)*Math.PI):0)))+"px system-ui";
    c.strokeStyle="#20132a";c.lineWidth=4;
    const ty=Math.max(28,y-tile*(.64+.95*u+.28*Math.sin(Math.PI*u)));
    c.strokeText(label,x,ty);c.fillText(label,x,ty);
  }
  c.globalAlpha=1;
  if(g.slowTime){c.strokeStyle="rgba(108,238,255,"+g.slowTime*1.8+")";c.lineWidth=12;c.strokeRect(0,0,w,h);}
  const boss=g.actors.find(e=>e.alive&&e.rank.includes("boss"));
  c.textAlign="center";
  if(boss){
    const area=regions[regionIndex(g.wave)],phase=boss.phase??1;
    const width=Math.min(340,w*.62),left=(w-width)/2;
    c.fillStyle="#160d1df0";c.fillRect(left-5,52,width+10,32);
    c.fillStyle=phase===3?"#ff724d":"#ffe2ae";c.font="bold 13px system-ui";
    c.fillText(area[g.lang==="zh"?2:3]+"  ·  "+(boss.hp<=boss.maxHp*.15?(g.lang==="zh"?"暴走":"Frenzy"):["","I","II","III"][phase])+"   "+boss.hp+" / "+boss.maxHp,w/2,67);
    c.fillStyle="#51323b";c.fillRect(left,72,width,7);
    c.fillStyle=phase===3?"#ff452e":phase===2?"#ff8941":"#e65066";c.fillRect(left,72,width*boss.hp/boss.maxHp,7);
    const broken=(boss.brokenUntil??0)>time,braced=(boss.braceUntil??0)>time;
    const fraction=broken?((boss.brokenUntil??time)-time)/1.8:braced?((boss.braceUntil??time)-time)/3:(boss.pressure??0)/100;
    c.fillStyle="#101322";c.fillRect(left,81,width,4);
    c.fillStyle=broken?"#ffad5a":braced?"#aaa5b6":"#78faff";c.fillRect(left,81,width*fraction,4);
    if(broken){
      c.font="bold 13px system-ui";c.strokeStyle="#1e0b15";c.lineWidth=3;
      const msg=boss.hp<=boss.maxHp*.08?(g.lang==="zh"?"普攻处决":"ATTACK TO EXECUTE"):(g.lang==="zh"?"破防 · 伤害 +35%":"BREAK · DMG +35%");
      c.strokeText(msg,w/2,102);c.fillText(msg,w/2,102);
    }
    c.fillStyle="#fff1ba";for(const point of [.15,.3,.68])c.fillRect(left+width*point,71,2,9);
  }else if((g.chain??0)>1&&(g.chainUntil??0)>time){
    c.font="bold 15px system-ui";c.fillStyle="#ffdc80";c.strokeStyle="#241522";c.lineWidth=4;
    const label=(g.lang==="zh"?"连杀 ":"Chain ")+g.chain+"   +"+(Math.min(8,(g.chain??1)-1)*(g.runes?.includes(23)?2:1))+(g.lang==="zh"?" 金币":" gold");
    c.fillStyle=(g.chain??0)>=5?"#ff936a":(g.chain??0)>=3?"#ffe578":"#fff4ce";
    c.fillRect(w/2-55,81,110*((g.chainUntil??time)-time)/3,3);
    c.strokeText(label,w/2,76);c.fillText(label,w/2,76);
  }
  if(g.execution||(g.guardianEntry??0)>time){
    const k=regionIndex(g.wave),zh=g.lang==="zh",ink=bossInk[k]!;
    c.save();c.textAlign="center";
    const cx=w/2,cy=117;
    c.fillStyle="#100c19e8";c.fillRect(cx-137,89,274,56);
    c.fillStyle=ink;c.fillRect(cx-137,89,274,1);c.fillRect(cx-137,144,274,1);
    guardianSprite(c,k,g.execution?.phase??1,0,cx-101,cy+24,50,false);
    c.font="bold 12px system-ui";c.fillText(guardianTitles[k]![zh?0:1]!,cx+21,cy-7);
    c.fillStyle="#fff4da";c.font="bold 17px system-ui";
    c.fillText(regions[k][zh?2:3]+(g.execution?(zh?" · 陨落":" · Slain"):""),cx+21,cy+15);
    c.restore();
  }
  const job=g.contract;
  if(!boss&&job&&job.until>time){
    const zh=g.lang==="zh";
    const title=job.paid?(zh?"委托完成":"Complete"):
      (job.target===null?(zh?"达成三连杀":"Chain 3 kills"):(zh?"击杀 ◆ 标记目标":"Hunt ◆ target"))+" · "+Math.ceil(job.until-time)+"s";
    c.font="bold 13px system-ui";c.textAlign="center";c.fillStyle="#140d20da";
    c.fillRect(w/2-108,90,216,23);c.fillStyle=job.paid?"#9affcc":"#ffdf80";
    c.fillText(title+(zh?"  +18 金币":"  +18 gold"),w/2,106);
  }
  if(boss?.plan){
    const label=(g.lang==="zh"?["荆棘合围 · 离开中心","晶脉十字 · 斜向躲避","断空剑阵 · 侧闪","熔星坠落 · 避开落点","霜环封锁 · 找缺口","虚空螺旋 · 撤出中心","三重海啸 · 穿过缺口"]:["Briar cage · Move out","Crystal cross · Diagonal","Blade line · Sidestep","Meteor rain · Keep moving","Frost cage · Find a gap","Void spiral · Move out","Tidal wall · Find a gap"])[regionIndex(g.wave)]!;
    c.font="bold 14px system-ui";c.textAlign="center";c.fillStyle="#230e1bea";c.fillRect(w/2-99,86,198,25);c.fillStyle="#ffd198";c.fillText(label,w/2,104);
  }
  c.restore();
}
const catSheet=loadCanvasImage("/hajimi.webp"),shrineSheet=loadCanvasImage("/starshrine.webp");
function catSprite(c:CanvasRenderingContext2D,x:number,y:number,s:number,row:number,frame:number,left=false){
  if(!catSheet)return;
  const k=safeCell(catSheet,row*4+Math.min(3,Math.max(0,Math.floor(frame))));
  if(k<0)return;
  c.save();c.translate(x,y);if(left)c.scale(-1,1);
  c.drawImage(catSheet,k%4*128,Math.floor(k/4)*128,128,128,-s/2,-s*.94,s,s);c.restore();
}
function sparkle(c:CanvasRenderingContext2D,x:number,y:number,r:number,color:string){
  c.save();c.translate(x,y);c.shadowBlur=10;c.shadowColor=color;c.fillStyle=color;c.beginPath();
  for(let i=0;i<8;i++){const a=i*Math.PI/4,k=i%2?r*.32:r;c.lineTo(k*Math.cos(a),k*Math.sin(a));}
  c.closePath();c.fill();c.restore();
}
function trialScene(c:CanvasRenderingContext2D,g:Game,w:number,h:number){
  const a=g.trial!,zh=g.lang==="zh",run=a.stage==="run",fight=a.stage==="duel";
  const p=g.actors.find(e=>e.id===g.playerId)!;
  const shrine=!run&&!fight;
  const ground=h*.76,bh=shrine?Math.min(w*.45,h*.81):Math.min(w*.57,h*.82);
  const bw=run?bh*3:shrine?Math.max(w,bh*3):w,top=ground-bh*.9;
  const pan=shrine?(bw-w)*Math.min(1,Math.max(.12,(a.x-.12)/.68)):0;
  const heroX=shrine?a.x*bw-pan:a.x*w;
  const s=shrine?Math.min(w*.057,bh*.127,78):Math.min(w*.105,bh*.25),unit=w/7,t=g.clock;
  c.fillStyle="#100e26";c.fillRect(0,0,w,h);
  if(shrineSheet?.naturalWidth){
    const offset=run?a.distance*unit*.35:pan;
    for(let i=Math.floor(offset/bw);i*bw-offset<w;i++){
      c.save();c.translate(i*bw-offset,top);
      if(i%2){c.translate(bw,0);c.scale(-1,1);}
      c.drawImage(shrineSheet,0,run?513:0,1536,510,0,0,bw,bh);c.restore();
    }
  }
  const text=(line:string,y:number,size=16,color="#fff0cf")=>{
    c.font="bold "+size+"px sans-serif";c.textAlign="center";c.strokeStyle="#110e26";c.lineWidth=5;
    c.strokeText(line,w/2,y,w*.94);c.fillStyle=color;c.fillText(line,w/2,y,w*.94);
  };
  const line=(cn:string,en:string)=>zh?cn:en;
  if(run){
    for(const {d,wide,high} of a.crystals){
      const x=a.x*w+(d-a.distance)*unit;
      if(x< -s||x>w+s)continue;
      const height=high*bh*.48;
      const width=unit*(wide*2-.26);
      for(let j=-1;j<=1;j++){
        const px=x+j*width*.33,py=ground-height*(j?.72:1);
        c.beginPath();c.moveTo(px-width*.23,ground);c.lineTo(px,py);c.lineTo(px+width*.23,ground);
        c.fillStyle="#ae4594";c.fill();c.strokeStyle="#ffb4df";c.lineWidth=2;c.stroke();
        sparkle(c,px,py,4,"#ffe2f5");
      }
    }
    if(a.endless){
      text(line("无尽星轨","Endless")+"   "+a.score+line(" 分"," pts")+"    "+Math.floor(a.time)+"s    "+"♥".repeat(a.hp),h*.13);
      text(line("纪录 ","Best ")+Math.max(a.best,a.score)+"    +"+a.reward+line(" 金币"," gold")+"    "+(10-Math.floor(a.score%100/10))+line(" 秒后 +8","s to +8"),h*.21,14,"#ffd983");
    }else text(line("星轨疾行","Star trail")+"   "+Math.floor(a.distance/54*100)+"%   "+"♥".repeat(a.hp),h*.16);
    c.fillStyle="#efb3ff";c.fillRect(0,0,w*(a.endless?a.score%100/100:a.distance/54),4);
  }else if(fight){
    text("♥".repeat(a.hp)+"    "+line("哈基米","Hajimi")+"   "+a.boss+" / 12",h*.17);
    const k=a.cycle;
    if(k<1.32){
      c.fillStyle=k<1.12?"#ff40594a":"#fff3b9c9";c.fillRect((a.mark-.105)*w,ground-bh*.81,w*.21,bh*.81);
      sparkle(c,a.mark*w,ground-bh*(k<1.12?.7:.2),s*.18,"#ffbb61");
    }
    catSprite(c,w*.84,ground,s*1.26,k<.6?3:0,k<.6?k*6:t*4%4,true);
    sparkle(c,a.shot*w,ground-bh*.1,s*.21,"#e88bff");
    if(a.cool>.18){
      c.strokeStyle=a.x>.53?"#fff399":"#ddd";c.lineWidth=4;c.beginPath();c.arc(a.x*w,ground-s*.36,w*.13,-.55,.55);c.stroke();
    }
    text(line("跳过星弹 · 离开红区 · 靠近按 E 攻击","Jump stars · Leave red zones · E up close"),h*.26,14);
  }else{
    const talks=zh?["猫雕像「嘘，别踩碎月光。」","「跳过星晶，沿着星轨追上她。」","「只有两颗心，留意连续的高晶柱。」"]:["Statue: Shh, mind the moonlight.","Jump over the crystals to catch her.","Two hearts. Watch for tall crystals."];
    const caption:Record<string,string>={
      shrine:Math.abs(a.x-.65)<.17?line("猫雕像 · E 对话","Cat statue · E to speak"):line("星眠神社 · 向右靠近猫雕像","Star Shrine · Move right to the statue"),
      talk:talks[a.line]!,lost:line("星轨中断 · E 重试","Trail lost · E to retry"),
      ready:line("星轨已通关 · E 挑战哈基米　R 无尽跑酷","E · Duel Hajimi     R · Endless run"),
      result:line("无尽星轨 · ","Endless · ")+a.score+line(" 分　纪录 "," pts · Best ")+a.best+"   +"+a.reward+line(" 金币"," gold"),
      won:line("哈基米已解锁！回港后可在换角大厅使用","Hajimi unlocked! Visit the Guild to switch.")
    };
    text(caption[a.stage]!,h*.14,19);
    if(a.stage==="ready"||a.stage==="result")text(line("每存活 10 秒 +8 金币　·　最高分 ","+8 gold every 10s · Best ")+a.best,h*.22,14,"#ffdd96");
    if(a.stage==="shrine"||a.stage==="talk"){
      const x=.64*bw-pan,y=top+bh*.51;
      sparkle(c,x,y,bh*(.036+.009*Math.sin(t*3)),"#ffe77c");
      for(let j=0;j<16;j++){
        const u=(t*.24+j*.618)%1;
        c.globalAlpha=Math.sin(u*Math.PI)*.78;
        sparkle(c,x+Math.sin(j*48+t*.6)*bh*.45,ground-u*bh*.71,bh*.009,"#ffd794");
      }
      c.globalAlpha=1;
    }
    if(a.stage==="won"||a.stage==="ready")catSprite(c,bw*.45-pan,ground,s*1.4,0,t*4%4,true);
  }
  c.save();if(a.inv)c.globalAlpha=.6+.25*Math.cos(t*32);
  drawGlyph(c,"player",p.classId,heroX,ground-s*.39-a.height*bh*.48,s,p.rank,t,1-a.cool/.42,"melee",a.cool>0?"attack":a.moving||run?"run":"idle",a.left&&a.cool<=0);
  c.restore();
  drawVitals(c,p,heroX,ground-s*1.2-a.height*bh*.48);
}

const terrainArt=loadCanvasImage("/terrain.webp");
function paintTerrain(c:CanvasRenderingContext2D,g:Game,ox:number,oy:number,s:number,w:number,h:number,fx:boolean){
  const k=regionIndex(g.wave),zh=g.lang==="zh",t=fx?g.clock:0;
  const p=g.actors.find(a=>a.id===g.playerId)!;
  const X=(x:number)=>ox+(x+.5)*s,Y=(y:number)=>oy+(y+.5)*s;
  const sprite=(cell:number,x:number,y:number,size:number)=>{
    if(!terrainArt?.complete||terrainArt.naturalWidth!==512)return;
    c.drawImage(terrainArt,cell%4*128,Math.floor(cell/4)*128,128,128,x-size/2,y-size/2,size,size);
  };
  const label=(msg:string,x:number,y:number)=>{
    c.save();c.font="bold 13px system-ui";c.textAlign="center";
    const r=c.measureText(msg).width/2+9;
    x=Math.max(r+5,Math.min(w-r-5,x));y=Math.max(30,Math.min(h-30,y));
    c.fillStyle="#110f1eea";c.fillRect(x-r,y-15,r*2,23);
    c.fillStyle="#ffe9ac";c.fillText(msg,x,y);c.restore();
  };
  c.save();
  if(fx){
    c.fillStyle=["#cdf77c","#8bdfff","#dfbeff","#ff9852","#eafaff","#d98eff","#73ffee"][k]!;
    for(let i=0;i<34;i++){
      const u=(i*.617+t*(k===4?.12:.075))%1;
      const x=(i*.381966%1)*w+Math.sin(i+t)*14,y=(k===4?u:1-u)*h;
      c.globalAlpha=.58*Math.sin(u*Math.PI);c.fillRect(x,y,i%3+1,k===3?4:2);
    }
    c.globalAlpha=1;
  }
  for(const o of g.terrain??[]){
    const x=X(o.x),y=Y(o.y),cell=o.cell;
    if(x< -s||x>w+s||y< -s||y>h+s)continue;
    const surface=cell>=8&&cell<=10;
    c.save();
    if(surface){
      c.globalAlpha=.7+.12*Math.sin(t*3+x);
      c.shadowColor=cell===8?"#b6ff30":cell===9?"#ff6811":"#81dbff";c.shadowBlur=s*.24;
    }else{
      c.fillStyle="#0b06147a";c.beginPath();c.ellipse(x,y+s*.21,s*.4,s*.14,0,0,Math.PI*2);c.fill();
    }
    const cooling=(o.due??0)>g.clock;
    if(cell===5&&cooling)c.globalAlpha=.38;
    sprite(cell,x,y-(cell<4?.18:0)*s,s*(surface?2.13:cell===1?1.32:cell===11?.67:.93));
    if(cell===8&&fx){
      for(let j=0;j<5;j++){
        const u=(t*.55+j/5)%1;c.fillStyle="#a1da55";c.globalAlpha=.25*(1-u);
        c.beginPath();c.arc(x+Math.sin(j*7+u)*s*.58,y-u*s*.78,s*(.14+.2*u),0,Math.PI*2);c.fill();
      }
    }
    if(cell===6&&cooling&&o.due!-g.clock>3.05){
      const rock=g.hazards.find(a=>a.kind==="vent"&&a.r===1.18&&a.arm>0);
      if(rock)sprite(6,X(rock.x),Y(rock.y)-s*(.45+rock.arm*2),s*.72);
    }
    c.restore();
    if(cell<4&&Math.hypot(p.x-o.x,p.y-o.y)<1.35){
      label((zh?["E 引爆 · 迅速离开","E 震晕周围敌人","E 觉醒 +12","E 金币 +6"]:["E Ignite · Dodge away","E Stun nearby foes","E Charge +12","E Gold +6"])[cell]!,x,y-s*.95);
    }
  }
  const room=g.chamber;
  if(room&&g.fork&&!g.fork.travel){
    const x=X(room.x),y=Y(17.5);
    if(!room.open){
      sprite(4,x,y,1.16*s);
      c.strokeStyle="#ffdc88";c.lineWidth=2;c.beginPath();
      c.moveTo(x,y-.38*s);c.lineTo(x-.1*s,y);c.lineTo(x+.07*s,y);c.lineTo(x-.05*s,y+.35*s);c.stroke();
      if(Math.hypot(p.x-room.x,p.y-17.5)<1.65)label(zh?"E 破开裂墙":"E Break wall",x,y-s*.8);
      else if(p.y>12&&Math.abs(p.x-room.x)<6)label(zh?"裂墙 ↓":"Cracked wall ↓",x,y-s*.7);
    }else{
      c.fillStyle="#19121aab";c.fillRect(x-s*1.5,y+s*.5,3*s,3*s);
      for(const side of [-1,1]){
        const bx=x+side*s;
        c.shadowColor="#ff982d";c.shadowBlur=s*(.31+.07*Math.sin(t*8));
        sprite(15,bx,y+s*1.15,s*.65);
      }
      c.shadowBlur=0;sprite(11,x,y,s*.75);
      if(!room.done&&!room.deadline){
        sprite(room.event,x,y+1.94*s,s*1.2);
        if(Math.hypot(p.x-room.x,p.y-19.5)<=1.25){
          const msg=room.event===12?(p.hp<=8?(zh?"生命不足":"Low HP"):(zh?"E 献祭 8 生命 · +50 金币":"E 8 HP for 50 gold")):
            room.event===13?(p.hp>=p.maxHp?(zh?"生命已满":"Full HP"):g.gold<15?(zh?"需要 15 金币":"Need 15 gold"):(zh?"E 15 金币 · 回复 20 生命":"E 15 gold for 20 HP")):
            (zh?"E 9 秒收集 3 枚金币 · 奖励 45":"E Collect 3 in 9s · 45 gold");
          label(msg,x,y+s*.78);
        }
      }
      if(!room.done&&room.deadline){
        const point=racePoints[room.step??0]!,tx=X(point[0]),ty=Y(point[1]);
        const bx=Math.min(w-40,Math.max(40,tx)),by=Math.min(h-55,Math.max(75,ty));
        sprite(7,bx,by,s*.8);
        if(bx!==tx||by!==ty){
          c.save();c.translate(bx,by);c.rotate(Math.atan2(ty-by,tx-bx));c.fillStyle="#ffdc66";
          c.beginPath();c.moveTo(36,0);c.lineTo(25,-7);c.lineTo(25,7);c.fill();c.restore();
        }
        label((room.step??0)+"/3 · "+Math.ceil(room.deadline-g.clock)+"s",w/2,45);
      }
    }
  }
  c.restore();
}

function drawVitals(c:CanvasRenderingContext2D,p:Game["actors"][number],x:number,y:number){
  const width=52;
  c.save();
  c.translate(Math.round(x)-width/2,Math.max(3,Math.round(y)-14));
  c.shadowBlur=0;
  const meter=(offset:number,value:number,max:number,color:string)=>{
    c.fillStyle="#100f1eee";c.fillRect(-1,offset-1,width+2,5);
    c.fillStyle=color;c.fillRect(0,offset,Math.round(width*Math.min(1,Math.max(0,value/Math.max(1,max)))),3);
  };
  meter(0,p.hp,p.maxHp,"#ff6462");
  if(p.maxMana>0)meter(5,p.mana,p.maxMana,"#63cfff");
  if(p.stamina<p.maxStamina-.001)meter(10,p.stamina,p.maxStamina,"#ffc260");
  c.restore();
}

function paint(canvas: HTMLCanvasElement, g: Game, shake: number,fullFx=true,lodge?:Home) {
  if(!fullFx)shake*=.35;
  const parent = canvas.parentElement;
  if (!parent) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = parent.clientWidth;
  const h = parent.clientHeight;
  if(canvas.width!==Math.floor(w*dpr))canvas.width=Math.floor(w*dpr);
  if(canvas.height!==Math.floor(h*dpr))canvas.height=Math.floor(h*dpr);
  if(canvas.style.width!==`${w}px`)canvas.style.width=`${w}px`;
  if(canvas.style.height!==`${h}px`)canvas.style.height=`${h}px`;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.save();try{
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = INK;
  ctx.fillRect(0, 0, w, h);

  const p = g.actors.find((a) => a.id === g.playerId)!;
  if(g.trial){if(!w||!h)return;trialScene(ctx,g,w,h);return;}
  const sampleNow = performance.now();
  if (previousPlayerSample && Math.hypot(p.x - previousPlayerSample.x, p.y - previousPlayerSample.y) > 0.001) {
    playerMotionUntil = sampleNow + 150;
  }
  previousPlayerSample = { x: p.x, y: p.y };
  const town=g.zone==="town";
  if(g.room){renderRoom(ctx,g,w,h,lodge);return;}
  const tile = town ? Math.max(18,Math.ceil(w/MAP_W),Math.ceil(h/MAP_H),Math.floor(Math.min(w/19,h/14))) : Math.max(18,Math.min(92,Math.floor(Math.min(w/10.8,h/8.1))));
  let ox = town ? Math.round(Math.max(w-MAP_W*tile,Math.min(0,w/2-p.x*tile))) : Math.floor(w / 2 - p.x * tile - tile / 2 + (shake ? (Math.random() - 0.5) * 8 * shake : 0));
  let oy = town ? Math.round(Math.max(h-MAP_H*tile,Math.min(0,h/2-p.y*tile))) : Math.floor(h / 2 - p.y * tile - tile / 2 + (shake ? (Math.random() - 0.5) * 8 * shake : 0));
  if(g.fork){
    const blend=Math.min(1,g.fork.time*2);
    const follow=(pos:number,span:number,world:number)=>span>=world?(span-world)/2:Math.max(span-world,Math.min(0,pos));
    ox+=blend*(follow(ox,w,35*tile)-ox);
    oy+=blend*(follow(oy,h,22*tile)-oy);
  }
  if(town) drawHarbor(ctx,g,ox,oy,tile);
  else if(!drawRegion(ctx,g,ox,oy,tile,w,h)) {

  for (let y = 0; y < MAP_H; y++) {
    for (let x = 0; x < MAP_W; x++) {
      const sx = ox + x * tile;
      const sy = oy + y * tile;
      if (sx > w || sy > h || sx + tile < 0 || sy + tile < 0) continue;
      const i = tileIndex(x, y);
      if (!g.explored[i]) continue;
      const vis = g.visible[i];
      const t = g.tiles[i];
      if (t === 0) {
        const lit = vis ? WALL_LIT : WALL_DIM;
        const wallGradient = ctx.createLinearGradient(sx, sy, sx + tile, sy + tile);
        wallGradient.addColorStop(0, vis ? "#514438" : "#241c16");
        wallGradient.addColorStop(0.55, lit);
        wallGradient.addColorStop(1, vis ? "#211913" : "#100c09");
        ctx.fillStyle = wallGradient;
        ctx.fillRect(sx, sy, tile, tile);
        if (vis) {
          ctx.fillStyle = "rgba(245,220,184,0.12)";
          ctx.fillRect(sx + 1, sy + 1, tile - 2, Math.max(1, tile * 0.035));
          ctx.fillRect(sx + 1, sy + 1, Math.max(1, tile * 0.035), tile - 2);
          ctx.fillStyle = "rgba(0,0,0,0.32)";
          ctx.fillRect(sx + 1, sy + tile - 2, tile - 2, 1);
          ctx.fillRect(sx + tile - 2, sy + 1, 1, tile - 2);
          const masonry = shade(x * 31 + y * 71);
          if (masonry % 3 === 0) {
            ctx.strokeStyle = "rgba(8,5,4,0.26)";
            ctx.lineWidth = Math.max(1, tile * 0.025);
            ctx.beginPath(); ctx.moveTo(sx + tile * 0.18, sy + tile * 0.42); ctx.lineTo(sx + tile * 0.82, sy + tile * 0.42); ctx.stroke();
          }
          if (masonry % 5 === 0) {
            ctx.fillStyle = "rgba(231,215,184,0.11)";
            ctx.fillRect(sx + tile * 0.22, sy + tile * 0.2, tile * 0.08, tile * 0.08);
          }
        }
      } else {
        const grit = shade(x * 13 + y) % 18;
        const floorGradient = ctx.createLinearGradient(sx, sy, sx + tile, sy + tile);
        floorGradient.addColorStop(0,vis?"#78634c":"#33291f");
        floorGradient.addColorStop(.52,vis?FLOOR_LIT:FLOOR_DIM);
        floorGradient.addColorStop(1,vis?"#514131":"#211a14");

        ctx.fillStyle = floorGradient;
        ctx.fillRect(sx, sy, tile, tile);
        if (vis) {
          ctx.fillStyle = "rgba(255,229,185,0.10)";
          ctx.beginPath(); ctx.moveTo(sx,sy); ctx.lineTo(sx+tile,sy); ctx.lineTo(sx+tile*.88,sy+tile*.12); ctx.lineTo(sx+tile*.12,sy+tile*.12); ctx.closePath(); ctx.fill();
          ctx.fillStyle = "rgba(0,0,0,0.13)";
          ctx.beginPath(); ctx.moveTo(sx,sy+tile); ctx.lineTo(sx+tile,sy+tile); ctx.lineTo(sx+tile*.88,sy+tile*.88); ctx.lineTo(sx+tile*.12,sy+tile*.88); ctx.closePath(); ctx.fill();
          ctx.fillStyle = "rgba(255,230,190,0.10)";
          ctx.fillRect(sx + 1, sy + 1, tile - 2, 1);
          ctx.fillRect(sx + 1, sy + 1, 1, tile - 2);
          ctx.fillStyle = "rgba(8,5,4,0.28)";
          ctx.fillRect(sx + 1, sy + tile - 2, tile - 2, 1);
          ctx.fillRect(sx + tile - 2, sy + 1, 1, tile - 2);
          const stone = shade(x * 97 + y * 193);
          ctx.fillStyle = "rgba(18,12,8,0.12)";
          ctx.fillRect(sx + tile * (0.18 + (stone % 4) * 0.1), sy + tile * (0.22 + (stone % 3) * 0.12), tile * 0.34, Math.max(1, tile * 0.025));
          ctx.strokeStyle = "rgba(235,205,160,0.09)";
          ctx.lineWidth = Math.max(1, tile * 0.018);
          ctx.beginPath();
          ctx.moveTo(sx + tile * 0.18, sy + tile * 0.72);
          ctx.lineTo(sx + tile * 0.3, sy + tile * 0.66);
          ctx.lineTo(sx + tile * 0.42, sy + tile * 0.7);
          ctx.stroke();
        }

        if (vis) {
          ctx.fillStyle = grit > 14 ? "rgba(18,14,11,0.25)" : "rgba(231,215,184,0.05)";
          ctx.fillRect(sx + (grit % 5), sy + ((grit * 3) % 5), 3, 2);
        }
        if (t === 2) {
          ctx.strokeStyle = vis ? EMBER : ASH;
          ctx.lineWidth = 1.5;
          for (let step = 0; step < 3; step++) {
            const yy = sy + tile * (0.28 + step * 0.18);
            ctx.beginPath();
            ctx.moveTo(sx + tile * 0.28, yy);
            ctx.lineTo(sx + tile * 0.72, yy);
            ctx.stroke();
          }
        }
      }
    }
  }
  }
  if (g.zone === "dungeon") { 
    ctx.save();
    if(!g.fork)
    // The simulation uses floor(x,y); actors are drawn at x+.5,y+.5.
    for(let y=0;y<MAP_H;y++)for(let x=0;x<MAP_W;x++){
      const px=ox+(x+.5)*tile,py=oy+(y+.5)*tile;
      if(px>w||py>h||px+tile<0||py+tile<0||g.tiles[tileIndex(x,y)])continue;
      ctx.fillStyle=g.arena===2?"#490f19c9":"#0b0815ce";
      ctx.fillRect(px,py,tile+1,tile+1);
      ctx.fillStyle=g.arena===2?"#ff884e":regions[regionIndex(g.wave)][4];
      const edge=Math.max(2,tile*.045);
      if(g.tiles[tileIndex(x+1,y)])ctx.fillRect(px+tile-edge,py,edge,tile);
      if(g.tiles[tileIndex(x-1,y)])ctx.fillRect(px,py,edge,tile);
      if(g.tiles[tileIndex(x,y+1)])ctx.fillRect(px,py+tile-edge,tile,edge);
      if(g.tiles[tileIndex(x,y-1)])ctx.fillRect(px,py,tile,edge);
    }
    paintTerrain(ctx,g,ox,oy,tile,w,h,fullFx&&!auraMotion?.matches);
    if(p.alive&&g.awake)drawAura(ctx,g,p.classId,ox+(p.x+.5)*tile,oy+(p.y+.5)*tile,tile,!!auraMotion?.matches);
    for(const foe of g.actors){
      const cue=foe.intent;
      if(!foe.alive || !cue || cue.remaining<=0)continue;
      const rush=cue.mode==="rush", progress=1-cue.remaining/cue.delay;
      const end=cue.length*tile;
      for(const offset of foe.kind==="wraith"?[-.32,0,.32]:[0]){
      ctx.save();
      ctx.translate(ox+(foe.x+.5)*tile,oy+(foe.y+.5)*tile);
      ctx.rotate(cue.angle+offset);
      ctx.strokeStyle=ctx.fillStyle=rush?"#ff973d":"#df9cff";
      ctx.globalAlpha=.09+.12*progress;
      if(rush)ctx.fillRect(0,-tile*.32,end,tile*.64);
      ctx.globalAlpha=.52+.46*progress;
      ctx.lineWidth=Math.max(1.5,tile*.04);
      if(!rush)ctx.setLineDash([tile*.18,tile*.12]);
      ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(end,0);ctx.stroke();
      ctx.setLineDash([]);
      const tip=tile*.45+(end-tile*.45)*progress;
      ctx.beginPath();ctx.moveTo(tip-tile*.21,-tile*.15);
      ctx.lineTo(tip,0);ctx.lineTo(tip-tile*.21,tile*.15);ctx.stroke();
      ctx.restore();
      }
    }
    for(const boss of g.actors){
      if(!boss.alive||!boss.plan)continue;
      const x=ox+(boss.x+.5)*tile,y=oy+(boss.y+.5)*tile;
      const plan=boss.plan;
      ctx.save();ctx.translate(x,y);
      ctx.globalAlpha=.44+.36*(1-boss.mana/.82);
      ctx.strokeStyle=bossInk[regionIndex(g.wave)]!;ctx.lineWidth=Math.max(1,tile*.038);
      if(plan.kind==="burst"){
        ctx.setLineDash([tile*.13,tile*.12]);
        for(const angle of plan.angles){
          ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(Math.cos(angle)*tile*6,Math.sin(angle)*tile*6);ctx.stroke();
        }
      }else{
        ctx.strokeStyle=plan.kind==="heal"?"#74ffad":"#ff7945";
        ctx.beginPath();ctx.arc(0,0,tile*(plan.kind==="heal"?1:2.6),0,Math.PI*2);ctx.stroke();
      }
      ctx.restore();
    }
    if(g.dash>0){
      ctx.strokeStyle="#92ebffc9";ctx.lineWidth=tile*.045;
      for(let j=-1;j<=1;j++){
        const x=ox+(p.x+.5-j*g.dashY*.16)*tile,y=oy+(p.y+.5+j*g.dashX*.16)*tile;
        ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-g.dashX*tile*1.12,y-g.dashY*tile*1.12);ctx.stroke();
      }
    }
    ctx.restore();
    for(const f of g.eruptions??[])sigilFx(ctx,f.sigil,ox+(f.x+.5)*tile,oy+(f.y+.5)*tile,f.r*tile,1-(f.until-g.clock)/.32,true);
    for (const h of g.hazards) {
      const hx = ox + h.x * tile + tile/2;
      const hy = oy + h.y * tile + tile/2;
      const hr = h.r * tile;
      if(h.fractured&&h.kind==="seep"){
        ctx.save();ctx.translate(hx,hy);ctx.globalAlpha=Math.min(1,h.life*2);
        ctx.fillStyle="#1a1026cf";ctx.strokeStyle=bossInk[regionIndex(g.wave)]!;
        ctx.beginPath();
        for(let k=0;k<24;k++){
          const a=k*Math.PI/12,r=hr*(k%2?.57:1);
          ctx.lineTo(Math.cos(a)*r,Math.sin(a)*r);
        }
        ctx.closePath();ctx.fill();ctx.lineWidth=1.5;ctx.stroke();ctx.restore();continue;
      }
      if(h.sigil!=null){sigilFx(ctx,h.sigil,hx,hy,hr,1-h.arm/(h.delay??1),false);continue;}
      ctx.beginPath();
      ctx.arc(hx, hy, hr, 0, Math.PI * 2);
      if (h.kind === "seep") {
        const seepPulse = 0.5 + (Math.sin(g.clock * 4 + h.x) + 1) * 0.12;
        const seepGlow = ctx.createRadialGradient(hx, hy, hr * 0.12, hx, hy, hr);
        seepGlow.addColorStop(0, "rgba(126,86,190," + seepPulse + ")");
        seepGlow.addColorStop(1, "rgba(70,48,120,0.02)");
        ctx.fillStyle = seepGlow; ctx.fill();
        ctx.strokeStyle = "rgba(177,135,238,0.55)";
        ctx.lineWidth = Math.max(1, tile * 0.035); ctx.stroke();
      } else {
        const pulse = 0.58 + (Math.sin(g.clock * 18) + 1) * 0.2;
        const armed = h.arm > 0;
        ctx.fillStyle = armed ? "rgba(255,112,58," + (0.035 + pulse * 0.055) + ")" : "rgba(255,80,40,0.13)";
        ctx.fill();
        ctx.strokeStyle = armed ? "rgba(255,190,112," + pulse + ")" : "rgba(255,92,55,0.8)";
        ctx.lineWidth = armed ? 2 + pulse * 2.2 : Math.max(3, tile * 0.11);
        ctx.setLineDash(armed ? [tile * 0.2, tile * 0.1] : []);
        ctx.stroke(); ctx.setLineDash([]);
        if (armed) {
          const countdown = Math.max(0, Math.min(1, 1 - h.arm / 0.78));
          ctx.strokeStyle = "rgba(255,235,190," + (0.22 + countdown * 0.55) + ")";
          ctx.lineWidth = Math.max(1, tile * 0.035);
          ctx.beginPath(); ctx.arc(hx, hy, hr * countdown, -Math.PI / 2, -Math.PI / 2 + countdown * Math.PI * 2); ctx.stroke();
          ctx.fillStyle = "rgba(255,170,95," + (0.035 + pulse * 0.06) + ")";
          ctx.beginPath(); ctx.arc(hx, hy, hr * 0.9, 0, Math.PI * 2); ctx.fill();
        } else {
          ctx.shadowColor = "#ff694b"; ctx.shadowBlur = tile * 0.5;
          ctx.strokeStyle = "rgba(255,220,180,0.8)";
          ctx.lineWidth = Math.max(2, tile * 0.07); ctx.stroke(); ctx.shadowBlur = 0;
        }
      }
    }
  }

  if(g.execution){
    const f=g.execution,u=1-f.remaining/.62,k=regionIndex(g.wave);
    const x=ox+(f.x+.5)*tile,y=oy+(f.y+.5)*tile;
    ctx.save();ctx.globalAlpha=Math.min(1,(1-u)*2);
    if(!guardianSprite(ctx,k,f.phase,u<.2?0:4,x,y+tile*.45,tile*1.55,f.left))
      folk(ctx,12+k,3,x,y+tile*.45,tile*1.88*(1-u*u),f.left);
    sigilFx(ctx,k,x,y,tile*1.45,u,true);
    ctx.translate(x,y);ctx.rotate(-.63);ctx.fillStyle="#fff6dc";
    ctx.fillRect(-tile*1.5,-2,tile*3*Math.min(1,u*5),4);
    ctx.fillStyle=bossInk[k]!;
    for(let j=0;j<22;j++){
      const a=j*2.4,d=tile*(.38+u*(1+j%4*.37));
      ctx.fillRect(Math.cos(a)*d,Math.sin(a)*d+u*u*tile*.45,4,5);
    }
    ctx.restore();
  }
  if(fullFx&&!town&&!g.fork){
    for(const ghost of g.impacts??[]){
      if(ghost.style!=="dodge"||ghost.until<=g.clock)continue;
      const u=1-(ghost.until-g.clock)/.52;
      for(const v of [.15,.5,.82]){
        const x=ox+(ghost.x+.5+(p.x-ghost.x)*v)*tile,y=oy+(ghost.y+.5+(p.y-ghost.y)*v)*tile;
        ctx.save();ctx.globalAlpha=.28*(1-u);ctx.filter="brightness(1.6) saturate(.4)";
        if(!g.awake||!awakenedFrame(ctx,g,p.classId,x,y,tile,"run",0))
          drawGlyph(ctx,"player",p.classId,x,y,tile,p.rank,g.clock,0,g.fatfishMode??"melee","run",g.aimX<0);
        ctx.restore();
      }
    }
  }
  for(const f of g.falls??[]){
    const t=(g.clock-f.start)/.58;
    if(t<0||t>=1)continue;
    ctx.save();ctx.globalAlpha=Math.min(1,(1-t)*1.65);
    monsterFrame(ctx,f.kind,t<.29?4:5,ox+(f.x+.5+(f.left?1:-1)*Math.min(.16,t*.6))*tile,
      oy+(f.y+.82)*tile,tile*(f.elite?1.27:f.kind==="rat"?.87:1.06),f.left);
    if(f.coins){
      ctx.translate(ox+(f.x+.5)*tile,oy+(f.y+.28-.6*t-.22*Math.sin(t*Math.PI))*tile);
      ctx.fillStyle="#ffbd36";ctx.strokeStyle="#522710";ctx.lineWidth=2;
      ctx.beginPath();ctx.ellipse(-9,0,2+3*Math.abs(Math.cos(t*8)),6,0,0,Math.PI*2);ctx.fill();ctx.stroke();
      ctx.fillStyle="#fff2a3";ctx.fillRect(-10,-4,2,4);
      ctx.textAlign="left";ctx.font="bold 13px system-ui";ctx.lineWidth=3;
      ctx.strokeText("+"+f.coins,0,4);ctx.fillText("+"+f.coins,0,4);
    }
    ctx.restore();
  }
  if(g.fork)paintPassages(ctx,g,ox,oy,tile,w,h);
  const drawables = g.actors.filter((a) => a.alive && (a.kind === "player" || g.visible[tileIndex(a.x, a.y)]));
  // Painter's order: actors farther north render first, actors farther south render over them.
  // This keeps the town/dungeon perspective coherent instead of forcing the player above every foe.
  drawables.sort((a, b) => a.y - b.y || Number(a.kind === "player") - Number(b.kind === "player"));
  for (const a of drawables) {
    if(town && a.kind!=="player")continue;
    if (a.name === "hearth" || a.name === "farm" || a.name === "dock" || a.name === "casino" || a.name === "kennel" || a.name === "tailor") {
      // Landmark buildings are drawn as complete scene art above; keep their
      // interaction actors invisible so no flat colored placeholder covers them.
      continue;
    }
    const bob = a.kind === "player" ? Math.sin(g.clock * 7) * tile * 0.035 : 0;
    if (a.kind !== "player" && (a.rank === "boss" || a.rank === "elite-boss")) {
      const bx = ox + a.x * tile + tile / 2, by = oy + a.y * tile + tile / 2;
      const finalPhase = a.phase===3;
      const pulse = 0.5 + (Math.sin(g.clock * (finalPhase ? 8 : 5)) + 1) * 0.2;
      const bossColor = finalPhase ? "#ff604e" : bossInk[regionIndex(g.wave)]!;
      ctx.save();
      const halo = ctx.createRadialGradient(bx, by, tile * 0.12, bx, by, tile * 1.28);
      halo.addColorStop(0, finalPhase ? "rgba(255,65,50,0.3)" : "rgba(255,194,87,0.2)");
      halo.addColorStop(1, "rgba(255,110,60,0)");
      ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(bx, by, tile * 1.28, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = pulse; ctx.strokeStyle = bossColor; ctx.lineWidth = Math.max(2, tile * 0.055);
      ctx.beginPath(); ctx.ellipse(bx, by + tile * 0.12, tile * (0.78 + Math.sin(g.clock * 2.8) * 0.06), tile * 0.42, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([tile * 0.12, tile * 0.1]); ctx.lineWidth = Math.max(1, tile * 0.025);
      ctx.beginPath(); ctx.arc(bx, by, tile * (1.02 + Math.sin(g.clock * 3.6) * 0.06), -g.clock * 0.8, Math.PI * 1.65 - g.clock * 0.8); ctx.stroke(); ctx.setLineDash([]);
      if (finalPhase) { ctx.globalAlpha = 0.42 + pulse * 0.35; ctx.lineWidth = Math.max(2, tile * 0.04); ctx.beginPath(); ctx.arc(bx, by, tile * 1.28, 0, Math.PI * 2); ctx.stroke(); }
      for (let i = 0; i < (finalPhase ? 8 : 5); i++) {
        const angle = g.clock * (finalPhase ? 1.45 : 0.85) + i * Math.PI * 2 / (finalPhase ? 8 : 5);
        const radius = tile * (0.88 + Math.sin(g.clock * 2 + i) * 0.08);
        ctx.globalAlpha = 0.48 + pulse * 0.42; ctx.fillStyle = bossColor; ctx.shadowColor = bossColor; ctx.shadowBlur = tile * 0.22;
        ctx.beginPath(); ctx.arc(bx + Math.cos(angle) * radius, by + Math.sin(angle) * radius * 0.7, Math.max(1.5, tile * 0.045), 0, Math.PI * 2); ctx.fill();
      }
      ctx.shadowBlur = 0;
      const bw = tile * 1.45, bh = Math.max(3, tile * 0.075), hpY = by - tile * 1.05;
      ctx.globalAlpha = 0.95; ctx.fillStyle = "rgba(12,8,7,0.92)"; ctx.fillRect(bx - bw / 2 - 2, hpY - 2, bw + 4, bh + 4);
      ctx.fillStyle = "#4b1b1b"; ctx.fillRect(bx - bw / 2, hpY, bw, bh);
      ctx.fillStyle = finalPhase ? "#ff6554" : "#e7a94e"; ctx.fillRect(bx - bw / 2, hpY, bw * Math.max(0, a.hp / Math.max(1, a.maxHp)), bh);
      ctx.shadowBlur=0;ctx.globalAlpha=1;
      ctx.font="bold 13px system-ui";ctx.textAlign="center";ctx.lineWidth=3;ctx.strokeStyle="#160e24";
      ctx.strokeText(actorLabel(a,g.lang),bx,hpY-6);
      ctx.fillStyle=regions[regionIndex(g.wave)][4];ctx.fillText(actorLabel(a,g.lang),bx,hpY-6);
      ctx.restore();
    }
    const actorX = ox + a.x * tile + (town?0:tile/2);
    const actorY = oy + a.y * tile + tile*(town?-.4:.5) + bob;
    if(a.kind==="chest"&&a.name==="guardian chest"){
      ctx.save();ctx.translate(actorX,actorY);
      const color=a.cacheRoll==null?regions[regionIndex(a.xp)][4]:gearColors[cacheRarity(a.cacheRoll)];
      if(g.execution){
        const u=1-g.execution.remaining/.62;
        ctx.fillStyle=color;
        for(let j=0;j<12;j++){
          const angle=j*Math.PI/6;
          ctx.fillRect(tile*Math.cos(angle)*u*1.35,tile*(Math.sin(angle)*u*.55-3*u*(1-u)),4,4);
        }
      }
      const beam=ctx.createLinearGradient(0,0,0,-tile*2.4);
      beam.addColorStop(0,color);beam.addColorStop(1,color+"00");
      ctx.fillStyle=beam;ctx.globalAlpha=.36;ctx.fillRect(-tile*.25,-tile*2.4,tile*.5,tile*2.4);
      ctx.globalAlpha=.94;ctx.fillRect(-tile*.038,-tile*2.4,tile*.076,tile*2.4);
      ctx.strokeStyle=color;ctx.shadowColor=color;ctx.shadowBlur=tile*.15;ctx.lineWidth=2;
      ctx.beginPath();ctx.ellipse(0,tile*.17,tile*.54,tile*.2,0,0,Math.PI*2);ctx.stroke();
      for(let j=0;j<6;j++){
        const t=(g.clock*.65+j/6)%1;
        ctx.fillStyle="#fff7cf";ctx.globalAlpha=1-t;
        ctx.fillRect(Math.sin(j*13+t*4)*tile*.32,-tile*(.3+t*1.65),tile*.045,tile*.045);
      }
      ctx.restore();
    }
    if(a.kind==="player"&&!g.awake&&((a.weapon.level??0)>0||originOf(a.weapon)>=0||a.weapon.rarity==="legend")){
      const idx=originOf(a.weapon),color=idx>=0?regions[idx]![4]:a.weapon.rarity==="legend"?"#ffbe51":"#87dfff";
      ctx.save();ctx.translate(actorX,actorY+tile*.25);
      ctx.strokeStyle=color;ctx.shadowColor=color;ctx.shadowBlur=tile*.14;
      ctx.lineWidth=Math.max(1,tile*.026);ctx.scale(1,.36);
      for(let j=0;j<3;j++){
        const theta=g.clock*1.8+j*Math.PI*2/3;
        ctx.beginPath();ctx.arc(0,0,tile*.56,theta,theta+1.3);ctx.stroke();
      }
      ctx.restore();
      ctx.save();ctx.translate(actorX,actorY);
      for(let j=0;j<(a.weapon.level??0)+1;j++){
        const t=(g.clock*.72+j*.37)%1;
        ctx.globalAlpha=1-t;ctx.fillStyle=color;
        ctx.fillRect(Math.cos(j*4+g.clock)*tile*.6,-t*tile,tile*.045,tile*.07);
      }
      ctx.restore();
    }
    if(town){
      ctx.fillStyle="#39233755";ctx.beginPath();
      ctx.ellipse(actorX,oy+a.y*tile,tile*.35,tile*.095,0,0,Math.PI*2);ctx.fill();
    }
    // Keep subtle floor contact shadows for non-player actors only.
    // Player shadows were doubled with the sprite renderer and produced the
    // persistent oversized black patch reported during class switching.
    if (a.kind !== "player") {
      ctx.save();
      ctx.globalAlpha = 0.2;
      ctx.fillStyle = "#070605";
      ctx.beginPath();
      ctx.ellipse(actorX, oy + a.y * tile + tile * 0.76, tile * 0.24, tile * 0.075, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    if (a.kind !== "player" && (a.rank === "boss" || a.rank === "elite-boss")) {
      const bossPulse = 0.5 + (Math.sin(g.clock * 3.5) + 1) * 0.12;
      ctx.save();
      ctx.globalAlpha = bossPulse;
      ctx.strokeStyle = a.name.includes("[final]") ? "rgba(255,91,70,.36)" : "rgba(240,190,112,.2)";
      ctx.lineWidth = Math.max(1, tile * 0.035);
      ctx.beginPath();
      ctx.ellipse(actorX, oy + a.y * tile + tile * 0.77, tile * 0.58, tile * 0.19, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    const attackMax = g.swing?.duration??(a.classId === "archer" ? 0.38 : 0.48);
    const attackProgress = a.kind === "player" ? Math.max(0, Math.min(1, 1 - g.attackCd / attackMax)) : 0;
    const playerPose = a.kind === "player"
      ? g.fork?.travel||g.dash > 0 ? "run" : (g.hurtUntil??0)>g.clock ? "hurt" : g.swing && g.attackCd > (paintedSheets[a.classId] ? 0 : 0.06) ? "attack" : playerMotionUntil > performance.now() ? "run" : "idle"
      : "idle";
    const guardian=a.rank==="boss"||a.rank==="elite-boss";
    const row=guardian?12+regionIndex(g.wave):creatureRows[a.kind];
    const frame=a.kind==="chest"?(Math.hypot(p.x-a.x,p.y-a.y)<1.25?3:0):
      (a.recoilUntil??0)>g.clock?4:(a.attackUntil??0)>g.clock?3:a.striding?[1,0,2,0][Math.floor(g.clock*9+a.id)%4]:0;
    const descent=guardian?Math.max(0,((g.guardianEntry??0)-g.clock)/.92):0;
    const stage=guardian?(a.phase??1):1;
    const scale=guardian?1.88+.12*(stage-1):a.kind==="chest"? .98:a.kind==="rat"? .87:a.rank==="elite"?1.27:1.06;
    const journey=a.kind==="player"?g.fork?.travel:undefined;
    if(journey){
      const t=journey.t,kind=journey.gate.kind,u=Math.min(1,Math.max(0,(t-.32)/.51));
      ctx.save();ctx.translate(actorX,actorY);
      if(kind==="river"){
        ctx.translate(tile*2.08*u,tile*(-1.02*Math.sin(Math.PI*u)+2.56*u*u*u));
        ctx.scale(1-.32*u,1-.32*u);
      }else{
        const back=kind==="stairs",side=kind==="secret";
        ctx.translate(side?-tile*u:0,side?0:tile*u*(back?1.88:-1.48));
        const k=1-(back?.09:.32)*u;ctx.scale(k,k);
      }
      ctx.globalAlpha=Math.min(1,Math.max(0,(.87-t)*6));ctx.translate(-actorX,-actorY);
    }
    const transformed=a.kind==="player"&&!!(g.awake||g.ultFx);
    let drawn=transformed&&awakenedFrame(ctx,g,a.classId,actorX,actorY,tile,playerPose,attackProgress);
    if(!drawn&&a.kind==="player"&&a.classId==="hajimi"){
      const cast=g.castFx?(g.clock-g.castFx.time)/.48:2;
      const special=g.ultFx?(g.clock-g.ultFx.start)/.72:cast;
      const row=special<1?3:playerPose==="attack"?(g.starMode?3:2):playerPose==="run"?1:0;
      ctx.save();
      catSprite(ctx,actorX,actorY+tile*.43,tile*1.27,row,special<1?special*4:row>1?attackProgress*4:g.clock*(row?11:4)%4,g.aimX<0);
      ctx.restore();drawn=true;
      if(g.starMode&&g.swing&&g.attackCd>0){
        const u=Math.min(1,attackProgress*1.8);
        for(let j=0;j<6;j++){
          const v=Math.max(0,u-j*.042);
          sparkle(ctx,actorX+tile*g.swing.dx*v,actorY+tile*(g.swing.dy*v-.54*Math.sin(Math.PI*v)),tile*(.2-.028*j),j?"#ee94ff":"#fff1ab");
        }
      }
      if(cast<1&&g.castFx){
        for(let j=0;j<12;j++){
          const r=tile*(g.starMode?1.9:2.65)*cast,angle=j*Math.PI/6+cast;
          sparkle(ctx,ox+(g.castFx.x+.5)*tile+r*Math.cos(angle),oy+(g.castFx.y+.5)*tile+r*Math.sin(angle),tile*(1-cast)*.27,j%2?"#ffbbff":"#fff4a0");
        }
      }
    }
    if(!drawn&&a.kind==="player"&&a.classId==="fatfish"){
      const toss=g.swing?.throwing??false;
      const empty=!!g.basinShots?.length;
      const casting=g.castFx&&!g.castFx.heal?(g.clock-g.castFx.time)/.42:2;
      ctx.save();ctx.translate(actorX,actorY);
      drawn=maidFrame(ctx,tile,g.clock,casting<1?"attack":playerPose,casting<1?casting:attackProgress,g.aimX<0,casting<1?g.fatfishMode==="ranged":toss,empty&&attackProgress>.09);
      ctx.restore();
    }
    const flash = a.kind!=="player" && (a.flashUntil ?? 0)>g.clock;
    if (flash) {ctx.save();ctx.filter="brightness(2.1) saturate(.45)";}
    if(guardian){
      const ink=stage===3?"#ff6039":bossInk[regionIndex(g.wave)]!;
      if(descent)sigilFx(ctx,regionIndex(g.wave),actorX,actorY+tile*.35,tile*1.3,1-descent,false);
      ctx.save();ctx.translate(actorX,actorY-tile*1.6*descent**3);
      ctx.shadowColor=ink;ctx.shadowBlur=stage*4;
      const pose=guardianPose(!!a.plan,(a.attackUntil??0)>g.clock,!!a.striding,g.clock);
      if((a.brokenUntil??0)>g.clock){ctx.rotate(p.x<a.x?.15:-.15);ctx.filter="saturate(.45)";}
      drawn=guardianSprite(ctx,regionIndex(g.wave),stage,pose,0,tile*.45,tile*scale*.81,p.x<a.x);
      if(!drawn)drawn=folk(ctx,12+regionIndex(g.wave),frame,0,tile*.45,tile*scale,p.x<a.x);
      ctx.restore();
    }
    if(!drawn&&!guardian)drawn=monsterFrame(ctx,a.kind,frame,actorX,actorY+tile*.32,tile*scale,p.x<a.x);
    if(!drawn&&(row==null||!folk(ctx,row,frame,actorX,actorY+tile*(guardian? .45:.32),tile*scale,p.x<a.x))){
    drawGlyph(ctx, a.kind, a.classId, actorX, actorY, tile, a.rank, g.clock, attackProgress, g.fatfishMode ?? "melee", playerPose, g.aimX < 0, Math.max(0,1-((g.hurtUntil??0)-g.clock)/.32));
    }
    if (flash||journey) ctx.restore();
    if (a.burnTicks) {
      ctx.save();
      for(let i=0;i<5;i++){
        const u=(g.clock*1.7+i*.21)%1;
        ctx.globalAlpha=1-u;
        ctx.fillStyle=i%2?"#ff702a":"#ffcd53";
        ctx.fillRect(actorX+Math.sin(i*4+u)*tile*.32,actorY+tile*(.22-u*.8),3,5);
      }
      ctx.restore();
    }
    if(a.affix||(!g.contract?.paid&&g.contract?.target===a.id)){
      ctx.save();
      const mark=g.contract?.target===a.id&&!g.contract.paid;
      const color=a.affix?{swift:"#87efff",bulwark:"#ffd48a",siphon:"#ff69a2",split:"#97faac",rage:"#fc523a",volatile:"#ff9c46"}[a.affix]:"#ffee80";
      ctx.fillStyle=color;ctx.strokeStyle="#160f23";ctx.lineWidth=3;
      ctx.font="bold "+Math.max(11,tile*.18)+"px system-ui";ctx.textAlign="center";
      const label=(mark?"◆ ":"")+(a.affix?(g.lang==="zh"?
        {swift:"迅捷",bulwark:"铁壁",siphon:"汲取",split:"分裂",rage:"狂怒",volatile:"爆裂"}:
        {swift:"Swift",bulwark:"Guard",siphon:"Drain",split:"Split",rage:"Rage",volatile:"Blast"})[a.affix]:"");
      const top=actorY-tile*(guardian?1.12:.79);
      ctx.strokeText(label,actorX,top);ctx.fillText(label,actorX,top);
      if(a.affix){
        const burst=Math.max(0,Math.min(1,((a.attackUntil??0)-g.clock)/.24));
        for(let k=0;k<6;k++){
          const angle=k*Math.PI/3+g.clock*1.5,r=tile*(.46+(burst? .35*(1-burst):0));
          ctx.globalAlpha=burst?1:.64;
          ctx.fillRect(actorX+r*Math.cos(angle),actorY+r*.72*Math.sin(angle),3,burst?7:3);
        }
      }
      ctx.restore();
    }
    if(!transformed&&a.kind==="player"&&a.classId!=="knight"){
      const hit=g.swing;
      if(hit&&!hit.throwing&&g.attackCd>0){
        const fish=a.classId==="fatfish";
        spell(ctx,a.classId,actorX,actorY,hit.dx,hit.dy,tile,fish?(attackProgress-.46)*1.86:attackProgress);
      }
      const fx=g.castFx;
      if(fx)spell(ctx,fx.heal?"cleric":a.classId,actorX,actorY,fx.x-a.x,fx.y-a.y,tile,(g.clock-fx.time)/.48,true);
    }
    if (!transformed && a.kind === "player" && g.swing && !g.swing.throwing && ["knight","assassin","berserker","fatfish"].includes(a.classId) && g.attackCd > 0.04) {
      ctx.save();
      ctx.translate(actorX,actorY);
      if(a.classId==="knight"&&!paintedSheets.knight?.naturalWidth) drawSwing(ctx, a.classId, g.aimX, g.aimY, g.attackCd, tile);
      {
        ctx.rotate(Math.atan2(g.swing.dy,g.swing.dx));
        if (g.combo?.count===2) ctx.scale(1,-1);
        if (g.combo && g.combo.count===g.combo.limit) ctx.scale(1.24,1.24);
        ctx.globalCompositeOperation="lighter";
        for(let i=0;i<3;i++){
          const end=attackProgress*3-1-i*.17;
          ctx.beginPath();ctx.arc(0,0,tile*(.85+i*.065),end-.95,end);
          ctx.globalAlpha=(.54-i*.14)*Math.sin(attackProgress*Math.PI);ctx.strokeStyle=CLASS_ACCENT[a.classId]||"#cbebff";ctx.lineWidth=tile*.04;ctx.stroke();
        }
      }
      ctx.restore();
    }
  }

  if (g.zone === "dungeon") {
    for (const s of g.shots) {
      const sx = ox + s.x * tile + tile / 2, sy = oy + s.y * tile + tile / 2;
      const angle = Math.atan2(s.vy, s.vx);
      ctx.save(); ctx.translate(sx, sy); ctx.rotate(angle); ctx.globalCompositeOperation = "lighter";
      if(s.sigil!=null){
        const ink=bossInk[s.sigil]!;
        ctx.shadowColor=ink;ctx.shadowBlur=tile*.14;ctx.strokeStyle=ink;ctx.lineWidth=tile*.065;
        ctx.beginPath();ctx.moveTo(-tile*.46,0);ctx.lineTo(0,0);ctx.stroke();
        sigilFx(ctx,s.sigil,0,0,tile*.19,.18,true);
        ctx.fillStyle="#fff";ctx.beginPath();ctx.arc(0,0,tile*.067,0,Math.PI*2);ctx.fill();ctx.restore();continue;
      }
      const shotGlow = ctx.createRadialGradient(0, 0, 1, 0, 0, tile * 0.34);
      shotGlow.addColorStop(0, "rgba(255,244,215,0.95)");
      shotGlow.addColorStop(0.35, "rgba(255,176,100,0.62)");
      shotGlow.addColorStop(1, "rgba(255,110,65,0)");
      ctx.fillStyle = shotGlow; ctx.beginPath(); ctx.arc(0, 0, tile * 0.34, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "rgba(255,207,151,0.62)"; ctx.lineWidth = Math.max(1.5, tile * 0.055);
      ctx.beginPath(); ctx.moveTo(-tile * 0.32, 0); ctx.lineTo(tile * 0.08, 0); ctx.stroke();
      ctx.fillStyle = "#fff2d6"; ctx.beginPath(); ctx.arc(0, 0, Math.max(2, tile * 0.085), 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    for (const basin of g.basinShots ?? []) {
      const flight = Math.min(1, basin.age / 0.9);
      const arc = basin.phase === "outbound" ? Math.sin(flight * Math.PI) * tile * 0.72 : Math.sin(basin.age * 18) * tile * 0.12;
      const bx = ox + basin.x * tile + tile / 2;
      const by = oy + basin.y * tile + tile / 2 - arc;
      const angle = Math.atan2(basin.vy, basin.vx) + basin.age * (basin.phase === "returning" ? -13 : 10);
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.strokeStyle = basin.stun > 0 ? "rgba(151,205,255,.72)" : "rgba(226,238,255,.55)";
      ctx.lineWidth = Math.max(2, tile * 0.11);
      ctx.beginPath();
      ctx.moveTo(bx - basin.vx * tile * 0.055, by - basin.vy * tile * 0.055);
      ctx.lineTo(bx, by);
      ctx.stroke();
      ctx.translate(bx, by);
      ctx.rotate(angle);
      ctx.shadowColor = basin.stun > 0 ? "#9bcfff" : "#d8e5f4";
      ctx.shadowBlur = tile * (basin.stun > 0 ? 0.65 : 0.38);
      ctx.fillStyle = "#9ca9bb";
      ctx.strokeStyle = "#f1f5fb";
      ctx.lineWidth = Math.max(1.5, tile * 0.055);
      ctx.beginPath();
      ctx.ellipse(0, 0, tile * 0.34, tile * 0.2, 0, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = "#65748b";
      ctx.lineWidth = Math.max(1, tile * 0.035);
      ctx.beginPath(); ctx.ellipse(0, 0, tile * 0.23, tile * 0.11, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }
    for (const effect of g.basinImpacts ?? []) {
      const progress = 1 - effect.life / effect.maxLife;
      const ex = ox + effect.x * tile + tile / 2;
      const ey = oy + effect.y * tile + tile / 2;
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.globalAlpha = Math.max(0, 1 - progress);
      ctx.strokeStyle = "#c9e5ff";
      ctx.lineWidth = Math.max(2, tile * 0.065 * (1 - progress * 0.35));
      ctx.shadowColor = "#9bcfff"; ctx.shadowBlur = tile * 0.4;
      ctx.beginPath(); ctx.arc(ex, ey, tile * (0.18 + progress * 1.05), 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = "#fff0c9"; ctx.lineWidth = Math.max(1, tile * 0.035);
      for (let i = 0; i < 8; i++) {
        const a = i * Math.PI / 4 + progress * 0.5;
        const r1 = tile * (0.25 + progress * 0.45), r2 = tile * (0.48 + progress * 0.9);
        ctx.beginPath(); ctx.moveTo(ex + Math.cos(a) * r1, ey + Math.sin(a) * r1); ctx.lineTo(ex + Math.cos(a) * r2, ey + Math.sin(a) * r2); ctx.stroke();
      }
      ctx.restore();
    }
    ctx.beginPath();
    const displayReach = p.classId==="hajimi"?(g.starMode?5.4:1.55):p.classId === "fatfish" && g.fatfishMode === "ranged" ? 5.2 : attackRange(p.classId);
    ctx.arc(ox + p.x * tile + tile / 2, oy + p.y * tile + tile / 2, displayReach * tile, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(224,122,61,0.35)";
    ctx.lineWidth = 1;
    ctx.stroke();
  }
  if (g.iframe > 0 && !town) {
    ctx.strokeStyle = PARCHMENT;
    ctx.strokeStyle="#96eeff";ctx.beginPath();ctx.arc(ox+(p.x+.5)*tile,oy+(p.y+.5)*tile,tile*.64,0,Math.PI*2);ctx.stroke();
  }

  const cell = 4;
  const mw = MAP_W * cell;
  const mh = MAP_H * cell;
  const mx = w - mw - 10;
  const my = 10;
  // Warm bounce light and subtle drifting dust give the dungeon atmosphere.
  const playerLightX = ox + p.x * tile + tile / 2;
  const playerLightY = oy + p.y * tile + tile / 2;
  const ambient = ctx.createRadialGradient(playerLightX, playerLightY, tile * 0.35, playerLightX, playerLightY, tile * 5.2);
  ambient.addColorStop(0, "rgba(238,166,91,0.13)");
  ambient.addColorStop(0.42, "rgba(190,112,61,0.055)");
  ambient.addColorStop(1, "rgba(20,12,8,0)");
  ctx.fillStyle = ambient; ctx.fillRect(0, 0, w, h);
  if (g.zone === "town") {
    const weather=harborTime();
    ctx.fillStyle=["#fa985019","#ffd1620d","#ca477522","#10143942"][weather.phase]!;
    ctx.fillRect(0,0,w,h);
    if(weather.rain&&fullFx){
      ctx.save();ctx.strokeStyle="#bddfff70";ctx.beginPath();
      for(let j=0;j<72;j++){
        const x=(j*173+w-(g.clock*90)%w)%w,y=(j*89+g.clock*410)%h;
        ctx.moveTo(x,y);ctx.lineTo(x-3,y+10);
      }
      ctx.stroke();ctx.restore();
    }
    // Cool coastal haze balances the warm lantern pools; tiny drifting motes
    // add life to the square without obscuring navigation or interaction cues.
    const coastHaze = ctx.createLinearGradient(0, 0, 0, h);
    coastHaze.addColorStop(0, "rgba(65,112,126,0.055)");
    coastHaze.addColorStop(0.52, "rgba(20,43,48,0.018)");
    coastHaze.addColorStop(1, "rgba(7,10,12,0.12)");
    ctx.fillStyle = coastHaze;
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 18; i++) {
      const drift = g.clock * (3.2 + (i % 5) * 0.8);
      const px = (shade(i * 59 + 7) % Math.max(1, w)) + Math.sin(g.clock * 0.42 + i * 1.7) * 12;
      const py = (shade(i * 83 + 19) % Math.max(1, h) + drift * (i % 2 ? 1 : -1) + h * 3) % h;
      const pulse = 0.35 + (Math.sin(g.clock * 1.8 + i * 2.1) + 1) * 0.2;
      ctx.save();
      ctx.globalAlpha = pulse;
      ctx.fillStyle = i % 4 === 0 ? "rgba(255,204,132,.68)" : "rgba(151,205,207,.48)";
      ctx.shadowColor = i % 4 === 0 ? "#ffc77f" : "#8bcbd0";
      ctx.shadowBlur = i % 4 === 0 ? 7 : 4;
      ctx.fillRect(px, py, i % 3 === 0 ? 2 : 1, i % 3 === 0 ? 2 : 1);
      ctx.restore();
    }
  }
  if (g.zone === "dungeon") {
    for (let i = 0; i < 22; i++) {
      const drift = g.clock * (5 + (i % 4) * 2);
      const dx = (shade(i * 43) % Math.max(1, w)) + Math.sin(drift * 0.012 + i) * 9;
      const dy = (shade(i * 89) % Math.max(1, h) + drift * (i % 2 ? 1 : -1) + h * 4) % h;
      ctx.fillStyle = "rgba(255,218,164,0.16)";
      ctx.beginPath(); ctx.arc(dx, dy, i % 5 === 0 ? 1.6 : 1, 0, Math.PI * 2); ctx.fill();
    }
  }
  const glow = ctx.createRadialGradient(w / 2, h / 2, tile * 1.5, w / 2, h / 2, Math.max(w, h) * 0.62);
  glow.addColorStop(0, "rgba(0,0,0,0)");
  glow.addColorStop(1, town?"rgba(31,70,45,.10)":"rgba(0,0,0,0.55)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = "rgba(18,14,11,0.9)";
  ctx.strokeStyle = "#5c4b38";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(mx - 6, my - 6, mw + 12, mh + 12, 8);
  ctx.fill();
  ctx.stroke();
  for (let y = 0; y < MAP_H; y++) {
    for (let x = 0; x < MAP_W; x++) {
      const i = tileIndex(x, y);
      if ((!town&&!g.explored[i]) || g.tiles[i] === 0) continue;
      ctx.fillStyle = g.tiles[i] === 2 ? EMBER : town?"#bc9965":g.visible[i] ? FLOOR_LIT : "#4a3d32";
      ctx.fillRect(mx + x * cell, my + y * cell, cell - 1, cell - 1);
    }
  }
  for (const a of g.actors) {
    if (!a.alive || a.kind === "player") continue;
    if (!g.explored[tileIndex(a.x, a.y)]) continue;
    if (a.kind === "chest") ctx.fillStyle = "#d4a24a";
    else if (a.rank === "boss" || a.rank === "elite-boss") ctx.fillStyle = BLOOD;
    else if (a.rank === "elite") ctx.fillStyle = EMBER;
    else continue;
    ctx.fillRect(mx + a.x * cell, my + a.y * cell, cell - 1, cell - 1);
  }
  if(town){
    ctx.fillStyle="#8fe1ce";
    for(const a of g.actors)if(a.kind!=="player")ctx.fillRect(mx+a.x*cell-2,my+a.y*cell-2,4,4);
    ctx.fillStyle="#c14931";ctx.fillRect(mx+p.x*cell-3,my+p.y*cell-3,7,7);
  }
  ctx.fillStyle = PARCHMENT;
  ctx.fillRect(mx + p.x * cell-(town?1:0), my + p.y * cell-(town?1:0), cell - 1, cell - 1);


  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = "source-over";
  ctx.shadowBlur = 0;
  ctx.filter = "none";
  ctx.fillStyle = PARCHMENT;
  ctx.font = "12px IBM Plex Mono, ui-monospace, monospace";
  ctx.textAlign = "left";
  if(!town)paintCompanion(ctx,g,ox,oy,tile,fullFx&&!auraMotion?.matches);
  if(!town)paintUltimate(ctx,g,ox,oy,tile);
  if(!town&&!g.fork) combatOverlay(ctx,g,w,h,ox,oy,tile,fullFx);
  drawVitals(ctx,p,ox+(p.x+(town?0:.5))*tile,oy+(p.y+(town?-1.27:-.39))*tile);
  const travel=g.fork?.travel;
  if(travel){
    ctx.save();
    if(travel.gate.kind==="river"&&travel.t>.75){
      const q=(travel.t-.75)/.25;
      ctx.fillStyle=cascadeColors[regionIndex(g.wave)]!;
      for(let i=0;i<18;i++){
        const angle=i*2.4;
        ctx.fillRect(ox+tile*(travel.gate.x+2.58+q*Math.cos(angle)),oy+tile*(travel.gate.y+3-3*q*(1-q)+Math.sin(angle)*q*.55),3,6);
      }
    }
    ctx.globalAlpha=Math.max(0,(travel.t-.78)/.22);ctx.fillStyle="#070817";ctx.fillRect(0,0,w,h);ctx.restore();
  }

  canvas.dataset.tile = String(tile);
  canvas.dataset.ox = String(ox);
  canvas.dataset.oy = String(oy);
  }finally{ctx.restore();}
}

let audio: AudioContext | null = null;
function blip(freq: number) {
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return;
  if (!audio) audio = new Ctx();
  if (audio.state === "suspended") void audio.resume();
  const o = audio.createOscillator();
  const gain = audio.createGain();
  o.type = "square";
  o.frequency.value = freq;
  gain.gain.value = 0.03;
  o.connect(gain);
  gain.connect(audio.destination);
  o.start();
  gain.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + 0.08);
  o.stop(audio.currentTime + 0.09);
}

const DIRS: Record<string, [number, number, boolean]> = {
  ArrowUp: [0, -1, false],
  ArrowDown: [0, 1, false],
  ArrowLeft: [-1, 0, false],
  ArrowRight: [1, 0, false],
  w: [0, -1, false],
  s: [0, 1, false],
  a: [-1, 0, false],
  d: [1, 0, false],
  k: [0, -1, false],
  j: [0, 1, false],
  h: [-1, 0, false],
  l: [1, 0, false],
  y: [-1, -1, false],
  u: [1, -1, false],
  b: [-1, 1, false],
  n: [1, 1, false],
  ".": [0, 0, false],
  ">": [0, 0, true],
};

function Bar({ label, value, max, tone }: { label: string; value: number; max: number; tone: "blood" | "ember" | "fg" }) {
  const pct = max ? Math.max(0, Math.min(100, (value / max) * 100)) : 0;
  return (
    <div>
      <div className="mb-1 flex justify-between text-xs text-muted">
        <span>{label}</span>
        <span>
          {Math.ceil(value*10)/10}/{max}
        </span>
      </div>
    <div className="meter">
      <span className={tone === "blood" ? "meter-blood" : tone === "ember" ? "meter-ember" : "meter-fg"} style={{ width: `${pct}%` }} />
    </div>
    </div>
  );
}

function VillagePanel({g,deal,close}:{g:Game;deal:()=>void;close:()=>void}){
  const zh=g.lang==="zh",id=g.talking!,fish=g.pocket.find(it=>it?.kind==="fish"),w=g.trade;
  let body="",action="",disabled=false;
  if(id===0){
    if(!g.cropJob){
      body=zh?"帮我在回声田收获一次作物，回来领 20 金币。":"Harvest one crop in the field and return for 20 gold.";
      action=zh?"接受委托":"Accept task";
    }else if(g.cropJob==="active")body=zh?"到南边的田里播种，浇水三次后收获。":"Plant in the field just south of here. Water three times, then harvest.";
    else if(g.cropJob==="ready"){body=zh?"这一季收成不错！":"A fine harvest!";action=zh?"领取 20 金币":"Claim 20 gold";}
    else body=zh?"报酬已经给你了，谢谢帮忙！":"Already paid. Thanks for the helping hand!";
  }else if(id===1){
    body=zh?"向左走到栈桥中段抛竿。等浮标下沉再扬竿，张力进入安全区时收线。":"Cast from the middle of the pier to the left. Hook when the float dips. Reel in the safe zone.";
    if(fish?.kind==="fish")action=zh?"出售 "+fish.nameZh+" · "+fish.price+" 金币":"Sell "+fish.nameEn+" · "+fish.price+" gold";
    else body+=zh?" 有鱼再来找我。":" Bring me your catch.";
  }else if(w){
    const price=w.rarity==="epic"?65:35;
    body=weaponLabel(w,g.lang)+" +"+w.bonus+" · "+className(w.classId,g.lang);
    if(g.sold)body+=zh?" · 售罄，下次冒险回来再见。":" · Sold. Return after your next run.";
    else {
      action=zh?"购买 · "+price+" 金币":"Buy · "+price+" gold";
      disabled=g.gold<price||!g.pocket.some(it=>!it);
      if(disabled)body+=g.gold<price?(zh?" · 金币不足":" · Not enough gold"):(zh?" · 背包已满":" · Pocket full");
    }
  }
  return <div className="pointer-events-auto w-full max-w-md rounded-card border border-line bg-surface p-4 shadow-xl">
    <div className="flex items-center justify-between"><strong className="text-ember">{residents[id][zh?0:1]}</strong>
    <span className="text-sm">{g.gold} {zh?"金币":"gold"}</span></div>
    <p className="my-3 text-sm leading-6">{body}</p>
    <div className="flex gap-2">{action&&<button disabled={disabled} className="rounded-card bg-ember px-4 py-2 text-bg disabled:opacity-50" onClick={deal}>{action}</button>}
    <button className="rounded-card border border-line px-4 py-2" onClick={close}>{zh?"告别":"Leave"} (E)</button></div>
  </div>
}
type PocketItem=NonNullable<Game["pocket"][number]>;
const gearColors={common:"#cec7b5",uncommon:"#8bdfa3",rare:"#72c7ff",epic:"#c797ff",legend:"#ffcb66"};
function GearIcon({cell,color,size=34}:{cell:number;color:string;size?:number}){
  return <span aria-hidden="true" className="inline-block shrink-0 rounded-md align-middle" style={{
    width:size,height:size,border:"1px solid "+color,backgroundColor:"#100e19",
    backgroundImage:"url(/equipment.webp)",backgroundSize:"400% 400%",
    backgroundPosition:(cell%4*100/3)+"% "+(Math.floor(cell/4)*100/3)+"%"}}/>;
}
function WeaponBadge({weapon:w,size}:{weapon:Game["actors"][number]["weapon"];size?:number}){
  return <GearIcon size={size} cell={["knight","archer","wizard","assassin","cleric","berserker","fatfish","hajimi"].indexOf(w.classId)} color={gearColors[w.rarity]}/>;
}
function ItemIcon({it,size}:{it:PocketItem;size?:number}){
  if(it.kind==="weapon")return <WeaponBadge weapon={it.weapon} size={size}/>;
  if(it.kind==="armor")return <GearIcon size={size} cell={8+(it.armor.origin??0)} color={gearColors[it.armor.rarity]}/>;
  if(it.kind==="charm")return <GearIcon size={size} cell={15} color={gearColors[it.charm.rarity]}/>;
  return null;
}
function LootReveal({it,lang}:{it:PocketItem;lang:Lang}){
  const rarity=it.kind==="weapon"?it.weapon.rarity:it.kind==="armor"?it.armor.rarity:it.kind==="charm"?it.charm.rarity:"common";
  const color=gearColors[rarity],gold=rarity==="legend";
  return <div role="status" className="pointer-events-none fixed inset-x-0 top-[16%] z-[100] flex justify-center">
    <div className="rounded-xl border px-6 py-3 text-center" style={{color,borderColor:color,background:"radial-gradient(ellipse at top,"+color+"55,#100e19 75%),#100e19",boxShadow:"0 0 "+(gold?48:16)+"px "+color+"66",animation:"relicOpen 2.5s both"}}>
      <div style={{animation:gold?"crownRise .75s both":undefined}}><ItemIcon it={it} size={gold?76:48}/></div>
      <div className="mt-2 font-bold">{itemLabel(it,lang)}</div>
      {it.kind==="weapon"&&<div className="mt-1 max-w-xs text-xs text-white">{weaponTraits(it.weapon,lang)}</div>}
    </div>
  </div>;
}
function GearBook({lang}:{lang:Lang}){
  const mask=collection(),zh=lang==="zh";
  return <details className="rounded-lg border border-amber-200/25 bg-[#161322] p-2 text-xs">
    <summary className="cursor-pointer text-amber-200">{zh?"守卫装备图鉴":"Guardian collection"} · {mask.toString(2).split("1").length-1}/14</summary>
    <p className="my-2 text-muted">{zh?"记录曾获得的装备。同区武器与护甲同时穿戴时激活套装。":"Tracks discoveries. Equip a matching weapon and armor to activate a set."}</p>
    {regions.map((area,k)=>{
      const parts=(mask>>(k*2))&3;
      return <div key={k} className="flex items-center gap-2 border-t border-white/10 py-2">
        <GearIcon cell={8+k} color={area[4]}/>
        <div><div style={{color:area[4]}}>{area[zh?2:3]} · {parts&1?"✓":"○"} {zh?"武器":"Weapon"} {parts&2?"✓":"○"} {zh?"护甲":"Armor"}</div>
        <div className="mt-1 text-muted">{setText(k,lang)}</div></div>
      </div>;
    })}
  </details>;
}
function Orb({id,size=34,zh}:{id:number;size?:number;zh:boolean}){
  const name=blessings[id]![zh?0:1];
  return <span role="img" title={name} aria-label={name} className="inline-block shrink-0 rounded-full align-middle"
    style={{width:size,height:size,backgroundImage:"url(/blessing-orbs.webp)",backgroundSize:"600% 1000%",
      backgroundPosition:(id%6*20)+"% "+(Math.floor(id/6)*100/9)+"%",boxShadow:"0 1px 4px #0009"}}/>;
}
type Reveal = {i:number;r:0|1;won:boolean};
function Rite({data,zh,done}:{data:Reveal;zh:boolean;done:()=>void}){
  const {i,r,won}=data;
  const pair=pairs[i]!;
  const [shown,show]=useState(false);
  useEffect(()=>{
    if(window.matchMedia("(prefers-reduced-motion: reduce)").matches){show(true);return;}
    const timer=window.setTimeout(()=>show(true),2150);
    return ()=>window.clearTimeout(timer);
  },[]);
  return <div className="altar" style={{color:!shown?"#f7dfa2":won?"#89f8d8":"#ff9699"}}>
    <div className="tracking-widest">{(zh?["稳妥融合","冒险融合"]:["STEADY","RISKY"])[r]} · {odds[r]*100}%</div>
    <div className="ritual-stage" aria-hidden="true">
      <div className="seal"/>
      {!shown&&[0,1].map(k=><div key={k} className="orbit" style={{rotate:k?"180deg":"0deg"}}>
        <div><Orb id={pair[k] as number} size={70} zh={zh}/></div>
      </div>)}
      {!shown&&<div className="nova"/>}
      {!shown&&Array.from({length:24},(_,n)=><div key={n} className="shard-axis" style={{rotate:n*137.5+"deg"}}>
        <i style={{width:won?3:8+n%5,height:won?17:13,background:won?"#ffeda4":n%2?"#fe795c":"#af8bff",animationDelay:(1.38+n%4*.035)+"s"}}/>
      </div>)}
      {!won&&!shown&&Array.from({length:16},(_,n)=>{
        const ray=(a:number)=>50+72*Math.cos(a*Math.PI/4);
        const point=(a:number)=>ray(a)+"% "+ray(a-2)+"%";
        return <div className="shard-axis" key={"bit"+n} style={{rotate:(n*45+(n>=8?22:0))+"deg"}}>
          <div className="glass-bit" style={{clipPath:"polygon(50% 50%,"+point(0)+","+point(1)+")",animationDelay:(1.36+(n%3)*.025)+"s"}}>
            <Orb id={n<8?pair[0]:pair[1]} size={70} zh={zh}/>
          </div>
        </div>;
      })}
      {won&&<div className={"fused-gem"+(shown?" finished":"")} style={{filter:"drop-shadow(0 0 20px "+(r?"#e99aff":"#60d8ff")+")"}}>
        {[0,1].map(k=><div key={k} style={{position:"absolute",inset:0,clipPath:k?"polygon(75% 0,100% 0,100% 100%,25% 100%,46% 52%,37% 50%)":"polygon(0 0,76% 0,38% 50%,47% 52%,26% 100%,0 100%)"}}><Orb id={pair[k] as number} size={100} zh={zh}/></div>)}
        <span>✦</span>
      </div>}
    </div>
    <h2 aria-live="polite" className="text-2xl font-bold">{!shown?(zh?"凝聚中…":"Converging…"):won?(zh?"融合成功":"Fusion complete"):(zh?"宝珠碎裂":"Fusion failed")}</h2>
    <p className="my-3 text-sm text-white">{!shown?pair[zh?2:3]:won?pair[zh?2:3]+" · "+(r?greater[i]![zh?0:1]:pair[zh?4:5]):[pair[0],pair[1]].map(n=>blessings[n][zh?0:1]+" −1").join("  ·  ")}</p>
    <button type="button" className="rounded border px-6 py-2" onClick={()=>shown?done():show(true)}>{shown?(zh?"继续":"Continue"):(zh?"跳过动画":"Skip")}</button>
  </div>;
}
function CardPick({game,zh,pick,redraw,book}:{game:Game;zh:boolean;pick:(id:number,i?:number,r?:0|1)=>void;redraw:()=>void;book:()=>void}){
  const [selection,select]=useState<{id:number;i:number}|null>(null);
  const [risk,setRisk]=useState<0|1|null>(null);
  const choose=(id:number)=>{
    const options=draftRecipes(game,id);
    if(options.length)select({id,i:options[0]!});
    else pick(id);
  };
  const panel=useRef<HTMLDivElement>(null);
  useEffect(()=>{panel.current?.focus();},[selection]);
  const i=selection?.i??0, pair=pairs[i]!;
  return <div className="blessing-pick" tabIndex={-1} ref={panel} onKeyDown={e=>{
    if(e.repeat||e.altKey||e.ctrlKey||e.metaKey)return;
    if(selection){if(e.key==="Escape"){e.preventDefault();select(null);setRisk(null);}return;}
    if(e.key.toLowerCase()==="r")redraw();
    const id=game.draft?.[Number(e.key)-1];
    if(id!=null)choose(id);
  }}>
    {!selection?<><div className="text-xs tracking-widest text-amber-200">✧　{zh?"第 "+game.wave+" 波":"WAVE "+game.wave}　✧</div>
      <h2>{zh?"选择你的祝福":"Choose your blessing"}</h2>
      <div className="fate-deck">
        {game.draft!.map((id,n)=>{
          const b=blessings[id]!,options=draftRecipes(game,id);
          const tint=id<6?"#edc584":schools[id%6]![2];
          return <button key={id} type="button" className="fate-card" style={{animationDelay:n*125+"ms",color:tint}} onClick={()=>choose(id)}>
            <span className="fate-back">✧</span>
            <span className="fate-face" style={{background:"radial-gradient(ellipse at 50% 32%, "+tint+"30, transparent 65%),#10101f"}}>
              <span className="text-xs tracking-wider" style={{color:tierColor(id)}}>{n+1} · {id>=6?schools[id%6]![zh?0:1]+" · ":""}{rarity(id,zh)}</span>
              <span className="fate-icon"><Orb id={id} size={80} zh={zh}/></span>
              <strong>{b[zh?0:1]}{id<6?" Lv."+((game.runes??[]).filter(v=>v===id).length+1):""}</strong>
              <span className="text-sm text-slate-100">{b[zh?2:3]}</span>
              <small>{options.length?"✦ "+(zh?"可融合 · ":"Fuse · ")+options.map(k=>pairs[k]![zh?2:3]).join(" / "):"◆"}</small>
            </span>
          </button>;
        })}
      </div>
      <div className="flex flex-wrap justify-center gap-3">
        <button type="button" className="fate-action" onClick={book}>{zh?"祝福图鉴":"Codex"} [B]</button>
        <button type="button" className="fate-action disabled:opacity-40" disabled={game.redrawn} onClick={redraw}>{game.redrawn?(zh?"已重抽":"Used"):(zh?"重抽一次 [R]":"Redraw [R]")}</button>
      </div></>:<>
      <h2>{zh?"保留还是融合？":"Keep or fuse?"}</h2>
      <div className="flex flex-wrap justify-center gap-2">
        {draftRecipes(game,selection.id).map(k=><button type="button" key={k} aria-pressed={k===i} className="fate-action" onClick={()=>{select({...selection,i:k});setRisk(null)}}>{pairs[k]![zh?2:3]}</button>)}
      </div>
      <div className="my-4 flex items-center justify-center gap-4">
        {[pair[0],pair[1]].map(n=><div key={n}><Orb id={n} size={64} zh={zh}/><div>{blessings[n][zh?0:1]} {selection.id===n?(zh?"· 新":"· New"):""}</div></div>)}
      </div>
      <div className="mx-auto grid max-w-xl gap-2">
        <button className="fate-action" type="button" onClick={()=>pick(selection.id)}>{zh?"保留两项祝福 · 不融合":"Keep both blessings · No fusion"}</button>
        {([0,1] as const).map(r=><button className="fate-action" type="button" key={r} aria-pressed={risk===r} onClick={()=>setRisk(r)}>
          <b style={{color:r?"#ffa394":"#95f1ce"}}>{(zh?["稳妥融合","冒险融合"]:["Steady fusion","Risky fusion"])[r]} · {odds[r]*100}%</b>
          <div>{r?greater[i]![zh?0:1]:pair[zh?4:5]}</div>
        </button>)}
        <p className="text-xs text-rose-200">{zh?"成功保留原有效果并锁定各一层。失败两项祝福各消失一层。":"Success keeps both and locks one stack each. Failure destroys one stack of each."}</p>
        {risk!==null&&<button className="fate-action" type="button" onClick={()=>pick(selection.id,i,risk)}>{zh?"确认融合":"Confirm fusion"} · {odds[risk]*100}%</button>}
        <button type="button" className="p-2 text-xs" onClick={()=>{select(null);setRisk(null)}}>{zh?"返回选牌":"Back to cards"}</button>
      </div></>}
  </div>;
}

function OrbStrip({game,zh,open}:{game:Game;zh:boolean;open:()=>void}){
  const ids=[...new Set([...(game.runes??[])].reverse())];
  if(!ids.length)return null;
  const ready=pairs.some((_,i)=>canFuse(game,i));
  return <button type="button" onClick={open} aria-label={zh?"查看本局祝福和融合":"View blessings and fusions"}
    className="pointer-events-auto flex items-center gap-0.5 text-xs text-amber-100 max-lg:absolute max-lg:left-0 max-lg:top-full max-lg:flex-col max-lg:rounded-full max-lg:bg-black/45 max-lg:p-0.5" style={{marginTop:3}}>
    {ids.slice(0,5).map(id=><span key={id} className="relative">
      <Orb id={id} size={23} zh={zh}/>
      {freeStacks(game,id)<game.runes!.filter(x=>x===id).length&&<span className="absolute -bottom-1 right-0 text-teal-200">✦</span>}
    </span>)}
    {ids.length>5&&<span>+{ids.length-5}</span>}
    {ready&&<span className="text-teal-200">{zh?"可融合":"Fuse"}</span>}
  </button>;
}
function Recipes({game,zh,attempt}:{game:Game|null;zh:boolean;attempt:(i:number,r:0|1)=>boolean}){
  const [pending,setPending]=useState<{i:number;r:0|1}|null>(null);
  const [result,setResult]=useState("");
  const available=(i:number)=>!!game&&canFuse(game,i);
  return <>
    <div className="col-span-full sticky top-0 z-10 bg-[#161322] pb-2 text-xs text-amber-100">
      {zh?"成功保留两项效果并锁定各一层。失败会失去两项祝福各一层。可不融合。":"Success keeps both effects and locks one stack of each. Failure destroys both stacks. Fusion is optional."}
      <div role="status" className="mt-1 text-sm font-bold">{result}</div>
    </div>
    {pairs.map((pair,i)=>({pair,i})).sort((a,b)=>Number(available(b.i))-Number(available(a.i))).map(({pair:[a,b,cn,en,desc,detail],i})=>{
      const active=game?.fused?.[i], name=zh?cn:en;
      const ready=available(i);
      return <article key={en} className="rounded-lg border bg-white/5 p-3" style={{borderColor:ready?"#64ddbb":"#ffffff23"}}>
        {active&&<span className="relative mr-2 inline-block h-9 w-9 align-middle">
          <Orb id={a} size={36} zh={zh}/><span className="absolute inset-0" style={{clipPath:"polygon(75% 0,100% 0,100% 100%,25% 100%)"}}><Orb id={b} size={36} zh={zh}/></span>
          <span className="absolute inset-0 grid place-items-center text-white">✦</span>
        </span>}
        <strong className="text-amber-200">{active?"✦ ":""}{name}</strong>
        <div className="my-2 flex items-center gap-2 text-xs">{[a,b].map(n=><span key={n}>
          <Orb id={n} zh={zh} size={28}/> {blessings[n]![zh?0:1]} {game&&freeStacks(game,n)>0?"✓":game?.runes?.includes(n)?"◆":""}
        </span>)}</div>
        {([0,1] as const).map(r=><button key={r} type="button" disabled={!ready}
          onClick={()=>{setPending({i,r});setResult("");}}
          className="mb-1 block w-full rounded border p-2 text-left text-xs enabled:hover:bg-white/10"
          style={{borderColor:active===r+1||pending?.i===i&&pending.r===r?"#ffe594":"#ffffff22"}}>
          <b style={{color:r?"#fda4af":"#99f6e4"}}>{(zh?["稳妥","冒险"]:["Steady","Risky"])[r]} · {odds[r]*100}% {active===r+1?(zh?"已激活":"Active"):""}</b>
          <span className="block">{r?greater[i]![zh?0:1]:zh?desc:detail}</span>
        </button>)}
        {ready&&pending?.i===i&&<div className="mt-2 text-xs">
          <p className="text-rose-200">{zh?"失败将失去 ":"Failure costs "}{blessings[a][zh?0:1]} + {blessings[b][zh?0:1]} ×1</p>
          <button type="button" className="mt-2 rounded bg-amber-200 px-3 py-2 font-bold text-black" onClick={()=>{
            const won=attempt(i,pending.r);
            setResult(name+" · "+(won?(zh?"融合成功":"Fusion succeeded"):(zh?"失败，已扣除两项祝福各一层":"Failed. One stack of each lost.")));
            setPending(null);
          }}>{zh?"确认融合":"Confirm fusion"} · {odds[pending.r]*100}%</button>
          <button type="button" className="p-2" onClick={()=>setPending(null)}>{zh?"取消":"Cancel"}</button>
        </div>}
      </article>;
    })}
  </>;
}
function BlessingBook({lang,game,start,attempt}:{lang:Lang;game:Game|null;start:number;attempt:(i:number,r:0|1)=>boolean}) {
  const runes=game?.runes??[];
  const zh=lang==="zh";
  const [tab,setTab]=useState(start);
  const tabs=[zh?"全部":"All",...schools.map(s=>s[zh?0:1]),zh?"本局":"Owned",zh?"融合":"Fusions"];
  return <div className="flex max-h-[82dvh] flex-col text-sm">
    <div className="flex items-center justify-between gap-3 border-b border-white/10 px-5 py-4">
      <h2 className="font-display text-xl text-amber-200">{zh?"祝福图鉴":"Blessing codex"} · {blessings.length}</h2>
      <form method="dialog"><button className="rounded border border-white/20 px-3 py-1">{zh?"返回":"Back"} ×</button></form>
    </div>
    <div className="flex flex-wrap gap-1 p-3">{tabs.map((label,i)=>
      <button type="button" key={label} aria-pressed={tab===i-1} onClick={()=>setTab(i-1)}
        className={tab===i-1?"rounded bg-amber-200 px-3 py-1 text-black":"rounded bg-white/5 px-3 py-1 text-slate-200"}>{label}</button>)}</div>
    <div key={tab} className="grid min-h-0 gap-2 overflow-y-auto px-4 pb-5 sm:grid-cols-2">
      {tab===6&&!runes.length&&<p>{zh?"本次远征尚未选择祝福。":"No blessings taken this run."}</p>}
      {tab===7?<Recipes game={game} zh={zh} attempt={attempt}/>: blessings.map((b,n)=>{
          const count=runes.filter(id=>id===n).length;
          if(tab===6?!count:tab>=0&&(n<6||n%6!==tab))return null;
          const school=n>=6?schools[n%6]:null;
          return <article key={n} className="rounded-lg border border-white/10 bg-white/5 p-3" style={{borderLeft:"3px solid "+(school?.[2]??"#ccb997")}}>
            <span className="float-left mr-2"><Orb id={n} zh={zh} size={44}/></span>
            <div className="flex justify-between gap-2"><strong>{b[zh?0:1]} {count>0?"✓ ×"+count:""}</strong>
              <span className="text-xs" style={{color:tierColor(n)}}>{school?school[zh?0:1]+" · ":""}{rarity(n,zh)}</span></div>
            <p className="mt-1 text-slate-300">{b[zh?2:3]}</p>
          </article>;
        })}
    </div>
  </div>;
}
function tierColor(id:number){
  return id>=48?"#cfadff":id>=24?"#bad7ef":id>=18?"#ff93a8":id>=12?"#ffda7b":"#bad7ef";
}

export function RogueGame() {
  const book=useRef<HTMLDialogElement>(null);
  const dealDialog=useRef<HTMLDialogElement>(null);
  const ceremony=useRef<HTMLDialogElement>(null);
  const [reveal,setReveal]=useState<Reveal|null>(null);
  const [reading,setReading]=useState(false);
  const [bookTab,setBookTab]=useState(-1);
  const openBook=(tab=-1)=>{
    setBookTab(tab);
    keysRef.current.clear();
    stickRef.current={awaken:false,x:0,y:0,dodge:false,skill:null,interact:false,toggleMode:false,pointer:false};
    book.current?.showModal();
    setReading(true);
  };

  const [game, setGame] = useState<Game | null>(null);
  const [started, setStarted] = useState(false);
  const [klass, setKlass] = useState<ClassId>("knight");
  const [catUnlocked,setCatUnlocked]=useState(()=>catProgress()>=2);
  const exitStar=useRef(false),endlessStar=useRef(false);
  const [fishUnlocked, setFishUnlocked] = useState(() => { try { return localStorage.getItem("rogue-fatfish-unlocked") === "1"; } catch { return false; } });
  const [titleTaps, setTitleTaps] = useState(0);
  const [lang, setLang] = useState<Lang>(loadLang);
  const [meta, setMeta] = useState<MetaState>(loadMeta);
  const [chest, setChest] = useState(loadChest);
  const [bag, setBag] = useState<number | null>(null);
  const feedback = useRef({sound:true, shake:true,fullFx:true});
  const [settings, setSettings] = useState(feedback.current);
  const toggleFeedback = (key:"sound"|"shake"|"fullFx") => {
    feedback.current = {...feedback.current,[key]:!feedback.current[key]};
    setSettings(feedback.current);
    if (key==="sound" && feedback.current.sound) blip(440);
  };
  const overlay=useRef<HTMLDialogElement>(null);
  const [panel,setPanel]=useState<"pause"|"pack">("pause");
  const [choosing,setChoosing]=useState(false);
  const [replaceSave,setReplaceSave]=useState(false);
  const [dragging,setDragging]=useState(false);
  const timers=useRef<number[]>([]);
  const zh=lang==="zh";
  function resetInput(){
    keysRef.current.clear();
    exitStar.current=endlessStar.current=false;
    stickRef.current={awaken:false,x:0,y:0,dodge:false,skill:null,interact:false,toggleMode:false,pointer:false};
  }
  function showPanel(kind:"pause"|"pack"){
    const g=gameRef.current;
    if(!g||g.over||g.draft||book.current?.open||ceremony.current?.open)return;
    resetInput();setBag(null);setDragging(false);setGame(g);setPanel(kind);
    setChest(loadChest());
    overlay.current?.showModal();
  }
  function returnTitle(){
    const g=gameRef.current;
    if(g&&!g.over&&!saveProgress(g)){setSaveFailed(true);return;}
    timers.current.forEach(id=>window.clearTimeout(id));timers.current=[];
    resetInput();overlay.current?.close();
    setCaseOpening(false);setCaseReveal(false);setFishingStage("idle");
    setHasSave(loadProgress()!=null);setSaveFailed(false);
    setBag(null);setChoosing(false);setReplaceSave(false);
    gameRef.current=null;setGame(null);setStarted(false);
    previousPlayerSample=null;playerMotionUntil=0;
  }
  function worship(id:MetaId){
    const g=gameRef.current;
    if(!g)return;
    const next=offerEmbers(g,id);
    if(next!==g){
      gameRef.current=next;setGame(next);setMeta(loadMeta());
      setSaveFailed(!saveProgress(next));
      if(feedback.current.sound)blip(520);
    }
  }
  const [hasSave, setHasSave] = useState(() => loadProgress() != null);
  const [home, setHome] = useState<Home>(loadHome);
  const lodge=useRef(home);
  useEffect(()=>{lodge.current=home;},[home]);
  const [fishingStage, setFishingStage] = useState<"idle" | "waiting" | "bite" | "fight" | "result">("idle");
  const [fishingTension, setFishingTension] = useState(52);
  const [fishingQuality, setFishingQuality] = useState(0);
  const [fishingMessage, setFishingMessage] = useState("");
  const [caseOpening, setCaseOpening] = useState(false);
  const [caseTier, setCaseTier] = useState(1);
  const [caseReveal, setCaseReveal] = useState(false);
  const copy = COPY[lang];
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gameRef = useRef<Game | null>(null);
  const keysRef = useRef(new Set<string>());
  const stickRef = useRef({ awaken:false, x: 0, y: 0, dodge: false, skill: null as SkillId | null, interact: false, toggleMode: false, pointer: false });

  useEffect(()=>{
    const d=dealDialog.current;
    if(game?.draft?.length){
      if(d&&!d.open)d.showModal();
      d?.querySelector<HTMLElement>(".blessing-pick")?.focus();
    }
    else d?.close();
  },[game?.draft]);
  const resolvePick=(id?:number,i?:number,r?:0|1)=>{
    const g=gameRef.current;
    if(!g||ceremony.current?.open||g.over)return false;
    if(id!=null&&!g.draft?.includes(id))return false;
    let next=id==null?g:chooseBlessing(g,id);
    let won=false;
    if(i!=null&&r!=null){
      if(!canFuse(next,i))return false;
      next=fuse(next,i,r,Math.random());
      won=!!next.fused?.[i];
      ceremony.current?.showModal();
      setReveal({i,r,won});
    }
    gameRef.current=next;setGame(next);
    return won;
  };
  const redraw = useCallback(() => {
    const c = canvasRef.current;
    const g = gameRef.current;
    if (!c || !g) return;
    paint(c, g, feedback.current.shake ? g.shake : 0,feedback.current.fullFx,lodge.current);
  }, []);

  useEffect(() => {
    if (!started || game?.draft || game?.over) redraw();
  }, [started, game, redraw]);

  useEffect(() => {
    setMeta(loadMeta());
    setHome(loadHome());
  }, [game?.floor, game?.wave, game?.over, game?.embersGained, game?.gold, game?.focus]);

  const [saveFailed, setSaveFailed] = useState(false);
  useEffect(() => {
    if (!started) return;
    const checkpoint = () => {
      const current = gameRef.current;
      if (!current) return;
      const ok = saveProgress(current);
      setSaveFailed(!ok);
      if (ok) setHasSave(true);
    };
    const onVisibility = () => { if (document.hidden) checkpoint(); };
    checkpoint();
    const timer = window.setInterval(checkpoint, 5000);
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", checkpoint);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", checkpoint);
    };
  }, [started, game?.zone, game?.wave, game?.over]);

  useEffect(() => {
    const onResize = () => redraw();
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [redraw]);

  const act = useCallback((dx: number, dy: number, descend = false) => {
    setGame((g) => {
      if (!g || g.over || g.battleId != null) return g;
      const next = step(g, dx, dy, descend);
      blip(next.over ? 90 : next.shake ? 160 : 320);
      return { ...next, shake: 0 };
    });
  }, []);

  const apply = useCallback((fn: (g: Game) => Game, tone = 180) => {
    const base=gameRef.current;
    if(!base||base.over)return;
    const next=fn(base);
    gameRef.current=next;setGame(next);
    if(feedback.current.sound)blip(next.over?90:tone);
  }, []);

  const cast = useCallback((skill: SkillId) => {
    stickRef.current.skill = skill;
  }, []);

  useEffect(() => {
    if (!started) {
      const show = (e:KeyboardEvent) => {
        if (!book.current?.open && e.key.toLowerCase()==="b" && !e.ctrlKey && !e.metaKey && !e.altKey && !e.repeat) openBook();
      };
      window.addEventListener("keydown",show);
      return ()=>window.removeEventListener("keydown",show);
    }
    const down = keysRef.current;
    const onDown = (e: KeyboardEvent) => {
      if(book.current?.open||ceremony.current?.open)return;
      if(overlay.current?.open){
        if(e.key==="Tab"&&overlay.current.dataset.panel==="pack"){
          e.preventDefault();if(!e.repeat)overlay.current.close();
        }
        return;
      }
      if(e.key==="Escape"&&!e.repeat&&!gameRef.current?.draft){
        e.preventDefault();showPanel("pause");return;
      }
      if(e.key.toLowerCase()==="b"&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.repeat){e.preventDefault();openBook();return;}
      if(gameRef.current?.draft)return;
      if(gameRef.current?.over)return;
      if (e.key === "Tab") {
        e.preventDefault();
        if(!e.repeat)showPanel("pack");
        return;
      }
      const key = e.key.toLowerCase();
      if (key.startsWith("arrow") || key === " ") e.preventDefault();
      down.add(key);
      if (!e.repeat && (key === " " || key === "shift")) stickRef.current.dodge = true;
      if (key === "e" && !e.repeat) stickRef.current.interact = true;
      if(gameRef.current?.trial){
        if(key==="r"&&!e.repeat)endlessStar.current=true;
        return;
      }
      if(key==="f"&&!e.repeat&&!e.ctrlKey&&!e.metaKey)stickRef.current.awaken=true;
      if (key === "v"&&!e.repeat) stickRef.current.toggleMode = true;
      const g = gameRef.current;
      if ((key === "q" || key === "r") && g) {
        const slot = key === "q" ? g.quick[0] : g.quick[1];
        if (slot != null) apply((game) => usePocket(game, slot));
      }
      if (g && (key === "1" || key === "2")) {
        const hero = g.actors.find((a) => a.id === g.playerId);
        const skill = key === "2" ? hero?.skills[1] : hero?.skills[0];
        if (skill) stickRef.current.skill = skill;
      }
    };
    const onUp = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      down.delete(key);
    };
    window.addEventListener("keydown", onDown);
    window.addEventListener("keyup", onUp);
    let raf = 0;
    let last = performance.now();
    let acc = 0;
    const release = () => {
      down.clear();exitStar.current=endlessStar.current=false;
      stickRef.current = { awaken:false, x:0, y:0, pointer:false, skill:null, dodge:false, interact:false, toggleMode:false };
      last = performance.now();
    };
    window.addEventListener("blur", release);
    document.addEventListener("visibilitychange", release);
    const loop = (now: number) => {
      // A failed paint must not strand the exit control without another frame.
      raf = requestAnimationFrame(loop);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const g = gameRef.current;
      if (!document.hidden && !overlay.current?.open && !book.current?.open && !ceremony.current?.open && g && !g.over && !g.draft) {
        if (!stickRef.current.pointer) {
          let x = 0;
          let y = 0;
          if (down.has("a") || down.has("arrowleft")) x -= 1;
          if (down.has("d") || down.has("arrowright")) x += 1;
          if (down.has("w") || down.has("arrowup")) y -= 1;
          if (down.has("s") || down.has("arrowdown")) y += 1;
          stickRef.current.x = x;
          stickRef.current.y = y;
        }
        const stick = { ...stickRef.current,exitTrial:exitStar.current,endless:endlessStar.current };exitStar.current=endlessStar.current=false;
        stickRef.current.dodge = false;
        stickRef.current.skill = null;
        stickRef.current.interact = false;
        stickRef.current.awaken=false;
        stickRef.current.toggleMode = false;
        const next = liveTick(g, stick, dt);
        if(g.trial?.endless&&(g.gold!==next.gold||next.trial?.stage!==g.trial.stage)){
          const ok=saveProgress(next);setSaveFailed(!ok);if(ok)setHasSave(true);
        }
        const trialChanged=next.trial?.stage!==g.trial?.stage;
        if(trialChanged){
          release();
          
          previousPlayerSample=null;
          playerMotionUntil=0;
          if(next.trial?.stage==="won")setCatUnlocked(true);
        }
        if(g.fork?.travel&&!next.fork){
          down.clear();
          if(next.zone==="town"){
            const saved=saveProgress(next);
            setSaveFailed(!saved);
            if(saved)setHasSave(true);
          }
          if(!window.matchMedia("(prefers-reduced-motion: reduce)").matches)
            canvasRef.current?.animate([{filter:"brightness(0)"},{filter:"brightness(1)"}],{duration:310,easing:"ease-out"});
        }
        if(next.draft||(!g.rest&&next.rest)){down.clear();}
        gameRef.current = next;
        const canvas = canvasRef.current;
        if (canvas) paint(canvas, next, feedback.current.shake ? next.shake : 0,feedback.current.fullFx,lodge.current);
        if (feedback.current.sound) playImpact(audio,g,next);
        acc += dt;
        const awakeningChanged=!!next.awake!==!!g.awake || next.spent!==g.spent || !!next.fork!==!!g.fork || (next.charge===100)!==(g.charge===100) || (g.awake??0)>1.5&&(next.awake??0)<=1.5;
        if (awakeningChanged || trialChanged || next.draft!==g.draft || next.over || next.talking!==g.talking || next.resident!==g.resident || next.room?.id!==g.room?.id || next.shopOpen !== g.shopOpen || next.shopNear !== g.shopNear || next.focus !== g.focus || next.place !== g.place || next.rest !== g.rest || next.wave !== g.wave || next.floor !== g.floor || acc > 0.12) {
          acc = 0;
          setGame(next);
        }
      }
    };
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("blur", release);
      document.removeEventListener("visibilitychange", release);
      window.removeEventListener("keydown", onDown);
      window.removeEventListener("keyup", onUp);
      down.clear();
    };
  }, [started]);

  const onCanvasClick = () => {
    /* movement is free, not tile steps */
  };

  const begin = (id: ClassId) => {
    setKlass(id);
    const next = newGame(id, lang);
    gameRef.current = next;
    setGame(next);
    setStarted(true);
    setHasSave(false);
    blip(440);
  };

  const resume = () => {
    const next = continueGame(lang);
    const hero = next.actors.find((a) => a.id === next.playerId);
    if (hero) setKlass(hero.classId);
    gameRef.current = next;
    setGame(next);
    setStarted(true);
    blip(440);
  };

  const tapSecretTitle = () => {
    setTitleTaps((n) => {
      const next = n + 1;
      if (next >= 5) { setFishUnlocked(true); try { localStorage.setItem("rogue-fatfish-unlocked", "1"); } catch { /* private mode */ } }
      return next >= 5 ? 0 : next;
    });
  };

  const pickLang = (next: Lang) => {
    setLang(next);
    rememberLang(next);
    if (gameRef.current) {
      gameRef.current = setLanguage(gameRef.current, next);
      setGame(gameRef.current);
    }
  };

  const p = game?.actors.find((a) => a.id === game.playerId);
  const activeFight=game?.zone==="dungeon"&&!game.fork&&!game.rest&&!game.over&&!game.draft;
  const forecast=game&&p&&activeFight&&game.awake&&!game.spent?ultimatePreview(game,p):null;
  const urgent=!!forecast&&(game?.awake??0)<=1.5;
  const selected=bag==null?null:game?.pocket[bag];
  const waiting=game?.actors.filter(a=>a.alive&&a.kind==="chest"&&a.name==="guardian chest").length??0;
  const foe = game?.battleId != null ? game.actors.find((a) => a.id === game.battleId && a.alive) : undefined;
  const onStairs = game && p ? game.tiles[tileIndex(p.x, p.y)] === 2 : false;

  return (
    <div className="rogue expedition bg-bg text-fg">
      {game?.lootFx&&game.zone==="town"&&<LootReveal key={game.lootFx.item.id} it={game.lootFx.item} lang={lang}/>}
      <style>{`@keyframes relicOpen{0%{opacity:0;transform:translateY(14px)}12%,85%{opacity:1;transform:none}100%{opacity:0}}
      @keyframes crownRise{0%{transform:scale(.2) rotate(-25deg);filter:brightness(4)}65%{transform:scale(1.16);filter:brightness(1.7)}100%{transform:none;filter:none}}
      @media(prefers-reduced-motion:reduce){.rogue [role=status] *{animation:none!important}}`}</style>
      <dialog ref={book} aria-label={lang==="zh"?"祝福图鉴":"Blessing codex"} onClose={()=>setReading(false)}
        className="m-auto w-[min(94vw,740px)] rounded-xl border border-amber-200/40 bg-[#161322] p-0 text-white backdrop:bg-black/80">
        {reading&&<BlessingBook lang={lang} game={game} start={bookTab} attempt={(i,r)=>resolvePick(undefined,i,r)}/>}
      </dialog>
      <style>{`.rogue-modal{margin:auto;max-width:100vw;max-height:100dvh;width:100vw;height:100dvh;background:radial-gradient(ellipse at center,#282039ef,#060510f7 74%);color:#fff4d8;border:none;padding:0}
.rogue-modal::backdrop{background:#070514a8}
.rogue-modal[open]{display:flex;overflow:auto}
.blessing-pick,.altar{margin:auto;text-align:center;width:min(100%,850px);padding:22px;outline:0}
.blessing-pick h2{font: bold clamp(22px,4vw,34px) Georgia,serif;margin:10px 0 18px;letter-spacing:.05em}
.fate-deck{display:grid;grid-template-columns:repeat(3,1fr);gap:clamp(8px,2vw,22px);perspective:1200px;margin:22px auto}
.fate-card{display:grid;transform-style:preserve-3d;animation:deal .76s cubic-bezier(.21,.76,.34,1) both}
.fate-face,.fate-back{grid-area:1/1;display:flex;flex-direction:column;align-items:center;justify-content:space-evenly;padding:18px 12px;gap:10px;min-height:318px;border:1px solid currentColor;border-radius:16px;outline:1px solid #eeca8c55;outline-offset:-6px;backface-visibility:hidden}
.fate-back{background:repeating-linear-gradient(45deg,#1c1426 0 6px,#282039 6px 7px);transform:rotateY(180deg);font-size:70px;color:#efc98a}
.fate-face{transition:transform .2s,box-shadow .2s}
.fate-face strong{font-size:21px}
.fate-icon{display:flex;border-radius:100%;box-shadow:0 0 27px -6px currentColor}
.fate-action{padding:10px 15px;border-radius:10px;border:1px solid #d6bc805e;background:#171525;font-size:14px}
.fate-action:hover,.fate-action[aria-pressed=true]{border-color:#f4cf80;background:#352942}
.fate-card:is(:hover,:focus-visible) .fate-face{box-shadow:0 0 30px -14px currentColor;transform:translateY(-7px)}
@keyframes deal{0%{opacity:0;transform:translateY(90px) rotateY(180deg) scale(.65)}36%{opacity:1;transform:translateY(-5px) rotateY(180deg)}85%{transform:rotateY(-9deg)}100%{transform:rotateY(0)}}
.ritual-stage{position:relative;width:260px;height:260px;margin:12px auto;display:grid;place-items:center}
.ritual-stage>*{position:absolute}
.seal{width:90%;height:90%;border:1px solid;border-radius:50%;outline:1px dashed;outline-offset:-9px;opacity:.38;animation:spin 12s linear infinite}
.orbit{width:70px;height:70px;animation:orbit 1.42s cubic-bezier(.4,.03,.7,1) forwards}
@keyframes orbit{0%{transform:rotate(0) translateX(98px) scale(.75)}60%{transform:rotate(260deg) translateX(81px)}83%{transform:rotate(460deg) translateX(94px)}100%{transform:rotate(540deg) translateX(0) scale(.12);opacity:0}}
@keyframes spin{to{transform:rotate(360deg)}}
.nova{width:100%;height:100%;border-radius:50%;background:radial-gradient(#fffdeb,#ffcd6faa 22%,transparent 65%);animation:burst .52s 1.3s both}
@keyframes burst{0%{transform:scale(.05);opacity:0}32%{opacity:1}100%{opacity:0;transform:scale(1.3)}}
.glass-bit{width:70px;height:70px;animation:shatter .65s both}
@keyframes shatter{0%{opacity:0;transform:scale(.1)}18%{opacity:1}100%{opacity:0;transform:translateX(100px) rotate(130deg)}}
.shard-axis i{display:block;clip-path:polygon(0 0,100% 30%,45% 100%);animation:breakaway .6s 1.38s backwards;opacity:0}
@keyframes breakaway{0%{opacity:0}15%{opacity:1}100%{transform:translateY(-129px) rotate(170deg);opacity:0}}
.fused-gem{width:100px;height:100px;animation:formgem .6s 1.4s both}
.fused-gem.finished{animation:none}
.fused-gem>span{position:relative;color:white;line-height:100px;font-size:45px;text-shadow:0 0 10px #fdec92}
@keyframes formgem{from{opacity:0;transform:scale(.1) rotate(-65deg)}70%{transform:scale(1.16)}to{opacity:1;transform:scale(1)}}
@media(max-width:620px),(max-height:490px){
.blessing-pick{padding:12px}.fate-deck{grid-template-columns:1fr;margin:12px auto;max-width:480px}
.fate-face,.fate-back{min-height:100px;padding:11px 13px}
.fate-face{display:grid;grid-template-columns:56px 1fr;gap:3px 10px;text-align:left}
.fate-icon{grid-area:1/1/5/2;transform:scale(.65);width:80px;margin-left:-12px}
.fate-face strong{font-size:16px}.fate-face small{font-size:11px}.fate-face .text-sm{font-size:12px;line-height:1.25}
}
@media(prefers-reduced-motion:reduce){.rogue-modal *{animation:none!important;transition:none!important}}
`}</style>
      <dialog ref={dealDialog} className="rogue-modal" aria-label={lang==="zh"?"选择祝福":"Choose a blessing"} onCancel={e=>e.preventDefault()}>
        {game?.draft&&<CardPick key={game.draft.join("-")+":"+game.runes?.join("-")+":"+Object.keys(game.fused??{}).join("-")} game={game} zh={lang==="zh"} pick={resolvePick} redraw={()=>apply(redrawBlessings)} book={()=>openBook()}/>}
      </dialog>
      <dialog ref={ceremony} className="rogue-modal" aria-label={lang==="zh"?"融合仪式":"Fusion ritual"} onClose={()=>setReveal(null)}>
        {reveal&&<Rite data={reveal} zh={lang==="zh"} done={()=>ceremony.current?.close()}/>}
      </dialog>


      <div className="stage relative">
        {started && saveFailed && <p role="alert" className="pointer-events-none absolute inset-x-0 top-2 z-50 bg-black/90 p-2 text-center text-amber-200">
          {lang === "zh" ? "保存失败，请检查浏览器存储空间。游戏会自动重试。" : "Save failed. Check browser storage. Retrying automatically."}
        </p>}
        <canvas ref={canvasRef} className="h-full w-full touch-none" onClick={onCanvasClick} aria-label="Dungeon map" /> 
        {game?.trial&&<div className="absolute inset-x-0 bottom-1 z-40 flex justify-center gap-2 text-sm text-white">
          <button className="rounded bg-black/75 px-3 py-2" onClick={()=>{exitStar.current=true}}>{lang==="zh"?"回港":"Exit"}</button>
          {["run","duel"].includes(game.trial.stage)&&<button className="touch-none rounded bg-violet-700 px-4 py-2" onPointerDown={()=>{stickRef.current.dodge=true}}>{lang==="zh"?"跳跃":"Jump"} · Space</button>}
          {["ready","result","won"].includes(game.trial.stage)&&<button className="rounded bg-violet-700 px-3 py-2" onClick={()=>{endlessStar.current=true}}>{lang==="zh"?"无尽跑酷":"Endless"} · R</button>}
          {game.trial.stage!=="run"&&<button className="rounded bg-amber-200 px-4 py-2 text-black" onClick={()=>{stickRef.current.interact=true}}>{game.trial.stage==="ready"?(lang==="zh"?"挑战":"Duel"):game.trial.stage==="result"?(lang==="zh"?"返回":"Back"):game.trial.stage==="duel"?(lang==="zh"?"攻击":"Hit"):(lang==="zh"?"互动":"Action")} · E</button>}
        </div>}
        {game?.room && !game.focus && !game.shopOpen && (
          <div className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center gap-2">
            <button className="pointer-events-auto rounded-card border border-line bg-surface px-4 py-3 text-sm text-fg"
              disabled={game.room.y>.62&&game.room.y<.78}
              onClick={()=>{stickRef.current.interact=true}}>
              {roomAction(game)}{game.room.y<=.62||game.room.y>=.78?" · E":""}
            </button>
            <button className="pointer-events-auto rounded-card border border-line bg-surface px-3 text-sm" onClick={()=>apply(g=>({...g,room:undefined,place:null,shopNear:false}))}>{lang==="zh"?"出门":"Exit"}</button>
          </div>
        )}
        {game?.zone==="dungeon" && (
          <div className="pointer-events-none absolute left-3 top-3 rounded-card border border-line bg-[#120e20e8] px-3 py-2 text-sm font-bold max-lg:top-1 max-lg:py-0 max-lg:text-xs" style={{color:regions[regionIndex(game.wave)][4]}}>
            {regions[regionIndex(game.wave)][lang==="zh"?0:1]} · {game.wave} · {(lang==="zh"?["狭廊","遗迹","熔洞"]:["Hall","Ruins","Lava"])[game.arena??0]}
            <div className="mt-1 text-[10px] text-amber-100">
              {game.wave%5===0?(lang==="zh"?"首领战":"Boss"):(lang==="zh"?"距首领 "+(5-game.wave%5)+" 波":"Boss in "+(5-game.wave%5))}
              {" · "}{lang==="zh"?"闪避 ":"Dash "}{game.dodgeCd>0?game.dodgeCd.toFixed(1)+"s":(p?.stamina??0)<dodgeCost(game)?(lang==="zh"?"体力不足":"Low stamina"):lang==="zh"?"就绪":"Ready"}
            </div>
            <OrbStrip game={game} zh={lang==="zh"} open={()=>openBook(pairs.some((_,i)=>canFuse(game,i))?7:6)}/>
          </div>
        )}
        {!started&&<div className="haven">
          <div className="haven-tools"><button onClick={()=>openBook()}>{zh?"祝福图鉴":"Codex"} · B</button><LangSwitch lang={lang} onPick={pickLang}/></div>
          {!choosing?<section className="landing">
            <div className="kicker">✦　{zh?"暮港传说":"THE EMBER HARBOR"}　✦</div>
            <button onClick={tapSecretTitle} aria-label="Rogue" className="wordmark">ROGUE</button>
            <div className="filigree">◆</div>
            <div className="landing-actions">
              {hasSave&&<button className="gilt" onClick={resume}>{zh?"继续冒险":"Continue"}</button>}
              <button className={hasSave?"":"gilt"} onClick={()=>setChoosing(true)}>{zh?"新的旅程":"New adventure"}</button>
              {fishUnlocked&&<small>{zh?"大肥鱼已解锁":"Big Fat Fish unlocked"}</small>}
            </div>
          </section>:<section className="roster">
            <div className="effigy">
              <div className="kicker">{zh?"冒险者档案":"HERO PROFILE"}</div>
              <HeroPortrait id={klass}/>
              <h2>{className(klass,lang)}</h2>
              <p>{classBlurb(klass,lang)}</p>
            </div>
            <div className="choices">
              <button onClick={()=>{setChoosing(false);setReplaceSave(false)}}>‹　{zh?"主界面":"Main menu"}</button>
              <h2>{zh?"选择冒险者":"Choose your hero"}</h2>
              <div className="portraits">
                  {CLASSES.filter((c) => c.id==="hajimi"?catUnlocked:c.id !== "fatfish" || fishUnlocked).map((c) => (
                    <button key={c.id} type="button" onClick={() => {setKlass(c.id);setReplaceSave(false)}} aria-pressed={klass===c.id} className={`portrait ${klass === c.id ? "is-selected" : ""}`}>
                      <ClassBadge id={c.id} />
                      <span className="mt-2 block font-display text-lg leading-none text-[#ead8ba]">{className(c.id, lang)}</span>
                    </button>
                  ))}
                </div>

              {replaceSave&&<p role="alert">{zh?"新旅程会覆盖当前角色存档，永久强化和家园保留。":"Starting over replaces this hero save. Shrine upgrades and home are kept."}</p>}
              <button className="gilt" onClick={()=>{if(hasSave&&!replaceSave)setReplaceSave(true);else begin(klass)}}>
                {replaceSave?(zh?"确认重新开始":"Confirm restart"):(zh?"进入海港":"Enter harbor")}
              </button>
            </div>
          </section>}
        </div>}
        {foe && p && (
          <div className="absolute inset-0 flex items-center justify-center bg-bg/80 p-4">
            <div className="w-full max-w-md rounded-card border border-line bg-surface p-5">
              <p className="font-display text-2xl leading-none">{copy.battle}</p>
              <p className="mt-1 text-xs text-muted">
                {actorLabel(foe, lang)} · {copy.armor} {foe.def}
              </p>
              <div className="mt-4 grid gap-3">
                <Bar label={actorLabel(p, lang)} value={p.hp} max={p.maxHp} tone="blood" />
                <Bar label={actorLabel(foe, lang)} value={foe.hp} max={foe.maxHp} tone="ember" />
              </div>
              <p className="mt-2 text-xs text-muted">
                {copy.you}: {p.statuses.length ? p.statuses.map((s) => `${statusName(s.id, lang)} ${s.turns}`).join(", ") : copy.none}
              </p>
              <p className="text-xs text-muted">
                {copy.foe}: {foe.statuses.length ? foe.statuses.map((s) => `${statusName(s.id, lang)} ${s.turns}`).join(", ") : copy.none}
              </p>
              <div className="mt-4 grid grid-cols-2 gap-2">
                <button type="button" className="h-12 rounded-card bg-ember font-medium text-bg" onClick={() => apply(battleAttack)}>
                  {copy.attack}
                </button>
                <button type="button" className="h-12 rounded-card bg-surface-2 text-fg" onClick={() => apply(battleHeal)}>
                  {copy.heal}
                </button>
                <button type="button" className="h-12 rounded-card bg-surface-2 text-fg" onClick={() => apply(battleGuard)}>
                  {copy.guard}
                </button>
                <button type="button" className="h-12 rounded-card bg-surface-2 text-fg" onClick={() => apply(battleFlee)}>
                  {copy.flee}
                </button>
                {p.skills.map((skill) => (
                  <button
                    key={skill}
                    type="button"
                    className="h-12 rounded-card border border-line px-2 text-left text-xs"
                    onClick={() => apply((g) => battleSkill(g, skill))}
                  >
                    <span className="block text-sm text-fg">{p.classId==="hajimi"&&skill==="cleave"?(lang==="zh"?"星爆减速":"Nova Slow"):p.classId === "fatfish" && skill === "rage" ? (lang === "zh" ? "铁盆奥义" : "Basin Crash") : skillName(skill, lang)}</span>
                    <span className="text-muted">
                      {SKILL_INFO[skill].cost} {SKILL_INFO[skill].pool === "mana" ? copy.mana : copy.stam}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
        {game&&p&&activeFight&&(
          <button type="button" onClick={()=>{stickRef.current.awaken=true;}} disabled={game.awake?!!game.spent:(game.charge??0)<100}
            title={game.awake?ultimates[p.classId][lang==="zh"?2:3]:awakenings[p.classId][lang==="zh"?2:3]}
            className="awaken-btn absolute left-3 bottom-3 rounded-lg border bg-black/85 px-3 py-2 text-left text-xs font-bold tabular-nums"
            style={{color:urgent?"#ffbc70":awakenings[p.classId][4],borderColor:"currentColor",boxShadow:urgent||(game.charge??0)>=100?"0 0 12px currentColor":"none"}}>
            {game.awake?(game.spent?(lang==="zh"?"终极已释放":"Ultimate used"):ultimateName(game,p)+" [F]")+" · "+(Math.ceil(game.awake*10)/10).toFixed(1)+"s"
             :(game.charge??0)>=100?(lang==="zh"?"觉醒就绪 · 按 F":"Awaken ready · F"):awakenings[p.classId][lang==="zh"?0:1]+" · "+(game.charge??0)+"/100"}
            {forecast&&<span className="mt-1 block">
              {urgent?(lang==="zh"?"即将结束 · ":"Ending · "):""}
              {forecast.targets.length?(lang==="zh"?"锁定 "+forecast.targets.length+" 个目标":forecast.targets.length+" in range")
                :forecast.healing?"":(lang==="zh"?"靠近敌人":"Move closer")}
              {forecast.healing?(forecast.targets.length?" · ":"")+"+"+forecast.healing+" HP":""}
            </span>}
            <span className="mt-1 block h-1 w-full min-w-28 rounded bg-white/20"><span className="block h-full rounded bg-current" style={{width:(game.awake?game.awake/6*100:game.charge??0)+"%"}}/></span>
          </button>
        )}
        {game?.rest && !game.fork && game.zone === "dungeon" && (
          <div className="pointer-events-none absolute inset-x-0 bottom-0 flex justify-center p-4">
            <div className="panel pointer-events-auto max-h-[70dvh] w-full max-w-md overflow-y-auto rounded-card border border-line bg-surface p-5">
              <p className="font-display text-2xl leading-none">{lang === "zh" ? `第 ${game.wave} 波结束` : `Wave ${game.wave} clear`}</p>
              <p className="mt-2 text-sm text-muted">
                {lang === "zh" ? "宝箱先收着，回家在炉火边再开。可以继续，也可以带着整备离开。" : "Chests stay sealed until the hearth. Continue, or leave with your gear."}
              </p>
              {game.evolution&&<p className="mt-2 text-sm text-amber-200">
                {lang==="zh"?"已选择 ":"Selected · "}{game.evolution==="power"?(lang==="zh"?"强袭":"Power"):(lang==="zh"?"回流":"Flow")}
                {game.mastery&&(game.mastery==="burst"?(lang==="zh"?" · 爆发":" · Burst"):(lang==="zh"?" · 循环":" · Tempo"))}
              </p>}
              {p && !game.evolution && game.wave>=5&&<div className="my-3 rounded-lg border border-amber-300/40 p-2 text-sm">
                <p className="text-amber-200">{lang==="zh"?"第一阶 · 选择职业路线":"Tier I · Choose a path"}</p>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  <button type="button" className="rounded border border-orange-400/40 p-2" onClick={()=>apply(g=>evolve(g,"power"))}>{lang==="zh"?"强袭 · 技能每个目标伤害 +6，治愈回复量 +6":"Power · +6 skill damage per target or +6 Mend healing"}<span className="mt-1 block text-amber-100">{ultimates[p.classId][lang==="zh"?4:5]}</span></button>
                  <button type="button" className="rounded border border-cyan-300/40 p-2" onClick={()=>apply(g=>evolve(g,"flow"))}>{lang==="zh"?"回流 · 成功施法返还 50% 消耗":"Flow · Refund 50% of successful casts"}<span className="mt-1 block text-amber-100">{ultimates[p.classId][lang==="zh"?6:7]}</span></button>
                </div>
              </div>}
              {game.evolution&&!game.mastery&&game.wave>=10&&<div className="my-3 rounded border border-amber-300/40 p-3 text-sm">
                <p>{lang==="zh"?"第二阶 · 终极技能专精":"Tier II · Ultimate mastery"}</p>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  <button className="rounded border border-orange-300/50 p-2" type="button" onClick={()=>apply(g=>specialize(g,"burst"))}>{lang==="zh"?"爆发 · 终极基础伤害 +40%":"Burst · +40% base ultimate damage"}</button>
                  <button className="rounded border border-teal-300/50 p-2" type="button" onClick={()=>apply(g=>specialize(g,"tempo"))}>{lang==="zh"?"循环 · 使用终极技能后，觉醒结束返还 35 能量":"Cycle · Recover 35 charge when awakening ends after an ultimate"}</button>
                </div>
              </div>}
              {waiting>0&&<div className="mt-2 text-sm text-amber-200">
                {game.pocket.filter(i=>!i).length>=waiting?(lang==="zh"?"离开时自动收取首领秘匣":"Boss caches will be collected on departure"):(lang==="zh"?"空间不足，回城会留下未收取的秘匣":"Free space before leaving or uncollected caches stay behind.")}
                {!game.pocket.includes(null)&&game.pocket.some(i=>i?.kind==="sealed"&&!i.relic)&&<button type="button" className="mt-1 w-full rounded border border-amber-400/50 p-2" onClick={()=>apply(exchangeCache)}>{lang==="zh"?"取秘匣 · 将首个普通宝箱放回地面":"Swap first regular chest for cache"}</button>}
              </div>}
              <button type="button" className="btn-ember mt-4 h-12 w-full rounded-card bg-ember font-medium text-bg" onClick={() => apply(leaveCamp)}>
                {lang==="zh"?"结束整备 · 北门深入，向南撤离":"Explore · North to descend, south to return"}
              </button>
            </div>
          </div>
        )}
        {game?.fork&&!game.fork.travel&&(
          <div className="pointer-events-none absolute inset-x-0 bottom-20 flex justify-center">
            {game.fork.near ? <button type="button" className="pointer-events-auto rounded-card bg-ember px-4 py-3 font-bold text-bg" onClick={()=>{stickRef.current.interact=true}}>
              {passageNames[game.fork.near.room][lang==="zh"?2:3]} · {lang==="zh"?(game.fork.near.kind==="stairs"?"撤离":game.fork.near.kind==="river"?"跃下":"进入"):"Enter"} (E)
            </button>:<span className="rounded-card bg-black/80 px-3 py-2 text-white">{lang==="zh"?(game.rest?"↑ 北门深入　↓ 南阶撤离 · E":"北门 ↑　东侧跃下 →　靠近按 E"):(game.rest?"↑ Continue · ↓ Extract · E":"North ↑  East →  · E")}</span>}
          </div>
        )}
        {game?.resident!=null && !game.room && !game.place && !game.shopNear && !game.focus && (
          <div className="pointer-events-none absolute inset-x-0 bottom-4 flex justify-center px-3">
          {game.talking==null?
            <button className="pointer-events-auto rounded-card bg-ember px-5 py-3 font-bold text-bg" onClick={()=>{stickRef.current.interact=true}}>
              {residents[game.resident][lang==="zh"?0:1]} · {lang==="zh"?"交谈":"Talk"} (E)
            </button>:
            <VillagePanel g={game} deal={()=>apply(villageDeal)} close={()=>{stickRef.current.interact=true}}/>}
          </div>
        )}
        {game?.place && !game.focus && !game.shopOpen && !game.rest && (
          <div className="pointer-events-none absolute inset-x-0 bottom-4 flex justify-center">
            <button type="button" className="pointer-events-auto h-12 rounded-card bg-ember px-5 font-medium text-bg" onClick={() => (stickRef.current.interact = true)}>
              {game.place === "gate" ? (lang === "zh" ? "进入地牢（E）" : "Enter dungeon (E)") : game.place === "tailor" ? (lang === "zh" ? "换角色（E）" : "Change role (E)") : game.place === "farm" ? (lang === "zh" ? "回声田（E）" : "Echo field (E)") : game.place === "dock" ? (lang === "zh" ? "钓鱼（E）" : "Fish (E)") : game.place === "casino" ? (lang === "zh" ? "赌场（E）" : "Casino (E)") : game.place === "kennel" ? (lang === "zh" ? "宠物（E）" : "Pets (E)") : lang === "zh" ? "炉火（E）" : "Hearth (E)"}
            </button>
          </div>
        )}
        {game?.focus && (
          <div className="pointer-events-none absolute inset-x-0 bottom-0 flex justify-center p-3">
            <div className="pointer-events-auto w-full max-w-md max-h-[70vh] overflow-y-auto rounded-card border border-line bg-surface">
              {!game.room && <img
                src={game.focus === "dock" ? "/home/dock.jpg" : game.focus === "casino" ? "/home/casino.jpg" : game.focus === "farm" ? "/home/garden.jpg" : game.focus === "tailor" ? "/home/tailor.svg" : "/home/pets.jpg"}
                alt=""
                className="h-28 w-full object-cover"
              />}
              <div className="p-4">
                <div className="flex items-center justify-between">
                  <p className="font-display text-2xl leading-none">
                    {game.focus === "farm" ? (lang === "zh" ? "回声田" : "Echo field") : game.focus === "dock" ? (lang === "zh" ? "夜码头" : "Night dock") : game.focus === "casino" ? (lang === "zh" ? "赌桌" : "Table") : game.focus === "kennel" ? (lang === "zh" ? "伙伴" : "Companions") : game.focus === "tailor" ? (lang === "zh" ? "换角色" : "Change role") : lang === "zh" ? "炉火" : "Hearth"}
                  </p>
                  <button type="button" className="h-9 rounded-card border border-line px-3 text-sm" onClick={() => (stickRef.current.interact = true)}>
                    {copy.leave}
                  </button>
                </div>
                {game.focus === "tailor" && (
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    {CLASSES.filter((c) => c.id==="hajimi"?catUnlocked:c.id !== "fatfish" || fishUnlocked).map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        className={`h-12 rounded-card border px-2 text-left text-sm ${p?.classId === c.id ? "border-ember bg-surface-2" : "border-line"}`}
                        onClick={() => {
                          setKlass(c.id);
                          apply((g) => changeClass(g, c.id));
                        }}
                      >
                        {className(c.id, lang)}
                      </button>
                    ))}
                  </div>
                )}
                {game.focus === "farm" && (
                  <div className="mt-3 grid grid-cols-4 gap-2">
                    {home.plots.map((plot, i) => (
                      <div key={i} className="space-y-1">
                        <p className="text-[10px] text-muted">{plot.echo ? `${plot.echo} ${plot.grow}/3` : lang === "zh" ? "空地" : "empty"}</p>
                        {!plot.echo && (
                          <button type="button" className="h-8 w-full rounded-card bg-surface-2 text-xs" onClick={() => { apply((g) => tendPlot(g, i, "plant")); setHome(loadHome()); }}>
                            {lang === "zh" ? "种" : "Plant"}
                          </button>
                        )}
                        {plot.echo && plot.grow < 3 && (
                          <button type="button" className="h-8 w-full rounded-card bg-surface-2 text-xs" onClick={() => { apply((g) => tendPlot(g, i, "water")); setHome(loadHome()); }}>
                            {lang === "zh" ? "浇" : "Water"}
                          </button>
                        )}
                        {plot.grow >= 3 && (
                          <button type="button" className="h-8 w-full rounded-card bg-ember text-xs text-bg" onClick={() => { apply((g) => tendPlot(g, i, "harvest")); setHome(loadHome()); }}>
                            {lang === "zh" ? "收" : "Pick"}
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
                {game.focus === "dock" && (
                  <div className="mt-3 space-y-3">
                    <div className="flex items-center justify-between text-xs text-muted">
                      <span>{lang === "zh" ? "潮汐水域 · 鱼种图鉴" : "Tidal waters · Fish journal"}</span>
                      <span>{lang === "zh" ? "稀有鱼最高 52%" : "Rare fish up to 52%"}</span>
                    </div>
                    <div className="rounded-xl border border-line bg-black/25 p-3">
                      <div className="relative h-16 overflow-hidden rounded-lg border border-sky-900/60 bg-gradient-to-b from-slate-700 via-sky-900 to-slate-950">
                        <div className="absolute inset-x-0 top-1/2 h-px bg-sky-200/30" />
                        <div className="absolute inset-x-0 top-[58%] h-px bg-sky-200/20" />
                        <div className={`absolute top-[42%] h-4 w-3 rounded-full border border-red-200 bg-red-500 shadow-[0_0_14px_rgba(248,113,113,.7)] transition-all ${fishingStage === "bite" ? "left-[52%] animate-bounce" : fishingStage === "waiting" ? "left-[72%]" : "left-[18%]"}`} />
                        <div className="absolute bottom-1 left-2 text-[9px] tracking-widest text-sky-100/60">NIGHT TIDE</div>
                      </div>
                      <p className="mt-2 text-xs text-center text-muted">
                        {fishingStage === "idle" ? (lang === "zh" ? "抛出鱼线，等待浮标动静。" : "Cast your line and watch the float.") :
                         fishingStage === "waiting" ? (lang === "zh" ? "鱼线入水……耐心等待鱼讯。" : "Line in the water… wait for a bite.") :
                         fishingStage === "bite" ? (lang === "zh" ? "有鱼咬钩！马上扬竿！" : "A bite! Set the hook now!") :
                         fishingStage === "fight" ? (lang === "zh" ? "控制张力，保持在安全区再收线。" : "Manage tension and reel in the safe zone.") :
                         fishingMessage}
                      </p>
                    </div>
                    {fishingStage === "idle" || fishingStage === "result" ? (
                      <button type="button" disabled={game.gold < 0 || p.stamina < 2} className="h-11 w-full rounded-card bg-ember font-medium text-bg disabled:opacity-40" onClick={() => {
                        setFishingStage("waiting"); setFishingMessage("");
                        apply((g) => ({ ...g, messages: [lang === "zh" ? "鱼线划过夜色，落入潮汐。" : "The line arcs into the moonlit tide.", ...g.messages].slice(0, 8) }));
                        timers.current.push(window.setTimeout(() => setFishingStage((stage) => stage === "waiting" ? "bite" : stage), 1400 + Math.floor(Math.random() * 1500)));
                      }}>
                        {lang === "zh" ? "抛竿 · 2 体力" : "Cast line · 2 stamina"}
                      </button>
                    ) : fishingStage === "bite" ? (
                      <button type="button" className="h-11 w-full rounded-card bg-ember font-semibold text-bg animate-pulse" onClick={() => { setFishingStage("fight"); setFishingTension(35 + Math.floor(Math.random()*45)); }}>
                        {lang === "zh" ? "扬竿！" : "SET THE HOOK!"}
                      </button>
                    ) : fishingStage === "fight" ? (
                      <div className="space-y-2">
                        <div className="flex justify-between text-xs"><span>{lang === "zh" ? "鱼线张力" : "LINE TENSION"}</span><span className={fishingTension > 78 ? "text-red-400" : fishingTension < 25 ? "text-sky-300" : "text-emerald-300"}>{fishingTension}%</span></div>
                        <input aria-label="Fishing line tension" type="range" min="0" max="100" value={fishingTension} onChange={(e) => setFishingTension(Number(e.target.value))} className="w-full accent-amber-400" />
                        <div className="flex justify-between text-[10px] text-muted"><span>0</span><span className="text-emerald-300">25–78 SAFE</span><span>100</span></div>
                        <button type="button" className="h-11 w-full rounded-card bg-ember font-medium text-bg" onClick={() => {
                          const quality = fishingTension >= 42 && fishingTension <= 66 ? 3 : fishingTension >= 25 && fishingTension <= 78 ? 1 : 0;
                          apply((g) => castLine(g, quality));
                          setFishingQuality(quality);
                          setFishingMessage(quality === 3 ? (lang === "zh" ? "完美收线！稀有鱼概率提升。" : "Perfect reel! Rare chance boosted.") : quality === 1 ? (lang === "zh" ? "成功收线！" : "Clean catch!") : (lang === "zh" ? "张力失控，鱼儿挣脱了。" : "Tension broke. The fish escaped."));
                          setFishingStage("result");
                        }}>{lang === "zh" ? "收线！" : "REEL IN!"}</button>
                      </div>
                    ) : null}
                    <p className="text-[10px] text-muted">{lang === "zh" ? "提示：张力 42–66% 可获得完美收线；25–78% 为安全区。" : "Tip: 42–66% is a perfect reel; 25–78% is the safe zone."}</p>
                  </div>
                )}
                {game.focus === "hearth" && (
                  <div className="mt-3 space-y-2">
                    <details className="shrine">
                      <summary>
                        <svg width="46" height="56" viewBox="0 0 46 56" aria-hidden="true">
                          <path fill="#b39a80" d="M4 53v-5h4v-5h30v5h4v5M9 41l5-23 3-10 6-5 7 6 5 12 3 20Z"/>
                          <path fill="#423548" d="M13 41l5-19-2-6 7-9 7 9-2 6 5 19M8 25l14 7 16-8-3 9-12 5-12-6Z"/>
                          <path fill="#ffad52" d="M22 30q-7-3-2-10l1 4 4-10q7 12-1 16Z"/>
                        </svg>
                        <span>{zh?"供奉余烬雕像":"Ember shrine"}<small>{zh?"永久强化":"Permanent upgrades"} · {meta.embers} {zh?"余烬":"embers"}</small></span>
                        <span>＋</span>
                      </summary>
                      <EmberShop lang={lang} meta={meta} onBuy={worship}/>
                    </details>
                    {p&&<HearthGallery home={home} zh={lang==="zh"} labels={[weaponLabel(p.weapon,"zh"),weaponLabel(p.weapon,"en")]} update={setHome}/>}
                    <p className="text-xs text-muted">{lang === "zh" ? `站在炉边会回血。家园等级 ${home.homeLevel}/3 · 宠物羁绊 ${home.petBond}/10。` : `The hearth restores health. Home level ${home.homeLevel}/3 · pet bond ${home.petBond}/10.`}</p>
                    <p className="text-[11px] text-muted">{lang === "zh" ? `冒险记录：击败 ${home.totalKills} · 首领 ${home.bossKills} · 最深波次 ${home.bestWave}` : `Records: ${home.totalKills} foes · ${home.bossKills} bosses · best wave ${home.bestWave}`}</p>
                    {p&&<div className="rounded-xl border border-amber-400/30 bg-[#201925] p-3 text-sm">
                      <div className="flex justify-between text-amber-200"><strong>{lang==="zh"?"炉火锻造":"Hearth forge"}</strong><span>{game.gold} G</span></div>
                      <div className="mt-2 flex items-center gap-2"><WeaponBadge weapon={p.weapon}/>{weaponLabel(p.weapon,lang)}</div>
                      <p className="my-2 text-xs text-teal-200">{weaponTraits(p.weapon,lang)|| (lang==="zh"?"首次强化随机获得一个词条":"First upgrade adds a random trait")}</p>
                      <button type="button" className="w-full rounded-lg bg-amber-300 p-2 font-bold text-stone-950 disabled:opacity-50" disabled={!forgeCost(p.weapon)||game.gold<forgeCost(p.weapon)} onClick={()=>apply(forge)}>
                        {forgeCost(p.weapon)?(lang==="zh"?"强化 · 攻击 +1":"Forge · ATK +1")+" · "+forgeCost(p.weapon)+" G":(lang==="zh"?"已满级 +5":"Max level +5")}
                      </button>
                      {game.pocket.map((it,i)=>it?.kind==="sealed"&&it.relic?<div key={it.id} className="mt-2 rounded-lg border border-amber-400/40 p-2">
                        <div style={{color:it.cacheRoll==null?"#ffdc95":gearColors[cacheRarity(it.cacheRoll)]}}>{it.cacheRoll!=null&&rarityName(cacheRarity(it.cacheRoll),lang)+" · "}{itemLabel(it,lang)} · {lang==="zh"?"二选一":"Pick one"}</div>
                        <div className="mt-2 grid grid-cols-2 gap-2">{(["weapon","armor"] as const).map(choice=>
                          <button type="button" key={choice} className="rounded bg-white/10 p-2 hover:bg-white/20" onClick={()=>{setBag(i);apply(g=>usePocket(g,i,choice))}}>
                            {choice==="weapon"?<WeaponBadge weapon={{...p.weapon,classId:p.classId,rarity:it.cacheRoll==null?"common":cacheRarity(it.cacheRoll)}}/>:<GearIcon cell={8+regionIndex(it.tier)} color={it.cacheRoll==null?gearColors.common:gearColors[cacheRarity(it.cacheRoll)]}/>}
                            <span className="block">{choice==="weapon"?(lang==="zh"?"选武器":"Weapon"):(lang==="zh"?"选护甲":"Armor")}</span>
                          </button>)}</div>
                      </div>:null)}
                      <div className="mt-2"><GearBook lang={lang}/></div>
                    </div>}
                    <button type="button" disabled={home.homeLevel >= 3 || game.gold < homeUpgradeCost(home.homeLevel)} className="h-11 w-full rounded-card bg-ember text-sm font-medium text-bg disabled:opacity-40" onClick={() => apply((g) => upgradeHearth(g))}>
                      {home.homeLevel >= 3 ? (lang === "zh" ? "炉火已满级" : "Hearth fully restored") : `${lang === "zh" ? "升级家园" : "Restore hearth"} · ${homeUpgradeCost(home.homeLevel)}g`}
                    </button>
                  </div>
                )}
                {game.focus === "casino" && (
                  <div className="mt-3 space-y-3">
                    <div className="rounded-xl border border-amber-500/30 bg-gradient-to-br from-amber-950/70 via-stone-950 to-purple-950/60 p-3">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] tracking-[.24em] text-amber-200/70">NIGHT MARKET · CASE VAULT</span>
                        <span className="text-xs text-amber-100">{game.gold} G</span>
                      </div>
                      <div className={`my-4 flex h-24 items-center justify-center rounded-lg border border-amber-300/20 bg-black/30 ${caseOpening ? "case-shake" : ""}`}>
                        <div className={`text-5xl drop-shadow-[0_0_20px_rgba(251,191,36,.55)] ${caseOpening ? "animate-pulse" : ""}`}>{caseOpening ? "✦" : caseReveal ? "♛" : "▣"}</div>
                      </div>
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-amber-100">{lang === "zh" ? (caseReveal ? "奖励已揭晓 · 已加入口袋" : "密封战利品箱") : (caseReveal ? "REWARD REVEALED · ADDED TO BAG" : "SEALED LOOT CASE")}</span>
                        <span className="text-amber-300">{caseTier === 1 ? "I" : "II"}</span>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      {[1,2].map((tier) => <button key={tier} type="button" onClick={() => setCaseTier(tier)} className={`h-9 rounded-card border text-xs ${caseTier === tier ? "border-amber-300 bg-amber-900/40 text-amber-100" : "border-line bg-surface-2"}`}>{tier === 1 ? (lang === "zh" ? "标准箱 · 35G" : "Standard · 35G") : (lang === "zh" ? "精英箱 · 60G" : "Elite · 60G")}</button>)}
                    </div>
                    <button type="button" disabled={caseOpening || game.gold < (caseTier === 1 ? 35 : 60)} className="h-11 w-full rounded-card bg-ember font-semibold text-bg disabled:opacity-40" onClick={() => {
                      setCaseOpening(true); setCaseReveal(false);
                      apply((g) => openCrate(g, caseTier));
                      timers.current.push(window.setTimeout(() => { setCaseOpening(false); setCaseReveal(true); }, 1900));
                    }}>{caseOpening ? (lang === "zh" ? "正在开启…" : "OPENING…") : (lang === "zh" ? "开启箱子" : "OPEN CASE")}</button>
                    <div className="flex gap-2">
                      <button type="button" className="h-10 flex-1 rounded-card bg-surface-2 text-xs" onClick={() => apply((g) => wager(g, 20))}>{lang === "zh" ? "骰子押注 20G" : "Dice bet · 20G"}</button>
                      <button type="button" className="h-10 flex-1 rounded-card bg-surface-2 text-xs" onClick={() => apply((g) => claimFavor(g, "chest"))}>{lang === "zh" ? "购买金币恩惠" : "Buy gold favor"}</button>
                    </div>
                    <p className="text-[10px] text-muted">{lang === "zh" ? "开箱奖励会直接进入口袋；口袋满时自动折算金币。每次结果由真实掉落逻辑决定。" : "Rewards enter your bag. A full bag converts the drop to gold. Each reveal is tied to the actual loot roll."}</p>
                  </div>
                )}
                {game.focus === "kennel" && (
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    {PETS.filter(pet=>petVisible(home,pet.id)).map((pet,row)=>{
                      const info=home.companions[pet.id],active=home.pet===pet.id;
                      const level=petLevel(info?.xp??0),zh=lang==="zh";
                      return <button key={pet.id} type="button" disabled={active||(!info&&game.gold<pet.cost)}
                        className="rounded-xl border p-2 text-xs" style={{borderColor:active?petColors[row]:"#514756",background:active?"#352539":"#171520"}}
                        onClick={()=>{
                          const current=gameRef.current;if(!current||current.focus!=="kennel")return;
                          const next=adoptPet(current,pet.id);
                          gameRef.current=next;setGame(next);setHome(loadHome());
                        }}>
                        <span className="mx-auto block h-12 w-12" style={{backgroundImage:"url(/companions.webp)",backgroundSize:"600% 400%",backgroundPosition:(level===5?"60% ":"0% ")+row*100/3+"%"}}/>
                        <strong style={{color:petColors[row]}}>{zh?pet.zh:pet.en} · Lv.{level}</strong>
                        <span className="my-1 block text-muted">{zh?pet.zhEffect:pet.enEffect}</span>
                        {info&&<span className="block">{zh?"羁绊":"Bond"} {info.bond}/10 · {level===5?(zh?"已进化":"Evolved"):info.xp+"/40 XP"}</span>}
                        <span className="block text-amber-200">{active?(zh?"同行中":"Active"):info?(zh?"免费换回":"Switch free"):pet.cost?pet.cost+" G":(zh?"领养":"Adopt")}</span>
                      </button>;
                    })}
                    <p className="col-span-2 text-xs text-muted">{lang==="zh"?"击杀 +1 XP，首领 +5 XP。40 XP 进化。觉醒时伙伴攻击更快、伤害更高。":"Kills +1 XP, bosses +5 XP. Evolve at 40 XP. Awakening boosts companion speed and damage."}</p>
                    {!petVisible(home,"dragon")&&<p className="col-span-2 text-xs text-purple-200">{lang==="zh"?"神秘伙伴 · 累计击败 3 位首领，并与任一伙伴达到满羁绊。":"Mystery companion · Defeat 3 bosses and reach 10 bond with one pet."}</p>}
                  </div>
                )}
                <p className="mt-2 text-xs text-muted">{home.pet ? (lang === "zh" ? `当前伙伴会随你进入地牢。羁绊通过击败敌人提升。` : `Your companion joins each dive. Bond grows when you defeat foes.`) : lang === "zh" ? "还没有伙伴。" : "No companion yet."} {lang === "zh" ? `上一缕回声：${home.lastEcho}` : `Last echo: ${home.lastEcho}`}</p>
              </div>
            </div>
          </div>
        )}
        {game?.shopNear && !game.shopOpen && !game.focus && (
          <div className="pointer-events-none absolute inset-x-0 bottom-4 flex justify-center">
            <button
              type="button"
              className="pointer-events-auto h-12 rounded-card bg-ember px-5 font-medium text-bg"
              onClick={() => (stickRef.current.interact = true)}
            >
              {game.zone==="town"?(lang==="zh"?"进入商店（E）":"Enter shop (E)"):(lang==="zh"?"交易（E）":"Trade (E)")}
            </button>
          </div>
        )}
        {game?.shopOpen && p && (
          <div className="pointer-events-none absolute inset-x-0 bottom-0 flex justify-center p-4">
            <div className="pointer-events-auto w-full max-w-md max-h-[70vh] overflow-y-auto rounded-card border border-line bg-surface p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-display text-2xl leading-none">{copy.store}</p>
                  <p className="mt-1 text-sm text-muted">
                    {copy.hold} {game.gold} {copy.gold}.
                  </p>
                </div>
                <button type="button" className="h-10 rounded-card border border-line px-3 text-sm" onClick={() => apply(closeShop, 240)}>
                  {copy.leave}
                </button>
              </div>
              <ul className="mt-4 space-y-2">
                {game.offers.map((offer) => {
                  const poor = game.gold < offer.price;
                  return (
                    <li key={offer.id}>
                      <button
                        type="button"
                        disabled={poor}
                        className="flex h-12 w-full items-center justify-between rounded-card bg-surface-2 px-3 text-sm disabled:opacity-40"
                        onClick={() => apply((g) => buy(g, offer.id), 360)}
                      >
                        <span>{offerLabel(offer, lang)}</span>
                        <span className="text-muted">{offer.price}g</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
              <p className="mt-3 text-xs text-muted">{lang === "zh" ? "再按 E，或走远，都会关上。" : "Press E again, or walk away, to close."}</p>
            </div>
          </div>
        )}
        {game?.over && (
          <div className="absolute inset-0 flex items-center justify-center bg-bg/75 p-6">
            <div className="w-full max-w-sm rounded-card border border-line bg-surface p-6 text-center">
              <p className="font-display text-3xl">{copy.fall}</p>
              <p className="mt-2 text-sm text-muted">
                {p ? actorLabel(p, lang) : ""} {copy.onFloor} {game.floor}
                {lang === "zh" ? " 层。" : "."}
              </p>
              <p className="mt-3 text-sm">
                {copy.deepest} {game.best}
                {game.embersGained > 0 ? (lang === "zh" ? ` · 余烬 +${game.embersGained}` : ` · embers +${game.embersGained}`) : ""}
              </p>

              <button type="button" onClick={() => begin(klass)} className="mt-5 h-12 w-full rounded-card bg-ember font-medium text-bg">
                {copy.again}
              </button>
              <button
                type="button"
                onClick={returnTitle}
                className="mt-2 h-12 w-full rounded-card border border-line bg-surface-2 font-medium text-fg"
              >
                {copy.another}
              </button>
            </div>
          </div>
        )}
      </div>

      {started&&game&&p&&!game.over&&<>
        <nav className="hud-nav">
          <button onClick={()=>showPanel("pack")}>{zh?"装备":"Gear"} <kbd>Tab</kbd></button>
          <button onClick={()=>showPanel("pause")}>{zh?"菜单":"Menu"} <kbd>Esc</kbd></button>
        </nav>
        {!game.focus&&!game.shopOpen&&!game.rest&&!game.talking&&!game.fork&&<div className="touch-controls">
        <div className="flex items-center gap-3 lg:hidden">
          <div
            className="stick relative h-28 w-28 touch-none rounded-full bg-surface-2"
            onPointerDown={(e) => {
              (e.currentTarget as HTMLDivElement).setPointerCapture(e.pointerId);
              stickRef.current.pointer = true;
            }}
            onPointerMove={(e) => {
              if (!stickRef.current.pointer) return;
              const rect = e.currentTarget.getBoundingClientRect();
              const x = (e.clientX - rect.left - rect.width / 2) / (rect.width / 2);
              const y = (e.clientY - rect.top - rect.height / 2) / (rect.height / 2);
              const len = Math.hypot(x, y) || 1;
              const cap = Math.min(1, len);
              stickRef.current.x = (x / len) * cap;
              stickRef.current.y = (y / len) * cap;
            }}
            onPointerUp={() => {
              stickRef.current.pointer = false;
              stickRef.current.x = 0;
              stickRef.current.y = 0;
            }}
            onPointerCancel={() => {
              stickRef.current.pointer = false;
              stickRef.current.x = 0;
              stickRef.current.y = 0;
            }}
          />
          <button type="button" className="btn-ember h-14 flex-1 rounded-card bg-ember font-medium text-bg" onClick={() => (stickRef.current.dodge = true)}>
            {lang === "zh" ? "闪避" : "Dodge"}
          </button>
        </div>

          {!game.trial&&<div className="touch-actions">
            <button onClick={()=>stickRef.current.interact=true}>{zh?"互动":"Use"}</button>
            {p.skills.map((skill,i)=><button key={skill} onClick={()=>cast(skill)}>{i+1} · {skillName(skill,lang)}</button>)}
            {["hajimi","fatfish"].includes(p.classId)&&<button onClick={()=>stickRef.current.toggleMode=true}>{zh?"切换形态":"Shift"}</button>}
          </div>}
        </div>}
      </>}
      <dialog className="folio" ref={overlay} data-panel={panel} aria-label={panel==="pack"?(zh?"装备":"Equipment"):(zh?"暂停":"Paused")}
        onClose={()=>{setDragging(false);setBag(null)}}>
        {game&&p&&<>
          <div className="folio-head">
            <h2>{panel==="pack"?(zh?"角色与背包":"Character & inventory"):(zh?"游戏暂停":"Paused")}</h2>
            <button onClick={()=>overlay.current?.close()}>{zh?"关闭":"Close"} ×</button>
          </div>
          {panel==="pause"?<div className="pause-body">
            <button className="gilt" onClick={()=>overlay.current?.close()}>{zh?"继续游戏":"Resume"}</button>
            <div className="flex items-center justify-between"><span>{zh?"语言":"Language"}</span><LangSwitch lang={lang} onPick={pickLang}/></div>
        <div className="flex gap-2 text-xs">
          {(["sound","shake","fullFx"] as const).map(key => (
            <button type="button" key={key} aria-pressed={settings[key]} onClick={()=>toggleFeedback(key)}
              className="flex-1 rounded border border-line px-2 py-2 text-fg">
              {key==="fullFx"?(lang==="zh"?"完整特效":"Full FX"):key==="sound" ? (lang==="zh"?"打击音":"Hit sounds") : (lang==="zh"?"震屏":"Shake")}
              {" · "}{settings[key] ? (lang==="zh"?"开":"On") : (lang==="zh"?"关":"Off")}
            </button>
          ))}
        </div>

            <details><summary>{zh?"游戏教学":"How to play"}</summary>
              <p>{zh?"WASD 或方向键移动，靠近敌人自动攻击。E 互动，空格闪避，1 / 2 施放技能，Q / R 使用道具，V 切换特殊形态。":"Move with WASD or arrows. Attack automatically in range. E interacts, Space dodges, 1 / 2 cast skills, Q / R use items, V changes special forms."}</p>
              <p>{zh?"Tab 打开背包，拖装备到角色身上。红条为生命，蓝条为法力，体力消耗时出现橙条。到炉火小屋供奉雕像可永久强化。":"Tab opens your pack. Drag gear onto the hero. Red shows life, blue shows mana and amber appears as stamina drains. Offer embers at the hearth shrine for permanent upgrades."}</p>
        {game?.zone==="dungeon"&&p&&<p className="text-xs" style={{color:awakenings[p.classId][4]}}>
          {lang==="zh"?"普攻、施法、完美闪避蓄能。满 100 按 F 或点击能量条，觉醒 6 秒。":"Charge with basic hits, casts and perfect dodges. At 100, press F or tap the gauge for 6s. "}
          {awakenings[p.classId][lang==="zh"?2:3]}
          <span className="block">{lang==="zh"?"觉醒期间再按 F 一次 · ":"Press F again while awake · "}{ultimateName(game,p)} · {ultimates[p.classId][lang==="zh"?2:3]}</span>
          {game.evolution&&<span>{ultimates[p.classId][(game.evolution==="power"?4:6)+(lang==="zh"?0:1)]}</span>}
          {game.mastery==="burst"?(lang==="zh"?" · 爆发":" · Burst"):game.mastery==="tempo"?(lang==="zh"?" · 循环":" · Cycle"):""}
          {game.evolution==="power"?(lang==="zh"?" · 强袭":" · Power"):game.evolution==="flow"?(lang==="zh"?" · 回流":" · Flow"):""}
        </p>}
        {game?.zone==="dungeon" && <p className="text-xs text-muted">
          {lang==="zh"?"连续普攻命中填满角色下方的连击条，触发重击。受击会中断连招。闪避起步时避开攻击可触发慢动作。":"Land consecutive basic hits to fill the finisher bar. Taking a hit breaks the chain. Dodge just before impact for slow motion."}
        </p>}
        <p className="text-xs text-muted">
          {game?.zone === "town"
            ? lang === "zh"
              ? "房屋床边可以回血。商人在东屋。南边楼梯进入地牢。"
              : "The west hearth heals. The merchant is in the east house. South stairs enter the dungeon."
            : lang === "zh"
              ? `已坚持 ${Math.floor(game?.clock ?? 0)} 秒。红色箭头提示敌人，金色标记预告增援。每五波可撤离。`
              : `Endured ${Math.floor(game?.clock ?? 0)}s. Red arrows track foes. Gold marks reinforcements. Extract every five waves.`}
        </p>

            </details>
        <button type="button" className="rounded border border-amber-200/30 px-2 py-1 text-xs text-amber-100" onClick={()=>openBook()}>{lang==="zh"?"祝福图鉴":"Codex"} [B]</button>

            <details><summary>{zh?"冒险记录":"Adventure log"}</summary>
        <div className="min-h-16">
          <p className="text-xs uppercase tracking-wide text-muted">{copy.log}</p>
          <ul className="mt-1 space-y-1 text-sm leading-snug">
            {(game?.messages ?? [copy.idle]).map((m, i) => (
              <li key={`${i}-${m}`} className={i === 0 ? "text-fg" : "text-muted"}>
                {m}
              </li>
            ))}
          </ul>
        </div>

            </details>
            {game.trial&&<button onClick={()=>{overlay.current?.close();exitStar.current=true}}>{zh?"退出试炼回港":"Leave trial"}</button>}
            <button className="leave-run" onClick={returnTitle}>{zh?"保存并返回主界面":"Save and return to title"}</button>
            <small>{zh?"继续时将带着当前装备和背包回到城镇，不保留战斗位置。":"Continue in town with your gear and inventory. Combat position is not saved."}</small>
            {saveFailed&&<p role="alert">{zh?"保存失败，请检查浏览器存储空间后重试。":"Save failed. Check browser storage and retry."}</p>}
          </div>:<div className="loadout">
            <section className={dragging?"paperdoll highlight":"paperdoll"}
              onDragOver={e=>{if(dragging){e.preventDefault();e.dataTransfer.dropEffect="move"}}}
              onDrop={e=>{
                e.preventDefault();setDragging(false);
                const raw=e.dataTransfer.getData("application/x-rogue-slot");
                if(!dragging||!/^\d+$/.test(raw))return;
                apply(g=>equipFromBag(g,Number(raw)));setBag(null);
              }}>
              <div className="effigy"><HeroPortrait id={p.classId}/><strong>{className(p.classId,lang)}</strong></div>
            {game?.pet&&<p className="text-xs text-amber-200">{PETS.find(a=>a.id===game.pet)?.[lang==="zh"?"zh":"en"]} · Lv.{petLevel(game.petXp??0)} · {lang==="zh"?"羁绊":"Bond"} {game.petBond??0}/10 {game.awake?(lang==="zh"?"✦ 共鸣":"✦ Linked"):""}</p>}
            <Bar label={copy.life} value={p.hp} max={p.maxHp} tone="blood" />
            <Bar label={copy.stamina} value={p.stamina} max={p.maxStamina} tone="ember" />
            <Bar label={copy.manaBar} value={p.mana} max={p.maxMana} tone="fg" />
            <p className="text-xs text-muted">
              {copy.atk} {power(p)} · {copy.armor} {guardOf(p)} · {game?.gold ?? 0} {copy.gold} · {lang === "zh" ? "余烬" : "embers"} {meta.embers} · {game?.zone === "town" ? (lang === "zh" ? "城镇" : "Town") : lang === "zh" ? `第 ${game?.wave ?? 1} 波` : `wave ${game?.wave ?? 1}`}
            </p>
                <div className="mt-1 grid gap-1">
                  <div className="flex items-center gap-2"><WeaponBadge weapon={p.weapon}/><p className="text-xs text-muted">{lang === "zh" ? `武器 ${weaponLabel(p.weapon, lang)}` : `Weapon ${weaponLabel(p.weapon, lang)}`}</p></div>
                  <p className="text-xs text-teal-200">{weaponTraits(p.weapon,lang)}</p>
                  <button type="button" className="h-10 rounded-card bg-surface-2 px-2 text-left text-xs" onClick={() => apply((g) => unequip(g, "armor"))}>
                    {p.armor&&<GearIcon cell={8+(p.armor.origin??0)} color={gearColors[p.armor.rarity]} size={26}/>} {lang === "zh" ? "护具" : "Armor"} {p.armor ? (lang === "zh" ? p.armor.nameZh : p.armor.nameEn) : lang === "zh" ? "空" : "empty"}
                  </button>
                  <button type="button" className="h-10 rounded-card bg-surface-2 px-2 text-left text-xs" onClick={() => apply((g) => unequip(g, "charm"))}>
                    {p.charm&&<GearIcon cell={15} color={gearColors[p.charm.rarity]} size={26}/>} {lang === "zh" ? "饰品" : "Charm"} {p.charm ? (lang === "zh" ? p.charm.nameZh : p.charm.nameEn) : lang === "zh" ? "空" : "empty"}
                  </button>
                </div>
              {activeSet(p)>=0&&<p className="mt-2 text-xs text-amber-200">{setText(activeSet(p),lang)}</p>}

            </section>
            <section className="pack-side">
              <p>{zh?"把装备拖到左侧角色，或点击物品查看操作。":"Drag gear onto your hero or select an item for actions."}</p>
            <div>
              <p className="text-xs uppercase tracking-wide text-muted">{lang === "zh" ? "背包" : "Backpack"}</p>
              <div className="mt-1 grid grid-cols-4 gap-1">
                {game?.pocket.map((it, index) => (
                  <button
                    draggable={!!it&&["weapon","armor","charm"].includes(it.kind)}
                    onDragStart={e=>{
                      e.dataTransfer.effectAllowed="move";
                      e.dataTransfer.setData("application/x-rogue-slot",String(index));
                      setDragging(true);
                    }}
                    onDragEnd={()=>setDragging(false)}
                    key={it?.id ?? `empty-${index}`}
                    type="button"
                    aria-pressed={bag===index} onClick={() => setBag(bag === index ? null : index)}
                    className={`slot min-h-12 break-words rounded-card px-1 py-1 text-left text-[10px] leading-tight ${bag === index ? "is-on bg-ember text-bg" : "bg-surface-2 text-fg"}`}
                  >
                    {it&&["weapon","armor","charm"].includes(it.kind)&&<span className="mb-1 flex justify-center"><ItemIcon it={it}/></span>}
                    {it ? itemLabel(it, lang) : ""}
                  </button>
                ))}
              </div>
              {selected&&compareGear(p,selected,lang)&&<div className="mt-2 rounded-lg border border-teal-300/30 p-2 text-xs">
                <div className="flex items-center gap-2"><ItemIcon it={selected}/><span>{lang==="zh"?"换装后变化":"On equip"} · {itemLabel(selected,lang)}</span></div>
                <p className="mt-1 text-teal-200">{compareGear(p,selected,lang)}</p>
                {selected.kind==="weapon"&&<p className="mt-1 text-muted">{lang==="zh"?"当前 ":"Now "}{weaponLabel(p.weapon,lang)} · {weaponTraits(p.weapon,lang)}</p>}
              </div>}
              {bag != null && game?.pocket[bag] && (
                <div className="mt-2 grid grid-cols-2 gap-1">
                  <button type="button" className="h-10 rounded-card bg-surface-2 text-xs" onClick={() => apply((g) => usePocket(g, bag))}>
                    {selected?.kind==="sealed"&&selected.relic?(lang==="zh"?"开武器":"Open weapon"):game.pocket[bag]?.kind === "weapon" || game.pocket[bag]?.kind === "armor" || game.pocket[bag]?.kind === "charm" ? (lang === "zh" ? "装备" : "Equip") : lang === "zh" ? "使用" : "Use"}
                  </button>
                  {selected?.kind==="sealed"&&selected.relic&&<button type="button" className="h-10 rounded-card bg-surface-2 text-xs" onClick={()=>apply(g=>usePocket(g,bag,"armor"))}>{lang==="zh"?"开护甲":"Open armor"}</button>}
                  {(game.pocket[bag]?.kind === "potion" || game.pocket[bag]?.kind === "tonic") && (
                    <button type="button" className="h-10 rounded-card bg-surface-2 text-xs" onClick={() => apply((g) => setQuick(g, bag, 0))}>
                      {lang === "zh" ? "放上 Q" : "Set Q"}
                    </button>
                  )}
                  {game.zone === "town" && (
                    <button
                      type="button"
                      className="h-10 rounded-card bg-surface-2 text-xs"
                      onClick={() => {
                        apply((g) => storePocket(g, bag));
                        setChest(loadChest());
                      }}
                    >
                      {lang === "zh" ? "放进箱子" : "Store"}
                    </button>
                  )}
                  <button type="button" className="h-10 rounded-card bg-surface-2 text-xs" onClick={() => apply((g) => dropPocket(g, bag))}>
                    {lang === "zh" ? "丢掉" : "Drop"}
                  </button>
                  {game.pocket[bag]?.kind === "fish" && game.zone === "town" && (
                    <button type="button" className="h-10 rounded-card bg-surface-2 text-xs" onClick={() => apply((g) => sellPocket(g, bag))}>
                      {lang === "zh" ? "卖掉" : "Sell"}
                    </button>
                  )}
                  {game.pocket[bag]?.kind === "fish" && game.focus === "hearth" && (
                    <button type="button" className="h-10 rounded-card bg-surface-2 text-xs" onClick={() => apply((g) => cookPocket(g, bag))}>
                      {lang === "zh" ? "煎" : "Fry"}
                    </button>
                  )}
                </div>
              )}
            </div>
            {game?.zone === "town" && (
              <div>
                <p className="text-xs uppercase tracking-wide text-muted">{lang === "zh" ? "家里的箱子" : "Home chest"}</p>
                <div className="mt-1 grid grid-cols-4 gap-1">
                  {chest.map((it, index) => (
                    <button
                      key={it?.id ?? `chest-${index}`}
                      type="button"
                      className="h-12 rounded-card bg-surface-2 px-1 text-left text-[10px] leading-tight text-fg"
                      onClick={() => {
                        if (!it) return;
                        apply((g) => takeChest(g, index));
                        setChest(loadChest());
                      }}
                    >
                      {it ? itemLabel(it, lang) : ""}
                    </button>
                  ))}
                </div>
              </div>
            )}
              <GearBook lang={lang}/>
            {game?.zone === "dungeon" && (
              <div className="grid grid-cols-2 gap-2">
                {([0, 1] as const).map((slot) => {
                  const index = game.quick[slot];
                  const it = index != null ? game.pocket[index] : null;
                  return (
                    <button
                      key={slot}
                      type="button"
                      disabled={!it}
                      className="h-12 rounded-card bg-ember/20 px-2 text-left text-xs disabled:opacity-40"
                      onClick={() => index != null && apply((g) => usePocket(g, index))}
                    >
                      <span className="block text-sm text-fg">{slot === 0 ? "Q" : "R"}</span>
                      <span className="text-muted">{it ? itemLabel(it, lang) : lang === "zh" ? "空" : "empty"}</span>
                    </button>
                  );
                })}
              </div>
            )}

              <details><summary>{zh?"技能与消耗":"Skill costs"}</summary>
                {p.skills.map((skill,i)=><p key={skill}>{i+1} · {skillName(skill,lang)}　{SKILL_INFO[skill].cost} {SKILL_INFO[skill].pool==="mana"?copy.mana:copy.stam}</p>)}
              </details>
              {p.classId==="fatfish"&&<p>V · {game.fatfishMode==="ranged"?(zh?"远程":"Ranged"):(zh?"近战":"Melee")}</p>}
              {p.classId==="hajimi"&&<p>V · {game.starMode?(zh?"彗星":"Comet"):(zh?"星爪":"Star claw")}</p>}
              <p aria-live="polite">{game.messages[0]}</p>
            </section>
          </div>}
        </>}
      </dialog>
      <style>{`.expedition,.expedition>.stage{width:100%;height:100dvh;min-height:0;overflow:hidden}
.expedition{position:relative;display:block;--gold:#efcb8a;--rim:1px solid #e4bb783b}
.expedition>.stage>canvas{display:block}
.haven{position:absolute;inset:0;display:flex;overflow:auto;padding:84px 5vw 44px;isolation:isolate;background:#101223;color:#faebce}
.haven:before,.haven:after{content:"";position:fixed;inset:0;z-index:-1;pointer-events:none}
.haven:before{background:url(/spring-harbor.webp) center/cover;filter:saturate(.72) brightness(.85)}
.haven:after{background:linear-gradient(90deg,#080918f5,#0c1020cc 32%,#16122629 80%),linear-gradient(0deg,#080912e0,transparent 55%,#0809137a)}
.haven-tools,.hud-nav{position:absolute;right:3vw;top:22px;display:flex;align-items:center;gap:14px;font-size:13px}
.haven-tools>button,.hud-nav button,.folio-head button,.pause-body>button:not(.gilt),.pause-body summary,.pack-side summary{background:#121321e8;color:#eedbb9;padding:9px 14px;border:var(--rim);border-radius:7px;cursor:pointer}
.landing{margin:auto 0 auto 5vw;text-align:center;width:min(39vw,540px);text-shadow:0 3px 12px #080814}
.kicker{font:600 12px Georgia,serif;letter-spacing:.3em;color:var(--gold)}
.wordmark{font:normal min(9.7vw,132px)/1.17 Georgia,serif;letter-spacing:-.05em;color:#fff0c6;text-shadow:0 2px #9d653f,0 6px 24px #070411;cursor:pointer}
.filigree{display:flex;align-items:center;justify-content:center;gap:14px;margin:12px auto 38px;color:var(--gold);font-size:12px}
.filigree:before,.filigree:after{content:"";height:1px;width:35%;background:linear-gradient(90deg,transparent,#efd496)}
.filigree:after{transform:rotate(180deg)}
.landing-actions{display:grid;gap:12px;max-width:290px;margin:auto}
.landing-actions button,.expedition button.gilt{background:#101321de;color:#fae4b6;border:1px solid #ecca8977;border-radius:7px;min-height:50px;font-size:16px;letter-spacing:.09em;cursor:pointer}
.expedition button.gilt{background:linear-gradient(#ffdf9e,#dca057);color:#291a14;font-weight:bold;text-shadow:none;box-shadow:inset 0 0 0 3px #6b401832,0 5px 23px #0a061555}
.expedition button:enabled:hover{filter:brightness(1.18);border-color:#ebc884}
.roster,.folio{margin:auto;border:1px solid #b596636b;background:linear-gradient(125deg,#232339,#10121f 68%);border-radius:18px;color:#f7e6c6;box-shadow:0 22px 90px #05020ad6}
.roster{display:grid;width:min(930px,100%);grid-template-columns:36% 1fr;overflow:hidden;flex-shrink:0}
.effigy{display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;background:radial-gradient(ellipse at center,#b0784038,transparent 68%),#131422;padding:22px}
.effigy canvas.title-character-art{position:static;width:min(100%,238px);height:auto;transform:none;filter:drop-shadow(0 5px 14px #eba6464d)}
.choices{padding:26px;display:grid;gap:16px}
.choices>button:first-child{text-align:left;font-size:13px;color:var(--gold)}
.roster h2,.folio h2{font:600 25px Georgia,serif}
.roster p,.pause-body small,.pack-side>p,.shrine small{font-size:13px;color:#c4b9aa;line-height:1.7}
.portraits{display:grid;grid-template-columns:repeat(3,1fr);gap:9px}
.portrait{display:grid;justify-items:center;align-content:center;min-height:112px;border:var(--rim);border-radius:10px;background:#0e101c}
.portrait.is-selected,.highlight{border-color:var(--gold);box-shadow:inset 0 0 24px #efad4030;outline:1px solid var(--gold)}
.portrait .class-portrait-badge{width:64px;height:64px}
.hud-nav{z-index:45;top:10px;left:50%;right:auto;transform:translateX(-50%);gap:5px;white-space:nowrap}
.hud-nav button{font-size:12px;padding:7px 11px;background:#10121cda}
.hud-nav kbd{color:var(--gold);margin-left:3px}
.folio{padding:0;width:min(94vw,900px);max-height:90dvh;overflow:auto;color-scheme:dark;--muted:#c6b9ac;--surface-2:#282637;--line:#e5c89233}
.folio[data-panel=pause]{width:min(94vw,440px)}
.folio::backdrop{background:#030411ae;backdrop-filter:blur(5px)}
.folio-head{display:flex;align-items:center;justify-content:space-between;padding:14px 20px;background:#191a2b;border-bottom:var(--rim);position:sticky;top:0;z-index:2}
.folio-head h2{font-size:20px}
.folio-head button{font-size:13px}
.pause-body,.paperdoll,.pack-side{display:flex;flex-direction:column;gap:12px;padding:20px;font-size:14px}
.pause-body details p,.pack-side details p{margin:10px 0;line-height:1.65}
.pause-body button.leave-run{color:#ffba98;border-color:#ef966b69}
.loadout{display:grid;grid-template-columns:38% 1fr}
.paperdoll{background:#0b0d1866;border-right:var(--rim);gap:8px}
.paperdoll .effigy{padding:5px;border-radius:10px}
.paperdoll .effigy canvas.title-character-art{width:142px}
.pack-side .slot,.pack-side button,.paperdoll button{border:var(--rim);background:#242437;height:auto;min-height:40px}
.pack-side .slot{min-height:68px;text-align:center;font-size:12px}
.pack-side .slot[draggable=true]{cursor:grab;background:linear-gradient(#343147,#1c1a2b)}
.pack-side .slot:focus{outline:1px solid var(--gold)}
.shrine{background:radial-gradient(circle at 10% 20%,#78401f60,transparent 55%),#1d1723;padding:10px;border:var(--rim);border-radius:10px}
.shrine summary{display:flex;align-items:center;gap:12px;color:var(--gold);cursor:pointer}
.shrine small{display:block}
.shrine summary span:last-child{margin-left:auto}
.touch-controls{display:none}
@media(max-width:1023px),(pointer:coarse){
.touch-controls{display:flex;align-items:end;justify-content:space-between;position:absolute;inset:auto 10px 56px;pointer-events:none;gap:10px}
.touch-controls>div{display:flex;pointer-events:auto}
.touch-controls .stick{width:84px;height:84px;background:radial-gradient(#edc79388 18%,#1615277a 20%);border:var(--rim)}
.touch-controls button{padding:8px;font-size:12px;border-radius:8px;background:#141325cc;border:var(--rim);color:#fff1d0}
.touch-actions{gap:4px;max-width:52%;justify-content:end;flex-wrap:wrap}
}
@media(max-width:740px){
.haven{padding:70px 12px 24px}
.haven:after{background:linear-gradient(#08091875,#080918ab 40%,#080918ec)}
.landing{width:100%;margin:auto}
.wordmark{font-size:20vw}
.roster{display:block}
.roster .effigy{padding:10px}
.roster .effigy canvas.title-character-art{width:100px}
.choices{padding:15px;gap:10px}
.portrait{min-height:92px}
.portrait .class-portrait-badge{width:44px;height:44px}
.loadout{grid-template-columns:42% 58%}
.paperdoll,.pack-side{padding:9px;min-width:0;overflow-wrap:anywhere}
.pack-side .grid-cols-4{grid-template-columns:repeat(2,minmax(0,1fr))}
.paperdoll .effigy canvas.title-character-art{width:90px}
.hud-nav{top:auto;bottom:7px;left:auto;right:6px;transform:none}
.hud-nav kbd{display:none}
.expedition:has(.touch-controls) .hud-nav{bottom:6px}
.expedition:has(.stage .pointer-events-auto) .hud-nav{top:6px;bottom:auto;right:6px}
}
.portrait .class-portrait-badge{display:block;background-repeat:no-repeat;background-size:300% 200%;border-radius:50%;border:1px solid #dbb07580}
.pack-side button.ring-1,.pack-side button[aria-pressed=true]{outline:1px solid var(--gold)}
@media(max-width:740px){.expedition:has(.stage .z-40) .hud-nav{top:6px;bottom:auto}}
`}</style>
    </div>
  );
}
