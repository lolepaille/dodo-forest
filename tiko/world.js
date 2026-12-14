import * as T from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { RiggedDodo } from '../src/rigged.js';
import hero from './Tiko.glb';
import buildings from './Village.glb';
import flora from '../blender/scenery/scenery.glb';
import pip from '../blender/island/rigs/Pip.glb';
import toto from '../blender/island/rigs/Toto.glb';
export const $ = (id) => document.getElementById(id),
  V = (...a) => new T.Vector3(...a),
  clamp = T.MathUtils.clamp;
const { PI, sin, cos } = Math;
export const scene = new T.Scene(),
  cam = new T.PerspectiveCamera(39, 1, 0.08, 130),
  renderer = new T.WebGLRenderer({ canvas: $('world'), antialias: true, alpha: true });
const sun = new T.DirectionalLight(0xffecd0, 2.13);
sun.position.set(-7, 12, 5);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -18, right: 18, top: 14, bottom: -14, near: 0.25, far: 50 });
sun.shadow.bias = -0.00032;
sun.shadow.normalBias = 0.031;
sun.shadow.radius = 3;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFShadowMap;
scene.add(sun, sun.target, new T.HemisphereLight(0xfff9eb, 0xffdad2, 1.89));
function resize() {
  cam.aspect = innerWidth / innerHeight;
  cam.fov = Math.min(69, 39 / Math.min(1, cam.aspect) ** 0.62);
  cam.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.65, 1800 / innerWidth));
  renderer.setSize(innerWidth, innerHeight);
}
onresize = resize;
resize();
export const load = (b) =>
  new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), '');
const heroObj = new RiggedDodo(null, hero, { wing: 0.45 });
export const tiko = heroObj,
  village = new T.Group(),
  run = new T.Group(),
  craft = new T.Group(),
  work = new T.Group(),
  actors = [];
scene.add(tiko.root, village, run, work);
const readyHero = new Promise((resolve) => {
  function tick() {
    if (tiko.bones) resolve();
    else requestAnimationFrame(tick);
  }
  tick();
});
let kit,
  plants,
  seed = 741;
const rand = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
function model(g, name, x, y, z, scale = 1, yaw = 0) {
  const src = kit.getObjectByName(name) || plants.getObjectByName(name);
  const o = src.clone();
  o.position.set(x, y, z);
  o.scale.setScalar(scale);
  o.rotation.set(0, yaw, 0);
  g.add(o);
  o.castShadow = o.receiveShadow = true;
  return o;
}
export function pal(g, data, x, z, size, yaw) {
  const o = data.scene,
    box = new T.Box3().setFromObject(o, true),
    d = box.getSize(V()),
    c = box.getCenter(V()),
    group = new T.Group();
  o.position.sub(V(c.x, box.min.y, c.z));
  group.add(o);
  group.scale.setScalar(size / Math.max(d.x, d.y, d.z * 0.88));
  group.position.set(x, 0, z);
  group.rotation.y = yaw;
  o.traverse((m) => {
    if (m.isMesh) {
      m.frustumCulled = false;
      m.castShadow = true;
    }
  });
  const mix = new T.AnimationMixer(o);
  mix.clipAction(data.animations[0]).play();
  actors.push(mix);
  g.add(group);
  return group;
}
export function paint(w, h, fn) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  fn(c.getContext('2d'));
  const m = new T.CanvasTexture(c);
  m.colorSpace = T.SRGBColorSpace;
  m.anisotropy = 4;
  return m;
}
function plane(parent, x, y, z, w, h, material) {
  const mesh = new T.Mesh(new T.PlaneGeometry(w, h), material);
  mesh.rotation.x = -PI / 2;
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}
const soft = paint(128, 128, (c) => {
  const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'white');
  g.addColorStop(1, '#fff0');
  c.fillStyle = g;
  c.fillRect(0, 0, 128, 128);
});
export function blob(g, x, z, w, h, opacity = 0.54) {
  return plane(
    g,
    x,
    0.012,
    z,
    w,
    h,
    new T.MeshBasicMaterial({ map: soft, color: 0x482312, transparent: true, opacity, depthWrite: false }),
  );
}
export const shade = blob(village, 0, 0, 1.36, 1);
const oval = new T.SphereGeometry(1, 13, 9);
function hill(g, x, y, z, w, h, d, tint) {
  const o = new T.Mesh(oval, new T.MeshLambertMaterial({ color: tint }));
  o.position.set(x, y, z);
  o.scale.set(w, h, d);
  g.add(o);
  return o;
}
const sky = paint(4, 1024, (c) => {
  let g = c.createLinearGradient(0, 0, 0, 1024);
  g.addColorStop(0, '#4db6ed');
  g.addColorStop(0.55, '#c8f4fa');
  g.addColorStop(1, '#fff1cb');
  c.fillStyle = g;
  c.fillRect(0, 0, 4, 1024);
});
export function atmosphere(inside = false) {
  scene.background = inside ? null : sky;
  scene.fog = inside ? null : new T.FogExp2(0xcae7e3, 0.023);
  $('interior').hidden = !inside;
  work.visible = inside;
}
function landscape(g, race) {
  const m = paint(2048, 2048, (c) => {
    c.fillStyle = '#8eba53';
    c.fillRect(0, 0, 2048, 2048);
    function dab(x, z, w, h, col) {
      c.fillStyle = col;
      c.beginPath();
      c.ellipse(x, z, w, h, rand() - 0.5, 0, PI * 2);
      c.fill();
    }
    for (let i = 0; i < 21000; i++)
      dab(
        rand() * 2048,
        rand() * 2048,
        4 + rand() * 31,
        2 + rand() * 12,
        ['#ffe87335', '#27754825', '#5f892c40'][i % 3],
      );
    for (const [j, col] of ['#cdcf6c', '#edd189', '#f6db99'].entries()) {
      for (let i = 0; i < 7200; i++) {
        let x = rand() * 2048,
          z = 1024 + 46 * sin(x * 0.007) + (rand() - 0.5) * (247 - j * 46);
        if (!race && i % 6 === 0) {
          x = 1024 + (rand() - 0.5) * (157 - j * 21);
          z = 1024 - rand() * 231;
        }
        if (race) dab(1024 + (rand() - 0.5) * (405 - j * 38), x, 31, 48, col);
        else dab(x, z, 32, 20, col);
      }
    }
    // Dappled shade with little windfalls on the sunny path.
    if (!race) {
      for (let k = 0; k < 46; k++) {
        const x = rand() * 1500 + 274,
          z = rand() < 0.5 ? 884 + rand() * 87 : 1152 + rand() * 115;
        for (let j = 0; j < 58; j++)
          dab(x + rand() * 136 - 68, z + rand() * 82 - 41, rand() * 26 + 3, rand() * 11 + 2, '#4c274014');
      }
      for (let i = 0; i < 2800; i++) {
        let x = rand() * 1450 + 303,
          z = rand() < 0.5 ? 938 + rand() * 43 : 1160 + rand() * 90;
        dab(
          x,
          z,
          rand() * 3 + 0.4,
          rand() * 1.6 + 0.3,
          ['#ffaf36b5', '#eb56399a', '#ffeea5bb', '#8e5e3c5c'][i % 4],
        );
      }
    }
    for (let i = 0; i < 35000; i++)
      dab(rand() * 2048, rand() * 2048, rand() * 8 + 1, rand() * 3 + 0.3, i % 2 ? '#fff9de54' : '#81412828');
  });
  const floor = plane(g, 0, 0, race ? -29 : 1, 42, race ? 100 : 42, new T.MeshLambertMaterial({ map: m }));
  floor.receiveShadow = true;
  const hills = model(g, 'Hills', 0, race ? -17 : -12.95, race ? -85 : -32, race ? 3.85 : 2.52);
  hills.castShadow = hills.receiveShadow = false;
  if (race) return;
  for (const s of [-1, 1]) {
    model(g, 'Maison', s * 10.55, -0.04, -4.65, 1.03, -s * 0.06);
    model(g, 'palm', s * 4.84, -0.06, -7.15, 5.34, s * 1.16);
    model(g, 'palm', s * 12.66, -0.12, -6.7, 6.15, -s * 1.37);
    model(g, 'bamboo', s * 14.32, -0.08, -2.2, 4.4, s);
    model(g, 'mango', s * 16.5, -0.12, 1.8, 7.86, s);
    model(g, 'basalt', s * 14.41, -0.21, 3.9, 2.32, s);
    model(g, 'mango', s * 9.95, -0.12, -10.65, 3.1, s);
    for (const [x, z, size] of [
      [2.49, -1.82, 1.06],
      [4.78, -1.95, 0.79],
      [9.34, -1.72, 1],
      [12.08, -1.96, 1.18],
    ]) {
      const gate = model(g, 'Gate', s * x, -0.05, z, size, s * 0.06);
      gate.scale.x *= -s;
      blob(g, s * x, z, 3.8, 1.24, 0.43);
    }
    for (const [x, z, size] of [
      [2.86, -1.12, 0.92],
      [7.81, -1.65, 0.84],
      [12.8, -1.19, 1.38],
      [5.53, 5.46, 0.77],
      [11, 5.49, 1.08],
      [1.45, 5.75, 0.83],
    ]) {
      const plant = model(g, 'Garden', s * x, -0.08, z, size, 0.073 * s);
      plant.scale.x *= s;
      blob(g, s * x, z, 3.4 * size, 1.25, 0.53);
    }
  }
  model(g, 'Workshop', 0, -0.05, -3.42, 1.02);
  model(g, 'Stall', -5.86, -0.06, -2.23, 1.02, 0.07);
  model(g, 'bamboo', 6.32, -0.12, -4.14, 2.89, 2);
  model(g, 'Garden', 6.31, -0.07, -1.95, 1.12);
  for (const x of [-10.55, -5.86, 0, 6.31, 10.55]) blob(g, x, x === 0 ? -2.89 : -2, 6.3, 2.52, 0.56);
  model(g, 'Parcel', -11, 0.1, 2.54, 1.22, 0.23);
  model(g, 'Poles', 10.88, 0.08, 2.58, 1.21, 0.5);
  pal(g, Pip, -5.8, 0.43, 1.22, 0.5);
  pal(g, Toto, 5.8, 0.58, 1.79, -0.75);
  for (const [x, z] of [
    [-5.8, 0.45],
    [5.8, 0.58],
    [-11, 2.54],
    [10.88, 2.58],
  ])
    blob(g, x, z, 2, 1.25);
}
let Pip, Toto;
export const ready = Promise.all([load(buildings), load(flora), load(pip), load(toto), readyHero]).then(
  ([k, p, a, b]) => {
    kit = k.scene;
    plants = p.scene;
    for (const name of ['Hills', 'Workshop', 'Maison', 'Stall', 'Gate', 'Garden']) {
      const o = kit.getObjectByName(name),
        map = o.material.map;
      map.anisotropy = 4;
      o.material = new T.MeshBasicMaterial({ map, side: T.DoubleSide, alphaTest: 0.45, fog: false });
    }
    Pip = a;
    Toto = b;
    plants.traverse((o) => {
      if (o.isMesh) o.material = new T.MeshLambertMaterial({ map: o.material.map, side: T.DoubleSide });
    });
    landscape(village, false);
    atmosphere();
    run.visible = false;
    for (const name of ['Cart', 'Wheels', 'Cardboard', 'Dart', 'Bamboo', 'Twine', 'Rotor'])
      model(craft, name, 0, name === 'Rotor' ? 0.56 : 0, name === 'Rotor' ? 0.85 : 0);
    craft.getObjectByName('Dart').visible = false;
    // Keep the four-colour fabric attached while the last part drops in.
    model(craft.getObjectByName('Twine'), 'Pennant', 0, 0, 0);
    // A worn circular bench with alternating wood grain and a thick apron.
    const wood = paint(1024, 1024, (c) => {
      c.fillStyle = '#c78044';
      c.fillRect(0, 0, 1024, 1024);
      for (let i = 0; i < 10; i++) {
        c.fillStyle = i % 2 ? '#8b3d2233' : '#ffd67d45';
        c.fillRect(0, i * 108, 1024, 108);
        c.fillStyle = '#823b22';
        c.fillRect(0, i * 108, 1024, 2);
        c.fillStyle = '#ffdb8c';
        c.fillRect(0, i * 108 + 2, 1024, 2);
      }
      for (let i = 0; i < 4000; i++) {
        c.fillStyle = i % 3 ? '#7428201e' : '#ffc66e55';
        c.beginPath();
        c.ellipse(rand() * 1024, rand() * 1024, 1 + rand() * 51, rand() * 2, 0.04 * rand(), 0, PI * 2);
        c.fill();
      }
    });
    const table = new T.Mesh(
      new T.CylinderGeometry(3.15, 3.08, 0.27, 64),
      new T.MeshLambertMaterial({ map: wood }),
    );
    table.position.y = -0.135;
    table.receiveShadow = true;
    work.add(table);
    for (const [r, y, h, color] of [
      [3.09, -0.281, 0.082, 0xebaa52],
      [2.95, -0.52, 0.42, 0x894424],
      [2, -2.55, 3.7, 0x583022],
    ]) {
      const base = new T.Mesh(
        new T.CylinderGeometry(r, r * 0.98, h, 48),
        new T.MeshLambertMaterial({ color }),
      );
      base.position.y = y;
      work.add(base);
    }
    for (let i = 0; i < 54; i++) {
      const o = new T.Mesh(
        new T.BoxGeometry(0.043, 0.32, 0.04),
        new T.MeshLambertMaterial({ color: i % 2 ? 0xffc648 : 0xffe987 }),
      );
      straw.add(o);
    }
    run.add(straw);
    straw.visible = false;
  },
);

// The kite stays out of frame. Only its silhouette crosses the village.
const silhouette = paint(600, 400, (c) => {
  c.fillStyle = '#fff';
  const path = new Path2D(
    'M45 185 Q14 134 96 169 Q52 95 140 173 Q184 130 266 132 Q122 35 112 57 Q81 40 96 21 Q151 16 215 43 Q134 -22 235 20 L368 121 Q366 94 404 73 Q361 43 391 46 Q423 48 434 65 Q415 1 462 65 Q496 78 503 109 Q596 116 564 187 Q540 153 492 168 Q441 193 417 225 Q398 246 357 252 Q295 373 180 365 Q157 358 191 341 Q128 345 159 320 L248 260 Q156 256 137 229 L65 273 L26 257 L56 241 L119 211 Q59 222 45 185 Z',
  );
  c.filter = 'blur(5px)';
  c.fill(path);
});
export const shadow = plane(
  village,
  -10,
  0.031,
  2.33,
  4.9,
  3.31,
  new T.MeshBasicMaterial({
    map: silhouette,
    transparent: true,
    depthWrite: false,
    opacity: 0.51,
    color: 0x352d53,
  }),
);
export const rings = [],
  straw = new T.Group();
export function runway() {
  if (rings.length) return;
  landscape(run, true);
  for (let i = 0; i < 16; i++) {
    for (const s of [-1, 1]) {
      const z = 6 - i * 4.6;
      model(
        run,
        i % 3 === 0 ? 'palm' : i % 3 === 1 ? 'mango' : 'bamboo',
        s * (6 + rand() * 3),
        -0.19,
        z,
        4 + rand() * 5,
        rand() * 6,
      );
      model(run, 'Hibiscus', s * (4.8 + rand()), 0, z, 1.55, s);
      if (i % 2 === 0) model(run, 'Pickets', s * 4.45, 0, z, 1.9, PI / 2);
    }
  }
  for (let i = -3; i <= 3; i++) model(run, 'Hay', i * 1.68, 0, -58, 1.67, i * 0.25);
  for (const [x, y, z] of [
    [0, 1.77, -10],
    [-1.85, 2.64, -20],
    [1.32, 3.22, -30],
    [2.15, 2.28, -40],
    [-1.21, 3.1, -50],
  ]) {
    const ring = new T.Mesh(
      new T.TorusGeometry(1.55, 0.101, 9, 56),
      new T.MeshBasicMaterial({ color: 0xffba1c }),
    );
    const light = new T.Mesh(
      new T.TorusGeometry(1.55, 0.048, 8, 56),
      new T.MeshBasicMaterial({ color: 0xfff5a4 }),
    );
    light.position.z = 0.068;
    ring.add(light);
    ring.position.set(x, y, z);
    rings.push(ring);
    run.add(ring);
  }
  // The whole strip pitches down together so trees and hoops stay planted.
  run.rotation.x = -0.085;
}
export function lightAt(z) {
  sun.position.z = z + 5;
  sun.target.position.z = z;
}
