export const S = 4,
  dirs = [
    [0, -1],
    [1, 0],
    [0, 1],
    [-1, 0],
  ];
export const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const cell = (p) => [Math.round(p.x / S), Math.round(p.z / S)];
export const point = ([x, z]) => ({ x: x * S, z: z * S });
export function random(seed) {
  return () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
}
export function generate(seed, n) {
  const r = random(seed + n * 92117),
    pick = (a) => a[Math.floor(r() * a.length)];
  const safe = n % 5 === 0,
    kind = safe
      ? 3
      : n === 1
        ? 0
        : n === 2
          ? 1
          : n === 3
            ? 2
            : Math.floor(r() * 3);
  const name = [
    "The Sunken Keep",
    "Fields of Glass",
    "Cinder Hollow",
    "Haven of Ash",
  ][kind];
  const size = safe ? 7 : Math.min(23, 11 + 2 * Math.floor(n / 4));
  const grid = Array.from({ length: size }, () => Array(size).fill(0)),
    mid = (size - 1) / 2;
  const start = [mid, size - 2],
    spawn = point(start),
    end = [mid, 1];
  const open = (x, z) => !!grid[z]?.[x];
  const steps = ([x, z], s = 1) =>
    dirs.map(([dx, dz]) => [x + dx * s, z + dz * s]);
  function clear(x, z) {
    if (x > 0 && z > 0 && z < size - 1 && x < size - 1) grid[z][x] = 1;
  }
  let stack = [[mid | 1, size - 2]];
  while (stack.length) {
    let p = stack.at(-1);
    clear(...p);
    let b = pick(
      steps(p, 2).filter(
        ([x, z]) =>
          x > 0 && z > 0 && x < size - 1 && z < size - 1 && !open(x, z),
      ),
    );
    if (!b) {
      stack.pop();
      continue;
    }
    clear((p[0] + b[0]) / 2, (p[1] + b[1]) / 2);
    stack.push(b);
  }
  for (let z = 1; z < size - 1; z++)
    for (let x = 1; x < size - 1; x++) {
      if (safe || r() < [0.12, 0.65, 0.31][kind]) clear(x, z);
    }
  for (let z = size - 5; z < size - 1; z++)
    for (let x = mid - 1; x <= mid + 1; x++) clear(x, z);
  const all = grid.flatMap((row, z) =>
    row.flatMap((v, x) => (v ? [[x, z]] : [])),
  );
  // Retain the connected component and build shortest-path trees.
  function flood(origin) {
    const queue = [origin],
      tree = new Map([[String(origin), null]]);
    for (const p of queue)
      for (const t of steps(p)) {
        if (open(...t) && !tree.has(String(t))) {
          tree.set(String(t), p);
          queue.push(t);
        }
      }
    return { queue, tree };
  }
  const { queue, tree } = flood(start);
  for (let [x, z] of all) if (!tree.has(String([x, z]))) grid[z][x] = 0;
  const dest = safe ? end : queue.at(-1),
    exit = point(dest),
    guide = flood(dest).tree;
  function route(p, to = dest) {
    const lookup = to === dest ? guide : flood(to).tree;
    let a = [],
      v = cell(p);
    while (v) {
      a.push(point(v));
      v = lookup.get(String(v));
    }
    return a;
  }
  function solid(x, z, w = 0.31) {
    for (let i of [-w, w])
      for (let j of [-w, w])
        if (!open(Math.round((x + i) / S), Math.round((z + j) / S)))
          return true;
    return false;
  }
  function visible(a, b) {
    const count = dist(a, b) * 4;
    for (let i = 1; i < count; i++)
      if (
        solid(
          a.x + ((b.x - a.x) * i) / count,
          a.z + ((b.z - a.z) * i) / count,
          0.01,
        )
      )
        return false;
    return true;
  }
  // A seeded side pocket, clear of enemies and traps, outside the initial sight line.
  const niche = queue
    .map(point)
    .filter(
      (q) =>
        Math.abs(q.x - spawn.x) >= 8 &&
        dist(q, spawn) <= 15 &&
        dist(q, exit) > 6,
    );
  const treasure = niche[Math.floor(r() * niche.length)] || {
    x: spawn.x + 4,
    z: spawn.z - 8,
  };
  let spots = queue
    .map(point)
    .filter(
      (p) =>
        dist(p, spawn) > 8 &&
        dist(p, exit) > 3 &&
        (n === 1 || dist(p, treasure) > 4),
    );
  function take() {
    return spots.splice(Math.floor(r() * spots.length), 1)[0];
  }
  const enemies = [],
    traps = [];
  if (!safe) {
    if (n % 5 === 4) enemies.push({ ...take(), type: 3 });
    for (let i = 0; i < Math.min(5 + n, 21); i++)
      enemies.push({ ...take(), type: i === 0 ? kind : Math.floor(r() * 3) });
    for (let i = 0; i < Math.min(5 + n * 2, 32); i++)
      traps.push({
        ...take(),
        type: pick(n === 1 ? [0, 0, 1, 3] : [0, 0, 1, 2, 3, 4]),
      });
  }
  const stations = safe
    ? [
        {
          kind: "shrine",
          label: "Purification shrine",
          x: 7,
          z: 15,
          color: 0x23c4b4,
        },
        {
          kind: "market",
          label: "Arms merchant",
          x: 17,
          z: 15,
          color: 0xd95532,
        },
        { kind: "monk", label: "Blind monk", x: 7, z: 8, color: 0xe1b855 },
        { kind: "travel", label: "Waygate", x: 17, z: 8, color: 0x9172da },
      ]
    : n >= 2
      ? [
          {
            kind: "relic",
            label: "Open chest · Shinki",
            ...treasure,
            color: 0x68f4ff,
          },
        ]
      : [];
  // Leave the main routes open. The first effigy is always near the entry.
  const carvings = random(seed + n * 491);
  const statues = safe
    ? []
    : queue
        .filter(
          ([i, j]) =>
            (i === mid && j === size - 3) ||
            (j < size - 4 &&
              carvings() < 0.063 &&
              dist(point([i, j]), exit) > 4),
        )
        .map(([i, j]) => ({
          x: i * S + 1.39,
          z: j * S - 1.36,
          statue: true,
          yaw: 0,
        }));
  return {
    statues,
    stations,
    n,
    safe,
    kind,
    name,
    size,
    grid,
    queue,
    open,
    spawn,
    exit,
    route,
    solid,
    visible,
    enemies,
    traps,
    r,
  };
}
