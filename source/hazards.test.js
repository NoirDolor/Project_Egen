import { generate, dist } from "./labyrinth.js";
import {
  world,
  physical,
  trigger,
  updateTraps,
  beginSeal,
  advanceSeal,
  confine,
  CAGE,
  RIM,
} from "./hazards.js";
import assert from "node:assert/strict";

let arenas = 0,
  passages = 0;
for (let seed = 0; seed < 120; seed++) {
  for (const depth of [1, 2, 3, 4, 6, 8, 12, 21, 27, 42]) {
    const f = generate(seed, depth);
    for (const t of f.traps) {
      if (physical(t)) {
        passages++;
        for (const side of [-4, 4]) {
          const wall = world(t, side, 0),
            path = world(t, 0, side);
          assert(f.solid(wall.x, wall.z) && !f.solid(path.x, path.z));
        }
      }
      if (t.type !== 2) continue;
      arenas++;
      for (const x of [-4, 0, 4])
        for (const z of [-4, 0, 4]) assert(!f.solid(t.x + x, t.z + z));
      assert(
        [...f.enemies, ...f.statues, ...f.stations, f.exit].every(
          (q) => dist(t, q) > 6,
        ),
      );
      const p = { lock: beginSeal(t, depth), ...world(t, 10, 4) };
      f.enemies = [];
      for (let i = 0; i < 170 && t.sent < t.total; i++) {
        confine(p, t, CAGE - 0.24);
        assert(dist(t, p) < CAGE);
        advanceSeal(f, p, 0.1, (e) => {
          assert(f.residents.includes(e.type));
          assert(e.summon && dist(p, e) >= 4 && !f.solid(e.x, e.z, 0.44));
          assert(Math.abs(dist(e, t) - RIM) < 1e-6);
          f.enemies.push(e);
        });
      }
      assert.equal(f.enemies.length, depth >= 20 ? 10 : depth >= 10 ? 8 : 6);
    }
  }
}
assert(arenas > 100 && passages > 500);
console.log(
  "Checked",
  arenas,
  "arenas with rim spawns and",
  passages,
  "corridor mechanisms",
);
for (const acrossZ of [true, false])
  for (const dir of [1, -1]) {
    const t = { x: 10, z: 10, type: 3, acrossZ },
      f = { traps: [t] };
    let hits = 0,
      shots = 0;
    const p = { ...world(t, 0.3, 0.37 * dir), y: 0 };
    const advance = (prev = p) =>
      updateTraps(
        f,
        p,
        0.025,
        trigger,
        () => hits++,
        prev,
        () => shots++,
      );
    advance(world(t, 0.3, -0.37 * dir));
    assert(t.used && !hits);
    for (let i = 0; i < 90; i++) advance();
    assert.equal(shots, 1);
    assert.equal(hits, 1);
  }
const t = { x: 0, z: 10, type: 3 },
  b = { x: 0, z: 20, type: 4 },
  p = { x: 0, z: 20, y: 0 };
updateTraps(
  { traps: [b, t] },
  p,
  0.02,
  (q) => {
    trigger(q);
    p.z = 0;
  },
  assert.fail,
  { ...p },
);
assert(b.used && !t.used);
console.log(
  "Crossing a wire at speed in both orientations and teleporting past it passed",
);
