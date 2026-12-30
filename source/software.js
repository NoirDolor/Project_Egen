import hollowUrl from "./hollow.webp?inline";
import impUrl from "./imp.webp?inline";
import ashUrl from "./ash.webp?inline";
import keeperUrl from "./keeper.webp?inline";
import stoneUrl from "./masonry.webp?inline";
// A first-person software renderer for devices without WebGL 2.
import { point, dist } from "./labyrinth.js";
export function software(canvas) {
  const monsters =
    typeof Image === "undefined"
      ? []
      : [hollowUrl, impUrl, ashUrl, keeperUrl].map((src) => {
          let m = new Image();
          m.src = src;
          return m;
        });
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
    objects = [];
    for (let [x, z] of f.queue) {
      let p = point([x, z]);
      if ((x + z) % 3 === 0 && !f.open(x - 1, z))
        objects.push({ ...p, x: p.x - 1.77, lamp: true });
      if (
        !f.safe &&
        ((x * z) % 13 === 3 || (p.z === f.spawn.z - 8 && p.x === f.spawn.x))
      )
        objects.push({ ...p, x: p.x + 1.42, z: p.z - 1.42, statue: true });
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
    const list = [...objects, ...f.enemies, ...f.stations, f.exit];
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
      let z = lens / Math.max(d, o.lamp ? 1.6 : 1.08);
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
        aura(0, -2, 2.4, "#ff8d2488");
        rect(-0.075, -2, 0.15, 0.65, "#371d14");
        poly("#ff9e2c", -0.18, -2, 0, -2.8 + Math.sin(t * 9) * 0.12, 0.18, -2);
        rect(-0.08, -2.3, 0.16, 0.3, "#fff3ab");
      } else if (o.statue) {
        rect(-0.43, -0.7, 0.86, 0.7, "#373844");
        poly("#525468", -0.55, -0.7, 0, -2.6, 0.55, -0.7);
        rect(-0.31, -2.59, 0.62, 0.62, "#737386");
        if (p.awake) rect(-0.21, -2.31, 0.42, 0.072, "#ff6434");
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
      } else if (o.hp && p.painted && monsters[o.type]?.naturalWidth) {
        const size = [2.35, 1.43, 2.73, 3.49][o.type],
          hover =
            o.type === 0
              ? 0.17 + 0.08 * Math.sin(t * 3)
              : 0.06 * Math.abs(Math.sin(t * 7));
        c.drawImage(monsters[o.type], -size / 2, -size - hover, size, size);
        if (o.flash > 0) aura(0, -size * 0.56, 0.65, "#ffd593cf");
      } else if (o.hp && o.type === 1) {
        c.translate(0, -0.05 * Math.sin(t * 11));
        for (let s of [-1, 1]) {
          poly("#729740", s * 0.17, -0.94, s * 0.86, -1.49, s * 0.39, -0.51);
          rect(s * 0.43 - 0.11, -0.63, 0.22, 0.63, "#284437");
        }
        poly(
          o.flash > 0 ? "#eee8cc" : "#647f36",
          -0.57,
          -0.91,
          0,
          -1.14,
          0.57,
          -0.91,
          0.35,
          -0.39,
          -0.35,
          -0.39,
        );
        rect(-0.31, -0.69, 0.62, 0.23, "#15251a");
        for (let s of [-1, 1]) {
          rect(s * 0.23 - 0.1, -0.87, 0.2, 0.081, "#c1ff43");
          poly(
            "#f8efc5",
            s * 0.23 - 0.051,
            -0.55,
            s * 0.23 + 0.051,
            -0.55,
            s * 0.23,
            -0.31,
          );
        }
      } else if (o.hp && o.type === 2) {
        const rock = o.flash > 0 ? "#ffdab2" : "#413446";
        for (let s of [-1, 1]) {
          rect(s * 0.37 - 0.22, -1.1, 0.44, 1.1, rock);
          rect(s * 0.38 - 0.23, -0.35, 0.46, 0.08, "#f37931");
          poly(
            rock,
            s * 0.54,
            -1.92,
            s * 1.17,
            -2.77,
            s * 1.29,
            -1.44,
            s * 0.88,
            -0.6,
          );
          rect(s * 0.97 - 0.29, -1.54, 0.58, 0.91, rock);
          rect(s * 0.97 - 0.29, -1.37, 0.58, 0.16, "#ff6b25");
        }
        rect(-0.73, -2.06, 1.46, 1.14, rock);
        rect(-0.24, -2.01, 0.48, 0.074, "#fbe78c");
        aura(0, -1.48, 0.76, "#ff6136");
        for (let i = -2; i < 3; i++)
          rect(i * 0.14 - 0.04, -1.8, 0.08, 0.57, "#ffb348");
      } else if (o.hp) {
        let size = [1, 0.78, 1.05, 1.5][o.type];
        c.scale(size, size);
        c.translate(0, 0.055 * Math.sin(t * 4));
        let skin =
          o.flash > 0
            ? "#ffeece"
            : ["#463658", "#497051", "#883c2c", "#713836"][o.type];
        if (o.type === 3) {
          loop(0, -1.7, 0.84, 0.84, "#ffbf52");
          for (let i = -2; i <= 2; i++)
            rect(i * 0.15, -2.56 + 0.12 * Math.abs(i), 0.085, 0.56, "#e2ae4a");
          rect(0.8, -2.4, 0.059, 2.4, "#d2aa65");
          aura(0.83, -2.5, 0.37, "#ffdc64");
        }
        poly("#191728", -0.61, 0, -0.38, -1.43, 0, -1.9, 0.38, -1.43, 0.61, 0);
        poly(
          skin,
          -0.5,
          -1.35,
          -0.39,
          -1.92,
          0,
          -2.16,
          0.39,
          -1.92,
          0.5,
          -1.35,
          0.3,
          -1.04,
          -0.35,
          -1.04,
        );
        poly(
          "#130e19",
          -0.32,
          -1.33,
          -0.27,
          -1.7,
          0,
          -1.87,
          0.29,
          -1.67,
          0.32,
          -1.32,
          0,
          -1.17,
        );
        for (let s of [-1, 1]) {
          poly("#beaa82", s * 0.17, -1.98, s * 0.58, -2.37, s * 0.38, -1.75);
          rect(s * 0.14 - 0.09, -1.6, 0.18, 0.069, "#ff6828");
          poly(
            skin,
            s * 0.29,
            -1.23,
            s * 0.66,
            -1.36,
            s * 0.77,
            -0.38,
            s * 0.52,
            -0.68,
          );
          for (let n = 0; n < 3; n++)
            rect(s * 0.22 - 0.13, -1.09 + n * 0.14, 0.26, 0.044, "#b69775");
        }
        aura(0, -1.53, 0.55, "#ff522546");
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
    const swing = Math.sin(p.swing * pi);
    c.translate(w * 0.755 - swing * w * 0.34, h * 0.87 + Math.sin(p.step) * 4);
    c.scale(h / 500, h / 500);
    c.rotate(0.21 - swing * 1.28);
    rect(-15, 0, 30, 100, "#37212a");
    if (p.gun) {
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
