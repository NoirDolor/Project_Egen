import assert from "node:assert/strict";
import { fight, initFighter, stagger, warning } from "./combat.js";
import { direction, foley, creatureSound } from "./soundscape.js";
const move = (o, x, z) => {
  o.x += x;
  o.z += z;
};
function setup(type, z) {
  const e = { type, x: 0, z: 0 },
    p = { x: 0, y: 0, z, yaw: 0 },
    f = { n: 1, visible: () => true },
    hits = [],
    events = [];
  initFighter(e);
  e.delay = 0;
  const advance = (n) => {
    for (let i = 0; i < n; i++)
      fight(
        e,
        f,
        p,
        0.01,
        move,
        (d) => hits.push(d),
        (event) => events.push(event),
      );
  };
  advance(1);
  assert(e.casting);
  const points = [];
  warning(e, (x, z) => points.push([x, z]));
  assert(points.every(([x, z]) => Number.isFinite(x + z)));
  assert(points.length >= 18);
  return { e, p, f, hits, advance, events };
}
for (const [type, z, frames] of [
  [0, 1.6, 62],
  [1, 3.8, 96],
  [2, 2.6, 103],
  [3, 3.6, 97],
]) {
  const a = setup(type, z);
  a.advance(frames);
  assert.equal(a.hits.length, 1, "standing still should take a hit");
  const b = setup(type, z);
  if (type === 0) b.p.z = -1.4;
  if (type === 1) b.p.x = 2.3;
  if (type === 2) b.p.y = 0.68;
  if (type === 3) b.p.z = 4.7;
  b.advance(frames);
  assert.equal(b.hits.length, 0, "evading must prevent the hit");
  if (type === 1) {
    assert(Math.abs(b.e.x) < 0.001 && b.e.z > 3 && b.e.arc === 0);
  }
  if (type === 3) {
    assert(a.e.follow && b.e.follow);
    b.p.z = 1.9;
    b.advance(67);
    a.advance(67);
    assert.equal(b.hits.length, 0);
    assert.equal(a.hits.length, 2);
  }
  const c = setup(type, z);
  c.f.visible = () => false;
  c.advance(170);
  assert.equal(c.hits.length, 0, "walls block committed attacks");
  const d = setup(type, z);
  assert.equal(stagger(d.e, d.p, move), type < 2);
  if (type < 2) {
    assert(!d.e.casting);
    assert(!stagger(d.e, d.p, move));
    d.advance(64);
    assert.equal(d.hits.length, 0);
  }
}
let active = 0;
function node() {
  const param = () => ({
    setValueAtTime() {},
    exponentialRampToValueAtTime() {},
  });
  return {
    gain: param(),
    frequency: param(),
    pan: {},
    Q: {},
    connect(next) {
      return next;
    },
    start() {
      active++;
    },
    stop() {
      active--;
    },
  };
}
const ctx = {
  state: "running",
  sampleRate: 22050,
  currentTime: 0,
  createBuffer: () => ({ getChannelData: () => new Float32Array(100) }),
  createBufferSource: node,
  createStereoPanner: node,
  createGain: node,
  createBiquadFilter: node,
};
const hero = { x: 0, z: 0, yaw: 0 },
  enemy = { x: 3, z: -4, type: 2 };
assert(direction(hero, enemy) > 0);
hero.yaw = Math.PI;
assert(direction(hero, enemy) < 0);
for (const act of ["call", "strike", "warn", "land"])
  creatureSound(ctx, hero, enemy, act);
foley(ctx, 1000, 400, 0.25, 0.11);
assert.equal(active, 0);
console.log(
  "Four enemy attacks, counterplay, wall cover, stagger, directional audio and cleanup passed",
);
import { contactSound } from "./soundscape.js";
for (const type of [0, 1, 2, 3]) {
  for (const result of [
    { gun: true, kill: true, gain: 2 },
    { brace: true },
    { cancel: true },
    {},
  ]) {
    contactSound(ctx, hero, { ...enemy, type }, result);
    assert.equal(active, 0);
  }
}
import { landing, footprints, fadeCombat } from "./impact.js";
for (const [type, outer, radii] of [
  [0, false, [2.35]],
  [1, false, [1.03]],
  [2, false, [3.45]],
  [3, false, [4.35]],
  [3, true, [2.35, 5.35]],
]) {
  const e = { type, follow: outer, x: 13, z: 9, aim: 0.43 },
    p = { landings: [], contacts: [], fallen: [] };
  landing(p, e);
  e.follow = !outer;
  assert.deepEqual(p.landings[0].radii, radii);
  let checked = 0;
  footprints(p, (a, b) => {
    for (const q of [a, b]) {
      const dx = q.x - e.x,
        dz = q.z - e.z,
        d = Math.hypot(dx, dz);
      assert(radii.some((r) => Math.abs(d - r) < 1e-7));
      if (!type)
        assert((Math.sin(e.aim) * dx + Math.cos(e.aim) * dz) / d > 0.15999);
    }
    checked++;
  });
  assert(checked >= 18);
  fadeCombat(p, 0.24);
  assert(!p.landings.length);
}
console.log("Rake angle, landing radii and both Keeper phases passed");

import {
  resolveHit,
  weaponFor,
  advanceShots,
  vitality,
  escalate,
  moveFor,
} from "./combat.js";
import { generate, dist } from "./labyrinth.js";
function firingRange(type, choice) {
  const shooter = { type, x: 0, z: 0, ranged: true },
    hero = { x: 0, z: 8, y: 0, shots: [] };
  const area = {
    n: 3,
    pressure: 0,
    visible: () => true,
    solid: (x, z) => choice === "wall" && Math.abs(z - 4) < 0.12,
  };
  initFighter(shooter);
  shooter.delay = 0;
  const hurts = [],
    events = [];
  const advance = (dt) =>
    fight(
      shooter,
      area,
      hero,
      dt,
      move,
      () => assert.fail("direct ranged hit"),
      (event) => events.push(event),
    );
  advance(0.02);
  assert(shooter.casting);
  let pts = 0;
  warning(shooter, (x, z) => {
    assert(Math.abs(x) < 1e-6);
    pts++;
  });
  assert.equal(pts, 28);
  if (choice === "dodge" && type === 2)
    for (let i = 0; i < 60; i++) advance(0.01);
  if (choice === "dodge" || choice === "early") hero.x = 2;
  if (choice === "interrupt") {
    assert(stagger(shooter, hero, move));
    advance(0.04);
    assert(!hero.shots.length);
    return;
  }
  for (let i = 0; i < 150 && !hero.shots.length; i++) advance(0.01);
  assert.equal(hero.shots.length, 1);
  assert(events.includes("launch"));
  for (let i = 0; i < 14; i++)
    advanceShots(
      area,
      hero,
      0.2,
      (d) => hurts.push(d),
      () => {},
    );
  assert.equal(hero.shots.length, 0);
  assert.equal(hurts.length, choice === "hit" || choice === "early" ? 1 : 0);
  return hurts[0];
}
for (const kind of [1, 2])
  for (const choice of ["wall", "dodge"]) firingRange(kind, choice);
firingRange(1, "interrupt");
assert(firingRange(2, "early") > 0);
for (const [type, lo, hi] of [
  [0, 41, 64],
  [1, 35, 43],
  [2, 64, 155],
  [3, 195, 325],
]) {
  for (const ranged of [true, false]) {
    const e = { type, ranged };
    let rolls = 0;
    const f = {
      n: 3,
      vigorRoll: () => {
        rolls++;
        return 0.9999999;
      },
    };
    assert.equal(vitality(e, f), Math.round(hi * 1.276));
    f.pressure = 2;
    assert.equal(vitality(e, f), Math.round(hi * 1.276 * 1.18));
    assert.equal(rolls, 1);
    assert.equal(
      vitality({ type, ranged, vigor: 0 }, f),
      Math.round(lo * 1.276 * 1.18),
    );
  }
}

assert(firingRange(2, "hit") > 2 * firingRange(1, "hit"));
assert(
  moveFor({ type: 1, ranged: true }).rest <
    moveFor({ type: 2, ranged: true }).rest,
);
for (let n of [1, 2, 5, 11, 20, 49, 101])
  for (let pressure of [0, 1, 4]) {
    const floor = { n, pressure };
    for (let type = 0; type < 4; type++) {
      const max = vitality({ type }, floor),
        e = { type, hp: max, max };
      for (let power of [1, 1.6, 10, 100])
        for (let w = 0; w < 3; w++) {
          const p = { power, blade: w === 1, gun: w === 2 };
          const regular = resolveHit(p, e, floor, 0.99),
            crit = resolveHit(p, e, floor, 0);
          assert(!regular.critical && regular.damage < max);
          assert(crit.critical && crit.damage > regular.damage);
          assert.equal(
            resolveHit(p, e, floor, weaponFor(p).crit).critical,
            false,
          );
        }
    }
  }
for (let depth of [1, 2, 3, 5, 7, 12, 19]) {
  const f = generate(345, depth),
    p = { ...f.spawn };
  for (const e of f.enemies) e.hp = e.max = vitality(e, f);
  const spawn = (e) => {
    assert(dist(e, p) >= 9);
    assert(!f.solid(e.x, e.z));
    assert(!e.summon);
    e.hp = e.max = vitality(e, f);
    f.enemies.push(e);
  };
  if (f.safe || f.village) {
    assert(!escalate(f, p, 999, spawn));
    assert.equal(f.age, 0);
    continue;
  }
  let e = f.enemies[0];
  const hp = e.max;
  e.hp = Math.floor(e.hp / 2);
  assert(!escalate(f, p, 44.9, spawn));
  assert(!escalate(f, { ...p, lock: {} }, 99, spawn));
  for (let i = 1; i <= 4; i++) {
    const count = f.enemies.length;
    assert(escalate(f, p, i === 1 ? 0.11 : 45, spawn));
    assert.equal(f.pressure, i);
    assert(f.enemies.length > count);
    assert(Math.abs(e.hp / e.max - 0.5) < 0.045);
  }
  assert(e.max > hp);
  assert(!escalate(f, p, 380, spawn));
}
console.log(
  "Critical-only one-shots, ranged dodges, wall collisions, interruption and four pressure waves passed",
);
