// The local U axis crosses the corridor, V follows its length.
export const physical = (t) => t.type === 0 || t.type === 3;
export const delay = (t) => (t.type === 0 ? 0.56 : 0.39);
export const radius = (t) => (t.type === 0 ? 1.17 : 1.12);
export const lane = (t, p) =>
  t.acrossZ ? [p.z - t.z, p.x - t.x] : [p.x - t.x, p.z - t.z];
export const world = (t, u, v) =>
  t.acrossZ ? { x: t.x + v, z: t.z + u } : { x: t.x + u, z: t.z + v };
export const namesOfTraps = [
  "Spike plate",
  "Reversal array",
  "Slaughter array",
  "Tripwire",
  "Bewildering array",
];
export const CAGE = 5.55,
  RIM = 4.97;
export const boltHeight = 0.51;
export const bolts = [-0.62, 0, 0.62];
const flight = 0.25;
const position = (time) =>
  -1.96 + 3.92 * Math.max(0, Math.min(1, time / flight));
export function trigger(t) {
  if (t.used) return;
  t.used = true;
  if (physical(t)) t.clock = 0;
}
export function trapPose(t) {
  if (t.clock == null) return null;
  const u = t.clock - delay(t);
  return {
    force:
      t.type === 3
        ? +(u >= 0 && u <= flight)
        : Math.max(0, Math.min(1, (u + 0.095) / 0.095, (0.67 - u) / 0.43)),
    charge: Math.min(1, t.clock / delay(t)),
    progress: u,
    tip: position(u),
    settle: Math.min(1, t.clock * 8, Math.max(0, (0.81 - u) / 0.14)),
  };
}
export function updateTraps(f, p, dt, trip, fire, prev = p, launch = () => {}) {
  for (const t of f.traps) {
    const d = Math.hypot(p.x - t.x, p.z - t.z);
    const [u, v] = lane(t, p),
      [oldU, oldV] = lane(t, prev);
    // A sprint or dash can cross a thin line in a single simulation step.
    const wire = Math.abs(u) < 2 && (Math.abs(v) <= 0.13 || v * oldV < 0);
    const touches =
      t.type === 3
        ? wire
        : t.type === 0
          ? Math.max(Math.abs(u), Math.abs(v)) < 0.93
          : d < 1.12;
    if (!t.used && !p.lock && touches && p.y < (t.type === 3 ? 0.25 : 0.16)) {
      trip(t);
      // Teleporting back to the entrance is not a movement across intervening wires.
      if (t.type === 4) prev = p;
    }
    if (t.clock == null) continue;
    const before = t.clock - delay(t);
    t.clock += dt;
    const after = t.clock - delay(t);
    if (t.type === 0) {
      if (before < 0 && after >= 0)
        fire(t, Math.max(Math.abs(u), Math.abs(v)) < radius(t) && p.y < 0.56);
    } else {
      if (before < 0 && after >= 0) launch(t);
      // Swept projectile collision and one damage event for the whole volley.
      if (
        after >= 0 &&
        before < flight &&
        !t.hit &&
        p.y < boltHeight + 0.04 &&
        oldU - position(before) >= -0.31 &&
        u - position(after) <= 0.31 &&
        bolts.some((z) => Math.abs(v - z) < 0.36)
      ) {
        t.hit = true;
        fire(t, true);
      }
    }
    if (after > 0.82) t.clock = null;
  }
}
// Resolve positions at spawn time so running into a forming wave cannot cause
// an enemy to appear on top of the player.
export function beginSeal(t, depth) {
  t.age = 0;
  t.wait = 0.65;
  t.sent = 0;
  t.total = 6 + 2 * Math.min(2, Math.floor(depth / 10));
  t.phase = (t.x * 0.37 + t.z * 0.83) % (Math.PI * 2);
  return t;
}
export function advanceSeal(f, p, dt, spawn) {
  const t = p.lock;
  if (!t) return;
  t.age += dt;
  if (t.sent === t.total) return;
  t.wait -= dt;
  if (t.wait > 0) return;
  const count = Math.min(2, t.total - t.sent);
  let placed = 0;
  for (let k = 0; k < 32 && placed < count; k++) {
    const a = t.phase + Math.PI * (k % 2) + (Math.floor(k / 2) * Math.PI) / 8;
    const q = { x: t.x + Math.sin(a) * RIM, z: t.z + Math.cos(a) * RIM };
    if (
      Math.hypot(q.x - p.x, q.z - p.z) < 4 ||
      f.solid(q.x, q.z, 0.44) ||
      f.enemies.some((e) => Math.hypot(q.x - e.x, q.z - e.z) < 1.48)
    )
      continue;
    spawn({
      ...q,
      type: [1, 0, 0, 1, 1, 1, 1, 0, 1, 0][t.sent] ? f.residents[0] : 0,
      summon: true,
      arrival: 0.44,
    });
    placed++;
    t.sent++;
  }
  t.phase += 2.23;
  t.wait = placed ? Math.max(1.35, 2.05 - f.n * 0.028) : 0.22;
}
export function confine(o, t, r) {
  const d = Math.hypot(o.x - t.x, o.z - t.z);
  if (d > r) {
    o.x = t.x + ((o.x - t.x) * r) / d;
    o.z = t.z + ((o.z - t.z) * r) / d;
  }
}
