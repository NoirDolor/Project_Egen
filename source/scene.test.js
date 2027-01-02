import { strokes } from "./impact.js";
import { arsenal, wield, landmarks, sway } from "./models.js";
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
let checked = 0,
  revealed;
class Check {
  setSize() {}
  clearDepth() {}
  render(scene, camera) {
    scene.updateMatrixWorld();
    const sky = scene.getObjectByName("butsugen");
    if (sky) revealed = sky.visible;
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
  strokes,
  arsenal,
  wield,
  landmarks,
  sway,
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
  assert.equal(revealed, f.kind === 1);
  if (f.kind === 1) {
    for (const awake of [false, undefined, true]) {
      const hero = {
        ...f.spawn,
        awake,
        eye: 3,
        step: 0,
        pitch: 0,
        y: 0,
        yaw: 0,
        bursts: [],
        swing: 0,
      };
      view.draw(f, hero, 3.5);
      assert.equal(revealed, awake === true);
    }
  }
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
  assert.equal(revealed, false);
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
  if (f.safe) {
    const [shrine, market, monk, gate] = f.stations;
    assert(
      shrine.mesh.getObjectByName("drop") &&
        monk.mesh.getObjectByName("torso") &&
        gate.mesh.getObjectByName("wheel"),
    );
    assert.equal(market.art, undefined);
  }
  if (f.stations[0]?.kind === "relic") {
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

// Sample the complete stroke, including projected wrist and barrel positions.
const models = arsenal();
const v = new THREE.Vector3();
for (const aspect of [4 / 3, 16 / 9, 21 / 9]) {
  for (let type = 0; type < 3; type++)
    for (const side of [-1, 1]) {
      for (let j = 0; j <= 24; j++) {
        const swing = 1 - j / 24;
        const p = {
          swing,
          swingSide: side,
          gun: type === 2,
          blade: type === 1,
          step: 0,
          eye: 1,
        };
        const g = wield(models, p, 1, aspect);
        assert.equal(g, models[type]);
        assert.equal(models.filter((m) => m.visible).length, 1);
        g.updateMatrixWorld();
        const sleeve = g.getObjectByName("sleeve");
        v.set(0, 1, 0).applyMatrix4(sleeve.matrixWorld);
        assert(v.y < -0.6 && v.z < -0.23);
        if (type === 2)
          assert.equal(g.getObjectByName("fire").visible, swing > 0.78);
        g.traverseVisible((o) => {
          if (!o.isMesh) return;
          const a = o.geometry.attributes.position;
          for (let i = 0; i < a.count; i++) {
            v.fromBufferAttribute(a, i).applyMatrix4(o.matrixWorld);
            assert(v.z < -0.08 && Number.isFinite(v.x + v.y + v.z));
          }
        });
      }
    }
}
wield(models, { hideWeapon: true }, 1, 1.5);
assert(models.every((m) => !m.visible));
console.log(
  "450 sampled weapon poses, muzzle flash timing, foreground camera clearance and hide toggle passed",
);

// Exercise the actual instanced combat layer with all four rig variants.
import { contact, fall, fadeCombat } from "./impact.js";
const arena = generate(345, 2);
const player = {
  ...arena.spawn,
  y: 0,
  eye: 0,
  yaw: 0,
  pitch: 0,
  step: 0,
  swingSide: 1,
  swing: 1,
  contacts: [],
  fallen: [],
  bursts: [],
};
arena.enemies = [0, 1, 2, 3].map((type, i) => ({
  x: player.x + i - 0.9,
  z: player.z - 3.8,
  type,
  flash: 0.19,
  wind: 0.5,
}));
view.build(arena);
const twin = { ...arena.enemies[0], flash: 0 };
rig(twin);
pose(twin, player, 0);
for (const e of arena.enemies) {
  player.gun = e.type === 1;
  player.lethal = true;
  const b = contact(player, e);
  b.gain = 8;
  b.shade = e.type === 2;
  fall(player, e);
}
arena.enemies = [];
const bodies = player.fallen.slice();
view.draw(arena, player, 0.01);
assert.notEqual(
  twin.surfaces[0][0].material,
  bodies[0].surfaces[0][0].material,
);
assert.equal(twin.surfaces[0][0].material, twin.surfaces[0][1]);
let count = 0;
for (let i = 0; i < 68; i++) {
  fadeCombat(player, 1 / 60);
  const t = (i + 1) / 60;
  view.draw(arena, player, t);
  strokes(player, (a, b, w, c) => {
    assert(Number.isFinite(a.x + a.y + a.z + b.x + b.y + b.z + w + c));
    assert(w > 0 && w < 0.12);
    count++;
  });
  if (i === 2) {
    let normal = 0,
      low = 0;
    strokes(player, () => normal++);
    player.reduced = true;
    strokes(player, () => low++);
    assert(low > 0 && low < normal);
    player.reduced = false;
  }
  if (i === 14) {
    // No effect transform can accumulate from one draw call to the next.
    for (const e of player.fallen) {
      const previous = e.joints.body.matrixWorld.clone();
      pose(e, player, t);
      e.mesh.updateMatrixWorld();
      assert(previous.equals(e.joints.body.matrixWorld));
    }
  }
}
assert(count > 1000);
assert(
  !player.fallen.length &&
    !player.contacts.length &&
    bodies.every((e) => !e.mesh.parent),
);
console.log(
  "All four death sequences, isolated hit tints, reduced effects and cleanup passed across",
  count,
  "impact strokes",
);
