// Objects with moving parts share one geometry per limb in both renderers.
import * as T from "three";
import { sculpt } from "./facets.js";
const cube = new T.BoxGeometry(),
  crystal = new T.OctahedronGeometry(0.5),
  drum = new T.CylinderGeometry(0.5, 0.5, 1, 10),
  ball = new T.IcosahedronGeometry(0.5),
  hoop = new T.TorusGeometry(1, 0.109, 4, 12),
  pi = Math.PI;
const leather = 0x43252a,
  brass = 0xb78343,
  gleam = 0xf1c580,
  ink = 0x25202d,
  iron = 0x454251;
function implement(type) {
  const { joint, part, root, finish, ember } = sculpt(),
    gun = type === 2,
    steel = type === 1;
  const box = (...args) => part(root, cube, ...args);
  // The wrist is behind the guard, with a separate thumb, knuckles and vambrace.
  part(root, drum, ink, 0.048, -0.226, 0.098, 0.16, 0.238, 0.16, -0.74, 0.27);
  for (let i = 0; i < 3; i++)
    part(
      root,
      drum,
      i === 1 ? 0x75422e : brass,
      0.036 + i * 0.011,
      -0.173 - i * 0.031,
      0.059 + i * 0.03,
      0.168,
      0.027,
      0.167,
      -0.74,
      0.28,
    );
  part(root, ball, leather, 0.014, -0.106, 0.021, 0.158, 0.169, 0.156);
  for (let i = 0; i < 4; i++) {
    const y = -0.053 - i * 0.028;
    box(
      i % 2 ? 0x583c39 : 0x664740,
      -0.011,
      y,
      0.046,
      0.099,
      0.026,
      0.047,
      -0.1,
      0,
      -0.09,
    );
    part(root, drum, 0x302535, -0.051, y, 0.017, 0.033, 0.072, 0.031, pi * 0.5);
  }
  part(
    root,
    ball,
    0x835945,
    0.031,
    -0.061,
    0.074,
    0.047,
    0.098,
    0.054,
    -0.47,
    -0.75,
  );
  const sleeve = joint(root, "sleeve", 0.058, -0.265, 0.135);
  // Starts inside the wrist plates. Its local Y axis tracks the elbow below frame.
  part(sleeve, drum, 0x342833, 0, 0.495, 0, 0.157, 1.04, 0.155);
  for (const i of [0, 1, 2, 3]) {
    part(
      sleeve,
      drum,
      i === 0 ? 0x966c3d : 0x4f4040,
      0,
      0.053 + i * 0.051,
      0,
      0.174,
      0.031,
      0.169,
    );
  }
  if (gun) {
    box(leather, 0, -0.066, 0, 0.071, 0.19, 0.082, -0.27);
    box(iron, 0, 0.043, -0.089, 0.083, 0.113, 0.248);
    part(root, drum, 0x252732, 0, 0.068, -0.284, 0.077, 0.375, 0.077, pi / 2);
    box(0x827379, 0, 0.107, -0.27, 0.035, 0.013, 0.391);
    box(gleam, 0, 0.124, -0.443, 0.011, 0.024, 0.026);
    for (let i of [-1, 1]) {
      box(ink, i * 0.025, 0.119, -0.049, 0.027, 0.031, 0.023);
      box(gleam, i * 0.024, 0.122, -0.034, 0.014, 0.008, 0.007);
    }
    for (let z of [-0.454, -0.422, -0.245, -0.208])
      part(root, drum, brass, 0, 0.068, z, 0.086, 0.014, 0.086, pi / 2);
    const cyl = joint(root, "drum", 0, 0.046, -0.122);
    part(cyl, drum, brass, 0, 0, 0, 0.154, 0.127, 0.154, pi / 2);
    for (let i = 0; i < 6; i++) {
      const a = (i * pi) / 3;
      part(
        cyl,
        drum,
        ink,
        0.067 * Math.sin(a),
        0.067 * Math.cos(a),
        0,
        0.036,
        0.09,
        0.036,
        pi / 2,
      );
      part(
        cyl,
        drum,
        gleam,
        0.053 * Math.sin(a),
        0.053 * Math.cos(a),
        0.064,
        0.018,
        0.007,
        0.018,
        pi / 2,
      );
    }
    part(root, drum, ink, 0, 0.052, -0.023, 0.113, 0.065, 0.116, pi / 2);
    part(root, hoop, gleam, 0, 0.052, 0.013, 0.042, 0.042, 0.042);
    part(root, crystal, brass, 0, 0.052, 0.014, 0.039, 0.064, 0.012);
    const hammer = joint(root, "hammer", 0, 0.073, 0.021);
    part(hammer, cube, 0x836142, 0, 0.025, 0.014, 0.024, 0.072, 0.025, 0.53);
    const fire = joint(root, "fire", 0, 0.07, -0.478);
    ember(fire, 0xffcd62, 0, 0, -0.092, 0.128, 0.136, 0.31);
    for (let s of [-1, 1])
      ember(
        fire,
        0xff7623,
        s * 0.075,
        0,
        -0.041,
        0.064,
        0.254,
        0.089,
        s * 1.16,
      );
  } else {
    part(root, drum, leather, 0, -0.112, 0, 0.058, 0.22, 0.062);
    // A central fuller with a pair of bevels on each edge. Missing wedges
    // in the outline survive changes of lighting, including Egen.
    const profile = steel
      ? [
          [0, 0.057],
          [0.11, 0.048],
          [0.61, 0.034],
          [0.76, 0.0006],
        ]
      : [
          [0, 0.054],
          [0.136, 0.045],
          [0.218, 0.044],
          [0.229, 0.033],
          [0.236, 0.044],
          [0.39, 0.041],
          [0.471, 0.038],
          [0.478, 0.028],
          [0.489, 0.038],
          [0.592, 0.032],
          [0.737, 0.0006],
        ];
    const cols = steel
      ? [0xd4edf9, 0x7396ae, 0x29384f, 0x384b61, 0xa8cfdd, 0xf2ffff]
      : [0xd5bf9c, 0x716069, 0x382831, 0x49373a, 0x998381, 0xedd8ae];
    const strip = (row, j, face) => {
      const [y, w] = row;
      const x = [-1, -0.76, -0.16, 0, 0.16, 0.76, 1][j];
      const width =
        !steel && ((y === 0.229 && x > 0) || (y === 0.478 && x < 0)) ? 0.04 : w;
      const z =
        [0.001, 0.009, 0.018, 0.013, 0.018, 0.009, 0.001][j] *
        Math.min(1, w / 0.02);
      return [width * x, y, z * face];
    };
    for (let i = 1; i < profile.length; i++)
      for (let j = 0; j < 6; j++)
        for (let face of [-1, 1]) {
          const a = strip(profile[i - 1], j, face),
            b = strip(profile[i - 1], j + 1, face),
            c = strip(profile[i], j + 1, face),
            d = strip(profile[i], j, face);
          const g = new T.BufferGeometry();
          g.setAttribute(
            "position",
            new T.Float32BufferAttribute(
              (face > 0 ? [a, b, c, c, d, a] : [a, d, c, c, b, a]).flat(),
              3,
            ),
          );
          part(root, g, cols[j], 0, 0, 0, 1, 1, 1);
          g.dispose();
        }
    for (const s of [-1, 1]) {
      box(0x795033, s * 0.09, 0.003, 0, 0.19, 0.042, 0.065, 0, s * 0.052);
      box(gleam, s * 0.103, 0.018, 0.033, 0.166, 0.009, 0.007, 0, s * 0.052);
      box(brass, s * 0.174, 0.035, 0, 0.042, 0.105, 0.043, 0, -s * 0.52);
      part(root, crystal, gleam, s * 0.199, 0.086, 0, 0.047, 0.067, 0.057);
      for (let i = 0; i < 3; i++)
        box(
          brass,
          s * (0.057 + i * 0.021),
          0.047 - i * 0.009,
          0.02,
          0.023,
          0.078 - i * 0.013,
          0.026,
          0,
          -s * 0.62,
        );
      if (!steel)
        for (let j = 0; j < 12; j++) {
          const y = 0.09 + 0.038 * j + 0.021 * Math.sin(j * 3 + s);
          const x = 0.016 + 0.009 * Math.sin(j * 41 + s);
          part(
            root,
            crystal,
            j % 3 ? 0x89442d : 0xa65f38,
            s * x,
            y,
            0.019 - x * 0.25,
            0.005 + 0.009 * (j % 3),
            0.017 + 0.007 * (j % 4),
            0.003,
            0,
            s * 0.25,
          );
        }
    }
    part(root, crystal, brass, 0, 0.009, 0.027, 0.163, 0.157, 0.067);
    part(root, crystal, ink, 0, 0.009, 0.057, 0.128, 0.106, 0.026);
    part(root, hoop, gleam, 0, 0.009, 0.069, 0.041, 0.023, 0.031);
    const jewel = joint(root, "eye", 0, 0.009, 0.07);
    ember(jewel, steel ? 0x87e6fe : 0xff8435, 0, 0, 0, 0.027, 0.036, 0.015);
    for (let i = 0; i < (steel ? 9 : 3); i++)
      ember(
        root,
        steel ? 0x93e0ff : 0xd4904f,
        0,
        0.097 + i * 0.04,
        0.018,
        0.012,
        0.024,
        0.006,
      );
  }
  return finish();
}
export function arsenal() {
  return [0, 1, 2].map(implement);
}
const elbow = new T.Vector3(),
  up = new T.Vector3(0, 1, 0),
  inv = new T.Quaternion();
export function wield(models, p, t, aspect) {
  const g = models[p.gun ? 2 : p.blade ? 1 : 0];
  for (const m of models) m.visible = m === g && !p.hideWeapon;
  const s = p.swing || 0,
    progress = 1 - s;
  // Catch the blade briefly at contact without delaying the next attack.
  const catchBlade = p.lastStrike && !p.lastStrike.gun && !p.gun && !p.reduced;
  const v = catchBlade
    ? progress < 0.2
      ? progress * 1.41
      : progress < 0.35
        ? 0.282 + (progress - 0.2) * 0.09
        : 0.2955 + (progress - 0.35) * (0.7045 / 0.65)
    : progress;
  const side = p.swingSide || 1;
  const breath = Math.sin(t * 1.97) * 0.004,
    step = p.step || 0;
  const x = Math.min(0.322, 0.197 * aspect) + 0.013 * Math.sin(step * 0.5),
    y = -0.308 + breath + 0.009 * Math.sin(step);
  if (p.gun) {
    const kick = s ** 3;
    g.position.set(x * 0.81, y + 0.046 + 0.041 * kick, -0.483 + 0.04 * kick);
    g.rotation.set(0.195 + 0.31 * kick, 0.284, 0.026 - 0.073 * kick, "YXZ");
    g.getObjectByName("drum").rotation.z = (Math.PI / 3) * Math.min(1, v * 2.5);
    g.getObjectByName("hammer").rotation.x = 0.75 * kick;
    g.getObjectByName("fire").visible = s > 0.78 && !p.reduced;
  } else {
    // A fast crossing cut followed by a longer, curved return to the guard.
    const cut = Math.sin(pi * Math.pow(v, 0.58)) ** 2;
    const follow = Math.sin(2 * pi * v) * Math.sin(pi * v);
    g.position.set(
      x - cut * (side === 1 ? 0.442 : 0.29),
      y + cut * (side === 1 ? 0.051 : 0.054) + follow * 0.042,
      -0.54 - 0.147 * cut,
    );
    g.rotation.set(
      -0.64 - 0.49 * cut + 0.14 * follow,
      0.092 + cut * 0.37 * side,
      -0.22 + cut * (side === 1 ? 1.47 : -0.76) + follow * 0.21,
    );
    g.getObjectByName("eye").scale.y = p.eye ? 1.15 : 0.23;
  }
  if (!p.reduced && p.hit > 0) {
    const a = 1 - p.hit / 0.48,
      flinch = Math.sin(Math.PI * Math.min(1, a * 2.1)) * (1 - a);
    g.position.y -= flinch * 0.053;
    g.rotation.z += flinch * 0.147;
  }
  g.scale.set(
    p.gun ? 0.775 : 0.63,
    p.gun ? 0.775 : 0.745,
    p.gun ? 0.775 : 0.745,
  );
  const sleeve = g.getObjectByName("sleeve");
  elbow
    .set(x + 0.088, -0.658, -0.29)
    .sub(g.position)
    .applyQuaternion(inv.copy(g.quaternion).invert())
    .divide(g.scale)
    .sub(sleeve.position);
  sleeve.scale.y = elbow.length();
  sleeve.quaternion.setFromUnitVectors(up, elbow.normalize());
  return g;
}
// Stillwater Grove. One set of jointed models for WebGL and software.
const taper = new T.CylinderGeometry(0.32, 0.5, 1, 10);
function sanctuary(art) {
  const { joint, part, root, finish, ember, spike } = sculpt();
  const box = (...a) => part(root, cube, ...a);
  const post = (...a) => part(root, drum, ...a);
  const jade = 0x3e9c91,
    stone = 0x787382,
    dark = 0x302938,
    red = 0xaa3725;
  if (art === "shrine") {
    // Vermilion gate, curved cap, braided rope and folded paper streamers.
    for (const s of [-1, 1]) {
      const x = 1.24 * s;
      post(stone, x, 0.19, -0.6, 0.56, 0.38, 0.56);
      post(red, x, 2.12, -0.6, 0.285, 3.9, 0.285);
      for (const y of [0.49, 0.7, 3.14, 3.86])
        post(brass, x, y, -0.6, 0.312, 0.085, 0.312);
      box(ink, x, 4, -0.6, 0.53, 0.18, 0.52);
      box(red, 1.97 * s, 4.25, -0.6, 0.99, 0.19, 0.58, 0, 0.19 * s);
      box(dark, 1.98 * s, 4.4, -0.6, 1.08, 0.16, 0.72, 0, 0.19 * s);
      for (let j = 0; j < 4; j++) {
        const v = 1.22 + j * 0.14,
          h = 0.2 + 0.18 * Math.abs(Math.sin(j * 2.1));
        post(0xffecbd, s * v, h / 2, 0.38, 0.095, h, 0.095);
        ember(root, 0xffad42, s * v, h + 0.075, 0.38, 0.072, 0.145, 0.072);
      }
    }
    box(red, 0, 3.43, -0.6, 3.8, 0.19, 0.25);
    box(red, 0, 4.16, -0.6, 3.07, 0.21, 0.55);
    box(dark, 0, 4.31, -0.6, 3.04, 0.17, 0.75);
    box(brass, 0, 3.77, -0.39, 0.53, 0.8, 0.1);
    box(ink, 0, 3.77, -0.318, 0.46, 0.73, 0.08);
    part(
      root,
      crystal,
      0x82fff1,
      0,
      3.77,
      -0.252,
      0.24,
      0.52,
      0.17,
      0,
      0,
      0,
      true,
    );
    for (let i = -10; i <= 10; i++) {
      const x = i * 0.119,
        y = 2.84 + 0.23 * x * x;
      part(
        root,
        ball,
        i % 2 ? 0xc6995b : 0x996033,
        x,
        y,
        -0.52,
        0.198,
        0.104,
        0.111,
        0,
        0.42 * x,
      );
      if (i % 4 === 0)
        for (let n = 0; n < 3; n++)
          box(
            0xfff5d9,
            x + 0.04 * (n % 2),
            y - 0.137 - n * 0.133,
            -0.475,
            0.12,
            0.2,
            0.02,
            0,
            n % 2 ? 0.56 : -0.37,
          );
    }
    // Steps and a pool of jade light with a suspended drop of pure essence.
    for (const [w, y, h, col] of [
      [2.55, 0.066, 0.13, stone],
      [2.22, 0.19, 0.13, dark],
      [1.92, 0.29, 0.09, brass],
      [1.72, 0.4, 0.16, stone],
      [1.13, 0.66, 0.42, 0x524963],
      [1.58, 0.89, 0.13, brass],
      [1.94, 1.03, 0.22, jade],
    ]) {
      post(col, 0, y, 0.2, w, h, w);
    }
    part(root, drum, 0x95fff6, 0, 1.16, 0.2, 1.76, 0.045, 1.76, 0, 0, 0, true);
    for (let i = 0; i < 12; i++) {
      const a = (i * pi) / 6;
      part(
        root,
        crystal,
        0x499a8c,
        0.92 * Math.sin(a),
        1.13,
        0.2 + 0.92 * Math.cos(a),
        0.32,
        0.55,
        0.25,
        0.6,
        0,
        a,
      );
    }
    const drop = joint(root, "drop", 0, 1.85, 0.2);
    part(drop, crystal, 0x59ffe6, 0, 0, 0, 0.43, 0.91, 0.43, 0, 0, 0, true);
    part(drop, hoop, gleam, 0, 0, 0, 0.52, 0.52, 0.52);
    for (let i = 0; i < 6; i++) {
      const a = (i * pi) / 3;
      ember(
        drop,
        0xc6fff7,
        0.7 * Math.cos(a),
        0.34 * Math.sin(3 * a + 0.5),
        0.7 * Math.sin(a),
        0.055,
        0.166,
        0.055,
      );
    }
  } else if (art === "travel") {
    for (let i = 0; i < 3; i++)
      post(
        i === 1 ? brass : dark,
        0,
        0.08 + i * 0.15,
        0,
        3.3 - 0.42 * i,
        0.16,
        3.3 - 0.42 * i,
      );
    const wheel = joint(root, "wheel", 0, 1.97, 0);
    part(root, hoop, 0x59466d, 0, 1.97, 0, 1.54, 1.54, 1.54);
    part(wheel, hoop, 0xb99aff, 0, 0, 0, 1.29, 1.29, 0.25, 0, 0, 0, true);
    part(wheel, crystal, 0xdac6ff, 0, 0, 0, 0.38, 1.21, 0.38, 0, 0, 0, true);
    for (let n = 0; n < 12; n++) {
      let a = (n * pi) / 6;
      part(
        wheel,
        crystal,
        n % 3 === 0 ? 0xebd8ff : brass,
        1.53 * Math.cos(a),
        1.53 * Math.sin(a),
        0.143,
        0.17,
        0.49,
        0.16,
        0,
        a + pi * 0.5,
        0,
        true,
      );
    }
  } else if (art === "monk" || art === "smith") {
    const monk = art === "monk",
      cloth = monk ? 0xd68426 : 0x812b26,
      skin = 0xad7452;
    const torso = joint(root, "torso", 0, 1.02, 0);
    for (const s of [-1, 1]) {
      const foot = joint(root, "foot" + s, 0.155 * s, 0.71, 0);
      part(foot, drum, ink, 0, -0.29, 0, 0.21, 0.61, 0.21);
      part(foot, ball, 0x492524, 0, -0.61, 0.074, 0.24, 0.2, 0.46);
      part(
        torso,
        taper,
        cloth,
        0.352 * s,
        0.146,
        0,
        0.307,
        0.64,
        0.42,
        0,
        s * 0.21,
      );
      part(torso, ball, skin, 0.394 * s, -0.19, 0.092, 0.188, 0.253, 0.206);
    }
    part(torso, taper, monk ? 0x933b21 : ink, 0, -0.406, 0, 0.81, 0.866, 0.652);
    part(torso, ball, cloth, 0, 0.185, 0, 0.899, 0.884, 0.64);
    part(torso, drum, ink, 0, -0.004, 0, 0.702, 0.128, 0.565);
    part(torso, cube, gleam, 0, 0.004, 0.302, 0.136, 0.119, 0.061);
    part(torso, ball, skin, 0, 0.739, 0, 0.493, 0.613, 0.491);
    part(torso, drum, monk ? ink : 0x412434, 0, 0.765, 0, 0.481, 0.096, 0.483);
    part(
      torso,
      ball,
      monk ? 0xddd0b0 : 0x462d2c,
      0,
      0.58,
      0.115,
      0.435,
      0.36,
      0.36,
    );
    if (monk) {
      spike(torso, 0xc19244, 0, 1.098, 0, 1.086, 0.43);
      part(torso, drum, 0x775333, 0, 0.893, 0, 1.09, 0.048, 1.09);
      part(torso, drum, 0x5b3321, 0.471, 0.17, 0.17, 0.062, 2.26, 0.062);
      part(torso, hoop, gleam, 0.471, 1.355, 0.17, 0.172, 0.172, 0.172);
      ember(torso, 0xffda75, 0.471, 1.355, 0.17, 0.123, 0.17, 0.123);
      for (let n = -4; n <= 4; n++)
        part(
          torso,
          ball,
          0x542932,
          n * 0.062,
          0.271 + 0.012 * n * n,
          0.31 - 0.007 * n * n,
          0.091,
          0.097,
          0.091,
        );
    } else {
      part(torso, ball, ink, 0, 0.937, -0.017, 0.561, 0.332, 0.557);
      part(torso, cube, 0x4b2c23, 0, 0.008, 0.334, 0.45, 0.88, 0.056);
      for (const s of [-1, 1])
        part(torso, cube, brass, 0.17 * s, 0.21, 0.367, 0.04, 0.55, 0.04);
      part(torso, drum, leather, 0.44, 0.045, 0.127, 0.061, 0.656, 0.062);
      part(torso, cube, iron, 0.44, 0.36, 0.127, 0.385, 0.215, 0.218);
    }
  } else if (art === "blossom") {
    post(0x5a3936, 0, 1.53, 0, 0.52, 3.13, 0.48);
    for (let j = 0; j < 7; j++) {
      const a = j * 2.4,
        r = j === 0 ? 0 : 1.22 + 0.5 * Math.sin(j);
      const x = r * Math.sin(a),
        z = r * Math.cos(a),
        y = 4.6 - r * 0.72;
      part(
        root,
        drum,
        0x613937,
        x * 0.51,
        2.61,
        z * 0.51,
        0.235,
        2.77,
        0.226,
        0.712,
        0,
        a,
      );
      for (let n = 0; n < 4; n++)
        part(
          root,
          ball,
          [0xb95570, 0xd6798b, 0xf3a1a7, 0xffc3ba][n],
          x + 0.65 * Math.cos(n * 1.9 + a),
          y + n * 0.26,
          z + 0.67 * Math.sin(n * 1.91 + a),
          2.85 - n * 0.21,
          1.54 - n * 0.101,
          2.71 - n * 0.19,
          0,
          0.24 * Math.cos(a + n),
        );
    }
  }
  return finish();
}

const sculptures = new Map();
function cast(type) {
  const { joint, part, root, finish, ember, spike } = sculpt();
  if (type === "pack") {
    // The bellmaker's travelling frame, notebook and unfinished scarf.
    for (let s of [-1, 1]) {
      part(
        root,
        cube,
        0x65402e,
        s * 0.335,
        0.608,
        0,
        0.074,
        1.24,
        0.083,
        0,
        -s * 0.08,
      );
      part(root, drum, brass, s * 0.376, 1.16, 0, 0.115, 0.084, 0.118);
    }
    part(root, cube, leather, 0, 0.378, 0.037, 0.75, 0.696, 0.47);
    part(root, cube, 0x744533, 0, 0.547, 0.145, 0.782, 0.335, 0.371, -0.061);
    for (let s of [-1, 1]) {
      part(root, cube, 0x352032, s * 0.257, 0.398, 0.318, 0.081, 0.707, 0.062);
      part(root, cube, brass, s * 0.257, 0.488, 0.361, 0.109, 0.119, 0.03);
      part(root, cube, ink, s * 0.257, 0.488, 0.382, 0.059, 0.077, 0.025);
    }
    part(root, drum, 0x6f7f83, 0, 0.89, -0.076, 0.373, 1.026, 0.38, 0, pi / 2);
    for (let s of [-1, 1])
      part(
        root,
        drum,
        leather,
        s * 0.25,
        0.892,
        -0.076,
        0.392,
        0.092,
        0.392,
        0,
        pi / 2,
      );
    part(
      root,
      cube,
      0x522531,
      0.013,
      0.764,
      0.346,
      0.51,
      0.063,
      0.326,
      0.37,
      -0.015,
      0.08,
    );
    for (let s of [-1, 1]) {
      part(
        root,
        cube,
        0xf0d49c,
        s * 0.115,
        0.812,
        0.346,
        0.227,
        0.04,
        0.278,
        0.39,
        s * 0.115,
      );
      for (let i = 0; i < 4; i++)
        part(
          root,
          cube,
          0x965539,
          s * 0.115,
          0.869 - i * 0.018,
          0.259 + i * 0.043,
          0.148,
          0.009,
          0.012,
          0.39,
          s * 0.115,
        );
    }
    const lamp = joint(root, "lamp", -0.544, 0.53, 0.167);
    part(lamp, drum, 0xffb24e, 0, -0.12, 0, 0.29, 0.411, 0.29, 0, 0, 0, true);
    for (const y of [-0.34, 0.092])
      part(lamp, drum, brass, 0, y, 0, 0.364, 0.088, 0.364);
    for (let j = 0; j < 6; j++)
      part(
        lamp,
        cube,
        ink,
        0.144 * Math.sin((j * pi) / 3),
        -0.12,
        0.144 * Math.cos((j * pi) / 3),
        0.031,
        0.434,
        0.031,
      );
    spike(lamp, ink, 0, 0.198, 0, 0.392, 0.183);
    part(lamp, hoop, brass, 0, 0.303, 0, 0.099, 0.13, 0.11);
    part(root, cube, 0x352b28, -0.55, 0.39, 0.166, 0.088, 0.773, 0.072);
    part(root, cube, 0x347aa1, 0.394, 1.046, 0.108, 0.21, 0.098, 0.33);
    const scarf = joint(root, "scarf", 0.419, 1.051, 0.231);
    part(scarf, cube, 0x285b8b, 0, -0.41, 0, 0.194, 0.866, 0.049, -0.13);
    for (let y of [-0.71, -0.76])
      part(scarf, cube, 0x99d4d5, 0, y, 0.123, 0.198, 0.024, 0.016);
    for (let j = 0; j < 6; j++)
      part(
        scarf,
        cube,
        0x347aa1,
        (j - 2.5) * 0.032,
        -0.88,
        0.107,
        0.021,
        0.12 + 0.09 * Math.sin(j),
        0.032,
      );
    return finish();
  }
  const field = type === 1,
    ash = type === 2;
  if (field) {
    // Chimes carried by an impossible knot of glass suspended over the path.
    for (let j = 0; j < 7; j++) {
      const x = (j - 3) * 0.45,
        y = 3.57 + 0.19 * Math.abs(j - 3);
      part(root, cube, 0x846550, x, 4.66, 0, 0.019, 1.69, 0.019);
      part(
        root,
        crystal,
        j % 2 ? 0x88d2ce : 0x5fa2c6,
        x,
        y,
        0,
        0.38,
        1.25 - 0.12 * (j % 3),
        0.34,
      );
      part(root, drum, brass, x, y + 0.18, 0, 0.31, 0.073, 0.312);
      ember(root, 0xecfbff, x, y - 0.124, 0.105, 0.069, 0.458, 0.08);
    }
    part(root, crystal, 0x487291, 0, 5.35, 0, 3.87, 0.621, 0.544);
    return finish();
  }
  const pend = joint(root, "bell", 0, 4.768, 0);
  const profile = [
    [0.084, 0],
    [0.21, -0.19],
    [0.39, -0.24],
    [0.51, -0.43],
    [0.568, -0.954],
    [0.715, -1.252],
    [0.84, -1.34],
    [0.845, -1.45],
    [0.698, -1.451],
    [0.433, -0.59],
    [0.039, -0.374],
  ];
  const bell = new T.LatheGeometry(
    profile.map(([x, y]) => new T.Vector2(x, y)),
    18,
  );
  part(pend, bell, ash ? 0x48252b : 0x805132, 0, 0, 0, 1, 1, 1);
  bell.dispose();
  part(root, drum, brass, 0, 4.903, 0, 0.129, 0.52, 0.129);
  for (let [y, w] of [
    [-0.233, 0.744],
    [-0.426, 1.074],
    [-0.51, 1.087],
    [-1.21, 1.446],
    [-1.389, 1.765],
  ])
    part(
      pend,
      drum,
      ash ? 0xfd6b32 : brass,
      0,
      y,
      0,
      w,
      0.061,
      w,
      0,
      0,
      0,
      ash,
    );
  for (let i = 0; i < 14; i++) {
    const a = (2 * pi * i) / 14;
    part(
      pend,
      crystal,
      i % 2 ? gleam : brass,
      0.56 * Math.sin(a),
      -0.821,
      0.56 * Math.cos(a),
      0.133,
      0.37,
      0.117,
      0,
      0,
      a,
    );
  }
  part(pend, drum, ink, 0, -1.38, 0, 0.077, 0.61, 0.077);
  ember(pend, ash ? 0xff571e : 0xffac41, 0, -1.68, 0, 0.225, 0.282, 0.225);
  for (const s of [-1, 1]) {
    const cloth = joint(root, "cloth" + s, s * 1.35, 4.78, 0);
    part(cloth, cube, brass, 0, 0, 0, 0.842, 0.064, 0.082);
    for (let i = -2; i <= 2; i++) {
      const h = 1.62 - 0.155 * Math.abs(i) + 0.092 * Math.sin(2 * i);
      part(
        cloth,
        cube,
        ash ? 0x312632 : i % 2 ? 0x831e31 : 0x66152b,
        0.139 * i,
        -h / 2,
        0.028 * (i % 2),
        0.142,
        h,
        0.043,
      );
    }
    for (let q of [-1, 1])
      part(cloth, cube, brass, q * 0.269, -0.668, 0.051, 0.016, 1.21, 0.02);
    part(cloth, hoop, gleam, 0, -0.773, 0.079, 0.23, 0.101, 0.111);
    ember(cloth, 0xff9e3a, 0, -0.773, 0.088, 0.099, 0.22, 0.05);
  }
  return finish();
}
export function landmarks(f) {
  if (f.village) return [];
  const pieces = f.safe
    ? f.stations
        .filter((s) => s.kind !== "market")
        .map((s) => Object.assign(s, { art: s.kind }))
    : [{ x: f.spawn.x, z: f.spawn.z - 5.75, art: f.kind }];
  if (f.safe) {
    pieces.push({ art: "smith", x: 28.62, z: 36.03 });
    for (const [x, z] of f.trees) pieces.push({ art: "blossom", x, z });
  }
  const page = f.relics.find((o) => o.id === "pack");
  if (page) pieces.push({ ...page, art: "pack" });
  for (const o of pieces) {
    if (!sculptures.has(o.art))
      sculptures.set(o.art, f.safe ? sanctuary(o.art) : cast(o.art));
    o.mesh = sculptures.get(o.art).clone();
    o.mesh.position.set(o.x, 0, o.z);
  }
  return pieces;
}
export function sway(o, t, p) {
  const root = o.mesh;
  if (o.art === "shrine") {
    root.rotation.y = 0.46;
    const drop = root.getObjectByName("drop");
    drop.position.y = 1.89 + 0.101 * Math.sin(t * 1.82);
    drop.rotation.y = 0.38 * Math.sin(t * 0.97);
  } else if (o.art === "travel") {
    root.rotation.y = -0.45;
    root.getObjectByName("wheel").rotation.z = t * 0.28;
  } else if (o.art === "monk" || o.art === "smith") {
    const close = Math.hypot(o.x - p.x, o.z - p.z) < 3.7;
    root.position.set(o.x, 0, o.z);
    root.rotation.y = close
      ? Math.atan2(p.x - o.x, p.z - o.z)
      : o.art === "smith"
        ? -0.67
        : Math.atan2(Math.cos(o.phase), 0.7 * Math.cos(2 * o.phase));
    const step = close || o.art === "smith" ? 0 : Math.sin(o.phase * 11) * 0.33;
    for (const s of [-1, 1])
      root.getObjectByName("foot" + s).rotation.x = s * step;
    root.getObjectByName("torso").position.y =
      1.02 + 0.021 * Math.sin(t * 2.5) + 0.06 * Math.abs(step);
  } else if (o.art === "blossom") {
    root.rotation.z = 0.017 * Math.sin(t * 1.45 + o.x);
  } else if (o.art === "pack") {
    root.getObjectByName("scarf").rotation.z =
      0.139 + 0.137 * Math.sin(t * 1.9);
    root.rotation.y = 0.34;
  } else if (o.art === 1) {
    root.position.y = 0.12 * Math.sin(t * 1.15);
    root.rotation.y = 0.19 * Math.sin(t * 0.57);
  } else {
    root.getObjectByName("bell").rotation.z =
      (p.eye ? 0.104 : 0.024) * Math.sin(t * 2.5);
    for (let s of [-1, 1])
      root.getObjectByName("cloth" + s).rotation.x =
        0.116 * Math.sin(t * 1.9 + s);
  }
}
