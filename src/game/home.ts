import { readSlot, writeSlot } from "./storage";
export type Echo = "bleed" | "ward" | "slow" | "shock";
export type PetId = "moth" | "rat" | "dove" | "dragon";
export type Favor = "none" | "chest" | "calm" | "elite";
export type PlaceId = "farm" | "dock" | "casino" | "kennel" | "hearth" | "gate" | "tailor";
export type Plot = { echo: Echo | null; grow: number };

export type Home = {
  produce:number; fed:number; trophies:number; star:boolean; rug:number; display:string[];
  plots: Plot[];
  pet: PetId | null;
  favor: Favor;
  lastEcho: Echo;
  petBond: number;
  companions:Partial<Record<PetId,{xp:number;bond:number}>>;
  homeLevel: number;
  totalKills: number;
  bossKills: number;
  bestWave: number;
};

const validHome = (h: Home) => Array.isArray(h.plots);
const KEY = "rogue-home";

export const PLACES: { id: PlaceId; x: number; y: number }[] = [
  { id: "hearth", x: 6.5, y: 7.65 },
  { id: "kennel", x: 11, y: 7.65 },
  { id: "farm", x: 6.5, y: 14.1 },
  { id: "casino", x: 23.8, y: 17.45 },
  { id: "dock", x: 30.4, y: 15 },
  { id: "gate", x: 16.5, y: 13.55 },
  { id: "tailor", x: 17, y: 7.5 },
];

export const PETS: { id: PetId; cost: number; zh: string; en: string; zhEffect: string; enEffect: string }[] = [
  { id: "moth", cost: 30, zh: "灯蛾", en: "Lamp moth", zhEffect: "缓慢恢复生命；羁绊越高，恢复越快", enEffect: "Slowly restores health; bond improves healing" },
  { id: "rat", cost: 40, zh: "钱鼠", en: "Coin rat", zhEffect: "击败敌人获得额外金币", enEffect: "Finds bonus gold from defeated foes" },
  { id: "dove", cost: 50, zh: "赦鸽", en: "Mercy dove", zhEffect: "每次远征替你挡下一次致命攻击", enEffect: "Blocks one lethal hit per expedition" },
  {id:"dragon",cost:0,zh:"星屑龙",en:"Stardust drake",zhEffect:"命中蓄能，进化后攻击第二个目标",enEffect:"Charges awakening. Evolved attacks chain to a second foe."},
];
export function petLevel(xp:number){return Math.min(5,1+Math.floor(xp/10));}
export function petVisible(h:Home,id:PetId){
  return id!=="dragon"||!!h.companions.dragon||(h.bossKills>=3&&Object.values(h.companions).some(p=>p&&p.bond>=10));
}
export function loadHome(): Home {
  const fresh = (): Home => ({
    produce:0, fed:-1, trophies:0, star:false, rug:0, display:[],
    plots: [
      { echo: null, grow: 0 },
      { echo: null, grow: 0 },
      { echo: null, grow: 0 },
      { echo: null, grow: 0 },
    ],
    pet: null,
    favor: "none",
    lastEcho: "ward",
    petBond: 0,companions:{},
    homeLevel: 0,
    totalKills: 0,
    bossKills: 0,
    bestWave: 0,
  });
  try {
    const raw = readSlot(KEY, validHome) ?? readSlot(KEY + "-backup", validHome);
    if (!raw || !Array.isArray(raw.plots)) return fresh();
    const base = fresh();
    base.plots = base.plots.map((plot, i) => {
      const saved = raw.plots[i] as Plot | undefined;
      if (!saved || !["bleed", "ward", "slow", "shock", null].includes(saved.echo)) return plot;
      return { echo: saved.echo, grow: Math.max(0, Math.min(3, Number(saved.grow) || 0)) };
    });
    for(const k of ["produce","fed","trophies","rug"] as const)
      if(Number.isSafeInteger(raw[k]) && raw[k]>=0) base[k]=raw[k];
    base.rug %= 3;
    base.trophies &= 127;
    base.star = raw.star === true;
    if(Array.isArray(raw.display) && raw.display.length===2 && raw.display.every(v=>typeof v==="string"))
      base.display=raw.display;
    base.pet = PETS.some((pet) => pet.id === raw.pet) ? raw.pet! : null;
    base.favor = ["none", "chest", "calm", "elite"].includes(raw.favor ?? "none") ? raw.favor ?? "none" : "none";
    base.lastEcho = ["bleed", "ward", "slow", "shock"].includes(raw.lastEcho ?? "ward") ? raw.lastEcho ?? "ward" : "ward";
    base.petBond = Math.max(0, Math.min(10, Number(raw.petBond) || 0));
    for(const {id} of PETS){
      const entry=raw.companions?.[id];
      if(entry||id===base.pet){
        const bond=id===base.pet?base.petBond:Math.max(0,Math.min(10,Number(entry?.bond)||0));
        base.companions[id]={xp:Math.min(40,Math.max(0,Number(entry?.xp??bond)||0)),bond};
      }
    }
    base.homeLevel = Math.max(0, Math.min(3, Number(raw.homeLevel) || 0));
    base.totalKills = Math.max(0, Number(raw.totalKills) || 0);
    base.bossKills = Math.max(0, Number(raw.bossKills) || 0);
    base.bestWave = Math.max(0, Number(raw.bestWave) || 0);
    return base;
  } catch {
    return fresh();
  }
}

export function saveHome(home: Home) {
  return writeSlot(KEY, home, validHome);
}

export function placeAt(x: number, y: number): PlaceId | null {
  let best: PlaceId | null = null;
  let bestD = 1.15;
  for (const place of PLACES) {
    const d = Math.hypot(place.x - x, place.y - y);
    if (d < bestD) {
      best = place.id;
      bestD = d;
    }
  }
  return best;
}

export function rememberEcho(echo: Echo) {
  const home = loadHome();
  home.lastEcho = echo;
  saveHome(home);
}

export function plantPlot(index: number) {
  const home = loadHome();
  const plot = home.plots[index];
  if (!plot || plot.echo) return home;
  plot.echo = home.lastEcho;
  plot.grow = 0;
  saveHome(home);
  return home;
}

export function waterPlot(index: number) {
  const home = loadHome();
  const plot = home.plots[index];
  if (!plot?.echo || plot.grow >= 3) return home;
  plot.grow = Math.min(3,plot.grow+(harborTime().rain?2:1));
  saveHome(home);
  return home;
}

export function harvestPlot(index: number) {
  const home = loadHome();
  const plot = home.plots[index];
  if (!plot?.echo || plot.grow < 3) return { home, echo: null as Echo | null, heal: 0 };
  const echo = plot.echo;
  const heal = echo === "shock" ? 14 : echo === "ward" ? 8 : 10;
  home.produce++;
  plot.echo = null;
  plot.grow = 0;
  saveHome(home);
  return { home, echo, heal };
}

export function rollFish(skill = 0) {
  const roll = Math.random();
  const rareChance = Math.min(0.52, 0.18 + Math.max(0, skill) * 0.075);
  if (roll < rareChance * 0.16) return { nameZh: "月影锦鲤", nameEn: "moonveil koi", heal: 28, price: 65 };
  if (roll < rareChance * 0.48) return { nameZh: "深渊琉璃鱼", nameEn: "abyss glassfish", heal: 22, price: 42 };
  if (roll < rareChance) return { nameZh: "夜渗银鱼", nameEn: "seep silver", heal: 16, price: 22 };
  if (roll > 0.72) return { nameZh: "灯芯鱼", nameEn: "wick fish", heal: 8, price: 9 };
  return { nameZh: "潮纹鲈", nameEn: "tide-mark perch", heal: 11, price: 13 };
}

export function setPet(id: PetId) {
  const home = loadHome();
  if(!petVisible(home,id))return home;
  home.companions[id]??={xp:0,bond:0};
  home.petBond=home.companions[id]!.bond;
  home.pet = id;
  saveHome(home);
  return home;
}

export function recordKill(isBoss: boolean, wave: number) {
  const home = loadHome();
  home.totalKills += 1;
  if (isBoss) {
    home.bossKills++;
    home.trophies |= 1 << (Math.floor((Math.max(1,wave)-1)/5)%7);
  }
  home.bestWave = Math.max(home.bestWave, wave);
  if(home.pet){
    const pet=home.companions[home.pet]!;
    pet.xp=Math.min(40,pet.xp+(isBoss?5:1));
    pet.bond=home.petBond=Math.min(10,home.petBond+(isBoss?2:1));
  }
  saveHome(home);
  return home;
}

export function gainPetBond(amount = 1) {
  const home = loadHome();
  if (!home.pet || amount <= 0) return home;
  home.companions[home.pet]!.bond=home.petBond = Math.min(10, home.petBond + amount);
  saveHome(home);
  return home;
}

export function homeUpgradeCost(level = loadHome().homeLevel) {
  return 60 + level * 80;
}

export function upgradeHome() {
  const home = loadHome();
  if (home.homeLevel >= 3) return home;
  home.homeLevel += 1;
  saveHome(home);
  return home;
}

export function setFavor(favor: Favor) {
  const home = loadHome();
  home.favor = favor;
  saveHome(home);
  return home;
}

export function takeFavor() {
  const home = loadHome();
  const favor = home.favor;
  home.favor = "none";
  saveHome(home);
  return favor;
}

export function harborTime(now = Date.now()) {
  const slot = Math.floor(now / 120000);
  return { day: Math.floor(slot / 4), phase: slot % 4, rain: slot % 3 === 1 };
}

export type HouseAction = "rug" | "display" | "feed" | "visit";
export function furnish(action: HouseAction, display = ["",""], now = Date.now()) {
  const h = loadHome();
  const time = harborTime(now);
  if (action === "rug" && h.homeLevel >= 1) h.rug = (h.rug + 1) % 3;
  else if (action === "display" && h.homeLevel >= 2 && display[0] && display[1])
    h.display = display.slice(0,2);
  else if (action === "feed" && h.pet && h.produce && h.fed < time.day) {
    const pet = h.companions[h.pet]!;
    if (pet.xp >= 40 && pet.bond >= 10) return h;
    h.produce--;
    h.fed = time.day;
    pet.xp = Math.min(40,pet.xp+3);
    h.petBond = pet.bond = Math.min(10,pet.bond+1);
  } else if (action === "visit" && h.homeLevel >= 3 && time.phase === 3 &&
             h.produce >= 2 && h.trophies && !h.star) {
    h.produce -= 2;
    h.star = true;
  } else return h;
  return saveHome(h) ? h : loadHome();
}

export function harborForecast(now = Date.now()) {
  const current = harborTime(now);
  const nextSlot = (Math.floor(now / 120000) + 1) * 120000;
  const until = (offset:number) => Math.ceil((nextSlot + offset * 120000 - now) / 1000);
  return {
    ...current,
    rainIn: current.rain ? 0 : until(harborTime(nextSlot).rain ? 0 : 1),
    nightIn: current.phase === 3 ? 0 : until(2 - current.phase),
    changesIn: until(0)
  };
}
