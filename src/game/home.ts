export type Echo = "bleed" | "ward" | "slow" | "shock";
export type PetId = "moth" | "rat" | "dove";
export type Favor = "none" | "chest" | "calm" | "elite";
export type PlaceId = "farm" | "dock" | "casino" | "kennel" | "hearth" | "gate" | "tailor";
export type Plot = { echo: Echo | null; grow: number };

export type Home = {
  plots: Plot[];
  pet: PetId | null;
  favor: Favor;
  lastEcho: Echo;
  petBond: number;
  homeLevel: number;
  totalKills: number;
  bossKills: number;
  bestWave: number;
};

const KEY = "rogue-home";

export const PLACES: { id: PlaceId; x: number; y: number }[] = [
  { id: "hearth", x: 6.5, y: 5.5 },
  { id: "kennel", x: 10.5, y: 5.5 },
  { id: "farm", x: 7.5, y: 15.5 },
  { id: "casino", x: 24.5, y: 15.5 },
  { id: "dock", x: 29.5, y: 15.5 },
  { id: "gate", x: 16.5, y: 16.6 },
  { id: "tailor", x: 16.5, y: 4.2 },
];

export const PETS: { id: PetId; cost: number; zh: string; en: string; zhEffect: string; enEffect: string }[] = [
  { id: "moth", cost: 30, zh: "灯蛾", en: "Lamp moth", zhEffect: "缓慢恢复生命；羁绊越高，恢复越快", enEffect: "Slowly restores health; bond improves healing" },
  { id: "rat", cost: 40, zh: "钱鼠", en: "Coin rat", zhEffect: "击败敌人获得额外金币", enEffect: "Finds bonus gold from defeated foes" },
  { id: "dove", cost: 50, zh: "赦鸽", en: "Mercy dove", zhEffect: "每次远征替你挡下一次致命攻击", enEffect: "Blocks one lethal hit per expedition" },
];

export function loadHome(): Home {
  const fresh = (): Home => ({
    plots: [
      { echo: null, grow: 0 },
      { echo: null, grow: 0 },
      { echo: null, grow: 0 },
      { echo: null, grow: 0 },
    ],
    pet: null,
    favor: "none",
    lastEcho: "ward",
    petBond: 0,
    homeLevel: 0,
    totalKills: 0,
    bossKills: 0,
    bestWave: 0,
  });
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || "null") as Home | null;
    if (!raw || !Array.isArray(raw.plots)) return fresh();
    const base = fresh();
    base.plots = base.plots.map((plot, i) => {
      const saved = raw.plots[i] as Plot | undefined;
      if (!saved || !["bleed", "ward", "slow", "shock", null].includes(saved.echo)) return plot;
      return { echo: saved.echo, grow: Math.max(0, Math.min(3, Number(saved.grow) || 0)) };
    });
    base.pet = PETS.some((pet) => pet.id === raw.pet) ? raw.pet! : null;
    base.favor = ["none", "chest", "calm", "elite"].includes(raw.favor ?? "none") ? raw.favor ?? "none" : "none";
    base.lastEcho = ["bleed", "ward", "slow", "shock"].includes(raw.lastEcho ?? "ward") ? raw.lastEcho ?? "ward" : "ward";
    base.petBond = Math.max(0, Math.min(10, Number(raw.petBond) || 0));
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
  try {
    const previous = localStorage.getItem(KEY);
    if (previous) localStorage.setItem(`${KEY}-backup`, previous);
    localStorage.setItem(KEY, JSON.stringify(home));
  } catch {
    /* ignore */
  }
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
  plot.grow += 1;
  saveHome(home);
  return home;
}

export function harvestPlot(index: number) {
  const home = loadHome();
  const plot = home.plots[index];
  if (!plot?.echo || plot.grow < 3) return { home, echo: null as Echo | null, heal: 0 };
  const echo = plot.echo;
  const heal = echo === "shock" ? 14 : echo === "ward" ? 8 : 10;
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
  if (home.pet !== id) home.petBond = 0;
  home.pet = id;
  saveHome(home);
  return home;
}

export function recordKill(isBoss: boolean, wave: number) {
  const home = loadHome();
  home.totalKills += 1;
  if (isBoss) home.bossKills += 1;
  home.bestWave = Math.max(home.bestWave, wave);
  if (home.pet) home.petBond = Math.min(10, home.petBond + (isBoss ? 2 : 1));
  saveHome(home);
  return home;
}

export function gainPetBond(amount = 1) {
  const home = loadHome();
  if (!home.pet || amount <= 0) return home;
  home.petBond = Math.min(10, home.petBond + amount);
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
