import { strokes } from "./impact.js";
import { arsenal, wield, landmarks, sway } from "./models.js";
import atlas from "./materials.webp?inline";
import {
  physical,
  trapPose,
  radius,
  CAGE,
  bolts,
  boltHeight,
} from "./hazards.js";
import { warning } from "./combat.js";
import { rig, pose } from "./creatures.js";
import stoneUrl from "./masonry.webp?inline";
import * as T from "three";
import { point, dist, dirs } from "./labyrinth.js";
const PI = Math.PI;
const cube = new T.BoxGeometry(),
  basalt = new T.CylinderGeometry(0.5, 0.53, 1, 6),
  disc = new T.CylinderGeometry(0.5, 0.5, 1, 48),
  gem = new T.OctahedronGeometry(),
  cone = new T.ConeGeometry(0.5, 1, 7),
  hoop = new T.TorusGeometry(1, 0.034, 5, 36),
  orb = new T.IcosahedronGeometry(0.5, 1);
const wind = { value: 0 };
const mats = new Map();
function texture(kind) {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d");
  if (kind === "glow") {
    let a = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    a.addColorStop(0, "#ffffffff");
    a.addColorStop(0.21, "#ffffff60");
    a.addColorStop(1, "#ffffff00");
    g.fillStyle = a;
    g.fillRect(0, 0, 128, 128);
  } else {
    const gray = (b) => "rgb(" + [b, b, b].join(",") + ")";
    g.fillStyle = "#424244";
    g.fillRect(0, 0, 128, 128);
    const brick = kind === "stone",
      h = brick ? 16 : 32;
    for (let j = 0; j < 128; j += h)
      for (let i = (j / h) % 2 && brick ? -16 : 0; i < 128; i += 32) {
        const b = 152 + Math.random() * 90;
        g.fillStyle = gray(b);
        g.fillRect(i, j, 31, h - 1);
        g.fillStyle = gray(b + 22);
        g.fillRect(i, j, 30, 1);
        for (let k = 0; k < 170; k++) {
          g.fillStyle = gray(b + Math.random() * 55 - 45);
          g.fillRect(
            (i + Math.random() * 29) | 0,
            (j + Math.random() * (h - 2)) | 0,
            (1 + Math.random() * 2) | 0,
            1,
          );
        }
      }
  }
  const t = new T.CanvasTexture(c);
  t.magFilter = T.NearestFilter;
  t.colorSpace = T.SRGBColorSpace;
  return t;
}
const tex = {
  stone: texture("stone"),
  tile: texture("tile"),
  glow: texture("glow"),
};
if (typeof Image !== "undefined") {
  const source = new Image();
  const surfaces = ["slab", "wood", "grass", "road"];
  for (const key of surfaces) {
    const map = new T.Texture();
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = 4;
    tex[key] = map;
  }
  source.onload = () =>
    surfaces.forEach((key, i) => {
      const c = document.createElement("canvas");
      c.width = c.height = 512;
      const w = source.width / 2;
      c.getContext("2d").drawImage(
        source,
        (i % 2) * w + 2,
        Math.floor(i / 2) * w + 2,
        w - 4,
        w - 4,
        0,
        0,
        512,
        512,
      );
      tex[key].image = c;
      tex[key].needsUpdate = true;
    });
  source.src = atlas;
  const image = new Image();
  image.onload = () => {
    tex.stone.image = image;
    tex.stone.needsUpdate = true;
  };
  image.src = stoneUrl;
}
function mat(color, style) {
  let key = color + ":" + style;
  if (!mats.has(key))
    mats.set(
      key,
      style === "lit" || style === "ghost"
        ? new T.MeshBasicMaterial({
            color,
            depthTest: style !== "ghost",
            transparent: style === "ghost",
            depthWrite: style !== "ghost",
          })
        : ["stone", "slab", "wood", "road", "grass"].includes(style)
          ? new T.MeshPhongMaterial({
              color,
              map: tex[style] || null,
              bumpMap: tex[style] || null,
              bumpScale: style === "grass" ? 0.028 : 0.084,
              specular: style === "grass" ? 0x060807 : 0x28242a,
              shininess: 16,
            })
          : new T.MeshLambertMaterial({
              color,
              map: tex[style] || null,
              flatShading: true,
            }),
    );
  return mats.get(key);
}
function add(parent, obj, x = 0, y = 0, z = 0) {
  parent.add(obj);
  obj.position.set(x, y, z);
  return obj;
}
function shape(parent, geometry, color, x, y, z, w, h, d, style) {
  let m = add(parent, new T.Mesh(geometry, mat(color, style)), x, y, z);
  m.scale.set(w, h, d);
  if (style === "ghost") m.renderOrder = 5;
  return m;
}
function box(p, ...args) {
  return shape(p, cube, ...args);
}
function glow(p, x, y, z, color, s) {
  const key = "glow" + color;
  if (!mats.has(key))
    mats.set(
      key,
      new T.SpriteMaterial({
        map: tex.glow,
        color,
        blending: T.AdditiveBlending,
        depthWrite: false,
        opacity: 0.72,
      }),
    );
  const sprite = add(p, new T.Sprite(mats.get(key)), x, y, z);
  sprite.scale.setScalar(s);
  return sprite;
}
function ring(p, x, y, z, size, color, style = "lit") {
  let o = shape(p, hoop, color, x, y, z, size, size, size, style);
  o.rotation.x = PI / 2;
  return o;
}
function group(...a) {
  return add(a[0], new T.Group(), ...a.slice(1));
}
function shadow(g, w, d) {
  const key = "shade-contact";
  if (!mats.has(key))
    mats.set(
      key,
      new T.MeshBasicMaterial({
        color: 0x03030a,
        transparent: true,
        opacity: 0.55,
        depthWrite: false,
        map: tex.glow,
      }),
    );
  const mesh = add(g, new T.Mesh(cube, mats.get(key)), 0, 0.019, 0);
  mesh.scale.set(w, 0.008, d);
}
function stall(scene, o) {
  const root = group(scene, o.x, 0, o.z),
    wood = 0x5f3624,
    gold = 0xdca957,
    ink = 0x271c26;
  if (o.kind === "relic") {
    shadow(root, 2.9, 2);
    box(root, wood, 0, 0.36, 0, 1.52, 0.7, 0.92);
    box(root, 0x714121, 0, 0.82, 0, 1.59, 0.24, 0.97);
    for (let x of [-0.58, 0.58]) box(root, gold, x, 0.48, 0, 0.105, 0.98, 1.01);
    for (let y of [0.1, 0.69]) box(root, gold, 0, y, 0, 1.62, 0.07, 1.02);
    shape(root, gem, o.color, 0, 0.66, 0.55, 0.13, 0.19, 0.07, "lit");
    shape(root, orb, 0x267074, 0, 1.45, 0, 0.52, 0.57, 0.52);
    for (let y of [1.22, 1.57, 1.78]) ring(root, 0, y, 0, 0.175, gold);
    shape(root, cone, gold, 0, 1.7, 0, 0.23, 0.27, 0.23).rotation.x = PI;
    glow(root, 0, 1.51, 0.17, o.color, 1.9);
    o.mesh = root;
    return;
  }
  root.rotation.y = -0.17;
  shadow(root, 6, 4);
  const cloth = o.color;
  for (let s of [-1, 1]) {
    box(root, wood, s * 1.51, 1.39, 0, 0.16, 2.78, 0.16);
    box(root, gold, s * 1.51, 2.23, 0, 0.23, 0.11, 0.23);
    box(root, gold, s * 1.51, 0.21, 0, 0.26, 0.16, 0.26);
    box(root, ink, s * 1.34, 2.19, 0.64, 0.032, 0.51, 0.032);
    box(root, 0xffc369, s * 1.34, 1.91, 0.64, 0.21, 0.37, 0.21, "lit");
    glow(root, s * 1.34, 1.91, 0.68, 0xff9328, 1.25);
  }
  for (let i = -4; i <= 4; i++) {
    const color = i % 2 ? cloth : 0xf0d8aa;
    box(root, color, i * 0.4, 2.74, 0, 0.401, 0.13, 2.35).rotation.x = 0.24;
    shape(root, cone, color, i * 0.4, 2.35, 1.11, 0.47, 0.31, 0.13).rotation.x =
      PI;
  }
  box(root, wood, 0, 0.51, 0.28, 3.13, 0.99, 0.58);
  box(root, ink, 0, 1, 0.28, 3.25, 0.1, 0.79);
  box(root, cloth, 0, 0.58, 0.61, 1.11, 0.88, 0.06);
  shape(root, gem, gold, 0, 0.59, 0.66, 0.27, 0.33, 0.03, "lit");
  for (let y of [0.12, 0.92]) box(root, gold, 0, y, 0.63, 3.14, 0.047, 0.044);
  for (let s of [-1, 1]) {
    box(root, 0xc3daf0, s * 0.87, 1.61, 0.15, 0.116, 1.05, 0.067).rotation.z =
      -s * 0.27;
    box(root, gold, s * 0.76, 1.24, 0.15, 0.49, 0.075, 0.13);
    box(root, ink, s * 0.712, 1.125, 0.15, 0.071, 0.261, 0.08);
  }
  for (let i = 0; i < 3; i++) {
    const x = -1 + i * 0.17,
      h = 0.23 + i * 0.055;
    box(root, 0xf4deb3, x, 1.05 + h / 2, 0.42, 0.1, h, 0.1);
    shape(root, gem, 0xffad44, x, 1.12 + h, 0.42, 0.036, 0.08, 0.036, "lit");
  }
}
export function monster(scene, e) {
  const root = rig(e);
  shadow(root, e.type === 2 ? 3.65 : 2.7, 2);
  scene.add(root);
}
// The empty square. Every static house detail shares the level's instance batches.
function bellfall(scene, place, f) {
  const ash = 0x3e2829,
    gold = 0xd8a164,
    wood = 0xc4aca2,
    slate = 0x717686;
  const beam = (x, y, z, w, h, d, col = ash, angle = 0, lean = 0) =>
    place(cube, col, x, y, z, w, h, d, null, angle, lean);
  const plank = (x, y, z, w, h, d) =>
    place(cube, wood, x, y, z, w, h, d, "wood");
  const luminous = (x, y, z, w, h, d) =>
    place(cube, 0xffc16e, x, y, z, w, h, d, "lit");
  function lamp(x, z, y) {
    beam(x, y, z, 0.38, 0.69, 0.38);
    luminous(x, y, z, 0.39, 0.44, 0.39);
    for (const sx of [-1, 1])
      for (const sz of [-1, 1])
        beam(x + sx * 0.18, y, z + sz * 0.18, 0.045, 0.58, 0.045);
    glow(scene, x, y, z, 0xffa334, 2.33);
  }
  for (const { x, z, open } of f.houses) {
    const s = x < 24 ? 1 : -1,
      front = x + s * 4;
    if (open) {
      plank(x, 2.05, z + 2, 8, 4.1, 4);
      plank(x - 3.95, 2, z - 2, 0.12, 4, 4);
      plank(x, 2, z - 3.95, 8, 4, 0.12);
      plank(x, 3.61, z - 2, 8, 0.22, 4);
      for (const q of [-1, 1])
        beam(front, 1.73, z - 2 + q * 1.92, 0.33, 3.6, 0.23);
      for (let j = 0; j < 4; j++)
        beam(x - 3.7 + j * 2, 3.35, z - 2, 0.19, 0.31, 4);
      for (let j = 0; j < 4; j++)
        plank(12.7 + j * 1.42, 0.008, 36, 1.43, 0.013, 3.95);
      lamp(18.25, 37.55, 2.45);
      add(scene, new T.PointLight(0xffaa58, 19, 7), 16.8, 2.21, 36.8);
    } else {
      plank(x, 2, z, 8, 4, 8);
      plank(front + s * 0.035, 1.24, z, 0.14, 2.48, 1.55);
      for (let i of [-1, 1])
        beam(front + 0.13 * s, 1.33, z + i * 0.81, 0.22, 2.66, 0.14);
      for (let y of [0.42, 1.93, 2.53])
        beam(front + 0.13 * s, y, z, 0.18, 0.13, 1.67);
      place(orb, gold, front + 0.27 * s, 1.12, z + 0.57, 0.14, 0.14, 0.14);
    }
    place(cube, 0xcbb7a8, x, 5.33, z, 8, 2.75, 8, "stone");
    for (let y of [3.86, 6.7]) beam(x, y, z, 8.45, 0.25, 8.45);
    for (let side of [-1, 1]) {
      for (let dz of [-3.92, -1.08, 1.08, 3.92]) {
        const X = x + side * 4.01;
        beam(X, 5.25, z + dz, 0.24, 3.05, 0.22);
        if (side < 0 || !open || dz >= 0 || dz === -3.92)
          beam(X, 1.91, z + dz, 0.24, 3.82, 0.22);
      }
      for (let q of [-1, 1]) {
        const X = x + side * 4.08,
          Z = z + q * 2.47;
        for (let y of [1.99, 5.34]) {
          if (side > 0 && open && y < 3 && q < 0) continue;
          beam(X, y, Z, 0.22, 1.68, 1.53, 0x201e2c);
          if ((Math.round(z) + q + side) % 5 === 0 || (open && q > 0))
            luminous(X + side * 0.12, y, Z, 0.04, 1.38, 1.22);
          for (let a of [-1, 0, 1]) {
            beam(X + side * 0.15, y, Z + a * 0.55, 0.11, 1.5, 0.079);
            beam(X + side * 0.15, y + a * 0.69, Z, 0.14, 0.082, 1.48);
          }
          beam(X + side * 0.19, y - 0.81, Z, 0.44, 0.09, 1.74, 0x735245);
        }
      }
      for (let i = 0; i < 12; i++)
        place(
          cube,
          slate,
          x + side * (i + 0.5) * 0.38,
          9.8 - i * 0.27,
          z,
          0.54,
          0.21,
          8.98,
          "slab",
          0,
          -side * 0.59,
        );
      for (let j = 0; j < 10; j++)
        plank(
          x,
          6.77 + j * 0.31,
          z + side * 3.92,
          Math.max(0.21, 8 - j * 0.83),
          0.32,
          0.17,
        );
      beam(
        x + side * 2.1,
        8.25,
        z + 4.11,
        5.39,
        0.19,
        0.19,
        ash,
        0,
        -side * 0.64,
      );
      beam(x, 8.14, z + side * 4.06, 0.23, 3.23, 0.23);
      beam(x, 2.16, z + side * 4.05, 8, 0.125, 0.13);
    }
    place(cube, 0xc6b8b4, x + 2, 9, z + 0.67, 1, 3.71, 0.91, "stone");
    beam(x + 2, 10.91, z + 0.67, 1.21, 0.27, 1.06);
  }
  for (let i = 0; i < 12; i++) {
    for (const s of [1, -1]) {
      const u = 4 * i + 2,
        v = 24 + s * 22;
      place(cube, 0x978e86, u, 2.2, v + s * 0.15, 4.05, 4.4, 0.36, "stone");
      place(cube, 0x978e86, v + s * 0.15, 2.2, u, 0.36, 4.4, 4.05, "stone");
      for (let j = 0; j < 3; j++) {
        const h = 6 + 4 * f.r();
        place(cone, 0x142835, u, 3 + j * 3, v + 5 * s, 7 - j, h, 7 - j);
        place(cone, 0x192c36, v + 6 * s, 3 + j * 3, u, 7 - j, h, 7 - j);
      }
    }
  }
  // A dry bowl split into two halves, the old jade inlay dark and displaced.
  for (const side of [-1, 1]) {
    place(cube, 0xbcafb3, 24 + side * 0.84, 0.15, 24, 1.65, 0.32, 3.38, "slab");
    place(cube, 0xad9587, 24 + side * 0.52, 0.48, 24, 0.93, 0.43, 2, "slab");
    const y = side < 0 ? 1.22 : 1;
    for (let i = -5; i <= 5; i++) {
      const a = i * 0.27,
        dx = side * Math.cos(a),
        dz = Math.sin(a);
      place(
        cube,
        0xb7b2ac,
        24 + dx * 0.96 + side * 0.22,
        y - 0.26,
        24 + dz * 0.96,
        0.35,
        0.64,
        0.39,
        "stone",
        -side * a,
        side * 0.37,
      );
      beam(
        24 + dx * 1.11 + side * 0.22,
        y + 0.052,
        24 + dz * 1.11,
        0.22,
        0.087,
        0.35,
        0x325556,
        -side * a,
      );
      place(
        orb,
        0x817581,
        24 + side * (1.18 + f.r() * 0.7),
        0.25,
        23 + f.r() * 2,
        0.55,
        0.47,
        0.48,
      );
    }
    beam(24 + side * 1.54, 1.92, 23, 0.29, 3.83, 0.28);
    beam(24 + side * 1.86, 3.74, 23, 2.69, 0.27, 0.49, ash, 0, side * 0.19);
    beam(24 + side * 1.56, 3.3, 23, 0.43, 0.13, 0.48, gold);
  }
  beam(23.11, 3.12, 23, 0.018, 0.79, 0.018, gold);
  beam(24.89, 3.12, 23, 0.018, 0.79, 0.018, gold);
  shape(scene, cone, gold, 23.11, 2.6, 23, 0.34, 0.47, 0.34);
  shape(scene, orb, gold, 23.11, 2.36, 23, 0.094, 0.145, 0.094);
  // Abandoned fruit stalls on either side of the square.
  for (const x of [12, 36]) {
    plank(x, 0.52, 26, 3.61, 1.03, 1.4);
    for (const s of [-1, 1]) beam(x + 1.59 * s, 1.4, 26, 0.21, 2.8, 0.17);
    for (let i = -4; i <= 4; i++)
      beam(
        x + i * 0.43,
        2.64 - 0.04 * i,
        26,
        0.45,
        0.17,
        2.26,
        i % 2 ? 0x8d3b32 : 0xa99373,
        0,
        -0.091,
      );
    for (let i = 0; i < 10; i++)
      place(
        orb,
        0x99392a,
        x + f.r() * 2 - 1,
        1.12,
        26 + f.r() - 0.5,
        0.23,
        0.22,
        0.22,
      );
  }
  // Writing desk, loose pages, melted candles.
  plank(11.7, 0.85, 36, 1.11, 0.13, 2.31);
  for (const s of [-1, 1])
    for (const q of [-1, 1])
      beam(11.7 + s * 0.43, 0.42, 36 + q * 0.96, 0.113, 0.84, 0.113);
  beam(11.7, 0.938, 36, 0.61, 0.023, 0.76, 0xffe2b4, 0.13);
  for (let j = 0; j < 7; j++)
    beam(
      11.57 + 0.052 * j,
      0.953,
      36,
      0.018,
      0.006,
      0.51 - 0.17 * (j % 2),
      0x604139,
      0.13,
    );
  for (let j = 0; j < 3; j++) {
    beam(
      11.41 + j * 0.193,
      1.08,
      36.78,
      0.11,
      0.44 - j * 0.079,
      0.11,
      0xf3d6ab,
    );
    place(
      gem,
      0xffc268,
      11.41 + j * 0.193,
      1.35 - j * 0.04,
      36.78,
      0.038,
      0.099,
      0.038,
      "lit",
    );
  }
  glow(scene, 11.6, 1.42, 36.7, 0xff9625, 1.17);
  add(scene, new T.PointLight(0xffb160, 6, 4), 11.79, 1.58, 36.36);
  // Three wheels survive on the wooden pull toy.
  const tx = 18.94,
    tz = 36.44;
  plank(tx, 0.34, tz, 0.27, 0.31, 0.71);
  beam(tx, 0.55, tz + 0.27, 0.21, 0.48, 0.22, 0xb47a51);
  beam(tx, 0.76, tz + 0.4, 0.23, 0.17, 0.41, 0xba8552);
  beam(tx, 0.51, tz, 0.28, 0.091, 0.31, 0x315785);
  for (let i = 0; i < 3; i++)
    shape(
      scene,
      orb,
      gold,
      tx + 0.18 * (i === 1 ? -1 : 1),
      0.16,
      tz + (i === 2 ? 0.24 : -0.24),
      0.09,
      0.31,
      0.31,
    );
  for (const z of [15, 31, 42])
    for (const x of [19, 29]) {
      beam(x, 1.77, z, 0.17, 3.54, 0.17);
      beam(x, 3.44, z, 1.34, 0.14, 0.13);
      lamp(x + (x < 24 ? 0.48 : -0.48), z, 3);
    }
  add(scene, new T.PointLight(0x9ac6ff, 23, 11), 24, 4, 25);
}

function trapModel(scene, t) {
  const bronze = 0x956841,
    iron = 0x39353a,
    lit = 0xff6444;
  t.mesh = group(scene, t.x, 0, t.z);
  t.array = group(t.mesh, 0, 0.037, 0);
  t.rest = group(scene, t.x, 0, t.z);
  t.device = group(scene, t.x, 0, t.z);
  for (const g of [t.mesh, t.rest, t.device])
    g.rotation.y = t.acrossZ ? -PI / 2 : 0;
  if (!physical(t)) {
    // Every sigil belongs to the vision overlay. Nothing is left on the floor.
    ring(t.array, 0, 0, 0, 0.83, lit);
    const n = t.type === 2 ? 8 : t.type === 4 ? 5 : 3;
    for (let i = 0; i < n; i++) {
      const a = (2 * PI * i) / n;
      const length = 0.72;
      box(
        t.array,
        lit,
        Math.sin(a) * 0.43,
        0.009,
        Math.cos(a) * 0.43,
        length,
        0.023,
        0.033,
        "lit",
      ).rotation.y = a;
      shape(
        t.array,
        gem,
        0xffba61,
        0.91 * Math.sin(a),
        0.09,
        0.91 * Math.cos(a),
        0.036,
        0.106,
        0.036,
        "lit",
      );
    }
  } else {
    t.strike = group(t.device);
    if (t.type === 0) {
      // The existing slab is the pressure pad. Narrow seams and corner rivets
      // catch the light without painting a dormant trap marker.
      for (const s of [-1, 1]) {
        box(t.rest, iron, s * 0.93, 0.012, 0, 0.018, 0.016, 1.88);
        box(t.rest, iron, 0, 0.012, s * 0.93, 1.88, 0.016, 0.018);
        for (const v of [-1, 1]) {
          shape(
            t.rest,
            orb,
            bronze,
            s * 0.857,
            0.032,
            v * 0.857,
            0.081,
            0.045,
            0.081,
          );
          const x = s * 0.81,
            z = v * 0.81;
          box(t.mesh, lit, x, 0.061, z, 0.3, 0.021, 0.034, "lit");
          box(t.mesh, lit, x, 0.061, z, 0.033, 0.02, 0.3, "lit");
        }
      }
      t.charge = ring(t.device, 0, 0.038, 0, radius(t), 0xff7448);
      t.plate = box(t.device, 0x28262c, 0, 0.019, 0, 1.86, 0.021, 1.86);
      for (let i = -2; i <= 2; i++) {
        box(t.device, 0x514847, i * 0.396, 0.04, 0, 0.267, 0.032, 1.82);
        for (let j = -2; j <= 2; j++) {
          const x = i * 0.396,
            z = j * 0.392;
          shape(t.strike, cone, 0xbfc7d3, x, 0.64, z, 0.204, 1.29, 0.204);
          shape(t.strike, cone, iron, x, 0.168, z, 0.25, 0.5, 0.25);
        }
      }
    } else {
      const mounts = group(scene, t.x, 0, t.z);
      mounts.rotation.y = t.rest.rotation.y;
      t.ends = [];
      box(t.rest, 0x837864, 0, 0.213, 0, 3.93, 0.014, 0.014);
      t.wireSight = box(t.mesh, lit, 0, 0.213, 0, 3.96, 0.043, 0.043, "ghost");
      for (const s of [-1, 1]) {
        const half = group(t.device, 1.94 * s, 0.213, 0);
        box(half, 0xc59e6b, -s * 0.97, 0, 0, 1.94, 0.022, 0.022);
        t.ends.push(half);
        box(mounts, iron, 1.907 * s, 0.36, 0, 0.125, 0.57, 1.58, "stone");
        for (const v of bolts) {
          box(mounts, 0x171619, 1.812 * s, boltHeight, v, 0.08, 0.14, 0.125);
          box(mounts, bronze, 1.821 * s, 0.383, v, 0.09, 0.047, 0.154);
        }
        box(t.mesh, lit, 1.81 * s, 0.225, 0, 0.059, 0.41, 0.059, "lit");
        box(t.device, 0xffb458, 0, 0.051, s * 0.94, 3.83, 0.044, 0.052, "lit");
      }
      for (const v of bolts) {
        box(
          t.strike,
          0xffb248,
          -0.217,
          boltHeight,
          v,
          0.5,
          0.025,
          0.025,
          "lit",
        );
        shape(
          t.strike,
          gem,
          0xfff2cd,
          0,
          boltHeight,
          v,
          0.118,
          0.049,
          0.049,
          "lit",
        );
        box(
          t.strike,
          0xdd582c,
          -0.449,
          boltHeight,
          v,
          0.14,
          0.076,
          0.016,
          "lit",
        ).rotation.z = 0.25;
      }
    }
  }
  const red = t.type === 2 ? 0xff3957 : 0xff5741;
  t.warn = ring(t.mesh, 0, 0.1, 0, 1.12, red, "ghost");
  shape(t.warn, gem, red, 0, 0, -0.88, 0.094, 0.094, 0.42, "ghost");
}
function drawTrap(t, eye, time) {
  const pose = trapPose(t);
  t.rest.visible = physical(t) && !t.used;
  t.array.visible = !physical(t) && !t.used && eye;
  t.mesh.visible = eye && !t.used;
  if (t.wireSight) t.wireSight.visible = t.mesh.visible;
  t.warn.visible = t.mesh.visible;
  t.warn.children[0].visible = t.mesh.visible;
  t.array.rotation.y = time * 0.54;
  t.device.visible = !!pose;
  if (!pose) return;
  t.strike.visible = pose.force > 0.012;
  if (t.type === 0) {
    t.plate.position.y = 0.019 + 0.047 * (1 - pose.settle);
    t.strike.scale.y = Math.max(0.001, pose.force);
    t.charge.scale.setScalar(radius(t) * (0.33 + 0.67 * pose.charge));
    t.charge.visible = pose.progress < 0.26;
  } else {
    t.strike.position.x = pose.tip;
    for (const half of t.ends) {
      half.scale.x = Math.max(0.001, 1 - t.clock * 6);
      half.position.y = 0.213 - 0.12 * Math.sin(Math.min(1, t.clock * 6) * PI);
    }
  }
}
function sealModel(scene) {
  const g = group(scene);
  for (const y of [0.09, 0.24, 3.35])
    ring(g, 0, y, 0, CAGE, 0xef443c).scale.set(CAGE, CAGE, 0.68);
  for (let i = 0; i < 40; i++) {
    const a = (i * PI) / 20,
      x = CAGE * Math.sin(a),
      z = CAGE * Math.cos(a);
    box(
      g,
      i % 5 ? 0xc63b42 : 0xff9764,
      x,
      1.72,
      z,
      i % 5 ? 0.034 : 0.078,
      3.33,
      0.043,
      "lit",
    ).rotation.y = a;
    if (i % 5 === 0) {
      const post = group(g, x, 0, z);
      post.rotation.y = a;
      box(post, 0x311526, 0, 1.74, 0.056, 0.19, 3.47, 0.17);
      for (const y of [0.56, 2.84])
        shape(post, gem, 0xff974e, 0, y, -0.08, 0.12, 0.24, 0.06, "lit");
    }
  }
  return g;
}

function effigy(scene, o) {
  const g = group(scene, o.x, 0, o.z),
    stone = 0x77798a,
    pale = 0xb7bab8,
    bronze = 0xaa8152;
  shadow(g, 2.4, 2.3);
  if (o.father) {
    shape(g, orb, 0x275dba, 0, 2.089, 0.11, 0.97, 0.27, 0.94);
    box(g, 0x265db2, -0.342, 1.76, 0.44, 0.224, 0.83, 0.072).rotation.z =
      -0.156;
  }
  for (const [y, w, h] of [
    [0.08, 1.14, 0.16],
    [0.34, 0.89, 0.4],
    [0.61, 1.03, 0.13],
  ])
    box(g, stone, 0, y, 0, w, h, w, "tile");
  for (let i = -3; i <= 3; i++)
    shape(
      g,
      cone,
      i % 2 ? stone : 0x626578,
      i * 0.112,
      1.4,
      -0.05,
      0.52,
      1.58,
      0.93,
    ).rotation.z = i * 0.076;
  shape(g, orb, stone, 0, 1.88, 0, 1.03, 1.34, 0.8);
  const head = group(g, 0, 2.46, 0.036);
  shape(head, orb, stone, 0, 0.03, -0.04, 0.93, 1.04, 0.87);
  shape(head, orb, pale, 0, -0.04, 0.22, 0.59, 0.76, 0.48);
  shape(head, gem, pale, 0, -0.12, 0.447, 0.061, 0.11, 0.065);
  const lid = box(head, 0x484456, 0, 0.02, 0.414, 0.56, 0.135, 0.11);
  const gaze = group(head, 0, 0.02, 0.473);
  shape(gaze, orb, 0xffac48, 0, 0, 0, 0.44, 0.19, 0.075, "lit");
  shape(gaze, gem, 0x330911, 0, 0, 0.031, 0.061, 0.109, 0.017, "lit");
  glow(gaze, 0, 0, 0.052, 0xff4817, 0.93);
  ring(g, 0, 2.53, -0.261, 0.682, bronze, null).rotation.x = 0;
  for (let s of [-1, 1]) {
    shape(g, orb, stone, s * 0.432, 1.75, 0, 0.41, 1.03, 0.56).rotation.z =
      -s * 0.24;
    shape(g, orb, pale, s * 0.241, 1.62, 0.388, 0.31, 0.88, 0.31).rotation.z =
      -s * 0.93;
    box(g, bronze, s * 0.121, 1.72, 0.425, 0.23, 0.064, 0.31).rotation.z =
      -s * 0.93;
    shape(
      g,
      orb,
      pale,
      s * 0.074,
      1.884,
      0.419,
      0.134,
      0.424,
      0.218,
    ).rotation.z = s * 0.19;
    shape(
      head,
      cone,
      stone,
      s * 0.32,
      -0.207,
      0.1,
      0.32,
      0.73,
      0.57,
    ).rotation.z = s * 0.14;
    for (let i = 1; i <= 3; i++) {
      const a = i * 0.44 * s;
      shape(
        g,
        gem,
        bronze,
        0.682 * Math.sin(a),
        2.53 + 0.682 * Math.cos(a),
        -0.26,
        0.052,
        0.142,
        0.052,
      ).rotation.z = -a;
    }
  }
  return { g, head, gaze, lid, o };
}
// High vaults and carved keystones echo the outline of the Eye.
// A broken processional canopy. All trim hangs above jumping height, with
// the torn lengths at the edges to keep sightlines through the arch open.
function canopy(place, x, z) {
  for (const side of [-1, 1]) {
    const X = x + side * 1.52;
    place(cube, 0x573730, X, 4.22, z + 0.39, 0.94, 0.062, 0.061);
    for (let l = 0; l < 5; l++) {
      const h =
        [0.91, 1.23, 1.46, 1.14, 0.85][l] - (side === 1 && l === 1 ? 0.4 : 0);
      const u = X + (l - 2) * 0.127,
        v = z + 0.41 + Math.cos(l * 1.85) * 0.024;
      place(
        cube,
        l % 2 ? 0x80222a : 0x64182a,
        u,
        4.2 - h / 2,
        v,
        0.133,
        h,
        0.046,
      );
      place(cube, 0xc79851, u, 4.27 - h, v, 0.129, 0.037, 0.054);
    }
    for (const dz of [-0.066, 0.066]) {
      place(cube, 0xd2a758, X, 3.72, z + 0.417 + dz, 0.035, 0.51, 0.031);
      for (const a of [-1, 1])
        place(
          cube,
          0xc19259,
          X + 0.09 * a,
          3.72,
          z + 0.417 + dz,
          0.04,
          0.26,
          0.03,
          null,
          0,
          a * 0.7,
        );
    }
    for (let l = 0; l < 9; l++) {
      const u = (l + 0.5) / 9;
      place(
        hoop,
        0xa87f50,
        x + side * (1 - u) * 1.3,
        4.08 + 0.56 * (1 - u) ** 2,
        z + 0.38,
        0.098,
        0.065,
        0.14,
        null,
        l % 2 ? 0.63 : 0,
        (1 - u) * side * 0.68,
      );
    }
  }
  place(basalt, 0x5a372a, x, 3.99, z + 0.38, 0.34, 0.12, 0.34);
  place(gem, 0xffcd78, x, 3.84, z + 0.38, 0.156, 0.25, 0.156, "lit");
  place(basalt, 0xa9753c, x, 3.71, z + 0.38, 0.148, 0.049, 0.148);
}
function decorate(place, scene, k, x, z, i, j, r, entry) {
  if (k === 0 && (entry || (i * 7 + j) % 6 === 1)) {
    if (entry || (i + j) % 4 === 1) canopy(place, x, z);
    for (const s of [-1, 1]) {
      for (let n = 0; n < 6; n++) {
        const a = ((n + 0.5) * PI) / 12;
        place(
          cube,
          n % 2 ? 0x636778 : 0x777884,
          x + s * 1.99 * Math.cos(a),
          2.94 + 1.99 * Math.sin(a),
          z,
          0.39,
          0.535,
          0.66,
          "tile",
          0,
          s * a,
        );
      }
      for (let n = 0; n < 3; n++) {
        place(
          cube,
          0xa78555,
          x + s * (0.12 + 0.215 * n),
          4.51 + 0.078 * n,
          z + 0.358,
          0.263,
          0.038,
          0.043,
          null,
          0,
          s * 0.35,
        );
        place(
          cube,
          0xa78555,
          x + s * (0.12 + 0.215 * n),
          4.91 - 0.078 * n,
          z + 0.358,
          0.263,
          0.038,
          0.043,
          null,
          0,
          -s * 0.35,
        );
      }
    }
    place(gem, 0xd39359, x, 4.72, z + 0.37, 0.105, 0.19, 0.051, "lit");
  }
  if (k === 1 && r() < 0.56) {
    const px = x + r() * 2.6 - 1.3,
      pz = z + r() * 2.6 - 1.3;
    for (let i = 0; i < 7; i++) {
      const a = i * 2.4;
      const X = px + 0.39 * Math.sin(a),
        Z = pz + 0.39 * Math.cos(a),
        h = 0.19 + 0.23 * r();
      place(cube, 0x57773c, X, h / 2, Z, 0.018, h, 0.019);
      place(orb, i % 3 ? 0xffecb1 : 0xc5a6e4, X, h, Z, 0.133, 0.081, 0.129);
    }
  }
  if (k === 2) {
    for (const sign of [-1, 1]) {
      const h = 0.4 + r() * 1.5;
      place(orb, 0x492c3c, x + sign * 1.65, 4.8, z, 1.93, h, 4.14);
      if (r() < 0.39) {
        for (let j = 0; j < 4; j++)
          place(
            gem,
            j === 2 ? 0xfe6125 : 0x392337,
            x + sign * (1.33 + r() * 0.53),
            0.08,
            z - 1.56 + r() * 0.76,
            0.21,
            r() * 0.94 + 0.27,
            0.19,
            j === 2 ? "lit" : null,
            0,
            sign * r() * 0.69,
          );
      }
    }
  }
}
// Group the strike marks and flying fragments into a single instanced draw.
function battleLayer(scene) {
  const mesh = add(scene, new T.InstancedMesh(gem, mat(0xffffff, "lit"), 2200)),
    obj = new T.Object3D(),
    c = new T.Color();
  mesh.frustumCulled = false;
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  function put(x, y, z, w, h, d, angle, tilt, tint) {
    if (mesh.count >= mesh.instanceMatrix.count) return;
    obj.position.set(x, y, z);
    obj.scale.set(w, h, d);
    obj.rotation.set(0, angle, tilt);
    obj.updateMatrix();
    mesh.setMatrixAt(mesh.count, obj.matrix);
    mesh.setColorAt(mesh.count++, c.set(tint));
  }
  const dir = new T.Vector3(),
    axis = new T.Vector3(0, 1, 0);
  function ray(a, b, width, tint) {
    if (mesh.count >= mesh.instanceMatrix.count || width < 0.001) return;
    dir.set(b.x - a.x, b.y - a.y, b.z - a.z);
    const length = dir.length();
    if (length < 0.0001) return;
    obj.quaternion.setFromUnitVectors(axis, dir.divideScalar(length));
    obj.position.set((a.x + b.x) * 0.5, (a.y + b.y) * 0.5, (a.z + b.z) * 0.5);
    obj.scale.set(width * 0.58, length * 0.64, width * 0.58);
    obj.updateMatrix();
    mesh.setMatrixAt(mesh.count, obj.matrix);
    mesh.setColorAt(mesh.count++, c.set(tint));
  }
  return (f, p, t) => {
    mesh.count = 0;
    for (const e of f.enemies)
      if (e.casting) {
        const bright = e.wind > 0.78 ? 0xfff0a3 : 0xff932e;
        warning(e, (x, z, a) =>
          put(
            x,
            0.045,
            z,
            0.068 + e.wind * 0.043,
            0.024,
            0.08 + e.wind * 0.06,
            a,
            0,
            bright,
          ),
        );
        put(
          e.x,
          [2.46, 1.71, 2.92, 3.62][e.type] + 0.056 * Math.sin(t * 9),
          e.z,
          0.073,
          0.11 + 0.19 * e.wind,
          0.073,
          0,
          0,
          bright,
        );
      }
    for (const b of p.bursts || []) {
      const a = b.age / b.life,
        death = b.type === "kill",
        dust = b.type === "dust";
      for (let i = 0; i < (death ? 29 : 16); i++) {
        const dir = i * 2.399,
          rad = 0.19 + (i % 5) * 0.086 + (dust ? 1.92 : 1.15) * a;
        const h = dust
          ? 0.07 + Math.sin(a * PI) * 0.18
          : b.y + 0.62 * Math.sin(i * 46) * a + 0.68 * a - a * a * 0.92;
        put(
          b.x + Math.sin(dir) * rad,
          h,
          b.z + Math.cos(dir) * rad,
          (1 - a) * 0.041,
          (1 - a) * (dust ? 0.059 : 0.113),
          0.019,
          dir,
          i + 5 * a,
          death ? (i % 2 ? 0xc29aff : 0x83f9ff) : i % 2 ? 0xff8b29 : 0xffefac,
        );
      }
    }
    strokes(p, (a, b, w, col) => {
      const dx = a.x - p.x,
        dz = a.z - p.z;
      if (dx * dx + dz * dz < 0.42 || Math.hypot(b.x - p.x, b.z - p.z) < 0.57)
        return;
      ray(a, b, w, col);
    });
    mesh.visible = mesh.count > 0;
    if (mesh.visible) {
      mesh.instanceMatrix.needsUpdate = true;
      mesh.instanceColor.needsUpdate = true;
    }
  };
}

export function renderer(canvas) {
  const web = new T.WebGLRenderer({ canvas, antialias: true }),
    cam = new T.PerspectiveCamera(73, 1, 0.115, 115);
  const flash = add(cam, new T.PointLight(0xffba63, 0, 4), 0.28, -0.11, -0.88);
  const light = add(
    cam,
    new T.PointLight(0xffdba1, 13, 10),
    -0.34,
    0.27,
    -0.49,
  );
  // Render the foreground independently so the blade never sinks into masonry.
  const equipment = arsenal(),
    hands = new T.Scene(),
    front = new T.PerspectiveCamera(73, 1, 0.08, 4);
  hands.add(...equipment);
  const fill = add(hands, new T.HemisphereLight(0xffe4c3, 0x706387, 1.34));
  add(hands, new T.DirectionalLight(0xffedd8, 1.82), -2, 3, 2);
  add(hands, new T.DirectionalLight(0x8ec4ee, 0.98), 3, 1, -2);
  let monuments;
  let effects,
    fireflies,
    props,
    scene,
    flames,
    trail,
    portal,
    particles,
    statues,
    sky,
    prison;
  const size = () => {
    cam.aspect = innerWidth / innerHeight;
    cam.updateProjectionMatrix();
    const scale = Math.min(1, 1920 / innerWidth, 1080 / innerHeight);
    web.setSize(innerWidth * scale, innerHeight * scale, false);
  };
  size();
  window.addEventListener("resize", size);
  function build(f) {
    if (scene)
      scene.traverse((o) => {
        if (o.isInstancedMesh) o.dispose();
        if (o.name === "contact") o.material.dispose();
        if (o.isPoints || o.name === "firmament") {
          o.geometry.dispose();
          o.material.dispose();
        }
      });
    scene = new T.Scene();
    scene.add(cam);
    flames = [];
    monuments = landmarks(f);
    for (const o of monuments) {
      scene.add(o.mesh);
      if (f.safe) {
        const w =
          o.art === "blossom"
            ? 9
            : o.art === "monk" || o.art === "smith"
              ? 1.8
              : 5;
        shadow(o.mesh, w, w * 0.75);
        if (o.kind === "shrine" || o.kind === "travel") {
          const jade = o.kind === "shrine";
          add(
            scene,
            new T.PointLight(jade ? 0x42f9df : 0x965aff, 10, 5),
            o.x,
            1.94,
            o.z + 0.73,
          );
          glow(o.mesh, 0, 1.8, 0.3, jade ? 0x29cfb0 : 0x9042ff, 3.16);
        }
      }
      if (o.art === "pack") {
        shadow(o.mesh, 2.4, 1.55);
        const x = o.x - 0.45,
          z = o.z + 0.35;
        const halo = glow(scene, x, 0.48, z, 0xff951e, 1.55);
        o.halo = halo;
        o.lamp = add(
          scene,
          new T.PointLight(0xff9947, 5.2, 4.6),
          x,
          0.79,
          z + 0.33,
        );
      }
    }
    trail = [];
    statues = f.statues.map((o) => effigy(scene, o));
    effects = battleLayer(scene);
    fireflies = [];

    const k = f.kind,
      field = k === 1 || f.safe,
      ash = k === 2,
      r = f.r;
    const wall = [0xdfebff, 0x556957, 0xffb597, 0xffe3b6, 0xb9bcc8][k],
      ground = [0xe1e6f6, 0xe9f8ba, 0xec9d87, 0xe1f5b5, 0xe6e0d9][k],
      fog = [0x172d46, 0xefd7b7, 0x6c261e, 0xffd9ba, 0x23345a][k];
    scene.background = new T.Color(fog);
    scene.fog = new T.FogExp2(
      fog,
      f.village ? 0.039 : f.safe ? 0.028 : field ? 0.019 : ash ? 0.068 : 0.057,
    );
    add(
      scene,
      new T.HemisphereLight(
        f.safe ? 0xffe2cf : field ? 0xfff2cf : 0xb1ccf9,
        ash ? 0xc34526 : 0x554563,
        field ? 1.69 : 0.68,
      ),
    );
    add(
      scene,
      new T.DirectionalLight(field ? 0xffedaa : 0x8baeff, field ? 2 : 0.85),
      6,
      11,
      4,
    );
    // Each grove borrows its shadow from the same instanced contact pass.
    if (field || f.village) {
      add(
        scene,
        new T.DirectionalLight(field ? 0xffe6a2 : 0xb6cbff, field ? 1.2 : 0.65),
        -4,
        3,
        -7,
      );
    }
    const batches = new Map(),
      dummy = new T.Object3D();
    function place(geo, color, x, y, z, w, h, d, style, ry = 0, rz = 0) {
      const m = mat(color, style),
        key = m.id + "_" + geo.id;
      if (!batches.has(key)) batches.set(key, { geo, m, list: [] });
      dummy.position.set(x, y, z);
      dummy.scale.set(w, h, d);
      dummy.rotation.set(0, ry, rz);
      dummy.updateMatrix();
      batches.get(key).list.push(dummy.matrix.clone());
    }
    // Reuse a translucent contact shade for grounded architecture.
    const shadeMaterial = new T.MeshBasicMaterial({
      color: 0x090711,
      transparent: true,
      opacity: 0.56,
      map: tex.glow,
      depthWrite: false,
    });
    const shadeMatrices = [];
    function occlusion(x, z, w, d) {
      dummy.position.set(x, 0.016, z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(w, 0.005, d);
      dummy.updateMatrix();
      shadeMatrices.push(dummy.matrix.clone());
    }
    if (f.village) {
      bellfall(scene, place, f);
      for (const o of f.houses) occlusion(o.x, o.z, 14, 14);
      occlusion(24, 24, 7.4, 7.4);
      occlusion(11.7, 36, 3.1, 4);
      occlusion(18.94, 36.44, 1.2, 1.58);
      for (const x of [12, 36]) occlusion(x, 26, 6, 3.72);
    }
    for (let [i, j] of f.queue) {
      let { x, z } = point([i, j]);
      place(
        cube,
        ground,
        x,
        -0.1,
        z,
        4,
        0.2,
        4,
        f.village ? "road" : field ? "grass" : "slab",
      );
      if (f.village) continue;
      if (k === 0 && ((i + j) % 4 === 0 || j === f.size - 3)) {
        // A coffered ceiling above key intersections. Clear of jumps and gates.
        for (const a of [-1, 1]) {
          place(cube, 0x6d5944, x + 1.62 * a, 5.012, z, 0.103, 0.157, 3.37);
          place(cube, 0x6d5944, x, 5.012, z + 1.62 * a, 3.37, 0.157, 0.103);
          for (const b of [-1, 1])
            place(
              gem,
              0xbf9254,
              x + 1.56 * a,
              4.896,
              z + 1.56 * b,
              0.106,
              0.135,
              0.106,
            );
        }
      }
      decorate(
        place,
        scene,
        f.safe ? 1 : k,
        x,
        z,
        i,
        j,
        r,
        x === f.spawn.x && z === f.spawn.z - 4,
      );

      if (!field) place(cube, wall, x, 5.25, z, 4, 0.25, 4, "stone");
      for (let [a, b] of dirs) {
        if (f.open(i + a, j + b)) continue;
        let u = x + 2 * a,
          v = z + 2 * b,
          rot = a ? PI / 2 : 0;
        occlusion(u, v, a ? 2.7 : 6.1, a ? 6.1 : 2.7);
        if (f.safe) {
          for (let q = -1; q <= 1; q++)
            place(
              orb,
              q === 0 ? 0x527f52 : 0x416550,
              u + 1.4 * a + 1.36 * q * b,
              0.21,
              v + 1.4 * b + 1.36 * q * a,
              3.1,
              1.82 + r() * 1.38,
              3.18,
            );
          occlusion(u, v, 4, 4);
          continue;
        }
        if (field) {
          occlusion(u - a * 0.98, v - b * 0.98, 5.7, 5.7);
          for (let q = -1; q <= 1; q++)
            place(
              orb,
              wall,
              u + q * b * 1.35 + a * 1.4,
              0.9,
              v + q * a * 1.35 + b * 1.4,
              3,
              3 + r() * 3,
              3,
            );
          if (r() < 0.26) {
            for (let w = 0; w < 4; w++) {
              const h = 1.9 + r() * 4;
              place(
                gem,
                w % 2 ? 0x6eafb4 : 0x87b7be,
                u + a * 0.96 + b * (w - 2) * 0.58,
                1.2,
                v + b * 0.96 + a * (w - 2) * 0.58,
                0.93,
                h,
                0.93,
                null,
                rot,
                r() - 0.5,
              );
            }
          }
          if (r() < 0.45) {
            // A sloping canopy catches the low sun over the irregular tree line.
            for (let q = 0; q < 5; q++) {
              const angle = q * 2.4 + i * 0.76 + j;
              const px = u + a * 1.32 + Math.sin(angle) * 1.05,
                pz = v + b * 1.32 + Math.cos(angle) * 1.05;
              place(
                orb,
                q % 2 ? 0x426d47 : 0x819651,
                px,
                3.92 + q * 0.51,
                pz,
                2.51,
                1.48,
                2.38,
                null,
                angle,
                0.35,
              );
            }
            place(cube, 0x594335, u + a, 3, v + b, 0.5, 6, 0.5);
            for (let h = 0; h < 3; h++)
              place(
                cone,
                [0x214936, 0x356246, 0x56804b][h],
                u + 1.63 * a,
                4.4 + 1.63 * h,
                v + 1.63 * b,
                4.4 - h,
                4.8,
                4.4 - h,
              );
          }
          continue;
        }
        place(
          cube,
          wall,
          u + a * 0.24,
          2.55,
          v + b * 0.24,
          4.03,
          5.15,
          0.48,
          "stone",
          rot,
        );
        for (let y of [0.2, 4.28, 4.6])
          place(cube, wall, u, y, v, 4, 0.22, 0.32, "tile", rot);
        let X = u + 1.89 * b,
          Z = v + 1.89 * a;
        place(cube, wall, X, 2.55, Z, 0.46, 5.1, 0.46, "stone");
        for (let y of [0.32, 3.68, 4.05])
          place(cube, wall, X, y, Z, 0.68, 0.33, 0.68, "tile");
        if (ash) {
          // Thin seams of fire break through uneven basalt columns.
          for (let n = 0; n < 6; n++) {
            const off = (n - 2.5) * 0.59,
              H = 1.41 + 1.15 * Math.sin(n * 5.3 + i + j * 1.7);
            const px = u - 0.086 * a + off * b,
              pz = v - 0.086 * b + off * a;
            place(
              basalt,
              0x402329,
              px,
              H * 0.5,
              pz,
              0.57,
              H,
              0.588,
              null,
              rot,
              0.068 * Math.sin(n),
            );
            place(
              basalt,
              0xff5b20,
              px,
              H + 0.028,
              pz,
              0.48,
              0.051,
              0.48,
              "lit",
            );
            if (n % 3 === 1)
              place(
                gem,
                0xf06022,
                px - a * 0.285,
                H * 0.5,
                pz - b * 0.285,
                0.046,
                H * 0.72,
                0.05,
                "lit",
              );
          }
          for (let n = 0; n < 4; n++)
            place(
              orb,
              n % 2 ? 0x583544 : 0x452838,
              u + a * 0.55 + b * (n - 1.5),
              2.71,
              v + b * 0.55 + a * (n - 1.5),
              1.77,
              4.6 + r() * 2,
              1.56,
              null,
              rot,
              r() * 0.23 - 0.12,
            );
        }
        if (k === 0) {
          // Moulded plinths and receding blind tracery on the keep walls.
          for (const y of [0.56, 3.94])
            place(
              cube,
              0x675c59,
              u - 0.133 * a,
              y,
              v - 0.133 * b,
              4,
              0.076,
              0.13,
              "tile",
              rot,
            );
          if ((i + j * 3 + a) % 3 === 0) {
            for (const s of [-1, 1]) {
              place(
                cube,
                0x474656,
                u - 0.11 * a + 0.92 * b * s,
                1.61,
                v - 0.11 * b + 0.92 * a * s,
                0.143,
                2.09,
                0.17,
                "tile",
                rot,
              );
              for (let q = 0; q < 5; q++) {
                const theta = ((q + 0.5) * PI) / 10,
                  offset = 0.92 * Math.cos(theta) * s;
                place(
                  cube,
                  0x8c8179,
                  u - 0.12 * a + offset * b,
                  2.65 + 0.92 * Math.sin(theta),
                  v - 0.12 * b + offset * a,
                  0.15,
                  0.324,
                  0.21,
                  "tile",
                  rot,
                  s * theta * (a ? -1 : 1),
                );
              }
            }
          }
        }
        if (
          k === 0 &&
          (i * 7 + j * 13 + a + 2 * b) % 6 === 0 &&
          !f.traps.some((t) => t.x === x && t.z === z)
        ) {
          // Broken fluted shafts set into the wall, with a scatter of chips.
          const h = 0.63 + r() * 1.01,
            px = u - a * 0.065,
            pz = v - b * 0.065;
          place(basalt, 0x736871, px, 0.22, pz, 0.88, 0.44, 0.88, "tile");
          place(
            basalt,
            0x998c80,
            px,
            0.46 + h * 0.5,
            pz,
            0.68,
            h,
            0.68,
            "stone",
          );
          for (let q = 0; q < 5; q++) {
            const phi = q * 0.74 - 1.48;
            place(
              basalt,
              0x817476,
              px - a * 0.31 * Math.cos(phi) + b * 0.31 * Math.sin(phi),
              0.42 + h * 0.5,
              pz - b * 0.31 * Math.cos(phi) + a * 0.31 * Math.sin(phi),
              0.119,
              h + 0.2 * Math.sin(q * 3.5),
              0.128,
            );
          }
          for (let q = 0; q < 9; q++) {
            const along = (r() - 0.5) * 2.58,
              depth = 0.15 + r() * 0.48,
              scale = 0.11 + r() * 0.22;
            place(
              cube,
              0x80787a,
              px + b * along - a * depth,
              0.044,
              pz + a * along - b * depth,
              scale,
              scale * 0.61,
              scale * 0.82,
              "tile",
              q * 1.9,
              q * 0.76,
            );
          }
        } else if (k === 0 && r() < 0.34) {
          for (let n = 0; n < 5; n++) {
            const h = 0.14 + r() * 0.29,
              X = u - a * 0.29 + b * (n - 2) * 0.185,
              Z = v - b * 0.29 + a * (n - 2) * 0.185;
            place(cube, 0xe3cb90, X, h * 0.5, Z, 0.086, h, 0.087);
            place(gem, 0xffd179, X, h + 0.069, Z, 0.023, 0.073, 0.023, "lit");
          }
          glow(scene, u - a * 0.31, 0.33, v - b * 0.31, 0xff7711, 1.44);
        }
        if (r() < 0.23 || j === f.size - 3) {
          let tx = u - 0.3 * a,
            tz = v - 0.3 * b;
          place(cube, 0x372822, tx, 1.83, tz, 0.14, 0.77, 0.14);
          place(
            cube,
            0x352636,
            tx + a * 0.22,
            1.78,
            tz + b * 0.22,
            0.36,
            0.61,
            0.14,
            null,
            rot,
          );
          place(
            cube,
            0xaa8558,
            tx + a * 0.13,
            1.71,
            tz + b * 0.13,
            0.081,
            0.105,
            0.32,
            null,
            rot,
          );
          place(cube, 0xb17943, tx, 2.1, tz, 0.31, 0.13, 0.31);
          // A riveted iron basket with a brighter inner flame.
          place(cone, 0x3c2730, tx, 1.987, tz, 0.37, 0.36, 0.37, null, 0, PI);
          for (const side of [-1, 1]) {
            place(
              cube,
              0x533630,
              tx + side * 0.143 * b,
              2.185,
              tz + side * 0.143 * a,
              0.046,
              0.26,
              0.046,
            );
            place(
              gem,
              0xff7b20,
              tx + side * 0.063 * b,
              2.29,
              tz + side * 0.063 * a,
              0.076,
              0.222,
              0.096,
              "lit",
              rot,
              -side * 0.23,
            );
          }
          place(gem, 0xffe79a, tx, 2.33, tz, 0.091, 0.275, 0.097, "lit");
          const halo = glow(
            scene,
            tx,
            2.4,
            tz,
            ash ? 0xff3611 : 0xff8426,
            2.55,
          );
          flames.push({ x: tx, z: tz, halo });
        } else if (r() < 0.23) {
          place(
            cube,
            0x711d21,
            u - 0.05 * a,
            2.8,
            v - 0.05 * b,
            1.4,
            2.5,
            0.05,
            null,
            rot,
          );
          place(
            gem,
            0xd4ac58,
            u - 0.1 * a,
            2.8,
            v - 0.1 * b,
            0.37,
            0.73,
            0.07,
            null,
            rot,
          );
        }
      }
      if (ash) {
        // Lava glows between otherwise solid floor slabs.
        for (let j = 0; j < 4; j++)
          place(
            gem,
            0xff652e,
            x - 1.5 + j,
            0.002,
            z - 1.976,
            0.98,
            0.018,
            0.051,
            "lit",
          );
        if ((i + j) % 3 === 0)
          for (let s of [-1, 1]) {
            place(gem, 0x45243b, x + s * 1.7, 4.63, z, 1.13, 2.48, 1);
            place(gem, 0xff672b, x + s * 1.7, 4.07, z, 0.55, 1.39, 0.49, "lit");
          }
      }
      if (!field && !ash && !f.safe && (i + j) % 3 === 0) {
        // Stone ribs high over intersections, clear of jump height.
        place(cube, wall, x, 4.89, z, 4.02, 0.39, 0.52, "tile");
        for (let sign of [-1, 1])
          place(
            cube,
            wall,
            x + sign * 1.53,
            4.39,
            z,
            1.53,
            0.39,
            0.54,
            "tile",
            0,
            -sign * 0.77,
          );
      }
      const protectedFloor =
        (f.safe &&
          (Math.abs(x - 24) < 3 ||
            Math.abs(z - 36) < 3 ||
            Math.abs(z - 24) < 3)) ||
        f.traps.some((t) => t.x === x && t.z === z && physical(t)) ||
        dist(f.exit, { x, z }) < 1;
      const density = protectedFloor ? 0 : field ? 14 : 6;
      for (let t = 0; t < density; t++) {
        let h = r() * (field ? 0.55 : 0.17);
        place(
          field ? cone : orb,
          field ? (r() < 0.1 ? 0xffda87 : 0x65833e) : wall,
          x + r() * 4 - 2,
          h * 0.22,
          z + r() * 4 - 2,
          0.13,
          h,
          0.17,
          null,
          r(),
          r() - 0.5,
        );
      }
      if (ash && r() < 0.35 && dist({ x, z }, f.spawn) > 7)
        for (let q = 0; q < 5; q++)
          place(
            cone,
            wall,
            x + r() * 4 - 2,
            5,
            z + r() * 4 - 2,
            0.44,
            0.6 + r() * 2,
            0.47,
            null,
            0,
            PI,
          );
      if (field && r() < 0.009) {
        for (let n = 0; n < 5; n++) {
          const h = 2 + r() * 1.9;
          place(orb, 0xf1ebd0, x + (n - 2) * 2.51, 17 + r(), z, 8, h, 4);
        }
      }
    }
    const contact = new T.InstancedMesh(
      cube,
      shadeMaterial,
      shadeMatrices.length,
    );
    contact.name = "contact";
    shadeMatrices.forEach((matrix, i) => contact.setMatrixAt(i, matrix));
    scene.add(contact);
    for (let { geo, m, list } of batches.values()) {
      const batch = new T.InstancedMesh(geo, m, list.length);
      if (
        field &&
        geo === cone &&
        (m.color.getHex() === 0x65833e || m.color.getHex() === 0xffda87)
      ) {
        m.onBeforeCompile = (shader) => {
          shader.uniforms.windTime = wind;
          shader.vertexShader =
            "uniform float windTime;\n" +
            shader.vertexShader.replace(
              "#include <begin_vertex>",
              `
            #include <begin_vertex>
            vec3 base=instanceMatrix[3].xyz;
            transformed.x+=max(0.,position.y*2.)*(.45+.67*sin(windTime*1.65+base.x*.49+base.z*.79)+.25*cos(windTime*3.21+base.z*1.08));
          `,
            );
        };
      }
      list.forEach((v, i) => batch.setMatrixAt(i, v));
      scene.add(batch);
    }
    if (!f.village)
      for (let q = 0; q < 3; q++)
        add(scene, new T.PointLight(0xff8625, 0, 7)).name = "sconce";
    props = f.stations.filter((o) => o.kind === "market" || o.kind === "relic");
    for (const o of props) stall(scene, o);
    if (f.safe) {
      for (let z = 6; z <= 44; z += 1.4) {
        for (const side of [-1, 1])
          box(
            scene,
            0xb8a595,
            24 + side * 0.62,
            0.012,
            z,
            1.205,
            0.043,
            1.35,
            "road",
          ).rotation.y = 0.035 * Math.sin(z * 5.34);
      }
      for (const z of [35, 23])
        for (let x = 18; x <= 30; x += 1.4) {
          if (Math.abs(x - 24) < 1.86) continue;
          box(
            scene,
            0xd1ba99,
            x,
            0.013,
            z + 0.163 * Math.sin(x),
            1.27,
            0.039,
            1.72,
            "road",
          );
        }
      for (const z of [10, 17, 29, 38])
        for (const s of [-1, 1]) {
          const x = 24 + s * 2.54;
          box(scene, 0x55404a, x, 0.45, z, 0.205, 0.9, 0.205);
          box(scene, 0x292633, x, 0.86, z, 0.58, 0.121, 0.58);
          box(scene, 0xffde91, x, 1.12, z, 0.376, 0.44, 0.376, "lit");
          shape(scene, cone, 0x583439, x, 1.46, z, 0.924, 0.345, 0.924);
          glow(scene, x, 1.13, z, 0xffac49, 1.97);
        }
    }
    const p = f.exit;
    // The descending concentric stonework remains fixed as the compass turns.
    const threshold = group(scene, p.x, 0, p.z);
    for (let i = 0; i < 6; i++) {
      const r = 3.24 - i * 0.5;
      shape(
        threshold,
        disc,
        [0x674b43, 0x403442, 0x291d32, 0x1d1426, 0x0f0a1b, 0x050412][i],
        0,
        0.033 + 0.006 * i,
        0,
        r,
        0.018,
        r,
        "lit",
      );
    }
    for (let i = 0; i < 24; i++) {
      const a = (i * PI) / 12,
        x = 1.54 * Math.sin(a),
        z = 1.54 * Math.cos(a);
      box(
        threshold,
        i % 2 ? 0xb49156 : 0xa68c78,
        x,
        0.074,
        z,
        0.366,
        0.119,
        0.243,
        "slab",
      ).rotation.y = a;
      if (i % 3 === 0)
        shape(
          threshold,
          gem,
          0xffc26c,
          x,
          0.149,
          z,
          0.058,
          0.037,
          0.058,
          "lit",
        );
    }
    portal = group(scene, p.x, 0, p.z);
    ring(portal, 0, 0.05, 0, 1.42, 0xffd170);
    ring(portal, 0, 0.06, 0, 1.18, 0xe48836);
    for (let i = 0; i < 12; i++)
      shape(
        portal,
        gem,
        0xffd271,
        Math.sin((i * PI) / 6) * 1.29,
        0.17,
        Math.cos((i * PI) / 6) * 1.29,
        0.08,
        0.17,
        0.08,
        "lit",
      );
    for (let i = 0; i < 2; i++)
      for (let s of [-1, 1])
        box(
          portal,
          0xffe799,
          s * 0.29,
          1.26 + i * 0.45,
          0,
          0.76,
          0.08,
          0.09,
          "lit",
        ).rotation.z = s * 0.62;
    glow(portal, 0, 1.6, 0, 0xff9b3c, 4);
    add(portal, new T.PointLight(0xffb545, 18, 7), 0, 1.7, 0);
    sky = group(scene);
    sky.name = "butsugen";
    sky.visible = false;
    for (let s of [-1, 1])
      for (let i = 0; i < 10; i++) {
        const u = (i - 4.5) / 5;
        shape(
          sky,
          orb,
          0x3f1c35,
          14 * u,
          s * (6.59 - u * u * 4.32),
          0,
          6.45,
          4.42,
          5.12,
        ).rotation.z = -s * u * 0.72;
        shape(
          sky,
          cone,
          0x341d34,
          14 * u,
          s * (10.75 - u * u * 5),
          -0.51,
          2.6,
          8.67,
          2.6,
        ).rotation.z = (s < 0 ? PI : 0) - s * u * 0.89;
      }
    shape(sky, orb, 0xffac41, 0, 0, 0, 26, 13, 10, "lit");
    shape(sky, orb, 0x120606, 0, 0, 4, 2, 12, 4, "lit");
    ring(sky, 0, 0, 0, 16, 0xffbf59).rotation.x = 0;
    if (field || f.village) {
      const skyDome = new T.Mesh(
        new T.SphereGeometry(88, 32, 18),
        new T.ShaderMaterial({
          side: T.BackSide,
          depthWrite: false,
          vertexShader:
            "varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
          fragmentShader: `varying vec3 dir;
      void main(){
        vec3 n=normalize(dir);
        vec3 colour=mix(vec3(.92,.79,.56),vec3(.052,.27,.58),smoothstep(-.12,.75,n.y));
        vec2 cloud=n.xz/max(.09,n.y);
        float plume=sin(cloud.x*3.+sin(cloud.y*5.))*.32+sin(cloud.y*7.+sin(cloud.x*4.))*.29+sin(cloud.x*7.+cloud.y*11.)*.16;
        colour=mix(colour, vec3(.98,.91,.78), smoothstep(.14,.72,plume)*smoothstep(.12,.55,n.y)*.58);
        // The broken aqueduct follows the far horizon, outside the play area.
        float yaw=atan(n.x,-n.z);
        float farRidge=.19+.044*sin(9.*yaw)+.029*sin(24.*yaw+.7)+.017*sin(47.*yaw)+.008*sin(94.*yaw);
        colour=mix(colour,vec3(.43,.53,.57),1.-smoothstep(farRidge,farRidge+.006,n.y));
        float arc=yaw*8.594367;
        float pier=abs(fract(arc)-.5);
        float spring=.15+sqrt(max(0.,.42*.42-pier*pier))*.118;
        float arch=n.y<.15 ? step(.41,pier) : step(spring,n.y);
        float broken=step(-.56,sin(floor(arc)*.86+.7));
        float crown=.221+.027*step(.439,pier);
        float span=arch*step(n.y,crown)*broken;
        ${f.safe ? "colour=mix(colour,vec3(.96,.51,.31),.27*(1.-smoothstep(.04,.62,n.y)));" : "colour=mix(colour,vec3(.245,.322,.355)+.14*step(.212,n.y),span);"}
        float ridge=.102+.029*sin(6.*yaw)+.017*sin(27.*yaw)+.012*sin(87.*yaw);
        colour=mix(colour,vec3(.18,.298,.25),1.-smoothstep(ridge,ridge+.007,n.y));
        float sun=max(0.,dot(n,normalize(vec3(.37,.48,-1.))));
        colour+=vec3(1.,.78,.32)*(.8*pow(sun,33.)+1.6*smoothstep(.996,.998,sun));
        ${
          f.village
            ? `float moon=max(0.,dot(n,normalize(vec3(-.18,.42,-1.))));
        colour=mix(vec3(.19,.139,.185),vec3(.009,.017,.056),smoothstep(.0,.65,n.y));
        vec2 st=n.xz/max(.15,n.y)*86.;
        float star=fract(sin(dot(floor(st),vec2(12.9898,78.233)))*43758.5453);
        colour+=vec3(.48,.62,.87)*step(.988,star)*(1.-smoothstep(.0,.16,length(fract(st)-.5)))*smoothstep(.15,.55,n.y);
        colour+=vec3(.56,.68,.81)*(.19*pow(moon,46.)+.95*smoothstep(.9964,.9969,moon));`
            : ""
        }
        gl_FragColor=vec4(colour,1.);
        #include <colorspace_fragment>
      }`,
        }),
      );
      skyDome.name = "firmament";
      skyDome.renderOrder = -20;
      scene.add(skyDome);
    }
    for (let e of f.enemies) monster(scene, e);
    for (const t of f.traps) trapModel(scene, t);
    prison = sealModel(scene);
    for (let i = 0; i < 42; i++)
      trail.push(
        shape(scene, gem, 0xffdd6c, 0, 0, 0, 0.062, 0.1, 0.062, "ghost"),
      );
    for (let i = 0; i < 158; i++)
      fireflies.push({
        x: r() * 28,
        z: r() * 28,
        y: r() * 5,
        speed: 0.34 + r() * 0.85,
      });
    let geom = new T.BufferGeometry();
    geom.setAttribute(
      "position",
      new T.Float32BufferAttribute(new Float32Array(fireflies.length * 3), 3),
    );
    particles = add(
      scene,
      new T.Points(
        geom,
        new T.PointsMaterial({
          color: ash ? 0xff6938 : 0xffdb8f,
          size: 1.6,
          sizeAttenuation: false,
          transparent: true,
          opacity: 0.71,
          depthWrite: false,
        }),
      ),
    );
  }
  const relative = new T.Vector3();
  function draw(f, p, time) {
    wind.value = time;
    const eye = p.eye > 0;
    cam.position.set(p.x, 1.56 + p.y + Math.sin(p.step) * 0.037, p.z);
    cam.rotation.set(p.pitch, -p.yaw, 0, "YXZ");
    cam.fov = 73 + (eye ? 6 : 0);
    cam.updateProjectionMatrix();
    light.color.set(eye ? 0x69dfff : 0xffddac);
    light.intensity = eye ? 16 : f.kind === 1 || f.safe ? 1.4 : 8.5;
    particles.material.color.set(
      eye
        ? 0xffdf87
        : [0xffdb8f, 0xfff6dc, 0xff6938, 0xffbfd5, 0xbedbff][f.kind],
    );
    wield(equipment, p, time, cam.aspect);
    for (const o of monuments) {
      sway(o, time, p);
      if (o.lamp) {
        o.lamp.intensity =
          5 + 0.51 * Math.sin(time * 8) + 0.24 * Math.cos(time * 14);
        o.halo.scale.setScalar(1.64 + 0.114 * Math.sin(time * 8));
      }
    }
    flash.intensity = p.reduced
      ? 0
      : p.gun && p.swing > 0.78
        ? 4.6
        : p.impact
          ? 1.8 * p.swing ** 3
          : 0;
    flash.color.set(!p.gun && p.blade ? 0x87edff : 0xffba63);
    fill.color.set(
      eye
        ? 0x77dcff
        : f.kind === 2
          ? 0xff8f51
          : f.kind === 1
            ? 0xd7f6ff
            : 0xffe4c3,
    );
    const lamps = scene.children.filter((c) => c.name === "sconce");
    const near = flames
      .filter((f) => dist(f, p) < 16)
      .sort((a, b) => dist(a, p) - dist(b, p));
    for (const { halo, x, z } of near)
      halo.scale.setScalar(
        2.51 + 0.2 * Math.sin(11 * time + x) + 0.095 * Math.sin(24 * time + z),
      );
    lamps.forEach((l, i) => {
      l.color.set(f.kind === 2 ? 0xff501b : 0xff922e);
      l.intensity = near[i]
        ? (23 + Math.sin(time * 11 + i) * 1.8 + Math.sin(time * 19 + i) * 1.6) *
          Math.max(0, 1 - dist(p, near[i]) / 16)
        : 0;
      if (near[i]) l.position.set(near[i].x, 2.37, near[i].z);
    });
    effects(f, p, time);
    const pos = particles.geometry.attributes.position;
    const wrap = (v) => v - 28 * Math.floor((v + 14) / 28);
    for (let i = 0; i < fireflies.length; i++) {
      const m = fireflies[i],
        u = m.speed * time;
      const y = m.y + u * [0.071, -0.23, 0.92, 0.23, -0.38][f.kind];
      pos.setXYZ(
        i,
        p.x + wrap(m.x - p.x + Math.sin(u)),
        ((y % 5) + 5) % 5,
        p.z + wrap(m.z - p.z + Math.cos(0.6 * u)),
      );
    }
    particles.frustumCulled = false;
    pos.needsUpdate = true;
    portal.rotation.y = Math.atan2(p.x - f.exit.x, p.z - f.exit.z);
    portal.position.y = 0.093 + 0.034 * Math.sin(time * 3);
    const dome = scene.getObjectByName("firmament");
    if (dome) dome.position.copy(cam.position);
    sky.visible = p.awake === true && eye && f.kind === 1;
    sky.position.set(p.x + 8, 10.56, p.z - 22);
    sky.rotation.y = -0.35;
    sky.scale.y = 1 - 0.89 * Math.pow(Math.max(0, Math.cos(time * 0.87)), 140);
    for (let { g, head, gaze, lid, o } of statues) {
      const d = dist(p, o);
      g.visible = !o.hidden && d > 0.91 && d < 37;
      if (!g.visible) continue;
      head.rotation.y = o.yaw;
      head.rotation.x = p.awake ? Math.atan2(0.86 - p.y, d) : 0.075;
      gaze.visible = !!p.awake;
      lid.visible = !p.awake;
      gaze.scale.y =
        1 - 0.97 * Math.pow(Math.max(0, Math.cos(time * 1.31 + o.z)), 62);
      head.position.y =
        2.46 + (p.awake ? 0.036 * Math.sin(time * 2.48 + o.x) : 0);
    }
    for (let e of f.enemies) pose(e, p, time);
    for (let e of p.fallen || []) pose(e, p, time);
    for (const t of f.traps) drawTrap(t, eye, time);
    prison.visible = !!p.lock;
    if (p.lock) {
      prison.position.set(p.lock.x, 0.021, p.lock.z);
      prison.scale.y = Math.min(1, 0.085 + p.lock.age * 3.4);
      prison.rotation.y = 0.019 * Math.sin(time * 2);
    }
    const path = eye ? [p, ...f.route(p).slice(1)] : [];
    trail.forEach((v, i) => {
      const j = Math.floor(i / 6),
        a = path[j],
        b = path[j + 1];
      v.visible = !!b;
      if (b) {
        const h = ((i % 6) + ((time * 3) % 1)) / 6;
        v.position.set(
          a.x + (b.x - a.x) * h,
          0.36 + 0.085 * Math.sin(time * 4 + i),
          a.z + (b.z - a.z) * h,
        );
      }
    });
    // Prevent near-camera particles, weapon-sized sprites and markers from filling the viewport.
    for (const o of props) if (o.mesh) o.mesh.visible = !o.open;

    portal.visible = dist(p, f.exit) > 1.02;
    cam.updateMatrixWorld();
    scene.traverse((o) => {
      if (!o.isSprite && !o.isPoints && o.renderOrder !== 5) return;
      if (o.isPoints) {
        o.material.size = eye ? 2.1 : 1.4;
        return;
      }
      o.getWorldPosition(relative).applyMatrix4(cam.matrixWorldInverse);
      if (o.isSprite) {
        const maxDepth = o.scale.x > 8 ? 10 : o.scale.x * 0.72;
        o.visible = relative.z < -Math.max(1.25, maxDepth);
      } else if (o.visible && relative.z > -0.54) o.visible = false;
    });
    web.render(scene, cam);
    if (!p.hideWeapon) {
      front.aspect = cam.aspect;
      front.updateProjectionMatrix();
      web.autoClear = false;
      web.clearDepth();
      web.render(hands, front);
      web.autoClear = true;
    }
  }
  return { build, draw, spawn: (e) => monster(scene, e) };
}
