import { Matrix4 } from "three";
import { rig, pose } from "./creatures.js";

// Transform the same jointed meshes to the horizontal camera plane for the
// software path. The calling renderer handles wall depth and world scale.
const camera = new Matrix4(),
  m = new Matrix4();
export function drawFigure(c, e, p, t, d, offset, height, cos, sin, side) {
  if (!e.mesh) rig(e);
  if (e.art === undefined) pose(e, p, t);
  if (!e.mesh.visible) return;
  e.mesh.updateMatrixWorld();
  camera.set(
    cos,
    0,
    sin,
    -p.x * cos - p.z * sin,
    0,
    -1,
    0,
    height,
    sin,
    0,
    -cos,
    p.z * cos - p.x * sin,
    0,
    0,
    0,
    1,
  );
  const faces = [];
  e.mesh.traverseVisible((o) => {
    if (!o.isMesh) return;
    m.multiplyMatrices(camera, o.matrixWorld);
    const v = m.elements,
      pos = o.geometry.attributes.position.array,
      col = o.geometry.attributes.color.array;
    for (let i = 0; i < pos.length; i += 9) {
      const tri = [];
      let zsum = 0;
      for (let j = i; j < i + 9; j += 3) {
        const x = pos[j],
          y = pos[j + 1],
          z = pos[j + 2];
        const dz = x * v[2] + y * v[6] + z * v[10] + v[14];
        if (dz < 0.23) break;
        const dx = x * v[0] + y * v[4] + z * v[8] + v[12],
          dy = x * v[1] + y * v[5] + z * v[9] + v[13];
        tri.push((dx / dz - offset) * d, (dy * d) / dz - height);
        zsum += dz;
      }
      if (tri.length < 6) continue;
      const area =
        (tri[2] - tri[0]) * (tri[5] - tri[1]) -
        (tri[3] - tri[1]) * (tri[4] - tri[0]);
      if (area >= 0) continue;
      const nx = o.geometry.attributes.normal.array[i],
        ny = o.geometry.attributes.normal.array[i + 1],
        nz = o.geometry.attributes.normal.array[i + 2];
      const lighting =
        0.78 +
        0.29 *
          (nx * (-v[0] - v[1]) + ny * (-v[4] - v[5]) + nz * (-v[8] - v[9]));
      const l = o.material.isMeshBasicMaterial
        ? 1.2
        : Math.max(0.39, lighting) * (p.eye ? 1.3 : 1);
      const shade = (j) =>
        Math.min(
          255,
          Math.round(
            255 * l * Math.pow(col[i + j], 0.4545) +
              (e.lit ? [85, 47, 29][j] : 0),
          ),
        );
      faces.push([
        zsum,
        tri,
        "rgb(" + shade(0) + "," + shade(1) + "," + shade(2) + ")",
      ]);
    }
  });
  faces.sort((a, b) => b[0] - a[0]);
  c.lineWidth = 0.56 / side;
  c.lineJoin = "round";
  for (const [, v, color] of faces) {
    c.fillStyle = c.strokeStyle = color;
    c.beginPath();
    c.moveTo(v[0], v[1]);
    c.lineTo(v[2], v[3]);
    c.lineTo(v[4], v[5]);
    c.closePath();
    c.fill();
    c.stroke();
  }
}
