import assert from "node:assert/strict";
import test from "node:test";
import { registerHooks } from "node:module";
registerHooks({
  resolve(name, ctx, next) {
    return next(
      ["./storage", "./home", "./dungeon"].includes(name) ? name + ".ts" : name,
      ctx,
    );
  },
});
const data = new Map();
Object.defineProperty(globalThis, "localStorage", {
  value: {
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => data.set(k, v),
    removeItem: (k) => data.delete(k),
  },
});
const { newGame, liveTick, nextWave, player, chooseBlessing, leaveCamp } =
  await import("../src/game/dungeon.ts");
const { hybridTick, threatened } = await import("../src/game/guardian-duel.ts");
const idle = { x: 0, y: 0, dodge: false, interact: false, skill: null };
const tick = (g, control = {}) =>
  hybridTick(g, { ...idle, ...control }, 1 / 30);
function arena(w = 5) {
  let g = newGame("knight", "zh");
  g.room = { id: "gate", x: 0.5, y: 0.55 };
  g = liveTick(g, { ...idle, interact: true }, 1 / 30);
  g.actors = [player(g)];
  g.wave = w - 1;
  g.rest = true;
  g = nextWave(g);
  return g;
}
test("2D stage 4, real gate traversal, draft, intro and combat", () => {
  let g = arena(4);
  g = tick(g);
  assert.ok(!g.duel);
  g.actors = [player(g)];
  g.arrivals = [];
  g = tick(g);
  const gate = g.fork.gates[1];
  Object.assign(player(g), { x: gate.x, y: gate.y });
  g = tick(g, { interact: true });
  for (let j = 0; j < 120 && !g.draft; j++) g = tick(g);
  assert.equal(g.wave, 5);
  assert.ok(!g.duel);
  g = chooseBlessing(g, g.draft[0]);
  g = tick(g);
  assert.ok(g.duel);
  const hp = player(g).hp;
  for (let i = 0; i < 40; i++) g = tick(g, { heavy: true });
  assert.equal(hp, player(g).hp);
  assert.ok(!g.duel.swing);
});
test("roll at impact avoids the strike and earns a counter, consumes stamina", () => {
  let g = tick(arena(), { interact: true }),
    n = 0;
  while (
    (!g.duel.action || g.duel.action.wind - g.duel.action.age > 0.11) &&
    n++ < 400
  )
    g = tick(g);
  const old = g;
  for (let i = 0; i < 6; i++) g = tick(g, { dodge: i === 0 });
  assert.ok(g.duel.perfect > 0);
  assert.equal(player(g).hp, player(old).hp);
  assert.ok(player(g).stamina < player(old).stamina);
  for (let i = 0; i < 40; i++) g = tick(g, { light: true, y: -1 });
  assert.ok(g.actors.find((a) => a.id === g.duel.id).pressure >= 40);
});
test("all regions end the duel, settle a single chest and resume 2D", () => {
  for (let w = 5; w <= 35; w += 5) {
    let g = tick(arena(w), { interact: true });
    assert.equal(g.duel.region, w / 5 - 1);
    const p = player(g);
    p.maxHp = p.hp = 1200;
    p.atk += 27;
    p.stamina = p.maxStamina = 200;
    for (let i = 0; i < 2000 && g.duel; i++)
      g = tick(g, { y: -1, heavy: true });
    assert.equal(g.zone, "dungeon");
    assert.equal(g.rest, true);
    assert.ok(!g.duel);
    assert.equal(g.pocket.filter((a) => a?.kind === "sealed").length, 1);
    g = leaveCamp(g);
    let gate = g.fork.gates[0];
    Object.assign(player(g), { x: gate.x, y: gate.y });
    g = tick(g, { interact: true });
    for (let i = 0; i < 150 && g.fork; i++) g = tick(g);
    assert.equal(g.wave, w + 1);
    assert.ok(!g.duel);
    assert.ok(g.actors.some((a) => a.kind !== "player" && a.alive));
  }
});
test("defeat returns home without duplicate rewards", () => {
  let g = tick(arena(), { interact: true });
  player(g).hp = 1;
  for (let i = 0; i < 400 && g.duel; i++) g = tick(g);
  assert.equal(g.zone, "town");
  assert.ok(!g.duel);
  assert.equal(g.pocket.filter((a) => a?.kind === "sealed").length, 0);
});
test("disabled 3D support keeps original game advancing", () => {
  const g = arena();
  const n = hybridTick(g, idle, 0.03, false);
  assert.ok(!n.duel);
  assert.ok(n.clock > g.clock);
});
test("can escape hazards spatially", () => {
  const p = { x: 1, z: 1 };
  for (const type of ["rush", "roots", "slam", "cleave", "nova"]) {
    const d = {
      action: {
        type,
        from: { x: 0, z: 0 },
        target: { x: 0, z: 2 },
        angle: 0,
        radius: 2.3,
      },
    };
    assert.ok(threatened(d, p));
    assert.ok(!threatened(d, { x: -6, z: 4 }));
  }
});
test("seven distinct guardian patterns, readable safe gaps, and phase scaling", async()=>{
 const {signature}=await import("../src/game/guardian-duel.ts");
 const shapes=new Set();
 for(let i=0;i<7;i++){
 const zones=signature(i,{x:0,z:0},Math.PI/3,1);
 shapes.add(JSON.stringify(zones));
 assert.ok(zones.length<=15);
 const d={action:{zones}};
 for(const zone of zones)assert.ok(threatened(d,zone));
 assert.ok(!threatened(d,{x:9,z:0}));
 assert.ok(signature(i,{x:0,z:0},0,3)[0].radius>zones[0].radius);
 }
 assert.equal(shapes.size,7)
});
test("timed parry, sustained shield and guard break are distinct",()=>{
 let base=tick(arena(),{interact:true});
 for(let i=0;i<400&&!base.duel.action;i++)base=tick(base);
 for(let mode of ["parry","block","break"]){
 let g=base;
 for(let i=0;i<65;i++){
 let a=g.duel.action;
 if(!a||a.hit)break;
 if(mode==="break")player(g).stamina=.2;
 g=tick(g,{guard:mode!=="parry"||a.wind-a.age<.13});
 }
 assert.ok(g.duel[mode==="parry"?"deflect":mode==="block"?"blocked":"brokenGuard"]>0);
 assert.equal(player(g).hp<player(base).hp,mode==="break");
 assert.equal(!!g.counterUntil,mode==="parry");
 }
});
test("charge waits for release, light chain cycles",()=>{
 let g=tick(arena(),{interact:true});
 for(let i=0;i<38;i++)g=tick(g,{charge:true});
 assert.equal(g.duel.hold,1);assert.equal(g.duel.swing,0);
 g=tick(g);assert.equal(g.duel.strength,1);assert.ok(g.duel.heavy);
 g=tick(arena(),{interact:true});
 let chain=[];
 for(let i=0;i<48;i++){let last=g.duel.chain;g=tick(g,{light:true});if(last!==g.duel.chain)chain.push(g.duel.chain)}
 assert.deepEqual(chain,[1,2,3,1]);
});

test("execution requires both a broken guard and health at or below 8%", () => {
  for (const [broken, hp, execute] of [[true, 8, true], [true, 9, false], [false, 8, false]]) {
    let g = tick(arena(), {interact:true});
    const b = g.actors.find(a=>a.id===g.duel.id);
    Object.assign(b, {maxHp:100,hp,brokenUntil:broken?g.clock+1.8:0});
    player(g).atk=200;
    g.duel.foe.z=g.duel.hero.z-2.6;
    for(let i=0;i<15&&!g.duel.finish;i++)g=tick(g,{light:i===0});
    assert.ok(g.duel.finish);
    assert.equal(g.duel.executed,execute);
    for(let i=0;i<85&&g.duel;i++)g=tick(g);
    assert.ok(!g.duel && g.rest);
    assert.equal(g.pocket.filter(item=>item?.kind==="sealed").length,1);
  }
});
