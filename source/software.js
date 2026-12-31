import { warning } from "./combat.js";
import { drawFigure } from "./software-figures.js";
import stoneUrl from "./masonry.webp?inline";
// A first-person software renderer for devices without WebGL 2.
import { point, dist } from "./labyrinth.js";
export function software(canvas) {
  const wallImage = typeof Image === "undefined" ? null : new Image();
  if (wallImage) wallImage.src = stoneUrl;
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
    objects = [...f.statues];
    for (let [x, z] of f.queue) {
      let p = point([x, z]);
      if (f.kind !== 1 && (x + z) % 3 === 0 && !f.open(x - 1, z))
        objects.push({ ...p, x: p.x - 1.77, lamp: true });
      if (f.kind === 0 && (z + x) % 4 === 1)
        objects.push({ ...p, x: p.x + 1.6, z: p.z + 1.47, candles: true });
      if (f.kind === 1 && !f.open(x + 1, z))
        objects.push({ ...p, x: p.x + 1.52, glass: true });
      if (f.safe && z === 3) objects.push({ ...p, lantern: true });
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
      field = k === 1,
      eye = p.eye > 0,
      base = [
        [87, 103, 135],
        [94, 143, 87],
        [167, 74, 56],
        [166, 129, 97],
      ][k];
    const height = 1.56 + p.y;
    const pixels = buffer.data,
      colors = [
        [58, 60, 77],
        [123, 154, 76],
        [93, 52, 43],
        [105, 91, 82],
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
      const fade = 1 / (1 + d * 0.052),
        sky = field && !floor;
      const value = sky
        ? [90 + 130 * fade, 145 + 80 * fade, 188 + 47 * fade]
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
        if (f.safe && floor) {
          const offset = Math.abs(a + (x * d * cos) / lens - 12),
            along = b + (x * d * sin) / lens;
          if (offset < 1.39 && along >= 4 && along < 20) {
            const trim =
              Math.abs(offset - 1.2) < 0.035 ||
              (Math.abs((along % 2) - 1) < 0.03 && offset < 0.19);
            pixels[ix] = (trim ? 240 : 133) * fade;
            pixels[ix + 1] = (trim ? 178 : 38) * fade;
            pixels[ix + 2] = (trim ? 83 : 46) * fade;
          }
        }
        pixels[ix + 3] = 255;
      }
    }
    c.putImageData(buffer, 0, 0);
    if (field) {
      aura(w * 0.7, horizon - h * 0.32, h * 0.28, "#fffcc2");
      loop(w * 0.7, horizon - h * 0.32, h * 0.05, h * 0.05, "#fffbd7");
      if (p.awake) {
        poly(
          "#fca636",
          w * 0.55,
          horizon - h * 0.32,
          w * 0.7,
          horizon - h * 0.44,
          w * 0.85,
          horizon - h * 0.32,
          w * 0.7,
          horizon - h * 0.2,
        );
        rect(w * 0.69, horizon - h * 0.415, w * 0.02, h * 0.19, "#180c24");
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
      } while (f.open(i, j));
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
      rect(x, top, 2, bottom - top + 1, rgb);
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
        if (Math.sin(u * 55) > 0.6) rect(x, top, 2, bottom - top, "#102e243b");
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
        if (k === 2 && Math.sin(u * 6) > 0.979)
          rect(x, bottom - unit * 0.4, 2, unit * 0.38, "#ff7748");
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
    const list = [...objects, ...f.enemies, ...f.stations, f.exit];
    if (field) {
      for (let i = 0; i < 22; i++) {
        const x = (i * 71 + t * 7) % w,
          y = horizon + Math.sin(i + t * 0.7) * h * 0.14;
        rect(x, y, 1, 2, "#fffdd5");
      }
    }
    if (p.lock) list.push({ ...p.lock, prison: true });
    for (let o of list.sort((a, b) => dist(p, b) - dist(p, a))) {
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
          o.lamp ? 2.6 : o.hp ? 1.22 : o.kind && o.kind !== "relic" ? 2.8 : 1.8,
        );
      c.save();
      c.translate(x, horizon + height * z);
      c.scale(z, z);
      if (o.hp || o.kind || o.statue) {
        c.fillStyle = "#0b051d70";
        c.beginPath();
        c.ellipse(0, -0.035, o.kind ? 1.43 : 0.76, 0.16, 0, 0, pi * 2);
        c.fill();
      }
      if (o.kind) {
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
          if (o.kind === "monk" || o.kind === "market") {
            rect(-0.41, -1.58, 0.82, 0.47, color);
            rect(-0.26, -2, 0.52, 0.52, "#ba805b");
            rect(-0.28, -1.83, 0.56, 0.11, "#211a24");
            if (o.kind === "monk")
              poly("#bf914e", -0.51, -1.96, 0, -2.23, 0.51, -1.96);
            else
              for (let s of [-1, 1]) {
                rect(s * 0.91, -2, 0.08, 0.87, "#c0d0d8");
                rect(s * 0.91 - 0.13, -1.47, 0.34, 0.067, "#b3955a");
              }
          } else {
            loop(0, -1.68, 0.47, 0.47, color);
            aura(0, -1.68, 0.67, color + "80");
            poly(color, 0, -2.08, 0.16, -1.68, 0, -1.26, -0.16, -1.68);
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
        rect(-0.08, -2.3, 0.16, 0.3, "#fff3ab");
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
        rect(-0.012, -5, 0.024, 1.4, "#36201e");
        rect(-0.21, -4.06, 0.42, 0.68, "#ab351b");
        rect(-0.22, -3.94, 0.44, 0.42, "#ffcd7f");
        aura(0, -3.72, 1.33, "#ffab4799");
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
      } else if (o === f.exit || (o.type === 3 && !o.hp)) {
        aura(0, -1.3, 2, "#f9ad3eaa");
        loop(0, -0.08, 1.35, 0.24, "#ffcd62");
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
      } else if (o.hp) {
        drawFigure(c, o, p, t, d, (x - w / 2) / lens, height, cos, sin, z);
      } else
        loop(
          0,
          -0.04,
          o.prison ? 2.8 : 1.1,
          0.2,
          o.prison ? "#ff2929" : "#997167",
        );
      c.restore();
    }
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
    if (!field) {
      for (let i = 0; i < 54; i++) {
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
          if (d > 0.85 && d < 24)
            loop(
              x,
              horizon + ((height - 0.12) * lens) / d,
              (lens * 1.15) / d,
              (lens * 0.25) / d,
              "#ff4242",
            );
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
    c.save();
    if (p.hideWeapon) {
      c.restore();
      return;
    }
    const swing = p.gun ? 0 : Math.sin(Math.pow(1 - p.swing, 0.62) * pi);
    c.translate(w * 0.755 - swing * w * 0.34, h * 0.87 + Math.sin(p.step) * 4);
    c.scale(h / 500, h / 500);
    c.rotate(
      p.gun
        ? -0.32 * p.swing ** 3
        : 0.21 - swing * (p.swingSide > 0 ? 1.28 : 0.87),
    );
    rect(-15, 0, 30, 100, "#37212a");
    if (p.gun) {
      if (p.swing > 0.74) aura(0, -107, 56, "#ffad39");
      rect(-27, -92, 54, 113, "#252430");
      rect(-20, -95, 40, 30, "#b68b52");
      rect(-4, -101, 8, 10, "#fee9bf");
    } else {
      poly("#9fa6bc", -15, 0, -12, -175, 0, -219, 14, -175, 16, 0);
      poly("#626879", -15, 0, -12, -175, 0, -219, 0, 0);
      for (let j = 0; j < 14; j++)
        rect(Math.sin(j * 43) * 9, -12 - j * 11, 4, 7, "#864827");
      poly("#916439", -63, 6, -60, -15, -41, -6, 41, -6, 60, -15, 63, 6, 0, 13);
      rect(-9, -9, 18, 19, "#e7ba67");
    }
    rect(-24, 33, 54, 48, "#51424a");
    c.restore();
  }
  return { build, draw, spawn() {} };
}
