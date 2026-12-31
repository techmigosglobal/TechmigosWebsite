import * as T from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

// Keep a 6:5 camera gate to match the approved 1200 × 1000 studio renders.
async function createScene(canvas, sources) {
  const loader = new T.ImageBitmapLoader().setOptions({
    imageOrientation: 'flipY',
    premultiplyAlpha: 'none',
  });
  const tx = await Promise.all(
    sources.map(async (src) => {
      const texture = new T.Texture(await loader.loadAsync(src));
      texture.needsUpdate = true;
      return texture;
    }),
  );
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: true, canvas });
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(34, 1.2, 0.1, 100),
    pi = Math.PI,
    vec = (...a) => new T.Vector3(...a);
  cam.position.z = 10.25;

  function environment() {
    const w = 512,
      h = 256,
      pix = new Float32Array(w * h * 4);
    // Each softbox is separable. Evaluate its falloff per row and column,
    // instead of recomputing seven exponentials for every environment pixel.
    const falloff = (length, center, radius) =>
      Float32Array.from({ length }, (_, i) => Math.exp(-Math.pow((i / length - center) / radius, 6)));
    const lights = [
      [0.15, 0.53, 0.022, 0.28, 4],
      [0.32, 0.73, 0.07, 0.1, 7],
      [0.55, 0.62, 0.038, 0.19, 5],
      [0.78, 0.74, 0.1, 0.09, 7],
      [0.92, 0.43, 0.015, 0.25, 9],
      [0.63, 0.21, 0.13, 0.012, 4],
      [0.44, 0.43, 0.05, 0.025, 2.8],
    ].map(([x, y, rx, ry, power]) => ({ horizontal: falloff(w, x, rx), vertical: falloff(h, y, ry), power }));
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        let intensity = 0.07 + (y / h) * 0.32;
        for (const light of lights) intensity += light.power * light.horizontal[x] * light.vertical[y];
        const offset = (y * w + x) * 4;
        pix[offset] = intensity * 0.96;
        pix[offset + 1] = intensity * 1.06;
        pix[offset + 2] = intensity;
        pix[offset + 3] = 1;
      }
    }
    let t = new T.DataTexture(pix, w, h, T.RGBAFormat, T.FloatType);
    t.mapping = T.EquirectangularReflectionMapping;
    t.needsUpdate = true;
    scene.environment = t;
  }
  environment();
  function group(parent) {
    let g = new T.Group();
    parent.add(g);
    return g;
  }
  function mesh(g, geo, mat, x = 0, y = 0, z = 0) {
    let m = new T.Mesh(geo, mat);
    g.add(m);
    m.position.set(x, y, z);
    return m;
  }
  const mat = (color, metalness = 0.55, roughness = 0.2) =>
    new T.MeshStandardMaterial({ color, metalness, roughness });
  const silver = mat(0xbacbc9, 0.91, 0.17),
    ink = mat(0x101e21, 0.78, 0.24),
    lime = mat(0xc3f545, 0.24, 0.17),
    green = mat(0x03a379, 0.79, 0.21),
    pearl = mat(0xf6f4dd, 0.39, 0.19),
    coral = mat(0xff824a, 0.48, 0.21);
  const main = group(scene),
    sweep = group(main),
    objects = [group(main), group(main), group(main)];
  function box(g, w, h, d, r, m, x, y, z) {
    return mesh(g, new RoundedBoxGeometry(w, h, d, 4, r), m, x, y, z);
  }
  function panel(g, w, h, r, d, material, z = 0) {
    let s = new T.Shape(),
      x = -w / 2,
      y = -h / 2;
    s.moveTo(x + r, y);
    s.lineTo(x + w - r, y);
    s.absarc(x + w - r, y + r, r, -pi / 2, 0);
    s.lineTo(x + w, y + h - r);
    s.absarc(x + w - r, y + h - r, r, 0, pi / 2);
    s.lineTo(x + r, y + h);
    s.absarc(x + r, y + h - r, r, pi / 2, pi);
    s.lineTo(x, y + r);
    s.absarc(x + r, y + r, r, pi, pi * 1.5);
    let geo = d
      ? new T.ExtrudeGeometry(s, { depth: d, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 4 })
      : new T.ShapeGeometry(s);
    if (!d) {
      let uv = geo.attributes.uv,
        p = geo.attributes.position;
      for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / h + 0.5);
    }
    return mesh(g, geo, material, 0, 0, z);
  }
  function braid(start, end, sign, color, rad, y, z, loops) {
    let pts = [];
    for (let j = 0; j <= 80; j++) {
      let t = start + ((end - start) * j) / 80;
      pts.push(
        vec(
          3.07 * Math.cos(t),
          y + sign * 2.2 * Math.sin(t) + 0.64 * Math.cos(t),
          z + 0.84 * Math.sin(t * 2 + 0.5),
        ),
      );
    }
    let curve = new T.CatmullRomCurve3(pts),
      geo = new T.TubeGeometry(curve, 136, rad, 36, false);
    mesh(sweep, geo, color);
    for (let j of [0, 1])
      mesh(sweep, new T.SphereGeometry(rad, 32, 24), color, ...curve.getPointAt(j).toArray());
    if (loops) {
      // All 133 ribs share geometry and material, so draw them in one pass.
      const ribs = new T.InstancedMesh(new T.TorusGeometry(rad + 0.003, 0.009, 5, 36), color, 133);
      const rib = new T.Object3D(),
        normal = vec(0, 0, 1);
      for (let j = 3; j < 136; j++) {
        const t = j / 136;
        rib.position.copy(curve.getPointAt(t));
        rib.quaternion.setFromUnitVectors(normal, curve.getTangentAt(t));
        rib.updateMatrix();
        ribs.setMatrixAt(j - 3, rib.matrix);
      }
      sweep.add(ribs);
    }
  }
  braid(-0.4, pi * 1.22, 1, green, 0.39, 0, -1.04, true);
  braid(0.04, pi * 1.13, -1, silver, 0.19, -0.16, -1.98, false);
  braid(-0.85, pi * 0.29, 1, lime, 0.097, 0.19, -1.96, false);
  const spheres = [];
  for (let [x, y, z, r, m] of [
    [-2.63, 1.4, 0.18, 0.25, coral],
    [2.43, 1.9, 0, 0.31, lime],
    [2.54, -1.1, 0.4, 0.4, green],
    [-2.26, -1.9, 0.63, 0.21, silver],
    [-2.95, 0.11, 1, 0.1, pearl],
    [1.71, -2.36, 0.3, 0.118, coral],
    [1.63, 2.29, 0.6, 0.093, silver],
  ]) {
    let b = mesh(main, new T.SphereGeometry(r, 40, 32), m, x, y, z);
    spheres.push([b, y]);
  }
  const face = new T.DirectionalLight(0xfff8ea, 1.68);
  face.position.set(-3, 5, 5);
  scene.add(face);
  const rim = new T.DirectionalLight(0xb6fff8, 2.0);
  rim.position.set(6, 2, -5);
  scene.add(rim);
  function build(tex) {
    const p = objects[0];
    panel(p, 1.97, 4.09, 0.34, 0.19, silver, -0.1);
    panel(p, 1.91, 4.035, 0.32, 0.03, ink, 0.101);
    panel(p, 1.824, 3.94, 0.282, 0, new T.MeshBasicMaterial({ map: tex[0] }), 0.157);
    for (let side of [-1, 1])
      for (let y of [1.34, -1.34]) box(p, 0.02, 0.03, 0.17, 0.009, ink, side * 1.008, y, 0);
    for (let [x, y, len] of [
      [-1.01, 0.78, 0.33],
      [-1.01, 0.36, 0.33],
      [1.015, 0.49, 0.53],
    ])
      box(p, 0.04, len, 0.085, 0.019, silver, x, y, 0);
    for (let j = 1; j < 3; j++) {
      let g = objects[j],
        screen = group(g);
      screen.position.y = j === 1 ? 0.23 : 0.46;
      let w = 4.96,
        h = 2.79;
      panel(screen, w + 0.23, h + 0.23, 0.15, 0.14, silver, -0.09);
      panel(screen, w + 0.17, h + 0.17, 0.115, 0.031, ink, 0.065);
      panel(screen, w, h, 0.065, 0, new T.MeshBasicMaterial({ map: tex[j] }), 0.123);
      if (j === 1) {
        let deck = group(g);
        deck.position.set(0, -1.33, 1.17);
        box(deck, 5.25, 0.12, 2.54, 0.06, silver, 0, 0, 0);
        box(deck, 1.64, 0.012, 0.79, 0.006, mat(0x889b99), 0, 0.062, 0.73);
        const keys = new T.InstancedMesh(new RoundedBoxGeometry(0.304, 0.046, 0.207, 2, 0.019), ink, 70);
        const key = new T.Matrix4();
        for (let row = 0; row < 5; row++)
          for (let k = 0; k < 14; k++)
            keys.setMatrixAt(row * 14 + k, key.makeTranslation((k - 6.5) * 0.337, 0.067, -0.95 + row * 0.25));
        deck.add(keys);
        box(deck, 1.4, 0.045, 0.19, 0.018, ink, 0, 0.067, 0.3);
        for (let k of [-1, 1]) box(deck, 0.31, 0.028, 0.18, 0.01, ink, 2.64 * k, 0, -0.8);
        screen.rotation.x = -0.09;
      } else {
        box(g, 0.97, 1.27, 0.23, 0.08, silver, 0, -1.38, -0.21);
        box(g, 2.16, 0.108, 1.13, 0.053, silver, 0, -1.94, 0.07);
        box(g, 5.06, 0.14, 0.137, 0.065, silver, 0, -1.061, 0.01);
      }
    }
  }

  // Map only the app display area of each portfolio image onto its glass.
  for (let t of tx) {
    t.colorSpace = T.SRGBColorSpace;
    t.anisotropy = 4;
  }
  tx[0].repeat.set(428 / 760, 946 / 1350);
  tx[0].offset.set(166 / 760, (1350 - 1036) / 1350);
  tx[2].repeat.set(620 / 1200, 358 / 675);
  tx[2].offset.set(195 / 1200, 212 / 675);
  build(tx);

  function paint({ width, height, time, from, to, progress, yaw, tilt, depth }) {
    if (canvas.width !== width || canvas.height !== height) renderer.setSize(width, height, false);
    // Keep the orbit moving continuously as the devices pass one another.
    const travel = Math.sin(progress * pi);
    const direction = Math.sign(to - from);
    main.position.z = depth * 0.38 - travel * 0.85;
    main.rotation.y = yaw;
    main.rotation.x = tilt;
    main.position.y = 0.045 * Math.sin(time * 0.85);
    sweep.rotation.z =
      Math.sin(time * 0.67) * 0.19 + 0.14 * T.MathUtils.lerp(from, to, progress) + direction * travel * 0.24;
    sweep.rotation.y = 0.19 * Math.sin(time * 0.85);
    for (const [n, g] of objects.entries()) {
      const amount = n === to ? progress : n === from ? 1 - progress : 0;
      g.visible = amount > 0.001;
      if (!g.visible) continue;
      const turn = direction * (n === to ? 1 - progress : -progress);
      const v = Math.sin(time * 0.82);
      g.position.x = turn * 2.8;
      g.position.y = 0.09 * v + (n === 1 ? 0.04 : 0);
      g.position.z = (n === 1 ? -0.08 : 0.4) - Math.abs(turn) * 2;
      g.rotation.set(
        n === 1 ? 0.21 + 0.045 * v : 0.08 + 0.1 * v,
        n === 0 ? -0.4 + 0.27 * Math.sin(time * 0.78) : -0.26 + 0.22 * v,
        n === 0 ? -0.21 + 0.07 * v : 0.075 + 0.042 * v,
      );
      g.rotation.y += turn * 1.25;
      g.scale.setScalar(amount * (n === 1 ? 0.91 : n === 2 ? 0.96 : 1.035));
    }
    spheres.forEach(([b, y], i) => {
      b.position.y = y + 0.15 * Math.sin(time * 1.2 + i);
    });
    renderer.render(scene, cam);
  }

  return paint;
}

// The worker owns the canvas and all GPU resources for a single page visit.
let paint;
self.onmessage = async ({ data }) => {
  try {
    if (data.canvas) {
      data.canvas.addEventListener('webglcontextlost', () => self.postMessage('fallback'));
      paint = await createScene(data.canvas, data.sources);
      self.postMessage('ready');
    } else {
      paint(data);
      self.postMessage('painted');
    }
  } catch (error) {
    console.warn('Unable to draw the 3D preview.', error);
    self.postMessage('fallback');
  }
};
