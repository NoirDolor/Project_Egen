import { generate, dist } from "./labyrinth.js";
import assert from "node:assert/strict";
for (let i = 1; i <= 200; i++) {
  const f = generate(i * 456, (i % 37) + 1);
  assert.equal(f.safe, f.n % 5 === 0);
  if (f.safe) assert(!f.enemies.length && !f.traps.length);
  if (!f.safe && f.n >= 2) {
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
