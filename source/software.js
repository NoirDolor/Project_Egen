import { strokes } from "./impact.js";
import { arsenal, wield, landmarks, sway } from "./models.js";
import atlas from "./materials.webp?inline";
import {
  physical,
  trapPose,
  radius,
  CAGE,
  bolts,
  boltHeight,
  world,
} from "./hazards.js";
import { warning } from "./combat.js";
import { drawFigure } from "./software-figures.js";
import stoneUrl from "./masonry.webp?inline";
// A first-person software renderer for devices without WebGL 2.
import { point, dist } from "./labyrinth.js";
export function software(canvas) {
  const wallImage = typeof Image === "undefined" ? null : new Image();
  if (wallImage) wallImage.src = stoneUrl;
  const materials = new Image();
  let table;
  materials.onload = () => {
    const panel = document.createElement("canvas");
    panel.width = panel.height = 512;
    const g = panel.getContext("2d");
    g.drawImage(materials, 0, 0, 512, 512);
    table = g.getImageData(0, 0, 512, 512).data;
  };
  materials.src = atlas;
  const equipment = arsenal();
  const c = canvas.getContext("2d"),
    pi = Math.PI;
  let buffer, w, h, lens, depth, horizon, cos, sin, hero, objects;
  function resize() {
    w = canvas.width = Math.min(800, innerWidth);
    h = canvas.height = Math.round((w * innerHeight) / innerWidth);
    buffer = c.createImageData(w, h);
    lens = h * 0.74;
    depth = new Float32Array(w);
    c.imageSmoothingEnabled = false;
  }
  resize();
  window.addEventListener("resize", resize);
  function rect(x, y, a, b, color) {
    c.fillStyle = color;
    c.fillRect(x, y, a, b);
  }
  function poly(color, ...v) {
    c.fillStyle = color;
    c.beginPath();
    for (let i = 0; i < v.length; i += 2) c.lineTo(v[i], v[i + 1]);
    c.closePath();
    c.fill();
  }
  function aura(x, y, r, col) {
    let g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, col);
    g.addColorStop(1, col.slice(0, 7) + "00");
    rect(x - r, y - r, 2 * r, 2 * r, g);
  }
  function loop(x, y, r, b, col) {
    c.strokeStyle = col;
    c.lineWidth = Math.max(0.018, r * 0.026);
    c.beginPath();
    c.ellipse(x, y, r, b, 0, 0, 2 * pi);
    c.stroke();
  }
  function build(f) {
    objects = [...f.statues, ...landmarks(f)];
    if (f.village) {
      objects.push(...f.relics);
      for (const z of [15, 31, 42])
        for (const x of [19, 29]) objects.push({ x, z, id: "light" });
      objects.push({ x: 18.13, z: 37.56, id: "light" });
      for (const x of [12, 36]) objects.push({ x, z: 26, id: "cart" });
      return;
    }
    for (let [x, z] of f.queue) {
      let p = point([x, z]);
      if (f.kind !== 1 && (x + z) % 3 === 0 && !f.open(x - 1, z))
        objects.push({ ...p, x: p.x - 1.77, lamp: true });
      if (f.kind === 0 && (z + x) % 4 === 1)
        objects.push({ ...p, x: p.x + 1.6, z: p.z + 1.47, candles: true });
      if (f.kind === 1 && !f.open(x + 1, z))
        objects.push({ ...p, x: p.x + 1.52, glass: true });
      if (f.safe) {
        if (x === 6 && [3, 5, 7, 10].includes(z))
          for (const s of [-1, 1])
            objects.push({
              ...p,
              x: p.x + s * 2.54,
              z: z === 10 ? 38 : p.z,
              lantern: true,
            });
        if ((x + z) % 2 === 1 && x !== 6) objects.push({ ...p, flowers: true });
      }
      if (f.kind === 1 && (x + z) % 3 === 0)
        objects.push({ ...p, x: p.x - 0.9, flowers: true });
      if (f.kind === 2 && (x + z) % 3 === 0)
        objects.push({ ...p, x: p.x - 1.51, z: p.z - 1.4, crystal: true });
    }
  }
  function project(p) {
    let dx = p.x - hero.x,
      dz = p.z - hero.z,
      d = dx * sin - dz * cos;
    return { d, x: w / 2 + (lens * (dx * cos + dz * sin)) / d };
  }
  function draw(f, p, t) {
    hero = p;
    cos = Math.cos(p.yaw);
    sin = Math.sin(p.yaw);
    horizon = h * (0.5 + p.pitch * 0.64) + Math.sin(p.step) * 2;
    const k = f.kind,
      field = k === 1 || f.safe,
      eye = p.eye > 0,
      base = [
        [87, 103, 135],
        [94, 143, 87],
        [167, 74, 56],
        [166, 129, 97],
        [95, 76, 68],
      ][k];
    const height = 1.56 + p.y;
    const pixels = buffer.data,
      colors = [
        [58, 60, 77],
        [123, 154, 76],
        [93, 52, 43],
        [105, 91, 82],
        [81, 74, 82],
      ][k];
    for (let y = 0; y < h; y++) {
      const floor = y > horizon;
      const d = Math.min(
        100,
        Math.abs(
          ((floor ? height : 5 - height) * lens) / (y - horizon + 0.001),
        ),
      );
      const a = p.x + d * (sin - (w * 0.5 * cos) / lens),
        b = p.z + d * (-cos - (w * 0.5 * sin) / lens);
      const fade = 1 / (1 + d * (field ? 0.023 : 0.052)),
        sky =
          (field ||
            (f.village && !(p.x >= 10 && p.x < 18 && p.z >= 34 && p.z < 38))) &&
          !floor;
      const value = sky
        ? f.village
          ? [64 - 47 * fade, 76 - 52 * fade, 116 - 63 * fade]
          : f.safe
            ? [149 + 106 * fade, 169 + 51 * fade, 212 - 21 * fade]
            : [90 + 130 * fade, 145 + 80 * fade, 188 + 47 * fade]
        : colors;
      for (let x = 0; x < w; x++) {
        const u = (a + (x * d * cos) / lens + 512) % 1,
          v = (b + (x * d * sin) / lens + 512) % 1;
        const noise =
          (((((u * 32) | 0) * 57) ^ (((v * 32) | 0) * 31)) % 17) * 0.009;
        const edge = u < 0.035 || v < 0.035;
        let shade = sky
          ? 1
          : (floor ? 1 : 0.58) *
            fade *
            (1 + noise - (edge ? (field ? 0.08 : 0.5) : 0));
        const ix = (y * w + x) * 4;
        pixels[ix] = value[0] * shade + (sky ? 0 : 6);
        pixels[ix + 1] = value[1] * shade + (sky ? 0 : 8);
        pixels[ix + 2] = value[2] * shade + (sky ? 0 : 16);
        if (table && floor) {
          const wx = a + (x * d * cos) / lens,
            wz = b + (x * d * sin) / lens;
          const inside =
            f.village && wx >= 10 && wx < 18 && wz >= 34 && wz < 38;
          const px = ((wx * 64) & 255) + (f.village ? 256 : 0),
            py =
              ((wz * 64) & 255) + (field || (f.village && !inside) ? 256 : 0);
          const j = (py * 512 + px) * 4;
          const light = fade * (field ? 1.47 : f.village ? 0.81 : 1.03);
          pixels[ix] =
            table[j] * light * (k === 0 ? 0.81 : k === 2 ? 1.45 : 1) + 6;
          pixels[ix + 1] = table[j + 1] * light * (k === 2 ? 0.68 : 1) + 8;
          pixels[ix + 2] =
            table[j + 2] *
              light *
              (k === 0 || f.village ? 1.33 : k === 2 ? 0.6 : 1) +
            16;
        }
        if (floor && k === 2) {
          const wx = a + (x * d * cos) / lens,
            wz = b + (x * d * sin) / lens;
          const seam = Math.min(
            Math.abs(((wx + 4) % 4) - 2),
            Math.abs(((wz + 4) % 4) - 2),
          );
          if (seam < 0.2) {
            pixels[ix] += 162 * (1 - seam / 0.2) * fade;
            pixels[ix + 1] += 41 * (1 - seam / 0.2) * fade;
          }
        }
        if (f.safe && floor) {
          const wx = a + (x * d * cos) / lens,
            wz = b + (x * d * sin) / lens;
          const main = Math.abs(wx - 24) < 1.26;
          const side =
            Math.min(Math.abs(wz - 35), Math.abs(wz - 23)) < 0.85 &&
            Math.abs(wx - 24) < 6.8;
          if (main || side) {
            const edge = main
              ? Math.abs(wx - 24) < 0.028 || wz % 1.4 < 0.042
              : wx % 1.4 < 0.048;
            const light = (edge ? 0.53 : 1) * fade * (0.89 + noise);
            pixels[ix] = 197 * light;
            pixels[ix + 1] = 174 * light;
            pixels[ix + 2] = 152 * light;
          }
        }
        pixels[ix + 3] = 255;
      }
    }
    c.putImageData(buffer, 0, 0);
    if (f.village) {
      const a = project({ x: p.x - 4, z: p.z - 23 });
      if (a.d > 1) {
        const y = horizon - (9 * lens) / a.d;
        aura(a.x, y, h * 0.29, "#b3d3f495");
        c.fillStyle = "#e0e7ed";
        c.beginPath();
        c.arc(a.x, y, h * 0.054, 0, 2 * pi);
        c.fill();
      }
    }
    if (field) {
      // Keep the horizon and sun fixed in the world when turning.
      for (let x = 0; x < w; x += 2) {
        const angle = p.yaw + Math.atan((x - w * 0.5) / lens);
        const arc = (angle * 54) / (pi * 2),
          pier = Math.abs(arc - Math.floor(arc) - 0.5);
        const peak =
          0.19 +
          0.044 * Math.sin(9 * angle) +
          0.029 * Math.sin(24 * angle + 0.7) +
          0.017 * Math.sin(47 * angle) +
          0.008 * Math.sin(94 * angle);
        rect(x, horizon - peak * lens, 2, peak * lens + 1, "#98abb6");
        if (!f.safe && Math.sin(Math.floor(arc) * 0.86 + 0.7) >= -0.56) {
          const top = pier > 0.439 ? 0.248 : 0.221;
          const gap =
            pier > 0.41 ? 0 : 0.15 + Math.sqrt(0.42 ** 2 - pier ** 2) * 0.118;
          rect(x, horizon - top * lens, 2, (top - gap) * lens, "#647a8a");
          rect(x, horizon - top * lens, 2, 0.008 * lens, "#adb6b6");
        }
        const ridge =
          0.102 +
          0.029 * Math.sin(6 * angle) +
          0.017 * Math.sin(27 * angle) +
          0.012 * Math.sin(87 * angle);
        rect(x, horizon - ridge * lens, 2, ridge * lens + 1, "#537667");
      }
      const sun = project({ x: p.x + 8, z: p.z - 22 });
      if (sun.d > 6) {
        const u = lens / sun.d,
          y = horizon - 10.56 * u;
        aura(sun.x, y, 7 * u, "#fffcc2");
        c.fillStyle = "#fffbd7";
        c.beginPath();
        c.arc(sun.x, y, 1.27 * u, 0, pi * 2);
        c.fill();
        if (!f.safe && p.awake === true && eye) {
          const open = 1 - 0.89 * Math.max(0, Math.cos(t * 0.87)) ** 140;
          c.save();
          c.translate(sun.x, y);
          c.scale(u, u * open);
          for (let q = 0; q < 2; q++) {
            const a = q ? 11 : 12,
              b = q ? 4.3 : 5.5;
            c.fillStyle = q ? "#ffb138" : "#391d38";
            c.beginPath();
            c.moveTo(-a, 0);
            c.quadraticCurveTo(0, -2 * b, a, 0);
            c.quadraticCurveTo(0, 2 * b, -a, 0);
            c.fill();
          }
          aura(0, 0, 5, "#f87015");
          loop(0, 0, 3.95, 3.95, "#73362a");
          poly("#1b0c21", 0, -4.4, 1.05, 0, 0, 4.4, -1.05, 0);
          c.restore();
        }
      }
    }
    for (let x = 0; x < w; x += 2) {
      let a = (x - w / 2) / lens,
        dx = sin + a * cos,
        dz = -cos + a * sin;
      let i = Math.round(p.x / 4),
        j = Math.round(p.z / 4),
        sx = dx > 0 ? 1 : -1,
        sz = dz > 0 ? 1 : -1;
      let tx = (i * 4 + 2 * sx - p.x) / (dx || -1e-9),
        tz = (j * 4 + 2 * sz - p.z) / (dz || -1e-9),
        d,
        side;
      do {
        side = tx < tz;
        if (side) {
          d = tx;
          tx += 4 / Math.abs(dx);
          i += sx;
        } else {
          d = tz;
          tz += 4 / Math.abs(dz);
          j += sz;
        }
      } while (
        f.accessible(i - (side ? sx : 0), j - (side ? 0 : sz), i, j) ||
        (f.village && i === 6 && j === 6)
      );
      depth[x] = depth[x + 1] = d;
      let unit = lens / d,
        u = (side ? p.z + dz * d : p.x + dx * d) + 2;
      let edge = u % 4 < 0.22 || u % 4 > 3.78;
      let bottom = horizon + height * unit,
        top = bottom - (field ? 3 + Math.sin(u * 2) * 0.48 : 5) * unit;
      let intensity =
        ((side ? 0.76 : 1) * (edge ? 1.23 : 1) * (eye ? 1.65 : 1)) /
        (1 + d * 0.088);
      let rgb =
        "rgb(" +
        base.map((n) => Math.round(10 + n * intensity)).join(",") +
        ")";
      if (f.village && i > 0 && j > 0 && i < 12 && j < 12) {
        const a = u % 4,
          roof =
            6.56 +
            (!side ? 2.42 - 0.605 * Math.abs(((u - 4 + 48) % 8) - 4) : 0);
        top = bottom - 6.07 * unit;
        if (table) {
          const sw = materials.naturalWidth * 0.5;
          c.drawImage(
            materials,
            sw + 2 + Math.floor((a * (sw - 5)) / 4),
            0,
            1,
            sw - 1,
            x,
            top,
            2,
            bottom - top + 1,
          );
          rect(x, top, 2, bottom - top, "#10163684");
        } else rect(x, top, 2, bottom - top + 1, rgb);
        rect(x, bottom - unit * roof, 2, unit * (roof - 6) + 1, "#182134");
        if (edge || (a > 1.91 && a < 2.09))
          rect(x, top, 2, bottom - top, "#1a1522");
        for (const y of [3.04, 5.95, 0.14])
          rect(x, bottom - y * unit, 2, 0.14 * unit, "#231a24");
        if (a > 0.56 && a < 1.63) {
          rect(x, bottom - 4.99 * unit, 2, 1.52 * unit, "#211821");
          if (a > 0.65 && a < 1.54 && Math.abs(a - 1.12) > 0.067) {
            const col = (i + j) % 3 ? "#946346" : "#e8ac68";
            for (const y of [4.89, 4.23])
              rect(x, bottom - y * unit, 2, 0.57 * unit, col);
          }
        }
        continue;
      }
      rect(x, top, 2, bottom - top + 1, rgb);
      if (f.safe) {
        const ht = unit * (1.12 + 0.27 * Math.cos(u * 3));
        rect(x, bottom - ht, 2, ht + 1, "#517747");
        rect(x, bottom - ht * 0.59, 2, ht * 0.59 + 1, "#31583a");
        continue;
      }
      if (field) {
        const ridge =
          Math.sin(u * 2.7) * 0.33 +
          Math.sin(u * 1.6) * 0.46 +
          Math.sin(u * 18.2) * 0.06;
        const crown =
          1.28 +
          Math.abs(Math.sin(Math.floor(u / 1.98) * 6.9)) * 2.6 -
          Math.abs((u % 1.98) - 0.99) * 2.9;
        rect(x, top - crown * unit, 2, Math.max(0, crown * unit), "#27564b");
        rect(x, top - unit * (1 + ridge), 2, unit * (1 + ridge) + 1, "#436947");
        if (Math.sin(u * 11) > 0)
          rect(x, top - unit * (1 + ridge), 2, 0.19 * unit, "#7a974557");
        // Layer shaded foliage over the hedge instead of repeating stripes.
        if (table) {
          const sw = materials.naturalWidth * 0.5;
          c.globalAlpha = 0.45;
          c.drawImage(
            materials,
            2 + Math.floor(((u % 4) * (sw - 5)) / 4),
            sw + 2,
            1,
            sw - 5,
            x,
            top,
            2,
            bottom - top,
          );
          c.globalAlpha = 1;
        }
        const shade =
          top +
          unit * (0.46 + 0.26 * Math.sin(u * 4.3) + 0.083 * Math.sin(u * 26));
        rect(x, shade, 2, Math.max(0, bottom - shade), "#0e342962");
        rect(x, bottom - unit * 0.24, 2, unit * 0.24, "#041d2154");
        continue;
      }
      if (wallImage?.naturalWidth) {
        const sw = wallImage.naturalWidth;
        c.drawImage(
          wallImage,
          Math.floor(((u % 4) * sw) / 4),
          0,
          1,
          wallImage.naturalHeight,
          x,
          top,
          2,
          bottom - top + 1,
        );
        c.globalAlpha = Math.min(
          0.75,
          0.08 + Math.max(0, 1 - intensity) * 0.74,
        );
        rect(
          x,
          top,
          2,
          bottom - top + 1,
          k === 2 ? "#66170f" : k === 3 ? "#714932" : "#081328",
        );
        c.globalAlpha = 1;
        if (edge) rect(x, top, 2, bottom - top + 1, "#deb78f46");
        if (k === 0) {
          for (const y of [0.53, 3.94]) {
            rect(x, bottom - y * unit, 2, unit * 0.09, "#131526bd");
            rect(x, bottom - y * unit, 2, unit * 0.021, "#ab977eac");
          }
          let off = Math.abs((u % 4) - 2);
          if ((i + j) % 4 === 1 && off < 0.49) {
            const len = 1.18 + (0.49 - off) * 0.96;
            rect(
              x,
              bottom - 4.23 * unit,
              2,
              unit * len,
              off > 0.41 ? "#b79358" : "#692536",
            );
            rect(x, bottom + (len - 4.36) * unit, 2, 0.046 * unit, "#ba9150");
            if (off < 0.03 || Math.abs(off - 0.18) < 0.025)
              rect(x, bottom - 3.91 * unit, 2, 0.45 * unit, "#c59c5a");
          }
          if ((i + j) % 3 === 0 && off < 1) {
            if (off > 0.84)
              rect(x, bottom - 2.63 * unit, 2, unit * 2.1, "#161625ca");
            const arch = Math.sqrt(1 - off * off);
            rect(
              x,
              bottom - (2.63 + arch) * unit,
              2,
              unit * 0.159,
              "#191929c2",
            );
            rect(x, bottom - (2.63 + arch) * unit, 2, unit * 0.033, "#84736e");
          }
        }
        if (k === 2) {
          const q = Math.floor(u * 1.7);
          const H = 1.47 + 1.1 * Math.sin(q * 5.3 + i + 1.7 * j);
          rect(x, bottom - unit * H, 2, unit * H, "#311d27cc");
          rect(x, bottom - unit * H, 2, unit * 0.035, "#ef5521");
          if (u * 1.7 - q < 0.08)
            rect(x, bottom - unit * H, 2, unit * (H - 0.04), "#ff6922");
        }
        if (eye) rect(x, top, 2, bottom - top + 1, "#1e78af2a");
        continue;
      }
      for (let q = 0; q < 10; q++) {
        let y = bottom - (q + 1) * unit * 0.5,
          uv = u + (q % 2) * 0.54;
        let noise = Math.sin(Math.floor(uv) * 14 + q * 43) * 0.09 + 0.12;
        rect(
          x,
          y,
          2,
          unit * 0.5,
          "rgba(8,9,19," + (uv % 1 < 0.03 ? 0.68 : noise) + ")",
        );
        rect(x, y, 2, Math.max(1, unit * 0.022), "#060919a0");
        rect(x, y + unit * 0.025, 2, Math.max(1, unit * 0.012), "#e0e6fe38");
        if (edge || q === 0 || q === 8) rect(x, y, 2, unit * 0.5, "#d8b78720");
      }
    }
    for (const e of f.enemies)
      warning(e, (wx, wz) => {
        const { x, d } = project({ x: wx, z: wz });
        if (d < 0.64 || x < 0 || x >= w || depth[x | 0] < d) return;
        const y = horizon + ((height - 0.05) * lens) / d;
        const size = Math.max(1.9, (0.087 * lens) / d);
        const gold = e.wind > 0.78 ? "#fff6ce" : "#ffb340";
        poly(
          "#60241a",
          x - size - 1,
          y,
          x,
          y - size * 0.57 - 1,
          x + size + 1,
          y,
          x,
          y + size * 0.57 + 1,
        );
        poly(
          gold,
          x - size,
          y,
          x,
          y - size * 0.48,
          x + size,
          y,
          x,
          y + size * 0.48,
        );
      });
    const list = [
      ...objects,
      ...(p.fallen || []),
      ...f.enemies,
      ...f.stations.filter((o) => !o.art),
      f.exit,
    ];
    // Project both ends of the mechanism. Break long lines into short segments
    // to avoid drawing through a corridor wall when the camera is near a corner.
    function segment(a, b, ay, by, col, width, sight = false) {
      const A = project(a),
        B = project(b);
      if (Math.min(A.d, B.d) < 0.28 || Math.max(A.d, B.d) > 42) return;
      const x = Math.floor((A.x + B.x) * 0.5);
      if (x < 0 || x >= w || (!sight && depth[x] + 0.1 < (A.d + B.d) * 0.5))
        return;
      c.strokeStyle = col;
      c.lineWidth = Math.max(
        0.77,
        Math.min(9, (2 * width * lens) / (A.d + B.d)),
      );
      c.beginPath();
      c.moveTo(A.x, horizon + ((height - ay) * lens) / A.d);
      c.lineTo(B.x, horizon + ((height - by) * lens) / B.d);
      c.stroke();
    }
    function curve(center, r, y, color, width, count = 56) {
      let a = { x: center.x + r, z: center.z };
      for (let i = 1; i <= count; i++) {
        const theta = (2 * pi * i) / count;
        const b = {
          x: center.x + Math.cos(theta) * r,
          z: center.z + Math.sin(theta) * r,
        };
        segment(a, b, y, y, color, width);
        a = b;
      }
    }
    if (p.lock) {
      const r = CAGE,
        top = Math.min(1, 0.085 + p.lock.age * 3.4) * 3.35;
      for (const y of [0.08, 0.22, top]) curve(p.lock, r, y, "#ff694b", 0.038);
      for (let i = 0; i < 40; i++) {
        const a = (i * pi) / 20 + 0.019 * Math.sin(t * 2);
        const q = {
          x: p.lock.x + r * Math.cos(a),
          z: p.lock.z + r * Math.sin(a),
        };
        segment(
          q,
          q,
          0,
          top,
          i % 5 ? "#f44446b0" : "#ffab70",
          i % 5 ? 0.032 : 0.087,
        );
      }
    }
    for (const trap of f.traps) {
      const pose = trapPose(trap);
      if (!physical(trap) || (trap.type === 0 && !pose && trap.used)) continue;
      if (trap.type === 3) {
        if (!trap.used) {
          for (let j = -8; j < 8; j++)
            segment(
              world(trap, j * 0.246, 0),
              world(trap, (j + 1) * 0.246, 0),
              0.213,
              0.213,
              eye ? "#ff5353" : "#9e9178",
              eye ? 0.04 : 0.013,
              eye,
            );
        }
        for (let sign of [-1, 1]) {
          if (pose && trap.clock < 0.17)
            segment(
              world(trap, sign * 1.9, 0),
              world(trap, sign * 1.9 * trap.clock * 6, 0),
              0.213,
              0.135,
              "#c59e6b",
              0.022,
            );
          const q = world(trap, sign * 1.86, 0);
          segment(q, q, 0.08, 0.64, "#433633", 0.128);
          for (const v of bolts) {
            const q = world(trap, sign * 1.84, v);
            segment(q, q, 0.44, 0.57, "#1b1118", 0.098);
          }
        }
        if (pose) {
          if (pose.progress < 0.26)
            for (const v of [-0.95, 0.95])
              for (let j = -8; j < 8; j++)
                segment(
                  world(trap, j * 0.24, v),
                  world(trap, (j + 1) * 0.24, v),
                  0.047,
                  0.047,
                  "#ffb14f",
                  0.042,
                );
          if (pose.force)
            for (const v of bolts) {
              const tip = world(trap, pose.tip, v),
                nock = world(trap, pose.tip - 0.46, v);
              segment(nock, tip, boltHeight, boltHeight, "#ffbc52", 0.021);
              for (const sign of [-1, 1]) {
                segment(
                  world(trap, pose.tip - 0.56, v),
                  nock,
                  boltHeight + 0.045 * sign,
                  boltHeight,
                  "#e65a2b",
                  0.027,
                );
                segment(
                  world(trap, pose.tip - 0.11, v),
                  tip,
                  boltHeight + 0.047 * sign,
                  boltHeight,
                  "#fff4ca",
                  0.031,
                );
              }
            }
        }
        continue;
      }
      for (let s of [-1, 1]) {
        const tint = eye && !trap.used ? "#ff6841" : "#24212a";
        for (let i = -3; i < 3; i++) {
          const a = i * 0.31,
            b = a + 0.31;
          segment(
            world(trap, a, s * 0.93),
            world(trap, b, s * 0.93),
            0.027,
            0.027,
            tint,
            0.019,
          );
          segment(
            world(trap, s * 0.93, a),
            world(trap, s * 0.93, b),
            0.027,
            0.027,
            tint,
            0.019,
          );
        }
      }
      if (pose && pose.progress < 0.22)
        curve(
          trap,
          radius(trap) * (0.33 + 0.67 * pose.charge),
          0.043,
          "#ff9335",
          0.037,
        );
      if (pose?.force > 0 && trap.type === 0) {
        for (let i = -2; i <= 2; i++)
          for (let j = -2; j <= 2; j++) {
            const { x, d } = project({
              x: trap.x + i * 0.4,
              z: trap.z + j * 0.4,
            });
            if (d < 0.32 || x < 0 || x >= w || depth[x | 0] < d) continue;
            const y = horizon + (height * lens) / d,
              sz = lens / d;
            poly(
              "#d2dbe2",
              x - 0.11 * sz,
              y,
              x,
              y - 1.31 * sz * pose.force,
              x + 0.11 * sz,
              y,
            );
            poly(
              "#565465",
              x - 0.11 * sz,
              y,
              x,
              y - 1.31 * sz * pose.force,
              x,
              y,
            );
          }
      }
    }
    if (field) {
      for (let i = 0; i < 22; i++) {
        const x = (i * 71 + t * 7) % w,
          y = horizon + Math.sin(i + t * 0.7) * h * 0.14;
        rect(x, y, 1, 2, "#fffdd5");
      }
    }

    for (let o of list.sort((a, b) => dist(p, b) - dist(p, a))) {
      if (o.hidden) continue;
      let { d, x } = project(o);
      if (
        d < (o.kind ? 1.02 : 0.74) ||
        x < 0 ||
        x >= w ||
        d > depth[x | 0] + 0.1
      )
        continue;
      let z =
        lens /
        Math.max(
          d,
          o.lamp
            ? 2.6
            : o.hp || o.fall
              ? 1.22
              : o.kind === "market"
                ? 2.8
                : 1.8,
        );
      c.save();
      c.translate(x, horizon + height * z);
      c.scale(z, z);
      if (o.fall || o.hp || o.kind || o.statue || o.id === "toy") {
        c.fillStyle = "#0b051d70";
        c.beginPath();
        c.ellipse(0, -0.035, o.kind ? 1.43 : 0.76, 0.16, 0, 0, pi * 2);
        c.fill();
      }
      if (o.art !== undefined) {
        sway(o, t, p);
        if (o.art === "pack") {
          aura(-0.53, -0.51, 1.58, "#ff913587");
          c.fillStyle = "#0c07178f";
          c.beginPath();
          c.ellipse(0, -0.03, 0.815, 0.13, 0, 0, 2 * pi);
          c.fill();
        }
        drawFigure(c, o, p, t, d, (x - w / 2) / lens, height, cos, sin, z);
        if (o.art === "pack") aura(-0.53, -0.43, 0.47, "#ffaf5599");
      } else if (o.id === "dry") {
        c.fillStyle = "#04071988";
        c.beginPath();
        c.ellipse(0, -0.06, 2.04, 0.42, 0, 0, pi * 2);
        c.fill();
        for (const sign of [-1, 1]) {
          c.save();
          c.scale(sign, 1);
          rect(1.36, -3.6, 0.21, 3.6, "#4b3330");
          rect(1.39, -3.6, 0.026, 3.6, "#906344");
          for (const y of [-3.16, -2.93, -0.61, -0.49])
            rect(1.32, y, 0.29, 0.064, "#b78853");
          rect(1.22, -0.37, 0.51, 0.37, "#5e5661");
          poly(
            "#56362b",
            0.28,
            -3.26,
            1.93,
            -3.83,
            1.91,
            -3.51,
            0.49,
            -3.06,
            0.56,
            -3.19,
          );
          poly("#936142", 0.3, -3.27, 1.93, -3.86, 1.93, -3.79, 0.4, -3.24);
          rect(0.86, -3.36, 0.028, sign > 0 ? 0.66 : 0.47, "#ba995a");
          if (sign < 0) poly("#9a774c", 0.87, -2.94, 0.72, -2.65, 1, -2.65);
          rect(0.014, -0.26, 1.16, 0.26, "#67616a");
          rect(0.014, -0.27, 1.16, 0.06, "#918988");
          rect(0.041, -0.69, 0.55, 0.44, "#55515c");
          c.translate(0.08, sign > 0 ? 0.19 : 0);
          c.rotate(sign > 0 ? 0.095 : -0.051);
          poly(
            "#726c78",
            0,
            -1.33,
            1.16,
            -1.33,
            0.64,
            -0.64,
            0.07,
            -0.59,
            0.04,
            -0.89,
            0.2,
            -1,
          );
          poly("#948d96", 0.52, -1.32, 1.16, -1.32, 0.64, -0.64, 0.38, -0.64);
          poly("#332f39", 0, -1.33, 0.81, -1.51, 1.16, -1.33, 0.57, -1.19);
          poly(
            "#427071",
            0,
            -1.33,
            0.62,
            -1.2,
            1.14,
            -1.33,
            1.01,
            -1.18,
            0.62,
            -1.09,
            0.08,
            -1.18,
          );
          poly(
            "#453a42",
            0.75,
            -1.26,
            0.51,
            -0.92,
            0.59,
            -0.93,
            0.39,
            -0.68,
            0.54,
            -0.99,
            0.45,
            -0.94,
          );
          c.restore();
        }
      } else if (o.id === "light") {
        rect(-0.07, -3.54, 0.14, 3.54, "#24161b");
        rect(-0.29, -3.18, 0.58, 0.84, "#473127");
        rect(-0.24, -3.05, 0.48, 0.57, "#ffd688");
        aura(0, -2.76, 1.74, "#ff913197");
        rect(-0.26, -3.07, 0.52, 0.039, "#a26136");
        for (const x of [-0.175, 0, 0.175])
          rect(x, -3.08, 0.024, 0.51, "#633a22");
        poly("#4c3833", -0.34, -3.17, 0, -3.43, 0.34, -3.17);
      } else if (o.id === "toy") {
        rect(-0.34, -0.46, 0.67, 0.26, "#bc7741");
        rect(0.13, -0.76, 0.18, 0.41, "#ab703f");
        rect(0.15, -0.8, 0.32, 0.16, "#ae7144");
        loop(-0.24, -0.14, 0.14, 0.14, "#d79552");
        rect(-0.19, -0.5, 0.31, 0.09, "#355289");
      } else if (o.id === "note" || o.id === "cart") {
        rect(-1.1, -0.97, 2.2, 0.22, "#72402a");
        for (let s of [-1, 1])
          rect(s * 0.86 - 0.09, -0.83, 0.17, 0.83, "#452521");
        if (o.id === "cart") {
          for (let i = -2; i <= 2; i++)
            rect(
              i * 0.63 - 0.31,
              -2.6,
              0.63,
              0.5,
              i % 2 ? "#a87e4d" : "#8b3c3e",
            );
          for (const x of [-1, 1]) rect(x, -2.25, 0.1, 1.35, "#623c2c");
        } else {
          poly("#ffe6ad", -0.51, -0.97, -0.37, -1.23, 0.36, -1.22, 0.5, -0.97);
          for (let line = 0; line < 5; line++)
            rect(
              -0.32,
              -1.19 + line * 0.041,
              0.52 + 0.13 * Math.cos(line * 7),
              0.009,
              "#a6805f",
            );
          poly(
            "#953522",
            0.16,
            -1.068,
            0.227,
            -1.095,
            0.295,
            -1.069,
            0.243,
            -1.031,
          );
          rect(0.65, -1.36, 0.12, 0.39, "#fde2a1");
          poly("#ffc96a", 0.661, -1.36, 0.7, -1.53, 0.76, -1.36);
          aura(0.71, -1.41, 0.96, "#ff9e409e");
        }
      } else if (o.kind) {
        const color = "#" + o.color.toString(16).padStart(6, "0");
        if (o.kind === "relic") {
          rect(-0.81, -0.89, 1.62, 0.89, "#5a301f");
          rect(-0.84, -0.97, 1.68, 0.22, "#a66835");
          for (let x of [-0.63, 0.49]) rect(x, -0.98, 0.14, 0.97, "#ecb96a");
          rect(-0.8, -0.77, 1.6, 0.081, "#efbd68");
          rect(-0.09, -0.81, 0.18, 0.21, color);
          aura(0, -1.45, 0.96, "#3bdfee99");
          poly(
            "#327d93",
            -0.24,
            -1.52,
            0,
            -1.79,
            0.24,
            -1.52,
            0.16,
            -1.22,
            -0.16,
            -1.22,
          );
          rect(-0.14, -1.78, 0.28, 0.082, "#fbc66c");
          loop(0, -1.45, 0.22, 0.1, color);
        } else {
          for (let s of [-1, 1]) {
            rect(s * 1.41 - 0.075, -2.63, 0.15, 2.63, "#543223");
            aura(s * 1.35, -2, 0.75, "#ff983799");
            rect(s * 1.35 - 0.091, -2.16, 0.182, 0.32, "#ffce6a");
          }
          for (let i = -4; i <= 4; i++) {
            const cloth = i % 2 ? color : "#f3cb98";
            rect(i * 0.36 - 0.18, -2.91, 0.366, 0.46, cloth);
            poly(
              cloth,
              i * 0.36 - 0.18,
              -2.46,
              i * 0.36 + 0.18,
              -2.46,
              i * 0.36,
              -2.27,
            );
          }
          rect(-1.52, -1, 3.04, 1, "#59341e");
          rect(-1.58, -1.11, 3.16, 0.13, "#c6884a");
          rect(-0.58, -0.96, 1.16, 0.94, color);
          poly("#ffd695", 0, -0.89, -0.25, -0.51, 0, -0.15, 0.25, -0.51);
          for (let s of [-1, 1]) {
            rect(s * 0.91, -2, 0.08, 0.87, "#c0d0d8");
            rect(s * 0.91 - 0.13, -1.47, 0.34, 0.067, "#b3955a");
          }
        }
      } else if (o.lamp) {
        aura(
          0,
          -2,
          1.85 + 0.1 * Math.sin(7 * t + x),
          k === 2 ? "#fc421c99" : "#ff91298a",
        );
        rect(-0.075, -2, 0.15, 0.65, "#371d14");
        poly("#ff9e2c", -0.18, -2, 0, -2.8 + Math.sin(t * 9) * 0.12, 0.18, -2);
        poly(
          "#fff4b0",
          -0.11,
          -2,
          Math.sin(t * 11 + x) * 0.061,
          -2.54,
          0.11,
          -2,
        );
        poly("#422b23", -0.21, -2.18, 0.21, -2.18, 0.07, -1.74, -0.07, -1.74);
        for (const y of [-2.18, -2.03, -1.83])
          rect(-0.19, y, 0.38, 0.058, "#bd8349");
        for (let i = -1; i <= 1; i++)
          rect(i * 0.116 - 0.018, -2.22, 0.034, 0.29, "#251c22");
      } else if (o.candles) {
        for (let j = -2; j <= 2; j++) {
          const y = 0.24 + 0.14 * Math.sin(j * 2 + o.x),
            x = j * 0.14;
          rect(x, -y, 0.078, y, "#e4bd85");
          poly(
            "#ffcf6a",
            x,
            -y,
            x + 0.046,
            -y - 0.18 + 0.02 * Math.sin(t * 14 + j),
            x + 0.092,
            -y,
          );
        }
        aura(0, -0.28, 0.93, "#ff68157a");
      } else if (o.glass) {
        for (let i = -1; i <= 1; i++) {
          const u = i * 0.34,
            v = -2.74 + i * i * 0.94;
          poly(
            "#487583",
            u - 0.36,
            0,
            u - 0.33,
            v * 0.64,
            u * 1.67,
            v,
            u + 0.26,
            v * 0.58,
            u + 0.31,
            0,
          );
          poly(
            "#a4dbca",
            u - 0.33,
            v * 0.64,
            u * 1.67,
            v,
            u + 0.11,
            v * 0.47,
            u - 0.04,
            0,
          );
          poly("#d6f3d2", u - 0.33, v * 0.64, u * 1.67, v, u - 0.23, v * 0.66);
        }
      } else if (o.lantern) {
        rect(-0.105, -0.88, 0.21, 0.88, "#49333a");
        rect(-0.265, -0.91, 0.53, 0.1, "#3c2629");
        rect(-0.18, -1.33, 0.36, 0.42, "#ffdb8e");
        poly("#5f3531", -0.43, -1.33, 0, -1.65, 0.43, -1.33);
        aura(0, -1.13, 0.92, "#ffa84d99");
      } else if (o.flowers) {
        for (let q = 0; q < 6; q++) {
          const x = q * 0.132 - 0.4,
            y = 0.28 + Math.sin(q * 4) * 0.11;
          rect(x, -y, 0.023, y, "#325839");
          rect(x - 0.04, -y, 0.113, 0.067, q % 2 ? "#fff6cd" : "#b893cf");
        }
      } else if (o.crystal) {
        for (let q = -1; q <= 1; q++)
          poly(
            q === 0 ? "#ff7829" : "#312033",
            q * 0.21 - 0.15,
            0,
            q * 0.36,
            -0.88 + q * q * 0.31,
            q * 0.21 + 0.15,
            0,
          );
        aura(0, -0.3, 0.67, "#ff713a85");
      } else if (o.statue) {
        rect(-0.49, -0.63, 0.98, 0.63, "#535364");
        rect(-0.54, -0.17, 1.08, 0.17, "#65667a");
        rect(-0.54, -0.17, 1.08, 0.028, "#888799");
        rect(-0.41, -0.51, 0.82, 0.28, "#393849");
        poly("#a49069", -0.14, -0.37, 0, -0.44, 0.14, -0.37, 0, -0.3);
        rect(-0.02, -0.43, 0.04, 0.115, "#413643");
        rect(-0.56, -0.67, 1.12, 0.12, "#807e84");
        poly("#56586b", -0.55, -0.68, -0.38, -2.21, 0.38, -2.21, 0.55, -0.68);
        for (let i = -2; i <= 2; i++)
          poly(
            "#404051",
            i * 0.179 - 0.051,
            -0.68,
            i * 0.143,
            -1.58,
            i * 0.188 + 0.05,
            -0.68,
          );
        loop(0, -2.47, 0.68, 0.68, "#b59864");
        for (let j = -4; j <= 4; j++) {
          const a = j * 0.41,
            u = Math.sin(a),
            v = -Math.cos(a);
          poly(
            "#b59864",
            0.68 * u - 0.054,
            -2.47 + 0.68 * v,
            0.79 * u,
            -2.47 + 0.79 * v,
            0.68 * u + 0.054,
            -2.47 + 0.68 * v,
          );
        }
        poly(
          "#787984",
          -0.46,
          -2.1,
          -0.42,
          -2.7,
          0,
          -2.99,
          0.42,
          -2.7,
          0.46,
          -2.1,
        );
        for (let s of [-1, 1]) {
          poly("#909192", s * 0.51, -1.44, s * 0.44, -1.29, 0, -1.74, 0, -2.05);
          rect(s * 0.055 - 0.055, -2, 0.11, 0.35, "#babbb3");
        }
        if (o.father) {
          rect(-0.4, -2.17, 0.8, 0.16, "#245bc0");
          rect(-0.31, -2.05, 0.18, 0.64, "#315ace");
        }
        const angle = o.yaw - Math.atan2(p.x - o.x, p.z - o.z);
        if (Math.cos(angle) > 0) {
          const u = 0.23 * Math.sin(angle);
          poly(
            "#414655",
            -0.37,
            -2.05,
            -0.37,
            -2.53,
            0,
            -2.89,
            0.37,
            -2.53,
            0.37,
            -2.05,
          );
          poly(
            "#b3b3b8",
            u - 0.235,
            -2.56,
            u,
            -2.78,
            u + 0.235,
            -2.56,
            u + 0.15,
            -2.22,
            u,
            -2.12,
            u - 0.15,
            -2.22,
          );
          poly("#72717a", u - 0.028, -2.41, u - 0.062, -2.31, u + 0.018, -2.31);
          rect(u - 0.063, -2.25, 0.126, 0.018, "#72717a");
          rect(u - 0.29, -2.54, 0.58, 0.14, "#393640");
          if (p.awake) {
            rect(u - 0.21, -2.51, 0.42, 0.072, "#ffa33c");
            rect(u - 0.037, -2.53, 0.074, 0.117, "#1a090b");
            aura(u, -2.47, 0.43, "#ff803b80");
          }
        }
      } else if (o === f.exit) {
        aura(0, -1.3, 2, "#f9ad3eaa");
        for (let i = 0; i < 5; i++) {
          const r = 1.52 - i * 0.28;
          c.fillStyle = ["#58413a", "#332737", "#201524", "#150f1d", "#0b0815"][
            i
          ];
          c.beginPath();
          c.ellipse(0, -0.08, r, r * 0.211, 0, 0, pi * 2);
          c.fill();
        }
        loop(0, -0.08, 1.52, 0.32, "#a7784c");
        loop(0, -0.08, 1.27, 0.27, "#ffcf72");
        for (let i = 0; i < 18; i++) {
          const a = (i * pi) / 9;
          rect(
            1.37 * Math.sin(a) - 0.042,
            -0.115 + 0.29 * Math.cos(a),
            0.084,
            0.065,
            "#e9aa55",
          );
        }
        for (let y of [-1.8, -1.3])
          poly(
            "#ffdf90",
            -0.61,
            y,
            0,
            y + 0.38,
            0.61,
            y,
            0.61,
            y + 0.14,
            0,
            y + 0.52,
            -0.61,
            y + 0.14,
          );
      } else if (o.hp || o.fall) {
        drawFigure(c, o, p, t, d, (x - w / 2) / lens, height, cos, sin, z);
      }
      c.restore();
    }
    strokes(p, (a, b, width, color) => {
      if (
        width < 0.003 ||
        Math.hypot(a.x - p.x, a.z - p.z) < 0.64 ||
        Math.hypot(b.x - p.x, b.z - p.z) < 0.57
      )
        return;
      segment(a, b, a.y, b.y, "#" + color.toString(16).padStart(6, "0"), width);
    });
    for (const b of p.bursts || []) {
      const a = b.age / b.life;
      for (let i = 0; i < 16; i++) {
        const angle = i * 2.399,
          r = 0.15 + a * (b.type === "dust" ? 1.9 : 1.07);
        const { x, d } = project({
          x: b.x + r * Math.cos(angle),
          z: b.z + r * Math.sin(angle),
        });
        if (d < 0.6 || x < 0 || x >= w || depth[x | 0] < d) continue;
        const y =
          horizon +
          ((height - b.y - a * (0.31 + 0.35 * Math.cos(i)) + 0.43 * a * a) *
            lens) /
            d;
        rect(
          x,
          y,
          2,
          2 + (1 - a) * 4,
          b.type === "kill" ? "#8cfafa" : i % 2 ? "#fff3ac" : "#ff932e",
        );
      }
    }
    if (field || f.village) {
      for (let i = 0; i < 48; i++) {
        const x = (w + i * 52.27 + Math.sin(t * 0.53 + i) * 21) % w,
          y = (i * 93.35 + t * (field ? 9 : 14)) % h;
        rect(
          x,
          y,
          1.65,
          1.24,
          f.safe ? "#ffbcccdd" : field ? "#fff5bebb" : "#cde3f08e",
        );
      }
    }
    if (!field) {
      for (let i = 0; i < (f.village ? 0 : 54); i++) {
        const x = (i * 173.3 + Math.sin(i + t * 0.44) * 24 + w) % w,
          y = (((i * 111.6 - t * (k === 2 ? 32 : 8)) % h) + h) % h;
        rect(x, y, 1, k === 2 ? 2 : 1, k === 2 ? "#ff884a95" : "#ffdb9366");
      }
      const shade = c.createRadialGradient(
        w / 2,
        h * 0.49,
        h * 0.15,
        w / 2,
        h * 0.49,
        Math.max(w, h) * 0.64,
      );
      shade.addColorStop(0, "#05091900");
      shade.addColorStop(1, k === 2 ? "#2706136b" : "#07091b82");
      rect(0, 0, w, h, shade);
    }
    if (eye)
      for (let o of f.traps)
        if (!o.used) {
          const { x, d } = project(o);
          if (d > 0.85 && d < 24) {
            if (!physical(o)) {
              const n = o.type === 2 ? 8 : o.type === 4 ? 5 : 3;
              const y = horizon + ((height - 0.12) * lens) / d,
                r = lens / d;
              loop(x, y, 0.84 * r, 0.183 * r, "#ff623f");
              for (let i = 0; i < n; i++) {
                const a = (i * pi * 2) / n + t * 0.54,
                  b = a + (pi * 2) / n;
                const u = x + r * 0.81 * Math.sin(a),
                  v = y + r * 0.177 * Math.cos(a);
                poly(
                  "#fa6146",
                  u,
                  v,
                  x + r * 0.24 * Math.sin(b),
                  y + r * 0.05 * Math.cos(b),
                  x + r * 0.28 * Math.sin(a),
                  y + r * 0.062 * Math.cos(a),
                );
                const h = 0.035 * r;
                poly(
                  "#ffcd7e",
                  u - h,
                  v,
                  u,
                  v - h * 1.7,
                  u + h,
                  v,
                  u,
                  v + h * 1.7,
                );
              }
            }
            loop(
              x,
              horizon + ((height - 0.12) * lens) / d,
              (lens * 1.15) / d,
              (lens * 0.25) / d,
              "#ff4242",
            );
          }
        }
    if (eye) {
      for (let q = 0; q < 12; q++)
        rect(
          (w * (q + 0.4)) / 12,
          4 + Math.sin(t * 3 + q) * 2,
          2,
          3,
          "#ffdc83",
        );
      let path = [p, ...f.route(p).slice(1)];
      for (let i = 1; i < Math.min(path.length, 8); i++)
        for (let q = 0; q < 8; q++) {
          let a = path[i - 1],
            b = path[i],
            u = (q + ((t * 5) % 1)) / 8,
            { x, d } = project({
              x: a.x + (b.x - a.x) * u,
              z: a.z + (b.z - a.z) * u,
            });
          if (d > 0.62) {
            let s = 3 + 14 / d;
            rect(x, horizon + ((height - 0.45) * lens) / d, s, s, "#ffdc68");
          }
        }
    }
    if (p.hideWeapon) return;
    const mesh = wield(equipment, p, t, w / h);
    c.save();
    c.translate(w * 0.5, h * 0.5);
    c.scale(lens, lens);
    drawFigure(
      c,
      { mesh, art: "weapon" },
      { x: 0, z: 0, eye: p.eye },
      t,
      1,
      0,
      0,
      1,
      0,
      lens,
    );
    c.restore();
  }
  return { build, draw, spawn() {} };
}
