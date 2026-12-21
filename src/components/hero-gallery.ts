import { createGuardianScene } from "./guardian-scene";
import {
  className,
  newGame,
  liveTick,
  nextWave,
  player,
  type ClassId,
} from "../game/dungeon";
import { hybridTick } from "../game/guardian-duel";
export function openGallery(ids: ClassId[], zh: boolean) {
  const lang = zh ? "zh" : "en",
    dialog = document.createElement("dialog"),
    canvas = document.createElement("canvas"),
    toolbar = document.createElement("div"),
    title = document.createElement("div");
  dialog.style.cssText =
    "margin:auto;padding:0;width:100vw;height:100dvh;max-height:none;max-width:none;background:#081322;color:#fce2a9;border:0;overflow:hidden";
  canvas.style.cssText = "width:100%;height:100%;touch-action:none;cursor:grab";
  title.style.cssText =
    "position:absolute;left:3%;top:3%;padding:7px;background:#080d18bf;border-radius:6px";
  toolbar.style.cssText =
    "position:absolute;bottom:2%;width:100%;display:flex;gap:6px;flex-wrap:wrap;justify-content:center";
  dialog.append(canvas, title, toolbar);
  document.body.append(dialog);
  let index = 0,
    angle = 0,
    expression = 0, zoom = 0,
    drag: number | undefined,
    frame = 0,
    scene: ReturnType<typeof createGuardianScene> | undefined;
  function load() {
    cancelAnimationFrame(frame);
    scene?.dispose();
    scene = undefined;
    const job = ids[index]!;
    title.textContent =
      className(job, lang) + (zh ? " · 拖动旋转" : " · Drag to rotate");
    try {
      const town = newGame(job, lang),
        input = { x: 0, y: 0, dodge: false, interact: true, skill: null };
      town.room = { id: "gate", facing:true,walking:false, x: 0.5, y: 0.55 };
      const battle = liveTick(town, input, 0.04);
      battle.actors = [player(battle)];
      battle.wave = 4;
      battle.rest = true;
      const g = hybridTick(nextWave(battle), input, 0.04);
      scene = createGuardianScene(0, job);
      const ctx = canvas.getContext("2d")!;
      const draw = (now: number) => {
        if (!dialog.open || !scene) return;
        const ratio = Math.min(
          1.5,
          devicePixelRatio,
          1600 / Math.max(1, dialog.clientWidth),
        );
        const w = Math.max(1, Math.round(dialog.clientWidth * ratio)),
          h = Math.max(1, Math.round(dialog.clientHeight * ratio));
        if (canvas.width !== w || canvas.height !== h) {
          canvas.width = w;
          canvas.height = h;
        }
        g.duel!.age = now / 1000 + 5;
        try {
          scene.draw(ctx, g, w, h, true, 0, { angle, zoom, expression });
          frame = requestAnimationFrame(draw);
        } catch {
          fail();
        }
      };
      frame = requestAnimationFrame(draw);
    } catch {
      fail();
    }
  }
  function fail() {
    title.textContent = zh
      ? "无法显示模型，请检查 WebGL 2 支持"
      : "Unable to render. Check WebGL 2 support.";
  }
  for (const [i, name] of (zh
    ? ["上一位", "正面", "近景", "背面", "下一位", "握柄", "表情 · 自然", "返回"]
    : ["Prev", "Front", "Close-up", "Back", "Next", "Grip", "Mood · Idle", "Exit"]
  ).entries()) {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = name;
    b.style.cssText =
      "background:#091322ed;border:1px solid #c59b57;border-radius:6px;color:#ffeac2;padding:7px 11px;cursor:pointer";
    b.onclick = () => {
      if (i === 7) dialog.close();
      else if(i===6){ expression=expression===0?3:expression===5?0:expression+1; zoom=1;angle=0; b.textContent=zh?"表情 · "+["自然","","","专注","受击","胜利"][expression]:"Mood · "+["Idle","","","Focus","Hurt","Victory"][expression]; }
      else if (i === 0 || i === 4) {
        index = (index + (i === 0 ? -1 : 1) + ids.length) % ids.length;
        load();
      } else {
        angle = i === 3 ? Math.PI : 0;
        zoom = i === 5 ? 2 : i === 2 ? 1 : 0;
      }
    };
    toolbar.append(b);
  }
  canvas.onpointerdown = (e) => {
    drag = e.clientX;
    canvas.setPointerCapture(e.pointerId);
  };
  canvas.onpointermove = (e) => {
    if (drag != null) {
      angle += (drag - e.clientX) * 0.012;
      drag = e.clientX;
    }
  };
  canvas.onlostpointercapture = () => (drag = undefined);
  dialog.onkeydown = (e) => e.stopPropagation();
  dialog.onclose = () => {
    cancelAnimationFrame(frame);
    scene?.dispose();
    dialog.remove();
  };
  dialog.showModal();
  load();
}
