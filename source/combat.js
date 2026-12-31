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
export function fight(e, f, p, dt, move, hurt, cue) {
  const k = e.type,
    m = moves[k],
    d = distance(e, p),
    dx = p.x - e.x,
    dz = p.z - e.z;
  for (const field of ["stun", "poise", "strike", "delay"])
    e[field] = Math.max(0, e[field] - dt);
  e.walk = Math.max(0, e.walk - 6 * dt);
  if (e.stun) return;
  const strike = () => hurt(m.damage + f.n * 0.45, e);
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
    e.wind = Math.min(1, e.wind + dt / (e.follow ? 0.64 : m.prepare));
    if (e.wind < 1) return;
    e.casting = false;
    e.wind = 0;
    e.strike = 0.32;
    e.delay = m.rest;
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
  if (e.strike || (d > 12 && !e.summon) || !f.visible(e, p)) return;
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
