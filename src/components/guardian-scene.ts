import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { player, regions, type Game } from "../game/dungeon";
import {
  specials,
  attacks,
  intro,
  exitTime,
  type Duel,
} from "../game/guardian-duel";
const finalStyles: Record<string, [string, string, number, number]> = {
  knight: ["誓约十字斩", "Oath Cross", 0xffdf85, 2],
  archer: ["翠羽箭雨", "Verdant Volley", 0x69ffcf, 7],
  wizard: ["星轨坍缩", "Astral Collapse", 0xbe91ff, 3],
  cleric: ["晨曦裁决", "Dawn Verdict", 0xffef9e, 2],
  assassin: ["瞬影连斩", "Shadow Flurry", 0xb181ff, 5],
  berserker: ["裂地狂斧", "Earthsplitter", 0xff631d, 12],
  fatfish: ["铁锅天降", "Panfall", 0x80e8ff, 3],
  hajimi: ["星爪乱舞", "Starclaw", 0xff74d6, 6],
};
const { sin, cos, PI, max, min, abs, atan2, sqrt, pow } = Math,
  TAU = PI * 2;
const clamp = (x: number) => min(1, max(x, 0)),
  ease = (x: number) => clamp(x) ** 2 * (3 - 2 * clamp(x));
type O = T.Object3D;
type V = [number, number, number];
type Color = number | string;
const vec = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z),
  up = vec(0, 1, 0);
const gold = 0xe8ac4e,
  steel = 0x617694,
  edge = 0xc7ddf5,
  ink = 0x111621,
  leather = 0x472626;
function group(parent: O, x = 0, y = 0, z = 0) {
  const g = new T.Group();
  parent.add(g);
  g.position.set(x, y, z);
  return g;
}
function mesh(
  parent: O,
  geo: T.BufferGeometry,
  mat: T.Material,
  x = 0,
  y = 0,
  z = 0,
) {
  const m = new T.Mesh(geo, mat);
  m.position.set(x, y, z);
  parent.add(m);
  return m;
}
function texture(
  width: number,
  height: number,
  draw: (ctx: CanvasRenderingContext2D) => void,
) {
  const element = document.createElement("canvas");
  element.width = width;
  element.height = height;
  draw(element.getContext("2d")!);
  const t = new T.CanvasTexture(element);
  t.colorSpace = T.SRGBColorSpace;
  return t;
}
export function createGuardianScene(region: number, job: string) {
  const renderer = new T.WebGLRenderer({
    alpha: false,
    antialias: true,
    powerPreference: "high-performance",
  });
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(52, 16 / 9, 0.08, 110);
  const accent = [
    0xffc547, 0x54fff3, 0xe4a7ff, 0xff7637, 0x88edff, 0xe493ff, 0x5cffe8,
  ][region]!;
  const mist = [
    0x207573, 0x296579, 0x604d81, 0x963526, 0x779fc2, 0x553276, 0x1a7e8f,
  ][region]!;
  const cloth =
    (
      {
        knight: 0x214abf,
        archer: 0x206c53,
        wizard: 0x813abe,
        cleric: 0xefe3ce,
        assassin: 0x432851,
        berserker: 0xb52b22,
        hajimi: 0xae4193,
        fatfish: 0x2d67b8,
      } as Record<string, number>
    )[job] || 0x214abf;
  let seed = 332;
  function rnd() {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  scene.fog = new T.FogExp2(mist, 0.038);
  const dark = new T.Color(0x071627);
  const paint = new T.MeshPhongMaterial({
    flatShading: true,
    vertexColors: true,
    shininess: 11,
    specular: 0x192028,
  });
  const shine = new T.MeshBasicMaterial({ vertexColors: true });
  const primitives = new Map<string, T.BufferGeometry>();
  function basic(name: string, fn: () => T.BufferGeometry) {
    if (!primitives.has(name)) primitives.set(name, fn());
    return primitives.get(name)!;
  }
  function piece(
    parent: O,
    geo: T.BufferGeometry,
    p: V,
    sz: V,
    col: Color,
    light = false,
  ) {
    const m = mesh(parent, geo, light ? shine : paint, ...p);
    m.scale.set(...sz);
    m.userData.tint = col;
    return m;
  }
  function orb(parent: O, p: V, sz: V, col: Color, light = false, detail = 0) {
    return piece(
      parent,
      basic("orb" + detail, () => new T.IcosahedronGeometry(1, detail)),
      p,
      sz,
      col,
      light,
    );
  }
  function cube(parent: O, p: V, sz: V, col: Color, light = false) {
    return piece(
      parent,
      basic("box", () => new T.BoxGeometry()),
      p,
      sz,
      col,
      light,
    );
  }
  function rod(
    parent: O,
    a: V,
    b: V,
    r: number,
    r2: number,
    col: Color,
    light = false,
    n = 7,
  ) {
    const delta = vec(...b).sub(vec(...a)),
      ratio = Math.round((r2 / r) * 100) / 100;
    const m = piece(
      parent,
      basic(
        "c" + n + "-" + ratio,
        () => new T.CylinderGeometry(ratio, 1, 1, n),
      ),
      [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2],
      [r, delta.length(), r],
      col,
      light,
    );
    m.quaternion.setFromUnitVectors(up, delta.normalize());
    return m;
  }
  // Batch the fixed parts of each joint. Animated children retain independent transforms.
  function pack(parent: O) {
    for (const material of [paint, shine]) {
      const parts: T.BufferGeometry[] = [];
      for (const ob of [...parent.children]) {
        if (
          !(ob instanceof T.Mesh) ||
          ob.material !== material ||
          ob.userData.tint == null
        )
          continue;
        ob.updateMatrix();
        const base = ob.geometry;
        const geo = base.index ? base.toNonIndexed() : base.clone();
        geo.applyMatrix4(ob.matrix);
        geo.deleteAttribute("uv");
        const colors = new Float32Array(geo.attributes.position.count * 3),
          tint = new T.Color(ob.userData.tint);
        for (let i = 0; i < colors.length; i += 9) {
          let f = material === shine ? 1 : 0.85 + rnd() * 0.25;
          for (let j = i; j < i + 9; j += 3) {
            colors[j] = tint.r * f;
            colors[j + 1] = tint.g * f;
            colors[j + 2] = tint.b * f;
          }
        }
        geo.setAttribute("color", new T.BufferAttribute(colors, 3));
        parts.push(geo);
        parent.remove(ob);
      }
      if (parts.length) {
        mesh(parent, mergeGeometries(parts)!, material);
        parts.forEach((x) => x.dispose());
      }
    }
  }
  const halo = texture(128, 128, (c) => {
    let g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, "white");
    g.addColorStop(0.18, "#ffffff97");
    g.addColorStop(0.49, "#ffffff2d");
    g.addColorStop(1, "#ffffff00");
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 128);
  });
  function glow(
    parent: O,
    p: V,
    w: number,
    h: number,
    col: Color,
    strength = 0.65,
  ) {
    let s = new T.Sprite(
      new T.SpriteMaterial({
        map: halo,
        color: col,
        opacity: strength,
        blending: T.AdditiveBlending,
        transparent: true,
        depthWrite: false,
      }),
    );
    s.position.set(...p);
    s.scale.set(w, h, 1);
    parent.add(s);
    return s;
  }
  function shade(parent: O, w: number, h: number) {
    const s = mesh(
      parent,
      new T.PlaneGeometry(w, h),
      new T.MeshBasicMaterial({
        map: halo,
        color: 0x040814,
        transparent: true,
        opacity: 0.99,
        depthWrite: false,
      }),
      0,
      0.028,
      0,
    );
    s.rotation.x = -PI / 2;
  }
  const world = group(scene);
  const sky = mesh(
    scene,
    new T.SphereGeometry(88, 48, 28),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: { mist: { value: new T.Color(mist) }, zenith: { value: dark } },
      vertexShader:
        "varying vec3 dir; void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: `
 varying vec3 dir;uniform vec3 mist;uniform vec3 zenith;
 void main(){
 vec3 n=normalize(dir);float h=max(0.,n.y);vec3 col=mix(mist*1.5,zenith,smoothstep(.0,.54,h));
 float d=distance(n,normalize(vec3(.22,.31,-1.)));
 col+=vec3(.5,.7,.48)*.028/(d+.022)+vec3(1.,1.,.64)*(1.-smoothstep(.072,.074,d));
 gl_FragColor=vec4(col,1.);
 #include <colorspace_fragment>
 }`,
    }),
  );
  scene.add(new T.HemisphereLight(0xd9f5ff, 0x685370, 1.36));
  function sun(
    col: number,
    intensity: number,
    x: number,
    y: number,
    z: number,
  ) {
    const l = new T.DirectionalLight(col, intensity);
    l.position.set(x, y, z);
    scene.add(l);
    return l;
  }
  const keyLight = sun(0xffdeae, 2.35, 9, 15, 6);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1024, 1024);
  Object.assign(keyLight.shadow.camera, {
    left: -14,
    right: 14,
    bottom: -14,
    top: 14,
    near: 0.2,
    far: 42,
  });
  keyLight.shadow.camera.updateProjectionMatrix();
  keyLight.shadow.normalBias = 0.026;
  keyLight.shadow.bias = -0.00028;

  sun(0x67eefe, 2.72, -6, 7, -8);
  const light = new T.PointLight(accent, 10, 6);
  scene.add(light);
  const floorTex = texture(2048, 2048, (c) => {
    c.translate(1024, 1024);
    c.fillStyle = "#101d29";
    c.fillRect(-1024, -1024, 2048, 2048);
    for (let i = 0; i < 17; i++) {
      let count = i * 6 + 5;
      let rad = i * 64;
      c.rotate(0.29);
      for (let j = 0; j < count; j++) {
        c.rotate(TAU / count);
        c.beginPath();
        c.arc(0, 0, rad + 63, 0, TAU / count);
        c.arc(0, 0, rad, TAU / count, 0, true);
        c.closePath();
        c.fillStyle = [
          "#3a5458",
          "#32434e",
          "#354c56",
          "#46555b",
          "#364857",
          "#43545b",
        ][Math.floor(rnd() * 6)]!;
        c.fill();
        c.strokeStyle = "#1c303b";
        c.lineWidth = 4;
        c.stroke();
        c.strokeStyle = "#7c938b";
        c.lineWidth = 0.8;
        c.stroke();
      }
    }
    for (let i = 0; i < 38000; i++) {
      let x = rnd() * 2048 - 1024,
        y = rnd() * 2048 - 1024;
      c.fillStyle = i % 2 ? "#04193124" : "#b5ac7820";
      c.fillRect(x, y, 1 + rnd() * 6, 1 + rnd() * 4);
    }
    for (let r of [135, 145, 247, 261, 602, 623, 642, 786, 811]) {
      c.beginPath();
      c.arc(0, 0, r, 0, TAU);
      c.lineWidth = 3;
      c.strokeStyle = "#b5a275";
      c.stroke();
    }
    for (let i = 0; i < 24; i++) {
      c.rotate(TAU / 24);
      c.strokeStyle = "#c8b083";
      c.beginPath();
      c.moveTo(0, 143);
      c.lineTo(26, 207);
      c.lineTo(0, 244);
      c.lineTo(-26, 207);
      c.closePath();
      c.stroke();
      c.beginPath();
      c.moveTo(-81, 621);
      c.lineTo(0, 605);
      c.lineTo(81, 621);
      c.lineTo(0, 640);
      c.closePath();
      c.stroke();
      c.fillStyle = "#d2b271";
      c.fillRect(-5, 615, 10, 10);
    }
    for (let i = 0; i < 2700; i++) {
      const a = rnd() * TAU,
        r = 1000 * Math.pow(rnd(), 0.3);
      c.fillStyle = i % 3 ? "#baa04d87" : "#577a3688";
      c.beginPath();
      c.ellipse(cos(a) * r, sin(a) * r, 2 + rnd() * 6, 2, rnd() * TAU, 0, TAU);
      c.fill();
    }
  });
  floorTex.anisotropy = 4;
  floorTex.colorSpace = T.SRGBColorSpace;
  const floor = mesh(
    scene,
    new T.CircleGeometry(14, 128),
    new T.MeshPhongMaterial({
      map: floorTex,
      shininess: 19,
      specular: 0x17272b,
    }),
  );
  floor.rotation.x = -PI / 2;
  for (let i = 0; i < 128; i++) {
    const a = (i * TAU) / 128,
      x = sin(a),
      z = cos(a),
      r = 26 + rnd() * 27,
      h = 8 + rnd() * 30;
    rod(
      world,
      [x * r, -2, z * r],
      [x * r, h, z * r],
      5 + rnd() * 9,
      0,
      0x122739,
      false,
      5,
    );
    if (i % 2 === 0)
      for (let j = 0; j < 3; j++) {
        let h = 6 + 7 * rnd(),
          r = 21 + 6 * rnd();
        rod(
          world,
          [x * r, j * 2, z * r],
          [x * r, h + j * 2, z * r],
          2.7 - j * 0.46,
          0,
          0x0c2d32,
          false,
          6,
        );
      }
  }
  // Hanging canopies frame the open arena without blocking the chase camera.
  if (region === 0)
    for (let n = 0; n < 19; n++) {
      const a = (n * TAU) / 19,
        x = sin(a) * 19.6,
        z = cos(a) * 19.6;
      const start: V = [x, 0, z],
        fork: V = [x + 0.7, 4.1, z - 0.36];
      rod(world, start, fork, 0.81, 0.49, 0x362c2a);
      for (let k of [-1, 1]) {
        let top: V = [x + k * 2.4, 5.7 + rnd() * 2, z + k * 1.4];
        rod(world, fork, top, 0.46, 0.083, 0x463a2d);
        for (let j = 0; j < 9; j++) {
          let p: V = [
            top[0] + rnd() * 4 - 2,
            top[1] - rnd() * 2,
            top[2] + rnd() * 4 - 2,
          ];
          orb(world, p, [1.8, 1, 1.6], j % 3 ? 0x175642 : 0x7a9830);
          if (j % 3 === 0) {
            let tip: V = [p[0] + 0.34, p[1] - 1 - rnd() * 2, p[2]];
            rod(world, p, tip, 0.063, 0.017, 0x83a843);
            orb(world, tip, [0.062, 0.14, 0.062], accent, true);
          }
        }
      }
    }
  const stone = 0x384553;
  for (let i = 0; i < 22; i++) {
    const angle = ((i + 0.5) * TAU) / 22,
      ruin = group(scene);
    ruin.rotation.y = angle;
    let r = 18.4,
      h = i % 7 === 2 ? 2.8 : 5.5 + rnd() * 1.8;
    rod(ruin, [0, -2, -r], [0, h, -r], 0.7, 0.48, stone, false, 8);
    for (let y of [0.5, 1.1, h - 0.34, h]) {
      cube(ruin, [0, y, -r], [1.44, 0.29, 1.46], stone);
      cube(ruin, [0, y + 0.18, -r], [1.36, 0.065, 1.36], 0xb79861);
    }
    rod(ruin, [0, h, -r], [0, h + 2, -r], 0.65, 0.02, stone, false, 5);
    if (h > 4)
      for (let k of [-1, 1]) {
        let a: V = [0, h - 1, -r];
        for (let j = 1; j <= 5; j++) {
          let b: V = [
            k * 2.62 * (1 - cos((j * PI) / 10)),
            h - 1 + sin((j * PI) / 10) * 3.7,
            -r + (0.18 * j) / 5,
          ];
          rod(ruin, a, b, 0.4, 0.39, stone, false, 6);
          rod(
            ruin,
            [a[0], a[1] - 0.29, a[2] + 0.25],
            [b[0], b[1] - 0.29, b[2] + 0.25],
            0.065,
            0.062,
            0xb89458,
          );
          a = b;
        }
      }
    for (let j = 0; j < 5; j++) {
      const y = h - rnd() * 2.1,
        x = (rnd() - 0.5) * 1.6;
      rod(ruin, [x, h, -r + 0.7], [x, y, -r + 0.7], 0.08, 0.015, 0x467235);
    }
    pack(ruin);
  }
  for (let i = 0; i < 130; i++) {
    let a = (i * TAU) / 130,
      x = sin(a),
      z = cos(a),
      r = 12.55 + rnd() * 2;
    orb(
      world,
      [x * r, -0.28, z * r],
      [0.7 + rnd() * 0.74, 0.47 + rnd() * 0.84, 0.95],
      i % 3 ? 0x243642 : 0x324841,
    );
    for (let j = 0; j < 6; j++) {
      let b: V = [x * r + rnd() - 0.5, 0.04, z * r + rnd() - 0.5];
      rod(
        world,
        b,
        [b[0] + rnd() * 0.68 - 0.34, 0.18 + rnd() * 0.83, b[2] + rnd() * 0.45],
        0.085,
        0,
        i % 2 ? 0x346245 : 0x79973e,
        false,
        3,
      );
      if (j === 1)
        orb(world, [b[0], 0.5, b[2]], [0.075, 0.107, 0.08], accent, true);
    }
  }
  for (let i = 0; i < 12; i++) {
    let a = (i * TAU) / 12,
      x = sin(a) * 12.3,
      z = cos(a) * 12.3;
    rod(world, [x, 0, z], [x, 1.37, z], 0.35, 0.23, stone);
    rod(world, [x, 1.27, z], [x, 1.56, z], 0.27, 0.55, gold);
    for (let j = 0; j < 4; j++)
      orb(
        world,
        [x + rnd() * 0.3 - 0.15, 1.76, z + rnd() * 0.3 - 0.15],
        [0.19, 0.24 + rnd() * 0.39, 0.21],
        j ? accent : 0xfffacc,
        true,
      );
    glow(scene, [x, 1.92, z], 3.5, 3.8, accent, 0.9);
    glow(scene, [x, 1.92, z], 1.6, 1.9, 0xffbc34, 0.76);
  }
  pack(world);
  const particles = new T.BufferGeometry(),
    coords = [];
  for (let i = 0; i < 680; i++)
    coords.push((rnd() - 0.5) * 39, rnd() * 16, (rnd() - 0.5) * 39);
  particles.setAttribute("position", new T.Float32BufferAttribute(coords, 3));
  const dust = new T.Points(
    particles,
    new T.PointsMaterial({
      color: accent,
      size: 0.067,
      opacity: 0.85,
      transparent: true,
      depthWrite: false,
    }),
  );
  scene.add(dust);
  const satin = paint.clone();
  satin.flatShading = false;
  satin.shininess = 32;
  satin.specular.setHex(0x676380);
  // The hero faces local +Z. Keep the sword, shoulder plates and cloak on separate pivots.
  const hero = group(scene),
    roll = group(hero, 0, 0.87),
    body = group(roll, 0, 0.18),
    helm = group(body, 0, 0.54);
  shade(hero, 2.55, 1.92);
  orb(
    body,
    [0, 0.08, 0],
    [0.355, 0.435, 0.24],
    job === "knight" ? steel : cloth,
    false,
    2,
  );
  rod(body, [0, -0.19, 0], [0, -0.05, 0], 0.292, 0.29, leather);
  rod(body, [0, -0.055, 0], [0, -0.02, 0], 0.302, 0.32, gold);
  rod(body, [0, 0.29, 0], [0, 0.39, 0], 0.31, 0.25, cloth);
  const palette: Record<string, [number, number, number, string]> = {
    archer: [0xb14c29, 0xffb15a, 0x14372f, "#18ac78"],
    wizard: [0x6d429c, 0xddaeff, 0x302052, "#8345ef"],
    cleric: [0xefba62, 0xfff0c2, 0xfff1dc, "#39a8db"],
    assassin: [0x26203e, 0x8679cb, 0x201537, "#e85579"],
    berserker: [0x882e20, 0xff7748, 0x371e1a, "#fb7b23"],
    hajimi: [0xca6198, 0xffcddd, 0x502054, "#e63b8c"],
    fatfish: [0x2d498e, 0x86c8ff, 0x173364, "#3883e8"],
    knight: [steel, edge, 0x182547, "#499eff"],
  };
  const [hair, gleam, lining, iris] = palette[job]!;
  const locks: T.Group[] = [];
  let portrait: T.Texture | undefined;
  if (job !== "knight") {
    helm.position.y = 0.623;
    const sharp = job === "berserker" || job === "assassin";
    portrait = texture(2048, 1536, (c) => {
      // Six expressions share one atlas. Changing the UV offset avoids canvas uploads per frame.
      for (let frame = 0; frame < 6; frame++) {
        const closed = frame === 2 || frame === 4,
          focus = frame === 3,
          smile = frame === 5;
        c.save();
        c.translate((frame % 2) * 1024, Math.floor(frame / 2) * 512);
        c.scale(2 / 3, 2 / 3);
        c.beginPath();
        c.rect(0, 0, 1536, 768);
        c.clip();
        const skin = c.createLinearGradient(0, 0, 0, 768);
        skin.addColorStop(0, "#a35056");
        skin.addColorStop(0.4, "#ffccaf");
        skin.addColorStop(0.65, "#ffead6");
        skin.addColorStop(1, "#ed927c");
        c.fillStyle = skin;
        c.fillRect(0, 0, 1536, 768);
        c.translate(768, 411);
        for (const k of [-1, 1]) {
          c.save();
          c.scale(k, 1);
          c.translate(105, 0);
          const blush = c.createRadialGradient(28, 56, 0, 28, 56, 76);
          blush.addColorStop(0, "#ff676b85");
          blush.addColorStop(1, "#f1587000");
          c.fillStyle = blush;
          c.fillRect(-50, -22, 160, 160);
          c.rotate((sharp ? -0.23 : -0.09) - (focus ? 0.16 : 0));
          c.save();
          if (closed) {
            c.fillStyle = "#32172d";
            c.fill(
              new Path2D(
                frame === 4
                  ? "M-52 -12 Q-5 5 62 -10 L72 -15 Q22 21 -52 0"
                  : "M-57 7 Q4 30 61 3 L75 -4 Q40 40 -57 16",
              ),
            );
          } else {
            if (frame === 1 || focus || smile)
              c.scale(1, frame === 1 ? 0.41 : focus ? 0.72 : 0.88);
            if (sharp) c.scale(1, 0.76);
            c.fillStyle = "#fffafa";
            c.fill(
              new Path2D(
                "M-58 13 Q-32 -60 62 -31 Q48 55 -16 47 Q-50 42 -58 13",
              ),
            );
            c.save();
            c.clip(
              new Path2D(
                "M-58 13 Q-32 -60 62 -31 Q48 55 -16 47 Q-50 42 -58 13",
              ),
            );
            const eye = c.createLinearGradient(0, -30, 0, 41);
            eye.addColorStop(0, "#170e32");
            eye.addColorStop(0.6, iris);
            eye.addColorStop(1, "#fff3a6");
            c.fillStyle = eye;
            c.strokeStyle = "#301c39";
            c.lineWidth = 5;
            c.beginPath();
            c.ellipse(-6, 0, 38, 46, 0, 0, TAU);
            c.fill();
            c.stroke();
            for (const [x, y, r, h, col] of [
              [-6, 0, job === "hajimi" ? 6 : 14, 26, "#23132f"],
              [-22, -12, 10, 11, "white"],
              [12, 19, 5, 5, "white"],
            ] as const) {
              c.fillStyle = col;
              c.beginPath();
              c.ellipse(x, y, r, h, 0, 0, TAU);
              c.fill();
            }
            c.restore();
            c.fillStyle = "#29142b";
            c.fill(
              new Path2D(
                "M-60 16 Q-35 -59 46 -46 L82 -60 L65 -40 L85 -44 L56 -22 Q-25 -54 -60 16",
              ),
            );
          }
          c.restore();
          if (frame === 4) c.rotate(0.29);
          c.fill(new Path2D("M-58 -65 Q-10 -115 61 -85 Q-8 -98 -58 -65"));
          c.restore();
        }
        c.strokeStyle = "#9c464f";
        c.lineWidth = 4;
        c.beginPath();
        c.moveTo(-24, 110);
        c.quadraticCurveTo(
          0,
          frame === 4 ? 87 : focus ? 107 : smile ? 147 : sharp ? 107 : 125,
          24,
          109,
        );
        if (smile) {
          c.quadraticCurveTo(0, 122, -24, 110);
          c.fillStyle = "#c4576a";
          c.fill();
        }
        c.stroke();
        c.fillStyle = "#db9381";
        c.fill(new Path2D("M0 56 L-6 68 L3 66"));
        c.restore();
      }
    });
    portrait.repeat.set(0.5, 1 / 3);
    const faceGeo = new T.BufferGeometry(),
      pos: number[] = [],
      uv: number[] = [],
      idx: number[] = [];
    for (let i = 0; i <= 40; i++)
      for (let j = 0; j <= 80; j++) {
        const u = j / 80,
          v = i / 40,
          th = (u - 0.5) * TAU,
          y = cos(v * PI),
          radius = sin(v * PI);
        pos.push(
          0.268 * radius * sin(th) * (1 + min(0, y) * 0.24),
          0.032 + 0.304 * y,
          0.246 * radius * cos(th) + 0.017,
        );
        uv.push(u, 1 - v);
        const n = i * 81 + j;
        if (i && j) idx.push(n - 82, n - 81, n, n - 82, n, n - 1);
      }
    faceGeo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    faceGeo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
    faceGeo.setIndex(idx);
    faceGeo.computeVertexNormals();
    mesh(
      helm,
      faceGeo,
      new T.MeshBasicMaterial({ map: portrait, side: T.DoubleSide }),
    );
    const hairMat = new T.MeshPhongMaterial({
      color: hair,
      emissive: new T.Color(hair).multiplyScalar(0.27),
      specular: new T.Color(gleam).multiplyScalar(0.31),
      shininess: 19,
      side: T.DoubleSide,
    });
    mesh(
      helm,
      new T.SphereGeometry(1, 32, 24),
      hairMat,
      0,
      0.074,
      -0.074,
    ).scale.set(0.291, 0.319, 0.267);
    function tuft(parent: O, root: V, mid: V, end: V, width: number) {
      const seg = new T.BufferGeometry(),
        p: number[] = [],
        indices: number[] = [];
      const curve = new T.QuadraticBezierCurve3(
        vec(...root),
        vec(...mid),
        vec(...end),
      );
      for (let i = 0; i <= 10; i++) {
        const a = i / 10,
          r = width * (0.035 + pow(sin(PI * (0.15 + 0.85 * a)), 0.64));
        const point = curve.getPoint(a),
          z = curve.getTangent(a),
          x = vec()
            .crossVectors(z, vec(0, 0, 1))
            .normalize(),
          y = vec().crossVectors(z, x).normalize();
        for (let j = 0; j <= 8; j++) {
          const b = (j * TAU) / 8;
          p.push(
            ...point
              .clone()
              .addScaledVector(x, r * cos(b))
              .addScaledVector(y, r * 0.47 * sin(b))
              .toArray(),
          );
          const n = i * 9 + j;
          if (i && j) indices.push(n - 10, n - 1, n, n - 10, n, n - 9);
        }
      }
      seg.setAttribute("position", new T.Float32BufferAttribute(p, 3));
      seg.setIndex(indices);
      seg.computeVertexNormals();
      mesh(parent, seg, hairMat);
    }
    for (let i = -4; i <= 4; i++) {
      const x = i * 0.052;
      tuft(
        helm,
        [x * 0.44, 0.353, 0.043],
        [x, 0.255, 0.336 - 2 * x * x],
        [
          x * 1.17 +
            (job === "assassin" ? 0.084 : job === "archer" ? -0.058 : 0.018),
          0.086 +
            0.039 * sin(i * 2) +
            (sharp ? 0.05 : 0) +
            (job === "cleric"
              ? 0.042 * cos(i)
              : job === "fatfish"
                ? -0.022 * sin(i)
                : 0),
          0.29 - 2.1 * x * x,
        ],
        0.061,
      );
    }
    for (const k of [-1, 1]) {
      const side = group(helm, k * 0.229, 0.186, 0.086);
      locks.push(side);
      tuft(
        side,
        [0, 0.04, 0],
        [k * 0.061, -0.22, 0.106],
        [k * 0.019, -(sharp ? 0.31 : 0.5), 0.092],
        0.057,
      );
      for (let j = 0; j < 3; j++)
        tuft(
          helm,
          [k * (0.1 + j * 0.05), 0.302, -0.07],
          [k * (0.18 + j * 0.04), 0.12, -0.28],
          [k * (0.105 + j * 0.08), -0.245 - j * 0.04, -0.21],
          0.091,
        );
      orb(helm, [k * 0.263, -0.102, 0.087], [0.034, 0.049, 0.034], gold);
      rod(
        helm,
        [k * 0.263, -0.132, 0.087],
        [k * 0.263, -0.228, 0.087],
        0.029,
        0.001,
        gleam,
        true,
      );
      if (["wizard", "cleric", "hajimi", "archer"].includes(job)) {
        const tail = group(helm, k * 0.176, 0.064, -0.186);
        locks.push(tail);
        tuft(
          tail,
          [0, 0, 0],
          [k * 0.193, -0.38, -0.185],
          [k * 0.122, -(job === "cleric" ? 0.67 : 0.91), -0.42],
          0.103,
        );
        orb(tail, [0, 0, 0], [0.114, 0.064, 0.109], gold);
      }
    }
    if (job === "wizard") {
      rod(helm, [0, 0.291, 0], [0, 0.336, 0], 0.514, 0.508, gold, false, 36);
      rod(helm, [0, 0.331, 0], [0, 0.365, 0], 0.515, 0.46, cloth, false, 36);
      rod(
        helm,
        [0, 0.34, 0],
        [0.086, 0.78, -0.089],
        0.34,
        0.106,
        cloth,
        false,
        24,
      );
      rod(
        helm,
        [0.086, 0.78, -0.089],
        [0.294, 0.757, -0.153],
        0.112,
        0.004,
        cloth,
      );
      rod(
        helm,
        [0.009, 0.394, 0],
        [0.019, 0.44, 0],
        0.323,
        0.303,
        gold,
        false,
        24,
      );
      orb(helm, [0, 0.42, 0.3], [0.079, 0.098, 0.052], 0x90faff, true);
    }
    if (job === "hajimi")
      for (const k of [-1, 1]) {
        rod(
          helm,
          [k * 0.172, 0.267, 0],
          [k * 0.282, 0.544, 0.001],
          0.143,
          0.004,
          hair,
          false,
          4,
        );
        rod(
          helm,
          [k * 0.185, 0.299, 0.077],
          [k * 0.269, 0.494, 0.048],
          0.083,
          0.003,
          0xffb5c5,
          false,
          4,
        );
      }
    if (job === "fatfish")
      for (let i = -5; i <= 5; i++)
        orb(
          helm,
          [0.27 * sin(i * 0.255), 0.102 + 0.31 * cos(i * 0.255), 0.073],
          [0.071, 0.077, 0.053],
          0xfff4e4,
          false,
          1,
        );
    if (job === "archer")
      for (let i = 0; i < 3; i++)
        rod(
          helm,
          [0.24, 0.136, 0.126],
          [0.35 + i * 0.036, 0.44 - i * 0.06, -0.19],
          0.065,
          0.002,
          i === 0 ? gold : cloth,
        );
    if (job === "assassin")
      rod(
        helm,
        [0, -0.202, 0],
        [0, -0.052, 0.024],
        0.24,
        0.268,
        lining,
        false,
        24,
      );
  } else {
    orb(helm, [0, 0.044, 0], [0.242, 0.278, 0.227], steel, false, 1);
    rod(helm, [0, -0.12, 0], [0, 0.03, 0], 0.21, 0.24, ink);
    rod(helm, [0, 0.03, 0], [0, 0.08, 0], 0.251, 0.24, gold);
    rod(helm, [0, -0.153, 0], [0, -0.115, 0], 0.238, 0.237, gold);
    for (let j = -2; j <= 2; j++)
      cube(helm, [j * 0.065, -0.066, 0.215], [0.03, 0.16, 0.046], edge);
    for (let i = 0; i < 6; i++) {
      let j = i / 5;
      orb(
        helm,
        [0, 0.295 + sin(PI * j) * 0.108 - j * 0.16, -j * 0.4],
        [0.062, 0.13 - j * 0.065, 0.084],
        cloth,
      );
    }
    for (const k of [-1, 1])
      rod(
        helm,
        [k * 0.024, 0.001, 0.265],
        [k * 0.166, 0.023, 0.196],
        0.017,
        0.004,
        0x7aefff,
        true,
      );
  }
  for (const k of [-1, 1]) {
    rod(
      body,
      [k * 0.239, 0.31, 0.115],
      [k * 0.014, 0.12, 0.251],
      0.024,
      0.012,
      gold,
    );
    rod(
      body,
      [k * 0.269, 0.21, 0.111],
      [k * 0.014, 0.04, 0.247],
      0.017,
      0.011,
      gold,
    );
    orb(body, [k * 0.234, 0.294, 0.158], [0.053, 0.053, 0.044], gold, false, 1);
  }
  cube(body, [0, 0.195, 0.254], [0.114, 0.114, 0.051], gold).rotation.z =
    PI / 4;
  cube(body, [0, 0.195, 0.284], [0.079, 0.079, 0.038], gleam, true).rotation.z =
    PI / 4;
  const robe = ["wizard", "cleric", "fatfish", "hajimi"].includes(job);
  if (robe) {
    const len = job === "cleric" ? 0.59 : job === "wizard" ? 0.49 : 0.32;
    const rim = job === "fatfish" ? 0xfff7e6 : gold;
    rod(
      body,
      [0, -0.145, 0],
      [0, -0.145 - len, 0],
      0.302,
      0.432,
      lining,
      false,
      24,
    );
    rod(
      body,
      [0, -0.14, 0],
      [0, -0.121 - len, 0],
      0.314,
      0.439,
      cloth,
      false,
      24,
    );
    rod(
      body,
      [0, -0.13 - len, 0],
      [0, -0.154 - len, 0],
      0.444,
      0.445,
      rim,
      false,
      24,
    );
    for (let k of [-1, 1]) {
      rod(
        body,
        [k * 0.022, -0.14, 0.322],
        [k * 0.214, -0.115 - len, 0.39],
        0.009,
        0.014,
        rim,
      );
      orb(
        body,
        [k * 0.118, -0.081, 0.289],
        [0.127, 0.064, 0.057],
        job === "fatfish" ? 0xfeeee0 : lining,
        false,
        1,
      ).rotation.z = 0.31 * k;
    }
    orb(body, [0, -0.081, 0.322], [0.05, 0.058, 0.031], gold);
    if (job === "fatfish")
      for (let i = -5; i <= 5; i++)
        orb(
          body,
          [0.429 * sin(i * 0.201), -0.13 - len, 0.429 * cos(i * 0.201)],
          [0.059, 0.049, 0.059],
          rim,
          false,
          1,
        );
  }
  if (job === "hajimi") {
    for (const k of [-1, 1])
      orb(
        helm,
        [k * 0.235, 0.193, 0.19],
        [0.058, 0.062, 0.047],
        gold,
        false,
        1,
      );
    orb(body, [0, 0.274, 0.256], [0.064, 0.064, 0.061], gold, false, 2);
  }
  const cape = group(body, 0, 0.315, -0.2),
    flaps: T.Group[] = [];
  for (let i = 0; i < 4; i++) {
    const f = group(i ? flaps[i - 1]! : cape, 0, i ? -0.233 : 0, 0);
    flaps.push(f);
    let wide = 0.26 + i * 0.035;
    rod(
      f,
      [0, 0, 0],
      [0, -0.246, 0],
      wide,
      wide + 0.037,
      cloth,
      false,
      10,
    ).scale.z *= 0.25;
    for (const k of [-1, 1])
      rod(
        f,
        [k * (wide - 0.05), 0.01, -0.039],
        [k * (wide - 0.013), -0.245, -0.046],
        0.013,
        0.013,
        gold,
      );
    if (i === 1 || i === 2)
      for (const k of [-1, 1])
        rod(
          f,
          [k * (i === 1 ? 0 : 0.116), 0, -0.099],
          [k * (i === 1 ? 0.116 : 0), -0.24, -0.106],
          0.019,
          0.019,
          gold,
        );
    if (i === 1)
      for (let k of [-1, 1])
        for (let j = 0; j < 3; j++)
          rod(
            f,
            [k * 0.06, -0.09 - j * 0.055, -0.102],
            [k * (0.237 - j * 0.037), -0.04 - j * 0.068, -0.083],
            0.011,
            0.022,
            gold,
          );
    if (i === 3) cube(f, [0, -0.23, -0.096], [0.7, 0.026, 0.035], gold);
    for (const k of [-1, 1])
      rod(
        f,
        [k * (wide - 0.101), 0, -0.086],
        [k * (wide - 0.065), -0.24, -0.092],
        0.007,
        0.008,
        gleam,
      );
    if (i === 3)
      for (let n = -2; n <= 2; n++) {
        const x = n * 0.112;
        cube(
          f,
          [x, -0.174, -0.109],
          [0.042, 0.042, 0.018],
          gleam,
          true,
        ).rotation.z = PI / 4;
      }
    pack(f);
  }

  const heavyFrame = job === "knight" || job === "berserker";
  const fingerJoints: { joint: T.Group; k: number; i: number }[] = [];
  const gripRoots: T.Group[] = [];
  const glove =
    job === "knight"
      ? 0x92adc9
      : job === "berserker"
        ? 0x99302a
        : job === "cleric"
          ? 0xffefda
          : lining;
  const digit =
    heavyFrame || job === "assassin" || job === "cleric" ? glove : 0xffc3aa;
  function handRig(arm: O, k: number) {
    const root = group(arm, 0, -0.55, 0.19);
    gripRoots.push(root);
    const palm = group(root, k * 0.053, 0.014, 0);
    orb(palm, [0, 0, 0], [0.059, 0.088, 0.107], glove, false, 2);
    for (let i = 0; i < 4; i++) {
      const z = 0.068 - i * 0.044;
      const joint = group(root, k * 0.056, -0.032, z);
      fingerJoints.push({ joint, k, i });
      const span = 0.054 - i * 0.002;
      rod(
        joint,
        [0, 0, 0],
        [-k * 0.032, -0.039, 0],
        0.024,
        0.021,
        digit,
        false,
        10,
      );
      orb(
        joint,
        [-k * 0.032, -0.039, 0],
        [0.022, 0.022, 0.021],
        digit,
        false,
        1,
      );
      rod(
        joint,
        [-k * 0.032, -0.039, 0],
        [-k * (0.032 + span), -0.032, 0],
        0.021,
        0.018,
        digit,
        false,
        10,
      );
      rod(
        joint,
        [-k * (0.032 + span), -0.032, 0],
        [-k * 0.107, 0.005, 0],
        0.019,
        0.015,
        digit,
        false,
        10,
      );
      orb(
        joint,
        [-k * 0.107, 0.005, 0],
        [0.016, 0.017, 0.016],
        digit,
        false,
        1,
      );
      if (job === "hajimi")
        rod(
          joint,
          [-k * 0.115, 0.005, 0],
          [-k * 0.115, 0.045, 0],
          0.012,
          0.001,
          0xff419b,
          true,
        );
      pack(joint);
    }
    rod(
      root,
      [k * 0.056, 0.032, 0.07],
      [-k * 0.015, 0.061, 0.074],
      0.035,
      0.03,
      digit,
      false,
      10,
    );
    rod(
      root,
      [-k * 0.015, 0.061, 0.074],
      [-k * 0.062, 0.014, 0.065],
      0.031,
      0.023,
      digit,
      false,
      10,
    );
    orb(palm, [k * 0.051, 0.005, 0.015], [0.014, 0.046, 0.044], gold, false, 1);
    orb(palm, [k * 0.063, 0.005, 0.015], [0.009, 0.032, 0.032], gleam, true, 1);
    pack(palm);
    pack(root);
  }
  function limb(k: number) {
    const arm = group(body, k * 0.35, 0.24, 0),
      leg = group(roll, k * 0.156, 0, 0),
      shin = group(leg, 0, -0.405, 0);
    for (const i of [-1, 1])
      rod(
        arm,
        [i * 0.093, 0.142, 0.093],
        [i * 0.069, -0.066, 0.211],
        0.017,
        0.023,
        gold,
      );
    orb(
      arm,
      [0, 0, 0],
      [0.236, 0.17, 0.223],
      job === "knight" ? steel : cloth,
      false,
      2,
    );
    rod(arm, [0, -0.045, 0], [0, -0.09, 0], 0.235, 0.222, gold);
    rod(arm, [0, -0.08, 0], [0, -0.305, 0.04], 0.13, 0.088, ink);
    rod(arm, [0, -0.275, 0.04], [0, -0.522, 0.17], 0.138, 0.092, steel);
    rod(arm, [0, -0.468, 0.143], [0, -0.506, 0.16], 0.115, 0.115, gold);
    handRig(arm, k);
    rod(
      arm,
      [0, -0.483, 0.149],
      [0, -0.523, 0.173],
      0.093,
      0.074,
      glove,
      false,
      16,
    );
    for (let n = 0; n < 3; n++) {
      const y = -0.31 - 0.05 * n,
        z = 0.058 + 0.027 * n;
      rod(
        arm,
        [0, y, z],
        [0, y - 0.017, z + 0.009],
        0.142 - n * 0.009,
        0.142 - n * 0.009,
        n === 0 ? gold : lining,
        false,
        16,
      );
    }
    for (let n = 0; n < 2; n++) {
      const y = -0.098 - n * 0.047;
      rod(
        arm,
        [0, y, 0],
        [0, y - 0.05, 0],
        0.201 - n * 0.022,
        0.216 - n * 0.022,
        n ? lining : cloth,
        false,
        18,
      );
      rod(
        arm,
        [0, y - 0.05, 0],
        [0, y - 0.059, 0],
        0.217 - n * 0.022,
        0.218 - n * 0.022,
        gold,
        false,
        18,
      );
    }
    rod(leg, [0, 0.05, 0], [0, -0.415, 0], 0.154, 0.107, ink);
    orb(shin, [0, 0, 0.048], [0.143, 0.134, 0.127], steel);
    rod(shin, [0, 0, 0], [0, -0.326, 0], 0.146, 0.092, steel);
    rod(shin, [0, -0.04, 0], [0, -0.063, 0], 0.155, 0.154, gold);
    orb(shin, [0, -0.355, 0.051], [0.137, 0.126, 0.213], 0x293343);
    pack(leg);
    pack(shin);
    return { arm, leg, shin };
  }
  const left = limb(1),
    right = limb(-1),
    sword = group(right.arm, 0, -0.55, 0.19);
  const build = heavyFrame ? 1 : job === "fatfish" ? 0.96 : 0.88;
  body.scale.x *= build;
  for (const l of [left, right]) {
    l.leg.scale.set(build, 1.135, build);
    l.arm.scale.set(heavyFrame ? 1 : 0.94, 1.045, 0.97);
  }
  helm.scale.setScalar(0.956);
  for (const k of [-1, 1]) {
    const panel = group(body, k * 0.247, -0.122, -0.033);
    panel.rotation.z = k * 0.21;
    for (let i = 0; i < 3; i++) {
      const y = -i * 0.104;
      rod(
        panel,
        [0, y, 0],
        [0, y - 0.11, 0],
        0.105 + 0.009 * i,
        0.128 + 0.009 * i,
        i === 1 ? lining : cloth,
        false,
        12,
      ).scale.x *= 0.68;
      rod(
        panel,
        [0, y - 0.104, 0],
        [0, y - 0.118, 0],
        0.128 + 0.009 * i,
        0.131 + 0.009 * i,
        gold,
        false,
        12,
      ).scale.x *= 0.68;
    }
    pack(panel);
  }
  if (job !== "hajimi")
    rod(sword, [0, 0, -0.22], [0, 0, 0.23], 0.043, 0.043, leather);
  if (job === "knight" || job === "assassin")
    rod(sword, [0, -0.205, 0.15], [0, 0.205, 0.15], 0.034, 0.034, gold);
  orb(sword, [0, 0, 0.154], [0.072, 0.084, 0.085], gold);
  const blade = (o: O, l: number) =>
    rod(o, [0, 0, 0.15], [0, 0, l], 0.117, 0.004, edge, false, 4);
  if (job === "knight") blade(sword, 1.55);
  if (job === "assassin" || job === "archer") {
    if (job === "assassin") {
      blade(sword, 0.91);
      const offhand = group(left.arm, 0, -0.55, 0.19);
      blade(offhand, 0.91);
      rod(offhand, [0, 0, -0.19], [0, 0, 0.16], 0.043, 0.043, leather);
      rod(offhand, [0, -0.19, 0.15], [0, 0.19, 0.15], 0.032, 0.032, gold);
      pack(left.arm.children.at(-1)!);
    } else {
      for (const k of [-1, 1]) {
        rod(sword, [0, 0, 0.19], [0, k * 0.53, 0.091], 0.046, 0.042, gold);
        rod(
          sword,
          [0, k * 0.53, 0.091],
          [0, k * 0.87, -0.27],
          0.042,
          0.018,
          leather,
        );
      }
      for (const k of [-1, 1]) {
        for (let j = 0; j < 4; j++)
          rod(
            sword,
            [0, k * (0.25 + j * 0.11), 0.12 - j * 0.05],
            [0.03, k * (0.49 + j * 0.1), 0.29 - j * 0.06],
            0.046,
            0.002,
            j % 2 ? 0x39d48e : gold,
          );
        orb(sword, [0, k * 0.87, -0.27], [0.044, 0.068, 0.05], 0xbaffe3, true);
      }
      rod(body, [0.04, -0.27, -0.3], [0.43, 0.39, -0.31], 0.12, 0.144, leather);
      rod(body, [0.39, 0.34, -0.31], [0.43, 0.39, -0.31], 0.151, 0.15, gold);
      for (let j = 0; j < 5; j++)
        orb(
          body,
          [0.31 + 0.059 * j, 0.647, -0.32],
          [0.046, 0.114, 0.032],
          j % 2 ? 0x7fd287 : gold,
        ).rotation.z = -0.42;

      for (let i = 0; i < 5; i++)
        rod(
          body,
          [0.15, 0, -0.25],
          [0.31 + 0.059 * i, 0.68, -0.32],
          0.019,
          0.026,
          gold,
        );
    }
  }
  if (job === "wizard" || job === "cleric") {
    rod(sword, [0, 0, -0.36], [0, 0, 1.18], 0.043, 0.054, gold);
    orb(
      sword,
      [0, 0, 1.27],
      [0.145, 0.15, 0.26],
      job === "wizard" ? 0xbf80ff : 0xffec92,
      true,
    );
    for (const k of [-1, 1])
      rod(sword, [0, 0, 1], [0, k * 0.21, 1.44], 0.069, 0, gold);
    if (job === "cleric")
      for (let i = 0; i < 18; i++)
        orb(
          helm,
          [0.32 * cos((i * TAU) / 18), 0.54, 0.32 * sin((i * TAU) / 18)],
          [0.064, 0.021, 0.064],
          0xffdc75,
          true,
        );
  }
  if (job === "berserker") {
    rod(sword, [0, 0, 0], [0, 0, 1.35], 0.063, 0.061, leather);
    for (const k of [-1, 1]) {
      rod(
        sword,
        [0, 0, 1.15],
        [0, k * 0.54, 1.15],
        0.1,
        0.287,
        steel,
        false,
        4,
      );
      rod(helm, [k * 0.16, 0.14, 0], [k * 0.42, 0.47, 0.09], 0.11, 0.006, gold);
    }
  }
  if (job === "fatfish") {
    body.scale.set(1.39, 1, 1.4);
    rod(sword, [0, 0, 0], [0, 0, 0.8], 0.054, 0.055, leather);
    rod(sword, [-0.12, 0, 1], [0.08, 0, 1], 0.39, 0.51, steel, false, 24);
    rod(sword, [0.081, 0, 1], [0.09, 0, 1], 0.47, 0.47, ink, false, 24);
  }
  if (job === "hajimi") {
    for (const o of [sword, group(left.arm, 0, -0.55, 0.19)]) {
      orb(o, [0, 0, 0.092], [0.095, 0.084, 0.067], gold, false, 1);
      for (const k of [-1, 0, 1])
        rod(
          o,
          [k * 0.044, 0, 0.12],
          [k * 0.112, 0.07, 0.63],
          0.047,
          0,
          0xff81d4,
          true,
        );
      if (o !== sword) pack(o);
    }
    rod(body, [0, -0.14, -0.21], [0.57, -0.47, -0.53], 0.063, 0.079, cloth);
    rod(body, [0.57, -0.47, -0.53], [0.74, 0.07, -0.61], 0.081, 0.048, cloth);
  }
  if (job === "knight" || job === "cleric") {
    rod(
      left.arm,
      [0.05, -0.41, 0.18],
      [0.135, -0.41, 0.18],
      0.42,
      0.407,
      gold,
      false,
      9,
    );
    rod(
      left.arm,
      [0.13, -0.41, 0.18],
      [0.182, -0.41, 0.18],
      0.36,
      0.34,
      cloth,
      false,
      9,
    );
    orb(left.arm, [0.196, -0.41, 0.18], [0.11, 0.151, 0.153], gold);
  }
  const plumes: T.Group[] = [];
  if (job === "knight") {
    for (const k of [-1, 1]) {
      const shoulder = k === 1 ? left.arm : right.arm;
      for (let i = 0; i < 3; i++) {
        const y = 0.096 - i * 0.108;
        rod(
          shoulder,
          [0, y, 0],
          [0, y - 0.082, 0],
          0.21 + i * 0.022,
          0.257 + i * 0.019,
          i === 1 ? 0x1c3766 : 0xa1bade,
          false,
          12,
        );
        rod(
          shoulder,
          [0, y - 0.082, 0],
          [0, y - 0.098, 0],
          0.259 + i * 0.019,
          0.262 + i * 0.019,
          gold,
          false,
          12,
        );
      }
      for (let i = 0; i < 5; i++) {
        let x = k * (0.161 + 0.018 * i);
        rod(
          helm,
          [x, 0.014, -0.069],
          [x * 1.72, 0.31 - i * 0.038, -0.27 - i * 0.018],
          0.058,
          0.003,
          i % 2 ? edge : gold,
          false,
          5,
        );
      }
      for (let i = 0; i < 4; i++) {
        const y = 0.16 - i * 0.075;
        rod(
          shoulder,
          [k * 0.12, y, -0.173],
          [k * 0.293, y + 0.09, -0.138],
          0.026,
          0.008,
          gold,
        );
      }
      for (let i = 0; i < 3; i++)
        rod(
          sword,
          [0, 0, 0.161],
          [k * (0.26 - i * 0.047), 0.043 * i, 0.24 + 0.047 * i],
          0.046,
          0.005,
          gold,
        );
    }
    orb(sword, [0, 0.063, 0.17], [0.05, 0.053, 0.071], 0x57faff, true);
    rod(sword, [0, 0.086, 0.23], [0, 0.01, 1.41], 0.016, 0.003, 0x42dcff, true);
    for (let i = 0; i < 6; i++) {
      const f = group(
        i ? plumes[i - 1]! : helm,
        0,
        i ? 0 : 0.35,
        i ? -0.109 : -0.1,
      );
      plumes.push(f);
      rod(
        f,
        [0, 0, 0],
        [0, 0, -0.121],
        0.079 - i * 0.009,
        0.069 - i * 0.009,
        i === 5 ? gold : 0x3266df,
      );
      pack(f);
    }
    for (let i = 0; i < 12; i++) {
      const a = (i * PI) / 6;
      orb(
        left.arm,
        [0.177, -0.41 + 0.368 * sin(a), 0.18 + 0.368 * cos(a)],
        [0.023, 0.025, 0.025],
        gold,
      );
    }
  }
  if (job !== "hajimi")
    for (let i = 0; i < 4; i++)
      rod(
        sword,
        [0, 0, -0.19 + i * 0.067],
        [0, 0, -0.172 + i * 0.067],
        0.051,
        0.051,
        gold,
        false,
        12,
      );
  if (job === "knight" || job === "assassin")
    rod(
      sword,
      [0, 0.099, 0.23],
      [0, 0.009, job === "knight" ? 1.4 : 0.8],
      0.016,
      0.003,
      gleam,
      true,
    );
  for (let i = 0; i < 3; i++) {
    const y = (i - 1) * 0.059;
    if (job === "knight" || job === "assassin")
      cube(
        sword,
        [0, 0.086, 0.32 + i * 0.097],
        [0.034, 0.021, 0.034],
        0x9eeaff,
        true,
      ).rotation.y = 0.785;
    if (job === "wizard" || job === "cleric")
      rod(
        sword,
        [0, 0, 0.89 + y],
        [0, 0, 0.913 + y],
        0.067,
        0.067,
        gleam,
        true,
      );
  }
  const chargeGlow = glow(sword, [0, 0, 1.2], 1.28, 1.28, 0x70ecff);
  const parryGlow = glow(left.arm, [0.12, -0.45, 0.27], 3.4, 3.4, 0xffd875);
  for (let g of [helm, body, left.arm, right.arm, sword]) pack(g);

  sword.traverse((o) => {
    if (o instanceof T.Mesh && o.material === paint) o.material = satin;
  });
  // Seven guardians share a skeleton, with distinct crowns, weapons and silhouettes.
  const boss = group(scene),
    chest = group(boss, 0, 1.74),
    head = group(chest, 0, 1.85, 0.36),
    mantle = group(chest, 0, 1.44, -0.21);
  shade(boss, 5.8, 4.45);
  const bark = [
    0x653828, 0x315a74, 0x372947, 0x6c2215, 0x5483b0, 0x32184d, 0x285965,
  ][region]!;
  const bone = [
    0xb47438, 0x72e1e6, 0xac8760, 0x37201a, 0xa1d4f2, 0x8356ae, 0x9ca481,
  ][region]!;
  const wild = region === 0 || region === 3;
  orb(chest, [0, 0.65, 0], [0.79, 1.1, 0.59], bark, false, 1);
  orb(chest, [0, 1.18, 0.015], [1.12, 0.753, 0.655], bark, false, 1);
  orb(chest, [0, -0.07, 0], [0.74, 0.494, 0.519], bark);
  for (let j = 0; j < 6; j++) {
    const x = j % 2 ? 0.057 : -0.057;
    rod(
      chest,
      [x, 0.07 + 0.257 * j, 0.538 + sin(0.4 * j) * 0.1],
      [-x, 0.34 + j * 0.257, 0.561 + sin(0.4 * j + 0.4) * 0.1],
      0.032,
      0.044,
      accent,
      true,
    );
  }
  orb(chest, [0, 1.16, 0.678], [0.164, 0.292, 0.15], accent, true);
  glow(chest, [0, 1.16, 0.82], 1.43, 1.81, accent, 0.68);
  orb(head, [0, 0.045, 0.08], [0.527, 0.64, 0.498], bark, false, 1);
  orb(head, [0, -0.15, 0.386], [0.37, 0.411, 0.298], bark);
  rod(head, [0, 0.33, 0.535], [0, -0.26, 0.747], 0.128, 0.061, bone, false, 4);
  rod(
    head,
    [0, -0.212, 0.464],
    [0, -0.753, 0.516],
    0.258,
    0.017,
    bone,
    false,
    6,
  );
  const limbs = [] as {
    arm: T.Group;
    hand: T.Group;
    leg: T.Group;
    calf: T.Group;
    k: number;
  }[];
  const eyes = region === 0 ? 0xcaff2f : accent;
  for (const k of [-1, 1]) {
    let eye = orb(
      head,
      [k * 0.209, 0.04, 0.542],
      [0.168, 0.068, 0.069],
      eyes,
      true,
      1,
    );
    eye.rotation.z = k * 0.37;
    glow(head, [k * 0.216, 0.05, 0.624], 0.608, 0.31, eyes, 0.98);
    rod(
      head,
      [k * 0.053, 0.13, 0.587],
      [k * 0.584, 0.412, 0.29],
      0.084,
      0.154,
      bone,
    );
    rod(
      head,
      [k * 0.48, 0.175, 0.253],
      [k * 0.21, -0.37, 0.6],
      0.154,
      0.041,
      bone,
    );
    rod(
      head,
      [k * 0.117, -0.23, 0.664],
      [k * 0.32, -0.106, 0.589],
      0.035,
      0.036,
      0x110e17,
    );
    for (let i = 0; i < 4; i++)
      rod(
        head,
        [k * (0.095 + i * 0.058), -0.245 + i * 0.03, 0.676 - i * 0.024],
        [k * (0.091 + i * 0.058), -0.348 + i * 0.032, 0.687 - i * 0.024],
        0.026,
        0,
        0xfde1a1,
      );
    if (wild) {
      let a: V = [k * 0.292, 0.3, 0.03];
      for (let i = 0; i < 5; i++) {
        let p: V = [
          k * [0.51, 0.86, 1.25, 1.43, 1.36][i]!,
          [0.65, 0.77, 0.94, 1.25, 1.59][i]!,
          -i * 0.09,
        ];
        rod(head, a, p, 0.157 - i * 0.027, 0.126 - i * 0.03, bone);
        if (i >= 1 && i < 4) {
          let tip: V = [a[0] + k * 0.02, a[1] + 0.36, a[2] + 0.06];
          rod(head, a, tip, 0.09, 0.047, bone);
          rod(
            head,
            tip,
            [tip[0] - k * 0.18, tip[1] + 0.23, tip[2] + 0.15],
            0.052,
            0.003,
            bone,
          );
        }
        a = p;
      }
    } else {
      for (let j = 0; j < 4; j++)
        rod(
          head,
          [k * j * 0.107, 0.27, 0.175],
          [k * j * 0.29, 1.33 - j * 0.18, -0.15],
          0.16,
          0.005,
          j % 2 ? bone : accent,
          j % 2 === 0,
          5,
        );
    }
    if (region === 0) {
      for (let i = 0; i < 20; i++) {
        let x = 0.71 + rnd() * 0.92,
          y = 1.68 + 0.27 * rnd() - 0.23 * x,
          z = rnd() * 0.72;
        let tip: V = [k * x, y, z];
        let leaf = orb(
          chest,
          tip,
          [0.339, 0.144, 0.29],
          i % 3 ? 0x58882a : 0xb3b631,
        );
        leaf.rotation.z = -k * 0.49;
        if (i % 4 === 0) {
          let drop: V = [k * (x + 0.06), y - rnd() * 0.79, z + 0.07];
          rod(chest, tip, drop, 0.016, 0.009, accent, true);
          orb(chest, drop, [0.029, 0.063, 0.031], accent, true);
        }
      }
      for (let j = 0; j < 3; j++)
        rod(
          head,
          [k * (0.28 + j * 0.05), 0.17, 0.18],
          [k * (0.67 + j * 0.082), 0.56 - j * 0.174, 0.29],
          0.089,
          0.009,
          0x61351a,
        );
    }
    const arm = group(chest, k * 1.015, 1.277, 0),
      hand = group(arm, k * 0.385, -1.08, 0.05);
    orb(arm, [0, 0, 0], [0.609, 0.58, 0.611], bark, false, 1);
    for (let i = 0; i < 5; i++) {
      let x = k * (0.21 + i * 0.084);
      rod(
        arm,
        [x * 0.25, -0.18, 0.205],
        [x * 1.44, 0.69 - 0.108 * i, 0.12 - i * 0.11],
        0.213,
        0.008,
        bone,
      );
    }
    rod(arm, [0, 0, 0], [k * 0.385, -1.095, 0.05], 0.442, 0.262, bark);
    rod(hand, [0, 0, 0], [k * 0.046, -0.928, 0.251], 0.287, 0.386, bark);
    for (let i = 0; i < 5; i++) {
      let a = (i * TAU) / 5;
      rod(
        hand,
        [0.21 * cos(a), -0.023, 0.21 * sin(a)],
        [0.335 * cos(a + 0.9), -0.824, 0.258 + 0.335 * sin(a + 0.9)],
        0.1,
        0.085,
        i % 2 ? bone : bark,
      );
    }
    orb(hand, [k * 0.05, -0.989, 0.279], [0.406, 0.432, 0.454], bark);
    for (let j = 0; j < 4; j++) {
      const a = (j - 1.5) * 0.185;
      rod(hand, [a, -1, 0.32], [a * 1.35, -1.377, 0.56], 0.11, 0.075, bone);
      rod(
        hand,
        [a * 1.35, -1.377, 0.56],
        [a * 1.22, -1.62, 0.843],
        0.081,
        0,
        bone,
      );
    }
    if (k === -1 && [2, 4, 5, 6].includes(region)) {
      rod(hand, [0, -1, -1], [0, -1, 2.7], 0.066, 0.075, bone);
      if (region === 2)
        rod(hand, [0, -1, 0.71], [0, -1, 3.75], 0.254, 0, edge, false, 4);
      else
        for (let i = -1; i < 2; i++)
          rod(
            hand,
            [0, -1, 2.25],
            [0, -1 + i * 0.423, 3.21],
            0.138,
            0.004,
            accent,
            true,
          );
    }
    const leg = group(boss, k * 0.43, 1.68, 0),
      calf = group(leg, k * 0.269, -0.812, 0.26);
    rod(leg, [0, 0.12, 0], [k * 0.269, -0.83, 0.26], 0.402, 0.319, bark);
    orb(calf, [0, 0, 0], [0.366, 0.317, 0.372], bone);
    rod(calf, [0, 0, 0], [k * 0.142, -0.738, -0.183], 0.251, 0.348, bark);
    for (let i = -1; i <= 1; i++)
      rod(
        calf,
        [k * 0.14, -0.55, -0.18],
        [k * 0.14 + i * 0.337, -0.812, 0.589 - 0.12 * abs(i)],
        0.195,
        0.025,
        bone,
      );
    for (let j = 0; j < 4; j++) {
      let y = 0.23 + j * 0.315;
      rod(
        chest,
        [k * 0.074, y, 0.59],
        [k * (0.62 + 0.15 * j), y + 0.45, 0.31],
        0.079,
        0.178,
        bone,
      );
      rod(
        chest,
        [k * 0.07, y + 0.088, 0.63],
        [k * 0.639, y + 0.44, 0.472],
        0.019,
        0.014,
        accent,
        true,
      );
    }
    if (region === 0) {
      for (let j = 0; j < 6; j++) {
        const x = k * (0.2 + 0.058 * j);
        rod(
          arm,
          [x * 0.45, 0.19, 0.16],
          [k * (0.58 + j * 0.064), -0.46 + j * 0.14, 0.32],
          0.124,
          0.004,
          bone,
        );
        rod(
          leg,
          [k * 0.14, 0.05, 0.27],
          [k * (0.24 + j * 0.04), -0.74, 0.417 - j * 0.05],
          0.051,
          0.023,
          j % 2 ? bone : bark,
        );
      }
      for (let i = 0; i < 44; i++) {
        const x = rnd(),
          y = rnd(),
          z = rnd();
        const f = orb(
          mantle,
          [k * (0.45 + x * 1.59), 0.13 + 0.58 * y - 0.57 * x, -0.53 + z * 0.88],
          [0.36, 0.224, 0.41],
          [0x407626, 0x9ab932, 0x637b13, 0xb2b837][i % 4]!,
        );
        f.rotation.z = -k * 0.64;
        if (i % 7 === 0)
          rod(
            mantle,
            [k * (0.63 + x * 1.47), 0.28, z * 0.25],
            [k * (0.63 + x * 1.47), -0.76 - rnd() * 0.57, z * 0.25],
            0.049,
            0.009,
            accent,
            true,
          );
      }
    } else
      for (let j = 0; j < 9; j++) {
        let m = orb(
          mantle,
          [k * (0.958 + j * 0.146), 0.14 + 0.046 * j, -0.37],
          [0.253, 1.31 - 0.037 * j, 0.247],
          j % 3 ? bone : accent,
          j % 3 === 0,
        );
        m.rotation.z = -k * (0.21 + j * 0.108);
      }
    for (let joint of [arm, hand, leg, calf]) pack(joint);
    limbs.push({ arm, hand, leg, calf, k });
  }

  for (const k of [-1, 1]) {
    if (region === 1)
      for (let j = 0; j < 5; j++)
        orb(
          chest,
          [k * (0.63 + j * 0.19), 1.8 - j * 0.09, 0],
          [0.32, 0.88 - j * 0.08, 0.37],
          j % 2 ? accent : bone,
          j % 2 === 1,
        ).rotation.z = -k * 0.62;
    if (region === 2) {
      cube(head, [0, 0.07, 0.59], [1, 0.49, 0.21], steel);
      cube(head, [0, 0.1, 0.71], [0.86, 0.073, 0.04], accent, true);
      orb(chest, [k * 1.09, 1.46, 0], [0.86, 0.59, 0.77], steel, false, 1);
      rod(
        chest,
        [k * 0.65, 1.47, -0.49],
        [k * 1.42, -1.25, -0.94],
        0.33,
        0.68,
        0x781c32,
      );
    }
    if (region === 3) {
      rod(
        head,
        [k * 0.42, -0.4, 0.63],
        [k * 0.74, 0.45, 0.88],
        0.17,
        0,
        0xffba66,
      );
      orb(chest, [k, 1.45, 0.16], [0.925, 0.68, 0.89], 0x391b20);
    }
    if (region === 4)
      for (let j = 0; j < 7; j++)
        rod(
          mantle,
          [k * 0.47, 0.16, 0],
          [k * (2 + j * 0.19), 2.19 - j * 0.47, -0.41],
          0.29,
          0,
          j % 2 ? edge : accent,
        );
    if (region === 5)
      for (let j = 0; j < 16; j++)
        orb(
          mantle,
          [
            k * 2.36 * sin((j * PI) / 16),
            0.88 + 2.36 * cos((j * PI) / 16),
            -0.34,
          ],
          [0.097, 0.184, 0.097],
          accent,
          true,
        );
    if (region === 6) {
      cube(head, [0, 0.39, 0], [1.91, 0.135, 0.95], 0x162531);
      for (let j = 0; j < 4; j++)
        rod(
          head,
          [k * 0.11 * j, -0.23, 0.55],
          [k * (0.41 + j * 0.14), -1.05 - j * 0.14, 0.96],
          0.127,
          0.016,
          0x269d95,
        );
    }
  }
  const branches: { base: T.Group; tip: T.Group; k: number; j: number }[] = [];
  if (region === 0)
    for (const k of [-1, 1]) {
      for (let j = 0; j < 3; j++) {
        const base = group(chest, k * 0.64, 1.19 + j * 0.16, -0.34),
          tip = group(base, k * 1.15, 0.56, -0.36);
        branches.push({ base, tip, k, j });
        rod(base, [0, 0, 0], [k * 1.15, 0.56, -0.36], 0.216, 0.117, bark);
        rod(
          base,
          [k * 0.32, 0.23, 0.047],
          [k * 0.89, 1.06, -0.27],
          0.1,
          0,
          bone,
        );
        rod(tip, [0, 0, 0], [k * 0.85, 0.68, 0.19], 0.147, 0.008, bone);
        for (let m = 0; m < 6; m++) {
          const x = k * m * 0.124;
          const y = m * 0.103;
          rod(
            tip,
            [x, y, 0.143],
            [x + k * 0.18, y + 0.38, 0.22],
            0.065,
            0.002,
            bark,
          );
          orb(
            tip,
            [x, y + 0.19, 0.13],
            [0.247, 0.129, 0.174],
            m % 2 ? 0x9db926 : 0x3b782b,
          );
        }
        orb(tip, [k * 0.84, 0.68, 0.19], [0.068, 0.116, 0.068], accent, true);
        pack(base);
        pack(tip);
      }
    }
  const gems: T.Group[] = [];
  if (region === 1)
    for (let i = 0; i < 12; i++) {
      const joint = group(chest, 0, 1.31, -0.6);
      gems.push(joint);
      const size = i % 2 ? 0.36 : 0.52;
      orb(joint, [0, 2.12, 0], [0.164, size, 0.175], 0x46b5da);
      orb(joint, [0, 2.14, 0.12], [0.085, size * 0.75, 0.078], accent, true);
      rod(joint, [0, 1.54, 0], [0, 1.91, 0], 0.023, 0.062, gold);
      pack(joint);
    }
  pack(chest);
  pack(head);
  pack(mantle);
  // World-space attack telegraphs match the hit test, including the locked attack direction.
  const cel = paint.clone();
  cel.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <opaque_fragment>",
      `
 float lightBand=dot(normal,normalize(vec3(.55,.78,.31)));
 float edgeLight=1.0-clamp(dot(normal,normalize(vViewPosition)),0.0,1.0);
 outgoingLight*=.72+.26*smoothstep(-.1,.02,lightBand)+.22*smoothstep(.56,.62,lightBand);
 outgoingLight+=vec3(.19,.37,.47)*smoothstep(.59,.88,edgeLight);
 #include <opaque_fragment>`,
    );
  };
  floor.receiveShadow = true;
  for (const model of [hero, boss])
    model.traverse((o) => {
      if (o instanceof T.Mesh && o.material === paint) {
        o.castShadow = true;
        o.receiveShadow = true;
        o.material = cel;
      }
    });
  const fabric = cel.clone();
  fabric.flatShading = false;
  fabric.shininess = 6;
  fabric.specular.setHex(0x18111e);
  fabric.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <opaque_fragment>",
      `
    float band=dot(normal,normalize(vec3(-.35,.8,.5)));
    float rim=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);
    outgoingLight*=.76+.23*smoothstep(-.16,-.1,band)+.17*smoothstep(.54,.6,band);
    outgoingLight+=vec3(.11,.15,.23)*smoothstep(.48,.73,rim);
    outgoingLight=mix(outgoingLight,vec3(.024,.012,.041),smoothstep(.78,.93,rim)*.88);
    #include <opaque_fragment>`,
    );
  };
  hero.traverse((o) => {
    if (o instanceof T.Mesh && o.material === cel) o.material = fabric;
  });
  satin.specular.setHex(0xbabbd6);
  satin.shininess = 51;
  const tele = group(scene);
  function fx(
    geo: T.BufferGeometry,
    col: number,
    opacity: number,
    parent: O = tele,
  ) {
    const m = mesh(
      parent,
      geo,
      new T.MeshBasicMaterial({
        color: col,
        transparent: true,
        opacity,
        side: T.DoubleSide,
        depthWrite: false,
      }),
    );
    m.rotation.x = -PI / 2;
    return m as T.Mesh<T.BufferGeometry, T.MeshBasicMaterial>;
  }
  const disc = fx(new T.CircleGeometry(1, 64), 0xff481b, 0.32);
  const ring = fx(new T.RingGeometry(0.971, 1, 64), 0xffd277, 0.94);
  const timer = fx(new T.RingGeometry(0.955, 1, 64), 0xffe88e, 0.87);
  const sector = fx(
    new T.CircleGeometry(1, 64, -PI + 0.07, PI - 0.14),
    0xff6543,
    0.55,
  );
  const front = fx(
    new T.RingGeometry(0.971, 1, 64, 1, -PI + 0.07, PI - 0.14),
    0xffd581,
    1,
  );
  const lane = fx(new T.PlaneGeometry(1, 1), 0xff5525, 0.42);
  const shock = fx(new T.RingGeometry(0.94, 1, 64), accent, 0.8, scene);
  const swing = fx(
    new T.RingGeometry(0.76, 1, 42, 1, -1.26, 2.66),
    0x84fcff,
    0.92,
    hero,
  );
  const trail = fx(
    new T.RingGeometry(0.96, 1, 42, 1, -1.26, 2.66),
    0xf6ffff,
    1,
    hero,
  );
  const ward = group(hero, 0, 1.22, 0.72);
  const facets = Array.from({ length: 12 }, (_, i) => {
    const arc = fx(
      new T.RingGeometry(0.918, 1, 8, 1, -0.228, 0.456),
      0xffeda2,
      1,
      ward,
    );
    const glint = fx(new T.CircleGeometry(1, 4), 0xffffff, 1, ward);
    return { arc, glint, theta: (i * TAU) / 12 };
  });
  const impact = glow(scene, [0, 0, 0], 3.9, 3.1, 0x9ffcff),
    dash = glow(hero, [0, 1, 0], 3.4, 2.8, 0x7cffff);
  const seal = group(scene),
    bolt = group(scene);
  if (job === "wizard") {
    for (const r of [0.75, 1])
      mesh(
        seal,
        new T.TorusGeometry(r, 0.012, 5, 64),
        new T.MeshBasicMaterial({ color: r === 1 ? 0xffda96 : 0xdfabff }),
      );
    for (let i = 0; i < 12; i++) {
      const a = (i * TAU) / 12,
        b = a + TAU / 3;
      rod(
        seal,
        [0.75 * cos(a), 0.75 * sin(a), 0],
        [0.75 * cos(b), 0.75 * sin(b), 0],
        0.008,
        0.008,
        0xcf94ff,
        true,
      );
      orb(
        seal,
        [0.88 * cos(a), 0.88 * sin(a), 0],
        [0.042, 0.042, 0.042],
        0xffedac,
        true,
      );
    }
    orb(bolt, [0, 0, 0], [0.18, 0.18, 0.36], 0xffeeff, true);
    glow(bolt, [0, 0, 0], 1.7, 1.7, 0xb344ff);
    for (let i = 0; i < 5; i++)
      rod(
        bolt,
        [0.14 * sin((i * TAU) / 5), 0.14 * cos((i * TAU) / 5), 0],
        [0, 0, -1.3],
        0.052,
        0,
        0xcc72ff,
        true,
      );
  }
  pack(seal);
  pack(bolt);
  const blades = Array.from({ length: region === 2 ? 6 : 0 }, () => {
    const g = group(boss);
    rod(g, [0, -0.25, 0], [0, 1.28, 0], 0.152, 0.004, steel);
    rod(g, [0, -0.24, 0.103], [0, 1.27, 0.013], 0.04, 0.002, 0xff635a, true);
    rod(g, [-0.34, -0.23, 0], [0.34, -0.23, 0], 0.06, 0.06, gold);
    rod(g, [0, -0.23, 0], [0, -0.63, 0], 0.055, 0.055, leather);
    orb(g, [0, -0.26, 0.051], [0.104, 0.14, 0.1], 0xffac68, true);
    pack(g);
    return g;
  });
  const burst = group(scene);
  for (let i = 0; i < 24; i++) {
    let a = (TAU * i) / 24,
      r = 1 + rnd() * 1.4;
    rod(
      burst,
      [sin(a) * r, 0, cos(a) * r],
      [sin(a) * (r + 0.51), 0.48 + rnd() * 1.31, cos(a) * (r + 0.51)],
      0.148,
      0.003,
      i % 3 ? bone : accent,
      i % 3 === 0,
      5,
    );
  }
  pack(burst);

  const relic = group(scene);
  const twin = job === "assassin" || job === "hajimi";
  const cuts = Array.from({ length: twin ? 3 : 0 }, (_, j) =>
    fx(
      new T.RingGeometry(0.957, 1, 36, 1, -1.12, 2.24),
      job === "assassin" ? 0xb994ff : 0xff82cb,
      0.9,
      hero,
    ),
  );
  const ghosts = Array.from({ length: job === "assassin" ? 2 : 0 }, (_, i) => {
    const phantom = roll.clone(),
      mat = new T.MeshBasicMaterial({
        color: 0x9575ff,
        transparent: true,
        opacity: 0.18 - i * 0.06,
        depthWrite: false,
      });
    phantom.traverse((o) => {
      if (o instanceof T.Mesh) {
        o.castShadow = false;
        o.material = mat;
      } else if (o instanceof T.Sprite) o.visible = false;
    });
    hero.add(phantom);
    return phantom;
  });
  const quake = fx(
    new T.RingGeometry(0.86, 1, 60),
    job === "berserker" ? 0xff6e23 : 0x8defff,
    0.8,
    hero,
  );
  if (job === "berserker" || job === "fatfish")
    for (let j = 0; j < 14; j++) {
      const th = j * 2.4;
      rod(
        relic,
        [0.34 * cos(th), 0, 0.34 * sin(th)],
        [cos(th), 0.25 + 0.6 * abs(sin(j)), sin(th)],
        0.074,
        0,
        job === "berserker" ? 0xff8932 : 0xa7faff,
        true,
      );
    }
  const thrownPan = group(scene);
  if (job === "fatfish") {
    const copy = sword.clone();
    copy.position.set(0, 0, -1);
    copy.rotation.set(0, 0, 0);
    thrownPan.add(copy);
    copy.traverse((o) => {
      if (o instanceof T.Sprite) o.visible = false;
    });
  }
  if (job === "cleric") {
    for (const k of [-1, 1])
      for (let i = 0; i < 4; i++)
        rod(
          relic,
          [0, -0.14, 0],
          [k * (0.63 - i * 0.112), 0.41 - i * 0.18, 0],
          0.089,
          0.004,
          i % 2 ? 0xffda74 : 0xffffdd,
          true,
        );
    mesh(
      relic,
      new T.TorusGeometry(0.4, 0.017, 6, 40),
      new T.MeshBasicMaterial({ color: 0xffbd4e }),
    );
    rod(relic, [0, -0.48, 0], [0, 0.56, 0], 0.06, 0.055, 0xfff5a4, true);
    rod(relic, [-0.24, 0.13, 0], [0.24, 0.13, 0], 0.04, 0.04, 0xffffff, true);
    glow(relic, [0, 0, 0], 2, 2, 0xffc334);
  }
  if (job === "hajimi") {
    for (let j = 0; j < 5; j++)
      rod(
        relic,
        [0, 0, 0],
        [0.42 * cos((j * TAU) / 5), 0.42 * sin((j * TAU) / 5), 0],
        0.18,
        0,
        0xffe175,
        true,
      );
    for (const k of [-1, 1])
      rod(relic, [0.15 * k, 0, 0], [0, 0, -1.5], 0.11, 0, 0xff64c3, true);
    glow(relic, [0, 0, 0], 1.8, 1.8, 0xff3a9e);
  }
  pack(relic);
  const linkGeo =
    region === 6 ? new T.TorusGeometry(0.134, 0.032, 5, 10) : null;
  const linkMetal =
    region === 6 ? new T.MeshStandardMaterial({ color: 0x749aa5 }) : null;
  const wings =
    region === 4
      ? [-1, 1].map((k) => {
          const shoulder = group(chest, k * 0.83, 1.39, -0.55),
            elbow = group(shoulder, k * 0.87, 0.32, -0.12);
          rod(shoulder, [0, 0, 0], [k * 0.87, 0.32, -0.12], 0.18, 0.13, bone);
          rod(elbow, [0, 0, 0], [k * 0.86, 0.52, 0], 0.14, 0.04, accent, true);
          orb(elbow, [0, 0, 0], [0.2, 0.2, 0.2], edge);
          pack(shoulder);
          pack(elbow);
          return { shoulder, elbow, k };
        })
      : [];
  const rig = Array.from(
    { length: [0, 0, 0, 6, 10, 9, 6][region]! },
    (_, j) => {
      const g = group(
        region === 4 ? wings[j % 2]!.elbow : region === 6 ? chest : boss,
      );
      if (region === 3) {
        rod(g, [0, 0, 0], [0, 1.25, 0], 0.34, 0.08, 0x442430, false, 5);
        rod(g, [0, 0, 0.29], [0, 1.53, 0.055], 0.095, 0, 0xff7a19, true);
      } else if (region === 4) {
        rod(g, [0, 0, 0], [0, 2.47, 0], 0.25, 0.01, 0x9ccfea, false, 4);
        rod(g, [0, 0, 0.18], [0, 2.48, 0], 0.068, 0, 0xeaffff, true);
      } else if (region === 5) {
        orb(g, [0, 0, 0], [0.2, 0.2, 0.2], 0xffdf82, true);
        for (let i = 0; i < 4; i++)
          rod(
            g,
            [0, 0, 0],
            [0.48 * cos((i * PI) / 2), 0.48 * sin((i * PI) / 2), 0],
            0.104,
            0,
            0xb090ff,
            true,
          );
      } else {
        let joint = g;
        for (let i = 0; i < 7; i++) {
          joint = group(joint, 0, i ? -0.21 : 0, 0);
          mesh(joint, linkGeo!, linkMetal!).rotation.y = (i % 2) * 1.25;
        }
        rod(joint, [0, -0.14, 0], [0, -0.88, 0], 0.21, 0, 0x54ffe4, true);
        pack(joint);
      }
      pack(g);
      return g;
    },
  );
  const marks = Array.from({ length: 15 }, () => {
    const pivot = group(scene);
    const rim = fx(new T.RingGeometry(0.93, 1, 36), accent, 0.94, pivot);
    const fill = fx(new T.CircleGeometry(1, 36), 0xff4822, 0.28, pivot);
    const spire = group(pivot);
    for (let i = 0; i < 5; i++) {
      const x = cos((i * TAU) / 5),
        z = sin((i * TAU) / 5);
      if (region === 3) {
        rod(
          spire,
          [x * 0.37, 0, z * 0.37],
          [x * 0.58, 1.3 + sin(i * 4) * 0.67, z * 0.58],
          0.18,
          0.022,
          i % 2 ? 0xff5014 : 0xffb125,
          true,
        );
        orb(
          spire,
          [x * 0.57, 2 + cos(i), z * 0.57],
          [0.12, 0.15, 0.12],
          0xffb34a,
          true,
        );
      } else if (region === 5) {
        rod(
          spire,
          [x * 0.76, 0, z * 0.76],
          [x * 0.76, 3.2, z * 0.76],
          0.031,
          0.012,
          0xdcbaff,
          true,
        );
        orb(
          spire,
          [x * 0.76, 2.47, z * 0.76],
          [0.106, 0.19, 0.106],
          0xffed94,
          true,
        );
      } else if (region === 6) {
        rod(
          spire,
          [x * 0.4, 0, z * 0.4],
          [x * 0.65, 1.52, z * 0.65],
          0.21,
          0.13,
          0x1896a2,
        );
        rod(
          spire,
          [x * 0.65, 1.52, z * 0.65],
          [x * 0.32, 1.94, z * 0.32],
          0.14,
          0,
          0x85ffeb,
          true,
        );
      } else if (region === 4) {
        rod(
          spire,
          [x * 0.18, 0, z * 0.18],
          [x * 0.88, 2.57 - 0.32 * i, z * 0.88],
          0.25,
          0.005,
          i % 2 ? 0xc8f8ff : 0x5da7e0,
          i % 2 === 1,
          4,
        );
      } else
        rod(
          spire,
          [x * 0.33, 0, z * 0.33],
          [x * 0.64, 1.6 + 0.54 * cos(i * 3), z * 0.64],
          0.21,
          0,
          i % 2 ? bone : accent,
          i % 2 === 0,
          5,
        );
    }
    pack(spire);
    return { pivot, rim, fill, spire };
  });
  const shards = group(scene);
  for (let i = 0; i < 28; i++) {
    const x = cos(i * 2.4),
      z = sin(i * 2.4),
      h = sin(i * 5.7);
    rod(
      shards,
      [x * 0.25, h * 0.22, z * 0.25],
      [x * (1 + rnd()), h * 1.7, z * 1.28],
      0.031,
      0,
      i % 3 ? 0xffcc55 : 0xe4ffff,
      true,
      4,
    );
  }
  pack(shards);
  const wall = new T.RingGeometry(10.96, 11.06, 128);
  const bounds = fx(wall, accent, 0.65, scene);
  bounds.position.y = 0.016;
  let last = 0,
    slowFrames = 0,
    cap = 1512;
  const strings =
    job === "archer"
      ? [0, 1].map(() =>
          mesh(
            scene,
            new T.CylinderGeometry(0.009, 0.009, 1, 5),
            new T.MeshBasicMaterial({ color: 0xbaffec }),
          ),
        )
      : [];
  const arrow = group(scene);
  if (job === "archer") {
    rod(arrow, [0, 0, 0], [0, 0, 1], 0.017, 0.017, gold);
    rod(arrow, [0, 0, 0.93], [0, 0, 1.14], 0.079, 0, 0x89ffcf, true);
    for (const k of [-1, 1])
      rod(arrow, [0, 0, 0.19], [0, k * 0.064, 0.02], 0.031, 0.009, 0x47e9c7);
    pack(arrow);
  }

  const cache = group(scene);
  cube(cache, [0, 0.35, 0], [1.52, 0.73, 0.93], 0x492235);
  cube(cache, [0, 0.81, 0], [1.59, 0.25, 0.99], 0x834126);
  for (const y of [0.08, 0.65, 0.96])
    cube(cache, [0, y, 0], [1.64, 0.083, 1.03], gold);
  for (const k of [-1, 1]) {
    cube(cache, [0.54 * k, 0.51, 0], [0.114, 1.01, 1.04], gold);
    for (const y of [0.24, 0.81])
      orb(cache, [0.54 * k, y, 0.54], [0.04, 0.04, 0.04], edge);
    rod(cache, [0, 0.51, 0.54], [k * 0.46, 0.73, 0.54], 0.052, 0.009, gold);
  }
  cube(cache, [0, 0.61, 0.53], [0.39, 0.39, 0.09], gold).rotation.z = PI / 4;
  cube(cache, [0, 0.61, 0.59], [0.235, 0.235, 0.05], accent, true).rotation.z =
    PI / 4;
  glow(cache, [0, 0.61, 0.67], 1.04, 1.04, accent);
  pack(cache);
  const lootRing = fx(new T.RingGeometry(0.97, 1, 64), accent, 0.9, scene);
  const [, , tint, count] = finalStyles[job] ?? finalStyles.knight!;
  const finale = group(scene);
  const strokes = Array.from({ length: count }, (_, i) => {
    const pivot = group(finale);
    if (job === "archer") {
      rod(pivot, [0, 0, 0], [0, 2.35, 0], 0.047, 0.007, tint, true);
      rod(pivot, [0, 0.18, 0], [0, -0.41, 0], 0.155, 0, 0xfff9ca, true, 4);
      for (const k of [-1, 1])
        rod(pivot, [0, 1.69, 0], [k * 0.14, 2.07, 0], 0.052, 0, tint, true);
    } else if (job === "wizard" || job === "fatfish") {
      mesh(
        pivot,
        new T.TorusGeometry(1, 0.021, 5, 52),
        new T.MeshBasicMaterial({ color: tint }),
      );
      if (job === "wizard")
        for (let j = 0; j < 8; j++)
          orb(
            pivot,
            [cos((j * PI) / 4), sin((j * PI) / 4), 0],
            [0.059, 0.059, 0.059],
            0xffecba,
            true,
          );
    } else if (job === "berserker") {
      rod(pivot, [0, 0, 0], [0, 1.19, 0], 0.27, 0, 0x61292b, false, 5);
      rod(pivot, [0, 0.11, 0.22], [0, 1.49, 0], 0.115, 0, tint, true);
    } else {
      for (const k of [-1, 1]) {
        rod(pivot, [0, 0, 0], [k, 0, 0], 0.086, 0, tint, true, 5);
        rod(
          pivot,
          [0, 0, 0.062],
          [k * 0.9, 0, 0.005],
          0.038,
          0,
          0xfffee1,
          true,
          5,
        );
      }
    }
    pack(pivot);
    return pivot;
  });
  const core = glow(finale, [0, 2, 0], 3.7, 3.7, tint);
  const sparks = Array.from({ length: 24 }, (_, i) =>
    fx(new T.CircleGeometry(1, 4), i % 3 ? accent : 0xffedaa, 1, scene),
  );
  const motion = locks.map(() => ({ vx: 0, vz: 0 }));
  const silk = fabric.clone();
  silk.shininess = 23;
  silk.specular.setHex(0x5c4c70);
  silk.onBeforeCompile = (shader) => {
    shader.vertexShader =
      "varying vec3 weavePos;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nweavePos = position;",
      );
    shader.fragmentShader =
      "varying vec3 weavePos;\n" +
      shader.fragmentShader.replace(
        "#include <opaque_fragment>",
        `
      float thread=sin(weavePos.x*346.0+weavePos.y*124.0)*sin(weavePos.y*340.0);
      float fade=1.0-smoothstep(.002,.011,fwidth(weavePos.x)+fwidth(weavePos.y));
      float fold=.95+.05*cos(weavePos.x*39.+weavePos.y*2.);
      float rim=1.-abs(dot(normal,normalize(vViewPosition)));
      outgoingLight*=fold*(1.+.072*thread*fade);
      outgoingLight+=vec3(.16,.12,.18)*pow(rim,3.);
      #include <opaque_fragment>`,
      );
  };
  cape.traverse((o) => {
    if (o instanceof T.Mesh && o.material === fabric) o.material = silk;
  });
  const capeSpeed = [0, 0, 0, 0];
  let clothClock = 0;
  let brace = 0,
    speedBlend = 0,
    previousT = 0;
  function draw(
    c: CanvasRenderingContext2D,
    g: Game,
    w: number,
    h: number,
    full: boolean,
    shake: number,
    view?: { angle: number; zoom: number; expression?: number },
  ) {
    const raw = g.duel!,
      f = raw.finish;
    // Stretch the contact pose, then accelerate through the follow-through.
    const elapsed = f * 0.22 + max(0, f - 0.39) * 1.22;
    const d = f
        ? {
            ...raw,
            swing: max(0, raw.swing - elapsed),
            impact: max(0, raw.impact - elapsed),
            action: undefined,
          }
        : raw,
      b = g.actors.find((a) => a.id === d.id)!;
    const t = d.age,
      a = d.hero,
      e = d.foe,
      action = d.action;
    if (last && t > last && t - last > 0.039) {
      slowFrames++;
    } else slowFrames = max(0, slowFrames - 1);
    last = t;
    if (slowFrames > 12 && cap > 710) {
      cap = max(700, Math.floor(min(w, cap) * 0.78));
      slowFrames = 0;
    }
    const ratio = w / h,
      size = min(w, full ? cap : min(cap, 960));
    const screen = renderer.domElement;
    if (
      screen.width !== Math.floor(size) ||
      screen.height !== Math.floor(size / ratio)
    )
      renderer.setSize(size, size / ratio, false);
    const broken = (b.brokenUntil || 0) > g.clock,
      fall = ease((f - 0.31) / 0.94);
    const start = ease((t - 0.52) / 1.29),
      pan = ease((t - 2.44) / 1.66);
    const hit = action ? action.age - action.wind : -10;
    const raise = action
      ? ease(action.age / (action.wind * 0.69)) *
        (1 - ease((hit + 0.19) / 0.23))
      : 0;
    const slam = action
      ? ease((hit + 0.18) / 0.22) * (1 - ease((hit - 0.21) / 0.57))
      : 0;
    const hurt = sin(clamp(d.impact / 0.37) * PI),
      sway = d.chasing ? sin(g.clock * 7) : 0;
    const lunge = d.swing ? 1 - d.swing / (d.heavy ? 0.8 : 0.48) : 0;
    const slash = sin(lunge * PI),
      sweep = ease((lunge - 0.2) / 0.41);
    const smooth = 1 - Math.exp(-17 * max(0, t - previousT));
    previousT = t;
    brace += ((d.guard ? 1 : 0) - brace) * smooth;
    speedBlend += ((d.walking ? 1 : 0) - speedBlend) * smooth;
    const walk = sin(d.stride * 2.8) * speedBlend;
    const reverse = d.chain === 2 ? -1 : 1,
      wind = d.hold + d.strength * (d.swing ? 1 - ease(lunge / 0.43) : 0);
    chargeGlow.material.opacity = wind * 0.86 + slash * d.strength;
    parryGlow.material.opacity =
      d.deflect * 1.7 + d.blocked * 1.42 + brace * 0.085;
    for (const [i, f] of plumes.entries())
      f.rotation.x = -0.18 + 0.093 * sin(t * 5 - i * 0.7) + speedBlend * 0.11;
    for (const { base, tip, k, j } of branches) {
      const cast = action?.zones ? raise : 0;
      base.rotation.z =
        k * ((j - 1) * 0.51 + sin(t * 2 + j) * 0.091 + cast * 0.31);
      base.rotation.y = -k * (0.19 + 0.24 * sin(t + j) + slam * 0.98);
      tip.rotation.z = k * (0.19 + 0.29 * sin(t * 2.5 + j) - slam * 0.89);
      tip.rotation.x = cast * 0.44 - slam * 0.86;
    }

    hero.position.set(a.x, 0, a.z);
    hero.rotation.y = PI - d.yaw;
    hero.visible = t > 1.34;
    const fracture = d.brokenGuard > 0,
      parried = d.deflect > 0;
    const progress = clamp(
      1 -
        (fracture
          ? d.brokenGuard / 0.77
          : parried
            ? d.deflect / 0.65
            : d.blocked / 0.32),
    );
    ward.visible = progress < 1 && !d.roll && !d.finish;
    if (ward.visible) {
      const color = fracture ? 0xff6845 : parried ? 0xffdf71 : 0x74deff;
      const radius = fracture
        ? 0.97
        : parried
          ? 0.48 + 1.17 * (1 - (1 - progress) ** 3)
          : 0.92 + 0.38 * progress;
      for (const [i, { arc, glint, theta }] of facets.entries()) {
        const a = theta + (parried ? 0.32 * progress : 0),
          f = fracture ? progress * (0.54 + 0.19 * (i % 4)) : 0;
        arc.material.color.setHex(color);
        arc.material.opacity = (1 - progress ** 4) * 0.98;
        arc.position.set(f * cos(a), f * sin(a) - 1.74 * progress * f, 0);
        arc.rotation.set(f, 0, a + f * (i % 2 ? 2 : -2));
        arc.scale.setScalar(radius);
        glint.visible = full && parried;
        if (glint.visible) {
          const r = radius * (1 + 0.29 * sin(i * 3.1) * progress);
          glint.position.set(r * cos(a), r * sin(a), 0.12 * sin(i));
          glint.rotation.set(0, 0, a);
          glint.scale.set((i % 3 ? 0.22 : 0.49) * (1 - progress), 0.04, 1);
          glint.material.opacity = 1 - progress;
        }
      }
    }
    const tumble = sin(PI * clamp(d.roll / 0.47));
    roll.position.y =
      0.988 + 0.052 * abs(walk) - 0.283 * tumble + 0.015 * sin(t * 3);
    // Rotate about a world-horizontal axis perpendicular to the actual dodge.
    const rollAxis = vec(d.dz, 0, -d.dx).applyAxisAngle(up, -hero.rotation.y);
    roll.quaternion.setFromAxisAngle(rollAxis, (-TAU * d.roll) / 0.47);
    body.rotation.set(
      0.14 * abs(walk) + 0.27 * slash + 0.56 * tumble - 0.31 * d.wound,
      slash * (sweep * 1.9 - 0.97),
      0.19 * slash,
    );
    left.leg.rotation.x = 0.68 * walk - 0.89 * tumble;
    right.leg.rotation.x = -0.68 * walk - 0.89 * tumble;
    left.shin.rotation.x = 0.78 * max(0, -walk) + 1.47 * tumble;
    right.shin.rotation.x = 0.78 * max(0, walk) + 1.47 * tumble;
    right.arm.rotation.set(
      -0.38 + walk * 0.52 - slash * (d.heavy ? 2.18 : 1.57),
      slash * (sweep * 2.59 - 1.27),
      -0.26 - 0.63 * slash,
    );
    left.arm.rotation.set(-0.24 - 0.5 * walk - 0.66 * tumble, 0, 0.22);
    sword.rotation.set(
      0.19 + slash * 0.49,
      -0.48 + slash * (sweep * 2.67 - 1),
      0,
    );
    body.rotation.y *= reverse;
    body.rotation.y -= 0.45 * wind + 0.35 * brace;
    body.rotation.x +=
      0.21 * brace - 0.26 * wind - 0.33 * sin(PI * clamp(d.wound / 0.53));
    helm.rotation.y = -body.rotation.y * 0.54;
    left.arm.rotation.x -= brace * 1.4 + d.blocked * 0.91 + d.deflect * 0.74;
    left.arm.rotation.y -= brace * 0.91;
    right.arm.rotation.y *= reverse;
    right.arm.rotation.x -= wind * 2.1 + 0.42 * tumble;
    right.arm.rotation.z -= 0.25 * wind;
    sword.rotation.y *= reverse;
    if (d.chain === 3) {
      right.arm.rotation.x -= 0.68 * slash;
      sword.rotation.y *= 0.3;
    }
    const step = min(0.05, max(0, t - clothClock));
    clothClock = t;
    for (const [i, flap] of flaps.entries()) {
      const goal =
        (i === 0 ? 0.41 + speedBlend * 0.41 + tumble * 0.31 : 0) +
        0.075 * sin(t * 4 - i * 0.92) +
        0.084 * slash;
      const v =
        (capeSpeed[i]! + (goal - flap.rotation.x) * 145 * step) *
        Math.exp(-13 * step);
      capeSpeed[i] = v;
      flap.rotation.x += v * step;
      flap.rotation.z = 0.033 * sin(t * 3 - i * 0.81) + 0.058 * body.rotation.y;
    }
    const preview = view?.expression ?? 0;
    const mood =
      preview ||
      (d.finish
        ? 5
        : d.wound > 0.17
          ? 4
          : wind > 0.16 || slash > 0.28 || d.guard
            ? 3
            : 0);
    const cycle = (t + job.length * 0.37) % 7.8;
    const beat = Math.min(
      abs(cycle - 1.95),
      abs(cycle - 5.72),
      abs(cycle - 6.01),
    );
    const face = mood === 4 ? 4 : beat < 0.05 ? 2 : beat < 0.104 ? 1 : mood;
    if (portrait)
      portrait.offset.set((face % 2) * 0.5, (2 - Math.floor(face / 2)) / 3);
    const calm = view ? 1 : 0.34;
    helm.rotation.x =
      0.038 * sin(t * 2) * calm +
      (mood === 3 ? 0.09 : mood === 4 ? -0.12 : mood === 5 ? -0.045 : 0);
    helm.rotation.z =
      0.035 * cos(t * 1.66) * calm +
      (mood === 4 ? 0.13 : mood === 5 ? -0.095 : 0);
    if (view) helm.rotation.y += 0.12 * sin(t * 1.34);
    locks.forEach((o, i) => {
      const m = motion[i]!,
        stiff = i % 2 ? 72 : 102;
      const pitch =
        0.062 * sin(t * 3.8 + i) +
        speedBlend * 0.26 +
        0.21 * tumble -
        0.63 * helm.rotation.x;
      const sway =
        0.063 * sin(t * 2.67 + i) +
        body.rotation.y * 0.21 -
        0.76 * helm.rotation.z;
      const dt = step / 3;
      for (let j = 0; j < 3; j++) {
        m.vx = (m.vx + (pitch - o.rotation.x) * stiff * dt) * Math.exp(-9 * dt);
        m.vz = (m.vz + (sway - o.rotation.z) * stiff * dt) * Math.exp(-8 * dt);
        o.rotation.x += m.vx * dt;
        o.rotation.z += m.vz * dt;
      }
    });
    swing.visible = trail.visible = !d.ranged && lunge > 0.27 && lunge < 0.79;
    for (const [i, m] of [swing, trail].entries()) {
      m.position.set(0, 1.2 - 0.32 * sweep, 0.12);
      m.rotation.set(
        -1.26,
        0.31 - 0.77 * sweep,
        -1.97 + 1.82 * (reverse === 1 ? sweep : 1 - sweep),
      );
      m.scale.setScalar((d.heavy ? 2.51 : 2.16) * (0.87 + sweep * 0.22));
      m.material.opacity =
        (i ? 0.96 : 0.52) * sin(PI * clamp((lunge - 0.27) / 0.52));
    }
    if (job === "archer") {
      const release = d.heavy ? 0.525 : 0.417;
      const pull = max(
        wind,
        slash * (1 - ease((lunge - release + 0.17) / 0.17)),
      );
      const flight = clamp((lunge - release + 0.17) / 0.17);
      right.arm.rotation.set(-1.09 - 0.18 * pull, 0.39, -0.1);
      left.arm.rotation.set(-1.28 + 0.34 * pull, -0.8 - 0.62 * pull, 0.04);
      body.rotation.y = 0.23 + 0.32 * pull;
      if (view) {
        body.rotation.y = 0;
        right.arm.rotation.set(-0.38, -0.14, -0.37);
        left.arm.rotation.set(-0.28, 0, 0.18);
      }
      sword.quaternion.copy(right.arm.quaternion).invert();
      sword.rotateZ(view ? 0.32 : -0.23);
      const grip = sword.localToWorld(vec(0, 0, -0.27));
      const hand = left.arm.localToWorld(vec(0, -0.551, 0.182));
      const tail = grip
        .clone()
        .lerp(
          hand,
          (0.25 + 0.75 * pull) * (1 - flight) +
            0.25 * ease((lunge - 0.75) / 0.25),
        );
      strings.forEach((m, i) => {
        const tip = sword.localToWorld(vec(0, i ? 0.87 : -0.87, -0.27));
        m.position.copy(tip).lerp(tail, 0.5);
        m.scale.y = tip.distanceTo(tail);
        m.quaternion.setFromUnitVectors(up, tip.sub(tail).normalize());
        m.visible = hero.visible && !d.roll;
      });
      const end = vec(e.x, 2.42, e.z);
      arrow.visible = !view && hero.visible && !d.roll && lunge < release;
      arrow.position.copy(tail).lerp(end, flight);
      arrow.lookAt(end);
      chargeGlow.position.set(0, 0, 0.44);
    }
    if (job === "wizard") {
      const cast = clamp(wind + slash),
        u = clamp((lunge - 0.21) / 0.26);
      if (cast && !d.roll) {
        right.arm.rotation.x +=
          cast * (-1.39 - right.arm.rotation.x - 0.47 * wind);
        left.arm.rotation.x += cast * (-1.12 - left.arm.rotation.x);
        left.arm.rotation.z += cast * 0.44;
      }
      const tip = sword.localToWorld(vec(0, 0, 1.27)),
        target = vec(e.x, 2.42, e.z);
      seal.visible = hero.visible && !d.roll && cast > 0.03;
      seal.position.copy(tip);
      seal.lookAt(target);
      seal.rotateZ(t * 1.6 + u);
      seal.scale.setScalar((0.4 + 0.33 * wind + 0.4 * u) * cast);
      bolt.visible = hero.visible && !d.roll && u > 0 && u < 1;
      bolt.position.copy(tip).lerp(target, u);
      bolt.lookAt(target);
      bolt.rotateZ(t * 14);
      bolt.scale.setScalar(0.8 + 0.65 * d.strength);
    }
    const contact = d.heavy ? 0.525 : 5 / 12,
      u = clamp((lunge - (contact - 0.31)) / 0.62),
      pulse = sin(PI * u),
      to = vec(e.x, 2.1, e.z);
    const launch = vec(a.x, 1.29, a.z);
    relic.visible = quake.visible = thrownPan.visible = false;
    sword.visible = true;
    if (twin) {
      left.arm.rotation.x -= slash * 1.78;
      left.arm.rotation.y += reverse * slash * (1.43 - sweep * 2.76);
      body.rotation.z -= 0.41 * slash;
      if (!d.ranged) {
        swing.visible = trail.visible = false;
        cuts.forEach((cut, i) => {
          const v = clamp((u - (job === "assassin" ? 0.115 * i : 0)) / 0.74);
          cut.visible = v > 0 && v < 1;
          cut.material.opacity = sin(PI * v);
          cut.position.set(0, 1.48 - i * 0.18, 0.47);
          cut.rotation.set(
            -1.2,
            job === "assassin" ? (i % 2 ? -0.68 : 0.68) : 0.47,
            -1.12 + reverse * (v - 0.5) * 2.2,
          );
          cut.scale.setScalar(1.8 + 0.45 * v);
        });
      } else cuts.forEach((c) => (c.visible = false));
      ghosts.forEach((o, i) => {
        o.visible = pulse > 0.05;
        o.position.copy(roll.position);
        o.position.x += (i ? 1 : -1) * pulse * 0.76;
        o.position.z -= pulse * 0.43;
        o.children.forEach((child, j) =>
          child.rotation.copy(roll.children[j]!.rotation),
        );
      });
    }
    if (job === "cleric" || (job === "hajimi" && d.ranged)) {
      right.arm.rotation.x -= wind * 1.59;
      const flight = clamp((lunge - (contact - 0.27)) / 0.27);
      relic.visible =
        hero.visible && !d.roll && (wind > 0.02 || (flight > 0 && flight < 1));
      relic.position
        .copy(sword.localToWorld(vec(0, 0, job === "cleric" ? 1.3 : 0.69)))
        .lerp(to, flight);
      relic.lookAt(to);
      relic.rotateZ(job === "cleric" ? 0.14 * sin(t * 5) : t * 9);
      relic.scale.setScalar(0.68 + 0.48 * wind + 0.35 * d.strength);
    }
    if (job === "fatfish" && d.ranged) {
      thrownPan.visible = u > 0 && u < 1;
      sword.visible = !thrownPan.visible;
      thrownPan.position.copy(launch).lerp(to, sin(u * PI));
      thrownPan.position.y += 0.71 * pulse;
      thrownPan.rotation.set(u * TAU * 2, d.yaw, PI / 2);
    }
    if (job === "berserker" || (job === "fatfish" && !d.ranged)) {
      const v = clamp((lunge - (d.heavy ? 0.525 : 0.417)) / 0.43);
      body.rotation.x += 0.53 * slash - 0.36 * wind;
      left.arm.rotation.x -= 1.47 * wind + slash;
      if (job === "berserker") right.arm.rotation.z += 0.89 * slash;
      quake.visible = relic.visible = v > 0 && v < 1;
      quake.position.set(0, 0.07, 1.68);
      quake.scale.setScalar(0.25 + v * (d.heavy ? 2.32 : 1.6));
      quake.material.opacity = 1 - v;
      relic.position.copy(hero.localToWorld(vec(0, 0.09, 1.68)));
      relic.scale.set(0.32 + v, 1.44 * sin(PI * v), 0.32 + v);
    }
    dash.material.opacity = tumble * 0.44 + min(0.65, d.perfect * 0.81);
    const bob = 0.06 * sin(t * 2.7) + 0.094 * abs(sway),
      down = broken ? 0.8 : 0;
    boss.position.set(e.x, -5.9 * (1 - start) - fall * 0.18, e.z);
    boss.visible = f < 1.36;
    boss.scale.setScalar(1 - ease((f - 0.83) / 0.48));
    const reveal = ease((t - 1.34) / 0.64) * (1 - ease((t - 2.31) / 0.87));
    boss.rotation.y = d.face + reveal * (region === 5 ? TAU : 0.24);
    for (const { shoulder, elbow, k } of wings) {
      const beat = 0.12 * sin(3 * t) + 0.19 * raise - 0.48 * slam;
      shoulder.rotation.set(
        -0.19,
        k * (0.36 - 0.45 * raise + 0.55 * slam),
        k * beat,
      );
      elbow.rotation.set(
        0.06,
        k * (0.25 + 0.16 * sin(3 * t - 0.62) - 0.42 * slam),
        k * (0.21 * sin(3 * t - 0.53) + 0.21 * raise),
      );
    }
    rig.forEach((g, i) => {
      const k = i % 2 ? 1 : -1,
        j = Math.floor(i / 2),
        r = raise + reveal * 0.65;
      if (region === 3) {
        g.position.set(k * (0.88 + 0.39 * j), 3.22 - 0.32 * j + 0.5 * r, -0.58);
        g.rotation.set(slam * 1.43, 0, -k * (0.27 + j * 0.38 + 0.33 * r));
      } else if (region === 4) {
        g.position.set(k * (0.8 - 0.2 * j), 0.48 - 0.12 * j, 0);
        g.rotation.set(
          -0.35 + slam * 0.61,
          k * 0.17,
          -k *
            (0.87 + 0.32 * j - 0.31 * r + 0.36 * slam + 0.09 * sin(t * 3 - j)),
        );
      } else if (region === 5) {
        const th = t * 0.6 + (i * TAU) / 9 + slam * 1.2;
        g.position.set(
          cos(th) * (2.22 + 0.6 * r),
          3.56 + sin(th) * (1.39 + 0.72 * r) - slam * 0.87,
          -0.72,
        );
        g.rotation.z = th * 2;
      } else {
        let parent: O = g;
        for (let n = 0; n < 7; n++) {
          const joint = parent.children.find(
            (child) => child instanceof T.Group,
          )!;
          const drag = hit - 0.047 * n;
          const wave =
            ease((drag + 0.18) / 0.2) * (1 - ease((drag - 0.03) / 0.26));
          joint.rotation.set(
            -0.19 * wave + 0.041 * cos(t * 3 - n * 0.58 + j),
            0,
            k *
              (0.048 * sin(t * 2.8 - n * 0.54 + j) -
                0.14 * raise +
                0.16 * wave),
          );
          parent = joint;
        }
        g.position.set(k * (0.72 + 0.2 * j), 1.47 - 0.17 * j, -0.26);
        g.rotation.set(
          -1.18 * slam,
          0,
          k * (0.32 + 0.3 * j + 0.77 * r + 0.14 * sin(t * 3 + j)),
        );
      }
      g.scale.setScalar(1 - fall);
    });
    blades.forEach((blade, i) => {
      const side = i % 2 ? 1 : -1,
        j = Math.floor(i / 2),
        fan = raise + reveal * 0.64;
      blade.position.set(
        side * (1.35 + 0.39 * j + 0.49 * fan),
        3.94 - 0.68 * j + 0.12 * sin(t * 2 + j) + fan * 0.75 - slam * 0.87,
        -0.84 + slam * 1.45,
      );
      blade.rotation.set(
        0.12 + slam * 1.61,
        0,
        -side * (0.36 + j * 0.38 + 0.27 * fan),
      );
      blade.scale.setScalar((0.78 + 0.32 * fan) * (1 - fall) * (1 - down));
    });
    boss.position.y += reveal * ([4, 5].includes(region) ? 0.83 : 0);
    chest.position.set(
      0,
      1.74 + bob - 0.47 * slam - down * (1 - fall) - 0.69 * fall,
      0.46 * slam,
    );
    chest.rotation.set(
      0.11 -
        0.32 * raise -
        0.29 * reveal +
        0.91 * slam +
        down * 0.82 +
        0.96 * fall -
        0.31 * hurt -
        0.18 * d.roar,
      action?.type === "cleave" ? 0.93 * raise - 0.86 * slam : sway * 0.14,
      -0.25 * fall,
    );
    head.rotation.set(
      -0.095 + 0.072 * sin(t * 3) - 0.17 * raise + 0.16 * hurt,
      0.128 * sin(t),
      0.06 * sin(t * 2),
    );
    gems.forEach((joint, i) => {
      joint.rotation.z = (i * TAU) / 12 + t * 0.23 + raise * 0.73 + slam * 1.51;
      joint.scale.setScalar(
        (0.89 + 0.21 * raise - 0.31 * slam + 0.039 * sin(t * 3 + i)) *
          (broken ? 0.46 : 1),
      );
    });
    mantle.scale.setScalar(
      (region === 0 ? 0.84 : 0.55) + 0.21 * (d.phase - 1) + 0.08 * d.roar,
    );
    for (const { arm, hand, leg, calf, k } of limbs) {
      arm.rotation.set(
        -0.27 -
          sway * 0.37 * k -
          2.04 * raise -
          reveal * (region === 2 && k === 1 ? 0.3 : 1.79) -
          1.26 * slam -
          0.87 * d.roar -
          0.18 * sin(2.2 * t + k) +
          0.49 * hurt,
        0,
        k *
          (0.36 +
            0.31 * raise +
            0.07 * sin(t * 2) +
            0.61 * d.roar +
            0.54 * reveal),
      );
      hand.rotation.x = -0.33 - 0.25 * raise - 0.23 * slam;
      leg.rotation.x = sway * 0.6 * k - 0.65 * down - 0.23 * slam;
      calf.rotation.x = max(0, -sway * k) * 0.81 + down * 1.43 + 0.31 * slam;
    }
    // Align movement with the simulation clock, including the 280 ms rush.
    if (action && !action.zones) {
      const crouch = raise * 0.29,
        drive = slam - raise;
      switch (action.type) {
        case "rush":
          chest.rotation.x += 0.91 * raise - 0.36 * slam;
          chest.position.y -= crouch;
          head.rotation.x -= 0.46 * raise;
          break;
        case "slam":
          chest.position.y += 0.26 * raise - 0.18 * slam;
          head.rotation.x += 0.3 * raise;
          break;
        case "nova":
          chest.position.y -= crouch;
          chest.rotation.x += 0.74 * raise - 0.88 * slam;
          break;
        case "roots":
          chest.rotation.y += 0.42 * drive;
          head.rotation.y -= 0.33 * drive;
          break;
      }
      for (const { arm, hand, leg, calf, k } of limbs) {
        const lead = k === 1;
        if (action.type === "rush") {
          arm.rotation.x +=
            (lead ? 2.83 : 1.23) * raise + (lead ? 1.34 : -0.24) * slam;
          arm.rotation.z -= k * 0.48 * raise;
          leg.rotation.x -= k * 0.47 * raise;
          calf.rotation.x += 0.47 * raise;
        } else if (action.type === "cleave") {
          arm.rotation.z += k * (lead ? 0.75 : 0.08) * raise;
          arm.rotation.y += lead ? 1.32 * drive : -0.54 * drive;
          arm.rotation.x += (lead ? 0.96 : 2.11) * raise;
        } else if (action.type === "nova") {
          arm.rotation.x += 1.45 * raise + 0.68 * slam;
          arm.rotation.z += k * (1.25 * slam - 0.64 * raise);
          hand.rotation.x -= 0.64 * raise;
        } else if (action.type === "slam") {
          arm.rotation.z -= k * 0.54 * raise;
          arm.rotation.x -= 0.56 * raise;
          hand.rotation.x += 0.5 * raise;
        } else {
          arm.rotation.x += lead ? 0.6 * raise : 2.23 * raise + slam;
          arm.rotation.z += k * (lead ? 0.34 : -0.52) * raise;
        }
      }
    }
    const recoil = clamp(d.impact / 0.37);
    shards.visible = recoil > 0 && full;
    shards.position.set(e.x + sin(d.face) * 0.8, 2.28, e.z + cos(d.face) * 0.8);
    shards.scale.setScalar(
      (1 - recoil) * sqrt(recoil) * (d.heavy ? 2.85 : 1.86),
    );
    chest.rotation.z += sin(recoil * PI) * 0.14;
    if (action?.zones) {
      const charge = raise - slam;
      switch (region) {
        case 0:
          chest.rotation.x += 0.43 * slam;
          for (const { arm, k } of limbs)
            arm.rotation.y += k * (0.81 * raise - 0.62 * slam);
          break;
        case 1:
          chest.position.y -= 0.48 * raise;
          for (const { arm, k, hand } of limbs) {
            arm.rotation.y -= k * 0.69 * raise;
            hand.rotation.x -= 0.58 * raise;
          }
          break;
        case 2:
          chest.rotation.y += charge * 1.17;
          head.rotation.y -= charge * 0.84;
          break;
        case 3:
          const lift =
            ease(action.age / action.wind / 0.61) *
            (1 - ease((hit + 0.39) / 0.39));
          boss.position.y += 1.72 * lift;
          for (const { calf, leg, k } of limbs) {
            calf.rotation.x += 1.06 * lift;
            leg.rotation.x -= (0.76 + k * 0.3) * lift;
          }
          break;
        case 4:
          boss.position.y += raise * 0.83;
          mantle.rotation.z = raise * 0.13;
          break;
        case 5:
          mantle.rotation.z = TAU * ease(action.age / action.wind);
          boss.position.y += 0.57 * raise;
          chest.rotation.x -= 0.71 * slam;
          for (const { arm, k } of limbs)
            arm.rotation.y += k * (0.86 * raise - 0.7 * slam);
          break;
        case 6:
          chest.rotation.y -= 0.62 * charge;
          break;
      }
      for (const { arm, k } of limbs) {
        arm.rotation.z +=
          k * charge * [0.43, -0.56, 0.18, 0.34, 0.86, 0.57, 0.15][region]!;
        if (region === 2 || region === 6) arm.rotation.x += k * raise * 1.24;
        if (region === 0) arm.rotation.x += 0.74 * raise;
        if (region === 4 || region === 5) arm.rotation.x += 1.64 * raise;
      }
    } else mantle.rotation.z = 0;
    for (const [i, m] of marks.entries()) {
      const q = action?.zones?.[i];
      m.pivot.visible = !!q && hit < 0.51;
      if (!q) continue;
      m.pivot.position.set(q.x, 0.054, q.z);
      m.pivot.scale.set(q.radius, 1, q.radius);
      m.rim.visible = m.fill.visible = hit < 0;
      m.fill.scale.setScalar(clamp(action!.age / action!.wind));
      m.spire.visible = hit >= 0;
      m.spire.rotation.y = region === 6 ? hit * 3 : region === 5 ? -hit * 2 : 0;
      const near =
        region < 3
          ? 1
          : 0.36 +
            0.6 *
              ease((Math.hypot(q.x - a.x, q.z - a.z) - q.radius * 0.42) / 2.2);
      m.spire.scale.y = near * sin(PI * clamp(hit / 0.51));
    }
    tele.visible = !!action && !action.hit && !action.zones;
    if (action) {
      const k = action,
        round = k.type === "roots" || k.type === "slam",
        f = k.age / k.wind;
      const at = round ? k.target : k.from,
        r = k.radius;
      tele.position.set(at.x, 0.065, at.z);
      tele.rotation.y = k.angle;
      disc.visible =
        ring.visible =
        timer.visible =
          k.type !== "rush" && k.type !== "cleave";
      sector.visible = front.visible = k.type === "cleave";
      lane.visible = k.type === "rush";
      for (const m of [disc, ring, sector, front]) m.scale.setScalar(r);
      timer.scale.setScalar(r * f);
      timer.position.y = 0.014;
      const len = Math.hypot(k.target.x - k.from.x, k.target.z - k.from.z);
      lane.scale.set(r * 2, len + 0.95, 1);
      lane.position.z = len * 0.5;
      for (const m of [disc, lane, sector])
        m.material.opacity = 0.19 + 0.32 * f + 0.12 * sin(f * 21);
    }
    const source =
      d.roar || !action
        ? e
        : action.type === "roots" ||
            action.type === "slam" ||
            action.type === "rush"
          ? action.target
          : action.from;
    const reward = ease((f - 1.14) / 0.45);
    cache.visible = lootRing.visible =
      reward > 0 &&
      g.actors.some((o) => o.kind === "chest" && o.alive && o.xp === g.wave);
    if (cache.visible) {
      cache.position.set(e.x, 0.69 * sin(PI * reward), e.z);
      cache.rotation.y = -d.yaw + 0.52 * (1 - reward);
      cache.scale.setScalar(reward * 1.35);
      lootRing.position.set(e.x, 0.047, e.z);
      lootRing.scale.setScalar(1.6 * reward + 0.07 * sin(f * 9));
    }
    const life = d.finish
      ? 1 - d.finish / 0.95
      : t < intro
        ? 1 - (t - 1.25) / 0.68
        : d.burst / 0.55;
    burst.visible = shock.visible = life > 0 && life <= 1;
    burst.position.set(source.x, -0.15, source.z);
    burst.scale.set(1, sin(clamp(life) * PI), 1);
    burst.rotation.y = t * 0.7;
    shock.position.set(source.x, 0.112, source.z);
    shock.scale.setScalar(1 + 5 * (1 - clamp(life)));
    shock.material.opacity = clamp(life);
    impact.position.set(e.x, 2.37, e.z);
    impact.material.opacity = d.impact * 2.41;
    light.position.set(e.x, 2.3, e.z);
    light.intensity = 7 + 6 * raise + 80 * d.impact + 37 * d.roar;
    dust.rotation.y = t * 0.033;
    dust.position.y = sin(t * 0.33);
    const dist = Math.hypot(a.x - e.x, a.z - e.z),
      armLength =
        5.84 +
        (region === 4 ? 2.35 : region === 3 ? 0.81 : 0) +
        max(0, 1.45 - ratio) * 2.5;
    const back = vec(-sin(d.yaw), 0, cos(d.yaw)),
      across = vec(cos(d.yaw), 0, sin(d.yaw));
    const cameraEnd = vec(a.x, 2.97 + max(0, 4.2 - dist) * 0.28, a.z)
      .addScaledVector(back, armLength)
      .addScaledVector(across, 0.73);
    const target = vec(a.x, 1.54, a.z)
      .lerp(
        vec(e.x, region === 4 ? 4.55 : region === 3 ? 2.92 : 2.36, e.z),
        0.46,
      )
      .addScaledVector(across, 0.34);
    const rise = 1 - ease(t / 1.48);
    camera.position
      .set(
        4.7 * rise + 1.54 - 2.4 * reveal,
        1.26 + rise * 17 + 0.48 * reveal,
        1.95 + rise * 1.84,
      )
      .lerp(cameraEnd, pan);
    target.lerp(vec(e.x, 2.82 - 1.5 * rise + 0.61 * reveal, e.z), 1 - pan);
    if (d.finish) {
      const focus = ease(f / 0.32),
        orbit = sin(PI * clamp(f / 1.42));
      const aim = vec(e.x, 2.08 - 1.31 * fall, e.z);
      const eye = aim
        .clone()
        .addScaledVector(back, 6.3 - 2.44 * reward)
        .addScaledVector(
          across,
          (d.executed && job === "assassin" ? -1 : 1) * (3.1 * orbit + 1.45),
        );
      eye.y += 0.91 + 0.44 * reward;
      if (d.executed) {
        eye.y +=
          orbit *
          (job === "berserker"
            ? 1.62
            : job === "archer"
              ? 1.14
              : job === "wizard"
                ? -0.68
                : 0.12);
        aim.y +=
          orbit * (job === "fatfish" ? 0.82 : job === "archer" ? 0.54 : 0);
      }
      camera.position.lerp(eye, focus);
      target.lerp(aim, focus);
      hero.visible = dist < 5.4 || focus < 0.96;
      if (f > 1.28) hero.visible = false;
    }
    if (shake) {
      camera.position.y += shake * 0.079 * sin(t * 119);
      camera.position.x += shake * 0.069 * cos(t * 84);
    }
    sky.position.copy(camera.position);
    camera.aspect = ratio;
    camera.fov = 50 + 4 * tumble + max(0, 1.45 - ratio) * 19 + 3 * raise;
    camera.updateProjectionMatrix();
    if (full) {
      const kick = clamp(d.impact / 0.37);
      camera.fov -= wind * 4 + 5 * d.deflect + kick * (d.heavy ? 4 : 1.6);
      camera.updateProjectionMatrix();
      target.y += 0.12 * wind;
    }
    camera.lookAt(target);
    finale.visible = !!d.executed && f > 0 && f < 0.93;
    if (finale.visible) {
      const phase = clamp(f / 0.91),
        lift = sin(PI * phase),
        strike = ease((f - 0.17) / 0.29),
        snap = sin(PI * strike);
      finale.position.set(e.x, 0, e.z);
      finale.rotation.y = -d.yaw;
      core.material.opacity = full ? 0.83 * snap : 0.29 * snap;
      core.position.y = job === "berserker" || job === "fatfish" ? 0.39 : 1.95;
      swing.visible = trail.visible = false;
      if (job === "knight") {
        body.rotation.y += lift * (1.32 - 2.4 * strike);
        right.arm.rotation.x -= lift * (1.6 - strike);
        left.arm.rotation.x -= 0.72 * lift;
      } else if (job === "archer") {
        arrow.visible = false;
        hero.rotation.x -= lift * 0.19;
        left.arm.rotation.z += lift * 0.9;
      } else if (job === "cleric" || job === "wizard") {
        right.arm.rotation.x -= lift * (job === "cleric" ? 2.31 : 1.47);
        left.arm.rotation.z += lift * 1.24;
        hero.position.y += lift * 0.44;
        body.rotation.y -= 0.44 * lift;
      } else if (job === "assassin" || job === "hajimi") {
        const cat = job === "hajimi";
        hero.position.addScaledVector(
          across,
          (cat ? 0.74 : 1.56) * sin(phase * TAU) * lift,
        );
        hero.position.y += cat ? lift * 0.98 : 0;
        body.rotation.y += cat
          ? ease(phase) * TAU
          : sin(phase * TAU * 2) * lift;
        left.arm.rotation.x -= lift * 1.45;
        right.arm.rotation.z -= 0.71 * lift;
        cuts.forEach((c) => (c.visible = false));
      } else if (job === "berserker") {
        hero.position.y += sin(PI * clamp(f / 0.44)) * 0.76;
        body.rotation.x += lift * (strike * 1.24 - 0.61);
        right.arm.rotation.x -= lift * (2.24 - 2.12 * strike);
        left.arm.rotation.x -= lift * 1.66;
      } else if (job === "fatfish") {
        sword.visible = false;
        thrownPan.visible = true;
        const toss = ease(f / 0.44),
          ret = ease((f - 0.48) / 0.43);
        thrownPan.position
          .copy(sword.localToWorld(vec(0, 0, 1)))
          .lerp(vec(e.x, 1.94, e.z), toss * (1 - ret));
        thrownPan.position.y += 2.74 * sin(PI * toss) + 1.23 * sin(PI * ret);
        thrownPan.rotation.set(toss * TAU, -d.yaw, (toss * (1 - ret) * PI) / 2);
        thrownPan.scale.setScalar(1 + 1.98 * toss * (1 - ret));
        left.arm.rotation.z += lift;
        right.arm.rotation.x -= lift;
      }
      strokes.forEach((o, i) => {
        const side = i % 2 ? 1 : -1,
          theta = (i * TAU) / count;
        const delay =
          job === "archer"
            ? i * 0.048
            : job === "assassin"
              ? i * 0.083
              : job === "hajimi"
                ? Math.floor(i / 3) * 0.21
                : job === "berserker"
                  ? 0.32
                  : job === "fatfish"
                    ? 0.31 + i * 0.065
                    : job === "wizard"
                      ? 0
                      : i * 0.14;
        const v = clamp(
            ((f - delay) / (0.91 - delay)) *
              (job === "archer" || job === "assassin" ? 1.34 : 1),
          ),
          p = sin(PI * v);
        o.visible = p > 0.01;
        if (!o.visible) return;
        if (job === "archer") {
          o.position.set(
            (i - 3) * 0.53 + 0.89 * (1 - v),
            4.8 - 4.52 * ease(v),
            0.92 + 0.28 * cos(i),
          );
          o.rotation.z = -0.24;
          o.scale.setScalar(min(1, p * 3));
        } else if (job === "wizard") {
          o.position.set(0, 2, 0);
          o.rotation.set(i * 1.06 + f * 2, f * 2.9 + i, theta);
          o.scale.setScalar((2.22 + 0.22 * i) * sin(PI * ease(v)));
        } else if (job === "berserker") {
          o.position.set(cos(theta) * p * 2, 0.03, sin(theta) * p * 2);
          o.rotation.set(0.42, 0, -0.51 * cos(theta));
          o.scale.setScalar(p * (1 + 0.42 * cos(i * 4)));
        } else if (job === "fatfish") {
          o.position.set(0, 0.08 + i * 0.26, 0);
          o.rotation.x = PI / 2;
          o.scale.setScalar(3.2 * v * (1 - ease((v - 0.8) / 0.2)));
        } else {
          const cat = job === "hajimi",
            holy = job === "cleric";
          o.position.set(
            0,
            holy
              ? i
                ? 2.55
                : 2
              : cat
                ? 1.56 + (i % 3) * 0.45
                : 1.97 + side * 0.16,
            1.19,
          );
          o.rotation.z = holy
            ? i
              ? 0
              : PI / 2
            : cat
              ? i < 3
                ? 0.72
                : -0.72
              : job === "knight"
                ? i
                  ? -0.73
                  : 0.73
                : side * (0.34 + 0.24 * i);
          o.scale.set(
            (holy ? (i ? 1.91 : 2.94) : 2.68) * min(1, p * 2),
            p * (holy ? 2.45 : 1),
            p,
          );
        }
      });
    } else if (d.executed) {
      thrownPan.visible = false;
      thrownPan.scale.setScalar(1);
    }
    sparks.forEach((m, i) => {
      const v = clamp((f - 0.63 - (i % 6) * 0.054) / 1.15);
      m.visible = v > 0 && v < 1 && (full || i % 3 === 0);
      if (!m.visible) return;
      const r = 0.28 + sin(v * PI) * (1.3 + (i % 4) * 0.42),
        angle = i * 2.4 + v * 2;
      m.position.set(
        e.x + r * cos(angle),
        1.65 - v + sin(PI * v) * (1 + (i % 5) * 0.35),
        e.z + r * sin(angle),
      );
      m.quaternion.copy(camera.quaternion);
      m.rotateZ(angle);
      m.scale.set(0.078, 0.202, 1);
      m.material.opacity = sin(PI * v);
    });
    if (full) camera.rotateZ(0.021 * slash * reverse + 0.032 * d.deflect);
    gripRoots[1]!.quaternion.copy(sword.quaternion);
    for (const { joint, k, i } of fingerJoints) {
      const free =
        k === 1 && !["knight", "cleric", "assassin", "hajimi"].includes(job);
      const release = k === -1 && job === "fatfish" && !sword.visible;
      joint.rotation.z =
        k *
        (release
          ? 1.18
          : free
            ? 0.51 + 0.13 * sin(t * 2 + i * 0.4) - 0.44 * slash
            : 0.045 * sin(t * 2 + i) * (0.8 - slash));
    }
    if (renderer.getContext().isContextLost())
      throw new Error("Lost WebGL context");
    if (view) {
      boss.visible = false;
      hero.visible = true;
      const hat = job === "wizard" || job === "cleric" || job === "assassin";
      const h = 1.139 + view.zoom * (hat ? 0.76 : 0.64),
        r =
          (4.05 - view.zoom * (hat ? 1.92 : 2.28)) *
          max(1, 1.13 / camera.aspect);
      camera.fov = 40;
      camera.updateProjectionMatrix();
      camera.position.set(
        a.x + r * sin(view.angle),
        h + 0.09,
        a.z - r * cos(view.angle),
      );
      camera.lookAt(a.x, h, a.z);
      if (view.zoom === 2) {
        const center = gripRoots[1]!.getWorldPosition(vec());
        const orbit = view.angle + 2.06,
          radius = 0.82 * max(1, 1.17 / camera.aspect);
        camera.position
          .copy(center)
          .add(vec(radius * sin(orbit), -0.245, -radius * cos(orbit)));
        camera.lookAt(center);
      }
    }
    renderer.render(scene, camera);
    c.save();
    c.imageSmoothingEnabled = true;
    c.drawImage(screen, 0, 0, w, h);
    if (!view) hud(c, w, h, g, d, broken);
    c.restore();
  }
  function dispose() {
    const materials = new Set<T.Material>(),
      geos = new Set<T.BufferGeometry>();
    scene.traverse((o) => {
      if (
        o instanceof T.Mesh ||
        o instanceof T.Sprite ||
        o instanceof T.Points
      ) {
        materials.add(o.material);
        geos.add(o.geometry);
      }
    });
    for (const m of materials) m.dispose();
    for (const geo of geos) geo.dispose();
    portrait?.dispose();
    halo.dispose();
    floorTex.dispose();
    keyLight.shadow.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
  }
  return { draw, dispose, region, job };
}
function hud(
  c: CanvasRenderingContext2D,
  w: number,
  h: number,
  g: Game,
  d: Duel,
  broken: boolean,
) {
  const zh = g.lang === "zh",
    t = d.age,
    p = player(g),
    b = g.actors.find((a) => a.id === d.id)!,
    area = regions[d.region]!;
  let sc = min(w / 1060, h / 615);
  c.scale(sc, sc);
  w /= sc;
  h /= sc;
  const cx = w / 2,
    cy = h / 2;
  const label = (
    msg: string,
    x: number,
    y: number,
    size: number,
    col = "#fff4cf",
    align: CanvasTextAlign = "center",
  ) => {
    c.font = "bold " + size + "px Georgia,'Noto Serif CJK SC',serif";
    c.textAlign = align;
    c.fillStyle = col;
    c.shadowColor = "#000";
    c.shadowBlur = 5;
    c.fillText(msg, x, y);
    c.shadowBlur = 0;
  };
  const bar = (
    x: number,
    y: number,
    len: number,
    frac: number,
    color: string,
    height: number,
  ) => {
    c.fillStyle = "#17151ee6";
    c.fillRect(x - 2, y - 2, len + 4, height + 4);
    c.fillStyle = color;
    c.fillRect(x, y, len * clamp(frac), height);
    c.fillStyle = "#fff2b64f";
    c.fillRect(x, y, len * clamp(frac), 2);
  };
  const edge = c.createRadialGradient(
    cx,
    cy,
    h * 0.26,
    cx,
    cy,
    Math.hypot(cx, cy),
  );
  edge.addColorStop(0, "#00000000");
  edge.addColorStop(1, d.wound > 0 ? "#cf0017dc" : "#050912a8");
  c.fillStyle = edge;
  c.fillRect(0, 0, w, h);
  const name = area[zh ? 2 : 3];
  if (t < intro || d.finish) {
    const f = d.finish || t;
    const k = d.finish ? ease(f / 0.65) : 1 - ease((t - 3.59) / 0.51);
    c.fillStyle = "#04070c";
    c.fillRect(0, 0, w, 56 * k);
    c.fillRect(0, h - 56 * k, w, 56 * k);
    c.globalAlpha = d.finish
      ? ease((f - 0.67) / 0.37)
      : ease((t - 0.71) / 0.5) * k;
    const y = d.finish ? h * 0.26 : h * 0.74;
    const strip = c.createLinearGradient(cx - 334, 0, cx + 334, 0);
    strip.addColorStop(0, "#06101000");
    strip.addColorStop(0.5, "#041119d9");
    strip.addColorStop(1, "#06101000");
    c.fillStyle = strip;
    c.fillRect(cx - 334, y - 85, 668, 127);
    label(
      d.finish
        ? d.executed
          ? zh
            ? (finalStyles[p.classId]?.[0] ?? "破防处决")
            : (finalStyles[p.classId]?.[1] ?? "EXECUTION")
          : zh
            ? "守护者陨落"
            : "GUARDIAN SLAIN"
        : name,
      cx,
      y,
      45,
    );
    label(
      d.finish
        ? name
        : area[zh ? 0 : 1] +
            "    ·    " +
            (zh ? "第 " + g.wave + " 波" : "WAVE " + g.wave),
      cx,
      y - 51,
      19,
      "#e8ca8e",
    );
    c.fillStyle = "#e8c277";
    c.fillRect(cx - 161, y + 19, 322, 1);
    c.globalAlpha = d.finish ? ease((f - 2) / 0.55) : 1 - ease(t / 0.44);
    c.fillStyle = "#01070c";
    c.fillRect(0, 0, w, h);
    c.globalAlpha = 1;
    if (!d.finish) label(zh ? "E  跳过" : "E   SKIP", w - 72, h - 20, 15);
    return;
  }
  label(zh ? "生命" : "HP", 29, 39, 15, "#ffefcd", "left");
  bar(78, 28, 201, p.hp / p.maxHp, "#d74637", 12);
  label(Math.ceil(p.hp) + " / " + p.maxHp, 290, 39, 15, "#ffe6c5", "left");
  label(zh ? "体力" : "SP", 29, 63, 15, "#fff3ce", "left");
  bar(78, 54, 164, p.stamina / p.maxStamina, "#7ed886", 8);
  const total = 588;
  label(name + "    " + ["", "Ⅰ", "Ⅱ", "Ⅲ"][d.phase], cx, h - 81, 23);
  bar(cx - total / 2, h - 69, total, b.hp / b.maxHp, "#bf3831", 12);
  bar(
    cx - total / 2,
    h - 53,
    total,
    broken ? ((b.brokenUntil || 0) - g.clock) / 1.8 : (b.pressure || 0) / 100,
    broken ? "#ffbd4a" : "#7eeee8",
    4,
  );
  label(
    zh
      ? "WASD 移动    J 连击    长按 K 蓄力    L 格挡 / 弹反    空格 翻滚    Esc 暂停"
      : "WASD  Move      J  Strike      K  Heavy      Space  Roll      Esc  Pause",
    cx,
    h - 15,
    15,
    "#f4e3c2",
  );
  if (d.hold)
    bar(cx - 85, h - 122, 170, d.hold, d.hold >= 1 ? "#ffe27a" : "#69e4ff", 7);
  const remaining = max(0, (g.counterUntil ?? 0) - g.clock);
  const prompt = d.brokenGuard
    ? (["架势崩溃", "GUARD BROKEN", "#ff9570", d.brokenGuard / 0.77] as const)
    : remaining
      ? ([
          d.guard ? "松开 L · J 反击" : d.roll ? "翻滚中 · 准备反击" : "J 反击",
          d.guard
            ? "Release L · J Counter"
            : d.roll
              ? "Roll · Prepare"
              : "J Counter",
          "#ffe18d",
          remaining / 1.4,
        ] as const)
      : d.blocked
        ? ([
            "格挡 · 体力 −3",
            "BLOCK · SP −3",
            "#8ae5ff",
            d.blocked / 0.32,
          ] as const)
        : null;
  if (prompt) {
    const [cn, en, tint, value] = prompt;
    const seconds =
      remaining && !d.brokenGuard
        ? "   " + (Math.ceil(remaining * 10) / 10).toFixed(1) + "s"
        : "";
    const grad = c.createLinearGradient(cx - 160, 0, cx + 160, 0);
    for (const x of [0, 0.18, 0.82, 1])
      grad.addColorStop(x, x === 0 || x === 1 ? "#07122200" : "#071222e8");
    c.fillStyle = grad;
    c.fillRect(cx - 160, 19, 320, 54);
    label((zh ? cn : en) + seconds, cx, 49, 19, tint);
    bar(cx - 107, 60, 214, value, tint, 4);
  }
  const callout = d.deflect
    ? zh
      ? "精准弹反"
      : "PARRY"
    : d.perfect
      ? zh
        ? "完美闪避"
        : "PERFECT DODGE"
      : d.guard && !prompt
        ? zh
          ? "防御中"
          : "GUARD"
        : d.hold >= 1
          ? zh
            ? "蓄力完成"
            : "CHARGED"
          : d.chain && d.chainEnd > g.clock
            ? d.chain + (zh ? " 段" : " HIT")
            : "";
  if (callout) label(callout, cx, h - 139, 21, "#ffe49a");
  if (d.impact)
    label(
      "−" + d.lastDamage,
      cx + 116,
      cy - 40 - (0.37 - d.impact) * 146,
      31,
      "#ffe18d",
    );
  if ((g.charge ?? 0) >= 100 || g.awake) {
    label(
      g.awake ? (zh ? "觉醒中" : "Awakened") : zh ? "F   觉醒" : "F   Awaken",
      29,
      92,
      17,
      "#ffd488",
      "left",
    );
  }
  const action = d.action;
  let info =
    broken && b.hp <= b.maxHp * 0.08
      ? zh
        ? "J  命中处决"
        : "J  Execute"
      : broken
        ? zh
          ? "破防   ·   伤害 +35%"
          : "BREAK   +35%"
        : d.roar
          ? zh
            ? "阶段转换"
            : "PHASE SHIFT"
          : action && !action.hit
            ? (action.zones ? specials[d.region]! : attacks[action.type])[
                zh ? 0 : 1
              ]
            : d.tired
              ? zh
                ? "体力不足"
                : "Exhausted"
              : "";
  if (info) {
    label(info, w - 138, 51, 24, broken ? "#ffe382" : "#fff1c7");
    if (action && !action.hit)
      bar(w - 227, 65, 178, action.age / action.wind, "#ff8754", 5);
  }
  if ((b.riposteUntil || 0) > g.clock && !broken)
    label(
      (zh ? "再次反击可破防  " : "Counter to break  ") +
        ((b.riposteUntil || 0) - g.clock).toFixed(1) +
        "s",
      cx,
      h - 115,
      16,
      "#b9ffff",
    );
}
