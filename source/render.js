import hollowUrl from "./hollow.webp?inline";
import impUrl from "./imp.webp?inline";
import ashUrl from "./ash.webp?inline";
import keeperUrl from "./keeper.webp?inline";
import stoneUrl from "./masonry.webp?inline";
import * as T from "three";
import { point, dist, dirs } from "./labyrinth.js";
const PI = Math.PI;
const cube = new T.BoxGeometry(),
  gem = new T.OctahedronGeometry(),
  cone = new T.ConeGeometry(0.5, 1, 7),
  hoop = new T.TorusGeometry(1, 0.034, 5, 36),
  orb = new T.IcosahedronGeometry(0.5, 1);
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
  root.rotation.y = o.x < 12 ? 0.62 : -0.62;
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
  if (o.kind === "travel") {
    ring(root, 0, 1.62, 0.1, 0.48, cloth).rotation.x = 0;
    shape(root, gem, cloth, 0, 1.62, 0.12, 0.15, 0.35, 0.1, "lit");
  } else if (o.kind === "shrine") {
    shape(root, cone, gold, 0, 1.19, 0.3, 1, 0.33, 1).rotation.x = PI;
    ring(root, 0, 1.36, 0.3, 0.44, cloth);
    shape(root, gem, cloth, 0, 1.73, 0.3, 0.19, 0.31, 0.19, "lit");
    glow(root, 0, 1.61, 0.46, cloth, 1.6);
  } else {
    shape(root, cone, cloth, 0, 1.21, -0.33, 1.19, 1.46, 0.92);
    shape(root, orb, 0xc39371, 0, 1.79, -0.31, 0.51, 0.56, 0.53);
    box(root, ink, 0, 1.81, -0.1, 0.49, 0.109, 0.14);
    if (o.kind === "monk")
      shape(root, cone, 0xba8a45, 0, 2.11, -0.32, 1.05, 0.39, 1.05);
    else
      for (let s of [-1, 1]) {
        box(
          root,
          0xbdc3cd,
          s * 0.89,
          1.57,
          0.15,
          0.11,
          0.96,
          0.066,
        ).rotation.z = -s * 0.28;
        box(root, gold, s * 0.8, 1.23, 0.15, 0.41, 0.07, 0.11);
      }
  }
  for (let i = 0; i < 3; i++) {
    const x = -1 + i * 0.17,
      h = 0.23 + i * 0.055;
    box(root, 0xf4deb3, x, 1.05 + h / 2, 0.42, 0.1, h, 0.1);
    shape(root, gem, 0xffad44, x, 1.12 + h, 0.42, 0.036, 0.08, 0.036, "lit");
  }
}
function special(g, t, flame) {
  // Briar imp: low, skittering forest beast with a thorn crown.
  if (t === 1) {
    shape(g, orb, 0x315644, 0, 0.58, -0.14, 1.06, 0.87, 1.42);
    shape(g, orb, 0x6d913e, 0, 0.79, 0.41, 0.96, 0.74, 0.77);
    shape(g, orb, 0x1e2828, 0, 0.67, 0.69, 0.58, 0.35, 0.4);
    for (let s of [-1, 1]) {
      for (let j of [-1, 1]) {
        box(g, 0x354327, s * 0.45, 0.33, j * 0.4, 0.21, 0.68, 0.26).rotation.z =
          s * 0.25;
        shape(
          g,
          cone,
          0xb1c377,
          s * 0.52,
          0.12,
          j * 0.4 + 0.13,
          0.19,
          0.36,
          0.19,
        ).rotation.x = 1.45;
      }
      box(
        g,
        flame,
        s * 0.21,
        0.86,
        0.744,
        0.19,
        0.065,
        0.08,
        "lit",
      ).rotation.z = s * 0.33;
      shape(
        g,
        cone,
        0xe1d294,
        s * 0.24,
        0.57,
        0.78,
        0.11,
        0.28,
        0.13,
      ).rotation.x = PI;
      for (let i = 0; i < 3; i++)
        shape(
          g,
          cone,
          0x96be43,
          s * (0.27 + i * 0.08),
          1.17 - i * 0.12,
          0.19 - i * 0.24,
          0.24,
          0.81,
          0.2,
        ).rotation.z = -s * (0.56 + i * 0.36);
    }
  } else if (t === 2) {
    // Ash eater: split basalt shoulders and a furnace mouth.
    const basalt = 0x463239;
    shape(g, orb, basalt, 0, 1.34, 0, 1.64, 1.79, 1.18);
    shape(g, orb, flame, 0, 1.59, 0.53, 0.79, 0.74, 0.19, "lit");
    for (let i = -1; i <= 1; i++)
      box(g, 0x211a24, i * 0.18, 1.55, 0.65, 0.089, 0.61, 0.1);
    for (let s of [-1, 1]) {
      shape(g, orb, basalt, s * 0.86, 1.74, 0.01, 0.89, 0.87, 1.03);
      shape(
        g,
        cone,
        0x392930,
        s * 0.97,
        2.21,
        -0.1,
        0.55,
        1.13,
        0.58,
      ).rotation.z = -s * 0.45;
      box(g, flame, s * 0.92, 1.37, 0.05, 0.47, 0.23, 0.56, "lit");
      shape(g, orb, basalt, s * 0.97, 0.91, 0.2, 0.77, 0.98, 0.9);
      box(g, basalt, s * 0.36, 0.44, 0, 0.52, 0.85, 0.73);
      box(g, flame, s * 0.36, 0.38, 0, 0.53, 0.067, 0.74, "lit");
      box(g, flame, s * 0.16, 2.04, 0.29, 0.17, 0.059, 0.15, "lit");
    }
    glow(g, 0, 1.58, 0.71, 0xff4105, 1.75);
  }
}

const billboard = new T.PlaneGeometry(1, 1);
const paintings =
  typeof Image === "undefined"
    ? []
    : [hollowUrl, impUrl, ashUrl, keeperUrl].map((url) => {
        const tex = new T.TextureLoader().load(url);
        tex.colorSpace = T.SRGBColorSpace;
        tex.magFilter = T.NearestFilter;
        return new T.MeshBasicMaterial({
          map: tex,
          alphaTest: 0.44,
          side: T.DoubleSide,
        });
      });
export function monster(scene, e) {
  const root = group(scene, e.x, 0, e.z);
  shadow(root, e.type === 2 ? 3.65 : 2.6, 2);
  buildModel(root, e);
  e.model = e.mesh;
  e.mesh = root;
  if (paintings[e.type]) {
    let h = [2.35, 1.43, 2.73, 3.49][e.type];
    e.art = add(
      root,
      new T.Mesh(billboard, paintings[e.type]),
      0,
      h / 2 + 0.04,
      0,
    );
    e.art.scale.set(h, h, 1);
  }
}
function buildModel(scene, e) {
  const g = group(scene, 0, 0, 0),
    t = e.type,
    flame = [0xff4931, 0xacff82, 0xff8746, 0xffdd88][t],
    skin = [0x503d61, 0x435b50, 0x732f28, 0x493233][t];
  e.mesh = g;

  if (t === 1 || t === 2) {
    special(g, t, flame);
    return;
  }
  shape(g, cone, skin, 0, 0.78, 0, 1.3, 1.9, 1);
  shape(g, orb, skin, 0, 1.55, 0, 1, 1.08, 0.92);
  box(g, 0x100c1d, 0, 1.49, 0.34, 0.65, 0.54, 0.31);
  for (let s of [-1, 1]) {
    box(g, flame, s * 0.13, 1.56, 0.504, 0.16, 0.048, 0.06, "lit").rotation.z =
      s * 0.3;
    shape(
      g,
      cone,
      t === 3 ? 0xd5a659 : 0xab9d83,
      s * 0.35,
      2,
      0.06,
      0.19,
      0.6 + t * 0.12,
      0.17,
    ).rotation.z = -s * (t === 1 ? 1.15 : 0.48);
    shape(g, orb, skin, s * 0.46, 1.15, 0, 0.38, 0.41, 0.54);
    box(g, skin, s * 0.54, 0.88, 0.12, 0.2, 0.65, 0.22).rotation.x = -0.4;
    shape(g, gem, 0xd0b894, s * 0.54, 0.66, 0.39, 0.11, 0.16, 0.39);
    for (let j = 0; j < 3; j++)
      box(
        g,
        0x997256,
        s * (0.19 + j * 0.03),
        1.17 - j * 0.12,
        0.28,
        0.36,
        0.045,
        0.06,
      ).rotation.z = s * 0.45;
  }
  shape(g, gem, flame, 0, 1.08, 0.37, 0.08, 0.17, 0.08, "lit");
  glow(g, 0, 1.52, 0.58, flame, 0.85);
  if (t === 3) {
    ring(g, 0, 1.8, -0.32, 0.78, flame).rotation.x = 0;
    g.scale.setScalar(1.48);
    for (let s of [-1, 1]) {
      box(g, 0x9a7849, s * 0.55, 1.27, 0.04, 0.59, 0.25, 0.66).rotation.z =
        -s * 0.4;
      shape(g, cone, 0xebc479, s * 0.54, 1.6, 0.03, 0.19, 0.71, 0.21);
    }
    box(g, 0xcf964d, 0.81, 1.19, 0.39, 0.073, 2.44, 0.073);
    shape(g, gem, flame, 0.81, 2.55, 0.39, 0.16, 0.37, 0.16, "lit");
    for (let i = -2; i <= 2; i++)
      box(
        g,
        0xdab454,
        i * 0.15,
        2.08,
        0.19,
        0.073,
        0.63 - Math.abs(i) * 0.14,
        0.1,
      );
  } else {
    for (let i = -2; i <= 2; i++)
      shape(
        g,
        cone,
        0x392949,
        i * 0.23,
        0.56,
        0.025,
        0.29,
        0.98 - 0.12 * Math.abs(i),
        0.38,
      ).rotation.z = PI + i * 0.08;
    ring(g, 0, 1.58, -0.3, 0.62, 0x9b557f).rotation.x = 0;
  }
  if (t === 1) g.scale.setScalar(0.76);
  e.mesh = g;
}
function weapon(cam, gun) {
  const g = group(cam);
  if (gun) {
    box(g, 0x483531, 0, -0.07, 0, 0.074, 0.18, 0.08).rotation.x = -0.33;
    box(g, 0x5c606b, 0, 0.05, -0.135, 0.076, 0.085, 0.4);
    box(g, 0xa08a5c, 0, 0.03, -0.07, 0.118, 0.104, 0.134);
    box(g, 0xe4b16a, 0, 0.1, -0.309, 0.014, 0.02, 0.02);
  } else {
    box(g, 0x48261e, 0, -0.12, 0, 0.05, 0.25, 0.05);
    box(g, 0xa37a45, 0, 0, 0, 0.34, 0.038, 0.052);
    shape(g, gem, 0xf4aa4b, 0, 0, 0.028, 0.045, 0.055, 0.025, "lit");
    for (let s of [-1, 1]) {
      box(g, 0x785432, s * 0.165, 0.02, 0, 0.03, 0.08, 0.043).rotation.z =
        -s * 0.44;
      box(
        g,
        s === 1 ? 0xb1babd : 0x788293,
        s * 0.021,
        0.31,
        0,
        0.042,
        0.56,
        0.035,
        "tile",
      ).rotation.y = -s * 0.32;
      box(g, 0xe0e3df, s * 0.044, 0.31, 0, 0.007, 0.56, 0.012);
    }
    shape(g, cone, 0xbac0c8, 0, 0.67, 0, 0.098, 0.16, 0.043);
    for (let i = 0; i < 28; i++)
      box(
        g,
        0x763b21,
        0.07 * Math.random() - 0.035,
        0.04 + Math.random() * 0.53,
        0.023,
        0.011,
        0.021,
        0.005,
      );
  }
  box(g, 0x443633, 0, -0.122, 0.02, 0.11, 0.135, 0.11);
  box(g, 0x625355, 0.036, -0.194, 0.08, 0.13, 0.15, 0.14).rotation.x = -0.58;
  return g;
}
export function renderer(canvas) {
  const web = new T.WebGLRenderer({ canvas, antialias: false }),
    cam = new T.PerspectiveCamera(73, 1, 0.025, 115);
  const light = add(
    cam,
    new T.PointLight(0xffdba1, 13, 10),
    -0.34,
    0.27,
    -0.49,
  );
  const sword = weapon(cam, false),
    gun = weapon(cam, true);
  let props, scene, flames, trail, portal, particles, statues, sky, prison;
  const size = () => {
    cam.aspect = innerWidth / innerHeight;
    cam.updateProjectionMatrix();
    const scale = Math.min(1, 1600 / innerWidth, 900 / innerHeight);
    web.setSize(innerWidth * scale, innerHeight * scale, false);
  };
  size();
  window.addEventListener("resize", size);
  function build(f) {
    if (scene)
      scene.traverse((o) => {
        if (o.isInstancedMesh) o.dispose();
        if (o.isPoints) {
          o.geometry.dispose();
          o.material.dispose();
        }
      });
    scene = new T.Scene();
    scene.add(cam);
    flames = [];
    trail = [];
    statues = [];
    const k = f.kind,
      field = k === 1,
      ash = k === 2,
      r = f.r;
    const wall = [0xdfebff, 0x556957, 0xffb597, 0xffe3b6][k],
      ground = [0x939199, 0x86a555, 0x884e43, 0xab967a][k],
      fog = [0x243552, 0xb8dfeb, 0x672723, 0x664344][k];
    scene.background = new T.Color(fog);
    scene.fog = new T.FogExp2(fog, field ? 0.031 : 0.054);
    add(
      scene,
      new T.HemisphereLight(
        field ? 0xfff6d2 : 0xbddaff,
        ash ? 0xc34526 : 0x554563,
        field ? 2.2 : 1.05,
      ),
    );
    add(
      scene,
      new T.DirectionalLight(field ? 0xffedaa : 0x8baeff, field ? 2 : 0.85),
      6,
      11,
      4,
    );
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
    for (let [i, j] of f.queue) {
      let { x, z } = point([i, j]);
      place(cube, ground, x, -0.1, z, 4, 0.2, 4, field ? null : "tile");
      if (!field) place(cube, wall, x, 5.25, z, 4, 0.25, 4, "stone");
      for (let [a, b] of dirs) {
        if (f.open(i + a, j + b)) continue;
        let u = x + 2 * a,
          v = z + 2 * b,
          rot = a ? PI / 2 : 0;
        if (field) {
          for (let q = -1; q <= 1; q++)
            place(
              orb,
              wall,
              u + q * b * 1.35 + a,
              0.9,
              v + q * a * 1.35 + b,
              3,
              3 + r() * 3,
              3,
            );
          if (r() < 0.5) {
            place(cube, 0x594335, u + a, 3, v + b, 0.5, 6, 0.5);
            place(cone, 0x254f37, u + a, 6, v + b, 4, 7, 4);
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
        if (r() < 0.23 || j === f.size - 3) {
          let tx = u - 0.3 * a,
            tz = v - 0.3 * b;
          place(cube, 0x372822, tx, 1.83, tz, 0.14, 0.77, 0.14);
          place(cube, 0xb17943, tx, 2.1, tz, 0.31, 0.13, 0.31);
          place(gem, 0xffdf76, tx, 2.39, tz, 0.14, 0.4, 0.14, "lit");
          glow(scene, tx, 2.4, tz, 0xff761c, 2.8);
          flames.push([tx, tz]);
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
      const density = field ? 35 : 6;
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
      if (!field && r() < 0.35)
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
      if (
        !f.safe &&
        (r() < 0.085 || (i === Math.round(f.spawn.x / 4) && j === f.size - 4))
      ) {
        const g = group(scene, x + 1.32, 0, z - 1.36);
        box(g, wall, 0, 0.4, 0, 0.88, 0.8, 0.88, "tile");
        shape(g, cone, wall, 0, 1.57, 0, 1.17, 2.1, 1.17);
        shape(g, orb, wall, 0, 2.46, 0, 0.85, 0.96, 0.85);
        let eye = shape(
          g,
          gem,
          0xff6029,
          0,
          2.48,
          0.41,
          0.22,
          0.09,
          0.04,
          "lit",
        );
        for (let s of [-1, 1]) {
          box(g, wall, s * 0.33, 1.66, 0.16, 0.22, 1.08, 0.36).rotation.z =
            -s * 0.25;
          box(g, 0x8e7652, s * 0.19, 1.72, 0.39, 0.33, 0.061, 0.1).rotation.z =
            s * 0.44;
        }
        statues.push({ g, eye });
      }
    }
    for (let { geo, m, list } of batches.values()) {
      const batch = new T.InstancedMesh(geo, m, list.length);
      list.forEach((v, i) => batch.setMatrixAt(i, v));
      scene.add(batch);
    }
    for (let q = 0; q < 3; q++) add(scene, new T.PointLight(0xff8625, 0, 7));
    props = f.stations;
    for (const o of props) stall(scene, o);
    if (f.safe) {
      for (let i = 0; i < 16; i++) {
        box(scene, 0x732a26, 12, 0.018, 4.5 + i, 2.75, 0.03, 1.01);
        for (let s of [-1, 1])
          box(
            scene,
            0xd09b58,
            12 + s * 1.2,
            0.039,
            4.5 + i,
            0.052,
            0.015,
            1.01,
          );
      }
      for (let z of [6, 12, 18])
        for (let x of [10, 14]) {
          box(scene, 0x684c2b, x, 4.52, z, 0.05, 1.18, 0.05);
          shape(scene, orb, 0xffb96b, x, 3.83, z, 0.53, 0.81, 0.53, "lit");
          glow(scene, x, 3.83, z, 0xffa240, 2);
        }
    }
    const p = f.exit;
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
    shape(sky, orb, 0xffac41, 0, 0, 0, 26, 13, 10, "lit");
    shape(sky, orb, 0x120606, 0, 0, 4, 2, 12, 4, "lit");
    ring(sky, 0, 0, 0, 16, 0xffbf59).rotation.x = 0;
    if (field) glow(scene, 18, 30, -23, 0xffffbe, 46);
    for (let e of f.enemies) monster(scene, e);
    for (let t of f.traps) {
      t.mesh = group(scene, t.x, 0, t.z);
      for (let i = 0; i < 6; i++) {
        const a = (i * PI) / 3;
        box(
          t.mesh,
          0xff6835,
          0.92 * Math.sin(a),
          0.08,
          0.92 * Math.cos(a),
          0.12,
          0.046,
          0.2,
          "lit",
        ).rotation.y = a;
      }
      t.warn = ring(t.mesh, 0, 0.12, 0, 1.18, 0xff2635, "ghost");
      shape(t.warn, gem, 0xff3740, 0, 0, -0.9, 0.12, 0.12, 0.53, "ghost");
    }
    prison = ring(scene, 0, 0.2, 0, 2.95, 0xff4146);
    for (let i = 0; i < 28; i++)
      box(
        prison,
        0xff4146,
        Math.cos((i * PI) / 14),
        Math.sin((i * PI) / 14),
        -0.41,
        0.008,
        0.008,
        0.93,
        "lit",
      );
    for (let i = 0; i < 42; i++)
      trail.push(
        shape(scene, gem, 0xffdd6c, 0, 0, 0, 0.062, 0.1, 0.062, "ghost"),
      );
    let geom = new T.BufferGeometry();
    geom.setAttribute(
      "position",
      new T.Float32BufferAttribute(
        Array.from({ length: 1800 }, () => r() * 36 - 18),
        3,
      ),
    );
    particles = add(
      scene,
      new T.Points(
        geom,
        new T.PointsMaterial({ color: ash ? 0xff6938 : 0xffdb8f, size: 0.04 }),
      ),
    );
  }
  const relative = new T.Vector3();
  function draw(f, p, time) {
    const eye = p.eye > 0;
    cam.position.set(p.x, 1.56 + p.y + Math.sin(p.step) * 0.037, p.z);
    cam.rotation.set(p.pitch, -p.yaw, 0, "YXZ");
    cam.fov = 73 + (eye ? 6 : 0);
    cam.updateProjectionMatrix();
    light.color.set(eye ? 0x69dfff : 0xffddac);
    light.intensity = eye ? 29 : 13;
    const held = p.gun ? gun : sword;
    sword.visible = !p.gun;
    gun.visible = p.gun;
    const hit = Math.sin(p.swing * PI);
    held.position.set(
      0.32 - (p.gun ? 0 : 0.56 * hit),
      -0.295 + Math.sin(p.step) * 0.016 + 0.07 * hit,
      -0.49,
    );
    held.rotation.set(
      p.gun ? hit * 0.45 : -0.64 - hit * 0.45,
      0,
      p.gun ? 0 : -0.28 + hit * 1.22,
    );
    const lamps = scene.children.filter(
      (c) => c.isPointLight && c.parent === scene,
    );
    const near = flames
      .map(([x, z]) => ({ x, z }))
      .sort((a, b) => dist(a, p) - dist(b, p));
    lamps.forEach((l, i) => {
      l.intensity = near[i] ? 19 + Math.sin(time * 16 + i) * 2 : 0;
      if (near[i]) l.position.set(near[i].x, 2.37, near[i].z);
    });
    particles.position.set(p.x, Math.sin(time * 0.48) * 2, p.z);
    portal.rotation.y = Math.atan2(p.x - f.exit.x, p.z - f.exit.z);
    portal.position.y = 0.04 + 0.04 * Math.sin(time * 3);
    sky.visible = p.awake && f.kind === 1;
    sky.position.set(p.x, 11, p.z - 22);
    for (let { g, eye } of statues) {
      eye.visible = p.awake;
      if (p.awake) g.lookAt(p.x, 0, p.z);
    }
    for (let e of f.enemies) {
      const bob =
        e.type === 1
          ? Math.abs(Math.sin(time * 11)) * 0.12
          : e.type === 2
            ? 0.014
            : 0.11 + 0.08 * Math.sin(time * 3 + e.z);
      e.mesh.position.set(e.x, 0, e.z);
      e.model.position.y = bob;
      const usePainting = !!(p.painted && e.art?.material.map.image?.width);
      e.model.visible = !usePainting;
      if (e.art) {
        e.art.visible = usePainting;
        e.art.position.y = e.art.scale.y / 2 + 0.025 + bob;
      }
      e.mesh.visible = dist(p, e) > (e.type === 3 ? 0.94 : 0.73);
      e.mesh.lookAt(p.x, 0, p.z);
      e.mesh.rotation.x = e.flash > 0 ? -0.18 : 0;
      if (usePainting && e.flash > 0) e.art.position.z = -0.14;
      else if (e.art) e.art.position.z = 0;
    }
    for (let t of f.traps) {
      t.warn.visible = eye;
      t.warn.children[0].visible = eye;
      t.mesh.visible = !t.used && eye;
    }
    prison.visible = !!p.lock;
    if (p.lock) prison.position.set(p.lock.x, 0.06, p.lock.z);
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
    for (const { g } of statues)
      g.visible = Math.hypot(g.position.x - p.x, g.position.z - p.z) > 0.79;
    portal.visible = dist(p, f.exit) > 1.02;
    cam.updateMatrixWorld();
    scene.traverse((o) => {
      if (!o.isSprite && !o.isPoints && o.renderOrder !== 5) return;
      if (o.isPoints) {
        o.material.size = 0.021;
        return;
      }
      o.getWorldPosition(relative).applyMatrix4(cam.matrixWorldInverse);
      if (o.isSprite) o.visible = relative.z < -0.76;
      else if (o.visible && relative.z > -0.54) o.visible = false;
    });
    web.render(scene, cam);
  }
  return { build, draw, spawn: (e) => monster(scene, e) };
}
