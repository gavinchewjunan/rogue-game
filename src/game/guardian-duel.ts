import {
  duelCombat,
  liveTick,
  player,
  power,
  dodgeCost,
  regionIndex,
  type Game,
  type Stick,
} from "./dungeon";

export type Command = Stick & {
  guard?: boolean;
  charge?: boolean;
  light?: boolean;
  heavy?: boolean;
};
export type Point = { x: number; z: number };
type Pattern = "cleave" | "slam" | "rush" | "nova" | "roots";
export const attacks = {
  cleave: ["横扫", "Sweep", 1.07, 4.65],
  slam: ["重砸", "Crush", 1.3, 2.55],
  rush: ["突进", "Charge", 1.16, 1.64],
  nova: ["震地", "Quake", 1.46, 5.6],
  roots: ["地刺", "Spikes", 1.23, 2.14],
} as const;
const rotations: Pattern[][] = [
  ["slam", "cleave", "roots", "rush", "nova"],
  ["nova", "rush", "slam", "roots"],
  ["rush", "cleave", "cleave", "slam"],
  ["slam", "nova", "rush", "nova"],
  ["roots", "cleave", "roots", "nova"],
  ["rush", "roots", "nova", "cleave"],
  ["cleave", "rush", "nova", "slam"],
];
export type Duel = {
  id: number;
  region: number;
  age: number;
  hero: Point;
  foe: Point;
  yaw: number;
  face: number;
  stride: number;
  walking: boolean;
  chasing: boolean;
  roll: number;
  dx: number;
  dz: number;
  swing: number;
  heavy: boolean;
  ranged: boolean;
  dealt: boolean;
  delay: number;
  cycle: number;
  phase: number;
  roar: number;
  finish: number;
  executed?: boolean;
  action?: {
    type: Pattern;
    zones?: ReturnType<typeof signature>;
    age: number;
    wind: number;
    hit: boolean;
    from: Point;
    target: Point;
    angle: number;
    radius: number;
  };
  impact: number;
  wound: number;
  perfect: number;
  lastDamage: number;
  burst: number;
  guard: boolean;
  heldGuard: boolean;
  parry: number;
  deflect: number;
  blocked: number;
  hold: number;
  strength: number;
  chain: number;
  chainEnd: number;
  brokenGuard: number;
  tired: number;
};
export const arenaRadius = 11;
const move = (a: Point, x: number, z: number, limit = arenaRadius) => {
  a.x += x;
  a.z += z;
  const len = Math.hypot(a.x, a.z);
  if (len > limit) {
    a.x *= limit / len;
    a.z *= limit / len;
  }
};
const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z);
export const specials = [
  ["荆棘绞索", "Thorn Snare"],
  ["晶脉裂十字", "Crystal Cross"],
  ["断誓剑痕", "Oathsplitter"],
  ["熔岩喷发", "Caldera"],
  ["霜羽扇", "Frost Fan"],
  ["星陨牢笼", "Star Prison"],
  ["三叉怒潮", "Tidal Fork"],
];
export function signature(
  region: number,
  center: Point,
  angle: number,
  phase: number,
) {
  const zones: (Point & { radius: number })[] = [];
  const add = (x: number, z: number, radius = 1.05) =>
    zones.push({
      x: center.x + x * Math.cos(angle) + z * Math.sin(angle),
      z: center.z - x * Math.sin(angle) + z * Math.cos(angle),
      radius,
    });
  switch (region) {
    case 0:
      for (let i = -2; i <= 2; i++) add(i * 1.82, -0.31 * i * i);
      break;
    case 1:
      add(0, 0);
      for (const k of [-2, -1, 1, 2]) {
        add(k * 1.8, 0);
        add(0, k * 1.8);
      }
      break;
    case 2:
      for (let i = -3; i <= 3; i++) add(i * 1.03, i * 1.03, 0.92);
      break;
    case 3:
      add(0, 0, 2.18);
      for (let i = 0; i < 5; i++)
        add(4.24 * Math.sin(i * 1.257), 4.24 * Math.cos(i * 1.257), 1.32);
      break;
    case 4:
      for (let i = -3; i <= 3; i++)
        add(4.1 * Math.sin(i * 0.45), 4.1 * Math.cos(i * 0.45) - 4.1);
      break;
    case 5:
      add(0, 0, 1.38);
      for (let i = 0; i < 8; i++)
        add(
          3.72 * Math.sin((i * Math.PI) / 4),
          3.72 * Math.cos((i * Math.PI) / 4),
          1.15,
        );
      break;
    case 6:
      for (let i = -1; i <= 1; i++)
        for (let j = -2; j <= 2; j++) add(i * 3.32, j * 1.7, 0.98);
      break;
  }
  return zones.map((q) => ({ ...q, radius: q.radius + 0.075 * (phase - 1) }));
}
export function threatened(d: Duel, p: Point) {
  const a = d.action;
  if (!a) return false;
  if (a.zones) return a.zones.some((z) => dist(z, p) <= z.radius);
  const { from, target, radius, type, angle } = a;
  if (type === "roots" || type === "slam") return dist(target, p) <= radius;
  const dx = p.x - from.x,
    dz = p.z - from.z,
    gap = Math.hypot(dx, dz);
  const f = dx * Math.sin(angle) + dz * Math.cos(angle);
  if (type === "rush")
    return (
      f > -0.5 &&
      f < dist(from, target) + 0.45 &&
      Math.abs(dx * Math.cos(angle) - dz * Math.sin(angle)) < radius
    );
  return gap < radius && (type === "nova" || f > gap * 0.07);
}
function start(g: Game, id: number): Duel {
  const p = player(g);
  return {
    id,
    region: regionIndex(g.wave),
    age: 0,
    hero: { x: 0, z: 5.8 },
    foe: { x: 0, z: -3.3 },
    yaw: 0,
    face: 0,
    stride: 0,
    walking: false,
    chasing: false,
    roll: 0,
    dx: 0,
    dz: 0,
    swing: 0,
    heavy: false,
    ranged:
      p.classId === "wizard" ||
      p.classId === "archer" ||
      p.classId === "cleric" ||
      !!g.starMode ||
      g.fatfishMode === "ranged",
    dealt: false,
    delay: 0.65,
    cycle: 0,
    phase: 1,
    roar: 0,
    finish: 0,
    impact: 0,
    wound: 0,
    perfect: 0,
    lastDamage: 0,
    burst: 0,
    guard: false,
    heldGuard: false,
    parry: 0,
    deflect: 0,
    blocked: 0,
    hold: 0,
    strength: 0,
    chain: 0,
    chainEnd: 0,
    brokenGuard: 0,
    tired: 0,
  };
}
export const intro = 4.1,
  exitTime = 2.55;
export function isGate(g: Game) {
  return (
    g.zone === "dungeon" &&
    g.wave > 0 &&
    g.wave % 5 === 0 &&
    !g.over &&
    !g.rest &&
    !g.fork &&
    !g.draft?.length &&
    !g.trial &&
    g.actors.some((a) => a.alive && a.rank.includes("boss"))
  );
}
export function hybridTick(
  g: Game,
  input: Command,
  dt: number,
  enable = true,
): Game {
  if (!g.duel && (!enable || !isGate(g))) return liveTick(g, input, dt);
  const found = g.actors.find((a) =>
    g.duel ? a.id === g.duel.id : a.alive && a.rank.includes("boss"),
  );
  if (!found || g.over || g.zone !== "dungeon")
    return liveTick({ ...g, duel: undefined }, input, dt);
  const n = duelCombat.clone(g),
    p = player(n),
    b = n.actors.find((a) => a.id === found.id)!;
  const old = g.duel ?? start(n, b.id);
  const d: Duel = (n.duel = {
    ...old,
    hero: { ...old.hero },
    foe: { ...old.foe },
    action: old.action && { ...old.action },
  });
  const real = Math.max(0, Math.min(dt, 0.05));
  if (!g.duel) {
    n.hazards = [];
    n.shots = [];
    n.basinShots = [];
    n.impacts = [];
    n.guardianEntry = undefined;
    n.dash =
      n.attackCd =
      n.dodgeCd =
      n.iframe =
      n.perfectLeft =
      n.slowTime =
      n.stopTime =
        0;
    n.swing = undefined;
    n.counterUntil = n.counterTarget = undefined;
  }
  d.age += real;
  if (d.age < intro) {
    if (input.interact) d.age = intro;
    return n;
  }
  if (d.finish > 0) {
    d.finish += real;
    if (d.finish < exitTime) return n;
    n.duel = undefined;
    n.execution = undefined;
    n.iframe = 0.85;
    n.hurtUntil = undefined;
    n.slowTime = n.stopTime = n.shake = 0;
    n.counterTarget = n.counterUntil = undefined;
    n.impacts = [];
    // Resume the normal clear check. A bonus elite from the previous fork still needs to be defeated.
    return liveTick(
      n,
      { x: 0, y: 0, skill: null, dodge: false, interact: false },
      0.001,
    );
  }
  const h = real * (n.stopTime ? 0.12 : n.slowTime ? 0.43 : 1);
  n.clock += h;
  n.stopTime = Math.max(0, (n.stopTime || 0) - real);
  n.slowTime = Math.max(0, (n.slowTime || 0) - real);
  n.shake = Math.max(0, n.shake - real * 5);
  n.impacts = n.impacts?.filter((i) => i.until > n.clock);
  for (const key of [
    "roll",
    "swing",
    "roar",
    "delay",
    "wound",
    "impact",
    "perfect",
    "burst",
    "tired",
  ] as const)
    d[key] = Math.max(0, d[key] - h);
  for (const key of ["iframe", "attackCd", "dodgeCd"] as const)
    n[key] = Math.max(0, n[key] - h);
  n.perfectLeft = Math.max(0, (n.perfectLeft ?? 0) - h);
  if ((n.counterUntil ?? 0) <= n.clock)
    n.counterUntil = n.counterTarget = undefined;
  n.awake = Math.max(0, (n.awake || 0) - h);
  if (input.awaken && (n.charge ?? 0) >= 100 && !n.awake) {
    n.charge = 0;
    n.awake = 6;
  }
  if (input.toggleMode && ["fatfish", "hajimi"].includes(p.classId)) {
    d.ranged = !d.ranged;
    if (p.classId === "fatfish") n.fatfishMode = d.ranged ? "ranged" : "melee";
    else n.starMode = d.ranged;
  }
  const a = d.hero,
    e = d.foe;
  const len = Math.hypot(input.x, input.y);
  const mx =
    (Math.cos(d.yaw) * input.x - Math.sin(d.yaw) * input.y) / (len || 1);
  const mz =
    (Math.sin(d.yaw) * input.x + Math.cos(d.yaw) * input.y) / (len || 1);
  for (const k of ["parry", "deflect", "blocked", "brokenGuard"] as const)
    d[k] = Math.max(0, d[k] - h);
  d.guard =
    !!input.guard && !d.swing && !d.roll && !input.dodge && !d.brokenGuard;
  if (d.guard && !d.heldGuard && p.stamina >= 1) d.parry = 0.17;
  d.heldGuard = !!input.guard;
  if (!d.guard) d.parry = 0;
  if (d.guard || input.dodge) d.hold = 0;
  if (input.dodge && !n.dodgeCd && d.swing < 0.24) {
    const cost = dodgeCost(n);
    if (p.stamina >= cost) {
      p.stamina -= cost;
      d.roll = 0.47;
      n.dodgeCd = 0.66;
      n.iframe = 0.35;
      n.perfectLeft = 0.205;
      d.dx = len > 0.1 ? mx : -Math.sin(d.yaw);
      d.dz = len > 0.1 ? mz : Math.cos(d.yaw);
      d.swing = 0;
    } else d.tired = 0.52;
  }
  d.walking = len > 0.12 && !d.roll;
  if (d.roll) move(a, d.dx * h * 7.6, d.dz * h * 7.6);
  else if (d.walking) {
    let speed = d.swing || d.guard || d.hold ? 2 : 5.35;
    move(a, mx * h * speed, mz * h * speed);
    d.stride += h * speed;
  }
  const charging =
    input.charge && !d.roll && !d.guard && !n.attackCd && !d.brokenGuard;
  if (charging) d.hold = Math.min(1, d.hold + h / 1.02);
  const heavy = !!(input.heavy || input.skill || d.hold);
  if (d.chainEnd < n.clock && !d.swing) d.chain = 0;
  if (
    !charging &&
    !d.guard &&
    !d.brokenGuard &&
    !d.roll &&
    !n.attackCd &&
    (input.light || heavy)
  ) {
    const amount = d.hold;
    d.hold = 0;
    const cost = heavy ? 2.6 + amount * 1.4 : 1.05;
    if (p.stamina >= cost) {
      p.stamina -= cost;
      d.strength = amount;
      d.chain = heavy ? 0 : (d.chain % 3) + 1;
      d.chainEnd = n.clock + 0.99;
      d.heavy = heavy;
      d.swing = heavy ? 0.8 : 0.48;
      d.dealt = false;
      n.attackCd =
        d.swing *
        Math.max(0.6, 0.88 ** (n.runes?.filter((id) => id === 1).length ?? 0));
    } else d.tired = 0.34;
  }
  if (!d.roll && !d.swing && !d.hold && !d.guard && !d.brokenGuard)
    p.stamina = Math.min(
      p.maxStamina,
      p.stamina + h * (n.runes?.includes(38) ? 4.9 : 3.95),
    );
  if (d.swing && !d.dealt) {
    const reach = d.ranged ? 12.4 : d.heavy ? 3.9 : 3.35;
    if (!d.ranged && dist(a, e) > 2.45)
      move(a, Math.sin(d.yaw) * h * 4.6, -Math.cos(d.yaw) * h * 4.6);
    if (d.swing <= (d.heavy ? 0.38 : 0.28)) {
      d.dealt = true;
      if (dist(a, e) <= reach) {
        const hp = b.hp;
        const execute = (b.brokenUntil ?? 0) > n.clock && hp <= b.maxHp * 0.08;
        const bonus =
          (d.heavy
            ? Math.ceil(power(p) * (1.18 + 2 * d.strength))
            : d.chain === 3
              ? Math.ceil(power(p) * 0.7)
              : 0) + (n.awake ? 5 : 0);
        duelCombat.strike(n, p, b, bonus, d.heavy ? 2 : 0, true);
        d.lastDamage = hp - b.hp;
        d.impact = 0.37;
        n.stopTime = Math.max(n.stopTime ?? 0, d.heavy ? 0.087 : 0.043);
        if (!b.alive) {
          d.executed = execute;
          d.finish = 0.001;
          d.action = undefined;
          n.execution = undefined;
          // Drop at the 2D return point even if the backpack is full.
          const chest = n.actors.find(
            (a) => a.kind === "chest" && a.xp === n.wave && a.alive,
          );
          if (chest) {
            chest.x = p.x;
            chest.y = p.y;
          }
          return n;
        }
      }
    }
  }
  const phase = b.hp <= 0.3 * b.maxHp ? 3 : b.hp <= 0.68 * b.maxHp ? 2 : 1;
  const broken = (b.brokenUntil ?? 0) > n.clock;
  if (phase > d.phase && !broken) {
    d.phase = b.phase = phase;
    d.roar = 1.05;
    d.delay = 1.18;
    d.burst = 0.82;
    d.action = undefined;
  }
  d.chasing = false;
  if (broken) {
    d.action = undefined;
    d.delay = 0.3;
  } else if (d.action) {
    const k = d.action;
    k.age += h;
    const since = k.age - k.wind;
    if (k.type === "rush" && since >= 0) {
      const f = Math.min(1, since / 0.28);
      e.x = k.from.x + (k.target.x - k.from.x) * f;
      e.z = k.from.z + (k.target.z - k.from.z) * f;
    }
    if (
      since >= 0 &&
      !k.hit &&
      (k.type !== "rush" || dist(e, a) < 2.1 || since >= 0.28)
    ) {
      k.hit = true;
      d.burst = 0.55;
      if (threatened(d, a) && (k.type !== "rush" || dist(e, a) < 2.1)) {
        if (n.iframe > 0) {
          if (duelCombat.perfectDodge(n, p, b.id)) d.perfect = 0.88;
        } else {
          if (d.guard && d.parry) {
            d.deflect = 0.65;
            d.parry = 0;
            n.iframe = n.perfectLeft = 0.08;
            duelCombat.perfectDodge(n, p, b.id);
            n.stopTime = 0.102;
            d.action = undefined;
            d.delay = 1.32;
          } else if (d.guard && p.stamina >= 3) {
            p.stamina -= 3;
            d.blocked = 0.32;
            n.shake = 0.42;
            move(a, Math.sin(k.angle) * 0.42, Math.cos(k.angle) * 0.42);
          } else {
            if (d.guard) {
              d.guard = false;
              p.stamina = 0;
              d.brokenGuard = 0.77;
            }
            d.hold = 0;
            duelCombat.strike(n, b, p, (k.type === "slam" ? 3 : 0) + phase - 1);
            d.wound = 0.53;
            if (!p.alive || n.over)
              return liveTick({ ...n, duel: undefined }, input, 0.001);
            move(a, Math.sin(k.angle) * 0.78, Math.cos(k.angle) * 0.78);
          }
        }
      }
    }
    if (since > 0.98 - phase * 0.092) {
      d.action = undefined;
      d.delay = 0.32;
    }
  } else if (!d.roar) {
    d.face = Math.atan2(a.x - e.x, a.z - e.z);
    const patterns = rotations[d.region]!,
      special = d.cycle % (phase === 3 ? 2 : 3) === 0,
      type = special ? "roots" : patterns[(d.cycle - 1) % patterns.length]!;
    const far = dist(a, e);
    if (
      far >
      (special
        ? 3.25
        : type === "rush" || type === "roots"
          ? 10
          : type === "nova"
            ? 4.5
            : 3.25)
    ) {
      let m = h * (2.52 + 0.43 * phase);
      move(e, m * Math.sin(d.face), m * Math.cos(d.face), 9.9);
      d.chasing = true;
    } else if (!d.delay) {
      let target = { ...a };
      if (type === "rush")
        move(target, Math.sin(d.face) * 1.7, Math.cos(d.face) * 1.7, 9.9);
      d.action = {
        type,
        age: 0,
        hit: false,
        from: { ...e },
        target,
        angle: d.face,
        zones: special ? signature(d.region, target, d.face, phase) : undefined,
        wind: (special ? 1.58 : attacks[type][2]) - (phase - 1) * 0.104,
        radius: attacks[type][3],
      };
      d.cycle++;
    }
  }
  const gap = dist(a, e);
  if (gap < 1.94) {
    const dir = gap > 0.001 ? Math.atan2(a.x - e.x, a.z - e.z) : d.face;
    move(a, Math.sin(dir) * (1.94 - gap), Math.cos(dir) * (1.94 - gap));
    if (dist(a, e) < 1.88)
      move(e, -Math.sin(dir) * 0.96, -Math.cos(dir) * 0.96, 10);
  }
  const angle = Math.atan2(e.x - a.x, a.z - e.z) - d.yaw;
  d.yaw += Math.atan2(Math.sin(angle), Math.cos(angle)) * Math.min(1, h * 10);
  return n;
}
