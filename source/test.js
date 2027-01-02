import { generate, dist } from "./labyrinth.js";
import assert from "node:assert/strict";
for (let i = 1; i <= 200; i++) {
  const f = generate(i * 456, (i % 37) + 1);
  assert.equal(f.safe, f.n % 5 === 0);
  if (f.safe) assert(!f.enemies.length && !f.traps.length);
  if (!f.safe && !f.village && f.n >= 2) {
    let chest = f.stations[0];
    assert(Math.abs(chest.x - f.spawn.x) >= 4);
    assert([...f.traps, ...f.enemies].every((o) => dist(o, chest) > 4));
  }
  for (let p of [
    f.spawn,
    ...f.traps,
    ...f.enemies,
    ...f.stations.filter((o) => o.kind === "relic"),
  ]) {
    const path = f.route(p);
    assert.equal(dist(path.at(-1), f.exit), 0);
    assert(!f.solid(p.x, p.z));
    assert(path.every((v, j) => !j || dist(v, path[j - 1]) === 4));
  }
}
console.log("200 floors connected, spawns valid, sanctuaries safe");

for (let seed = 0; seed < 160; seed++) {
  const first = generate(seed, 1);
  assert.equal(first.traps.length, 3);
  for (const n of [2, 3, 6, 9, 21, 51]) {
    const f = generate(seed, n);
    assert(f.traps.length <= 12);
    for (const t of f.traps) {
      assert(dist(t, f.exit) >= 6);
      assert(f.traps.every((o) => o === t || dist(o, t) >= 7));
    }
  }
}
const village = generate(776, 7);
assert(
  village.village &&
    !village.safe &&
    !village.traps.length &&
    !village.enemies.length &&
    !village.stations.length,
);
assert(!village.visible({ x: 8, z: 36 }, { x: 12, z: 36 }));
assert(!village.visible({ x: 16, z: 32 }, { x: 16, z: 36 }));
assert(village.visible({ x: 20, z: 36 }, { x: 12, z: 36 }));
assert.deepEqual(village.route({ x: 12, z: 36 }).slice(1, 3), [
  { x: 16, z: 36 },
  { x: 20, z: 36 },
]);
console.log("Village door, sight lines, trap spacing and density passed");
let rare = 0,
  keeps = 0;
const widths = new Set();
for (let seed = 0; seed < 90; seed++) {
  for (const n of [1, 2, 3, 4, 6, 8, 9]) {
    const f = generate(seed, n);
    assert(
      f.enemies.every((o) =>
        o.type === 3 ? n % 5 === 4 : f.residents.includes(o.type),
      ),
    );
    if (f.kind === 1) {
      assert(f.size >= 23 && f.queue.length > 0.8 * (f.size - 2) ** 2);
      assert(f.enemies.filter((o) => o.type === 1).length >= 2);
      assert(f.enemies.every((o) => dist(o, f.spawn) > 12));
      if (n === 2) widths.add(f.size);
    }
    if (f.kind !== 0) assert.equal(f.statues.length, 0);
    else if (n === 1) assert.equal(f.statues.length, 1);
    else {
      keeps++;
      rare += f.statues.length;
      assert(f.statues.length <= 1);
    }
  }
}
assert(widths.size >= 2 && rare > 0 && rare < keeps * 0.6);
for (const seed of [0, 345, 99999999]) {
  for (const n of [1, 2, 5, 7, 49]) {
    const a = generate(seed, n),
      b = generate(seed, n);
    for (const key of [
      "grid",
      "statues",
      "stations",
      "traps",
      "exit",
      "enemies",
    ])
      assert.deepEqual(a[key], b[key]);
    for (let i = 0; i < 100; i++) a.r();
    assert.equal(a.blessingRoll(), b.blessingRoll());
  }
}
console.log(
  "Map codes reproduce layouts and encounters. Field widths",
  Array.from(widths, (x) => (x - 2) * 4),
  "metres. Later Keep sightings",
  rare,
  "of",
  keeps,
);
