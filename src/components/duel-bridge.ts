import { hybridTick, isGate, type Command } from "../game/guardian-duel";
import { player, regionIndex, liveTick, type Game } from "../game/dungeon";
import { createGuardianScene } from "./guardian-scene";
let view: ReturnType<typeof createGuardianScene> | undefined;
let unavailable = false;
export function releaseDuel() {
  view?.dispose();
  view = undefined;
}
export function stepDungeon(g: Game, control: Command, dt: number) {
  if (!g.duel && isGate(g) && !unavailable) {
    try {
      const region = regionIndex(g.wave),
        id = player(g).classId;
      if (!view || view.region !== region || view.job !== id) {
        releaseDuel();
        view = createGuardianScene(region, id);
      }
    } catch (err) {
      unavailable = true;
      console.warn("WebGL unavailable, using classic battle", err);
    }
  }
  if (unavailable && g.duel) {
    const copy = { ...g, duel: undefined };
    return liveTick(copy, control, dt);
  }
  const next = hybridTick(g, control, dt, !unavailable);
  if (view && !next.duel) releaseDuel();
  return next;
}
export function drawDuel(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  g: Game,
  full: boolean,
  shake: number,
) {
  if (!g.duel || !view || !w || !h) return false;
  try {
    view.draw(ctx, g, w, h, full, shake);
    return true;
  } catch (error) {
    unavailable = true;
    releaseDuel();
    console.warn("Falling back to classic battle", error);
    return false;
  }
}
