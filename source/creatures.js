import { react } from "./impact.js";
import { sculpt } from "./facets.js";
// Both renderers share joint pivots, colours, poses and faceted geometry.
import * as T from "three";
const pi = Math.PI,
  assets = new Map();
const block = new T.BoxGeometry(),
  rock = new T.IcosahedronGeometry(0.5, 0),
  tip = new T.ConeGeometry(0.5, 1, 6),
  belt = new T.CylinderGeometry(0.5, 0.5, 1, 8),
  ring = new T.TorusGeometry(1, 0.03, 4, 18);
const bone = 0xe8cc91,
  gold = 0xdca849,
  iron = 0x353449,
  dark = 0x191522;
function template(kind, ranged) {
  const { root, joint, part, spike, ember, finish } = sculpt();
  const imp = kind === 1,
    ash = kind === 2,
    king = kind === 3;
  const body = joint(root, "body", 0, [1.12, 0.65, 1.37, 1.4][kind], 0);
  const head = joint(
    body,
    "head",
    0,
    [0.56, 0.11, 0.66, 0.81][kind],
    imp ? 0.47 : 0.06,
  );
  if (imp) {
    part(body, rock, 0x567141, 0, 0, -0.06, 0.92, 0.8, 1.66);
    part(head, rock, 0x83943e, 0, 0.05, 0.08, 0.92, 0.74, 0.91);
    part(head, rock, 0x263b29, 0, -0.14, 0.38, 0.56, 0.34, 0.56);
    for (let i = 0; i < 5; i++)
      spike(
        body,
        0x97ae48,
        0,
        0.4,
        -0.68 + i * 0.21,
        0.185,
        0.43 + i * 0.06,
        0,
        -0.47,
      );
    for (let s of [-1, 1]) {
      spike(head, 0x375134, s * 0.39, 0.29, -0.07, 0.34, 0.75, -s * 0.68);
      spike(head, bone, s * 0.18, -0.25, 0.51, 0.094, 0.35, pi);
      ember(
        head,
        0xceff3f,
        s * 0.179,
        0.08,
        0.398,
        0.255,
        0.112,
        0.15,
        s * 0.36,
      );
      for (const a of [-1, 1]) {
        let leg = joint(
          body,
          (a === 1 ? "arm" : "leg") + s,
          s * 0.34,
          0.05,
          a * 0.41,
        );
        part(leg, rock, 0x426334, 0, -0.19, 0, 0.37, 0.6, 0.47);
        part(leg, block, 0x34392b, 0, -0.46, 0.03, 0.185, 0.39, 0.18, -0.32);
        part(leg, rock, 0x23292a, 0, -0.609, 0.135, 0.27, 0.17, 0.4);
        for (let i = -1; i <= 1; i++)
          spike(leg, bone, i * 0.081, -0.64, 0.315, 0.076, 0.184, 0, pi * 0.56);
        spike(
          leg,
          0x849e39,
          s * 0.08,
          0.084,
          -0.16,
          0.19,
          0.49,
          -s * 0.47,
          -0.98,
        );
      }
    }
    let tail = joint(body, "tail", 0, 0.045, -0.57);
    part(tail, rock, 0x76a33b, 0, 0.16, -0.326, 0.22, 0.32, 0.99, 0.48);
  } else if (ash) {
    const basalt = 0x4e4148;
    part(body, rock, basalt, 0, 0.09, 0, 1.92, 1.63, 1.43);
    part(body, rock, 0x372936, 0, -0.31, 0, 1.25, 1.03, 1.14);
    ember(body, 0xff6717, 0, 0.16, 0.61, 0.94, 0.84, 0.4);
    for (let j = -2; j <= 2; j++)
      part(body, block, 0x2b1d24, j * 0.166, 0.15, 0.782, 0.07, 0.6, 0.1);
    part(head, rock, 0x4a3335, 0, 0.04, 0, 0.89, 0.68, 0.87);
    for (let s of [-1, 1]) {
      ember(
        head,
        0xffd449,
        s * 0.137,
        0.04,
        0.36,
        0.251,
        0.064,
        0.12,
        s * 0.23,
      );
      let arm = joint(body, "arm" + s, s * 0.862, 0.38, 0);
      part(arm, rock, basalt, 0, 0, 0, 1, 0.88, 0.96);
      for (let i = 0; i < 3; i++)
        spike(
          arm,
          0x362635,
          s * (0.06 + i * 0.16),
          0.46,
          -0.26 + i * 0.21,
          0.34,
          0.84 - 0.112 * i,
          -s * 0.31,
        );
      part(
        arm,
        belt,
        0xff7114,
        s * 0.12,
        -0.4,
        0,
        0.52,
        0.24,
        0.56,
        0,
        0,
        0,
        true,
      );
      part(arm, rock, basalt, s * 0.13, -0.805, 0.07, 0.88, 1.01, 0.94);
      for (let i = -1; i <= 1; i++)
        part(
          arm,
          block,
          0x2a222b,
          s * 0.127 + i * 0.17,
          -1.04,
          0.339,
          0.15,
          0.382,
          0.22,
        );
      let leg = joint(body, "leg" + s, s * 0.396, -0.478, 0);
      part(leg, rock, basalt, 0, -0.278, 0, 0.79, 0.952, 0.88);
      part(
        leg,
        belt,
        0xff6611,
        0,
        -0.54,
        0.033,
        0.59,
        0.11,
        0.66,
        0,
        0,
        0,
        true,
      );
      part(leg, rock, dark, 0, -0.71, 0.12, 0.84, 0.52, 1.1);
    }
  } else {
    const cloak = king ? 0x881d28 : 0x493054;
    part(body, rock, king ? iron : 0x352443, 0, 0.18, 0, 1.16, 1.12, 0.86);
    for (let i = -3; i <= 3; i++) {
      const side = i * 0.152;
      part(
        body,
        tip,
        i % 2 ? cloak : king ? 0x611626 : 0x271f3e,
        side,
        -0.325,
        -0.287 + side * side * 0.44,
        0.44,
        1.77 - 0.15 * Math.cos(6 * i),
        0.56,
        0.21,
        -side * 0.43,
      );
    }
    part(
      head,
      rock,
      king ? 0x776146 : 0x493465,
      0,
      0.082,
      0,
      0.976,
      1.04,
      0.906,
    );
    part(head, rock, dark, 0, 0.031, 0.197, 0.69, 0.74, 0.65);
    if (king) {
      part(
        head,
        ring,
        0xffcd68,
        0,
        0.23,
        -0.386,
        0.901,
        0.901,
        0.9,
        0,
        0,
        0,
        true,
      );
      part(head, belt, gold, 0, 0.374, 0, 0.879, 0.151, 0.889);
      for (let i = -2; i <= 2; i++)
        spike(
          head,
          gold,
          i * 0.192,
          0.612,
          0.25 - i * i * 0.063,
          0.196,
          0.82 - 0.095 * Math.abs(i),
          -i * 0.16,
        );
      for (let i = -2; i <= 2; i++)
        part(
          head,
          block,
          gold,
          0.085 * i,
          -0.134,
          0.47 - Math.abs(i) * 0.019,
          0.044,
          0.258,
          0.068,
        );
    } else {
      spike(head, 0x342146, 0, 0.432, -0.092, 0.71, 0.694, 0, -0.36);
      part(head, rock, bone, 0, -0.01, 0.434, 0.53, 0.59, 0.195);
      part(head, rock, 0x180e1d, 0, -0.113, 0.53, 0.093, 0.142, 0.06);
    }
    for (let s of [-1, 1]) {
      if (!king)
        spike(head, bone, s * 0.413, 0.399, 0.014, 0.181, 0.679, -s * 0.43);
      ember(
        head,
        king ? 0xffca54 : 0xff331d,
        s * 0.132,
        0.071,
        0.52,
        0.182,
        0.067,
        0.086,
        s * 0.31,
      );
      part(
        body,
        block,
        gold,
        s * 0.19,
        0.263,
        0.407,
        0.507,
        0.068,
        0.08,
        0,
        s * 0.46,
      );
      const arm = joint(body, "arm" + s, s * 0.52, 0.397, 0);
      part(arm, rock, cloak, 0, -0.317, 0, 0.423, 1, 0.433);
      part(arm, rock, king ? gold : 0x644276, 0, 0.003, 0, 0.588, 0.489, 0.68);
      part(arm, belt, gold, 0, -0.61, 0, 0.296, 0.096, 0.31);
      for (let i = -1; i <= 1; i++)
        spike(arm, bone, i * 0.095, -0.716, 0.093, 0.103, 0.377, pi, -0.63);
      if (king) {
        const leg = joint(body, "leg" + s, s * 0.236, -0.511, 0);
        part(leg, belt, iron, 0, -0.35, 0, 0.353, 0.782, 0.382);
        part(leg, rock, gold, 0, -0.29, 0.18, 0.346, 0.405, 0.271);
        part(leg, block, dark, 0, -0.747, 0.07, 0.357, 0.259, 0.549);
        if (s === 1) {
          part(arm, belt, gold, 0.23, -0.28, 0.192, 0.07, 2.39, 0.07);
          ember(arm, 0xff871d, 0.23, 1, 0.192, 0.28, 0.434, 0.266);
          part(arm, ring, gold, 0.23, 1, 0.192, 0.27, 0.27, 0.28);
        }
      }
    }
    ember(body, 0xff8120, 0, 0.108, 0.421, 0.132, 0.228, 0.099);
  }
  // Distinctive outlines and secondary motion, baked into the rig's limbs.
  if (imp) {
    const jaw = joint(head, "jaw", 0, -0.21, 0.21);
    part(jaw, rock, 0x3c512a, 0, -0.07, 0.2, 0.54, 0.17, 0.59);
    for (let s of [-1, 1]) {
      spike(jaw, bone, s * 0.18, 0.025, 0.38, 0.077, 0.18);
      for (let i = 0; i < 3; i++) {
        spike(
          head,
          0xa7bd58,
          s * (0.29 + i * 0.052),
          0.12 - i * 0.08,
          -0.1,
          0.12,
          0.48,
          -s * 1.19,
          -0.73,
        );
        part(
          body,
          rock,
          0x394c2b,
          s * 0.31,
          0.16,
          -0.43 + i * 0.28,
          0.26,
          0.42,
          0.46,
          0.42,
        );
      }
    }
    for (let i = 0; i < 4; i++)
      spike(
        body.getObjectByName("tail"),
        0xbed268,
        0,
        0.22 + i * 0.055,
        -0.29 - i * 0.13,
        0.08,
        0.23,
        0,
        -0.56,
      );
  } else if (ash) {
    for (let s of [-1, 1]) {
      for (let i = 0; i < 4; i++) {
        part(
          body,
          rock,
          0x2e2632,
          s * (0.56 - i * 0.048),
          0.44 - i * 0.24,
          0.38,
          0.58,
          0.34,
          0.43,
          0,
          s * 0.32,
        );
        ember(
          body,
          0xff9630,
          s * (0.53 - i * 0.042),
          0.33 - i * 0.24,
          0.552,
          0.26,
          0.044,
          0.067,
          s * 0.32,
        );
      }
      const stack = joint(body, "stack" + s, s * 0.51, 0.42, -0.42);
      part(
        stack,
        belt,
        0x271e2b,
        0,
        0.25,
        0,
        0.48,
        0.95,
        0.51,
        -0.26,
        -s * 0.18,
      );
      part(
        stack,
        belt,
        0x695460,
        s * 0.08,
        0.68,
        -0.11,
        0.59,
        0.14,
        0.6,
        -0.26,
        -s * 0.18,
      );
      ember(stack, 0xff8838, s * 0.08, 0.74, -0.11, 0.41, 0.17, 0.44);
      for (let i = 0; i < 3; i++)
        spike(
          stack,
          0xfd7529,
          s * 0.08 + 0.1 * (i - 1),
          0.85,
          -0.1,
          0.135,
          0.46 - i * 0.08,
          -s * 0.23,
          -0.32,
        );
    }
    for (let i = -2; i <= 2; i++)
      spike(
        head,
        0x271a24,
        i * 0.088,
        -0.18,
        0.31,
        0.077,
        0.39 - 0.054 * Math.abs(i),
        pi,
      );
  } else {
    for (let s of [-1, 1]) {
      const streamer = joint(body, "veil" + s, s * 0.43, 0.41, -0.24);
      for (let i = 0; i < 3; i++)
        part(
          streamer,
          tip,
          king ? 0x9b1c26 : 0x715086,
          s * i * 0.11,
          -0.55 + i * 0.13,
          -0.12,
          0.26,
          1.47 - i * 0.08,
          0.24,
          pi + 0.16,
          s * (0.14 + i * 0.085),
        );
      for (let i = 0; i < 4; i++) {
        part(
          body,
          block,
          king ? 0xaa773f : 0x987886,
          s * (0.29 - i * 0.04),
          0.02 - i * 0.16,
          0.395,
          0.082,
          0.125,
          0.065,
          0,
          -s * 0.32,
        );
        const arm = body.getObjectByName("arm" + s);
        part(
          arm,
          rock,
          king ? 0x826344 : 0x51355e,
          s * (0.15 + i * 0.033),
          -0.08 - i * 0.109,
          0.091,
          0.31,
          0.24,
          0.42,
          0,
          s * 0.22,
        );
      }
      if (king) {
        for (let j = 0; j < 5; j++) {
          const a = s * (0.54 + j * 0.44);
          spike(
            head,
            gold,
            Math.sin(a) * 0.99,
            0.23 + Math.cos(a) * 0.99,
            -0.38,
            0.089,
            j % 2 ? 0.29 : 0.48,
            -a,
          );
        }
      } else {
        part(
          head,
          rock,
          bone,
          s * 0.114,
          -0.184,
          0.46,
          0.126,
          0.224,
          0.114,
          0,
          -s * 0.14,
        );
        spike(head, bone, s * 0.49, 0.67, -0.012, 0.137, 0.43, s * 0.27, -0.22);
        part(head, ring, gold, s * 0.39, -0.132, 0.078, 0.098, 0.162, 0.072);
      }
    }
    if (king) part(body, rock, 0xa01122, 0, 0.28, 0.37, 0.43, 0.45, 0.15);
  }
  // The different orders bear parts of the same bellmaker's seal.
  if (imp) {
    for (const s of [-1, 1]) {
      const frill = joint(head, "frill" + s, s * 0.275, 0.14, 0.01);
      for (let i = 0; i < 4; i++) {
        const a = 0.44 + i * 0.48;
        part(
          frill,
          rock,
          i % 2 ? 0x61874c : 0x92ab53,
          s * Math.sin(a) * 0.28,
          Math.cos(a) * 0.32,
          -0.12,
          0.17,
          0.82 - i * 0.077,
          0.16,
          -0.39,
          -s * a,
        );
        ember(
          frill,
          0xffc239,
          s * Math.sin(a) * 0.48,
          Math.cos(a) * 0.52,
          -0.195,
          0.058,
          0.069,
          0.05,
        );
      }
      part(
        head,
        rock,
        0x2b3b25,
        s * 0.178,
        0.154,
        0.393,
        0.33,
        0.083,
        0.153,
        0,
        s * 0.29,
      );
      part(head, rock, dark, s * 0.084, -0.094, 0.624, 0.073, 0.063, 0.05);
      for (let i = 0; i < 3; i++)
        spike(
          head,
          0xf7daaa,
          s * (0.05 + i * 0.046),
          -0.218,
          0.55 - i * 0.012,
          0.047,
          0.117,
          pi,
        );
    }
  } else if (ash) {
    const breath = joint(body, "breath", 0, 0.16, 0.817);
    ember(breath, 0xffda58, 0, 0, 0, 0.185, 0.33, 0.085);
    for (const s of [-1, 1]) {
      const chain = joint(body, "chain" + s, s * 0.74, 0.37, 0.46);
      for (let i = 0; i < 5; i++)
        part(
          chain,
          belt,
          i % 2 ? iron : 0x99715c,
          0,
          -0.165 * i,
          0,
          0.125,
          0.178,
          0.106,
          0.11,
          0,
          i * 0.57,
        );
      part(chain, rock, iron, 0, -0.91, 0, 0.27, 0.45, 0.31);
      ember(chain, 0xff6626, 0, -0.91, 0.115, 0.05, 0.17, 0.035);
      part(
        head,
        rock,
        0x251f29,
        s * 0.22,
        0.124,
        0.344,
        0.41,
        0.104,
        0.235,
        0,
        s * 0.26,
      );
      for (let i = 0; i < 3; i++)
        spike(
          head,
          0x53343a,
          s * (0.34 - i * 0.126),
          0.289,
          0.036,
          0.19,
          0.41 + i * 0.119,
          -s * (0.61 - i * 0.21),
          -0.16,
        );
    }
  } else if (king) {
    const dial = joint(head, "dial", 0, 0.23, -0.42);
    part(dial, ring, 0x9b6b37, 0, 0, 0, 1.17, 1.17, 1.17);
    for (let i = 0; i < 12; i++) {
      const a = (pi * i) / 6;
      ember(
        dial,
        i % 3 ? 0xff761e : 0xffedb0,
        Math.sin(a) * 1.17,
        Math.cos(a) * 1.17,
        0,
        0.103,
        0.24,
        0.08,
        -a,
      );
    }
    for (const s of [-1, 1]) {
      const arm = body.getObjectByName("arm" + s);
      for (let i = 0; i < 3; i++) {
        part(
          arm,
          rock,
          i === 1 ? 0x922831 : 0xc58f42,
          s * (0.03 + i * 0.09),
          0.168 - i * 0.108,
          0.132,
          0.82,
          0.336,
          0.65,
          0,
          -s * 0.18,
        );
        spike(
          arm,
          gold,
          s * (0.12 + i * 0.136),
          0.301 - i * 0.089,
          0,
          0.126,
          0.495,
          -s * (0.16 + i * 0.41),
        );
      }
    }
  } else {
    const mantle = joint(body, "mantle", 0, 0.39, 0.085);
    for (const s of [-1, 1]) {
      for (let i = 0; i < 4; i++) {
        part(
          mantle,
          rock,
          i % 2 ? 0x341f42 : 0x613e66,
          s * (0.33 + 0.12 * i),
          0.066 - i * 0.028,
          0.117,
          0.385,
          0.62,
          0.293,
          0,
          -s * (0.69 + i * 0.18),
        );
        part(
          mantle,
          block,
          0x9b7146,
          s * (0.31 + i * 0.105),
          -0.044 - 0.054 * i,
          0.227,
          0.163,
          0.029,
          0.094,
          0,
          -s * 0.45,
        );
      }
      part(
        head,
        rock,
        0x371629,
        s * 0.128,
        0.061,
        0.505,
        0.242,
        0.168,
        0.06,
        0,
        s * 0.27,
      );
      for (let i = 0; i < 3; i++)
        part(
          head,
          block,
          bone,
          s * (0.031 + i * 0.054),
          -0.22 + 0.023 * i,
          0.466,
          0.039,
          0.102,
          0.058,
          0,
          s * 0.081,
        );
      const chain = joint(mantle, "chain" + s, s * 0.68, -0.09, 0.22);
      for (let i = 0; i < 4; i++)
        part(chain, belt, 0xb5915e, 0, -i * 0.082, 0, 0.046, 0.086, 0.046);
      part(chain, tip, gold, 0, -0.375, 0, 0.134, 0.16, 0.138);
      ember(chain, 0xff643c, 0, -0.47, 0, 0.05, 0.08, 0.05);
    }
  }

  if (ranged) {
    const crown = joint(
      body,
      "crown",
      0,
      imp ? 0.39 : 1.24,
      imp ? -0.21 : -0.44,
    );
    const charge = joint(body, "charge", 0, imp ? 0.14 : 0.1, imp ? 1.1 : 1.14);
    const tint = imp ? 0x5dffee : 0xff462c;
    if (imp) {
      for (let n = -3; n <= 3; n++) {
        const a = n * 0.385;
        part(
          crown,
          tip,
          0x14516c,
          0.46 * Math.sin(a),
          0.46 * Math.cos(a),
          0,
          0.216,
          0.95,
          0.242,
          0,
          -a,
        );
        ember(
          crown,
          tint,
          0.84 * Math.sin(a),
          0.84 * Math.cos(a),
          0,
          0.157,
          0.419,
          0.17,
          -a,
        );
      }
    } else {
      part(crown, ring, 0xaa2722, 0, 0, 0, 1.15, 1.15, 1.16);
      for (let n = 0; n < 12; n++) {
        const a = (pi * n) / 6;
        part(
          crown,
          block,
          gold,
          1.12 * Math.sin(a),
          1.12 * Math.cos(a),
          0,
          0.18,
          0.32,
          0.31,
          0,
          -a,
        );
        ember(
          crown,
          tint,
          1.33 * Math.sin(a),
          1.33 * Math.cos(a),
          0,
          0.17,
          0.73,
          0.23,
          -a,
        );
      }
    }
    ember(charge, tint, 0, 0, 0, 0.39, 0.39, 0.39);
    part(charge, ring, 0xfff3bc, 0, 0, 0, 0.33, 0.33, 0.33, 0, 0, 0, true);
  }
  return finish();
}
// Materials are shared by all instances. Never tint every enemy when one is hit.
const bright = new WeakMap();
export function rig(e) {
  const key = e.type + (e.ranged ? 4 : 0);
  if (!assets.has(key)) assets.set(key, template(e.type, e.ranged));
  const root = assets.get(key).clone();
  const joints = {};
  root.traverse((o) => {
    if (o.name) joints[o.name] = o;
  });
  e.surfaces = [];
  root.traverse((o) => {
    if (!o.isMesh || !o.material.isMeshLambertMaterial) return;
    const normal = o.material;
    if (!bright.has(normal)) {
      const m = normal.clone();
      m.emissive.setHex(0x93543a);
      bright.set(normal, m);
    }
    e.surfaces.push([o, normal, bright.get(normal)]);
  });
  e.joints = joints;
  e.mesh = root;
  return root;
}
export function pose(e, p, t) {
  const j = e.joints,
    k = e.type,
    g = e.mesh,
    phase = e.stride || 0,
    walk = e.walk || 0;
  const lit = !p.reduced && e.flash > 0.101;
  if (lit !== e.lit) {
    e.lit = lit;
    for (const [o, normal, bright] of e.surfaces)
      o.material = lit ? bright : normal;
  }
  const idle = Math.sin(t * 2.8 + e.z * 0.3),
    wind = e.wind || 0,
    hit = Math.sin(((e.strike || 0) / 0.32) * pi),
    hurt = Math.max(e.flash || 0, 0) * (e.reaction?.brace ? 1.35 : 4.35);
  g.position.set(e.x, -1.27 * ((e.arrival || 0) / 0.44) ** 2, e.z);
  g.rotation.y = e.facing ?? Math.atan2(p.x - e.x, p.z - e.z);
  const d = Math.hypot(e.x - p.x, e.z - p.z);
  g.visible = d > 0.28 && d < 42;
  // Limit angular size during a point-blank pass, keeping the feet on the floor.
  const scale = Math.min(1, d / [1.27, 1.17, 1.65, 1.94][k]);
  g.scale.setScalar(scale);
  j.body.position.y =
    [1.18, 0.65, 1.37, 1.4][k] +
    (k === 0
      ? 0.1 * idle
      : 0.018 * idle + 0.054 * Math.abs(Math.sin(phase)) * walk);
  j.body.rotation.x = hit * 0.24 - wind * 0.195 - hurt * 0.28;
  j.body.rotation.y = Math.sin(phase) * 0.126 * walk + wind * 0.22;
  j.body.position.y +=
    (e.arc || 0) * 0.69 - (k === 1 ? 0.18 : k === 2 ? 0.15 : 0.04) * wind;
  j.body.position.z = hit * 0.13 - hurt * 0.12;
  j.body.rotation.z =
    (e.stun ? 0.21 : 0) * Math.sin(hurt * pi * 0.7) +
    (k === 0 ? -0.16 * wind : 0.026 * walk * Math.sin(phase));
  if (k === 0) j.body.rotation.y += (e.side || 1) * (0.57 * wind - 0.72 * hit);
  if (k === 1) j.body.rotation.x += 0.21 * wind - 0.27 * (e.arc || 0);
  if (k === 2) j.body.rotation.x += 0.46 * hit;
  j.head.rotation.y = -j.body.rotation.y + idle * 0.06;
  j.head.rotation.x = wind * 0.105 + hit * 0.218;
  if (j.mantle) j.mantle.rotation.z = 0.08 * idle + 0.18 * wind;
  if (j.dial) j.dial.rotation.z = t * 0.33 + wind * 1.26;
  if (j.breath) j.breath.scale.setScalar(1 + idle * 0.12 + wind * 0.4);
  for (const s of [-1, 1]) {
    const frill = j["frill" + s];
    if (frill)
      frill.rotation.z = s * (0.16 * idle - 0.36 * wind + 0.34 * (e.arc || 0));
    const chain = j["chain" + s];
    if (chain)
      chain.rotation.z =
        s * (0.12 + 0.18 * walk * Math.sin(phase) + 0.07 * idle + 0.3 * wind);
  }
  if (j.tail) {
    j.tail.rotation.y = Math.sin(t * 6) * 0.51;
    j.tail.rotation.x = wind * 0.75 - (e.arc || 0) * 0.36;
    j.jaw.rotation.x = 0.055 + 0.04 * idle + 0.56 * (wind + (e.arc || 0));
  }
  for (let s of [-1, 1]) {
    const stride = s * Math.sin(phase) * walk;
    const arm = j["arm" + s],
      leg = j["leg" + s];
    arm.rotation.x =
      k === 1
        ? stride * 0.59
        : -0.164 + stride * 0.415 - 0.1 * idle - wind * 0.62 - hit * 0.97;
    arm.rotation.z = s * (k === 1 ? 0.11 : 0.16 + wind * 0.37);
    if (leg) {
      leg.rotation.x = -stride * (k === 1 ? 0.59 : 0.38) + (e.arc || 0) * 0.8;
      leg.position.y =
        [0, 0.05, -0.478, -0.511][k] +
        Math.max(0, Math.cos(phase) * s) * walk * 0.105;
    }
    if (k === 0) arm.rotation.x -= 0.74 * wind + 0.46 * hit;
    if (k === 1) arm.rotation.x -= (e.arc || 0) * 0.94;
    if (k === 2) {
      arm.rotation.x -= wind * 1.83 - hit * 0.81;
      j["stack" + s].scale.y = 1 + 0.038 * Math.sin(t * 12 + s) + 0.22 * wind;
    }
    if (k === 3) arm.rotation.z += s * (e.follow ? 0.89 : 0.44) * wind;
    if (j["veil" + s]) {
      j["veil" + s].rotation.x =
        0.14 * Math.sin(t * 3 + s) + 0.4 * walk + 0.31 * wind;
      j["veil" + s].rotation.z =
        s * (0.03 + 0.15 * wind + 0.11 * Math.sin(t * 2.7 + s));
    }
  }
  if (j.crown) {
    j.crown.rotation.z = k === 1 ? 0.17 * idle : t * 0.51 + wind * 1.76;
    j.charge.visible = !!e.casting;
    j.charge.scale.setScalar(0.28 + wind * (k === 1 ? 0.57 : 1.19));
    if (e.casting) {
      j.body.rotation.x = -wind * 0.12;
      j.head.rotation.x = wind * 0.11;
    }
  }
  react(e, p);
}
