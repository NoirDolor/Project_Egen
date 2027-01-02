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
export function generate(seed, n, corridor = false) {
  const r = random(seed + n * 92117),
    pick = (a) => a[Math.floor(r() * a.length)];
  const village = n === 7,
    safe = n % 5 === 0,
    kind = village
      ? 4
      : safe
        ? 3
        : n === 1
          ? 0
          : n === 2
            ? 1
            : n === 3
              ? 2
              : Math.floor(
                  random(Math.imul(seed, 2654435761) + n * 105371)() * 3,
                );
  const name = [
    "The Sunken Keep",
    "Fields of Glass",
    "Cinder Hollow",
    "Stillwater Grove",
    "Bellfall",
  ][kind];
  // Odd sizes keep the entry centred. Bellfall has hand-authored coordinates.
  const extent = random(Math.imul(seed, 1597334677) + n * 4177);
  const size =
    safe || village
      ? 13
      : kind === 1
        ? Math.min(
            33,
            23 + 2 * Math.floor(n / 6) + 2 * Math.floor(extent() * 3),
          )
        : Math.min(25, 13 + 2 * Math.floor(n / 4));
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
      if (safe || r() < [0.12, 0.84, 0.31][kind]) clear(x, z);
    }
  // Glades connected by a sweep of open ground, with scattered
  // pockets of stone left at the margins. Break up long lines of sight.
  if (kind === 1) {
    const bend = extent() * 2 * Math.PI;
    for (let j = 1; j < size - 1; j++) {
      const centre = mid + Math.sin(j * 0.29 + bend) * mid * 0.39;
      for (let i = 1; i < size - 1; i++)
        if (Math.abs(i - centre) < 2.8 + Math.cos(j * 0.57) * 1.6) clear(i, j);
    }
  }
  for (let z = size - 5; z < size - 1; z++)
    for (let x = mid - 1; x <= mid + 1; x++) clear(x, z);
  // Expand one existing junction into a chamber before computing navigation.
  // Floors without a suitable site can omit this encounter entirely.
  const layout = random(Math.imul(seed, 2654435761) + n * 7139);
  const arenaFloor =
    !safe && !village && n >= 2 && (n % 5 === 2 || layout() < 0.46);
  if (arenaFloor) {
    const candidates = [];
    for (let z = 2; z <= size - 4; z++)
      for (let x = 2; x <= size - 3; x++) {
        if (!open(x, z) || dist(point([x, z]), spawn) < 16) continue;
        const neighbours = steps([x, z]).filter((v) => open(...v)).length;
        if (neighbours >= 2)
          candidates.push({ x, z, rank: neighbours + layout() * 1.5 });
      }
    const center = candidates.sort((a, b) => b.rank - a.rank)[0];
    if (center)
      for (let i = -1; i <= 1; i++)
        for (let j = -1; j <= 1; j++) clear(center.x + i, center.z + j);
  }
  // Six timber houses flank the square. The southwest house has an open side room.
  const houses = [];
  if (village) {
    for (let j = 1; j < size - 1; j++)
      for (let i = 1; i < size - 1; i++) clear(i, j);
    for (let i of [3, 8])
      for (let j of [2, 5, 9]) {
        houses.push({ x: 4 * i + 2, z: 4 * j + 2, open: i === 3 && j === 9 });
        for (let x = i; x < i + 2; x++)
          for (let z = j; z < j + 2; z++) grid[z][x] = 0;
      }
    clear(3, 9);
    clear(4, 9);
    grid[6][6] = 0; // broken shrine, so Egen routes around its foundation
  }
  if (corridor && n === 1) {
    for (let j = 1; j < size - 1; j++) {
      grid[j].fill(0);
      grid[j][mid] = 1;
    }
  }
  const all = grid.flatMap((row, z) =>
    row.flatMap((v, x) => (v ? [[x, z]] : [])),
  );
  // The open room joins the street only at the eastern doorway.
  function accessible(i, j, x, z) {
    if (!open(x, z)) return false;
    if (!village) return true;
    if (i === x && (i === 3 || i === 4) && Math.min(j, z) === 8) return false;
    return !(j === 9 && z === 9 && Math.min(i, x) === 2);
  }
  // Retain the connected component and build shortest-path trees.
  function flood(origin) {
    const queue = [origin],
      tree = new Map([[String(origin), null]]);
    for (const p of queue)
      for (const t of steps(p)) {
        if (accessible(...p, ...t) && !tree.has(String(t))) {
          tree.set(String(t), p);
          queue.push(t);
        }
      }
    return { queue, tree };
  }
  const { queue, tree } = flood(start);
  for (let [x, z] of all) if (!tree.has(String([x, z]))) grid[z][x] = 0;
  const dest = safe || village ? end : queue.at(-1),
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
    if (village) {
      if (Math.abs(x - 10) < w + 0.065 && z >= 34 - w && z <= 38 + w)
        return true;
      if (Math.abs(z - 34) < w + 0.065 && x >= 10 - w && x <= 18 + w)
        return true;
    }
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
  // Hollows wander the entire labyrinth. The other two families have a home.
  const residents = [[0], [1, 1, 0], [2, 0], [], []][kind];
  if (!safe && !village) {
    const budget = Math.min(
      3 + Math.floor(n / 2),
      12,
      Math.max(1, Math.floor(queue.length * 0.061)),
    );
    // Two opposing solid walls define a passage. The wire runs from wall to wall.
    const cells = spots
      .filter((q) => dist(q, exit) >= 6)
      .map((q) => {
        const [i, j] = cell(q);
        const ns = open(i, j - 1) && open(i, j + 1),
          ew = open(i - 1, j) && open(i + 1, j);
        const passage =
          (ns && !open(i - 1, j) && !open(i + 1, j)) ||
          (ew && !open(i, j - 1) && !open(i, j + 1));
        const wide =
          ns &&
          ew &&
          [-1, 1].every((x) => [-1, 1].every((z) => open(i + x, j + z)));
        return { ...q, passage, acrossZ: !!ew, wide, rank: layout() };
      })
      .sort((a, b) => a.rank - b.rank);
    const room =
      arenaFloor &&
      cells.find(
        (q) =>
          q.wide &&
          dist(q, exit) >= 8 &&
          dist(q, spawn) >= 14 &&
          dist(q, treasure) >= 8,
      );
    if (room) traps.push({ x: room.x, z: room.z, type: 2 });
    const free = (q) =>
      traps.every((t) => dist(q, t) >= (t.type === 2 ? 8 : 7));
    let devices = 0;
    const first = layout() < 0.5 ? 0 : 3;
    for (const q of cells) {
      if (traps.length >= budget || devices >= Math.round(budget * 0.6)) break;
      if (!q.passage || !free(q)) continue;
      traps.push({
        x: q.x,
        z: q.z,
        type: devices % 2 ? 3 - first : first,
        acrossZ: q.acrossZ,
      });
      devices++;
    }
    // Arrays favour junctions. Never fill missing corridor slots with extra arrays.
    let sigils = 0;
    for (const q of cells) {
      if (traps.length >= budget || sigils >= Math.ceil(budget * 0.5)) break;
      if (q.passage || !free(q)) continue;
      const around = steps(cell(q)).filter((v) => open(...v)).length;
      if (around < 2) continue;
      traps.push({ x: q.x, z: q.z, type: n === 1 || layout() < 0.57 ? 1 : 4 });
      sigils++;
    }
    spots = spots.filter((q) =>
      traps.every((t) => dist(q, t) > (t.type === 2 ? 6 : 0)),
    );
    // Fields are much larger. Spread their inhabitants apart, keeping some
    // close to likely routes and guarding the surrounding meadow as well.
    const field = kind === 1;
    if (field) spots = spots.filter((q) => dist(q, spawn) > 12);
    // Pre-index cells within one cardinal step of the path. No repeated
    // distance scans across the entire field for each resident.
    const nearPath = new Set();
    const key = (x, z) => x + z * size * S;
    if (field)
      for (const { x, z } of route(spawn)) {
        nearPath.add(key(x, z));
        for (const [dx, dz] of dirs) nearPath.add(key(x + S * dx, z + S * dz));
      }
    function inhabit(type, nearTrail) {
      let q;
      if (field) {
        const close =
          nearTrail && spots.filter((v) => nearPath.has(key(v.x, v.z)));
        q = pick(close?.length ? close : spots);
        spots = spots.filter((v) => dist(q, v) >= 8);
      } else q = take();
      enemies.push({ ...q, type });
    }
    if (n % 5 === 4 && spots.length) inhabit(3, true);
    const count = field
      ? Math.min(26, 12 + Math.floor(n / 2) + (size - 23) / 2)
      : Math.min(5 + n, 21);
    for (let i = 0; i < count && spots.length; i++)
      inhabit(
        i === 0 || (field && i === 1) ? kind : pick(residents),
        i % 3 === 0,
      );
  }
  // Keep the starting formations reproducible and put shooters outside
  // their firing range at the entrance. Preserve at least one melee native.
  if (kind === 1 || kind === 2) {
    const natives = enemies.filter((e) => e.type === kind);
    if (natives.length === 1) {
      const other = enemies.find((e) => e.type === 0);
      if (other) {
        other.type = kind;
        natives.push(other);
      }
    }
    const candidates = natives
      .filter((e) => dist(e, spawn) > 16)
      .sort((a, b) => dist(a, spawn) - dist(b, spawn));
    const limit = Math.min(
      Math.ceil(natives.length / 4),
      Math.max(1, natives.length - 1),
      3,
    );
    for (const e of candidates.slice(0, limit)) e.ranged = true;
    // Guarantee a first encounter in the Hollow when all its natives are too close.
    if (!candidates.length && n === 3) {
      const far = enemies.find((e) => dist(e, spawn) > 16);
      if (far) {
        far.type = 2;
        far.ranged = true;
      }
    }
  }
  const stations = village
    ? []
    : safe
      ? [
          {
            kind: "shrine",
            label: "Purification shrine",
            x: 17,
            z: 35,
            color: 0x23c4b4,
          },
          {
            kind: "market",
            label: "Arms merchant",
            x: 31,
            z: 35,
            color: 0xd95532,
          },
          {
            kind: "monk",
            label: "Blind monk",
            x: 19,
            z: 23,
            home: 19,
            phase: 0,
            color: 0xe1b855,
          },
          { kind: "travel", label: "Waygate", x: 31, z: 23, color: 0x9172da },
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
  // One introduction, then a single rare sighting on some Keep floors.
  const carvings = random(Math.imul(seed, 2246822519) + n * 9419);
  const statues = [];
  if (kind === 0 && (n === 1 || carvings() < 0.38)) {
    const options =
      n === 1
        ? [[mid, size - 3]]
        : queue.filter(
            ([i, j]) =>
              j < size - 4 && dist(point([i, j]), exit) > 6 && !open(i + 1, j),
          );
    const available = options
      .map(([i, j]) => ({
        x: i * S + 1.39,
        z: j * S - 1.36,
        statue: true,
        yaw: 0,
      }))
      .filter(
        (o) =>
          traps.every((t) => dist(t, o) >= (t.type === 2 ? 6.6 : 2.35)) &&
          stations.every((t) => dist(t, o) > 3),
      );
    if (available.length)
      statues.push(available[Math.floor(carvings() * available.length)]);
  }
  if (village) {
    statues.length = 0;
    for (const x of [19.09, 28.91])
      for (const z of [7, 13, 19, 29, 34, 41])
        statues.push({
          statue: true,
          x,
          z,
          yaw: x < 24 ? Math.PI / 2 : -Math.PI / 2,
        });
    statues.push({
      statue: true,
      x: 21.7,
      z: 37.6,
      yaw: -1.9,
      hidden: true,
      father: true,
    });
  }
  const relics = village
    ? [
        {
          id: "dry",
          x: 24,
          z: 24,
          label: "Inspect ruined shrine",
          range: 3.82,
        },
        {
          id: "note",
          x: 11.7,
          z: 36,
          label: "Read the folded letter",
          range: 2.58,
        },
        {
          id: "toy",
          x: 18.94,
          z: 36.44,
          label: "Examine the wooden horse",
          range: 2.1,
        },
      ]
    : [];
  if ([1, 2, 3, 8].includes(n))
    relics.push({
      id: "pack",
      x: spawn.x - 1.82,
      z: spawn.z - 4.41,
      range: 2.45,
      label: "Read the bellmaker’s journal",
    });
  return {
    village,
    houses,
    trees: safe
      ? [
          [10, 36],
          [38, 36],
          [11, 21],
          [37, 21],
          [18, 10],
          [30, 10],
          [6, 8],
          [41, 8],
        ]
      : [],
    relics,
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
    accessible,
    spawn,
    exit,
    route,
    solid,
    visible,
    enemies,
    residents,
    pressure: 0,
    age: 0,
    vigorRoll: random(Math.imul(seed, 2246822519) + n * 78361),
    blessingRoll: random(Math.imul(seed, 1013904223) + n * 17749),
    traps,
    r,
  };
}
