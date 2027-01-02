// A committed attack has a fixed origin and heading. A missed swing still
// goes through recovery, leaving time to retaliate or run away.
export const moves = [
  {
    name: "Rake",
    reach: 1.9,
    range: 2.35,
    prepare: 0.56,
    rest: 1.1,
    speed: 1.82,
    damage: 12,
  },
  {
    name: "Pounce",
    reach: 4.2,
    range: 4.6,
    prepare: 0.61,
    rest: 1.28,
    speed: 2.65,
    damage: 8,
  },
  {
    name: "Quake",
    reach: 2.7,
    range: 3.45,
    prepare: 0.98,
    rest: 1.53,
    speed: 1.46,
    damage: 16,
  },
  {
    name: "Judgment",
    reach: 3.8,
    range: 4.35,
    prepare: 0.91,
    rest: 1.51,
    speed: 1.87,
    damage: 15,
  },
];
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export function initFighter(e) {
  Object.assign(e, {
    delay: 0.56,
    flash: 0,
    stride: 0,
    walk: 0,
    wind: 0,
    strike: 0,
    stun: 0,
    poise: 0,
    leap: 0,
    arc: 0,
    follow: false,
    casting: false,
    side: e.x % 8 ? 1 : -1,
  });
}
export function stagger(e, p, move) {
  e.flash = 0.2;
  // Heavy creatures brace during their wind-up. Repeated hits cannot stun-lock.
  if (e.poise > 0 || e.leap || (e.type >= 2 && e.casting)) return false;
  e.stun = [0.33, 0.31, 0.19, 0.15][e.type];
  e.poise = [1.3, 1.1, 1.8, 2.3][e.type];
  e.delay = 0.18;
  e.casting = e.follow = false;
  e.wind = e.strike = 0;
  const factor =
    (p.gun ? 0.14 : 0.28) / (distance(e, p) || 1) / (e.type >= 2 ? 2 : 1);
  move(e, (e.x - p.x) * factor, (e.z - p.z) * factor);
  return true;
}
function aimLane(e, f, dir, m) {
  e.facing = e.aim = dir;
  let len = 0;
  while (
    len < m.reach &&
    !f.solid(e.x + Math.sin(dir) * len, e.z + Math.cos(dir) * len, m.radius)
  )
    len += 0.25;
  e.lane = len;
}
export function fight(e, f, p, dt, move, hurt, cue) {
  const k = e.type,
    m = moveFor(e),
    d = distance(e, p),
    dx = p.x - e.x,
    dz = p.z - e.z;
  for (const field of ["stun", "poise", "strike", "delay"])
    e[field] = Math.max(0, e[field] - dt);
  e.walk = Math.max(0, e.walk - 6 * dt);
  if (e.stun) return;
  const strike = () => hurt(enemyDamage(f, m), e);
  if (e.leap) {
    const step = Math.min(dt, e.leap);
    move(
      e,
      Math.sin(e.aim) * step * e.velocity,
      Math.cos(e.aim) * step * e.velocity,
    );
    e.leap = Math.max(0, e.leap - step);
    e.arc = Math.sin((Math.PI * e.leap) / 0.32);
    if (!e.connected && distance(e, p) < 1.03 && f.visible(e, p)) {
      e.connected = true;
      strike();
    }
    if (!e.leap) cue("land", e);
    return;
  }
  if (e.casting) {
    // The heavy shot tracks early movement, then commits. No homing in flight.
    if (e.ranged && m.track && e.wind * m.prepare < m.track && f.visible(e, p))
      aimLane(e, f, Math.atan2(dx, dz), m);
    e.wind = Math.min(1, e.wind + dt / (e.follow ? 0.64 : m.prepare));
    if (e.wind < 1) return;
    e.casting = false;
    e.wind = 0;
    e.strike = 0.32;
    e.delay = m.rest;
    if (e.ranged) {
      cue("launch", e);
      const ux = Math.sin(e.aim),
        uz = Math.cos(e.aim);
      p.shots.push({
        x: e.x,
        z: e.z,
        ux,
        uz,
        age: 0,
        y: m.height,
        speed: m.velocity,
        r: m.radius,
        heavy: k === 2,
        damage: enemyDamage(f, m),
        source: e,
      });
      return;
    }
    cue("strike", e);
    if (k === 1) {
      e.leap = 0.32;
      e.connected = false;
      return;
    }
    const inFront = dx * Math.sin(e.aim) + dz * Math.cos(e.aim) > d * 0.16;
    const inRange = k === 3 && e.follow ? d >= 2.35 && d <= 5.35 : d <= m.range;
    if (
      inRange &&
      f.visible(e, p) &&
      (k !== 0 || inFront) &&
      (k !== 2 || p.y < 0.34)
    )
      strike();
    if (k === 3) {
      e.follow = !e.follow;
      e.casting = e.follow;
      if (e.follow) cue("warn", e);
    }
    return;
  }
  if (
    e.strike ||
    (d > (e.reinforcement ? 26 : e.ranged ? m.reach + 2 : 12) && !e.summon) ||
    !f.visible(e, p)
  )
    return;
  const dir = Math.atan2(dx, dz);
  const gap = dir - (e.facing ?? dir);
  e.facing =
    (e.facing ?? dir) +
    Math.max(
      -dt * 6,
      Math.min(dt * 6, Math.atan2(Math.sin(gap), Math.cos(gap))),
    );
  if (d <= m.reach && !e.delay) {
    e.aim = e.facing = dir;
    if (e.ranged) aimLane(e, f, dir, m);
    e.casting = true;
    e.velocity = Math.min(4.05, Math.max(1.1, d - 0.26)) / 0.32;
    e.side *= -1;
    cue("warn", e);
    return;
  }
  if (d < 1 && d > 0.001) {
    move(e, (-dx * (1 - d)) / d, (-dz * (1 - d)) / d);
    return;
  }
  if (d <= m.reach * 0.77 || e.delay > m.rest - 0.46) return;
  const flank = k === 0 && d < 7 ? 0.52 * e.side : 0;
  const pace = m.speed * Math.min(1.8, 1 + f.n * 0.015) * dt;
  const x = e.x,
    z = e.z;
  move(e, Math.sin(dir + flank) * pace, Math.cos(dir + flank) * pace);
  const travel = Math.hypot(x - e.x, z - e.z);
  if (travel > 0.0001) {
    e.walk = 1;
    e.stride += travel * [3.8, 6, 2.95, 3.25][k];
  } else e.side *= -1;
}
// Positions of the warning marks use the same world-space radii as collision.
export function warning(e, emit) {
  const k = e.type;
  if (!e.casting) return;
  const theta = e.aim;
  const mark = (angle, r) =>
    emit(e.x + Math.sin(angle) * r, e.z + Math.cos(angle) * r, angle);
  if (e.ranged) {
    for (let i = 1; i <= 28; i++)
      mark(theta, ((e.lane || moveFor(e).reach) * i) / 28);
    return;
  }
  if (k === 1) {
    for (const s of [-1, 1])
      for (let i = 0; i <= 8; i++) {
        const b = (e.velocity * 0.32 * i) / 8;
        emit(
          e.x + Math.sin(theta) * b + s * 0.86 * Math.cos(theta),
          e.z + Math.cos(theta) * b - s * 0.86 * Math.sin(theta),
          theta,
        );
      }
  } else {
    const radii = e.follow ? [2.35, 5.35] : [moves[k].range];
    for (const r of radii)
      for (let i = 0; i < 32; i++) {
        const a = k === 0 ? (i / 31 - 0.5) * 2.82 : (i * Math.PI) / 16;
        mark(theta + a, r);
      }
  }
}

// The melee family determines animation, sound and essence. Its ranged
// variant has its own timing and a committed, non-tracking projectile.
const thorn = {
  name: "Thorn dart",
  reach: 12,
  speed: 2.1,
  damage: 6,
  prepare: 0.27,
  rest: 0.96,
  velocity: 24,
  height: 0.79,
  radius: 0.105,
};
const kiln = {
  name: "Kiln shot",
  reach: 14,
  speed: 1.32,
  damage: 23,
  prepare: 0.86,
  track: 0.54,
  rest: 3.05,
  velocity: 28,
  height: 1.18,
  radius: 0.22,
};
export const moveFor = (e) =>
  e.ranged ? (e.type === 1 ? thorn : kiln) : moves[e.type];
function enemyDamage(f, m) {
  return (m.damage + f.n * 0.45) * (1 + 0.105 * (f.pressure || 0));
}
export function advanceShots(f, p, dt, hurt, impact) {
  for (let i = p.shots.length - 1; i >= 0; i--) {
    const b = p.shots[i];
    const steps = Math.max(1, Math.ceil((b.speed * dt) / 0.09));
    for (let j = 0; j < steps; j++) {
      const step = (b.speed * dt) / steps;
      b.age += dt / steps;
      b.x += b.ux * step;
      b.z += b.uz * step;
      const wall = f.solid(b.x, b.z, b.r);
      const hit = !wall && p.y < b.y + b.r && distance(p, b) < 0.34 + b.r;
      if (wall || hit || b.age * b.speed > 19) {
        p.shots.splice(i, 1);
        if (hit) hurt(b.damage, b.source);
        if (wall || hit) impact(b);
        break;
      }
    }
  }
}

export const weapons = [
  { name: "Rusty sword", base: 18, crit: 0.08, cool: 0.42 },
  {
    name: "Tempered sword",
    base: 42,
    crit: 0.14,
    cool: 0.42,
    price: 95,
    depth: 5,
  },
  { name: "Revolver", base: 96, crit: 0.18, cool: 0.64, price: 145, depth: 10 },
];
export const weaponFor = (p) => weapons[p.gun ? 2 : p.blade ? 1 : 0];
export function resolveHit(p, e, f, roll) {
  const weapon = weaponFor(p),
    critical = roll < weapon.crit;
  const resist =
    Math.min(0.18, Math.max(0, f.n - 1) * 0.005) + 0.035 * (f.pressure || 0);
  const raw = Math.max(
    1,
    Math.round(weapon.base * p.power * (critical ? 2 : 1) * (1 - resist)),
  );
  // Also applies on revisits with stacked Bloodlust. Only critical strikes
  // can break a fresh monster's guard and kill it outright.
  const guarded = !critical && e.hp === e.max && raw > Math.floor(0.9 * e.max);
  return { critical, guarded, damage: guarded ? Math.floor(0.9 * e.max) : raw };
}
// Roll once per creature. Changing pressure preserves both build and injury.
export function vitality(e, f) {
  const u = (e.vigor ??= f.vigorRoll?.() ?? 0);
  const base = [41, 35, 64, 195][e.type];
  const span = [23, 8, 91, 130][e.type];
  const bulk = e.type === 2 ? 1 - (1 - u) ** 2 : u;
  return Math.round(
    (base + span * bulk) * (1 + 0.092 * f.n) * (1 + 0.09 * (f.pressure || 0)),
  );
}
export const nextPulse = (f) => 45 * (f.pressure + 1);
export function escalate(f, p, dt, spawn) {
  if (f.safe || f.village || f.pressure >= 4 || p.lock) return false;
  f.age += dt;
  if (f.age < nextPulse(f)) return false;
  f.pressure++;
  for (const e of f.enemies) {
    const max = vitality(e, f);
    e.hp = Math.max(1, Math.round((e.hp * max) / e.max));
    e.max = max;
  }
  // Prefer visible approaches. A clear field still gets distant arrivals. Never
  // spawn on a trap, chest, exit, player or another creature.
  const sites = [];
  for (const [i, j] of f.queue) {
    const q = { x: i * 4, z: j * 4 },
      d = distance(q, p);
    if (
      d < 9 ||
      d > 26 ||
      distance(q, f.exit) < 5 ||
      f.stations.some((s) => distance(s, q) < 5) ||
      f.traps.some((t) => distance(t, q) < (t.type === 2 ? 7 : 3)) ||
      f.statues.some((s) => distance(s, q) < 2.5)
    )
      continue;
    const seen = f.visible(q, p);
    if (seen && d < 13) continue;
    sites.push({ ...q, rank: d + (seen ? 0 : 7) });
  }
  sites.sort((a, b) => a.rank - b.rank);
  let sent = 0;
  for (const q of sites) {
    if (
      sent >= Math.min(4, 1 + Math.floor(f.n / 10) + Math.floor(f.pressure / 2))
    )
      break;
    if (f.enemies.some((e) => distance(e, q) < 4.5)) continue;
    spawn({
      x: q.x,
      z: q.z,
      type: f.residents[sent % f.residents.length],
      arrival: 0.86,
      reinforcement: true,
    });
    sent++;
  }
  return true;
}
