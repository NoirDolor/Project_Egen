import { moves } from "./combat.js";
// Cosmetic events live outside the active enemy list. None of the animation
// clocks advance combat, spend resources or decide whether a hit landed.
const clamp = (x) => Math.min(1, Math.max(0, x));
const smooth = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x));
const duration = [0.69, 0.56, 0.85, 1.08];
const element = [0xba94fc, 0xc9ee69, 0xff7036, 0xffc454];

export function contact(p, e) {
  const d = Math.hypot(e.x - p.x, e.z - p.z),
    dx = (p.x - e.x) / (d || 1),
    dz = (p.z - e.z) / (d || 1);
  const reach = Math.min(
    Math.max(0, d - 0.73),
    [0.46, 0.69, 0.82, 0.51][e.type],
  );
  const side = p.swingSide || 1,
    scale = Math.min(1, d / [1.27, 1.17, 1.65, 1.94][e.type]);
  const event = {
    kind: e.type,
    x: e.x + reach * dx,
    z: e.z + reach * dz,
    y: Math.max(
      0.24,
      ([1.4, 0.75, 1.55, 1.76][e.type] + 0.69 * (e.arc || 0)) * scale,
    ),
    cx: e.x,
    cz: e.z,
    dx,
    dz,
    side,
    age: 0,
    life: p.lethal ? 1.06 : 0.35,
    gun: !!p.gun,
    blue: !!p.blade,
    kill: p.lethal,
    muzzle: {
      x: p.x + Math.sin(p.yaw) * 0.91 + Math.cos(p.yaw) * 0.14,
      z: p.z - Math.cos(p.yaw) * 0.91 + Math.sin(p.yaw) * 0.14,
      y: 1.46 + p.y + 0.86 * Math.sin(p.pitch),
    },
    early: e.casting || e.leap > 0,
  };
  e.reaction = event;
  p.contacts.push(event);
  if (p.contacts.length > 5) p.contacts.shift();
  p.lastStrike = event;
  return event;
}
export function fall(p, e) {
  e.fall = { age: 0, life: duration[e.type] };
  e.flash = 0.16;
  e.facing ??= Math.atan2(p.x - e.x, p.z - e.z);
  p.fallen.push(e);
  if (p.fallen.length > 5) p.fallen.shift().mesh?.removeFromParent();
}
export function fadeCombat(p, dt) {
  for (const mark of p.landings || []) mark.age += dt;
  if (p.landings?.length) p.landings = p.landings.filter((o) => o.age < 0.235);
  for (const b of p.contacts) b.age += dt;
  if (p.contacts.length) p.contacts = p.contacts.filter((b) => b.age < b.life);
  for (let i = p.fallen.length - 1; i >= 0; i--) {
    const e = p.fallen[i];
    e.fall.age += dt;
    e.flash = Math.max(0, e.flash - dt);
    if (e.fall.age >= e.fall.life) {
      e.mesh?.removeFromParent();
      p.fallen.splice(i, 1);
    }
  }
}
// The standard animated pose is rebuilt before every reaction. All rotations
// below are relative to that pose, including during a leap or a charged attack.
export function react(e, p) {
  const r = e.reaction,
    k = e.type;
  if (!r) return;
  const j = e.joints,
    side = r.side;
  const elapsed = r.age;
  const shock =
    smooth(elapsed / 0.049) * (1 - smooth((elapsed - 0.051) / 0.18));
  const force =
    shock *
    (r.brace ? 0.18 : r.gun ? 0.72 : 0.88) *
    (k > 1 ? 0.74 : 1) *
    (p.reduced ? 0.6 : 1);
  j.body.rotation.z += side * force * 0.276;
  j.body.rotation.y += side * force * 0.24;
  j.head.rotation.y += side * force * 0.31;
  j.head.rotation.x -= force * 0.23;
  j.body.position.z -= force * 0.063;
  for (const s of [-1, 1])
    j["arm" + s].rotation.z += s * force * (side === s ? 0.54 : 0.24);
  if (!e.fall) return;
  const a = clamp(e.fall.age / e.fall.life),
    down = smooth((a - 0.1) / 0.58),
    vanish = smooth((a - 0.55) / 0.45);
  const body = j.body;
  // The Hollow folds around the departing spark. An imp tumbles onto its side.
  if (k === 0) {
    body.rotation.y += side * down * 1.8;
    body.rotation.x += down * 0.87;
    body.position.y -= down * 0.54;
    for (const s of [-1, 1]) j["veil" + s].rotation.z += s * down * 1.1;
  } else if (k === 1) {
    body.rotation.z += side * down * 1.63;
    body.position.y += 0.29 * Math.sin(down * Math.PI) - 0.28 * down;
    j.tail.rotation.x -= down * 1.48;
    j.jaw.rotation.x += 0.48 * down;
  } else if (k === 2) {
    // Weight settles in two beats before the furnace goes dark.
    const buckle = smooth((a - 0.17) / 0.32);
    body.position.y -= 0.62 * buckle + 0.24 * down;
    body.rotation.x += down * 0.74;
    j.breath.scale.multiplyScalar(1 - 0.98 * down);
    for (const s of [-1, 1]) {
      j["stack" + s].rotation.z = -s * down * 0.85;
      j["arm" + s].rotation.z += s * down * 0.86;
    }
  } else {
    body.position.y -= 0.64 * down;
    j.head.rotation.x += 0.81 * down;
    j.dial.rotation.z += a * a * 7;
    j.dial.scale.setScalar(1 + 0.43 * down);
    for (const s of [-1, 1]) j["leg" + s].rotation.x += down * 0.97;
  }
  for (const s of [-1, 1]) j["arm" + s].rotation.x += down * 0.34;
  e.mesh.scale.multiplyScalar(1 - vanish * 0.999);
}

// Both renderers consume the same tapered strokes in world coordinates.
export function strokes(p, line) {
  footprints(p, line);
  for (const b of p.shots || []) {
    const tint = b.heavy ? 0xff5029 : 0x36ffe6;
    const at = (d, x = 0, y = 0) => ({
      x: b.x - b.ux * d + b.uz * x,
      z: b.z - b.uz * d - b.ux * x,
      y: b.y + y,
    });
    const size = b.r * 1.34;
    line(at(-size), at(size * 2.4), size * 1.59, tint);
    line(at(-size * 1.1), at(size * 0.89), size * 0.96, 0xfff7c3);
    for (let i = 0; i < 5; i++) {
      const a = i * 1.257 + b.age * 8;
      line(
        at(0, size * Math.cos(a), size * Math.sin(a)),
        at(Math.min(b.age * b.speed, b.heavy ? 1.39 : 0.92)),
        size * 0.39,
        tint,
      );
    }
  }
  for (const b of p.contacts || []) {
    const t = b.age,
      k = b.kind,
      accent = element[k];
    const { x, y, z, dx, dz, side } = b;
    const hot = b.critical
      ? 0xffe351
      : b.gun
        ? 0xffd58c
        : b.blue
          ? 0x88eeff
          : 0xffb155;
    const point = (u, v, depth = 0) => ({
      x: x + u * dz + depth * dx,
      y: y + v,
      z: z - u * dx + depth * dz,
    });
    const f = (1 - clamp(t / 0.18)) * (p.reduced ? 0.61 : 1);
    if (f > 0) {
      if (b.gun) {
        // Leave a short afterimage in the original firing direction, even if
        // the player moves the mouse before the round has faded.
        const m = b.muzzle,
          u = 0.1 + 0.9 * clamp(t / 0.103);
        if (u < 1 && !p.hideWeapon && !p.reduced)
          line(
            {
              x: m.x + (x - m.x) * u,
              y: m.y + (y - m.y) * u,
              z: m.z + (z - m.z) * u,
            },
            b,
            0.014 * f,
            0xffdc89,
          );
      } else {
        const l =
          (0.42 + 0.52 * smooth(t / 0.078)) *
          (k === 1 ? 0.77 : 1) *
          (p.reduced ? 0.71 : 1);
        for (let i = 0; i < 16; i++) {
          const arc = (q) =>
            point(
              q * l,
              q * l * side * 0.61 + 0.16 * (1 - q * q) - 0.074,
              0.04 + 0.18 * (1 - q * q),
            );
          const a = i / 8 - 1,
            mid = a + 0.0625;
          const width = f * (0.012 + 0.045 * (1 - mid * mid));
          line(
            arc(a),
            arc(a + 0.125),
            width,
            Math.abs(mid) < 0.43 ? 0xfff5ce : hot,
          );
        }
      }
      if (!p.reduced)
        for (let i = 0; i < 4; i++) {
          const angle = (i * Math.PI) / 4 + 0.26,
            u = Math.cos(angle),
            v = Math.sin(angle);
          const len = (i % 2 ? 0.19 : 0.29) * f;
          line(
            point(-u * len, -v * len, 0.117),
            point(u * len, v * len, 0.117),
            0.043 * f,
            0xfff6d6,
          );
        }
    }
    if (t < 0.34) {
      for (let i = 0; i < (p.reduced ? 5 : b.brace ? 22 : 15); i++) {
        const angle = i * 2.399 + side * 0.58;
        const speed = 1.12 + ((i * 13) % 7) * 0.44;
        const at = (q) =>
          point(
            Math.cos(angle) * q * speed,
            q * (1.06 + Math.sin(angle) * speed) - 4.9 * q * q,
            0.045 + q * (0.21 + 0.26 * (i % 4)),
          );
        const a = at(t),
          z = at(Math.max(0, t - 0.041));
        if (a.y > 0.04)
          line(
            a,
            z,
            (0.017 + 0.009 * (i % 3)) * (1 - t / 0.34),
            i % 3 ? hot : accent,
          );
      }
    }
    if (!b.kill) continue;
    // Fragments lift away in the colour of the creature. Only stored essence
    // travels towards the player. The end of the trail stays clear of the lens.
    for (let i = 0; i < (p.reduced ? 7 : 26); i++) {
      const a = (t - 0.094 - (i % 7) * 0.039) / 0.634;
      if (a <= 0 || a >= 1) continue;
      const ethereal = k === 0 || k === 3;
      const at = (q) => {
        const theta = i * 2.4 + q * (ethereal ? 2.5 : 0.45);
        const rad = 0.16 + (i % 6) * 0.061 + q * (ethereal ? 0.47 : 1.03);
        return {
          x: b.cx + Math.sin(theta) * rad,
          z: b.cz + Math.cos(theta) * rad,
          y: Math.max(
            0.06,
            0.24 +
              (y * (i % 9)) / 9 +
              q * (ethereal ? 1.82 : 1.48) -
              q * q * (ethereal ? 0.26 : 2.66),
          ),
        };
      };
      line(
        at(a),
        at(a + 0.063),
        0.047 * (1 - a * a),
        i % 4 ? accent : 0xffefc6,
      );
    }
    if (!b.gain || p.reduced) continue;
    for (let i = 0; i < 6; i++) {
      const a = (t - 0.185 - i * 0.038) / 0.64;
      if (a < 0 || a > 1) continue;
      const at = (q) => {
        const u = smooth(q),
          theta = i * 2.39 + q * 4.8,
          rad = (1 - u) * (0.24 + Math.sin(Math.PI * q) * 0.37);
        return {
          x: b.cx + (p.x - b.cx) * u + Math.sin(theta) * rad,
          y:
            y +
            (0.87 + p.y - y) * u +
            0.64 * Math.sin(Math.PI * q) +
            Math.cos(theta) * rad,
          z: b.cz + (p.z - b.cz) * u + Math.cos(theta) * rad,
        };
      };
      line(
        at(a),
        at(Math.max(0, a - 0.038)),
        0.035 * (1 - a * 0.55),
        b.shade ? 0xb2d6ff : 0xe496fd,
      );
    }
  }
}

// Snapshot the committed attack before the Keeper switches to its outer ring.
// These fading marks show what already landed and have no collision.
export function landing(p, e) {
  const outer = e.type === 3 && e.follow;
  const radii = outer
    ? [2.35, 5.35]
    : [e.type === 1 ? 1.03 : moves[e.type].range];
  p.landings.push({
    x: e.x,
    z: e.z,
    kind: e.type,
    aim: e.aim,
    age: 0,
    radii,
    side: e.side,
  });
  if (p.landings.length > 6) p.landings.shift();
}
export function footprints(p, line) {
  for (const mark of p.landings || []) {
    const t = mark.age / 0.235,
      k = mark.kind;
    if (t >= 1) continue;
    const strength = 1 - t;
    const color = k === 2 ? 0xed7132 : k === 3 ? 0xffd186 : 0xffa467;
    for (const r of mark.radii) {
      const n = k === 0 ? 18 : 44;
      const pt = (a) => {
        const heading =
          k === 0 ? mark.aim + Math.acos(0.16) * (a * 2 - 1) : a * 2 * Math.PI;
        return {
          x: mark.x + r * Math.sin(heading),
          y: 0.056,
          z: mark.z + r * Math.cos(heading),
        };
      };
      for (let i = 0; i < n; i++) {
        const a = pt(i / n),
          b = pt((i + 0.89) / n);
        line(a, b, (p.reduced ? 0.023 : 0.046) * strength, color);
        if (!p.reduced && k >= 2 && i % 3 === 0) {
          const h = (0.095 + 0.12 * Math.sin(i) ** 2) * Math.sin(t * Math.PI);
          line(a, { ...a, y: a.y + h }, 0.048 * strength, 0xffb065);
        }
      }
    }
  }
}
