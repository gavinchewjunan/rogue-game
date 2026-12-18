import { readSlot, writeSlot } from "./storage";
import { petLevel, petVisible, harvestPlot, homeUpgradeCost, loadHome, PETS, placeAt, plantPlot, recordKill, rememberEcho, setFavor, setPet, takeFavor, upgradeHome, waterPlot, type Favor, type PetId, type PlaceId } from "./home";

export const MAP_W = 34;
export const MAP_H = 22;

export type Tile = 0 | 1 | 2;
export type ClassId = "knight" | "archer" | "wizard" | "assassin" | "cleric" | "berserker" | "fatfish" | "hajimi";
export type Rarity = "common" | "uncommon" | "rare" | "epic" | "legend";
export type SkillId = "cleave" | "volley" | "bolt" | "shadowstep" | "mend" | "smite" | "rage";
export type StatusId = "bleed" | "slow" | "shock" | "exposed" | "ward" | "marked" | "stun";
export type Rank = "normal" | "elite" | "boss" | "elite-boss";
export type FoeAffix = "swift" | "bulwark" | "siphon" | "volatile" | "split" | "rage";
export type FoeKind = "rat" | "spider" | "skeleton" | "goblin" | "cultist" | "orc" | "wraith" | "brute" | "champion";
export type Kind = "player" | FoeKind | "potion" | "chest" | "merchant";
export type Lang = "en" | "zh";

export type Weapon = { sovereign?:boolean; level?:number; rune?:number; name: string; rarity: Rarity; bonus: number; classId: ClassId };
export type Armor = { origin?:number; nameZh: string; nameEn: string; rarity: Rarity; bonus: number };
export type Charm = { nameZh: string; nameEn: string; rarity: Rarity; bonus: number; stat: "hp" | "stamina" | "mana" };

type ImpactCue="counter"|"break"|"execute";
export type Actor = { cacheRoll?:number;
  riposteUntil?:number;pressure?:number;brokenUntil?:number;braceUntil?:number;recoilUntil?:number;
  burnAt?:number; burnTicks?:number;
  flashUntil?: number;
  intent?:{mode:"rush"|"shot";angle:number;delay:number;remaining:number;length:number};
  cycle?:number; phase?:number;
  plan?:{kind:"heal"|"burst"|"ring";angles:number[]};
  attackUntil?:number; striding?:boolean;
  id: number;
  kind: Kind;
  name: string;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  atk: number;
  def: number;
  xp: number;
  alive: boolean;
  rank: Rank;
  classId: ClassId;
  stamina: number;
  maxStamina: number;
  mana: number;
  maxMana: number;
  weapon: Weapon;
  armor: Armor | null;
  charm: Charm | null;
  skills: SkillId[];
  statuses: { id: StatusId; turns: number }[];
  affix?: FoeAffix;
};

export type Item =
  | { id: string; kind: "potion"; heal: number }
  | { id: string; kind: "tonic" }
  | { id: string; kind: "weapon"; weapon: Weapon }
  | { id: string; kind: "armor"; armor: Armor }
  | { id: string; kind: "charm"; charm: Charm }
  | { id: string; kind: "book"; skill: SkillId }
  | { id: string; kind: "fish"; weight?:number; nameZh: string; nameEn: string; heal: number; price: number }
  | { id: string; kind: "sealed"; cacheRoll?:number; relic?:boolean; tier: number };

export type Shot = { sourceId?:number; sigil?:number; x: number; y: number; vx: number; vy: number; life: number; dmg: number };
export type BasinShot = { counterTarget?:number; basic?: boolean; x: number; y: number; vx: number; vy: number; age: number; phase: "outbound" | "returning"; bonus: number; splash: number; stun: number };
export type BasinImpact = { x: number; y: number; life: number; maxLife: number };
export type Hazard = { sourceId?:number; fractured?:boolean; sigil?:number; delay?:number; x: number; y: number; r: number; kind: "seep" | "vent"; life: number; arm: number; tick: number };

export const POCKET_MAX = 8;
export const CHEST_MAX = 16;

export type Offer =
  | { id: string; kind: "potion"; price: number; name: string }
  | { id: string; kind: "tonic"; price: number; name: string }
  | { id: string; kind: "weapon"; price: number; name: string; weapon: Weapon }
  | { id: string; kind: "book"; price: number; name: string; skill: SkillId };

export const blessings=[
 ["锋刃","Edge","攻击伤害 +2","Deal 2 more damage"],
 ["疾风","Gale","普攻间隔缩短 12%","12% shorter attack interval"],
 ["血契","Pact","每击杀回复 2 生命","Heal 2 HP per kill"],
 ["狩猎","Hunt","对首领伤害 +35%","35% more boss damage"],
 ["星火","Spark","暴击率 +12%","12% more critical chance"],
 ["坚守","Resolve","受到的攻击伤害降低 2，最低 1","Take 2 less attack damage, minimum 1"],
 ["余烬","Embers","普攻命中后点燃目标，2 秒内再受 4 点伤害","Basic hits burn for 4 damage over 2s"],
 ["霜痕","Rime","普攻使目标减速 0.6 秒","Basic hits slow for 0.6s"],
 ["电弧","Arc","普攻向附近另一名敌人传导 3 点伤害","Basic hits arc to a nearby foe for 3"],
 ["血潮","Blood Tide","生命低于一半时造成额外 35% 伤害","Deal 35% more damage below half HP"],
 ["夜行","Nightfall","闪避后 1 秒内普攻额外造成 5 点伤害","Basic hits deal +5 for 1s after dodging"],
 ["晨光","Dawn","每次进入新一波恢复 4 生命","Restore 4 HP at the start of each wave"],
 ["火葬","Pyre","重击对目标附近最多 4 名其他敌人造成 9 点伤害","Finishers blast up to 4 nearby foes for 9"],
 ["极寒","Deep Freeze","重击冻结附近非首领敌人 1.2 秒","Finishers freeze nearby non-bosses for 1.2s"],
 ["天雷","Thunderhead","每第 5 次普攻命中追加 18 点伤害","Every fifth basic hit deals +18"],
 ["赤月","Red Moon","重击恢复 4 生命","Finishers restore 4 HP"],
 ["时隙","Time Rift","完美闪避慢动作延长至 0.65 秒并刷新普攻","Perfect dodges slow time for 0.65s and reset basic attacks"],
 ["圣钟","Sanctuary","完美闪避恢复 5 生命及 4 法力","Perfect dodges restore 5 HP and 4 mana"],
 ["焚心","Overheat","攻击伤害 +50%，直接受到的伤害 +3","Deal 50% more attack damage, take +3 per direct hit"],
 ["寒锁","Icebound","直接受伤 −4，闪避冷却延长 45%","Take 4 less direct damage, dodge cooldown +45%"],
 ["过载","Overload","普攻间隔缩短 30%，闪避多消耗 2 体力","Attack interval −30%, dodges cost 2 more stamina"],
 ["血债","Blood Debt","击杀恢复 5 生命，精英与首领的近战攻击额外造成 5 点伤害","Heal 5 per kill, elite and boss melee hits deal +5"],
 ["盲赌","Blind Bet","暴击率 +35%，非暴击攻击伤害 −30%","Crit chance +35%, noncritical attack damage −30%"],
 ["苦修","Penance","击杀金币翻倍，直接受到的伤害 +2","Double kill gold, take +2 per direct hit"],
 ["炽刃", "Brand", "普攻对满血目标额外造成 5 点伤害", "Basic hits deal +5 to full-health foes"],
 ["薄冰", "Thin Ice", "首次命中满血目标时减速 1.5 秒", "Opening basic hits slow for 1.5s"],
 ["静电", "Static", "重击使敌人感电 2 秒", "Finishers shock for 2s"],
 ["猎食", "Predator", "攻击生命低于 30% 的敌人时伤害 +18%", "Deal +18% below 30% enemy HP"],
 ["轻步", "Lightfoot", "闪避冷却缩短 12%", "Dodge cooldown −12%"],
 ["泉涌", "Wellspring", "每秒额外恢复 1 法力", "Regenerate 1 extra mana/s"],
 ["燃芯", "Kindling", "每次燃烧伤害 +2，重击也可点燃", "Burn ticks deal +2 and finishers ignite"],
 ["雪幕", "Snow Veil", "弹幕伤害 −2", "Take 2 less projectile damage"],
 ["充能", "Charge", "击杀回复 2 体力", "Kills restore 2 stamina"],
 ["血印", "Sanguine", "重击使敌人流血 2.2 秒", "Finishers bleed foes for 2.2s"],
 ["余影", "Afterimage", "完美闪避窗口延长 40 毫秒", "Perfect dodge window +40ms"],
 ["净土", "Cleanse", "地面陷阱伤害 −3", "Take 3 less hazard damage"],
 ["焦痕", "Scorch", "重击使敌人破甲 2 秒", "Finishers expose armor for 2s"],
 ["冬眠", "Hibernate", "新一波开始时恢复 5 体力", "Recover 5 stamina each wave"],
 ["奔雷", "Surge", "每秒额外恢复 0.8 体力", "Regenerate 0.8 extra stamina/s"],
 ["汲取", "Drain", "击杀恢复 3 法力", "Kills restore 3 mana"],
 ["背袭", "Ambush", "闪避后 1 秒内暴击率 +18%", "Gain 18% crit chance for 1s after dodging"],
 ["祷词", "Prayer", "每次重击恢复 3 法力", "Finishers restore 3 mana"],
 ["烈斩", "Flare", "重击额外造成 4 点伤害", "Finishers deal +4"],
 ["冻甲", "Frostmail", "近战受伤 −2", "Take 2 less melee damage"],
 ["疾驰", "Rush", "普攻间隔缩短 8%", "Basic attack interval −8%"],
 ["绝境", "Defiance", "生命低于三成时直接受伤 −3", "Take 3 less direct damage below 30% HP"],
 ["藏锋", "Poise", "连击保留时间延长 0.6 秒", "Keep combos for 0.6s longer"],
 ["星佑", "Solace", "完美闪避恢复 2 生命", "Perfect dodges restore 2 HP"],
 ["熔核", "Magma", "重击引爆燃烧，追加 14 点伤害并熄灭火焰", "Finishers consume burn for +14"],
 ["冰棺", "Ice Tomb", "重击冻结非首领 0.8 秒，对首领追加 8 点伤害", "Finishers freeze for 0.8s or deal +8 to bosses"],
 ["风暴链", "Storm Chain", "普攻向附近至多两名其他敌人各传导 4 点伤害，已有电弧时为 2", "Basic attacks arc for 4 to up to two nearby foes (2 with Arc)"],
 ["血誓", "Blood Oath", "半血以下重击恢复 6 生命", "Finishers heal 6 below half HP"],
 ["无踪", "Vanish", "完美闪避后 1 秒内普攻必定暴击", "Guaranteed basic crits for 1s after a perfect dodge"],
 ["庇护", "Aegis", "每波首次直接受伤减少 8，最低 1", "Reduce first direct hit each wave by 8, minimum 1"],
 ["火雨", "Fire Rain", "每第 4 次普攻命中点燃附近最多 4 名其他敌人", "Every fourth basic hit ignites up to 4 nearby foes"],
 ["碎冰", "Shatterfrost", "重击对减速目标追加 10 点伤害", "Finishers deal +10 against slowed foes"],
 ["雷鸣", "Skycall", "完美闪避使附近最多 3 名敌人感电 2 秒", "Perfect dodge shocks up to 3 nearby foes for 2s"],
 ["赤刃", "Crimson Edge", "暴击恢复 1 生命", "Critical hits restore 1 HP"],
 ["暗步", "Slipstream", "完美闪避使本次闪避冷却减半", "Perfect dodge halves remaining dodge cooldown"],
 ["祝祷", "Benediction", "进入首领波时恢复 10 生命并补满法力", "Restore 10 HP and all mana on boss waves"]
] as const;
export const pairs=[
  [0,4,"破锋","Shatter","暴击伤害从 1.6 倍提高到 2 倍","Critical hits deal 2× damage instead of 1.6×"],
  [1,3,"追猎","Pursuit","首领波闪避冷却缩短 25%","25% shorter dodge cooldown on boss waves"],
  [2,5,"回春","Renewal","完美闪避额外回复 3 生命","Perfect dodges restore 3 HP"],
  [6,8,"雷火","Plasma","电弧伤害提高至 8","Arc deals 8 damage"],
  [7,8,"冰雷","Stormglass","电弧目标减速 1 秒","Arc slows for 1s"],
  [6,11,"圣焰","Holy Fire","点燃目标时恢复 1 法力","Igniting restores 1 mana"],
  [9,10,"血影","Bloodshade","闪避强化普攻恢复 2 生命","Nightfall hits restore 2 HP"],
  [7,9,"冷血","Cold Blood","攻击已减速敌人额外造成 4 点伤害","Deal +4 to slowed foes"],
  [10,11,"曙影","Afterglow","闪避消耗减少 1 体力","Dodging costs 1 less stamina"],
  [6,7,"热裂","Thermal Shock","普攻命中燃烧目标追加 5 点伤害","Basic hits deal +5 to burning foes"]
] as const;
export const odds=[.85,.40] as const;
export const greater=[
  ["暴击伤害提高到 2.8 倍","Critical hits deal 2.8× damage"],
  ["首领波闪避冷却缩短 50%","50% shorter boss-wave dodge cooldown"],
  ["完美闪避额外回复 8 生命","Perfect dodges restore 8 extra HP"],
  ["电弧伤害提高至 16","Arc deals 16 damage"],
  ["电弧目标减速 2.5 秒","Arc slows for 2.5s"],
  ["点燃目标时恢复 3 法力","Igniting restores 3 mana"],
  ["闪避强化普攻恢复 5 生命","Nightfall hits restore 5 HP"],
  ["攻击已减速敌人额外造成 10 点伤害","Deal +10 to slowed foes"],
  ["闪避消耗减少 2 体力","Dodging costs 2 less stamina"],
  ["普攻命中燃烧目标追加 13 点伤害","Basic hits deal +13 to burning foes"]
] as const;
export function freeStacks(g:Game,id:number){
  return stacks(g,id)-pairs.reduce((sum,[a,b],i)=>sum+((a===id||b===id)&&g.fused?.[i]?1:0),0);
}
export function canFuse(g:Game,i:number){
  const pair=pairs[i];
  return !!pair && g.zone==="dungeon" && !g.over && !g.fused?.[i]
    && freeStacks(g,pair[0])>0 && freeStacks(g,pair[1])>0;
}
export function fuse(g:Game,i:number,risk:0|1,roll:number):Game{
  if(!canFuse(g,i)||!(roll>=0&&roll<1)||odds[risk]==null)return g;
  if(roll<odds[risk])return {...g,fused:{...g.fused,[i]:risk+1}};
  const runes=[...(g.runes??[])];
  for(const id of pairs[i]!.slice(0,2) as number[])runes.splice(runes.indexOf(id),1);
  return {...g,runes};
}
export const schools = [
  ["烈焰","Fire","#ff9266"],["冰霜","Frost","#8bdfff"],["雷电","Storm","#fbe479"],
  ["鲜血","Blood","#ff809c"],["暗影","Shadow","#cbafff"],["圣光","Light","#ffefae"]
] as const;

// Legacy stat cards stack. New powers are unique and a curse is always optional.
export function rarity(id:number,zh:boolean){
  const tier=id>=48?1:id>=24?0:id>=18?3:id>=12?2:0;
  return (zh?["基础","史诗","传说","诅咒"]:["Basic","Epic","Legendary","Curse"])[tier];
}
export function rollDraft(g:Game, exclude:number[]=[]){
  const ids=blessings.map((_,i)=>i).filter(i=>!exclude.includes(i) && (i<6 || !g.runes?.includes(i)));
  const result:number[]=[];
  for(let slot=0;slot<3;slot++){
    const candidates=ids.filter(i=>!result.includes(i) && (i<18 || i>=24 || slot===2));
    const weights=candidates.map(i=>{
      const link=pairs.some(([a,b],k)=>!g.fused?.[k]&&((i===a && freeStacks(g,b)>0)||(i===b && freeStacks(g,a)>0)));
      const base=i>=48?(g.wave>=4?4:2):i>=24?3:i<6?6:i<12?14:i<18?(g.wave>=4?3:1):6;
      const affinity=i>=6 && g.runes?.some(n=>n>=6&&n%6===i%6);
      if(affinity && !link)return base*1.8;
      return base*(link && !g.runes?.includes(i)?1.55:1);
    });
    let ticket=Math.random()*weights.reduce((a,b)=>a+b,0);
    const selected=weights.findIndex(weight=>(ticket-=weight)<0);
    result.push(candidates[Math.max(0,selected)]!);
  }
  return result;
}
export function redrawBlessings(g:Game):Game{
  if(g.draft?.length!==3||g.redrawn)return g;
  const draft=rollDraft(g,g.draft);
  return {...g,draft,redrawn:true};
}
export function chooseBlessing(g:Game,id:number){
  if(!g.draft?.includes(id))return g;
  const next={...g,draft:undefined,runes:[...(g.runes??[]),id]};
  // The new wave is already staged behind the draft, but has not started moving.
  if(id===11 || id===37 || (id===59 && g.wave%5===0)){
    next.actors=g.actors.map(a=>{
      if(a.id!==g.playerId)return a;
      if(id===37)return {...a,stamina:Math.min(a.maxStamina,a.stamina+5)};
      return {...a,hp:Math.min(a.maxHp,a.hp+(id===11?4:10)),mana:id===59?a.maxMana:a.mana};
    });
  }
  return next;
}
function stacks(g:Game,id:number){return g.runes?.filter(n=>n===id).length??0;}
export type Game = {
  duel?:import("./guardian-duel").Duel;
  terrain?:TerrainProp[];chamber?:Chamber;glide?:{x:number;y:number};
  lootFx?:{item:Item;start:number};
  guardianEntry?:number;
  execution?:{phase:number;x:number;y:number;left:boolean;remaining:number};
  castFx?:{time:number;x:number;y:number;heal:boolean};
  arcs?: {x:number;y:number;tx:number;ty:number;until:number;fire:boolean}[];
  wardUsed?:boolean; assuredUntil?:number; rain?:number;
  mastery?:"burst"|"tempo"; spent?:boolean;
  ultFx?:{id:ClassId;toss:boolean;x:number;y:number;start:number;range:number;points:{x:number;y:number}[]};
  fork?:Fork; elitePrize?:boolean;
  charge?:number; awake?:number; element?:number; evolution?:"power"|"flow";
  fused?:Record<number,number>;
  fusionFx?:{x:number;y:number;until:number;pair:number}[];
  boltCount?:number; shadowUntil?:number;
  combo?: { count:number; limit:number; until:number };
  perfectLeft?: number;
  dodgeBuffer?: number;
  swing?:{time:number;duration:number;dx:number;dy:number;throwing:boolean};
  eruptions?:{x:number;y:number;r:number;sigil:number;until:number}[];
  redrawn?:boolean; fullChest?:number;
  arena?:number; draft?:number[]; runes?:number[];
  falls?:{coins:number;kind:Kind;x:number;y:number;left:boolean;elite:boolean;start:number}[];
  contract?:{target:number|null;until:number;paid?:boolean};
  chain?:number; chainUntil?:number;
  floor: number;
  tiles: Tile[];
  visible: boolean[];
  explored: boolean[];
  actors: Actor[];
  playerId: number;
  messages: string[];
  turn: number;
  over: boolean;
  shake: number; 
  arrivals?:{kind:FoeKind;angle:number;due:number;x:number;y:number;marked:boolean}[];
  counterUntil?:number;
  counterTarget?:number;
  impacts?:{cue?:ImpactCue;x:number;y:number;until:number;value:number;heavy?:boolean;style:"crit"|"hit"|"hurt"|"dodge"}[];
  slowTime?:number; stopTime?:number; hurtUntil?:number;
  pursuit?:number; motionX?:number; motionY?:number;
  score: number;
  best: number;
  nextId: number;
  gold: number;
  battleId: number | null;
  shopOpen: boolean;
  shopNear: boolean;
  offers: Offer[];
  lang: Lang;
  embersGained: number;
  clock: number;
  // Presentation continues between waves without spending the awakening buff.
  awakeStart?:number;
  peacefulSeconds?:number;
  lootAt: number;
  iframe: number;
  dash: number;
  dashX: number;
  dashY: number;
  attackCd: number;
  dodgeCd: number;
  aimX: number;
  aimY: number;
  zone: "town" | "dungeon";
  pocket: (Item | null)[];
  quick: [number | null, number | null];
  place: PlaceId | null;
  focus: PlaceId | null;
  resident?:number; talking?:number; cropJob?:"active"|"ready"|"paid"; trade?:Weapon; sold?:boolean;
  room?: { id: PlaceId | "shop"; x: number; y: number; facing: boolean; walking: boolean };
  favor: Favor;
  pet: PetId | null;
  petXp?:number;petBond?:number;
  companion?:{x:number;y:number;next:number;left:boolean;hit?:{x:number;y:number;at:number}};
  guard: boolean;
  wave: number;
  rest: boolean;
  shots: Shot[];
  hazards: Hazard[];
  trial?:Trial;west?:number;starMode?:boolean;
  fatfishMode?: "melee" | "ranged";
  basinShots?: BasinShot[];
  basinImpacts?: BasinImpact[];
};

export const CLASSES: { id: ClassId; name: string; blurb: string; skill: SkillId; weapon: string }[] = [
  { id: "knight", name: "Knight", blurb: "Ribbon rapier. Cleave cuts and leaves a bleed.", skill: "cleave", weapon: "ribbon rapier" },
  { id: "archer", name: "Archer", blurb: "Hairpin bow. Volley slows the next blow.", skill: "volley", weapon: "hairpin bow" },
  { id: "wizard", name: "Wizard", blurb: "Star wand. Bolt ignores armor and shocks.", skill: "bolt", weapon: "star wand" },
  { id: "assassin", name: "Assassin", blurb: "Twin hatpins. Shadowstep exposes armor.", skill: "shadowstep", weapon: "twin hatpins" },
  { id: "cleric", name: "Cleric", blurb: "Silver bell. Smite marks a foe and mends you.", skill: "smite", weapon: "silver bell" },
  { id: "berserker", name: "Berserker", blurb: "Iron skillet. Rage hits hard and stuns.", skill: "rage", weapon: "iron skillet" },
  {id:"hajimi",name:"哈基米",blurb:"Star claws and comets",skill:"cleave",weapon:"星爪"},
  { id: "fatfish", name: "大肥鱼", blurb: "A secret maid with a legendary iron basin. Basin Crash stuns nearby foes.", skill: "rage", weapon: "大铁盆" },
];

export const STATUS_INFO: Record<StatusId, string> = {
  bleed: "Bleed",
  slow: "Slow",
  shock: "Shock",
  exposed: "Exposed",
  ward: "Ward",
  marked: "Marked",
  stun: "Stun",
};

export const SKILL_INFO: Record<SkillId, { name: string; cost: number; pool: "stamina" | "mana"; status: StatusId; hint: string }> = {
  cleave: { name: "Cleave", cost: 4, pool: "stamina", status: "bleed", hint: "Deep cut. Bleed deals 2 for 2 turns." },
  volley: { name: "Volley", cost: 3, pool: "stamina", status: "slow", hint: "Pinning shot. Slow halves their next blow." },
  bolt: { name: "Bolt", cost: 4, pool: "mana", status: "shock", hint: "Ignores 2 armor. Shock adds 2 damage taken." },
  shadowstep: { name: "Shadowstep", cost: 4, pool: "stamina", status: "exposed", hint: "Deep stab. Exposed lowers armor by 2." },
  mend: { name: "Mend", cost: 3, pool: "mana", status: "ward", hint: "Heal 10. Ward softens the next hit by 4." },
  smite: { name: "Smite", cost: 4, pool: "mana", status: "marked", hint: "Holy strike, heal 3. Marked adds 2 damage taken." },
  rage: { name: "Rage", cost: 5, pool: "stamina", status: "stun", hint: "Brutal blow. Stun skips their next action." },
};

const LANG_KEY = "rogue-lang";

export function loadLang(): Lang {
  try {
    return localStorage.getItem(LANG_KEY) === "zh" ? "zh" : "en";
  } catch {
    return "en";
  }
}
export function rememberLang(lang: Lang) {
  saveLang(lang);
}
function saveLang(lang: Lang) {
  try {
    localStorage.setItem(LANG_KEY, lang);
  } catch {
    /* ignore */
  }
}

const CLASS_TEXT: Record<Lang, Record<ClassId, { name: string; blurb: string; weapon: string }>> = {
  en: {
    knight: { name: "Knight", blurb: "Ribbon rapier. Cleave cuts and leaves a bleed.", weapon: "ribbon rapier" },
    archer: { name: "Archer", blurb: "Hairpin bow. Volley slows the next blow.", weapon: "hairpin bow" },
    wizard: { name: "Wizard", blurb: "Star wand. Bolt ignores armor and shocks.", weapon: "star wand" },
    assassin: { name: "Assassin", blurb: "Twin hatpins. Shadowstep exposes armor.", weapon: "twin hatpins" },
    cleric: { name: "Cleric", blurb: "Silver bell. Smite marks a foe and mends you.", weapon: "silver bell" },
    berserker: { name: "Berserker", blurb: "Iron skillet. Rage hits hard and stuns.", weapon: "iron skillet" },
    hajimi:{name:"Hajimi",blurb:"Secret · Star claws / comets (V). Nova hits nearby enemies.",weapon:"star claw"},
    fatfish: { name: "Big Fat Fish", blurb: "Secret maid. A legendary iron basin delivers a stunning crash.", weapon: "iron basin" },
  },
  zh: {
    knight: { name: "骑士", blurb: "缎带细剑。顺劈会留下流血。", weapon: "缎带细剑" },
    archer: { name: "弓手", blurb: "发簪短弓。齐射会减缓下一次攻击。", weapon: "发簪短弓" },
    wizard: { name: "法师", blurb: "星杖。奥术弹无视护甲并造成感电。", weapon: "星杖" },
    assassin: { name: "刺客", blurb: "双帽针。影步会破甲。", weapon: "双帽针" },
    cleric: { name: "牧师", blurb: "银铃。惩击标记敌人并治愈你。", weapon: "银铃" },
    berserker: { name: "狂战士", blurb: "铁锅。狂怒重击并眩晕。", weapon: "铁锅" },
    hajimi:{name:"哈基米",blurb:"隐藏角色 · V 切换星爪与彗星，星爆攻击周围敌人。",weapon:"星爪"},
    fatfish: { name: "大肥鱼", blurb: "隐藏女仆角色。挥舞传说铁盆，重击周围敌人并造成眩晕。", weapon: "大铁盆" },
  },
};

const SKILL_TEXT: Record<Lang, Record<SkillId, { name: string; hint: string }>> = {
  en: {
    cleave: { name: "Cleave", hint: "Deep cut. Bleed deals 2 for 2 turns." },
    volley: { name: "Volley", hint: "Pinning shot. Slow halves their next blow." },
    bolt: { name: "Bolt", hint: "Ignores 2 armor. Shock adds 2 damage taken." },
    shadowstep: { name: "Shadowstep", hint: "Deep stab. Exposed lowers armor by 2." },
    mend: { name: "Mend", hint: "Heal 10. Ward softens the next hit by 4." },
    smite: { name: "Smite", hint: "Holy strike, heal 3. Marked adds 2 damage taken." },
    rage: { name: "Rage", hint: "Brutal blow. Stun skips their next action." },
  },
  zh: {
    cleave: { name: "顺劈", hint: "深砍。流血在 2 回合内各造成 2 点伤害。" },
    volley: { name: "齐射", hint: "压制射击。迟缓使下一次攻击伤害减半。" },
    bolt: { name: "奥术弹", hint: "无视 2 点护甲。感电使受到的伤害 +2。" },
    shadowstep: { name: "影步", hint: "深刺。破甲使护甲 -2。" },
    mend: { name: "治愈", hint: "回复 10 点生命。守护使下一次受击 -4。" },
    smite: { name: "惩击", hint: "神圣打击并回复 3 点。标记使受到的伤害 +2。" },
    rage: { name: "狂怒", hint: "重击。眩晕会跳过下一次行动。" },
  },
};

const STATUS_TEXT: Record<Lang, Record<StatusId, string>> = {
  en: { bleed: "Bleed", slow: "Slow", shock: "Shock", exposed: "Exposed", ward: "Ward", marked: "Marked", stun: "Stun" },
  zh: { bleed: "流血", slow: "迟缓", shock: "感电", exposed: "破甲", ward: "守护", marked: "标记", stun: "眩晕" },
};

const RARITY_TEXT: Record<Lang, Record<Rarity, string>> = {
  en: { common: "common", uncommon: "uncommon", rare: "rare", epic: "epic", legend: "legend" },
  zh: { common: "普通", uncommon: "优秀", rare: "稀有", epic: "史诗", legend: "传说" },
};

const FOE_TEXT: Record<Lang, Record<FoeKind, string>> = {
  en: { rat: "cave rat", spider: "cave spider", skeleton: "skeleton", goblin: "goblin", cultist: "cultist", orc: "orc", wraith: "wraith", brute: "brute", champion: "champion" },
  zh: { rat: "洞鼠", spider: "洞蛛", skeleton: "骷髅", goblin: "哥布林", cultist: "邪教徒", orc: "兽人", wraith: "怨灵", brute: "蛮兵", champion: "冠军" },
};

const RANK_TEXT: Record<Lang, Record<Rank, string>> = {
  en: { normal: "", elite: "Elite ", boss: "Boss ", "elite-boss": "Elite boss " },
  zh: { normal: "", elite: "精英", boss: "首领", "elite-boss": "精英首领" },
};

const WEAPON_TEXT: Record<Lang, Record<ClassId, Record<Rarity, string>>> = {
  en: {
    knight: { common: "ribbon rapier", uncommon: "lace edge", rare: "maid's honor", epic: "vow needle", legend: "dawn ribbon" },
    archer: { common: "hairpin bow", uncommon: "ribbon recurve", rare: "quiet pinbow", epic: "storm ribbon", legend: "starlit pin" },
    wizard: { common: "star wand", uncommon: "teacup rod", rare: "glyph wand", epic: "night scepter", legend: "azure star" },
    assassin: { common: "twin hatpins", uncommon: "paired needles", rare: "night pins", epic: "widow pins", legend: "kingspin" },
    cleric: { common: "silver bell", uncommon: "oath bell", rare: "sun chime", epic: "martyr bell", legend: "dawn bell" },
    berserker: { common: "iron skillet", uncommon: "heavy pan", rare: "blood pan", epic: "war skillet", legend: "world pan" },
    hajimi:{common:"star claw",uncommon:"moon claw",rare:"comet claw",epic:"nova claw",legend:"galaxy claw"},
    fatfish: { common: "iron basin", uncommon: "polished basin", rare: "maid's basin", epic: "thunder basin", legend: "basin of destiny" },
  },
  zh: {
    knight: { common: "缎带细剑", uncommon: "蕾丝刃", rare: "女仆之誉", epic: "誓约针", legend: "黎明缎带" },
    archer: { common: "发簪短弓", uncommon: "缎带反曲", rare: "静音簪弓", epic: "风暴缎带", legend: "星光发簪" },
    wizard: { common: "星杖", uncommon: "茶杯短杖", rare: "符文星杖", epic: "夜色权杖", legend: "湛蓝之星" },
    assassin: { common: "双帽针", uncommon: "成对细针", rare: "夜针", epic: "寡妇帽针", legend: "王针" },
    cleric: { common: "银铃", uncommon: "誓约铃", rare: "日耀风铃", epic: "殉道铃", legend: "破晓铃" },
    berserker: { common: "铁锅", uncommon: "厚底锅", rare: "血锅", epic: "战锅", legend: "裂世锅" },
    hajimi:{common:"星爪",uncommon:"月牙爪",rare:"彗星爪",epic:"星爆爪",legend:"银河猫爪"},
    fatfish: { common: "铁盆", uncommon: "亮面铁盆", rare: "女仆专用盆", epic: "雷鸣铁盆", legend: "命运之盆" },
  },
};

export function className(id: ClassId, lang: Lang) {
  return CLASS_TEXT[lang][id].name;
}
export function classBlurb(id: ClassId, lang: Lang) {
  return CLASS_TEXT[lang][id].blurb;
}
export function skillName(id: SkillId, lang: Lang) {
  return SKILL_TEXT[lang][id].name;
}
export function skillHint(id: SkillId, lang: Lang) {
  return SKILL_TEXT[lang][id].hint;
}
export function statusName(id: StatusId, lang: Lang) {
  return STATUS_TEXT[lang][id];
}
export function rarityName(id: Rarity, lang: Lang) {
  return RARITY_TEXT[lang][id];
}
const etchings=[
 ["利刃 · 攻击 +2","Keen · ATK +2"],
 ["坚甲 · 防御 +1","Guarded · DEF +1"],
 ["精准 · 暴击率 +8%","Precise · Crit +8%"],
 ["轻盈 · 普攻间隔 −8%","Nimble · Attack interval −8%"]
] as const;
const legacies=[
 ["翠枝 · 击杀回复 2 生命","Briar · Heal 2 on kill"],
 ["晶脉 · 防御 +2","Geode · DEF +2"],
 ["暮影 · 暴击率 +12%","Gloam · Crit +12%"],
 ["熔心 · 对半血以下目标伤害 +30%","Cinder · +30% damage below half enemy HP"],
 ["霜华 · 完美闪避额外回复 2 体力","Frost · +2 stamina on perfect dodge"],
 ["星陨 · 对首领伤害 +25%","Astral · +25% boss damage"],
 ["深潮 · 普攻间隔 −15%","Tidal · Attack interval −15%"]
] as const;
export function originOf(w:Weapon){
  const match=/^relic-([0-6])$/.exec(w.name);
  return match?Number(match[1]):-1;
}
const sets=[
  [1,1,"击杀回复 2 生命","Heal 2 per kill"],
  [0,4,"晶铠","Crystal plate"],
  [4,0,"暮刃","Gloam blade"],
  [3,1,"熔铸","Molten steel"],
  [1,2,"击杀回复 3 体力","Restore 3 stamina per kill"],
  [2,1,"击杀回复 2 法力","Restore 2 mana per kill"],
  [2,0,"普攻间隔 −10%","Attack interval −10%"]
] as const;
export function activeSet(a:Actor){
  const k=originOf(a.weapon);
  return k>=0&&a.armor?.origin===k?k:-1;
}
export function setText(k:number,lang:Lang){
  const row=sets[k];if(!row)return "";
  const zh=lang==="zh";
  return [regions[k]![zh?7:8]+" 2/2",row[0]&&(zh?"攻击 +":"ATK +")+row[0],row[1]&&(zh?"防御 +":"DEF +")+row[1],row[zh?2:3]].filter(Boolean).join(" · ");
}
const archiveKey="rogue-guardian-collection";
const validMask=(v:number)=>Number.isInteger(v)&&v>=0&&v<16384;
export function collection(){
  return readSlot(archiveKey,validMask)??readSlot(archiveKey+"-backup",validMask)??0;
}
function discover(items:(Item|null)[]){
  let bits=0;
  for(const it of items){
    const k=it?.kind==="weapon"?originOf(it.weapon):it?.kind==="armor"?it.armor.origin??-1:-1;
    if(k>=0&&k<7)bits|=1<<(2*k+Number(it?.kind==="armor"));
  }
  if(bits)writeSlot(archiveKey,collection()|bits,validMask);
}
export function cacheRarity(roll:number):Rarity{
  return roll<.12?"legend":roll<.5?"epic":"rare";
}
const legendEffects={
  knight:["守誓 · 防御 +2","Oath · DEF +2"],archer:["追风 · 普攻间隔 −12%","Gale · Attack interval −12%"],
  wizard:["灵泉 · 击杀回复 3 法力","Spring · +3 mana per kill"],assassin:["绝杀 · 暴击追加 6 伤害","Execution · +6 crit damage"],
  cleric:["恩赐 · 击杀回复 3 生命","Grace · +3 HP per kill"],berserker:["血怒 · 半血以下攻击 +5","Fury · ATK +5 below half HP"],
  fatfish:["饱餐 · 击杀回复 4 体力","Feast · +4 stamina per kill"],hajimi:["星愿 · 击杀增加 3 觉醒值","Wish · +3 charge per kill"]
};
function legendary(a:Actor){return a.weapon.rarity==="legend"?a.weapon.classId:null;}
export function weaponTraits(w:Weapon,lang:Lang){
  const i=lang==="zh"?0:1;
  return [etchings[w.rune??-1]?.[i],legacies[originOf(w)]?.[i],w.rarity==="legend"?(i===0?"破晓 · 命中追加 3 点伤害":"Dawn · +3 damage per hit"):"",w.rarity==="legend"?legendEffects[w.classId]?.[i]:""].filter(Boolean).join("  /  ");
}
export function forgeCost(w:Weapon){return (w.level??0)>=5?0:30+25*(w.level??0);}
export function forge(g:Game):Game{
  const cost=forgeCost(player(g).weapon);
  if(!cost||g.over||g.zone!=="town"||g.focus!=="hearth"||g.gold<cost)return g;
  const next=clone(g),w=player(next).weapon;
  next.gold-=cost;w.level=(w.level??0)+1;
  w.rune??=Math.floor(Math.random()*etchings.length);
  L(next,"Forged "+weaponLabel(w,"en"),"强化成功 · "+weaponLabel(w,"zh"));
  return next;
}
export function compareGear(p:Actor,it:Item,lang:Lang){
  const zh=lang==="zh";
  const signed=(n:number)=>(n>0?"+":"")+n;
  if(it.kind==="weapon"||it.kind==="armor"){
    const q=it.kind==="weapon"?{...p,weapon:it.weapon}:{...p,armor:it.armor};
    return [(zh?"攻击 ":"ATK ")+signed(power(q)-power(p)),(zh?"防御 ":"DEF ")+signed(guardOf(q)-guardOf(p)),it.kind==="weapon"?weaponTraits(it.weapon,lang):"",
      activeSet(p)!==activeSet(q)&&activeSet(p)>=0?(zh?"失去 ":"Lose ")+setText(activeSet(p),lang):"",
      activeSet(q)>=0?(zh?"生效 ":"Active ")+setText(activeSet(q),lang):""].filter(Boolean).join(" · ");
  }
  if(it.kind==="charm")return (["hp","stamina","mana"] as const).map((stat,i)=>{
    const delta=(it.charm.stat===stat?it.charm.bonus:0)-(p.charm?.stat===stat?p.charm.bonus:0);
    return delta?(zh?["生命","体力","法力"][i]:stat)+" "+signed(delta):"";
  }).filter(Boolean).join(" · ")||(zh?"属性相同":"Same stats");
  return "";
}
export function weaponLabel(w: Weapon, lang: Lang) {
  if (!w.name) return "";
  const origin=w.name.match(/^relic-(\d)/);
  const mark=origin?regions[Number(origin[1])]?.[lang==="zh"?7:8]:"";
  return (w.sovereign?(lang==="zh"?"王冠 · ":"Crowned · "):"")+(mark?mark+" · ":"")+`${RARITY_TEXT[lang][w.rarity]} ${WEAPON_TEXT[lang][w.classId][w.rarity]}${w.level?" +"+w.level:""}`;
}
export function actorLabel(a: Actor, lang: Lang) {
  if (a.kind === "player") return CLASS_TEXT[lang][a.classId].name;
  if (a.kind === "chest") return lang === "zh" ? "宝箱" : "treasure chest";
  if (a.kind === "merchant") return lang === "zh" ? "地库商人" : "vault merchant";
  if (a.kind === "potion") return lang === "zh" ? "药水" : "potion";
  if(a.name.startsWith("guardian-"))return regions[Number(a.name.charAt(9))]?.[lang==="zh"?2:3] ?? a.name;
  if (a.name.includes("curtain") && a.rank === "elite-boss") return lang === "zh" ? "醒幕" : "Awake curtain";
  const affix = a.affix ? ({ swift: lang === "zh" ? "迅捷" : "Swift ", bulwark: lang === "zh" ? "铁壁" : "Ironbound ", siphon: lang === "zh" ? "嗜血" : "Bloodbound ", split:lang==="zh"?"分裂":"Splitting ",rage:lang==="zh"?"狂怒":"Raging ",volatile: lang === "zh" ? "爆裂" : "Volatile " } as const)[a.affix] : "";
  return `${affix}${RANK_TEXT[lang][a.rank]}${FOE_TEXT[lang][a.kind]}`;
}
export function offerLabel(o: Offer, lang: Lang) {
  if (o.kind === "potion") return lang === "zh" ? "治疗药水" : "healing potion";
  if (o.kind === "tonic") return lang === "zh" ? "凝神药" : "focus tonic";
  if (o.kind === "weapon") return weaponLabel(o.weapon, lang);
  return lang === "zh" ? `${skillName(o.skill, lang)}技能书` : `book of ${skillName(o.skill, "en")}`;
}

function L(g: Game, en: string, zh: string) {
  pushMsg(g, g.lang === "zh" ? zh : en);
}

const RARITY_BONUS: Record<Rarity, number> = { common: 1, uncommon: 2, rare: 4, epic: 6, legend: 9 };
const BEST_KEY = "rogue-best-floor";

function idx(x: number, y: number) {
  return Math.floor(y) * MAP_W + Math.floor(x);
}
export function tileIndex(x: number, y: number) {
  return idx(x, y);
}
function inBounds(x: number, y: number) {
  return x > 0 && y > 0 && x < MAP_W - 1 && y < MAP_H - 1;
}
function tileAt(g: Game, x: number, y: number): Tile {
  if (x < 0 || y < 0 || x >= MAP_W || y >= MAP_H) return 0;
  return g.tiles[idx(x, y)]!;
}
export function player(g: Game) {
  return g.actors.find((a) => a.id === g.playerId)!;
}
export function power(a: Actor) {
  return (sets[activeSet(a)]?.[0]??0)+(legendary(a)==="berserker"&&a.hp<a.maxHp*.5?5:0)+a.atk + a.weapon.bonus + (a.weapon.level??0)+(a.weapon.rune===0?2:0)+ (a.weapon.classId === a.classId ? 1 : 0);
}
export function guardOf(a: Actor) {
  return (sets[activeSet(a)]?.[1]??0)+(legendary(a)==="knight"?2:0)+a.def + (a.armor?.bonus ?? 0)+(a.weapon.rune===1?1:0)+(originOf(a.weapon)===1?2:0);
}
function loadBest() {
  try {
    return Number(localStorage.getItem(BEST_KEY) || "0") || 0;
  } catch {
    return 0;
  }
}
function saveBest(n: number) {
  try {
    localStorage.setItem(BEST_KEY, String(n));
  } catch {
    /* ignore */
  }
}

export type MetaId = "vitality" | "purse" | "breath" | "spark" | "edge" | "grit" | "reflex";

export type MetaState = {
  embers: number;
  runs: number;
  ranks: Record<MetaId, number>;
};

export const META_TRACKS: { id: MetaId; max: number; base: number; en: string; zh: string; gainEn: string; gainZh: string }[] = [
  { id: "vitality", max: 5, base: 4, en: "Blood memory", zh: "血之记忆", gainEn: "+4 life", gainZh: "+4 生命" },
  { id: "purse", max: 5, base: 3, en: "Buried purse", zh: "埋下的钱袋", gainEn: "+12 starting gold", gainZh: "开局 +12 金" },
  { id: "breath", max: 3, base: 6, en: "Second wind", zh: "余息", gainEn: "+1 stamina", gainZh: "+1 体力" },
  { id: "spark", max: 3, base: 6, en: "Old spark", zh: "旧火花", gainEn: "+1 mana", gainZh: "+1 法力" },
  { id: "edge", max: 3, base: 8, en: "Keener edge", zh: "更利的刃", gainEn: "+1 attack", gainZh: "+1 攻击" },
  { id: "grit", max: 3, base: 9, en: "Iron resolve", zh: "钢铁意志", gainEn: "+1 defense", gainZh: "+1 防御" },
  { id: "reflex", max: 3, base: 10, en: "Quick reflexes", zh: "迅捷反射", gainEn: "5% faster dodge recovery", gainZh: "闪避恢复加快 5%" },
];

const META_KEY = "rogue-meta";
const EMPTY_RANKS: Record<MetaId, number> = { vitality: 0, purse: 0, breath: 0, spark: 0, edge: 0, grit: 0, reflex: 0 };

export function loadMeta(): MetaState {
  try {
    const raw = JSON.parse(localStorage.getItem(META_KEY) || "null") as Partial<MetaState> | null;
    return {
      embers: Math.max(0, Number(raw?.embers) || 0),
      runs: Math.max(0, Number(raw?.runs) || 0),
      ranks: { ...EMPTY_RANKS, ...(raw?.ranks ?? {}) },
    };
  } catch {
    return { embers: 0, runs: 0, ranks: { ...EMPTY_RANKS } };
  }
}

function saveMeta(meta: MetaState) {
  try {
    localStorage.setItem(META_KEY, JSON.stringify(meta));
  } catch {
    /* ignore */
  }
}

export function metaCost(id: MetaId, rank: number) {
  const track = META_TRACKS.find((t) => t.id === id)!;
  return track.base * (rank + 1);
}

export function buyMeta(id: MetaId): MetaState {
  const meta = loadMeta();
  const track = META_TRACKS.find((t) => t.id === id)!;
  const rank = meta.ranks[id] ?? 0;
  const cost = metaCost(id, rank);
  if (rank >= track.max || meta.embers < cost) return meta;
  meta.embers -= cost;
  meta.ranks[id] = rank + 1;
  saveMeta(meta);
  return loadMeta();
}

// Only apply the purchased rank. Saved actors already include earlier bonuses.
export function offerEmbers(g:Game,id:MetaId):Game {
  if(g.zone!=="town"||g.focus!=="hearth"||g.over)return g;
  const before=loadMeta().ranks[id];
  if(buyMeta(id).ranks[id]!==before+1)return g;
  const next=clone(g), hero=player(next);
  switch(id){
    case "vitality": hero.maxHp+=4; hero.hp+=4; break;
    case "breath": hero.maxStamina++; hero.stamina++; break;
    case "spark": hero.maxMana++; hero.mana++; break;
    case "edge": hero.atk++; break;
    case "grit": hero.def++; break;
    // Purse affects starting gold. Dodge recovery reads the saved rank live.
  }
  return next;
}

export function equipFromBag(g:Game,index:number):Game {
  const item=g.pocket[index];
  if(!item||g.over||!["weapon","armor","charm"].includes(item.kind))return g;
  return usePocket(g,index);
}

function grantEmbers(n: number) {
  if (n <= 0) return;
  const meta = loadMeta();
  meta.embers += n;
  saveMeta(meta);
}

function finishRun(g: Game) {
  if (g.over) return;
  g.over = true;
  g.best = Math.max(g.best, g.floor);
  saveBest(g.best);
  const gained = Math.max(1, g.floor + Math.floor(g.gold / 10));
  const meta = loadMeta();
  meta.embers += gained;
  meta.runs += 1;
  saveMeta(meta);
  g.embersGained = gained;
  g.pocket = Array.from({ length: POCKET_MAX }, () => null);
  g.quick = [null, null];
  const echo = player(g).statuses.find((s) => s.id === "bleed" || s.id === "ward" || s.id === "slow" || s.id === "shock");
  if (echo) rememberEcho(echo.id as "bleed" | "ward" | "slow" | "shock");
  L(g, "Your pocket stays in the dungeon. The chest at home does not.", "口袋留在地牢里。家里的箱子还在。");
}

function failHome(g: Game): Game {
  if (g.zone !== "dungeon") return g;
  const p = player(g);
  const town = spawnTown(p.classId, g.lang);
  town.cropJob=g.cropJob;
  const hero = player(town);
  hero.maxHp = p.maxHp;
  hero.hp = hero.maxHp;
  hero.atk = p.atk;
  hero.def = p.def;
  hero.maxStamina = p.maxStamina;
  hero.stamina = hero.maxStamina;
  hero.maxMana = p.maxMana;
  hero.mana = hero.maxMana;
  hero.xp = p.xp;
  hero.weapon = { ...p.weapon };
  hero.armor = p.armor ? { ...p.armor } : null;
  hero.charm = p.charm ? { ...p.charm } : null;
  hero.skills = [...p.skills];
  hero.statuses = [];
  town.gold = g.gold;
  town.best = Math.max(town.best, g.best);
  town.embersGained = g.embersGained;
  L(town, "You wake in town. The pocket did not come back.", "你在城镇醒了。口袋没能带回来。");
  return town;
}

export function changeClass(g: Game, classId: ClassId): Game {
  if (g.over || g.zone !== "town" || g.focus !== "tailor" || player(g).classId === classId) return g;
  const next = clone(g);
  const old = player(next);
  const hero = makeHero(classId, old.id, old.x, old.y);
  applyMeta(hero);
  hero.xp = old.xp;
  hero.armor = old.armor ? { ...old.armor } : null;
  if (old.charm) {
    hero.charm = { ...old.charm };
    shiftCharm(hero, hero.charm, 1);
  }
  const at = next.actors.findIndex((a) => a.id === old.id);
  next.actors[at] = hero;
  L(next, "You take up another life.", "你换了一个身份。");
  return next;
}

function applyMeta(hero: Actor) {
  const meta = loadMeta();
  const home = loadHome();
  hero.maxHp += home.homeLevel * 2;
  hero.hp = hero.maxHp;
  const hp = meta.ranks.vitality * 4;
  const stam = meta.ranks.breath;
  const mana = meta.ranks.spark;
  hero.maxHp += hp;
  hero.hp = hero.maxHp;
  hero.maxStamina += stam;
  hero.stamina = hero.maxStamina;
  hero.maxMana += mana;
  hero.mana = hero.maxMana;
  hero.atk += meta.ranks.edge;
  hero.def += meta.ranks.grit;
  return meta.ranks.purse * 12;
}

type Room = { x: number; y: number; w: number; h: number };
function carveRoom(tiles: Tile[], r: Room) {
  for (let y = r.y + 1; y < r.y + r.h - 1; y++) for (let x = r.x + 1; x < r.x + r.w - 1; x++) tiles[idx(x, y)] = 1;
}
function overlaps(a: Room, b: Room) {
  return a.x <= b.x + b.w + 1 && a.x + a.w + 1 >= b.x && a.y <= b.y + b.h + 1 && a.y + a.h + 1 >= b.y;
}
function center(r: Room) {
  return { x: r.x + Math.floor(r.w / 2), y: r.y + Math.floor(r.h / 2) };
}
function tunnel(tiles: Tile[], x1: number, y1: number, x2: number, y2: number) {
  let x = x1;
  let y = y1;
  const horizFirst = Math.random() < 0.5;
  const walk = (ax: number, ay: number) => {
    while (x !== ax || y !== ay) {
      if (x !== ax && (y === ay || horizFirst)) x += Math.sign(ax - x);
      else y += Math.sign(ay - y);
      if (tiles[idx(x, y)] !== 2) tiles[idx(x, y)] = 1;
    }
  };
  if (horizFirst) walk(x2, y1);
  walk(x2, y2);
}
function los(tiles: Tile[], x0: number, y0: number, x1: number, y1: number) {
  let x = x0;
  let y = y0;
  const dx = Math.abs(x1 - x0);
  const dy = Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1;
  const sy = y0 < y1 ? 1 : -1;
  let err = dx - dy;
  while (!(x === x1 && y === y1)) {
    const e2 = 2 * err;
    if (e2 > -dy) {
      err -= dy;
      x += sx;
    }
    if (e2 < dx) {
      err += dx;
      y += sy;
    }
    if (x === x1 && y === y1) return true;
    if (tiles[idx(x, y)] === 0) return false;
  }
  return true;
}
function computeVisible(tiles: Tile[], px: number, py: number, radius = 7) {
  const vis = new Array<boolean>(MAP_W * MAP_H).fill(false);
  const r2 = radius * radius;
  for (let y = py - radius; y <= py + radius; y++) {
    for (let x = px - radius; x <= px + radius; x++) {
      if (x < 0 || y < 0 || x >= MAP_W || y >= MAP_H) continue;
      const dx = x - px;
      const dy = y - py;
      if (dx * dx + dy * dy > r2) continue;
      if (los(tiles, px, py, x, y)) vis[idx(x, y)] = true;
    }
  }
  vis[idx(px, py)] = true;
  return vis;
}

const FOES: Record<FoeKind, { name: string; hp: number; atk: number; def: number }> = {
  rat: { name: "cave rat", hp: 5, atk: 3, def: 0 },
  spider: { name: "cave spider", hp: 7, atk: 4, def: 0 },
  skeleton: { name: "skeleton", hp: 8, atk: 4, def: 1 },
  goblin: { name: "goblin", hp: 10, atk: 4, def: 1 },
  cultist: { name: "cultist", hp: 11, atk: 5, def: 0 },
  orc: { name: "orc", hp: 15, atk: 6, def: 2 },
  wraith: { name: "wraith", hp: 12, atk: 7, def: 1 },
  brute: { name: "brute", hp: 20, atk: 7, def: 2 },
  champion: { name: "champion", hp: 24, atk: 8, def: 3 },
};
const RANK_MULT: Record<Rank, { hp: number; atk: number; label: string }> = {
  normal: { hp: 1, atk: 1, label: "" },
  elite: { hp: 1.7, atk: 1.25, label: "Elite " },
  boss: { hp: 2.8, atk: 1.45, label: "Boss " },
  "elite-boss": { hp: 3.6, atk: 1.7, label: "Elite boss " },
};
function rollFoe(floor: number): FoeKind {
  const r = Math.random();
  if (floor >= 4 && r < 0.1) return "champion";
  if (floor >= 3 && r < 0.2) return "brute";
  if (floor >= 3 && r < 0.32) return "wraith";
  if (floor >= 2 && r < 0.46) return "orc";
  if (r < 0.58) return "cultist";
  if (r < 0.72) return "goblin";
  if (r < 0.84) return "skeleton";
  if (r < 0.92) return "spider";
  return "rat";
}
function pushMsg(g: Game, text: string) {
  if (text) g.messages = [text, ...g.messages].slice(0, 6);
}
function blockerAt(g: Game, x: number, y: number) {
  return g.actors.find((a) => a.alive && a.x === x && a.y === y && a.kind !== "potion" && a.kind !== "chest" && a.kind !== "merchant");
}
function refreshFov(g: Game) {
  if (g.zone === "dungeon") {
    g.visible = g.tiles.map((t) => t !== 0);
    for (let i = 0; i < g.visible.length; i++) if (g.visible[i]) g.explored[i] = true;
    return;
  }
  const p = player(g);
  g.visible = computeVisible(g.tiles, p.x, p.y);
  for (let i = 0; i < g.visible.length; i++) if (g.visible[i]) g.explored[i] = true;
}

function gear(classId: ClassId) {
  const meta = CLASSES.find((c) => c.id === classId)!;
  const stam = classId === "berserker" || classId === "fatfish" ? 8 : classId === "assassin" ? 11 : classId === "archer" ? 12 : 10;
  const mana = classId === "wizard" ? 16 : classId === "cleric" ? 14 : 6;
  return {
    classId,
    stamina: stam,
    maxStamina: stam,
    mana,
    maxMana: mana,
    rank: "normal" as Rank,
    skills: [meta.skill] as SkillId[],
    weapon: { name: meta.weapon, rarity: "common" as Rarity, bonus: 2, classId },
    armor: null,
    charm: null,
    statuses: [] as Actor["statuses"],
  };
}
function makeHero(classId: ClassId, id: number, x: number, y: number): Actor {
  const hp = classId === "fatfish" ? 32 : classId === "knight" ? 36 : classId === "berserker" ? 34 : classId === "cleric" ? 28 : classId === "archer" ? 26 : classId === "assassin" ? 24 : 22;
  const atk = classId === "fatfish" || classId === "berserker" ? 6 : classId === "knight" || classId === "assassin" ? 5 : classId === "archer" || classId === "cleric" ? 4 : 3;
  const def = classId === "knight" ? 2 : classId === "wizard" || classId === "berserker" || classId === "fatfish" ? 0 : 1;
  return { id, kind: "player", name: CLASSES.find((c) => c.id === classId)!.name, x, y, hp, maxHp: hp, atk, def, xp: 0, alive: true, ...gear(classId) };
}
function makeFoe(id: number, kind: FoeKind, rank: Rank, floor: number, x: number, y: number): Actor {
  const t = FOES[kind];
  const m = RANK_MULT[rank];
  const hp = Math.round(t.hp * m.hp * (1 + (floor - 1) * 0.1));
  return {
    id, kind, name: `${m.label}${t.name}`.trim(), x, y, hp, maxHp: hp,
    atk: Math.round(t.atk * m.atk) + Math.floor((floor - 1) / 2),
    def: t.def + (rank === "normal" ? 0 : 1), xp: 0, alive: true, rank, classId: "knight",
    stamina: 0, maxStamina: 0, mana: 0, maxMana: 0,
    weapon: { name: "", rarity: "common", bonus: 0, classId: "knight" }, skills: [], armor: null, charm: null, statuses: [],
  };
}
function addEliteAffix(foe: Actor, floor: number) {
  const pool: FoeAffix[] = ["swift", "bulwark", "siphon", "volatile"];
  if(foe.rank==="elite")pool.push("split","rage");
  const affix = pool[Math.floor(Math.random() * pool.length)]!;
  foe.affix = affix;
  if (affix === "swift") {
    foe.name = `Swift ${foe.name}`;
    foe.atk += 1;
  } else if (affix === "bulwark") {
    foe.name = `Ironbound ${foe.name}`;
    foe.maxHp = Math.round(foe.maxHp * 1.18);
    foe.hp = foe.maxHp;
    foe.def += 2;
  } else if (affix === "siphon") {
    foe.name = `Bloodbound ${foe.name}`;
    foe.atk += 1;
  } else {
    foe.name = `Volatile ${foe.name}`;
    foe.atk += 1 + Math.floor(floor / 12);
  }
  return foe;
}

function emptySpot(tiles: Tile[], room: Room, taken: { x: number; y: number }[]) {
  for (let n = 0; n < 12; n++) {
    const x = room.x + 1 + Math.floor(Math.random() * Math.max(1, room.w - 2));
    const y = room.y + 1 + Math.floor(Math.random() * Math.max(1, room.h - 2));
    if (tiles[idx(x, y)] === 0 || taken.some((t) => t.x === x && t.y === y)) continue;
    return { x, y };
  }
  return null;
}
function rollRarity(floor: number): Rarity {
  const luck = Math.min(12, floor * 2);
  const roll = Math.random() * 100;
  if (roll < 2 + luck * 0.15) return "legend";
  if (roll < 8 + luck * 0.35) return "epic";
  if (roll < 22 + luck * 0.4) return "rare";
  if (roll < 50) return "uncommon";
  return "common";
}
const WEAPON_NAMES: Record<ClassId, Record<Rarity, string>> = {
  knight: { common: "notched sword", uncommon: "broadsword", rare: "knight's edge", epic: "oathblade", legend: "sunforged greatsword" },
  archer: { common: "hunting bow", uncommon: "recurve", rare: "silent longbow", epic: "storm recurve", legend: "starshot bow" },
  wizard: { common: "splinter staff", uncommon: "ember rod", rare: "glyph staff", epic: "void crook", legend: "astral scepter" },
  assassin: { common: "rusty knives", uncommon: "paired daggers", rare: "night fangs", epic: "widow's kiss", legend: "kingslayer" },
  cleric: { common: "chapel mace", uncommon: "oath mace", rare: "sun relic", epic: "martyr's flail", legend: "dawnbreaker" },
  berserker: { common: "splinter axe", uncommon: "bearded axe", rare: "bloodaxe", epic: "war cleaver", legend: "worldsplitter" },
  hajimi:{common:"star claw",uncommon:"moon claw",rare:"comet claw",epic:"nova claw",legend:"galaxy claw"},
  fatfish: { common: "spare basin", uncommon: "copper basin", rare: "maid's basin", epic: "thunder basin", legend: "fatebreaker basin" },
};
function rollWeapon(floor: number): Weapon {
  const classId = CLASSES[Math.floor(Math.random() * CLASSES.length)]!.id;
  const rarity = rollRarity(floor);
  return { rune:Math.floor(Math.random()*etchings.length),name: WEAPON_NAMES[classId][rarity], rarity, bonus: RARITY_BONUS[rarity], classId };
}
const ARMOR_NAMES: Record<Rarity, [string, string]> = {
  common: ["布衣", "cloth"],
  uncommon: ["皮甲", "leather"],
  rare: ["锁甲", "mail"],
  epic: ["板甲", "plate"],
  legend: ["余烬甲", "ember mail"],
};
const CHARM_STATS = ["hp", "stamina", "mana"] as const;
function rollArmor(floor: number): Armor {
  const rarity = rollRarity(floor);
  const [nameZh, nameEn] = ARMOR_NAMES[rarity];
  return { nameZh, nameEn, rarity, bonus: rarity === "common" || rarity === "uncommon" ? 1 : rarity === "rare" ? 2 : rarity === "epic" ? 3 : 4 };
}
function rollCharm(floor: number): Charm {
  const rarity = rollRarity(floor);
  const stat = CHARM_STATS[Math.floor(Math.random() * CHARM_STATS.length)]!;
  const bonus = stat === "hp" ? 4 + RARITY_BONUS[rarity] : Math.max(1, Math.ceil(RARITY_BONUS[rarity] / 2));
  const nameZh = stat === "hp" ? "心坠" : stat === "stamina" ? "风铃" : "星坠";
  const nameEn = stat === "hp" ? "heart" : stat === "stamina" ? "wind bell" : "star";
  return { nameZh, nameEn, rarity, bonus, stat };
}
function rollOffers(floor: number): Offer[] {
  const weapon = rollWeapon(floor);
  const book = (["cleave", "volley", "bolt", "shadowstep", "mend", "smite", "rage"] as SkillId[])[Math.floor(Math.random() * 7)]!;
  return [
    { id: "potion", kind: "potion", price: 12, name: "healing potion" },
    { id: "tonic", kind: "tonic", price: 10, name: "focus tonic" },
    { id: "weapon", kind: "weapon", price: 16 + weapon.bonus * 8, name: `${weapon.rarity} ${weapon.name}`, weapon },
    { id: "book", kind: "book", price: 28, name: `book of ${SKILL_INFO[book].name}`, skill: book },
  ];
}
function goldFor(rank: Rank, floor: number) {
  return (rank === "elite" ? 8 : rank === "boss" ? 18 : rank === "elite-boss" ? 28 : 3) + floor;
}

const APPROACH = [
  { angle: 0, zh: "东", en: "east" },
  { angle: Math.PI / 4, zh: "东南", en: "southeast" },
  { angle: Math.PI / 2, zh: "南", en: "south" },
  { angle: (Math.PI * 3) / 4, zh: "西南", en: "southwest" },
  { angle: Math.PI, zh: "西", en: "west" },
  { angle: (Math.PI * 5) / 4, zh: "西北", en: "northwest" },
  { angle: (Math.PI * 3) / 2, zh: "北", en: "north" },
  { angle: (Math.PI * 7) / 4, zh: "东北", en: "northeast" },
];

function ovalRim(angle: number) {
  const cx = (MAP_W - 1) / 2;
  const cy = (MAP_H - 1) / 2;
  const rx = MAP_W / 2 - 1.6;
  const ry = MAP_H / 2 - 1.6;
  return {
    x: cx + Math.cos(angle) * (rx - 1.35),
    y: cy + Math.sin(angle) * (ry - 1.35),
  };
}

// Score reachable positions around the current player, including near the rim.
function surround(g:Game,angle:number,radius:number,occupied:{x:number;y:number}[]){
  const p=player(g);
  let best={x:16.5,y:10.5},score=-Infinity;
  for(let k=0;k<32;k++){
    const offset=(k%2?1:-1)*Math.ceil(k/2)*Math.PI/16;
    const a=angle+offset;
    for(const r of [radius,radius-1,radius+1]){
      const x=p.x+Math.cos(a)*r,y=p.y+Math.sin(a)*r;
      if([-.32,.32].some(dx=>[-.32,.32].some(dy=>solid(g,x+dx,y+dy))))continue;
      let gap=5;
      for(const q of occupied)gap=Math.min(gap,Math.hypot(q.x-x,q.y-y));
      const weight=gap-Math.abs(offset)*1.12-Math.abs(r-radius)*.45;
      if(weight>score){score=weight;best={x,y};}
      if(weight>=5)return best;
    }
  }
  return best;
}
function reinforcements(g:Game){
  if(!g.arrivals?.length)return;
  const p=player(g),occupied=foes(g).map(e=>({x:e.x,y:e.y}));
  for(const r of g.arrivals)if(r.marked)occupied.push(r);
  const pending:NonNullable<Game["arrivals"]>=[];
  for(const old of g.arrivals){
    const r={...old};
    if(!r.marked&&g.clock>=r.due-.85){
      const moving=Math.hypot(g.motionX??0,g.motionY??0)>.45;
      const heading=moving?Math.atan2(g.motionY!,g.motionX!):r.angle;
      const angle=moving?heading+.2*Math.sin(r.due*4):heading;
      Object.assign(r,surround(g,angle,5.9,occupied));r.marked=true;occupied.push(r);
    }
    if(g.clock<r.due){pending.push(r);continue;}
    if(Math.hypot(r.x-p.x,r.y-p.y)<2.1){
      Object.assign(r,surround(g,r.angle,5,occupied));r.due=g.clock+.65;pending.push(r);continue;
    }
    const e=makeFoe(g.nextId++,r.kind,"normal",g.wave,r.x,r.y);
    e.xp=.38;g.actors.push(e);
  }
  g.arrivals=pending;
}
function fusion(g:Game,at:Actor,pair:number){
  g.fusionFx=[...(g.fusionFx??[]).slice(-7),{x:at.x,y:at.y,pair,until:g.clock+.36}];
}
function perfectDodge(g:Game, hero:Actor, sourceId?:number) {
  if (g.iframe <= 0 || (g.perfectLeft ?? 0) <= 0) return false;
  g.perfectLeft = 0;
  g.counterUntil=g.clock+1.4;
  g.counterTarget=g.actors.find(a=>a.id===sourceId&&a.alive&&a.rank.includes("boss"))?.id;
  if(g.evolution==="flow"&&hero.classId==="assassin")g.dodgeCd=0;
  gain(g,hero.classId==="assassin"?40:20);
  if(g.runes?.includes(47))hero.hp=Math.min(hero.maxHp,hero.hp+2);
  if(g.runes?.includes(52))g.assuredUntil=g.clock+1;
  if(g.runes?.includes(58))g.dodgeCd*=.5;
  if(g.runes?.includes(56))for(const foe of foes(g).filter(e=>Math.hypot(e.x-hero.x,e.y-hero.y)<4).slice(0,3))applyStatus(foe,"shock",2);
  if(g.fused?.[2])fusion(g,hero,2);
  impact(g, hero, 0, "dodge");
  return true;
}

function impact(g:Game,a:Actor,value:number,style:"crit"|"hit"|"hurt"|"dodge", heavy=false,cue?:ImpactCue){
  if(g.zone!=="dungeon")return;
  g.impacts=[...(g.impacts??[]).slice(-17),{x:a.x,y:a.y,until:g.clock+.52,value,style,heavy,cue}];
  if(style==="hurt") g.combo = undefined;
  if(style==="dodge"){
    if(!g.slowTime){
      a.stamina=Math.min(a.maxStamina,a.stamina+1+(originOf(a.weapon)===4?2:0));
      if(g.fused?.[2]&&a.alive)a.hp=Math.min(a.maxHp,a.hp+(g.fused[2]===2?8:3));
    }
    g.slowTime=g.runes?.includes(16) ? .65:.34;
    if(g.runes?.includes(16))g.attackCd=0;
    if(g.runes?.includes(17)){
      a.hp=Math.min(a.maxHp,a.hp+5);
      a.mana=Math.min(a.maxMana,a.mana+4);
    }
  }
  else g.stopTime=Math.max(g.stopTime??0,cue==="break"||cue==="execute"?.115:heavy ? .078 : style==="crit"? .061:.022);
}







export const regions = [
  ["遗忘森林","Lost Grove","腐化树王","Briar King","#b6e67e","spider","brute","翠枝","Briar"],
  ["废弃矿洞","Sunken Mine","水晶巨像","Crystal Golem","#65efd9","goblin","brute","晶脉","Geode"],
  ["幽灵城堡","Hollow Keep","堕落骑士","Fallen Knight","#e3acff","skeleton","champion","暮影","Gloam"],
  ["熔岩深渊","Cinder Forge","熔岩巨兽","Cinder Beast","#ff8a48","orc","orc","熔心","Cinder"],
  ["冰封神殿","Frost Temple","冰霜女王","Frost Queen","#97eaff","wraith","wraith","霜华","Frost"],
  ["虚空圣域","Astral Vault","虚空领主","Void Regent","#d597ff","cultist","cultist","星陨","Astral"],
  ["深海遗迹","Drowned Ruins","沉舟之主","Tidebreaker","#58f2ff","wraith","champion","深潮","Tidal"]
] as const;
export function regionIndex(w:number){return Math.floor((Math.max(w,1)-1)/5)%regions.length;}
type TerrainProp={x:number;y:number;cell:number;due?:number};
type Chamber={x:number;event:12|13|14;open?:boolean;done?:boolean;deadline?:number;step?:number};
export const racePoints=[[16.5,14.5],[16.5,7.5],[21.5,10.5]] as const;
function scatter(g:Game){
  g.chamber=undefined;g.glide=undefined;g.terrain=[];
  if(g.wave%5===0)return;
  const p=player(g),k=regionIndex(g.wave);
  const surface=[8,6,5,9,10,8,10][k]!;
  const cells=[0,1,2,3,5,6,surface,surface,1,0];
  for(const cell of cells){
    for(let n=0;n<32;n++){
      const x=6.5+Math.floor(Math.random()*21),y=4.5+Math.floor(Math.random()*13);
      if(solid(g,x,y)||Math.hypot(x-p.x,y-p.y)<3||Math.hypot(x-16.5,y-10.5)<3||
        g.actors.some(a=>Math.hypot(a.x-x,a.y-y)<1.6)||g.terrain.some(a=>Math.hypot(a.x-x,a.y-y)<2.2))continue;
      g.terrain.push({x,y,cell});break;
    }
  }
}
function terrainTick(g:Game,p:Actor,dt:number,interact:boolean){
  if(!g.terrain?.length||g.shopOpen)return;
  let ice=false,used=false;
  g.terrain=g.terrain.map(a=>{
    const d=Math.hypot(p.x-a.x,p.y-a.y);
    if(a.cell<4){
      if(!((g.dash>0&&d<.86)||(interact&&!used&&d<1.35)))return a;
      used=true;
      if(a.cell===0){
        g.hazards.push({x:a.x,y:a.y,r:1.7,kind:"vent",arm:.85,life:1.25,tick:.2});
        return {...a,cell:11,due:g.clock+.85};
      }
      if(a.cell===1)for(const e of foes(g))if(Math.hypot(a.x-e.x,a.y-e.y)<2)applyStatus(e,"stun",.85);
      if(a.cell===2)gain(g,12);
      if(a.cell===3)g.gold+=6;
      return {...a,cell:11};
    }
    if(a.cell===11&&a.due&&a.due<=g.clock){
      for(const e of foes(g))if(Math.hypot(a.x-e.x,a.y-e.y)<1.7)pulse(g,e,22+g.wave);
      return {...a,due:undefined};
    }
    if(a.cell===10&&d<1.12)ice=true;
    if((a.due??0)>g.clock)return a;
    if((a.cell===5||a.cell===6)&&d<(a.cell===5?.87:1.8)){
      const rock=a.cell===6,arm=rock?.95:.6;
      g.hazards.push({x:rock?p.x:a.x,y:rock?p.y:a.y,r:rock?1.18:.86,kind:"vent",arm,life:arm+.45,tick:rock?.2:0});
      return {...a,due:g.clock+4};
    }
    if((a.cell===8||a.cell===9)&&d<1.05){
      hurtByHazard(g,p,a.cell===9?4:2);
      return {...a,due:g.clock+.8};
    }
    return a;
  });
  if(ice&&!g.dash){
    const v=g.glide??{x:0,y:0};
    const x=.8*v.x+.2*(g.motionX??0),y=.8*v.y+.2*(g.motionY??0);
    const scale=Math.min(1,3.5/(Math.hypot(x,y)||1));
    g.glide={x:x*scale,y:y*scale};
  }else g.glide=undefined;
}
function visitChamber(g:Game,p:Actor,interact:boolean){
  if(!g.chamber)return;
  const room=g.chamber={...g.chamber};
  if(room.done)return;
  if(!room.open){
    if(interact&&Math.hypot(p.x-room.x,p.y-17.5)<1.65){
      room.open=true;g.tiles=g.tiles.slice();
      for(let y=17;y<=20;y++)for(let dx=y===17?0:-1;dx<=(y===17?0:1);dx++){
        const i=idx(Math.floor(room.x)+dx,y);
        g.tiles[i]=1;g.visible[i]=g.explored[i]=true;
      }
      L(g,"The wall gives way. Enter the chamber.","石墙碎裂，暗室已开启。");
    }
    return;
  }
  if(room.deadline){
    const point=racePoints[room.step??0]!;
    if(g.clock>=room.deadline){room.done=true;L(g,"Time expired.","试炼超时。");}
    else if(Math.hypot(p.x-point[0],p.y-point[1])<1){
      room.step=(room.step??0)+1;
      if(room.step===racePoints.length){room.done=true;g.gold+=45;L(g,"Trial cleared · +45 gold","试炼完成 · +45 金币");}
    }
    return;
  }
  if(!interact||Math.hypot(room.x-p.x,19.5-p.y)>1.25)return;
  if(room.event===14){room.deadline=g.clock+9;room.step=0;return;}
  if(room.event===13){
    if(g.gold<15||p.hp>=p.maxHp)return;
    g.gold-=15;p.hp=Math.min(p.maxHp,p.hp+20);
    L(g,"Tonic purchased · −15 gold","购入药剂 · −15 金币");
  }else{
    if(p.hp<=8)return;
    p.hp-=8;g.gold+=50;L(g,"Blood pact · +50 gold","血契 · +50 金币");
  }
  room.done=true;
}

function spawnWave(g: Game) {
  g.companion=undefined;
  scatter(g);
  g.wardUsed=false;
  if(g.runes?.includes(37))player(g).stamina=Math.min(player(g).maxStamina,player(g).stamina+5);
  if(g.wave%5===0&&g.runes?.includes(59)){
    const h=player(g); h.hp=Math.min(h.maxHp,h.hp+10);h.mana=h.maxMana;
  }
  if(g.runes?.includes(11)){
    const hero=player(g);
    hero.hp=Math.min(hero.maxHp,hero.hp+4);
  }
  const w = Math.max(1, g.wave);
  const angle=APPROACH[Math.floor(Math.random()*8)]!.angle+Math.random()*.6;
  g.guardianEntry=undefined;g.execution=undefined;g.counterUntil=undefined;g.counterTarget=undefined;
  g.arrivals=[];g.pursuit=0;g.falls=[];g.contract=undefined;
  const index=regionIndex(w), area=regions[index];
  if(w%5===0){
    const spot=surround(g,angle,6.1,[]);
    const b=makeFoe(g.nextId++,area[6],w%15===0?"elite-boss":"boss",w,spot.x,spot.y);
    if(w%15===0)addEliteAffix(b,w);
    b.name="guardian-"+index;
    b.maxHp=b.hp=Math.max(Math.round(b.hp*1.85),160+w*5);
    g.guardianEntry=g.clock+.92;
    b.mana=1.35;b.phase=1;b.cycle=0;
    g.actors.push(b);
    L(g,"Guardian · "+area[3],"区域首领 · "+area[2]);
    return;
  }
  const count=Math.min(24,4+Math.floor(w/2));
  const first=Math.min(count-1,w<4?3:4);
  const occupied:{x:number;y:number}[]=[];
  for(let i=0;i<count;i++){
    const kind=i===1?(index%2?"wraith":"cultist"):i%4===0?area[5]:rollFoe(w);
    if(i<first){
      const spot=surround(g,angle+i*Math.PI*2/first+(Math.random()-.5)*.32,5.3+Math.random()*1.1,occupied);
      occupied.push(spot);
      const e=makeFoe(g.nextId++,kind,i===2&&w>=3&&w%2===1?"elite":"normal",w,spot.x,spot.y);
      if(e.rank==="elite")addEliteAffix(e,w);
      e.xp=.68;g.actors.push(e);
    }else{
      const j=i-first;
      g.arrivals.push({kind,angle:angle+2.4*(j+1),due:g.clock+1.85+j*Math.max(.38,1.12-w*.035),x:0,y:0,marked:false});
    }
  }
  if(w>=2&&Math.random()<.35){
    const bounty=Math.random()<.5;
    g.contract={target:bounty?g.actors[g.actors.length-first+1]!.id:null,until:g.clock+(bounty?9:12)};
  }
  L(g,"Wave "+w+" · Encirclement. Watch the amber markers.","第 "+w+" 波 · 多路包夹，留意金色增援标记。");
































}

function spawnHazard(g: Game) {
  if (g.hazards.length >= 3) return;
  const p = player(g);
  const region=regionIndex(g.wave);
  const kind: Hazard["kind"] = g.arena===2?"vent":region===0||region===4||region===6 ? "seep" : region===1||region===3 ? "vent" : g.wave%2?"vent":"seep";
  const cx = (MAP_W - 1) / 2;
  const cy = (MAP_H - 1) / 2;
  let x = cx;
  let y = cy;
  for (let n = 0; n < 8; n++) {
    const spot = ovalRim(Math.random() * Math.PI * 2);
    const pull = kind === "vent" ? 0.42 : 0.72;
    x = cx + (spot.x - cx) * pull;
    y = cy + (spot.y - cy) * pull;
    if (!solid(g,x,y)&&Math.hypot(x - p.x, y - p.y) > 2.4) break;
  }
  if(solid(g,x,y))return;
  g.hazards.push({
    x,
    y,
    r: [1.45,1.7,1.35,1.25,1.6,1.5,1.8][region],
    kind,
    life: kind === "seep" ? 8 : 1.7,
    arm: kind==="vent" ? (region===3 ? .93 : 1.15) : 0,
    tick: 0.4,
  });
  if (kind === "seep") L(g, "Night seep pools on the floor.", "地上渗出一片夜水。");
  else L(g, "A crack lights. Move.", "一条裂隙在亮。躲开。");
}

function doveRescue(g:Game,a:Actor){
  if(a.kind!=="player"||a.hp>0||g.pet!=="dove"||!g.guard)return;
  g.guard=false;a.hp=Math.min(a.maxHp,1+Math.floor((g.petBond??0)/2));
  g.iframe=Math.max(g.iframe,1);
  L(g,"Mercy dove saved you!","赦鸽挡下致命一击！");
}
function companionTick(g:Game,p:Actor,dt:number){
  const id=g.pet;
  if(!id||!p.alive||g.execution)return;
  const c:NonNullable<Game["companion"]>=g.companion={...(g.companion??{x:p.x-.7,y:p.y+.45,next:g.clock+.6,left:false})};
  const dx=p.x+(g.aimX<0?.78:-.78)-c.x,dy=p.y+.56-c.y;
  const d=Math.hypot(dx,dy);
  const follow=d>5?1:Math.min(1,dt*7);
  c.x+=dx*follow;c.y+=dy*follow;
  if(c.hit&&g.clock-c.hit.at>.32)c.hit=undefined;
  if(!c.hit)c.left=g.aimX<0;
  if(c.next>g.clock||g.fork||g.rest||(g.guardianEntry??0)>g.clock)return;
  const near=foes(g).filter(e=>Math.hypot(e.x-p.x,e.y-p.y)<(g.awake?6:4.5))
    .sort((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y));
  const target=near[0];
  if(!target){c.next=g.clock+.16;return;}
  const level=petLevel(g.petXp??0),bond=g.petBond??0;
  const damage=level+(id==="dragon"?4:id==="rat"?2:1)+(bond>=5?1:0);
  c.left=target.x<c.x;c.hit={x:target.x,y:target.y,at:g.clock};
  c.next=g.clock+(id==="rat"?1.65:2.1)*(g.awake?.58:1);
  if(id==="dragon")gain(g,2);
  if(id==="dove"&&bond>=5)p.stamina=Math.min(p.maxStamina,p.stamina+1);
  if(id==="moth"&&bond>=5)applyStatus(target,"slow",.55);
  pulse(g,target,damage+(g.awake?3:0));
  if(id==="dragon"&&level>=5&&near[1])pulse(g,near[1],Math.ceil(damage*.6));
}

function hurtByHazard(g: Game, p: Actor, dmg: number) {
  if (!p.alive || g.iframe > 0 || (g.hurtUntil??0)>g.clock) return;
  g.hurtUntil=g.clock+.32;
  dmg=incoming(g,dmg-(g.runes?.includes(35)?3:0));
  p.hp -= dmg;doveRescue(g,p);
  impact(g,p,dmg,"hurt");
  g.shake = 1;
  if (p.hp <= 0) {
    p.hp = 0;
    p.alive = false;
    finishRun(g);
    L(g, "The floor finishes you.", "你倒在地牢的地面上。");
  }
}

function stashChest(g: Game, chest: Actor) {
  const tier = Math.max(1, Math.round(chest.xp) || g.wave);
  if (!giveItem(g, freshItem(g, { id: "", kind: "sealed", tier, cacheRoll:chest.cacheRoll, relic:chest.name==="guardian chest" }))) {
    L(g, "Pocket full. The chest stays shut.", "口袋满了，宝箱还关着。");
    return;
  }
  chest.alive = false;
  L(g, "Sealed chest packed. Open it at the hearth.", "未开的宝箱收好了。回家在炉火边打开。");
}

function arenaTiles(arena:number){
  const tiles=new Array<Tile>(MAP_W*MAP_H).fill(0);
  for(let y=0;y<MAP_H;y++)for(let x=0;x<MAP_W;x++){
    const u=Math.abs(x-16),v=Math.abs(y-10);
    const inside=arena===0?u<=14&&v<=4:arena===1?u<=11&&v<=8&&u+v<=15:(u/12)**2+(v/8)**2<=1;
    if(inside)tiles[idx(x,y)]=1;
  }
  tiles[idx(16,11)]=2;
  return tiles;
}
function spawnFloor(prev: Actor | null, floor: number, nextId: number, classId: ClassId, gold = 0, lang: Lang = "en"): Game {
  const arena=Math.floor(Math.random()*3);
  const tiles=arenaTiles(arena);
  const cx=(MAP_W-1)/2,cy=(MAP_H-1)/2;
  const stairX = Math.floor(cx);
  const stairY = Math.floor(cy) + 1;
  tiles[idx(stairX, stairY)] = 2;
  let id = nextId;
  const hero = prev
    ? { ...prev, x: cx, y: cy - 0.4, alive: true, statuses: prev.statuses.map((s) => ({ ...s })) }
    : makeHero(classId, id++, cx, cy - 0.4);
  const startGold = prev ? gold : applyMeta(hero);
  const actors: Actor[] = [hero];
  actors.push({ ...makeHero("knight", id++, cx + 1.6, cy), kind: "merchant", name: "vault merchant", hp: 1, maxHp: 1, atk: 0, def: 0 });
  const g: Game = {
    arena,floor, tiles, visible: [], explored: new Array(MAP_W * MAP_H).fill(false), actors, playerId: hero.id,
    messages:[lang==="zh"?"每五波挑战区域首领，击败后可撤离。":"A guardian every five waves. Win to extract."],
    turn: 0, over: false, shake: 0, score: (floor - 1) * 100 + hero.xp, best: loadBest(), nextId: id,
    gold: startGold, battleId: null, shopOpen: false, shopNear: false, offers: rollOffers(floor), lang, embersGained: 0,
    clock: 0, lootAt: 0, iframe: 0, dash: 0, dashX: 1, dashY: 0, attackCd: 0, dodgeCd: 0, aimX: 1, aimY: 0,
    zone: "dungeon",
    pocket: Array.from({ length: POCKET_MAX }, () => null),
    quick: [null, null],
    place: null,
    focus: null,
    favor: "none",
    pet: null,
    guard: false,
    wave: 1,
    rest: false,
    shots: [],
    basinShots: [],
    basinImpacts: [],
    hazards: [],
  };
  spawnWave(g);
  refreshFov(g);
  return g;
}
export function newGame(classId: ClassId = "knight", lang: Lang = loadLang()) {
  saveLang(lang);
  return spawnTown(classId, lang);
}

const SAVE_KEY = "rogue-save";
const CLASS_IDS: ClassId[] = ["knight", "archer", "wizard", "assassin", "cleric", "berserker", "fatfish", "hajimi"];

function keepItem(it: Item | null): Item | null {
  if (!it || typeof it !== "object" || !("kind" in it)) return null;
  if (it.kind === "weapon" && it.weapon) return cloneItem(it);
  if (it.kind === "armor" && it.armor) return cloneItem(it);
  if (it.kind === "charm" && it.charm) return cloneItem(it);
  if (it.kind === "potion" || it.kind === "tonic" || it.kind === "book" || it.kind === "fish" || it.kind === "sealed") return cloneItem(it);
  return null;
}

type Checkpoint = { classId: ClassId; version?: number; gold?: number; pocket?: unknown[] };
function validCheckpoint(data: Checkpoint) {
  return CLASS_IDS.includes(data.classId)
    && (data.version == null || data.version === 1 || data.version === 2)
    && (data.gold == null || Number.isFinite(data.gold))
    && (data.pocket == null || Array.isArray(data.pocket));
}
export function loadProgress() {
  return readSlot(SAVE_KEY, validCheckpoint) ?? readSlot(SAVE_KEY + "-backup", validCheckpoint);
}

export function clearProgress() {
  try {
    localStorage.removeItem(SAVE_KEY);
    localStorage.removeItem(`${SAVE_KEY}-backup`);
  } catch {
    /* ignore */
  }
}

export function saveProgress(g: Game) {
  const p = player(g);
  const data = {
    version: 2,
    classId: p.classId,
    gold: g.gold,
    cropJob:g.cropJob, trade:g.trade,sold:g.sold,
    xp: p.xp,
    hp: p.hp,
    maxHp: p.maxHp,
    atk: p.atk,
    def: p.def,
    stamina: p.stamina,
    maxStamina: p.maxStamina,
    mana: p.mana,
    maxMana: p.maxMana,
    skills: p.skills,
    weapon: p.weapon,
    armor: p.armor,
    charm: p.charm,
    pocket: g.pocket,
    quick: g.quick,
  };
  return writeSlot(SAVE_KEY, data, validCheckpoint);
}

export function continueGame(lang: Lang = loadLang()): Game {
  saveLang(lang);
  const raw = loadProgress() as {
    classId: ClassId;
    cropJob?:Game["cropJob"];trade?:Weapon;sold?:boolean;
    gold?: number;
    xp?: number;
    hp?: number;
    maxHp?: number;
    atk?: number;
    def?: number;
    stamina?: number;
    maxStamina?: number;
    mana?: number;
    maxMana?: number;
    skills?: SkillId[];
    weapon?: Weapon;
    armor?: Armor | null;
    charm?: Charm | null;
    pocket?: (Item | null)[];
    quick?: [number | null, number | null];
  } | null;
  const g = spawnTown(raw?.classId ?? "knight", lang);
  if (!raw) return g;
  g.cropJob=raw.cropJob;g.trade=raw.trade;g.sold=raw.sold;
  const p = player(g);
  if (typeof raw.maxHp === "number") {
    p.maxHp = raw.maxHp;
    p.hp = Math.min(raw.hp ?? raw.maxHp, raw.maxHp);
  }
  if (typeof raw.atk === "number") p.atk = raw.atk;
  if (typeof raw.def === "number") p.def = raw.def;
  if (typeof raw.maxStamina === "number") {
    p.maxStamina = raw.maxStamina;
    p.stamina = Math.min(raw.stamina ?? raw.maxStamina, raw.maxStamina);
  }
  if (typeof raw.maxMana === "number") {
    p.maxMana = raw.maxMana;
    p.mana = Math.min(raw.mana ?? raw.maxMana, raw.maxMana);
  }
  if (typeof raw.xp === "number") p.xp = raw.xp;
  if (raw.weapon?.name) p.weapon = { ...raw.weapon };
  p.armor = raw.armor ? { ...raw.armor } : null;
  p.charm = raw.charm ? { ...raw.charm } : null;
  if (Array.isArray(raw.skills)) p.skills = raw.skills.filter((s) => s in SKILL_INFO);
  if (typeof raw.gold === "number") g.gold = raw.gold;
  if (Array.isArray(raw.pocket)) {
    g.pocket = Array.from({ length: POCKET_MAX }, (_, i) => keepItem(raw.pocket?.[i] ?? null));
  }
  if (Array.isArray(raw.quick)) g.quick = [raw.quick[0] ?? null, raw.quick[1] ?? null];
  discover([...g.pocket,...loadChest(),{id:"",kind:"weapon",weapon:p.weapon},p.armor?{id:"",kind:"armor",armor:p.armor}:null]);
  L(g, "Your progress is still here.", "进度还在。你回到了城镇。");
  return g;
}

function carve(tiles: Tile[], x: number, y: number, w: number, h: number) {
  for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) tiles[idx(xx, yy)] = 1;
}

function spawnTown(classId: ClassId, lang: Lang): Game {
  const tiles = new Array<Tile>(MAP_W * MAP_H).fill(0);
  carve(tiles, 4, 9, 26, 2);
  carve(tiles, 5, 8, 8, 1);
  carve(tiles, 15, 8, 5, 1);
  carve(tiles, 22, 8, 7, 1);
  carve(tiles, 4, 11, 7, 1);
  carve(tiles, 21, 11, 7, 1);
  carve(tiles, 25, 17, 2, 1);
  carve(tiles, 6, 7, 2, 2);
  carve(tiles, 10, 7, 2, 2);
  carve(tiles, 16, 7, 2, 2);
  carve(tiles, 26, 7, 3, 2);
  carve(tiles, 6, 11, 1, 7);
  carve(tiles, 5, 13, 3, 2);
  carve(tiles, 16, 11, 2, 3);
  carve(tiles, 23, 11, 2, 1);
  carve(tiles, 26, 11, 2, 2);
  carve(tiles, 27, 13, 1, 4);
  carve(tiles, 27, 14, 6, 2);
  carve(tiles, 23, 17, 4, 1);
  carve(tiles, 26, 16, 1, 1);
  tiles[idx(16, 13)] = 2;
  const hero = makeHero(classId, 1, 17, 10.15);
  const gold = applyMeta(hero);
  const actors: Actor[] = [
    hero,
    { ...makeHero("knight", 2, 27.5, 7.7), kind: "merchant", name: "vault merchant", hp: 1, maxHp: 1, atk: 0, def: 0 },
    { ...makeHero("knight", 3, 6.5, 7.65), kind: "potion", name: "hearth", hp: 1, maxHp: 1, atk: 0, def: 0 },
    { ...makeHero("knight", 4, 11, 7.65), kind: "potion", name: "kennel", hp: 1, maxHp: 1, atk: 0, def: 0 },
    { ...makeHero("knight", 5, 6.5, 14.1), kind: "potion", name: "farm", hp: 1, maxHp: 1, atk: 0, def: 0 },
    { ...makeHero("knight", 6, 23.8, 17.45), kind: "potion", name: "casino", hp: 1, maxHp: 1, atk: 0, def: 0 },
    { ...makeHero("knight", 7, 30.4, 15), kind: "potion", name: "dock", hp: 1, maxHp: 1, atk: 0, def: 0 },
    { ...makeHero("knight", 8, 17, 7.5), kind: "potion", name: "tailor", hp: 1, maxHp: 1, atk: 0, def: 0 },
  ];
  const g: Game = {
    floor: 0,
    tiles,
    visible: new Array(MAP_W * MAP_H).fill(false),
    explored: new Array(MAP_W * MAP_H).fill(false),
    actors,
    playerId: hero.id,
    messages: [lang === "zh" ? "北边屋子可以换身份。南边楼梯进地牢。倒下会回到这里。" : "The north room changes who you are. South stairs enter the dungeon. If you fall, you wake up here."],
    turn: 0, over: false, shake: 0, score: 0, best: loadBest(), nextId: 9,
    gold, battleId: null, shopOpen: false, shopNear: false, offers: rollOffers(1), lang, embersGained: 0,
    clock: 0, lootAt: 0, iframe: 0, dash: 0, dashX: 1, dashY: 0, attackCd: 0, dodgeCd: 0, aimX: 0, aimY: 1,
    zone: "town",
    pocket: Array.from({ length: POCKET_MAX }, () => null),
    quick: [null, null],
    place: null,
    focus: null,
    favor: "none",
    pet: null,
    guard: false,
    wave: 0,
    rest: false,
    shots: [],
    basinShots: [],
    basinImpacts: [],
    hazards: [],
  };
  for (let i = 0; i < tiles.length; i++) {
    if (tiles[i] !== 0) {
      g.visible[i] = true;
      g.explored[i] = true;
    }
  }
  return g;
}

export function setLanguage(g: Game, lang: Lang): Game {
  saveLang(lang);
  const next = clone(g);
  next.lang = lang;
  return next;
}

function gainXp(g: Game, amount: number) {
  const p = player(g);
  p.xp += amount;
  const level = 1 + Math.floor(p.xp / 18);
  const prev = 1 + Math.floor((p.xp - amount) / 18);
  if (level > prev) {
    p.maxHp += 4;
    p.hp = Math.min(p.maxHp, p.hp + 6);
    p.atk += 1;
    L(g, `Stronger. Attack ${power(p)}, life ${p.maxHp}.`, `变得更强。攻击 ${power(p)}，生命 ${p.maxHp}。`);
  }
}
function xpFor(rank: Rank, kind: Kind) {
  const base = kind === "rat" || kind === "spider" ? 2 : kind === "skeleton" || kind === "goblin" ? 4 : kind === "cultist" || kind === "orc" ? 6 : kind === "champion" ? 10 : 8;
  return rank === "elite" ? base * 2 : rank === "boss" ? base * 4 : rank === "elite-boss" ? base * 6 : base;
}
function killReward(g: Game, target: Actor) {
  g.chain=(g.chainUntil??0)>g.clock?(g.chain??0)+1:1;
  g.chainUntil=g.clock+3;
  const coins = (goldFor(target.rank, g.floor)+Math.min(8,g.chain-1))*(g.runes?.includes(23)?2:1) + (g.pet==="rat"?3+Math.floor(loadHome().petBond/3):0);
  if(target.rank.includes("boss")){
    g.execution={phase:target.phase??1,x:target.x,y:target.y,left:player(g).x<target.x,remaining:.62};
    g.guardianEntry=undefined;
    g.hazards=g.hazards.filter(h=>!h.fractured);
  }else{
    g.falls=[...(g.falls??[]).slice(-15),{coins,kind:target.kind,x:target.x,y:target.y,left:player(g).x<target.x,elite:target.rank==="elite",start:g.clock}];
  }
  const job=g.contract;
  if(job&&!job.paid&&job.until>g.clock&&(job.target===null?g.chain>=3:job.target===target.id)){
    g.gold+=18;
    g.contract={...job,paid:true,until:g.clock+1.6};
    L(g,"Contract fulfilled · +18 gold","委托完成 · +18 金币");
  }

  const hero=player(g);
  const set=activeSet(hero),legend=legendary(hero);
  if(hero.alive){
    hero.hp=Math.min(hero.maxHp,hero.hp+(set===0?2:0)+(legend==="cleric"?3:0));
    hero.stamina=Math.min(hero.maxStamina,hero.stamina+(set===4?3:0)+(legend==="fatfish"?4:0));
    hero.mana=Math.min(hero.maxMana,hero.mana+(set===5?2:0)+(legend==="wizard"?3:0));
    if(legend==="hajimi")gain(g,3);
  }
  if(g.evolution==="flow"&&hero.classId==="berserker")hero.stamina=Math.min(hero.maxStamina,hero.stamina+3);
  if(g.runes?.includes(32))hero.stamina=Math.min(hero.maxStamina,hero.stamina+2);
  if(g.runes?.includes(39))hero.mana=Math.min(hero.maxMana,hero.mana+3);
  if(hero.alive)hero.hp=Math.min(hero.maxHp,hero.hp+(g.runes?.includes(21)?5:0)+2*stacks(g,2)+(originOf(hero.weapon)===0?2:0));
  if(target.affix==="split"){
    for(const angle of [0,Math.PI]){
      const spot=surround(g,angle,4,[]);
      const child=makeFoe(g.nextId++,"rat","normal",g.wave,spot.x,spot.y);
      child.hp=child.maxHp=Math.ceil(child.hp*.55);child.xp=.7;g.actors.push(child);
    }
  }
  const who = actorLabel(target, g.lang);
  const progress=recordKill(target.rank === "boss" || target.rank === "elite-boss", g.wave);
  if(g.pet&&progress.pet===g.pet){
    const old=petLevel(g.petXp??0);
    g.petXp=progress.companions[g.pet]!.xp;g.petBond=progress.petBond;
    if(petLevel(g.petXp)>old)L(g,g.petXp>=40?"Companion evolved!":"Companion level up!",g.petXp>=40?"伙伴进化！":"伙伴升级！");
  }
  L(g, `${who} falls. +${coins} gold.`, `${who}倒下了。+${coins} 金币。`);
  g.gold += coins;
  if (target.affix === "volatile") {
    g.hazards.push({ x: target.x, y: target.y, r: 1.35, kind: "vent", life: 0.9, arm: 0.52, tick: 0.5 });
    L(g, "The volatile foe leaves a delayed blast. Move away!", "爆裂敌人留下延迟爆炸，快离开！");
  }
  gainXp(g, xpFor(target.rank, target.kind));
  if (target.rank.includes("boss")) {
    g.actors.push({ ...makeHero("knight", g.nextId++, target.x, target.y), kind: "chest", cacheRoll:Math.random(), name:"guardian chest", hp: 1, maxHp: 1, atk: 0, def: 0, xp: g.wave });
    L(g, "Guardian cache dropped. Open at the hearth.", "首领秘匣掉落，回家在炉火旁开启。");
  }
}

function hasStatus(a: Actor, id: StatusId) {
  return a.statuses.some((s) => s.id === id && s.turns > 0);
}
function applyStatus(a: Actor, id: StatusId, turns: number) {
  const cur = a.statuses.find((s) => s.id === id);
  if (cur) cur.turns = Math.max(cur.turns, turns);
  else a.statuses.push({ id, turns });
}
function tickStatus(a: Actor, id: StatusId) {
  a.statuses = a.statuses.map((s) => (s.id === id ? { ...s, turns: s.turns - 1 } : s)).filter((s) => s.turns > 0);
}
function bleedTick(g: Game, a: Actor) {
  if (!hasStatus(a, "bleed") || !a.alive) return;
  a.hp -= 2;doveRescue(g,a);
  L(g, `${actorLabel(a, g.lang)} bleeds for 2.`, `${actorLabel(a, g.lang)}流血，受到 2 点伤害。`);
  tickStatus(a, "bleed");
  if (a.hp <= 0) {
    a.hp = 0;
    a.alive = false;
    if (a.kind === "player") {
      finishRun(g);
      L(g, "You bleed out.", "你失血而死。");
    } else killReward(g, a);
  }
}
function inflict(target: Actor, skill: SkillId) {
  const info = SKILL_INFO[skill];
  const turns = info.status === "stun" || info.status === "slow" || info.status === "ward" ? 1 : 2;
  applyStatus(target, info.status, turns);
}

export function dodgeCost(g:Game){
  return 4+(g.runes?.includes(20)?2:0)-(g.fused?.[8]??0);
}
function incoming(g:Game, amount:number){
  const has=(id:number)=>g.runes?.includes(id);
  if(g.awake&&player(g).classId==="knight")amount-=g.evolution==="flow"?7:4;
  if(has(53)&&!g.wardUsed){amount-=8;g.wardUsed=true;}
  if(has(45)&&player(g).hp<player(g).maxHp*.3)amount-=3;
  return Math.max(1, amount-2*stacks(g,5)+(has(18)?3:0)-(has(19)?4:0)+(has(23)?2:0));
}

// Secondary damage never calls strike, so it cannot recursively proc other blessings.
function pulse(g:Game, foe:Actor, amount:number){
  if(!foe.alive)return;
  foe.hp=Math.max(0,foe.hp-amount);
  foe.flashUntil=g.clock+.05;
  g.impacts=[...(g.impacts??[]).slice(-17),{x:foe.x,y:foe.y,value:amount,until:g.clock+.52,style:"hit"}];
  if(!foe.hp){foe.alive=false;killReward(g,foe);}
}
export const awakenings:Record<ClassId,readonly [string,string,string,string,string]> = {
  knight:["斗志","Valor","重击加速蓄能。觉醒减伤 4，普攻破甲。","Finishers charge faster. Take 4 less damage and expose foes.","#ffd488"],
  archer:["专注","Focus","远距离蓄能更快。觉醒箭矢弹射至两名敌人。","Charge faster at range. Arrows ricochet to two foes.","#83edab"],
  wizard:["奥能","Arcana","施法加速蓄能。觉醒回满法力，普攻轮换灼烧、冰缓与雷击。","Casting charges faster. Refill mana and cycle fire, frost and shock.","#be9bff"],
  assassin:["暗影","Shadow","完美闪避加速蓄能。觉醒闪避冷却减半，闪避后普攻必暴。","Perfect dodges charge faster. Half dodge cooldown and guaranteed post-dodge crits.","#e8a2ff"],
  cleric:["圣辉","Grace","施法加速蓄能。觉醒回复 8 生命，普攻吸取 1 生命。","Casting charges faster. Heal 8 HP and drain 1 HP per hit.","#fff3ac"],
  berserker:["怒气","Fury","低血量蓄能更快。觉醒普攻间隔缩短 35%，半血以下伤害 +25%。","Charge faster at low HP. Attack interval −35%, +25% damage below half HP.","#ff815c"],
  hajimi:["星灵降临","Starlight","觉醒时攻速提升，普攻附加感电。","Faster hits inflict shock.","#f5a6ff"],
  fatfish:["锅气","Basin heat","接盆加速蓄能。暴走时近战震荡，飞盆扩大溅射，攻速加快。","Catch basins to charge faster. Frenzy speeds attacks, adds melee shockwaves and widens splash.","#77ecff"]
};
export const ultimates={
  knight:["王庭裁决","Crown Verdict","近身震击破甲","Close armor break","重击震晕小怪","Finishers stun lesser foes","觉醒时格挡减伤再加 3","Awakened guard absorbs 3 more"],
  archer:["星落箭雨","Starfall","箭雨标记至多 6 个目标","Mark up to six foes","远距普攻 +5","Distant hits +5","远距命中额外蓄能 5","Distant hits charge +5"],
  wizard:["三相风暴","Triad Storm","范围灼烧、减速及感电","Burn, slow and shock","感电目标额外受伤 5","Shocked targets take +5","重击回复 5 法力","Finishers recover 5 mana"],
  assassin:["夜幕处决","Nightfall","斩击生命比例最低的敌人","Execute lowest HP fraction","半血以下目标受伤 +8","Targets below half HP take +8","完美闪避刷新闪避冷却","Perfect dodges reset dash"],
  cleric:["群星圣域","Sanctum","回血并冲击周围敌人","Heal and blast nearby foes","满血攻击 +6","Full-health hits +6","重击回复 2 生命","Finishers heal 2 HP"],
  berserker:["赤焰旋风","Red Cyclone","环斩附加流血","Whirl and inflict bleed","重击 +9","Finishers +9","击杀回复 3 体力","Kills restore 3 stamina"],
  hajimi:["九星坠落","Nine Stars","星雨轰击最多九名敌人","Strike up to nine targets","第三击 +6 伤害","Finisher +6 damage","第三击回复 2 体力","Finisher restores 2 stamina"],
  fatfish:["泰山压顶","Basin Quake","砸盆震晕或飞盆齐射","Stunning slam or basin salvo","重击或飞盆命中 +7","Finishers or basin hits +7","接盆回复 2 生命","Catches heal 2 HP"]
} as const;
export function specialize(g:Game,path:"burst"|"tempo"):Game{
  if(g.zone!=="dungeon"||!g.rest||g.wave<10||!g.evolution||g.mastery)return g;
  return {...g,mastery:path};
}
export function ultimateName(g:Game,hero:Actor){
  return hero.classId==="fatfish"&&g.fatfishMode==="ranged"?(g.lang==="zh"?"万盆归宗":"Basin Salvo"):ultimates[hero.classId][g.lang==="zh"?0:1];
}
export function ultimatePreview(g:Game,p:Actor){
  const id=p.classId;
  const toss=id==="fatfish"&&g.fatfishMode==="ranged";
  const [range,cap,base]=toss?[7,6,24]:({
    knight:[3.4,8,32],archer:[7,6,23],wizard:[5,6,22],assassin:[6,1,54],
    cleric:[4,6,19],berserker:[3,10,34],hajimi:[6,9,25],fatfish:[3.6,8,36]
  } as const)[id];
  const distance=(a:Actor)=>Math.hypot(a.x-p.x,a.y-p.y);
  const targets=foes(g).filter(a=>distance(a)<=range)
    .sort((a,b)=>id==="assassin"?a.hp/a.maxHp-b.hp/b.maxHp:distance(a)-distance(b)).slice(0,cap);
  const healing=id==="cleric"?Math.min(12,Math.max(0,p.maxHp-p.hp)):0;
  return {targets,healing,range,base,toss};
}
function unleash(g:Game,p:Actor){
  const id=p.classId;
  const {targets,healing,range,base,toss}=ultimatePreview(g,p);
  if(!targets.length&&!healing){
    L(g,"Move closer. Ultimate still ready.","靠近敌人再释放，终极技能仍可使用。");
    return;
  }
  g.spent=true;
  g.ultFx={id,toss,x:p.x,y:p.y,start:g.clock,range,points:targets.map(({x,y})=>({x,y}))};
  g.shake=Math.max(g.shake,.75);
  g.stopTime=.055;
  p.hp+=healing;
  if(id==="assassin")g.iframe=Math.max(.35,g.iframe);
  const amount=Math.round((base+power(p)*.7)*(g.mastery==="burst"?1.4:1));
  for(const a of targets){
    if(id==="knight")applyStatus(a,"exposed",3);
    if(id==="archer")applyStatus(a,"marked",3);
    if(id==="wizard"){a.burnTicks=2;a.burnAt=g.clock+1;applyStatus(a,"slow",2);applyStatus(a,"shock",2);}
    if(id==="berserker")applyStatus(a,"bleed",3.2);
    if(id==="fatfish"&&!toss&&!a.rank.includes("boss"))applyStatus(a,"stun",1);
    pulse(g,a,amount+(id==="assassin"&&a.hp<a.maxHp*.4?25:0));
  }
  L(g,ultimateName(g,p)+"!",ultimateName(g,p)+"！");
}

export function evolve(g:Game,path:"power"|"flow"):Game{
  if(!g.rest||g.zone!=="dungeon"||g.wave<5||g.evolution)return g;
  return {...g,evolution:path};
}
function gain(g:Game,n:number){
  if(g.zone==="dungeon"&&!g.rest&&!g.awake)g.charge=Math.min(100,(g.charge??0)+n);
}
function awakenedHit(g:Game,p:Actor,t:Actor,heavy:boolean){
  const d=Math.hypot(p.x-t.x,p.y-t.y);
  if(g.evolution==="flow"){
    if(p.classId==="archer"&&d>=2.5)gain(g,5);
    if(heavy&&p.classId==="wizard")p.mana=Math.min(p.maxMana,p.mana+5);
    if(heavy&&p.classId==="cleric")p.hp=Math.min(p.maxHp,p.hp+2);
  }
  if(!g.awake){
    const accelerated=(p.classId==="archer"&&d>=2.5)||(p.classId==="berserker"&&p.hp<p.maxHp*.5);
    gain(g,7+(heavy?(p.classId==="knight"?16:7):0)+(accelerated?5:0));
    return;
  }
  switch(p.classId){
    case "hajimi":applyStatus(t,"shock",2);break;
    case "knight": applyStatus(t,"exposed",2);break;
    case "cleric": p.hp=Math.min(p.maxHp,p.hp+1);break;
    case "wizard":{
      const stage=g.element??0;
      if(stage===0){t.burnAt=g.clock+1;t.burnTicks=2;}
      if(stage===1)applyStatus(t,"slow",1.6);
      if(stage===2)applyStatus(t,"shock",2);
      g.element=(stage+1)%3;
      break;
    }
    case "archer":
    case "fatfish":{
      const bow=p.classId==="archer";
      if(!bow&&g.fatfishMode==="ranged")break;
      const near=foes(g).filter(a=>a!==t&&Math.hypot(t.x-a.x,t.y-a.y)<(bow?4:2)).slice(0,bow?2:4);
      for(const a of near){
        g.arcs=[...(g.arcs??[]).slice(-4),{x:t.x,y:t.y,tx:a.x,ty:a.y,until:g.clock+.16,fire:false}];
        pulse(g,a,bow?5:7);
      }
      break;
    }
  }
}

function onBasic(g:Game,p:Actor,t:Actor,heavy:boolean){
  const has=(id:number)=>g.runes?.includes(id);
  let extra=0;
  if(t.hp===t.maxHp){
    if(has(24))extra+=5;
    if(has(25))applyStatus(t,"slow",1.5);
  }
  if(heavy){
    if(has(26))applyStatus(t,"shock",2);
    if(has(33))applyStatus(t,"bleed",2.2);
    if(has(36))applyStatus(t,"exposed",2);
    if(has(41))p.mana=Math.min(p.maxMana,p.mana+3);
    if(has(42))extra+=4;
    if(has(49)){if(t.rank.includes("boss"))extra+=8;else applyStatus(t,"stun",.8);}
    if(has(51)&&p.hp<p.maxHp*.5)p.hp=Math.min(p.maxHp,p.hp+6);
    if(has(55)&&hasStatus(t,"slow"))extra+=10;
  }
  if(heavy&&has(48)&&t.burnTicks){extra+=14;t.burnTicks=0;}
  else if(has(6)||heavy&&has(30)){
    if(g.fused?.[9]&&t.burnTicks){extra+=g.fused[9]===2?13:5;fusion(g,t,9);}
    if(!t.burnTicks)t.burnAt=g.clock+1;
    t.burnTicks=2;
    if(g.fused?.[5]){p.mana=Math.min(p.maxMana,p.mana+(g.fused[5]===2?3:1));fusion(g,p,5);}
  }
  if(has(7))applyStatus(t,"slow",.6);
  if(has(10)&&(g.shadowUntil??0)>g.clock){
    extra+=5;
    if(g.fused?.[6]){p.hp=Math.min(p.maxHp,p.hp+(g.fused[6]===2?5:2));fusion(g,p,6);}
  }
  if(has(14)){
    g.boltCount=((g.boltCount??0)+1)%5;
    if(!g.boltCount)extra+=18;
  }
  if(heavy&&has(15))p.hp=Math.min(p.maxHp,p.hp+4);
  if(has(54))g.rain=((g.rain??0)+1)%4;
  const rain=has(54)&&g.rain===0;
  if(rain||has(50)||has(8)||heavy&&(has(12)||has(13))){
    const nearby=foes(g).filter(a=>a!==t && Math.hypot(a.x-t.x,a.y-t.y)<=3)
      .sort((a,b)=>Math.hypot(a.x-t.x,a.y-t.y)-Math.hypot(b.x-t.x,b.y-t.y));
    if(rain)for(const a of nearby.slice(0,4)){a.burnAt=g.clock+1;a.burnTicks=2;}
    if(has(50))for(const a of nearby.slice(0,2)){
      g.arcs=[...(g.arcs??[]).slice(-4),{x:t.x,y:t.y,tx:a.x,ty:a.y,until:g.clock+.16,fire:false}];
      pulse(g,a,has(8)?2:4);
    }
    if(has(8)&&nearby[0]){
      if(g.fused?.[3])fusion(g,nearby[0],3);
      if(g.fused?.[4])fusion(g,nearby[0],4);
      if(g.fused?.[4])applyStatus(nearby[0],"slow",g.fused[4]===2?2.5:1);
      g.arcs=[...(g.arcs??[]).slice(-4),{x:t.x,y:t.y,tx:nearby[0].x,ty:nearby[0].y,until:g.clock+.16,fire:!!g.fused?.[3]}];
      pulse(g,nearby[0],g.fused?.[3]===2?16:g.fused?.[3]?8:3);
    }
    if(heavy)nearby.forEach((a,i)=>{
      if(has(12)&&i<4)pulse(g,a,9);
      if(has(13)&&!a.rank.includes("boss"))applyStatus(a,"stun",1.2);
    });
  }
  return extra;
}
function strike(g: Game, attacker: Actor, target: Actor, bonus = 0, ignoreDef = 0, basic = false) {
  if (!attacker.alive || !target.alive) return;
  const atk = attacker.kind === "player" ? power(attacker) : attacker.atk;
  let dmg = Math.max(1, atk + Math.floor(Math.random() * 4) + bonus + (hasStatus(target, "shock") || hasStatus(target, "marked") ? 2 : 0) - Math.max(0, guardOf(target) - (hasStatus(target, "exposed") ? 2 : 0) - ignoreDef));
  if (hasStatus(attacker, "slow")) {
    dmg = Math.max(1, Math.ceil(dmg / 2));
    tickStatus(attacker, "slow");
  }
  if (hasStatus(target, "ward")) {
    dmg = Math.max(0, dmg - 4);
    tickStatus(target, "ward");
    L(g, "Ward softens the hit.", "守护减弱了这一击。");
  }
  if(g.zone==="dungeon" && attacker.kind==="player"){
    dmg+=2*stacks(g,0);
    if(g.awake&&attacker.classId==="berserker"&&attacker.hp<attacker.maxHp*.5)dmg=Math.ceil(dmg*1.25);
    if(g.fused?.[7]&&hasStatus(target,"slow")){dmg+=g.fused[7]===2?10:4;fusion(g,target,7);}
    if(g.runes?.includes(27)&&target.hp<target.maxHp*.3)dmg=Math.ceil(dmg*1.18);
    if(g.runes?.includes(9)&&attacker.hp<attacker.maxHp/2)dmg=Math.ceil(dmg*1.35);
    if(g.runes?.includes(18))dmg=Math.ceil(dmg*1.5);
    if(target.rank.includes("boss"))dmg=Math.round(dmg*(1+.35*stacks(g,3)));
  }
  if(attacker.affix==="rage"&&attacker.hp<attacker.maxHp*.5)dmg=Math.ceil(dmg*1.35);
  if(target.kind==="player"&&dmg>0)dmg=incoming(g,dmg-(g.runes?.includes(43)?2:0)+(g.runes?.includes(21)&&attacker.rank!=="normal"?5:0));
  // Only primary hits count. Skills, reflected damage and splash cannot advance the chain.
  let heavy = false;
  if (basic && dmg > 0 && g.zone === "dungeon" && attacker.kind === "player") {
    const id = attacker.classId;
    const limit = id === "knight" ? 4 : 3;
    const count = g.combo && g.combo.until > g.clock && g.combo.count < limit ? g.combo.count + 1 : 1;
    g.combo = {count, limit, until:g.clock + (g.runes?.includes(46) ? .6:0) + (id === "fatfish" ? 1.55 : 1.05)};
    heavy = count === limit;
    if(id==="hajimi"&&heavy){
      dmg+=g.evolution==="power"?9:3;
      if(g.evolution==="flow")attacker.stamina=Math.min(attacker.maxStamina,attacker.stamina+2);
    }
    if(g.evolution==="power"){
      if(id==="knight"&&heavy&&!target.rank.includes("boss"))applyStatus(target,"stun",.45);
      if(id==="archer"&&Math.hypot(attacker.x-target.x,attacker.y-target.y)>=2.5)dmg+=5;
      if(id==="wizard"&&hasStatus(target,"shock"))dmg+=5;
      if(id==="assassin"&&target.hp<target.maxHp*.5)dmg+=8;
      if(id==="cleric"&&attacker.hp>=attacker.maxHp)dmg+=6;
      if(id==="berserker"&&heavy)dmg+=9;
      if(id==="fatfish"&&(heavy||g.fatfishMode==="ranged"))dmg+=7;
    }
    awakenedHit(g,attacker,target,heavy);
    dmg+=onBasic(g,attacker,target,heavy);
    dmg = Math.round(dmg * (heavy ? (id === "knight" ? 1.9 : 1.45) : 1 + .1 * (count - 1)));
    if (heavy) {
      switch (id) {
        case "knight": applyStatus(target,"exposed",1.4); break;
        case "archer": applyStatus(target,"slow",.85); break;
        case "wizard": applyStatus(target,"shock",1.1); break;
        case "assassin": applyStatus(target,"bleed",1.2); break;
        case "cleric": attacker.hp = Math.min(attacker.maxHp,attacker.hp + 1); break;
        case "berserker": attacker.stamina = Math.min(attacker.maxStamina,attacker.stamina + 2); break;
        case "fatfish": if (!target.rank.includes("boss")) applyStatus(target,"stun",.28); break;
      }
    }
  }
  const crit=g.zone==="dungeon"&&attacker.kind==="player"&&dmg>0&&((basic&&(g.assuredUntil??0)>g.clock)||Math.random()<Math.min(.8,.14+(g.runes?.includes(40)&&(g.shadowUntil??0)>g.clock ? .18:0)+(g.runes?.includes(22) ? .35:0)+.12*stacks(g,4)+(attacker.weapon.rune===2?.08:0)+(originOf(attacker.weapon)===2?.12:0)));
  if(!crit&&attacker.kind==="player"&&g.runes?.includes(22))dmg=Math.ceil(dmg*.7);
  if(crit&&g.fused?.[0])fusion(g,target,0);
  if(crit&&g.runes?.includes(57))attacker.hp=Math.min(attacker.maxHp,attacker.hp+1);
  if(crit)dmg=Math.ceil(dmg*(g.fused?.[0]===2?2.8:g.fused?.[0]?2:1.6));
  if(attacker.kind==="player"&&dmg>0){
    const origin=originOf(attacker.weapon);
    if(origin===3&&target.hp<target.maxHp*.5)dmg=Math.ceil(dmg*1.3);
    if(origin===5&&target.rank.includes("boss"))dmg=Math.ceil(dmg*1.25);
    if(attacker.weapon.rarity==="legend")dmg+=3;
    if(crit&&legendary(attacker)==="assassin")dmg+=6;
  }
  let cue:ImpactCue|undefined;
  if(g.zone==="dungeon"&&attacker.kind==="player"&&dmg>0){
    const marked=g.counterTarget===target.id;
    const counter=basic&&(g.counterUntil??0)>g.clock&&(g.counterTarget==null||marked);
    if(counter){
      g.counterUntil=undefined;g.counterTarget=undefined;
      dmg=Math.ceil(dmg*1.5);
      cue="counter";
    }
    if(target.rank.includes("boss")){
      if((target.brokenUntil??0)>g.clock){
        dmg=Math.ceil(dmg*1.35);
        if(basic&&target.hp<=target.maxHp*.08){
          dmg=Math.max(dmg,target.hp);
          cue="execute";
        }
      }else if((target.braceUntil??0)<=g.clock){
        let pressure=(heavy?24:basic?10:5)+(counter?20:0);
        if(counter&&marked){
          pressure=(target.riposteUntil??0)>g.clock?60:40;
          target.riposteUntil=g.clock+6;
        }
        target.pressure=Math.min(100,(target.pressure??0)+pressure);
        if(target.pressure>=100){
          target.pressure=0;target.riposteUntil=undefined;
          target.brokenUntil=g.clock+1.8;
          target.braceUntil=g.clock+4.8;
          target.plan=undefined;target.striding=false;target.mana=1.15;
          cue="break";
          L(g,"Guard broken! +35% damage. Basic attack executes at 8% HP.","破防！伤害 +35%，剩余生命不超过 8% 时普攻处决。");
        }
      }
    }else if(heavy||counter){
      target.recoilUntil=g.clock+(target.rank==="elite"?.1:.19);
      target.striding=false;
      target.intent=undefined;
    }
  }
  target.hp-=dmg;doveRescue(g,target);
  if(dmg>0){
    target.flashUntil = g.clock + (heavy ? .075 : .05);
    impact(g,target,dmg,target.kind==="player"?"hurt":crit?"crit":"hit",heavy,cue);
    if(target.kind==="player")g.hurtUntil=g.clock+.32;
    else if(attacker.kind==="player"&&g.zone==="dungeon"&&target.hp>0){
      const dx=target.x-attacker.x,dy=target.y-attacker.y;
      const push=(cue==="counter"?.58:heavy ? .46 : crit? .38:.13)*(target.rank.includes("boss")? .22:1)/(Math.hypot(dx,dy)||1);
      slide(g,target,dx*push,dy*push);
    }
  }
  g.shake=Math.max(g.shake,target.kind==="player"? .85:cue?1:heavy ? .93 : crit? .64:.12);
  if (target.hp <= 0) {
    target.hp = 0;
    target.alive = false;
    if (target.kind === "player") {
      finishRun(g);
      L(g, `${actorLabel(attacker, g.lang)} deals ${dmg}. You fall on floor ${g.floor}.`, `${actorLabel(attacker, g.lang)}造成 ${dmg} 点伤害。你倒在第 ${g.floor} 层。`);
    } else if (attacker.kind === "player") {
      L(g, `${dmg} into the ${actorLabel(target, g.lang)}.`, `对${actorLabel(target, g.lang)}造成 ${dmg} 点伤害。`);
      killReward(g, target);
    }
  } else if (attacker.kind === "player") L(g, `${dmg} into the ${actorLabel(target, g.lang)}.`, `对${actorLabel(target, g.lang)}造成 ${dmg} 点伤害。`);
  else if (target.kind === "player") L(g, `${actorLabel(attacker, g.lang)} deals ${dmg}.`, `${actorLabel(attacker, g.lang)}造成 ${dmg} 点伤害。`);
}

function foes(g: Game) {
  return g.actors.filter((a) => a.alive && a.kind !== "player" && a.kind !== "potion" && a.kind !== "chest" && a.kind !== "merchant");
}
function nearestFoe(g: Game, range: number) {
  const p = player(g);
  let best: Actor | null = null;
  let bestD = range + 1;
  for (const e of foes(g)) {
    const d = Math.max(Math.abs(e.x - p.x), Math.abs(e.y - p.y));
    if (d > range || d >= bestD || !los(g.tiles, p.x, p.y, e.x, e.y)) continue;
    best = e;
    bestD = d;
  }
  return best;
}
function spendPool(g: Game, skill: SkillId) {
  const info = SKILL_INFO[skill];
  const p = player(g);
  const pool = info.pool === "mana" ? p.mana : p.stamina;
  if (pool < info.cost) {
    const pool = g.lang === "zh" ? (info.pool === "mana" ? "法力" : "体力") : info.pool;
    L(g, `Need ${info.cost} ${info.pool}.`, `需要 ${info.cost} 点${pool}。`);
    return false;
  }
  if (info.pool === "mana") p.mana -= info.cost;
  else p.stamina -= info.cost;
  return true;
}
function cloneItem(it: Item): Item {
  if (it.kind === "weapon") return { ...it, weapon: { ...it.weapon } };
  if (it.kind === "armor") return { ...it, armor: { ...it.armor } };
  if (it.kind === "charm") return { ...it, charm: { ...it.charm } };
  return { ...it };
}
function emptyChest(): (Item | null)[] {
  return Array.from({ length: CHEST_MAX }, () => null);
}
const CHEST_KEY = "rogue-chest";
export function loadChest(): (Item | null)[] {
  const items = emptyChest();
  try {
    const raw = JSON.parse(localStorage.getItem(CHEST_KEY) || "null") as Item[] | null;
    if (!Array.isArray(raw)) return items;
    raw.slice(0, CHEST_MAX).forEach((it, i) => {
      if (it && (it.kind === "potion" || it.kind === "tonic" || it.kind === "weapon" || it.kind === "armor" || it.kind === "charm" || it.kind === "book" || it.kind === "fish" || it.kind === "sealed")) items[i] = cloneItem(it);
    });
  } catch {
    /* ignore */
  }
  return items;
}
function saveChest(items: (Item | null)[]) {
  try {
    localStorage.setItem(CHEST_KEY, JSON.stringify(items));
  } catch {
    /* ignore */
  }
}
function giveItem(g: Game, item: Item) {
  const slot = g.pocket.findIndex((it) => !it);
  if (slot < 0) return false;
  g.pocket[slot] = item;
  if(item.kind==="weapon"||item.kind==="armor")discover([item]);
  return true;
}
function freshItem(g: Game, item: Item): Item {
  while(g.pocket.some(it=>it?.id===`i${g.nextId}`))g.nextId++;
  return { ...cloneItem(item), id: `i${g.nextId++}` };
}
function clearQuick(g: Game, index: number) {
  if (g.quick[0] === index) g.quick[0] = null;
  if (g.quick[1] === index) g.quick[1] = null;
}

export function itemLabel(it: Item, lang: Lang) {
  if (it.kind === "potion") return lang === "zh" ? `药水 +${it.heal}` : `potion +${it.heal}`;
  if (it.kind === "fish") return (lang === "zh" ? it.nameZh : it.nameEn)+(it.weight?" · "+it.weight+" kg":"");
  if(it.kind==="sealed"&&it.relic)return regions[regionIndex(it.tier)][lang==="zh"?7:8]+(lang==="zh"?"秘匣":" Cache");
  if (it.kind === "sealed") return lang === "zh" ? `未开宝箱 ${it.tier}` : `sealed chest ${it.tier}`;
  if (it.kind === "tonic") return lang === "zh" ? "凝神药" : "tonic";
  if (it.kind === "weapon") return weaponLabel(it.weapon, lang);
  if (it.kind === "armor") return lang === "zh" ? `${rarityName(it.armor.rarity, "zh")}${it.armor.nameZh} +${it.armor.bonus}` : `${rarityName(it.armor.rarity, "en")} ${it.armor.nameEn} +${it.armor.bonus}`;
  if (it.kind === "charm") {
    const stat = lang === "zh" ? (it.charm.stat === "hp" ? "生命" : it.charm.stat === "stamina" ? "体力" : "法力") : it.charm.stat;
    return lang === "zh" ? `${it.charm.nameZh} ${stat}+${it.charm.bonus}` : `${it.charm.nameEn} ${stat}+${it.charm.bonus}`;
  }
  return lang === "zh" ? `${skillName(it.skill, lang)}技能书` : `${skillName(it.skill, "en")} book`;
}

function shiftCharm(p: Actor, charm: Charm | null, dir: 1 | -1) {
  if (!charm) return;
  if (charm.stat === "hp") {
    p.maxHp = Math.max(1, p.maxHp + dir * charm.bonus);
    p.hp = dir > 0 ? Math.min(p.maxHp, p.hp + charm.bonus) : Math.min(p.hp, p.maxHp);
  } else if (charm.stat === "stamina") {
    p.maxStamina = Math.max(1, p.maxStamina + dir * charm.bonus);
    p.stamina = Math.min(p.stamina, p.maxStamina);
  } else {
    p.maxMana = Math.max(0, p.maxMana + dir * charm.bonus);
    p.mana = Math.min(p.mana, p.maxMana);
  }
}

function wearGear(g: Game, index: number) {
  const it = g.pocket[index];
  if (!it) return;
  const p = player(g);
  if (it.kind === "weapon") {
    const old = { ...p.weapon };
    p.weapon = { ...it.weapon };
    g.pocket[index] = { id: it.id, kind: "weapon", weapon: old };
    L(g, `You equip ${weaponLabel(p.weapon, "en")}.`, `你装备了${weaponLabel(p.weapon, "zh")}。`);
  } else if (it.kind === "armor") {
    const old = p.armor ? { ...p.armor } : null;
    p.armor = { ...it.armor };
    g.pocket[index] = old ? { id: it.id, kind: "armor", armor: old } : null;
    L(g, `You wear ${it.armor.nameEn}.`, `你穿上了${it.armor.nameZh}。`);
  } else if (it.kind === "charm") {
    const old = p.charm ? { ...p.charm } : null;
    shiftCharm(p, old, -1);
    p.charm = { ...it.charm };
    shiftCharm(p, p.charm, 1);
    g.pocket[index] = old ? { id: it.id, kind: "charm", charm: old } : null;
    L(g, `You clasp ${it.charm.nameEn}.`, `你戴上了${it.charm.nameZh}。`);
  }
}

export function unequip(g: Game, slot: "armor" | "charm"): Game {
  const next = clone(g);
  const p = player(next);
  const item: Item | null = slot === "armor" && p.armor ? { id: "", kind: "armor", armor: { ...p.armor } } : slot === "charm" && p.charm ? { id: "", kind: "charm", charm: { ...p.charm } } : null;
  if (!item) return next;
  if (!giveItem(next, freshItem(next, item))) {
    L(next, "Pocket full.", "口袋满了。");
    return next;
  }
  if (slot === "armor") p.armor = null;
  else {
    shiftCharm(p, p.charm, -1);
    p.charm = null;
  }
  L(next, "You take it off.", "你卸了下来。");
  return next;
}

export function usePocket(g: Game, index: number,choice:"weapon"|"armor"="weapon"): Game {
  const next = clone(g);
  const it = next.pocket[index];
  if (!it) return next;
  const p = player(next);
  if (it.kind === "potion") {
    p.hp = Math.min(p.maxHp, p.hp + it.heal);
    next.pocket[index] = null;
    clearQuick(next, index);
    L(next, `You drink a potion for ${it.heal}.`, `你喝下药水，回复 ${it.heal}。`);
  } else if (it.kind === "tonic") {
    p.stamina = Math.min(p.maxStamina, p.stamina + 6);
    p.mana = Math.min(p.maxMana, p.mana + 6);
    next.pocket[index] = null;
    clearQuick(next, index);
    L(next, "The tonic steadies you.", "凝神药稳住了体力与法力。");
  } else if (it.kind === "fish") {
    p.hp = Math.min(p.maxHp, p.hp + it.heal);
    next.pocket[index] = null;
    clearQuick(next, index);
    L(next, `You eat the ${it.nameEn}.`, `你吃了${it.nameZh}。`);
  } else if (it.kind === "sealed") {
    if (next.zone !== "town" || next.focus !== "hearth") {
      L(next, "Open it at the hearth.", "在炉火边才能打开。");
      return next;
    }
    next.pocket[index] = null;
    clearQuick(next, index);
    if(it.relic){
      const roll=it.cacheRoll??Math.random(),rarity=cacheRarity(roll);
      const origin=regionIndex(it.tier),area=regions[origin]!;
      if(choice==="armor"){
        const armor:Armor={origin,rarity,bonus:rarity==="legend"?5:rarity==="epic"?4:3,
          nameZh:area[7]+"战甲",nameEn:area[8]+" Plate"};
        next.pocket[index]=freshItem(next,{id:"",kind:"armor",armor});
        L(next,"Recovered "+armor.nameEn,"取得 "+armor.nameZh);
      }else{
      const weapon:Weapon={name:"relic-"+regionIndex(it.tier),rarity,classId:p.classId,bonus:RARITY_BONUS[rarity]+1,rune:Math.floor(Math.random()*etchings.length)};
      if(roll<.06){weapon.sovereign=true;weapon.bonus+=3;}
      next.pocket[index]=freshItem(next,{id:"",kind:"weapon",weapon});
      L(next,"Recovered "+weaponLabel(weapon,"en"),"取得 "+weaponLabel(weapon,"zh"));
      }
      const prize=next.pocket[index]!;
      discover([prize]);next.lootFx={item:prize,start:next.clock};
    }else spillChest(next, it.tier);
  } else if (it.kind === "weapon" || it.kind === "armor" || it.kind === "charm") {
    wearGear(next, index);
  } else if (p.skills.includes(it.skill)) {
    L(next, "You already know that skill.", "你已经会这个技能了。");
  } else {
    p.skills = [...p.skills, it.skill];
    next.pocket[index] = null;
    clearQuick(next, index);
    L(next, `You learn ${skillName(it.skill, "en")}.`, `你学会了${skillName(it.skill, "zh")}。`);
  }
  return next;
}

export function sellPocket(g: Game, index: number): Game {
  const next = clone(g);
  const it = next.pocket[index];
  if (!it || it.kind !== "fish" || next.zone !== "town") return next;
  next.gold += it.price;
  next.pocket[index] = null;
  clearQuick(next, index);
  L(next, `Sold for ${it.price} gold.`, `卖掉了，得到 ${it.price} 金币。`);
  return next;
}

export function tendPlot(g: Game, index: number, mode: "plant" | "water" | "harvest"): Game {
  const next = clone(g);
  if (next.zone !== "town" || next.focus !== "farm") return next;
  const p = player(next);
  if (mode === "plant") {
    plantPlot(index);
    L(next, "You plant an echo.", "你种下了一缕回声。");
  } else if (mode === "water") {
    if (p.stamina < 2) {
      L(next, "Too tired to water.", "太累了，浇不动。");
      return next;
    }
    p.stamina -= 2;
    waterPlot(index);
    L(next, "You water the plot.", "你浇了水。");
  } else {
    const got = harvestPlot(index);
    if (!got.echo) return next;
    if(next.cropJob==="active")next.cropJob="ready";
    pocketOrGold(next, { id: "", kind: "potion", heal: got.heal });
    L(next, `Harvested a ${got.echo} echo.`, `收获了${got.echo === "bleed" ? "流血" : got.echo === "ward" ? "守护" : got.echo === "slow" ? "迟缓" : "感电"}回声。`);
  }
  return next;
}

export function dockAction(g:Game,price:number,energy:number,
  fish?:Omit<Extract<Item,{kind:"fish"}>,"id"|"kind">,bonus=0){
  if(g.focus!=="dock"||g.zone!=="town"||g.over||price<0||energy<0||
    g.gold<price||player(g).stamina<energy)return g;
  const next=clone(g);
  next.gold-=price;
  player(next).stamina-=energy;
  if(fish){
    const stored=giveItem(next,freshItem(next,{id:"",kind:"fish",...fish}));
    next.gold+=bonus+(stored?0:fish.price);
    L(next,stored?"Caught "+fish.nameEn:"Bag full · sold for "+fish.price+" G",
      stored?"钓到了"+fish.nameZh:"背包已满，自动售出 "+fish.price+" 金币");
  }
  return next;
}

export function openCrate(g: Game, tier = 1): Game {
  const next = clone(g);
  if (next.focus !== "casino") return next;
  const cost = 35 + Math.max(0, tier - 1) * 25;
  if (next.gold < cost) {
    L(next, `The case needs ${cost} gold.`, `开箱需要 ${cost} 金币。`);
    return next;
  }
  next.gold -= cost;
  const roll = Math.random();
  let item: Item;
  if (roll < 0.38) item = { id: "", kind: "weapon", weapon: rollWeapon(tier + 1) };
  else if (roll < 0.63) item = { id: "", kind: "armor", armor: rollArmor(tier + 1) };
  else if (roll < 0.82) item = { id: "", kind: "charm", charm: rollCharm(tier + 1) };
  else if (roll < 0.94) item = { id: "", kind: "potion", heal: 12 + tier * 2 };
  else {
    const books = (Object.keys(SKILL_INFO) as SkillId[]).filter((s) => !player(next).skills.includes(s));
    const skill = books[Math.floor(Math.random() * books.length)];
    item = skill ? { id: "", kind: "book", skill } : { id: "", kind: "charm", charm: rollCharm(tier + 2) };
  }
  const rarity = item.kind === "weapon" ? item.weapon.rarity : item.kind === "armor" ? item.armor.rarity : item.kind === "charm" ? item.charm.rarity : "common";
  if (!pocketOrGold(next, item)) L(next, `Case opened: ${rarity} reward converted to gold.`, `开箱获得${rarity}奖励，但口袋已满，已折算金币。`);
  else L(next, `Case opened: ${rarity.toUpperCase()} · ${itemLabel(item, "en")}!`, `开箱获得：${rarity.toUpperCase()} · ${itemLabel(item, "zh")}！`);
  return next;
}

export function cookPocket(g: Game, index: number): Game {
  const next = clone(g);
  const it = next.pocket[index];
  if (next.focus !== "hearth" || !it || it.kind !== "fish") return next;
  it.heal += 8;
  it.price += 6;
  it.nameZh = `煎${it.nameZh}`;
  it.nameEn = `fried ${it.nameEn}`;
  L(next, "The hearth fries it.", "炉火把它煎好了。");
  return next;
}

export function upgradeHearth(g: Game): Game {
  const next = clone(g);
  if (next.focus !== "hearth") return next;
  const home = loadHome();
  if (home.homeLevel >= 3) {
    L(next, "The hearth is already fully restored.", "炉火已经修复到最高等级。");
    return next;
  }
  const cost = homeUpgradeCost(home.homeLevel);
  if (next.gold < cost) {
    L(next, `The hearth needs ${cost} gold.`, `修复炉火需要 ${cost} 金币。`);
    return next;
  }
  next.gold -= cost;
  upgradeHome();
  const p = player(next);
  p.maxHp += 2;
  p.hp = Math.min(p.maxHp, p.hp + 12);
  L(next, "The hearth is stronger. Your next life begins sturdier.", "炉火变得更旺。下一次远征会获得额外生命。");
  return next;
}

export function adoptPet(g: Game, id: PetId): Game {
  const next = clone(g);
  const pet = PETS.find((p) => p.id === id);
  if (!pet || next.focus !== "kennel") return next;
  const home=loadHome();
  if(!petVisible(home,id))return next;
  const cost=home.companions[id]?0:pet.cost;
  if (home.pet === id) { L(next, "Your companion is already by your side.", "这位伙伴已经与你同行了。"); return next; }
  if (next.gold < cost) {
    L(next, "Not enough gold.", "金币不够。");
    return next;
  }
  next.gold -= cost;
  setPet(id);
  L(next, `${pet.en} stays with you.`, `${pet.zh}留下了。`);
  return next;
}

export function wager(g: Game, stake: number): Game {
  const next = clone(g);
  if (next.focus !== "casino" || stake < 1 || next.gold < stake) {
    L(next, "Not enough gold.", "金币不够。");
    return next;
  }
  next.gold -= stake;
  const roll = 1 + Math.floor(Math.random() * 6);
  if (roll >= 4) {
    next.gold += stake * 2;
    L(next, `Dice ${roll}. The table pays double. Choose a dungeon favor.`, `骰子 ${roll}。庄家赔双倍。选一个地牢恩惠。`);
  } else {
    setFavor("elite");
    L(next, `Dice ${roll}. The next floor gains an extra elite.`, `骰子 ${roll}。下一层会多一只精英。`);
  }
  return next;
}

export function claimFavor(g: Game, favor: "chest" | "calm"): Game {
  const next = clone(g);
  setFavor(favor);
  L(next, favor === "chest" ? "The next dungeon hides extra gold." : "The next dungeon starts slow.", favor === "chest" ? "下一层地牢会多一笔金币。" : "下一层地牢开场会变慢。");
  return next;
}

export function dropPocket(g: Game, index: number): Game {
  const next = clone(g);
  if (!next.pocket[index]) return next;
  next.pocket[index] = null;
  clearQuick(next, index);
  L(next, "You drop it.", "你丢掉了它。");
  return next;
}

export function setQuick(g: Game, index: number, slot: 0 | 1): Game {
  const next = clone(g);
  const it = next.pocket[index];
  if (!it || (it.kind !== "potion" && it.kind !== "tonic")) return next;
  next.quick[slot] = index;
  if (next.quick[slot === 0 ? 1 : 0] === index) next.quick[slot === 0 ? 1 : 0] = null;
  return next;
}

export function storePocket(g: Game, index: number): Game {
  const next = clone(g);
  const it = next.pocket[index];
  if (!it || next.zone !== "town") return next;
  const chest = loadChest();
  const slot = chest.findIndex((s) => !s);
  if (slot < 0) {
    L(next, "The chest is full.", "箱子满了。");
    return next;
  }
  chest[slot] = it;
  saveChest(chest);
  next.pocket[index] = null;
  clearQuick(next, index);
  L(next, "Stored in the chest.", "放进了箱子。");
  return next;
}

export function takeChest(g: Game, index: number): Game {
  const next = clone(g);
  if (next.zone !== "town") return next;
  const chest = loadChest();
  const it = chest[index];
  if (!it) return next;
  if (!giveItem(next, it)) {
    L(next, "Your pocket is full.", "口袋满了。");
    return next;
  }
  chest[index] = null;
  saveChest(chest);
  L(next, "Taken from the chest.", "从箱子取出。");
  return next;
}

function pocketOrGold(g: Game, item: Item) {
  const prize=freshItem(g,item);
  if(giveItem(g,prize)){
    if(prize.kind==="weapon"||prize.kind==="armor"||prize.kind==="charm")g.lootFx={item:prize,start:g.clock};
    return true;
  }
  g.gold += 6;
  L(g, "Pocket full. It becomes 6 gold.", "口袋满了，变成 6 金币。");
  return false;
}
function spillChest(g: Game, tier: number) {
  const coins = 4 + tier * 2;
  g.gold += coins;
  L(g, `The chest spills ${coins} gold.`, `宝箱洒出 ${coins} 金币。`);
  const roll = Math.random();
  if (roll < 0.22) {
    const heal = 8 + Math.floor(Math.random() * 6);
    pocketOrGold(g, { id: "", kind: "potion", heal });
    return;
  }
  if (roll < 0.48) {
    const weapon=rollWeapon(tier);
    if(tier%5===0){weapon.name="relic-"+regionIndex(tier);weapon.bonus+=1;}
    pocketOrGold(g, { id:"",kind:"weapon",weapon });
    return;
  }
  if (roll < 0.7) {
    pocketOrGold(g, { id: "", kind: "armor", armor: rollArmor(tier) });
    return;
  }
  if (roll < 0.88) {
    pocketOrGold(g, { id: "", kind: "charm", charm: rollCharm(tier) });
    return;
  }
  const book = (Object.keys(SKILL_INFO) as SkillId[]).filter((s) => !player(g).skills.includes(s));
  const learned = book[Math.floor(Math.random() * book.length)];
  if (learned) pocketOrGold(g, { id: "", kind: "book", skill: learned });
  else pocketOrGold(g, { id: "", kind: "potion", heal: 6 });
}
function tryMove(g: Game, a: Actor, dx: number, dy: number) {
  const nx = a.x + dx;
  const ny = a.y + dy;
  if (!inBounds(nx, ny) || tileAt(g, nx, ny) === 0) {
    if (a.kind === "player") L(g, "Solid stone.", "坚硬的石墙。");
    return;
  }
  const block = blockerAt(g, nx, ny);
  if (block && block.id !== a.id) {
    g.battleId = a.kind === "player" ? block.id : a.id;
    L(
      g,
      a.kind === "player" ? `You meet the ${actorLabel(block, "en")}.` : `The ${actorLabel(a, "en")} meets you.`,
      a.kind === "player" ? `你遭遇了${actorLabel(block, "zh")}。` : `${actorLabel(a, "zh")}向你扑来。`,
    );
    return;
  }
  const merchant = g.actors.find((o) => o.alive && o.kind === "merchant" && o.x === nx && o.y === ny);
  if (a.kind === "player" && merchant) {
    g.shopOpen = true;
    L(g, "The merchant opens a case of goods.", "商人打开了货箱。");
    return;
  }
  a.x = nx;
  a.y = ny;
  if (a.kind !== "player") return;
  const chest = g.actors.find((o) => o.alive && o.kind === "chest" && o.x === nx && o.y === ny);
  if (chest) stashChest(g, chest);
}
function enemyAct(g: Game, e: Actor) {
  if (!e.alive || g.over || g.battleId != null) return;
  if (hasStatus(e, "stun")) {
    tickStatus(e, "stun");
    L(g, `${actorLabel(e, "en")} is stunned.`, `${actorLabel(e, "zh")}被眩晕了。`);
    return;
  }
  bleedTick(g, e);
  if (!e.alive) return;
  const p = player(g);
  const dx = Math.sign(p.x - e.x);
  const dy = Math.sign(p.y - e.y);
  const dist = Math.max(Math.abs(p.x - e.x), Math.abs(p.y - e.y));
  const sees = dist <= 7 && !!g.visible[idx(e.x, e.y)];
  if (!sees) {
    if (Math.random() > 0.3) return;
    const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const;
    const pick = dirs[Math.floor(Math.random() * dirs.length)]!;
    if (tileAt(g, e.x + pick[0], e.y + pick[1]) !== 0 && !blockerAt(g, e.x + pick[0], e.y + pick[1])) {
      e.x += pick[0];
      e.y += pick[1];
    }
    return;
  }
  if (dist <= 1) {
    g.battleId = e.id;
    L(g, `The ${actorLabel(e, "en")} closes in.`, `${actorLabel(e, "zh")}逼近了。`);
    return;
  }
  const opts: [number, number][] = [];
  if (dx) opts.push([dx, 0]);
  if (dy) opts.push([0, dy]);
  for (const [mx, my] of opts) {
    if (tileAt(g, e.x + mx, e.y + my) === 0 || blockerAt(g, e.x + mx, e.y + my)) continue;
    e.x += mx;
    e.y += my;
    return;
  }
}
function afterPlayer(g: Game) {
  const p = player(g);
  if (!g.over && g.battleId == null) {
    for (const e of foes(g)) {
      enemyAct(g, e);
      if (g.battleId != null || g.over) break;
    }
  }
  if (p.alive) {
    p.stamina = Math.min(p.maxStamina, p.stamina + 1);
    p.mana = Math.min(p.maxMana, p.mana + 1);
  }
  g.turn += 1;
  refreshFov(g);
  g.score = (g.floor - 1) * 100 + p.xp;
  if (g.floor > g.best) {
    g.best = g.floor;
    saveBest(g.best);
  }
}
function clone(g: Game): Game {
  return {
    ...g,
    tiles: g.tiles,
    visible: g.visible.slice(),
    explored: g.explored.slice(),
    actors: g.actors.map((a) => a.kind==="chest"?{...a}:({
      ...a,
      weapon: { ...a.weapon },
      armor: a.armor ? { ...a.armor } : null,
      charm: a.charm ? { ...a.charm } : null,
      skills: [...a.skills],
      statuses: a.statuses.map((s) => ({ ...s })),
    })),
    messages: g.messages.slice(),
    offers: g.offers.map((o) => (o.kind === "weapon" ? { ...o, weapon: { ...o.weapon } } : { ...o })),
    pocket: g.pocket.map((it) => (it ? cloneItem(it) : null)),
    quick: [...g.quick],
    shots: g.shots.map((s) => ({ ...s })),
    basinShots: (g.basinShots ?? []).map((s) => ({ ...s })),
    basinImpacts: (g.basinImpacts ?? []).map((s) => ({ ...s })),
    hazards: g.hazards.map((h) => ({ ...h })),
  };
}

export function step(g: Game, dx: number, dy: number, descend: boolean): Game {
  if (g.over || g.battleId != null) return g;
  const next = clone(g);
  next.shopOpen = false;
  const p = player(next);
  if (descend) {
    if (tileAt(next, p.x, p.y) !== 2) {
      L(next, "No stairs here.", "这里没有楼梯。");
      return next;
    }
    if (foes(next).some((e) => e.rank === "boss" || e.rank === "elite-boss")) {
      L(next, "The floor guardian still bars the stairs.", "这一层的守护者仍守着楼梯。");
      return next;
    }
    const deeper = spawnFloor(p, next.floor + 1, next.nextId, p.classId, next.gold, next.lang);
    grantEmbers(1);
    deeper.embersGained = 0;
    deeper.pocket = next.pocket.map((it) => (it ? cloneItem(it) : null));
    deeper.quick = [...next.quick];
    L(deeper, "The vault keeps 1 ember.", "地库留下了 1 点余烬。");
    deeper.best = Math.max(next.best, deeper.floor);
    if (deeper.floor > next.best) saveBest(deeper.floor);
    return deeper;
  }
  if (hasStatus(p, "stun")) {
    tickStatus(p, "stun");
    L(next, "You are stunned.", "你被眩晕了。");
    afterPlayer(next);
    return next;
  }
  bleedTick(next, p);
  if (next.over) return next;
  if (dx === 0 && dy === 0) {
    p.stamina = Math.min(p.maxStamina, p.stamina + 2);
    p.mana = Math.min(p.maxMana, p.mana + 1);
    L(next, "You catch your breath.", "你喘了口气。");
  } else tryMove(next, p, dx, dy);
  if (next.battleId != null || next.shopOpen) return next;
  afterPlayer(next);
  return next;
}

function useSkillOn(g: Game, skill: SkillId, only: Actor | null) {
  const p = player(g);
  if (p.classId === "fatfish" && skill === "rage" && g.fatfishMode === "ranged") {
    const target = only ?? nearestFoe(g, 7.2);
    if (!target) { L(g, "No target for the basin throw.", "没有可投掷铁盆的目标。"); return; }
    const angle = Math.atan2(target.y - p.y, target.x - p.x);
    g.basinShots ??= [];
    g.basinShots.push({ x: p.x, y: p.y, vx: Math.cos(angle) * 10.5, vy: Math.sin(angle) * 10.5, age: 0, phase: "outbound", bonus: 4, splash: 1.25, stun: 0.85 });
    g.castFx={time:g.clock,x:target.x,y:target.y,heal:false};
    g.aimX = target.x - p.x; g.aimY = target.y - p.y;
    L(g, "Basin Meteor! The iron basin is launched with a shockwave.", "铁盆流星！大铁盆高速飞出，命中后引发震荡冲击波。");
    return;
  }
  if (skill === "mend") {
    g.castFx={time:g.clock,x:p.x,y:p.y,heal:true};
    p.hp = Math.min(p.maxHp, p.hp + 10);
    applyStatus(p, "ward", 1);
    L(g, "Mend restores 10 and raises a ward.", "治愈回复 10 点生命，并升起守护。");
    return;
  }
  const targets = only ? [only] : skill === "cleave" || skill === "rage"
    ? foes(g).filter((e) => Math.max(Math.abs(e.x - p.x), Math.abs(e.y - p.y)) <= 1)
    : [nearestFoe(g, skill === "bolt" ? 6 : skill === "shadowstep" ? 4 : 5)].filter((e): e is Actor => !!e);
  if (!targets.length) {
    L(g, "No one to mark.", "没有目标。");
    return;
  }
  g.castFx={time:g.clock,x:targets[0]!.x,y:targets[0]!.y,heal:false};
  for (const e of targets) {
    const bonus = skill === "rage" || skill === "shadowstep" ? 4 : skill === "bolt" || skill === "smite" ? 2 : skill === "volley" ? 2 : 1;
    const ignore = skill === "bolt" ? 2 : 0;
    strike(g, p, e, bonus, ignore);
    if (e.alive) inflict(e, skill);
    if (skill === "smite") p.hp = Math.min(p.maxHp, p.hp + 3);
  }
  if (p.classId === "fatfish" && skill === "rage") {
    p.hp = Math.min(p.maxHp, p.hp + 3);
    g.shake = Math.max(g.shake, 0.65);
    L(g, "Basin Crash! The ringing basin restores 3 HP.", "铁盆奥义！震耳的盆鸣回复了 3 点生命。");
  }
  L(g, `${skillName(skill, "en")} inflicts ${statusName(SKILL_INFO[skill].status, "en")}.`, `${skillName(skill, "zh")}施加了${statusName(SKILL_INFO[skill].status, "zh")}。`);
}

export function castSkill(g: Game, skill: SkillId): Game {
  if (g.over || g.battleId != null) return g;
  const next = clone(g);
  const p = player(next);
  if (!p.skills.includes(skill) || !spendPool(next, skill)) return next;
  useSkillOn(next, skill, null);
  afterPlayer(next);
  return next;
}

function foeInBattle(g: Game) {
  return g.actors.find((a) => a.id === g.battleId && a.alive) ?? null;
}
function finishExchange(g: Game, guard = false) {
  const e = foeInBattle(g);
  const p = player(g);
  if (!e || !p.alive) {
    g.battleId = null;
    return;
  }
  if (hasStatus(e, "stun")) {
    tickStatus(e, "stun");
    L(g, `${actorLabel(e, "en")} is stunned and cannot strike.`, `${actorLabel(e, "zh")}被眩晕，无法攻击。`);
    bleedTick(g, e);
    if (!e.alive) g.battleId = null;
    return;
  }
  bleedTick(g, e);
  if (!e.alive || !p.alive) {
    g.battleId = null;
    return;
  }
  if (guard) {
    const before = p.hp;
    strike(g, e, p);
    if (p.alive) p.hp = Math.min(p.maxHp, p.hp + Math.ceil((before - p.hp) / 2));
    L(g, "You guard and shed half the blow.", "你格挡，卸去一半伤害。");
  } else strike(g, e, p);
  if (!e.alive || !p.alive) g.battleId = null;
}

export function battleAttack(g: Game): Game {
  if (g.over || g.battleId == null) return g;
  const next = clone(g);
  const p = player(next);
  bleedTick(next, p);
  if (next.over) return next;
  const e = foeInBattle(next);
  if (!e) {
    next.battleId = null;
    return next;
  }
  strike(next, p, e);
  if (e.alive && p.alive) finishExchange(next);
  else next.battleId = null;
  return next;
}
export function battleSkill(g: Game, skill: SkillId): Game {
  if (g.over || g.battleId == null) return g;
  const next = clone(g);
  const p = player(next);
  const e = foeInBattle(next);
  if (!e || !p.skills.includes(skill) || !spendPool(next, skill)) {
    if (!e) next.battleId = null;
    return next;
  }
  bleedTick(next, p);
  if (next.over) return next;
  useSkillOn(next, skill, skill === "mend" ? null : e);
  if (e.alive && p.alive) finishExchange(next);
  else next.battleId = null;
  return next;
}
export function battleHeal(g: Game): Game {
  if (g.over || g.battleId == null) return g;
  const next = clone(g);
  const p = player(next);
  if (p.mana < 4) {
    L(next, "Need 4 mana to heal.", "治疗需要 4 点法力。");
    return next;
  }
  p.mana -= 4;
  p.hp = Math.min(p.maxHp, p.hp + 10);
  applyStatus(p, "ward", 1);
  L(next, "You bind the wound for 10 and raise a ward.", "你包扎伤口，回复 10 点并升起守护。");
  finishExchange(next);
  return next;
}
export function battleGuard(g: Game): Game {
  if (g.over || g.battleId == null) return g;
  const next = clone(g);
  L(next, "You raise your guard.", "你举起防御。");
  finishExchange(next, true);
  return next;
}
export function battleFlee(g: Game): Game {
  if (g.over || g.battleId == null) return g;
  const next = clone(g);
  const p = player(next);
  if (Math.random() < 0.55) {
    const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const;
    const spot = dirs.map(([dx, dy]) => ({ x: p.x + dx, y: p.y + dy })).find((s) => tileAt(next, s.x, s.y) !== 0 && !blockerAt(next, s.x, s.y));
    if (spot) {
      p.x = spot.x;
      p.y = spot.y;
    }
    next.battleId = null;
    L(next, "You slip away.", "你脱身了。");
    refreshFov(next);
    return next;
  }
  L(next, "You fail to break away.", "你没能脱身。");
  finishExchange(next);
  return next;
}
export function closeShop(g: Game): Game {
  if (!g.shopOpen) return g;
  const next = clone(g);
  next.shopOpen = false;
  return next;
}
export function buy(g: Game, offerId: string): Game {
  if (g.over || !g.shopOpen) return g;
  const next = clone(g);
  const offer = next.offers.find((o) => o.id === offerId);
  if (!offer) return next;
  if (next.gold < offer.price) {
    L(next, "Not enough gold.", "金币不够。");
    return next;
  }
  next.gold -= offer.price;
  const item: Item | null =
    offer.kind === "potion"
      ? { id: "", kind: "potion", heal: 12 }
      : offer.kind === "tonic"
        ? { id: "", kind: "tonic" }
        : offer.kind === "weapon"
          ? { id: "", kind: "weapon", weapon: { ...offer.weapon } }
          : { id: "", kind: "book", skill: offer.skill };
  if (!giveItem(next, freshItem(next, item))) {
    next.gold += offer.price;
    L(next, "Your pocket is full.", "口袋满了。");
    return next;
  }
  if (offer.kind === "weapon" || offer.kind === "book") next.offers = next.offers.filter((o) => o.id !== offerId);
  L(next, "Bought. It waits in your pocket.", "买下了，先放在口袋里。");
  return next;
}

export type Stick = { endless?:boolean;exitTrial?:boolean; awaken?:boolean; x: number; y: number; dodge: boolean; skill: SkillId | null; interact: boolean; toggleMode?: boolean };

export function attackRange(classId: ClassId) {
  if (classId === "fatfish") return 1.25;
  if (classId === "archer") return 4.4;
  if (classId === "wizard") return 3.8;
  if (classId === "cleric") return 2.6;
  return 1.25;
}

function solid(g: Game, x: number, y: number) {
  const tx = Math.floor(x);
  const ty = Math.floor(y);
  if (tx < 0 || ty < 0 || tx >= MAP_W || ty >= MAP_H) return true;
  return g.tiles[idx(tx, ty)] === 0;
}

function slide(g: Game, a: Actor, dx: number, dy: number) {
  const r = 0.22;
  const blocked=(x:number,y:number)=>a.kind==="player"&&!g.dash&&g.terrain?.some(o=>
    (o.cell===1||o.cell===3)&&Math.hypot(o.x-x,o.y-y)<.64&&Math.hypot(o.x-x,o.y-y)<Math.hypot(o.x-a.x,o.y-a.y));
  const tryX = a.x + dx;
  if (!blocked(tryX,a.y)&&!solid(g, tryX - r, a.y) && !solid(g, tryX + r, a.y) && !solid(g, tryX, a.y - r) && !solid(g, tryX, a.y + r)) a.x = tryX;
  const tryY = a.y + dy;
  if (!blocked(a.x,tryY)&&!solid(g, a.x - r, tryY) && !solid(g, a.x + r, tryY) && !solid(g, a.x, tryY - r) && !solid(g, a.x, tryY + r)) a.y = tryY;
}

function foeSpeed(e: Actor, g: Game) {
  const base = e.kind === "rat" || e.kind === "spider" ? 2.45 : e.rank === "elite" ? 2.5 : e.rank === "boss" || e.rank === "elite-boss" ? 2.2 : 2.05;
  const slow = hasStatus(e, "slow") ? 0.55 : 1;
  const affixSpeed = e.affix === "swift" ? 1.28 : 1;
  const calm = g.favor === "calm" && g.clock < 12 ? 0.62 : 1;
  if(e.affix==="rage"&&e.hp<e.maxHp*.5)return base*slow*1.6;
  if(e.rank.includes("boss"))return (3.05+.36*(e.phase??0))*Math.max(.76,slow)*affixSpeed;
  const hunter=e.id%3===1&&e.rank==="normal"?1.19:1;
  return base*slow*calm*affixSpeed*hunter*(1.07+Math.min(.16,g.wave*.009));
}

function decayStatuses(g: Game, dt: number) {
  for (const a of g.actors) {
    if(a.alive && a.burnTicks && (a.burnAt??0)<=g.clock){
      a.burnTicks--; a.burnAt=g.clock+1; pulse(g,a,g.runes?.includes(30)?4:2);
    }
    if (!a.alive || !a.statuses.length) continue;
    let bleedPulse = false;
    a.statuses = a.statuses.flatMap((s) => {
      const left = s.turns - dt;
      if (s.id === "bleed" && Math.floor(s.turns + 0.0001) !== Math.floor(Math.max(0, left) + 0.0001)) bleedPulse = true;
      return left > 0 ? [{ id: s.id, turns: left }] : [];
    });
    if (!bleedPulse) continue;
    a.hp -= 2;doveRescue(g,a);
    if (a.hp <= 0) {
      a.hp = 0;
      a.alive = false;
      if (a.kind === "player") {
        finishRun(g);
        L(g, "You bleed out.", "你失血而死。");
      } else killReward(g, a);
    }
  }
}

function equipIfBetter(g: Game, w: Weapon) {
  pocketOrGold(g, { id: "", kind: "weapon", weapon: w });
  L(g, `Endurance finds ${weaponLabel(w, "en")}.`, `坚持找到了${weaponLabel(w, "zh")}。`);
}

function castNow(g: Game, skill: SkillId) {
  const p = player(g);
  if (!p.alive || !p.skills.includes(skill) || !spendPool(g, skill)) return;
  if(p.classId==="hajimi"&&skill==="cleave"){
    const center=g.starMode?nearestFoe(g,6)??p:p;
    g.castFx={time:g.clock,x:center.x,y:center.y,heal:false};
    for(const e of foes(g))if(Math.hypot(e.x-center.x,e.y-center.y)<(g.starMode?1.9:2.65)){
      strike(g,p,e,g.evolution==="power"?12:6,0);
      if(e.alive)applyStatus(e,"slow",1.6);
    }
    g.shake=.38;return;
  }
  if (skill === "mend") {
    g.castFx={time:g.clock,x:p.x,y:p.y,heal:true};
    p.hp = Math.min(p.maxHp, p.hp + (g.evolution==="power"?16:10));
    applyStatus(p, "ward", 4);
    L(g, "Mend restores health and raises a ward.", "治愈回复生命，并升起守护。");
    return;
  }
  if (p.classId === "fatfish" && skill === "rage" && g.fatfishMode === "ranged") {
    const target = foes(g).map((e) => ({ e, d: Math.hypot(e.x-p.x,e.y-p.y) }))
      .filter((o) => o.d <= 6.2).sort((a,b) => a.d-b.d)[0]?.e;
    if (!target) { L(g, "No target for the Basin Toss.", "铁盆投掷范围内没有目标。"); return; }
    g.castFx={time:g.clock,x:target.x,y:target.y,heal:false};
    strike(g,p,target,g.evolution==="power"?9:3,0);
    if (target.alive) { applyStatus(target,"slow",1); applyStatus(target,"stun",0.45); }
    L(g, "Basin Toss! The iron basin crashes down from afar.", "铁盆飞掷！大铁盆从远处轰然砸落。");
    g.shake = Math.max(g.shake,0.75);
    return;
  }
  const range = skill === "bolt" ? 6.2 : skill === "cleave" || skill === "rage" ? (p.classId === "fatfish" && g.fatfishMode === "ranged" ? 6.2 : 1.45) : 5;
  const near = foes(g)
    .map((e) => ({ e, d: Math.hypot(e.x - p.x, e.y - p.y) }))
    .filter((o) => o.d <= range)
    .sort((a, b) => a.d - b.d);
  if (!near.length) {
    L(g, "No one in reach.", "范围内没有敌人。");
    return;
  }
  g.castFx={time:g.clock,x:near[0]!.e.x,y:near[0]!.e.y,heal:false};
  const targets = skill === "cleave" || skill === "rage" ? near.map((o) => o.e) : [near[0]!.e];
  for (const e of targets) {
    if (skill === "shadowstep") {
      const dx = Math.sign(e.x - p.x) || 1;
      const sideX = e.x - dx * 0.75;
      if (!solid(g, sideX, e.y)) {
        p.x = sideX;
        p.y = e.y;
      }
    }
    const bonus = skill === "rage" || skill === "shadowstep" ? 4 : skill === "bolt" ? 3 : 2;
    strike(g, p, e, bonus+(g.evolution==="power"?6:0), skill === "bolt" ? 2 : 0);
    if (e.alive) inflict(e, skill);
    if (skill === "smite" && p.alive) p.hp = Math.min(p.maxHp, p.hp + 3);
  }
}

function syncShop(g: Game, interact: boolean) {
  const p = player(g);
  const merchant = g.actors.find((a) => a.alive && a.kind === "merchant");
  if (!merchant) {
    g.shopNear = false;
    g.shopOpen = false;
    return;
  }
  const dist = Math.hypot(merchant.x - p.x, merchant.y - p.y);
  const near = dist < (g.shopNear ? 1.45 : 1.05);
  g.shopNear = near;
  if (!near) {
    g.shopOpen = false;
    return;
  }
  if (!interact) return;
  g.shopOpen = !g.shopOpen;
  if (g.shopOpen) L(g, "The merchant opens a case of goods.", "商人打开了货箱。");
}

function startDungeon(g: Game): Game {
  const p = player(g);
  const dive = spawnFloor(p, 1, g.nextId, p.classId, g.gold, g.lang);
  dive.zone = "dungeon";
  dive.pocket = g.pocket.map((it) => (it ? cloneItem(it) : null));
  dive.cropJob=g.cropJob;
  dive.quick = [...g.quick];
  const home = loadHome();
  dive.pet = home.pet;
  dive.petXp=home.pet?home.companions[home.pet]?.xp:0;dive.petBond=home.petBond;
  dive.guard = home.pet === "dove";
  dive.favor = takeFavor();
  if (dive.favor === "chest") {
    dive.gold += 18;
    L(dive, "The wager left 18 gold in the dark.", "赌注在黑暗里留下了 18 金币。");
  }
  if (dive.favor === "elite") {
    const hero = player(dive);
    dive.actors.push(makeFoe(dive.nextId++, "orc", "elite", 1, hero.x + 1, hero.y));
    L(dive, "The house sent an extra elite.", "赌场多派了一只精英。");
  }
  L(dive, "The dungeon wakes. Foes are already moving.", "地牢醒了。怪物已经在朝你走来。");
  return dive;
}

export function exchangeCache(g:Game):Game{
  if(!g.rest||g.zone!=="dungeon"||g.pocket.includes(null))return g;
  const next=clone(g);
  const cache=next.actors.find(a=>a.alive&&a.kind==="chest"&&a.name==="guardian chest");
  const slot=next.pocket.findIndex(it=>it?.kind==="sealed"&&!it.relic);
  const old=next.pocket[slot];
  if(!cache||old?.kind!=="sealed")return g;
  next.pocket[slot]={id:old.id,kind:"sealed",tier:cache.xp,cacheRoll:cache.cacheRoll,relic:true};
  cache.name="sealed chest";cache.xp=old.tier;
  return next;
}
export function collectRelics(g:Game):Game{
  if(!g.rest||g.zone!=="dungeon")return g;
  const next=clone(g);
  for(const a of next.actors){
    if(a.alive&&a.kind==="chest"&&a.name==="guardian chest"&&next.pocket.includes(null))stashChest(next,a);
  }
  next.actors=next.actors.filter(a=>a.alive);
  return next;
}
export function nextWave(g: Game): Game {
  if (!g.rest || g.over) return g;
  const next = g.zone==="dungeon"?collectRelics(g):clone(g);
  next.rest = false;
  next.arena=((g.arena??0)+1+Math.floor(Math.random()*2))%3;
  next.tiles=arenaTiles(next.arena);
  for(const a of next.actors)if(a.alive&&solid(next,a.x,a.y)){a.x=16.5;a.y=10.5;}
  next.visible=next.tiles.map(t=>t!==0);next.explored=next.visible.slice();
  next.chain=0;
  next.wave += 1;
  next.floor = next.wave;
  next.hazards = [];
  spawnWave(next);
  return next;
}

export function extract(g: Game): Game {
  g=collectRelics(g);
  const p = player(g);
  const town = spawnTown(p.classId, g.lang);
  const hero = player(town);
  hero.hp = Math.min(p.maxHp, p.hp);
  hero.maxHp = p.maxHp;
  hero.atk = p.atk;
  hero.def = p.def;
  hero.stamina = p.stamina;
  hero.maxStamina = p.maxStamina;
  hero.mana = p.mana;
  hero.maxMana = p.maxMana;
  hero.xp = p.xp;
  hero.weapon = { ...p.weapon };
  hero.armor = p.armor ? { ...p.armor } : null;
  hero.charm = p.charm ? { ...p.charm } : null;
  hero.skills = [...p.skills];
  hero.statuses = [];
  town.gold = g.gold;
  town.cropJob=g.cropJob;
  town.pocket = g.pocket.map((it) => (it ? cloneItem(it) : null));
  town.quick = [...g.quick] as [number | null, number | null];
  town.best = Math.max(town.best, g.wave);
  if (g.wave > loadBest()) saveBest(g.wave);
  L(town, "You carry your gear and sealed chests home.", "你带着整备和未开的宝箱回了家。在炉火边打开。");
  return town;
}

// Fixed routes away from the building triggers. Walk, pause, work, turn back.
export const residents=[
  ["农夫","Farmer",5.8,7.2,11.65],
  ["渔夫","Fisher",31.8,32.55,15.1],
  ["流浪商人","Peddler",23.2,25,8.5]
] as const;
export function route(i:number,t:number){
  const [,,a,b,y]=residents[i];
  const phase=(t+i*3)%14,local=phase%7,left=phase>=7;
  const f=Math.min(1,local/3);
  const frame=local<3?[1,0,2,0][Math.floor(local*7)%4]:local>4&&local<5.8?3:0;
  return {x:a+(b-a)*(left?1-f:f),y,left,frame};
}
export function villageDeal(g:Game):Game{
  if(g.zone!=="town"||g.talking==null)return g;
  const next=clone(g);
  if(g.talking===0){
    if(!g.cropJob)next.cropJob="active";
    else if(g.cropJob==="ready"){next.gold+=20;next.cropJob="paid";}
  }else if(g.talking===1){
    const slot=g.pocket.findIndex(it=>it?.kind==="fish");
    if(slot>=0)return sellPocket(g,slot);
  }else if(g.talking===2&&g.trade&&!g.sold){
    const cost=g.trade.rarity==="epic"?65:35;
    if(g.gold>=cost && g.pocket.some(it=>!it)){
      giveItem(next,freshItem(next,{id:"",kind:"weapon",weapon:{...g.trade}}));
      next.gold-=cost;next.sold=true;
    }
  }
  return next;
}
type Passage={x:number;y:number;kind:"cave"|"river"|"secret"|"stairs";room:"elite"|"vault"|"altar"|"spring"|"cache"|"home"|"deeper"};
type Fork={gates:Passage[];near?:Passage;time:number;travel?:{gate:Passage;t:number;x:number;y:number}};
export const passageNames={
  deeper:["深入遗迹","Descend","前往下一区域","Enter next region"],
  home:["撤离回港","Return","带着装备和背包回家","Leave with gear"],
  elite:["精英巢穴","Elite den","额外精英 · 清场 +35 金币","Extra elite · Clear for 35 gold"],
  vault:["沉金宝库","Vault","进入获得 30 金币","Gain 30 gold"],
  altar:["诅咒祭坛","Blood altar","献祭最多 10 生命 · 获得 75 金币","Pay up to 10 HP for 75 gold"],
  spring:["命运泉","Fortune","随机恢复生命或获得金币","Random healing or gold"],
  cache:["隐秘石室","Secret","20 金币 · 恢复 8 生命","20 gold and 8 HP"]
} as const;

function crossroads(g:Game):Fork{
  // Preserve every combat cell (including loot), open the perimeter and both approaches.
  g.tiles=g.tiles.map((cell,i)=>{
    const dx=Math.abs(i%MAP_W-16),dy=Math.abs(Math.floor(i/MAP_W)-10);
    return cell||(dx*dx/225+dy*dy/81<=1.02 || (dx<=1&&dy<=9) || (dx<=15&&dy<=1)?1:0);
  });
  g.visible=g.tiles.map(Boolean);g.explored=g.visible.slice();
  g.shots=[];g.basinShots=[];g.basinImpacts=[];g.hazards=[];
  g.attackCd=g.dash=g.shake=0;g.swing=undefined;
  const camp=g.wave%5===0;
  g.terrain=[];g.glide=undefined;
  if(!camp&&Math.random()<.55){
    const x=Math.random()<.5?7.5:25.5;
    g.chamber={x,event:([12,13,14] as const)[Math.floor(Math.random()*3)]!};
    // Reserve the threshold even on wide arenas.
    g.tiles[idx(Math.floor(x),17)]=0;
  }
  const rooms:Passage["room"][]=camp?["deeper","home"]:[
    Math.random()<.5?"elite":"altar",Math.random()<.5?"vault":"spring"];
  if(!camp&&Math.random()<.5)rooms.reverse();
  const gates:Passage[]=[{kind:"cave",x:16.5,y:2.45,room:rooms[0]!},camp?{kind:"stairs",x:16.5,y:19.6,room:"home"}:{kind:"river",x:30.55,y:10.25,room:rooms[1]!}];
  if(!camp&&Math.random()<.25)gates.push({kind:"secret",x:1.7,y:10.5,room:"cache"});
  return {gates,time:0};
}

export function leaveCamp(g:Game):Game{
  if(!g.rest||g.zone!=="dungeon"||g.fork)return g;
  const next=clone(g);
  next.fork=crossroads(next);
  return next;
}

function walkFork(g:Game,p:Actor,input:Stick,dt:number){
  const f=g.fork={...g.fork!,time:g.fork!.time+dt};
  const trip=f.travel;
  if(!trip){
    const len=Math.hypot(input.x,input.y);
    if(len>.12){
      g.aimX=input.x/len;g.aimY=input.y/len;
      slide(g,p,g.aimX*dt*3.55,g.aimY*dt*3.55);
    }
    const chest=g.actors.find(a=>a.kind==="chest"&&a.alive&&Math.hypot(a.x-p.x,a.y-p.y)<.55);
    if(chest&&!g.pocket.every(Boolean))stashChest(g,chest);
    visitChamber(g,p,input.interact);
    f.near=f.gates.find(a=>Math.hypot(a.x-p.x,a.y-p.y)<1.22);
    if(input.interact&&f.near){
      g.aimX=f.near.kind==="river"?1:f.near.x-p.x<0?-1:1;
      f.travel={gate:f.near,t:0,x:p.x,y:p.y};
    }
    return g;
  }
  const {gate}=trip,t=Math.min(1,trip.t+dt/1.08);
  f.travel={...trip,t};
  const u=Math.min(1,t/.32);
  p.x=trip.x+(gate.x-trip.x)*u;p.y=trip.y+(gate.y-trip.y)*u;
  if(t<1)return g;
  g.fork=undefined;
  if(gate.room==="home")return extract(g);
  if(gate.room==="deeper"){p.x=16.5;p.y=10.5;return nextWave(g);}
  g.arena=gate.kind==="river"?1:gate.kind==="secret"?2:0;
  g.tiles=arenaTiles(g.arena);
  g.visible=g.tiles.map(v=>v!==0);g.explored=g.visible.slice();
  p.x=16.5;p.y=10.5;
  for(const a of g.actors)if(solid(g,a.x,a.y)){a.x=17;a.y=10.5;}
  if([1,2,4].includes(g.wave%5)){g.redrawn=false;g.draft=rollDraft(g);}
  g.floor=++g.wave;g.chain=0;g.iframe=1;
  spawnWave(g);
  let reward="";
  const zh=g.lang==="zh";
  switch(gate.room){
    case "elite":{
      const pos=surround(g,Math.random()*Math.PI*2,4,foes(g));
      const foe=makeFoe(g.nextId++,rollFoe(g.wave),"elite",g.wave,pos.x,pos.y);
      addEliteAffix(foe,g.wave);g.actors.push(foe);g.elitePrize=true;
      break;
    }
    case "altar":p.hp=Math.max(1,p.hp-10);g.gold+=75;break;
    case "vault":g.gold+=30;break;
    case "cache":g.gold+=20;p.hp=Math.min(p.maxHp,p.hp+8);break;
    case "spring":
      if(p.hp<p.maxHp&&Math.random()<.5){p.hp=Math.min(p.maxHp,p.hp+18);reward="+18 HP";}
      else{g.gold+=40;reward=zh?"+40 金币":"+40 gold";}
  }
  const label=passageNames[gate.room];
  L(g,label[1]+" · "+(reward||label[3]),label[0]+" · "+(reward||label[2]));
  return g;
}

type TrialStage="result"|"shrine"|"talk"|"run"|"lost"|"ready"|"duel"|"won";
type Trial={left:boolean;score:number;best:number;reward:number;endless:boolean;crystals:Crystal[];stage:TrialStage;x:number;line:number;time:number;height:number;vy:number;hp:number;boss:number;cool:number;inv:number;mark:number;cycle:number;shot:number;distance:number;moving:boolean};
const catKey="rogue-star-cat-v1";
let catMemory=0;
export function catProgress(){
  try{return Math.max(catMemory,Number(localStorage.getItem(catKey))||0);}catch{return catMemory;}
}
function rememberCat(level:number){
  catMemory=Math.max(catProgress(),level);
  try{localStorage.setItem(catKey,String(catMemory));}catch{/* session unlock */}
}
type Crystal={d:number;wide:number;high:number};
const recordKey="rogue-star-best-v1";
let sessionBest=0;
export function trailBest(){
  try{return Math.max(sessionBest,Number(localStorage.getItem(recordKey))||0);}catch{return sessionBest;}
}
function finishTrail(a:Trial){
  sessionBest=Math.max(trailBest(),a.score);
  try{localStorage.setItem(recordKey,String(sessionBest));}catch{/* keep the session record */}
  a.best=sessionBest;
  a.stage="result";
}
export function trailSpeed(distance:number){return Math.min(4.8,2.48+distance*.016);}
export const hurdles=[5,8.6,11.55,14.35,18,21.05,24.25,27.4,31.6,34.8,38.15,41.29,45.12,48.49,51.9];
function crystal(d:number,i:number):Crystal{
  const pattern=i%5;
  return {d,wide:pattern===1?.61:pattern===3?.51:.35,high:pattern===2?.62:pattern===4?.53:.39};
}
function trial(stage:TrialStage,endless=false):Trial{
  return {stage,left:false,x:.22,line:0,time:0,height:0,vy:0,hp:stage==="run"?2:3,boss:12,cool:0,inv:0,mark:.22,cycle:0,shot:2,distance:0,moving:false,
    endless,score:0,best:trailBest(),reward:0,crystals:stage==="run"?hurdles.map(crystal):[]};
}
function runTrail(g:Game,a:Trial,dt:number,hurt:()=>void){
  a.distance+=dt*trailSpeed(a.distance);
  if(a.endless){
    a.crystals=a.crystals.filter(c=>c.d>a.distance-2.5);
    let d=a.crystals[a.crystals.length-1]!.d;
    while(d<a.distance+9){
      // A jump lasts .8s. Leave room to land before each new takeoff.
      const gap=.93+Math.max(0,.22-a.time*.004)+Math.random()*.26;
      d+=gap*trailSpeed(d+3);
      a.crystals.push(crystal(d,Math.floor(Math.random()*5)));
    }
    a.score=Math.floor(a.time*10+1e-6);
    const earned=Math.floor(a.score/100)*8;
    g.gold+=earned-a.reward;
    a.reward=earned;
  }
  if(a.crystals.some(c=>Math.abs(c.d-a.distance)<c.wide&&a.height<c.high))hurt();
  if(!a.hp){if(a.endless)finishTrail(a);return;}
  if(!a.endless&&a.distance>=54){rememberCat(1);g.trial=trial("ready");}
}
function starTrial(g:Game,p:Actor,input:Stick,dt:number){
  const a=g.trial={...g.trial!};
  g.clock+=dt;a.time+=dt;
  const action=input.interact;
  if(input.exitTrial||(action&&a.stage==="won")){
    if(a.stage==="run"&&a.endless)finishTrail(a);
    g.trial=undefined;p.x=6;p.y=10.15;g.west=0;
    g.aimX=1;g.aimY=0;g.dash=g.dodgeBuffer=g.attackCd=0;
    g.swing=undefined;g.castFx=undefined;
    return g;
  }
  if(a.stage==="shrine"||a.stage==="ready"){
    // Match the harbor's 3.55 tiles/s across a 19-tile view.
    const direction=Math.abs(input.x)>.12?Math.sign(input.x):0;
    const previous=a.x;
    if(direction)a.left=direction<0;
    a.x=Math.min(.89,Math.max(.08,a.x+direction*dt*(3.55/19)));
    a.moving=a.x!==previous;
    if(a.stage==="ready"){
      if(input.endless)g.trial=trial("run",true);
      else if(action)g.trial=trial("duel");
      return g;
    }
    if(action&&Math.abs(a.x-.65)<.17){a.moving=false;a.stage=catProgress()>=1?"ready":"talk";a.line=0;}
    return g;
  }
  if(a.stage==="talk"){
    if(action&&++a.line===3)g.trial=trial(catProgress()>=1?"ready":"run");
    return g;
  }
  if((a.stage==="result"||a.stage==="won")&&input.endless&&catProgress()>=1){
    g.trial=trial("run",true);return g;
  }
  if(a.stage==="result"){if(action)g.trial=trial("ready");return g;}
  if(a.stage==="lost"){
    if(action)g.trial=trial("run");
    return g;
  }
  if(a.stage==="won")return g;
  a.inv=Math.max(0,a.inv-dt);a.cool=Math.max(0,a.cool-dt);
  if(input.dodge&&a.height===0)a.vy=4.4;
  a.height=Math.max(0,a.height+a.vy*dt-5.5*dt*dt);
  a.vy=a.height>0?a.vy-11*dt:0;
  const hurt=()=>{
    if(a.inv>0)return;
    a.inv=.65;
    if(--a.hp===0){
      if(a.stage==="duel"){g.trial=trial("ready");return;}
      a.stage="lost";
      a.height=a.vy=a.cool=a.inv=0;
      a.moving=false;
    }
  };
  if(a.stage==="run"){
    runTrail(g,a,dt,hurt);
    return g;
  }
  a.moving=Math.abs(input.x)>.15;
  if(a.moving)a.left=input.x<0;
  a.x=Math.max(.06,Math.min(.74,a.x+input.x*dt*.54));
  const period=a.boss>6?2.3:1.85;
  const old=a.cycle;
  a.cycle+=dt;
  if(a.cycle>=period){a.cycle=0;a.mark=a.x;a.shot=2;}
  if(a.cycle<.55)a.mark=a.x;
  if(old<.34&&a.cycle>=.34)a.shot=.82;
  if(old<1.12&&a.cycle>=1.12&&Math.abs(a.x-a.mark)<.105)hurt();
  if(a.shot>-.1&&a.shot<=.82){
    a.shot-=dt*.66;
    if(Math.abs(a.shot-a.x)<.045&&a.height<.38)hurt();
  }
  if(a.hp&&action&&!a.cool&&a.height<.25){
    a.left=false;a.cool=.42;
    if(a.x>.53&&--a.boss===0){rememberCat(2);a.stage="won";}
  }
  return g;
}

export function liveTick(g: Game, stick: Stick, dt: number): Game {
  if(g.draft?.length)return g;
  if (g.over && g.zone === "dungeon") return failHome(g);
  if (g.over) return g;
  const realDt=Math.min(.05,Math.max(0,dt));
  const stepDt=realDt*(g.execution? .28:(g.stopTime??0)>0? .08:(g.slowTime??0)>0? .42:1);
  if (stepDt === 0) return g;
  const next = clone(g); 
  if(g.execution)next.execution=g.execution.remaining<=realDt?undefined:
    {...g.execution,remaining:g.execution.remaining-realDt};
  next.stopTime=Math.max(0,(g.stopTime??0)-realDt);
  next.slowTime=Math.max(0,(g.slowTime??0)-realDt);
  next.shake=Math.max(0,g.shake-realDt*6);
  next.eruptions=g.eruptions?.filter(f=>f.until>g.clock);
  next.fusionFx=g.fusionFx?.filter(f=>f.until>g.clock);
  next.arcs=g.arcs?.filter(a=>a.until>g.clock);
  next.falls=g.falls?.filter(f=>g.clock-f.start<.58);
  if(next.contract&&next.contract.until<=g.clock)next.contract=undefined;
  next.impacts=g.impacts?.filter(f=>f.until>g.clock);
  const p = player(next);
  if(next.trial)return starTrial(next,p,stick,realDt);
  const peaceful=next.zone==="dungeon"&&(next.rest||!!next.fork);
  next.clock+=peaceful?realDt:stepDt;
  if(next.lootFx&&next.clock-next.lootFx.start>2.6)next.lootFx=undefined;
  if(next.ultFx&&next.clock-next.ultFx.start>=.72)next.ultFx=undefined;
  if(next.castFx&&next.clock-next.castFx.time>=.48)next.castFx=undefined;
  if(peaceful){
    next.peacefulSeconds=(g.peacefulSeconds??0)+realDt;
    companionTick(next,p,realDt);
    return next.fork?walkFork(next,p,stick,realDt):next;
  }
  if(stick.toggleMode&&p.classId==="hajimi")next.starMode=!next.starMode;
  next.fatfishMode ??= "melee";
  if (stick.toggleMode && p.classId === "fatfish") {
    next.fatfishMode = next.fatfishMode === "melee" ? "ranged" : "melee";
    L(next, next.fatfishMode === "ranged" ? "Big Fat Fish switches to Basin Toss!" : "Big Fat Fish returns to Basin Brawl!", next.fatfishMode === "ranged" ? "大肥鱼切换为铁盆投掷形态！" : "大肥鱼切换回铁盆近战形态！");
  }
  if(next.zone==="dungeon"&&!next.rest&&p.alive){
    next.awake=Math.max(0,(next.awake??0)-stepDt);
    if(g.awake&&!next.awake&&next.spent&&next.mastery==="tempo")gain(next,35);
    if(stick.awaken&&next.awake&&!next.spent)unleash(next,p);
    if(stick.awaken&&!next.awake&&(next.charge??0)>=100){
      next.charge=0;next.spent=false;next.awake=6;next.awakeStart=next.clock;next.element=0;
      next.shake=Math.max(next.shake,.55);
      if(p.classId==="wizard")p.mana=p.maxMana;
      if(p.classId==="cleric")p.hp=Math.min(p.maxHp,p.hp+8);
      L(next,awakenings[p.classId][1]+" awakened!",awakenings[p.classId][0]+"觉醒！");
    }
  }
  if(next.zone==="town"&&next.talking!=null){
    next.clock=g.clock;
    if(stick.interact)next.talking=undefined;
    return next;
  }
  if(next.zone==="town" && next.room){
    const room=next.room={...next.room};
    room.walking=false;
    if(next.focus||next.shopOpen){
      if(stick.interact){next.focus=null; next.shopOpen=false;}
      return next;
    }
    const length=Math.hypot(stick.x,stick.y);
    if(length>.12){
      const speed=stepDt*.52/length;
      room.x=Math.max(.21,Math.min(.79,room.x+stick.x*speed));
      room.y=Math.max(.47,Math.min(.88,room.y+stick.y*speed));
      room.walking=true;
      if(stick.x)room.facing=stick.x<0;
    }
    if(stick.interact){
      if(room.y>=.78){next.room=undefined;next.place=null;next.shopNear=false;}
      else if(room.y<=.62){
        if(room.id==="gate")return startDungeon(next);
        if(room.id==="shop")next.shopOpen=true;
        else next.focus=room.id;
      }
    }
    return next;
  }
  if (next.pet === "moth" && p.hp < p.maxHp) p.hp = Math.min(p.maxHp, p.hp + (1.2 + (next.petBond??0) * 0.08) * stepDt);
  next.iframe = Math.max(0, next.iframe - stepDt);
  const reflexRank = loadMeta().ranks.reflex ?? 0;
  next.dodgeCd = Math.max(0, next.dodgeCd - stepDt * (1 + reflexRank * 0.05));
  next.attackCd = Math.max(0, next.attackCd - stepDt);
  next.dash = Math.max(0, next.dash - stepDt);
  decayStatuses(next, stepDt);
  if (next.over || !p.alive) return next;

  const len = Math.hypot(stick.x, stick.y);
  if (len > 0.12) {
    next.aimX = stick.x / len;
    next.aimY = stick.y / len;
  }
  if (next.combo && next.clock >= next.combo.until) next.combo = undefined;
  next.perfectLeft = Math.max(0,(g.perfectLeft ?? 0) - realDt);
  next.dodgeBuffer = stick.dodge ? .1 : Math.max(0,(g.dodgeBuffer ?? 0) - realDt);
  const cost=dodgeCost(next);
  if (next.dodgeBuffer > 0 && next.dodgeCd <= 0 && p.stamina >= cost && next.dash <= 0) {
    p.stamina -= cost;
    next.shadowUntil=next.clock+1;
    next.dodgeBuffer = 0;
    next.perfectLeft = next.runes?.includes(34) ? .17 : .13;
    // Cancel recovery without erasing damage already dealt or duplicating a throw.
    next.swing = undefined;
    next.attackCd = Math.min(next.attackCd,.18);
    next.dash = 0.18;
    next.iframe = 0.26;
    next.dodgeCd = next.zone==="dungeon"&&next.wave%5===0&&next.fused?.[1] ? (next.fused[1]===2 ? .36 : .54) : .72;
    if(next.wave%5===0&&next.fused?.[1])fusion(next,p,1);
    if(next.fused?.[8])fusion(next,p,8);
    if(next.runes?.includes(28))next.dodgeCd*=.88;
    if(next.runes?.includes(19))next.dodgeCd*=1.45;
    if(next.awake&&p.classId==="assassin"){
      next.dodgeCd*=.5;
      next.assuredUntil=next.clock+1;
    }
    const mag=Math.hypot(next.aimX,next.aimY);
    next.dashX=mag?next.aimX/mag:1;
    next.dashY=mag?next.aimY/mag:0;
  }
  const moving = next.dash > 0 || len > 0.12;
  if (moving) {
    const speed = (next.dash > 0 ? 8.4 : 3.55) * stepDt;
    const mx = next.dash > 0 ? next.dashX : stick.x / len;
    const my = next.dash > 0 ? next.dashY : stick.y / len;
    const drift=next.dash?undefined:next.glide;
    slide(next,p,drift?.x!=null?mx*speed*.45+drift.x*stepDt*.55:mx*speed,drift?my*speed*.45+drift.y*stepDt*.55:my*speed);
  }else if(next.glide)slide(next,p,next.glide.x*stepDt*.85,next.glide.y*stepDt*.85);
  p.stamina = Math.min(p.maxStamina, p.stamina + (next.runes?.includes(38)?3.2:2.4) * stepDt);
  p.mana = Math.min(p.maxMana, p.mana + (next.runes?.includes(29)?3:2) * stepDt);

  if (next.zone === "town") {
    next.west=stick.x<-.6&&p.x<4.32&&!next.focus&&!next.shopOpen?(g.west??0)+realDt:0;
    if(next.west>.65){
      next.trial=trial("shrine");next.place=null;next.resident=undefined;next.dash=0;
      return next;
    }
    const hearth = next.actors.find((a) => a.alive && a.name === "hearth");

    if (hearth && Math.hypot(hearth.x - p.x, hearth.y - p.y) < 1.2) p.hp = Math.min(p.maxHp, p.hp + (10 + loadHome().homeLevel * 2) * stepDt);
    if(next.focus && stick.interact){next.focus=null;return next;}
    syncShop(next,false);
    const spot = placeAt(p.x, p.y);  
    const nearby=residents.findIndex((_,i)=>{
      const r=route(i,next.clock);
      return Math.hypot(r.x-p.x,r.y-p.y)<1.1;
    });
    next.resident=nearby>=0&&!next.focus&&!spot&&!next.shopNear?nearby:undefined;
    if(next.resident!=null&&stick.interact){
      next.talking=next.resident;
      next.place=null;next.dash=0;
      if(nearby===2&&!next.trade){
        const rarity=Math.random()<.28?"epic":"rare";
        next.trade={rune:Math.floor(Math.random()*etchings.length),name:WEAPON_NAMES[p.classId][rarity],classId:p.classId,rarity,bonus:RARITY_BONUS[rarity]};
      }
      return next;
    }
    if(stick.interact && (next.shopNear || (spot && spot!=="farm" && spot!=="dock"))){
      next.room={id:next.shopNear?"shop":spot!,x:.5,y:.72,facing:false,walking:false};
      next.dash=0;next.focus=null;next.place=null;next.shopNear=false;
      return next;
    }
    next.place = spot;
    if (spot === "gate") {
      next.focus = null;

      const hint = next.lang === "zh" ? "按 E 进入地牢。" : "Press E to enter the dungeon.";
      if (next.messages[0] !== hint) L(next, "Press E to enter the dungeon.", "按 E 进入地牢。");
      return next;
    }
    if (!spot || next.shopNear) next.focus = null;
    else if (stick.interact) next.focus = next.focus === spot ? null : spot;
    if (next.shopOpen || next.focus) return next;
    const tx = Math.floor(p.x);
    const ty = Math.floor(p.y);
    const onGate = tx >= 0 && ty >= 0 && tx < MAP_W && ty < MAP_H && next.tiles[idx(tx, ty)] === 2;
    if(onGate && stick.interact)next.room={id:"gate",x:.5,y:.72,facing:false,walking:false};
    return next;
  }

  terrainTick(next,p,stepDt,stick.interact);
  if(!p.alive)return failHome(next);
  const blend=1-Math.exp(-stepDt*7);
  next.motionX=(g.motionX??0)*(1-blend)+blend*(p.x-player(g).x)/stepDt;
  next.motionY=(g.motionY??0)*(1-blend)+blend*(p.y-player(g).y)/stepDt;
  // Telegraph a cut-off on a sustained run. A turn or a dash escapes it.
  if(!next.rest && !next.shopOpen && next.wave%5!==0){
    const speed=Math.hypot(next.motionX,next.motionY);
    next.pursuit=Math.max(0,(next.pursuit??0)+stepDt*(speed>2.35?1:-2));
    if(next.pursuit>Math.max(2.75,3.85-next.wave*.06) && next.hazards.length<3){
      const lead=2.55/speed;
      const x=p.x+next.motionX*lead,y=p.y+next.motionY*lead;
      if(!solid(next,x,y)){
        next.hazards.push({x,y,r:1.25,kind:"vent",arm:.78,life:1.25,tick:0});
        next.pursuit=0;
      }
    }
  }
  reinforcements(next);
  const bodies=foes(next);
  // One nearby guard screens the caster during its telegraph. Others keep pursuing.
  const caster=bodies.find(a=>a.intent?.mode==="shot"&&!hasStatus(a,"stun"));
  const guard=caster&&bodies.find(a=>!a.rank.includes("boss")&&["orc","brute","champion","skeleton"].includes(a.kind)&&
    !hasStatus(a,"stun")&&Math.hypot(a.x-caster.x,a.y-caster.y)<4);
  syncShop(next, stick.interact);
  if (next.shopOpen) return next;
  companionTick(next,p,stepDt);
  for (const e of bodies) {
    if((e.brokenUntil??0)>next.clock||(e.recoilUntil??0)>next.clock)continue;
    if (!e.alive || hasStatus(e, "stun")) {e.intent=undefined;continue;}
    const dx = p.x - e.x;
    const dy = p.y - e.y;
    const dist = Math.hypot(dx, dy) || 0.001;
    if(e.rank.includes("boss")&&(next.guardianEntry??0)>next.clock){e.striding=false;continue;}
    if(e.plan){e.striding=false;continue;}
    const ranged = (e.kind==="cultist"||e.kind==="wraith")&&!e.rank.includes("boss");
    e.xp = Math.max(0, e.xp - stepDt);
    e.striding=(!ranged&&dist>.58)||(ranged&&(dist<2.2||dist>7));
    const hunter = (e.kind==="spider" || e.kind==="rat") && !e.rank.includes("boss");
    if (!e.intent && e.xp<=0 && ((ranged && dist>2.2 && dist<7) ||
        (hunter && dist>2 && dist<4.6 && !bodies.some(other=>other.intent?.mode==="rush")))) {
      const lead=ranged ? Math.min(.9,dist*.21) : .72;
      const angle=Math.atan2(dy+next.motionY*lead,dx+next.motionX*lead);
      const delay=ranged ? .42 : .58;
      e.intent={mode:ranged?"shot":"rush",angle,delay,remaining:delay,length:ranged?(e.kind==="wraith"?11.22:9.46):dist+.55};
    }
    if(e.intent){
      const action=e.intent;
      e.striding=false;
      if(action.remaining>0){
        e.intent={...action,remaining:Math.max(0,action.remaining-stepDt)};
        continue;
      }
      const ux=Math.cos(action.angle),uy=Math.sin(action.angle);
      if(action.mode==="shot"){
        const ghost=e.kind==="wraith", speed=ghost?5.1:4.3;
        for(const offset of ghost?[-.32,0,.32]:[0]){
          const direction=action.angle+offset;
          next.shots.push({x:e.x,y:e.y,vx:Math.cos(direction)*speed,vy:Math.sin(direction)*speed,life:2.2,dmg:ghost?5:4});
        }
        e.xp=ghost?1.03:1.48;
        e.attackUntil=next.clock+.24;
        e.intent=undefined;
        continue;
      }
      e.striding=true;
      let travel=Math.min(action.length,stepDt*11),left=action.length;
      while(travel>0 && Math.hypot(p.x-e.x,p.y-e.y)>=.72){
        const stride=Math.min(.16,travel);
        const x=e.x,y=e.y;
        slide(next,e,ux*stride,uy*stride);
        if(Math.hypot(e.x-x-ux*stride,e.y-y-uy*stride)>.0001){e.x=x;e.y=y;left=0;break;}
        travel-=stride;left-=stride;
      }
      if(Math.hypot(p.x-e.x,p.y-e.y)>=.72){
        if(left>.001)e.intent={...action,length:left};
        else {e.intent=undefined;e.xp=1.2;applyStatus(e,"stun",.5);}
        continue;
      }
      e.intent=undefined;
    } else if (ranged && dist < 2.2) {
      slide(next, e, (-dx / dist) * foeSpeed(e, next) * stepDt * 0.75, (-dy / dist) * foeSpeed(e, next) * stepDt * 0.75);
    } else if ((!ranged && dist > 0.58) || (ranged && dist > 7)) {
      const lead=Math.min(1,Math.max(0,(dist-1.2)/3));
      const side=(e.id%3)-1;
      const predict=side===0?0:lead*.82;
      let tx=dx+next.motionX*predict-side*dy/dist*lead*1.12;
      let ty=dy+next.motionY*predict+side*dx/dist*lead*1.12;
      if(caster&&guard===e&&dist>1.5){
        tx=dx+.38*(caster.x-p.x);
        ty=dy+.38*(caster.y-p.y);
      }else if(e.kind==="goblin"&&bodies.some(a=>a.intent?.mode==="rush")){
        const flank=e.id%2?1:-1;
        tx-=flank*dy/dist*lead*2;
        ty+=flank*dx/dist*lead*2;
      }
      const norm=Math.hypot(tx,ty)||1;
      const speed=foeSpeed(e,next)*stepDt;
      const beforeX=e.x,beforeY=e.y;
      slide(next,e,tx/norm*speed,ty/norm*speed);
      if(Math.hypot(e.x-beforeX,e.y-beforeY)<speed*.22)slide(next,e,dx/dist*speed,dy/dist*speed);
    }
    if (Math.hypot(p.x - e.x, p.y - e.y) < 0.72 && e.xp <= 0 && p.alive) {
      if(e.rank.includes("boss")){
        e.mana=Math.min(e.mana,.82);
        continue;
      }
      if(next.iframe<=0 && (next.hurtUntil??0)>next.clock)continue;
      if (next.iframe > 0) {
        // A dodge that passes through an enemy's attack window earns a brief counter opportunity.
        e.xp = e.rank === "boss" || e.rank === "elite-boss" ? 0.9 : 0.72;
        e.attackUntil=next.clock+.24;
        if (!perfectDodge(next,p,e.id)) continue;
        applyStatus(e, "stun", 0.45);
        strike(next, p, e, 2);
        L(next, "Perfect dodge! Counterattack.", "完美闪避！反击成功。");
      } else {
        e.xp = e.rank === "boss" || e.rank === "elite-boss" ? 0.9 : 0.72;
        e.attackUntil=next.clock+.24;
        {
          const hpBefore = p.hp;
          strike(next, e, p);
          if (e.affix === "siphon" && e.alive) e.hp = Math.min(e.maxHp, e.hp + Math.ceil(Math.max(0, hpBefore - p.hp) * 0.35));
        }
        if (next.over) return failHome(next);
      }
    }
  }
  for (let i = 0; i < bodies.length; i++) {
    for (let j = i + 1; j < bodies.length; j++) {
      const a = bodies[i]!;
      const b = bodies[j]!;
      if (!a.alive || !b.alive) continue;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.hypot(dx, dy) || 0.001;
      if (dist > 0.48) continue;
      const push = ((0.48 - dist) / dist) * 0.35;
      slide(next, a, -dx * push, -dy * push);
      slide(next, b, dx * push, dy * push);
    }
  }

  if((next.counterUntil??0)<=next.clock ||
     (next.counterTarget!=null&&!next.actors.some(a=>a.alive&&a.id===next.counterTarget))){
    next.counterTarget=undefined;next.counterUntil=undefined;
  }
  if (next.attackCd <= 0 && next.dash <= 0 && p.alive) {
    const reach = p.classId==="hajimi"?(next.starMode?5.4:1.55):p.classId === "fatfish" && next.fatfishMode === "ranged" ? 5.2 : attackRange(p.classId);
    let best: Actor | null = null;
    let bestD = reach;
    for (const e of foes(next)) {
      const d = Math.hypot(e.x - p.x, e.y - p.y);
      if(e.id===next.counterTarget&&d<=reach){
        best=e;
        break;
      }
      if (d <= bestD) {
        best = e;
        bestD = d;
      }
    }
    if (best) {
      next.attackCd = p.classId === "fatfish" && next.fatfishMode === "ranged" ? 0.82 : p.classId === "archer" ? 0.38 : 0.48;
      if(activeSet(p)===6)next.attackCd*=.90;
      if(legendary(p)==="archer")next.attackCd*=.88;
      next.attackCd*=Math.max(.44,.88**stacks(next,1)*(p.weapon.rune===3?.92:1)*(originOf(p.weapon)===6?.85:1));
      if(next.runes?.includes(44))next.attackCd*=.92;
      if(next.runes?.includes(20))next.attackCd*=.7;
      if(next.awake&&p.classId==="berserker")next.attackCd*=.65;
      if(p.classId==="hajimi")next.attackCd*=(next.starMode?.69:.34)/.48*(next.awake?.68:1);
      if(next.awake&&p.classId==="fatfish")next.attackCd*=.7;
      next.swing={time:next.clock,duration:next.attackCd,dx:best.x-p.x,dy:best.y-p.y,throwing:p.classId==="fatfish"&&next.fatfishMode==="ranged"};
      next.aimX = best.x - p.x;
      next.aimY = best.y - p.y;
      if (p.classId === "fatfish" && next.fatfishMode === "ranged") {
        const angle = Math.atan2(best.y - p.y, best.x - p.x);
        next.basinShots ??= [];
        next.basinShots.push({ x: p.x, y: p.y, vx: Math.cos(angle) * 8.2, vy: Math.sin(angle) * 8.2, age: 0, phase: "outbound", counterTarget:best.id===next.counterTarget?best.id:undefined, basic:true, bonus: next.awake?3:0, splash: next.awake?1.55:0.28, stun: 0 });
        L(next, "Iron basin launched!", "大铁盆飞出去了！");
      } else {
        strike(next, p, best, p.classId==="hajimi"&&next.starMode?2:0, p.classId === "wizard" ? 1 : 0, true);
      }
    }
  }
  if (!next.rest) {
    for (const b of bodies) {
      if (!b.alive || (b.rank !== "boss" && b.rank !== "elite-boss")) continue;
      if((next.guardianEntry??0)>next.clock||(b.brokenUntil??0)>next.clock)continue;
      const elite=b.rank==="elite-boss",region=regionIndex(next.wave);
      const phase=b.hp<=b.maxHp*.3?3:b.hp<=b.maxHp*.68?2:1;
      if(phase>(b.phase??1)){
        b.phase=phase;next.shake=.8;
        // A broken ring leaves two escape lanes. Each region rotates the pattern.
        const spoke=Math.atan2(p.y-b.y,p.x-b.x)+region*Math.PI/7;
        for(const j of [1,2,3,5,6,7]){
          const a=spoke+j*Math.PI/4,r=phase===2?2.65:2.15;
          const x=p.x+Math.cos(a)*r,y=p.y+Math.sin(a)*r;
          if(!solid(next,x,y))next.hazards.push({x,y,r:.79,arm:1.2,delay:1.2,
            sourceId:b.id,sigil:region,fractured:true,kind:"vent",life:1.7,tick:.3});
        }
        if(!b.plan)b.mana=Math.min(.84,b.mana);
        if(phase===2){
          const count=elite?2:1;
          for(let j=0;j<count;j++)(next.arrivals??=[]).push({
            kind:regions[region][5],angle:Math.atan2(p.y-b.y,p.x-b.x)+j*Math.PI,
            due:next.clock+1.25+j*.8,x:0,y:0,marked:false
          });
          L(next,"Reinforcements incoming!","首领召集援军！");
        }else L(next,"Enraged! Watch the ground.","首领狂暴！注意脚下。");
      }
      b.mana-=stepDt;
      const turn=Math.atan2(p.y-b.y,p.x-b.x);
      if(!b.plan&&b.mana<=.82){
        const cycle=b.cycle??0;
        const angles:number[]=[];
        const mark=(x:number,y:number,r:number,arm:number)=>{
          if(!solid(next,x,y))next.hazards.push({x,y,r,arm,delay:arm,sourceId:b.id,sigil:region,kind:"vent",life:arm+.5,tick:.3});
        };
        const radial=(n:number,offset:number)=>{
          for(let j=0;j<n;j++)angles.push(offset+j*2*Math.PI/n);
        };
        const fan=(count:number,spread:number)=>{
          for(let j=-count;j<=count;j++)angles.push(turn+j*spread);
        };
        const along=(f:number,side:number,r:number,delay:number)=>{
          mark(p.x+Math.cos(turn)*f-Math.sin(turn)*side,p.y+Math.sin(turn)*f+Math.cos(turn)*side,r,delay);
        };
        switch(region){
          case 0: // Roots close around the last known position.
            fan(phase,.37);
            for(const side of [-1,1])for(let j=2;j>=1;j--)along(0,side*j*1.42,.81,.8+(2-j)*.23);
            mark(p.x,p.y,1.08,1.34);
            break;
          case 1:
            radial(8,cycle*Math.PI/8);
            for(const axis of [0,Math.PI/2])for(const j of [-2,-1,1,2]){
              const dir=axis+cycle*Math.PI/4;
              mark(p.x+j*1.35*Math.cos(dir),p.y+j*1.35*Math.sin(dir),.73,.84+.17*Math.abs(j));
            }
            mark(p.x,p.y,.84,.84);
            break;
          case 2:
            for(let j=-3;j<=3;j++)along(j*1.14,0,.71,.85+.04*j);
            if(phase>1)for(const j of [-2,-1,1,2])along(0,j*1.14,.71,1.36);
            fan(1,.16);
            break;
          case 3:
            for(let j=0;j<phase+2;j++){
              const dir=cycle+j*2.4;
              mark(p.x+Math.cos(dir)*j*.79,p.y+Math.sin(dir)*j*.79,1.27,.86+j*.23);
            }
            fan(2,.64);
            break;
          case 4:
            radial(10+phase*2,turn+Math.PI/(10+phase*2));
            for(let j=0;j<8;j++)if(j!==(cycle%8)&&j!==(cycle+1)%8)
              mark(p.x+2.15*Math.cos(j*Math.PI/4),p.y+2.15*Math.sin(j*Math.PI/4),.87,1.22);
            break;
          case 5:
            radial(6+phase*2,cycle*.48);
            for(let j=0;j<6;j++){
              const dir=cycle+j*Math.PI/3;
              mark(p.x+1.8*Math.cos(dir),p.y+1.8*Math.sin(dir),.98,.78+j*.14);
            }
            mark(p.x,p.y,1.32,1.81);
            break;
          default:
            for(let i=0;i<3;i++)for(let j=-3;j<=3;j++)
              if(j!==((cycle+i)%3)-1)along((i-1)*1.5,j*1.46,.74,.87+i*.37);
            fan(1,.45);
        }
        b.plan={kind:"burst",angles};
      }
      if(!b.plan||b.mana>0)continue;
      const plan=b.plan;b.plan=undefined;b.cycle=(b.cycle??0)+1;
      b.xp=1.15;
      b.mana=(b.hp<=b.maxHp*.15?1.85:[0,3.05,2.55,2.12][phase]!)-(elite ? .18 : 0);
      b.attackUntil=next.clock+.4;
      if(plan.kind==="ring"){
        next.hazards.push({sourceId:b.id,x:b.x,y:b.y,r:2.6,kind:"vent",life:.59,arm:.26,tick:.2});
      }else{
        const speed=[4.3,4.9,7,4.1,3.6,4.6,4][region]!+phase*.33+(elite ? .45 : 0);
        for(const angle of plan.angles)next.shots.push({sourceId:b.id,sigil:region,x:b.x,y:b.y,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,life:3.6,dmg:5+phase+(elite?1:0)});
      }
    }
    const kept: Shot[] = [];
    for (const s of next.shots) {
      s.x += s.vx * stepDt;
      s.y += s.vy * stepDt;
      s.life -= stepDt;
      if (s.life <= 0) continue;
      const tx = Math.floor(s.x);
      const ty = Math.floor(s.y);
      if (tx < 0 || ty < 0 || tx >= MAP_W || ty >= MAP_H || next.tiles[idx(tx, ty)] === 0) continue;
      if (p.alive && Math.hypot(s.x - p.x, s.y - p.y) < 0.38) {
        if(next.iframe>0){perfectDodge(next,p,s.sourceId);}
        else if((next.hurtUntil??0)<=next.clock){
          const damage=incoming(next,s.dmg-(next.runes?.includes(31)?2:0));
          impact(next,p,damage,"hurt");next.hurtUntil=next.clock+.32;
          p.hp -= damage;doveRescue(next,p);
          next.shake = 1;
          if (p.hp <= 0) {
            p.hp = 0;
            p.alive = false;
            finishRun(next);
            L(next, "A shot brings you down.", "你被弹幕打倒了。");
          }
        }
        continue;
      }
      kept.push(s);
    }
    next.shots = kept;
    const basinKept: BasinShot[] = [];
    for (const shot of next.basinShots ?? []) {
      shot.age += stepDt;
      if (shot.phase === "outbound") {
        const oldX = shot.x, oldY = shot.y;
        shot.x += shot.vx * stepDt; shot.y += shot.vy * stepDt;
        const blocked = solid(next, shot.x, shot.y) || shot.age > 0.9;
        const hit = foes(next).find((e) => (shot.counterTarget==null || shot.counterTarget!==next.counterTarget || e.id===shot.counterTarget) && Math.hypot(e.x - shot.x, e.y - shot.y) < 0.48);
        if (hit || blocked) {
          if (hit) {
            const {x:hitX,y:hitY}=hit;
            strike(next, p, hit, shot.bonus, 0, shot.basic);
            for (const foe of foes(next)) {
              if (!foe.alive || foe.id === hit.id) continue;
              if (Math.hypot(foe.x - hitX, foe.y - hitY) <= shot.splash) {
                strike(next, p, foe, Math.max(0, shot.bonus - 2));
                if (shot.stun > 0 && foe.alive) applyStatus(foe, "stun", shot.stun);
              }
            }
            if (shot.stun > 0 && hit.alive) { applyStatus(hit, "stun", shot.stun); applyStatus(hit, "slow", 1.4); }
            next.shake = Math.max(next.shake, shot.stun > 0 ? 0.9 : 0.35);
            L(next, shot.stun > 0 ? "Basin Meteor detonates in a crushing shockwave!" : "The iron basin crashes into its target!", shot.stun > 0 ? "铁盆流星砸中目标，爆发强力震荡波！" : "大铁盆重重砸中目标！");
          }
          next.basinImpacts ??= [];
          next.basinImpacts.push({ x: shot.x, y: shot.y, life: 0.42, maxLife: 0.42 });
          shot.phase = "returning";
        }
      } else {
        const dx = p.x - shot.x, dy = p.y - shot.y;
        const dist = Math.hypot(dx, dy) || 0.001;
        const speed = 11.5;
        shot.vx = (dx / dist) * speed; shot.vy = (dy / dist) * speed;
        shot.x += shot.vx * stepDt; shot.y += shot.vy * stepDt;
        if(dist<.42){
          gain(next,10);
          if(next.evolution==="flow")p.hp=Math.min(p.maxHp,p.hp+2);
          continue;
        }
        if(shot.age>3.2)continue;
      }
      basinKept.push(shot);
    }
    next.basinShots = basinKept;
    next.basinImpacts = (next.basinImpacts ?? []).map((effect) => ({ ...effect, life: effect.life - stepDt })).filter((effect) => effect.life > 0);
    const beat = Math.floor((next.clock-(next.peacefulSeconds??0)) / (next.arena===2?4:7));
    if (next.wave > 1 && beat > next.turn) {
      next.turn = beat;
      spawnHazard(next);
    }
    const still: Hazard[] = [];
    for (const h of next.hazards) {
      h.life -= stepDt;
      h.arm = Math.max(0, h.arm - stepDt);
      if (h.life <= 0) continue;
      const dist = Math.hypot(p.x - h.x, p.y - h.y);
      if (h.kind === "vent") {
        if (h.arm > 0) {
          still.push(h);
          continue;
        }
        if(dist<h.r) perfectDodge(next,p,h.sourceId);
        if (dist < h.r) hurtByHazard(next,p,h.tick===0?4:h.tick===.2?8:6);
        if(h.fractured&&!next.execution)still.push({kind:"seep",fractured:true,x:h.x,y:h.y,r:h.r,arm:0,life:2.6,tick:.5});
        if(h.sigil!=null)(next.eruptions??=[]).push({x:h.x,y:h.y,r:h.r,sigil:h.sigil,until:next.clock+.32});
        else L(next, "The crack bursts.", "裂隙爆开。");
        continue;
      }
      if (dist < h.r) {
        p.stamina = Math.max(0, p.stamina - (regionIndex(next.wave)===4?6:4) * stepDt);
        h.tick -= stepDt;
        if (h.tick <= 0) {
          h.tick = 0.65;
          hurtByHazard(next, p, 2);
        }
      }
      still.push(h);
    }
    next.hazards = still;
  }

  if (stick.skill && p.alive && !next.over) {
    const prior=next.castFx;
    castNow(next,stick.skill);
    if(next.castFx!==prior){
      gain(next,p.classId==="wizard"||p.classId==="cleric"?25:10);
      if(next.evolution==="flow"){
        const info=SKILL_INFO[stick.skill];
        if(info.pool==="mana")p.mana=Math.min(p.maxMana,p.mana+info.cost*.5);
        else p.stamina=Math.min(p.maxStamina,p.stamina+info.cost*.5);
      }
    }
  }

  const due = Math.floor((next.clock-(next.peacefulSeconds??0)) / 12);
  if (due > next.lootAt && p.alive && !next.over) {
    next.lootAt = due;
    next.gold += 6 + due * 4;
  }

  if (!p.alive || next.over) return next.zone === "dungeon" && next.over ? failHome(next) : next;
  const chest = next.actors.find((a) => a.alive && a.kind === "chest" && Math.hypot(a.x - p.x, a.y - p.y) < 0.55);
  if(chest&&next.pocket.every(Boolean)){
    if(next.fullChest!==chest.id)L(next,"Pocket full. Free a slot to collect.","背包已满，腾出空位即可拾取。");
    next.fullChest=chest.id;
  }else{
    next.fullChest=undefined;
    if(chest)stashChest(next,chest);
  }
  // Reap only after kill rewards, splash damage and pickups have finished.
  next.actors=next.actors.filter(a=>a.alive||a.id===next.playerId);

  if (!next.rest && !next.arrivals?.length && p.alive && foes(next).length === 0 && next.wave > 0) {
    if(!next.contract?.paid)next.contract=undefined;
    next.counterUntil=undefined;next.counterTarget=undefined;
    // Exploration bypasses the combat regeneration tick. Settle once on clear.
    p.stamina=p.maxStamina;
    next.swing=undefined;next.attackCd=0;next.combo=undefined;
    next.dodgeCd=next.dodgeBuffer=next.dash=next.perfectLeft=0;
    if(next.elitePrize){next.gold+=35;L(next,"Elite den cleared · +35 gold","精英巢穴清场 · +35 金币");next.elitePrize=false;}
    if (next.wave % 5 === 0) {
      next.rest = !next.execution;
      next.shots = [];
      next.basinShots = [];
      next.basinImpacts = [];
      next.hazards = [];
      if(next.execution)return next;

      L(next, "Five waves done. Continue, or carry the chests home.", "整备结束后，北门深入，南侧台阶带装备撤离。");
    } else {
      next.fork=crossroads(next);
      L(next,"North gate or eastern falls · E","北门深入或东侧跃下 · 靠近后按 E");
    }
  }

  // Dungeon sight is initialized by spawnFloor and is independent of movement.
  return next;
}


export function draftRecipes(g:Game,id:number){
  const preview=chooseBlessing(g,id);
  return pairs.flatMap(([a,b],i)=>(a===id||b===id)&&canFuse(preview,i)?[i]:[]);
}

// Resolve arena blows through the same equipment, blessings, counters and loot rules.
export const duelCombat = {clone, strike, perfectDodge};
