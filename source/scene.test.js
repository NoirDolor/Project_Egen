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
import * as THREE from "three";
import { generate } from "./labyrinth.js";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import assert from "node:assert/strict";
let checked = 0;
class Check {
  setSize() {}
  render(scene, camera) {
    scene.updateMatrixWorld();
    scene.traverse((obj) => {
      assert(obj.matrixWorld.elements.every(Number.isFinite));
      if (obj.isMesh) {
        assert(obj.material);
        checked++;
      }
    });
  }
}
const ctx = {
  fillRect() {},
  createRadialGradient() {
    return { addColorStop() {} };
  },
};
const target = {
  CAGE,
  bolts,
  boltHeight,
  physical,
  trapPose,
  radius,
  rig,
  warning,
  pose,
  T: { ...THREE, WebGLRenderer: Check },
  point: ([x, z]) => ({ x: x * 4, z: z * 4 }),
  dist: (a, b) => Math.hypot(a.x - b.x, a.z - b.z),
  dirs: [
    [0, 1],
    [1, 0],
    [0, -1],
    [-1, 0],
  ],
  document: {
    createElement() {
      return { getContext: () => ctx };
    },
  },
  window: { addEventListener() {} },
  innerWidth: 1280,
  innerHeight: 720,
};
runInNewContext(
  readFileSync("render.js", "utf8")
    .replace(/^import [^;]+;/gm, "")
    .replaceAll("export ", ""),
  target,
);
const view = target.renderer({});
for (let n of [1, 2, 3, 4, 5, 7, 21]) {
  const f = generate(345, n);
  if (f.enemies.length)
    Object.assign(f.enemies[0], {
      aim: 0,
      velocity: 10,
      casting: true,
      wind: 0.72,
    });
  view.build(f);
  view.draw(
    f,
    {
      ...f.spawn,
      y: 0,
      pitch: 0,
      yaw: 0,
      step: 0,
      swing: 0.55,
      swingSide: -1,
      bursts: [
        {
          type: "kill",
          x: f.spawn.x,
          z: f.spawn.z - 4,
          age: 0.06,
          y: 1.4,
          life: 0.65,
        },
      ],
      eye: 1,
      awake: true,
    },
    3,
  );
  assert(f.traps.every((t) => t.mesh.visible));
  if (f.traps.length) f.traps[0].used = true;
  view.draw(
    f,
    {
      ...f.spawn,
      y: 0,
      pitch: 0,
      yaw: 0,
      step: 0,
      swing: 0.55,
      swingSide: -1,
      bursts: [
        {
          type: "kill",
          x: f.spawn.x,
          z: f.spawn.z - 4,
          age: 0.06,
          y: 1.4,
          life: 0.65,
        },
      ],
      eye: 1,
      awake: true,
    },
    4,
  );
  assert(!f.traps.length || !f.traps[0].mesh.visible);
  view.draw(
    f,
    {
      ...f.spawn,
      y: 0,
      pitch: 0,
      yaw: 0,
      step: 0,
      swing: 0.55,
      swingSide: -1,
      bursts: [
        {
          type: "kill",
          x: f.spawn.x,
          z: f.spawn.z - 4,
          age: 0.06,
          y: 1.4,
          life: 0.65,
        },
      ],
      eye: 0,
      awake: true,
    },
    5,
  );
  assert(f.traps.every((t) => !t.mesh.visible));
  for (const t of f.traps) {
    assert.equal(t.device.visible, false);
    assert(!t.array.visible);
    assert.equal(t.rest.visible, !t.used && physical(t));
  }
  const player = {
    ...f.spawn,
    y: 0,
    pitch: 0,
    yaw: 0,
    step: 0,
    swing: 0,
    eye: 0,
  };
  if (n === 2) {
    const a = f.traps.find((t) => t.type === 2);
    if (a) view.draw(f, { ...player, lock: { ...a, age: 1 } }, 5.1);
  }
  for (const t of f.traps.filter(physical)) {
    t.used = true;
    t.clock = 0.17;
    view.draw(f, player, 5.2);
    assert(t.device.visible && !t.strike.visible && !t.mesh.visible);
    t.clock = t.type === 0 ? 0.65 : 0.49;
    view.draw(f, player, 5.8);
    assert(t.strike.visible && t.strike.scale.y > 0.95);
    t.clock = null;
    view.draw(f, player, 6.2);
    assert(!t.device.visible);
  }
  if (f.stations[0]?.mesh) {
    f.stations[0].open = true;
    const chest = f.stations[0];
    f.stations = [];
    view.draw(
      f,
      { ...f.spawn, y: 0, pitch: 0, yaw: 0, step: 0, swing: 0, eye: 0 },
      6,
    );
    assert(!chest.mesh.visible);
  }
}
console.log(
  "Validated scene transforms across seven floors:",
  checked,
  "meshes",
);
