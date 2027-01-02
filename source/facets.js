// Bake each joint independently. Both renderers consume the same vertex colours.
import * as T from "three";
const tip = new T.ConeGeometry(0.5, 1, 6),
  rock = new T.IcosahedronGeometry(0.5, 0);
export function sculpt() {
  const root = new T.Group();
  function joint(parent, name, x, y, z) {
    const o = new T.Group();
    o.name = name;
    o.position.set(x, y, z);
    parent.add(o);
    return o;
  }
  // Bake the decorative pieces of each rigid limb into a single draw call.
  function part(
    j,
    geo,
    c,
    x,
    y,
    z,
    w,
    h,
    d,
    rx = 0,
    rz = 0,
    ry = 0,
    light = false,
  ) {
    const attrs = (j.userData[light ? "fire" : "skin"] ??= {
      pos: [],
      rgb: [],
    });
    const col = new T.Color(c),
      v = new T.Vector3(),
      mat = new T.Matrix4().compose(
        new T.Vector3(x, y, z),
        new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)),
        new T.Vector3(w, h, d),
      );
    const a = geo.attributes.position;
    for (let i = 0; i < (geo.index?.count ?? a.count); i++) {
      v.fromBufferAttribute(a, geo.index ? geo.index.getX(i) : i).applyMatrix4(
        mat,
      );
      attrs.pos.push(v.x, v.y, v.z);
      attrs.rgb.push(col.r, col.g, col.b);
    }
  }
  function spike(j, c, x, y, z, w, h, rz = 0, rx = 0) {
    part(j, tip, c, x, y, z, w, h, w, rx, rz);
  }
  function ember(j, c, x, y, z, w, h, d, rz = 0) {
    part(j, rock, c, x, y, z, w, h, d, 0, rz, 0, true);
  }
  return {
    root,
    joint,
    part,
    spike,
    ember,
    finish: () => {
      const joints = [];
      root.traverse((j) => joints.push(j));
      for (const j of joints)
        for (const key of ["skin", "fire"]) {
          const data = j.userData[key];
          if (!data) continue;
          const geo = new T.BufferGeometry();
          geo.setAttribute(
            "position",
            new T.Float32BufferAttribute(data.pos, 3),
          );
          geo.setAttribute("color", new T.Float32BufferAttribute(data.rgb, 3));
          geo.computeVertexNormals();
          j.add(
            new T.Mesh(
              geo,
              key === "fire"
                ? new T.MeshBasicMaterial({ vertexColors: true })
                : new T.MeshLambertMaterial({
                    vertexColors: true,
                    flatShading: true,
                  }),
            ),
          );
          delete j.userData[key];
        }
      return root;
    },
  };
}
