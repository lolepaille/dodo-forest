import { animals } from './wildlife.js';
import {
  pipesX,
  lights as lightSites,
  clues as clueSites,
  mangoX,
  trailX,
  trailZ,
  raftY,
  laneX,
  shellAngle,
} from './placement.js';
import * as T from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { cast } from './cast.js';
import kit from './island.glb';
import trellis from '../blender/scenery/scenery.glb';
import { discoveries, icons, exits } from './journal.js';

const parse = (b) =>
  new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), '');
export const islandReady = Promise.all(
  [kit, trellis, ...[5, 1, 2, 3, 7, 8, 4, 11, 9].map((i) => cast[i])].map(parse),
);
const { sin, cos, PI, abs, min, max } = Math,
  V = (...args) => new T.Vector3(...args);
function surface(color) {
  return new T.MeshLambertMaterial({ color, side: T.DoubleSide });
}
function groundMap(col, alt, path, seed) {
  const canvas = document.createElement('canvas');
  canvas.width = 1536;
  canvas.height = 1024;
  const c = canvas.getContext('2d'),
    rnd = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  c.fillStyle = col;
  c.fillRect(0, 0, 1536, 1024);
  function mark(x, z, w, h, cx) {
    c.fillStyle = cx;
    c.beginPath();
    c.ellipse(768 + 48 * x, 512 + 48 * z, w, h, (rnd() - 0.5) * 0.54, 0, PI * 2);
    c.fill();
  }
  for (let i = 0; i < 4500; i++)
    mark(rnd() * 32 - 16, rnd() * 17 - 7, 3 + rnd() * 33, 2 + rnd() * 15, i % 2 ? alt : '#fff8d825');
  if (path)
    for (let j = 0; j < 2; j++)
      for (let i = 0; i < 2300; i++) {
        const x = rnd() * 26 - 13;
        mark(
          x,
          1.79 + 0.5 * sin(x * 0.72) + (rnd() - 0.5) * (3 - j),
          12 + rnd() * 23,
          9 + rnd() * 19,
          path + (j ? 'ca' : '60'),
        );
      }
  for (let i = 0; i < 4300; i++)
    mark(rnd() * 28 - 14, rnd() * 11 - 4, rnd() * 9, rnd() * 3.6, i % 2 ? '#fff9b743' : '#46242421');
  const tx = new T.CanvasTexture(canvas);
  tx.colorSpace = T.SRGBColorSpace;
  tx.anisotropy = 4;
  return tx;
}
// The flat middle of each leaf supports all four feet. The tip curls down.
function climbingLeaf() {
  const vertices = [],
    colours = [],
    indices = [];
  const shades = [0x4b9b3c, 0x95c934, 0xd7e75a, 0x87bd35, 0x3a9037].map((c) => new T.Color(c));
  const ribs = [-1, -0.12, 0, 0.12, 1];
  for (let i = 0; i <= 16; i++) {
    const u = i / 16,
      width = 0.54 * sin(PI * u) ** 0.7;
    ribs.forEach((r, k) => {
      vertices.push(
        1.43 * u,
        -0.17 * max(0, 2 * u - 1.3) ** 2 - 0.09 * r * r + (k === 2 ? 0.016 : 0),
        0.32 * u + width * r,
      );
      colours.push(...shades[k].toArray());
      if (i && k) {
        const b = i * 5 + k;
        indices.push(b - 6, b, b - 1, b - 6, b - 5, b);
      }
    });
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
  geo.setAttribute('color', new T.Float32BufferAttribute(colours, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return new T.Mesh(geo, new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }));
}

export const ziggyStart = V(-4.54, 0, 0.73);
// Local offsets follow the bend in VineTree (island.py). The same sides drive the puzzle.
export const caneGrips = [
  { x: 0.07, y: 1.04, side: -1 },
  { x: 0.131, y: 1.87, side: 1 },
  { x: 0.326, y: 2.66, side: -1 },
];

export function createView({ scene, assets, models, hero, soft, shade, palette }) {
  const [kit, landscape, ...castData] = assets,
    root = kit.scene;
  const make = (parent, n, x, y, z, s = 1, rot = 0) => {
    const o = (models[n] || root.getObjectByName(n)).clone();
    o.position.set(x, y, z);
    o.rotation.set(0, rot, 0);
    o.scale.setScalar(s);
    if (!models[n]) o.material = palette;
    o.receiveShadow = true;
    o.castShadow = true;
    parent.add(o);
    return o;
  };
  const props = {};
  // TRELLIS colour comes from the baked texture, not the procedural vertex palette.
  for (const name of ['bamboo', 'mango', 'palm', 'basalt']) {
    const model = landscape.scene.getObjectByName(name);
    if (!model?.material.map) throw new Error('Missing painted texture for ' + name);
    model.material.map.anisotropy = 4;
    model.material = new T.MeshLambertMaterial({ map: model.material.map, side: T.DoubleSide });
    props[name] = model;
  }
  function plant(g, name, x, z, size, angle = 0, y = -0.09) {
    const o = props[name].clone();
    o.position.set(x, y, z);
    o.rotation.y = angle;
    o.scale.setScalar(size);
    o.receiveShadow = true;
    o.castShadow = size < 8;
    g.add(o);
    return o;
  }
  // The shared trail frames each of the two original locations as well.
  for (const [x, z] of [
    [-10.31, -3.81],
    [4.07, -4.85],
    [15.84, -3.22],
    [33.93, -2.39],
  ])
    plant(scene, 'bamboo', x, z, 4.23, 0.32);
  plant(scene, 'basalt', 20.6, -6.24, 5.75, 0.16);
  plant(scene, 'basalt', 27.79, -7.26, 5.86, -0.62);
  plant(scene, 'palm', -7.1, -5.93, 6.99, 0.42);
  const actors = [];
  function friend(parent, index, x, y, z, size, yaw = 0) {
    const data = castData[index],
      body = clone(data.scene),
      pivot = new T.Group();
    const box = new T.Box3().setFromObject(body, true),
      dim = box.getSize(V()),
      ctr = box.getCenter(V());
    body.position.sub(V(ctr.x, box.min.y, ctr.z));
    pivot.add(body);
    pivot.scale.setScalar(size / max(dim.x, dim.y, dim.z * 0.88));
    pivot.position.set(x, y, z);
    pivot.rotation.y = yaw;
    body.traverse((o) => {
      if (o.isMesh) {
        o.frustumCulled = false;
        o.castShadow = true;
      }
    });
    const mix = new T.AnimationMixer(body);
    if (data.animations.length) mix.clipAction(data.animations[0]).play();
    parent.add(pivot);
    actors.push({ pivot, mix, parent });
    return pivot;
  }
  const world = new T.Scene(),
    zones = [scene, scene],
    sun = new T.DirectionalLight(0xffedc5, 2.15),
    sky = new T.HemisphereLight(0xfff9de, 0xffddb3, 1.91);
  sun.position.set(-7, 14, 6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1536, 1536);
  sun.shadow.normalBias = 0.028;
  Object.assign(sun.shadow.camera, { left: -17, right: 17, bottom: -15, top: 15, far: 55 });
  world.add(sun, sky);
  world.background = new T.Color();
  world.fog = new T.FogExp2(0xd6f1df, 0.041);
  const sphere = new T.SphereGeometry(1, 12, 8);
  function oval(g, x, y, z, w, h, l, c, lit = false) {
    const m = new T.Mesh(sphere, lit ? new T.MeshBasicMaterial({ color: c }) : surface(c));
    g.add(m);
    m.position.set(x, y, z);
    m.scale.set(w, h, l);
    return m;
  }
  function pole(g, x, y, z, height, r = 0.067, color = 0x935128) {
    const o = new T.Mesh(new T.CylinderGeometry(r, r * 1.13, height, 10), surface(color));
    o.position.set(x, y, z);
    o.castShadow = true;
    g.add(o);
    return o;
  }
  function plane(g, x, y, z, w, h, m) {
    const o = new T.Mesh(new T.PlaneGeometry(w, h), m);
    o.position.set(x, y, z);
    o.rotation.x = -PI / 2;
    o.receiveShadow = true;
    g.add(o);
    return o;
  }
  function turf(g, x, z, w, h, col, tone, path) {
    const m = surface(0xffffff);
    m.map = groundMap(col, tone, path, 911 + g.id);
    return plane(g, x, 0, z, w, h, m);
  }
  const waters = [],
    clock = { value: 0 };
  function water(g, x, z, w, h, c) {
    const mat = new T.MeshBasicMaterial({ color: c });
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.clock = clock;
      shader.vertexShader =
        'varying vec2 stream;\n' +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\nstream=position.xy;',
        );
      shader.fragmentShader =
        'varying vec2 stream; uniform float clock;\n' +
        shader.fragmentShader.replace(
          '#include <color_fragment>',
          `#include <color_fragment>
    float w=sin(stream.x*3.+sin(stream.y*3.+clock)+clock*.8);
    float b=cos(stream.y*10.+w*2.+clock*3.)+sin(stream.x*5.+clock+w*2.);
    diffuseColor.rgb*=.94+.1*b+.082*w;
    diffuseColor.rgb+=smoothstep(1.57,2.,b)*vec3(.61,.49,.34);`,
        );
    };
    waters.push(plane(g, x, -0.068, z, w, h, mat));
  }
  function zone() {
    const g = new T.Group();
    zones.push(g);
    world.add(g);
    return [g, (...args) => make(g, ...args)];
  }
  const [valley, v] = zone(),
    [orchard, m] = zone(),
    [beach, b] = zone(),
    [night, n] = zone();
  const grass = ['#84b74c', '#38865631', '#edcb83'];
  turf(valley, -14, 0, 22, 32, ...grass);
  turf(valley, 14, 0, 22, 32, ...grass);
  water(valley, 0, 0, 6.12, 34, 0x14babe);
  for (let i = 0; i < 19; i++) {
    const x = (i - 9) * 1.44;
    if (abs(x) < 3.2) continue;
    v('Canes', x, 0, -6.6 + sin(i), 1.09 + 0.23 * sin(i * 19), i * 5);
    if (abs(x) > 2.1) v('Canes', x, 0, -3.7 - 0.4 * sin(i * 4), 0.8 + 0.18 * cos(i), i * 0.93);
    if (i % 2 === 0) v('Grove', x, 0, -9, 1.48, i);
  }
  for (let k of [-1, 1])
    for (let i = 0; i < 21; i++) {
      const z = -9 + i * 0.87;
      if (abs(z - 1.75) < 1.54) continue;
      v('Stone' + (i % 3), k * 3, 0.01, z, 0.6 + 0.13 * sin(i), 0);
      if (i % 2 === 1) v('Fern' + (i % 4), k * 3.36, 0, z, 0.73);
    }
  for (let side of [-1, 1]) {
    for (let i = 0; i < 4; i++)
      plant(
        valley,
        'bamboo',
        side * (4.65 + 3.07 * i),
        -2.83 - 0.68 * sin(6 * i),
        5.32 + 0.85 * cos(i * 2),
        0.38 * side,
      );
    for (let z of [1.32, 4.32]) plant(valley, 'bamboo', side * 12.24, z, 4.74, side * -0.87);
  }
  plant(valley, 'basalt', 0, -12.03, 7.34);
  const pipes = [0, 1, 2].map((i) => v('Pipe' + i, pipesX[i], 0, -0.73));
  pipes.forEach((o) => (o.material = palette.clone()));
  const cane = v('VineTree', -5.08, 0, 0.46);
  const vine = v('Vine', -3.37, 3.8, 0.5);
  const ziggy = friend(valley, 0, ...ziggyStart.toArray(), 1.28, -0.48);
  const leaf = climbingLeaf();
  const footholds = [ziggyStart];
  const perches = [];
  for (const { x, y, side } of caneGrips) {
    const perch = leaf.clone();
    perch.material = leaf.material.clone();
    perches.push(perch);
    perch.position.set(x, y, 0);
    perch.scale.x = side;
    perch.receiveShadow = perch.castShadow = true;
    cane.add(perch);
    footholds.push(
      cane.position
        .clone()
        .add(perch.position)
        .add(V(0.69 * side, -0.026, 0.16)),
    );
  }
  // The nectar flower sits at the base of the last leaf, clear of Ziggy’s feet.
  make(cane, 'Bloom0', 0.25, 2.78, 0.13, 0.67);
  let grip = 0;
  function climbCane(dt, step, entering, choosing) {
    perches.forEach((leaf, k) => leaf.material.emissive.setHex(choosing && k === step ? 0x97820c : 0));
    // Restore a saved grip immediately. Animate each new choice along its own arc.
    grip = entering ? step : min(step, grip + dt * 2.55);
    const from = Math.floor(grip),
      to = min(caneGrips.length, from + 1),
      u = grip - from;
    const hop = 4 * u * (1 - u);
    ziggy.position.lerpVectors(footholds[from], footholds[to], u);
    ziggy.position.y += 0.38 * hop;
    ziggy.position.z += 0.54 * hop;
    ziggy.rotation.y = (from % 2 ? 1 : -1) * 0.57 * cos(PI * u);
    vine.scale.y = 0.08 + (0.92 * grip) / caneGrips.length;
  }
  v('Bridge', 0, 0, 1.75);
  const boards = Array.from({ length: 15 }, (_, i) => {
    const x = (i - 7) * 0.42;
    return v('Board' + i, x, bridgeHeight(x) - 0.08, 1.75);
  });
  const hanger = new T.Group();
  valley.add(hanger);
  for (const x of [-0.82, 0.82]) pole(hanger, x, 2, 0.51, 2.61);
  const chimes = v('Chimes', 0, 3.27, 0.51),
    snails = [0, 1, 2].map((i) => v('Snail', 0, 0.4, 2.62, 0.73));
  const raft = v('Raft', 0, 0.11, -1),
    toto = friend(valley, 1, 5.38, 0, -0.62, 1.65, -0.31);
  const raftDrops = [0, 1, 2].map((i) => v('Chimes', 0, 1.64, -3, 0.64));
  let snailProgress = 0;
  const bankLeaf = v('Tuft', -6.43, 0, -0.34, 1.58);
  // Orchard, two mango trees frame the old basket lift.
  plane(orchard, 0, -0.052, 0, 120, 120, surface(0xa5b147));
  for (let i = -4; i <= 4; i++)
    oval(orchard, i * 5, -0.1, -12 + cos(i) * 1.5, 6, 3 + 1.42 * sin(i), 5, 0x588444);
  for (let side of [-1, 1]) plant(orchard, 'mango', side * 14.2, -0.31, 6.1, side * 0.4);
  turf(orchard, 0, 0, 32, 22, '#b7bc48', '#99802136', '#ffcd75');
  for (let i = 0; i < 6; i++) plant(orchard, 'mango', i * 5 - 12.35, -7.8 + sin(i), 6.36, i * 0.51);
  plant(orchard, 'mango', -0.51, -2.74, 6.77);
  plant(orchard, 'mango', -9.94, -2.71, 5.89, 0.43);
  plant(orchard, 'mango', 9, -3, 5.21, -0.5);
  for (let i = 0; i < 4; i++) m('Mango', 1.86 * i - 2.79, 3.66 + 0.15 * sin(2 * i), -0.25, 0.86);
  const pip = friend(orchard, 2, -7.56, 0, 1.44, 1.08, 1.06),
    kiki = friend(orchard, 3, 4.48, 2.2, -1.3, 1.09, -0.71);
  const basket = m('Basket', 3.52, 0.105, -0.89, 1.03);
  const ropes = [-1, 1].map((side) => pole(orchard, 3.52 + side * 0.96, 0, -0.89, 1, 0.037, 0xab7036));
  pole(orchard, 4.82, 2.33, -1.69, 4.66, 0.13);
  pole(orchard, 3.54, 4.55, -0.89, 3.12, 0.12).rotation.z = PI / 2;
  pole(orchard, 4.82, 4.54, -1.29, 1.06, 0.1).rotation.x = PI / 2;
  // Kiki's shelter sits on the far side of the lift post, above the slide.
  const nestBox = new T.Group();
  nestBox.position.set(5.21, 3.72, -1.62);
  orchard.add(nestBox);
  for (const [y, w, h, d, c] of [
    [0, 0.78, 0.89, 0.69, 0xc27b3c],
    [0.49, 0.95, 0.11, 0.93, 0x7d4222],
    [-0.45, 0.88, 0.09, 0.83, 0x98572c],
  ]) {
    const plank = new T.Mesh(new T.BoxGeometry(w, h, d), surface(c));
    plank.position.y = y;
    plank.castShadow = true;
    nestBox.add(plank);
  }
  oval(nestBox, 0, 0.05, 0.35, 0.23, 0.23, 0.013, 0x412014);
  // Both playable tracks descend the same distance. The rails and the
  // rolling fruit use the same height and depth for each choice.
  const tracks = [
    { z: -0.47, y: 0.97 },
    { z: -1.73, y: 1.49 },
  ];
  for (const { z, y } of tracks) {
    m('Slide', 5.37, y, z);
    for (let i = 0; i < 5; i++) {
      const h = y - i * 0.218 - 0.07;
      pole(orchard, 5.37 + 0.61 * i, h / 2, z, h, 0.13);
    }
  }
  let rollProgress = 0;
  // Measure the imported fruit as it turns. Each sampled angle uses the
  // lowest vertex, including the uneven shoulder and the little leaf.
  const positions = models.Mango.geometry.attributes.position;
  const support = Array.from({ length: 180 }, (_, i) => {
    const angle = (i * PI) / 90,
      s = -sin(angle),
      c = -cos(angle);
    let bottom = 0;
    for (let k = 0; k < positions.count; k++)
      bottom = max(bottom, positions.getX(k) * s + positions.getY(k) * c);
    return bottom;
  });
  function mangoBase(obj) {
    const u = ((((obj.rotation.z * 90) / PI) % 180) + 180) % 180,
      k = Math.floor(u);
    return obj.scale.y * T.MathUtils.lerp(support[k], support[(k + 1) % 180], u - k);
  }
  const big = m('Mango', -6.56, 0.519, 1.38, 1.47),
    fruit = m('Mango', 0, 2.56, 1, 1.18),
    catcher = m('Basket', 0, 0.07, 0.8, 0.86);
  const markers = [-1, 0, 1].map((i) => oval(orchard, i * 1.87, 0.023, 0.8, 0.73, 0.026, 0.56, 0xfcdb77));
  const clues = clueSites.map(([x, z], i) => m('Stone' + i, x, 0, z, 0.61));
  const hiddenPeg = m('Peg', clueSites[2][0], 0.42, clueSites[2][1], 0.81);
  let pushes = 0;
  // Lagoon. Looking out to sea from the dunes.
  turf(beach, 0, 5.75, 40, 16, '#f3d69e', '#b692603b', null);
  water(beach, 0, -20, 94, 36, 0x2bcfd0);
  for (let i = 0; i < 65; i++)
    oval(
      beach,
      (i - 32) * 0.51,
      0.002,
      -2.26 + 0.08 * cos(i),
      0.61,
      0.038,
      0.2 + 0.119 * sin(i * 4),
      i % 2 ? 0xf7fff9 : 0xbffff0,
      true,
    );
  for (let x of [-10.74, 9.74]) plant(beach, 'palm', x, -1.71, 6.76, (0.23 * x) / 10);
  plant(beach, 'palm', -3.54, -3.16, 4.73, -0.52);
  plant(beach, 'basalt', 1.4, -15, 4.91, 0.23, -1.81);
  plant(beach, 'basalt', -11.5, -14, 5.76, -0.44, -2.75);
  for (let i = 0; i < 14; i++)
    oval(
      beach,
      7 * cos(i * 8) + 12 * sin(i),
      -0.19,
      -21 + i * 0.16,
      3.5,
      0.87 + 1.68 * sin(i) ** 2,
      1.95,
      0x338e88,
    );
  b('Jetty', 4.6, 0, -6.57);
  let crawl = 0;
  const hatchlings = [0, 1, 2].map((i) => friend(beach, 4, -8.48 + i * 0.72, 0.03, 3.82, 0.71, 2.76));
  const ramp = b('Log', -7.6, 0, 1.38, 0.42, PI / 2),
    stone = b('Stone1', -5.36, 0, -0.02, 0.79);
  const crab = friend(beach, 5, 1, 0, -1, 1.25, 0.18);
  const shells = [0, 1, 2].map((i) => b('Shell' + i, -0.78 + i * 1.8, 0.01, 0.74, 1.23));
  shells.forEach((o) => (o.material = palette.clone()));
  const conch = b('Conch', 6.69, 0, -0.56, 1.44);
  const arrow = new T.Mesh(new T.ConeGeometry(0.175, 0.37, 12), new T.MeshBasicMaterial({ color: 0xffed79 }));
  arrow.rotation.z = -PI / 2;
  arrow.position.set(0.91, 0.14, 0);
  conch.add(arrow);
  for (let i = 0; i < 12; i++)
    b('Shell' + (i % 3), 9.05 - i * 1.62, 0.03, 5.61 + 0.46 * cos(i * 5), 0.32 + 0.13 * cos(i), i);
  // Moonlit ridge. Fixed pools of light and a curved golden seam.
  plane(night, 0, -0.056, 0, 105, 105, surface(0x514871));
  turf(night, 0, 0, 36, 26, '#514871', '#9093ce28', '#9386ab');
  for (let i = 0; i < 21; i++) {
    const x = (i - 10) * 1.51;
    oval(night, x, 0.24, -7 + sin(i), 2.56, 3.84 + 3.41 * sin(i * 27) ** 2, 2.84, 0x403964);
    n('Crystal', x, 0, -3 + sin(i), 0.64 + 0.57 * sin(i * 0.86) ** 2, i);
  }
  for (let i = 0; i < 5; i++)
    plant(night, 'basalt', -12.5 + i * 6.22, -7.13, 6.28 + 1.05 * cos(i * 6), 0.4 * sin(i));
  for (let x of [-10.66, 9.94]) plant(night, 'basalt', x, -2.17, 3.65, 0.33);
  n('Cave', -5.62, 0.01, -4.02, 1.04);
  oval(night, -5.62, 1.42, -4.07, 3.12, 3.2, 0.95, 0x241e48, true);
  const moon = oval(night, -5.64, 2.02, -2.98, 1.84, 1.84, 0.145, 0xffda84, true);
  const shadow = document.createElement('canvas');
  shadow.width = shadow.height = 512;
  const print = new T.CanvasTexture(shadow);
  print.colorSpace = T.SRGBColorSpace;
  const silhouette = plane(
    night,
    -5.64,
    2.02,
    -2.801,
    3.27,
    3.27,
    new T.MeshBasicMaterial({ map: print, transparent: true }),
  );
  silhouette.rotation.x = 0;
  const lulu = friend(night, 6, -4.16, 1.1, 0.11, 1.49, 0.45);
  const lights = lightSites.map(([x, z]) => {
    const o = oval(night, x, 0.008, z, 0.66, 0.012, 0.66, 0xffd75c, true);
    n('Crystal', x - 0.78, 0, z - 0.61, 0.52);
    return o;
  });
  const fire = friend(night, 7, -2, 1.2, 3, 0.62);
  const flight = V();
  const dots = Array.from({ length: 59 }, (_, i) =>
    oval(night, 0, 0, 0, 0.042, 0.042, 0.042, 0xffdf70, true),
  );
  for (let i = 0; i < 7; i++) n('Crystal', 7.78 + 1.22 * cos(i * 0.52), 0, -1.02 - sin(i * 0.52), 1.17, i);
  for (let [g, put] of [
    [valley, v],
    [orchard, m],
    [beach, b],
    [night, n],
  ]) {
    for (let i = 0; i < 37; i++) {
      const x = (i - 18) * 0.69,
        z = i % 2 === 0 ? -2.51 : 6.15;
      if (g === valley && abs(x) < 3) continue;
      if (g === beach && abs(x) < 8.81) continue;
      if (g === night && abs(x + 5.6) < 3) continue;
      put(
        'Fern' + (i % 4),
        x,
        0,
        z + 0.46 * sin(i),
        0.48 + (z < 0 ? 0.62 : 0.22) * cos(i * 7) ** 2,
        i * 0.25,
      );
    }
    for (const s of [-1, 1])
      for (let j = 0; j < 7; j++)
        put(g === night ? 'Crystal' : 'Fern' + (j % 4), s * 11.15, 0, j - 0.91, 1.42, j);
  }
  const rewards = new T.Group();
  scene.add(rewards);
  const windStand = new T.Group(),
    fruitStand = new T.Group();
  rewards.add(windStand, fruitStand);
  for (const x of [-3.01, -1.65]) pole(windStand, x, 1.075, -1.41, 2.15);
  for (let i = 0; i < 5; i++) {
    const h = 0.67 - 0.218 * i * 0.63;
    pole(fruitStand, -3.46 + i * 0.61 * 0.63, h / 2, -0.49, h, 0.064);
  }
  const wind = make(rewards, 'Chimes', -2.33, 2.13, -1.41, 0.83),
    seed = make(rewards, 'Slide', -3.46, 0.7, -0.49, 0.63),
    sea = make(rewards, 'Conch', 3.73, 0, 1.79, 1.19),
    lantern = make(rewards, 'Crystal', -1.64, 0, -1.64, 0.49);
  const beds = [0, 1, 2].map((i) => {
    const x = 3.57 + i * 0.86;
    oval(rewards, x, 0.02, 3.83, 0.41, 0.094, 0.36, 0x974e29);
    return [0, 1].map((k) => make(rewards, 'Bloom' + k, x, 0.33, 3.83, 1.5));
  });
  const butterfly = friend(rewards, 8, 4, 1, 3.35, 0.87);
  const blossom = Array.from({ length: 27 }, (_, i) =>
    make(
      rewards,
      'Bloom' + (i % 2),
      4.1 * cos(i * 2.4),
      0.2,
      -1.38 + 3.26 * sin(i * 2.4),
      0.68 + (i % 4) * 0.18,
    ),
  );
  // Two small banks of flowers flank the nest, leaving the path clear.
  const keepsakes = animals.map((_, i) => {
    const side = i % 2 ? 1 : -1,
      n = Math.floor(i / 2);
    const x = side * (1.09 + 0.37 * (n % 3)),
      z = -0.95 + 0.46 * Math.floor(n / 3) + 0.09 * (n % 3);
    const flower = make(scene, 'Bloom' + ((n + i) % 2), x, 0.2, z, 0.84 + 0.13 * (n % 3));
    flower.visible = false;
    return flower;
  });
  const homeBand = [0, 2, 5, 6].map((id, i) =>
    friend(rewards, id, [-3.11, -1.89, 2.07, 3.36][i], i === 3 ? 1.08 : 0, 0.46, [0.83, 0.91, 0.87, 1.05][i]),
  );
  const tokens = discoveries.map((list, j) =>
    list.map(([name, x, z], i) => {
      const obj = make(zones[j], 'Feather', x, 0.36, z, 0.34);
      obj.material = palette.clone();
      obj.material.emissive.setHex([0x148527, 0x43238f, 0xcf5e14][Math.floor(i / 3)]);
      return obj;
    }),
  );

  const posts = exits.map((list, j) =>
    list.map(([x, z, dest, dir]) => {
      const g = new T.Group();
      g.position.set(x, 0, z - 0.38);
      zones[j].add(g);
      const stick = new T.Mesh(new T.CylinderGeometry(0.074, 0.103, 1.63, 9), surface(0x8f4823));
      stick.position.y = 0.78;
      stick.castShadow = true;
      g.add(stick);
      const shape = new T.Shape();
      shape.moveTo(-0.62, -0.31);
      shape.lineTo(0.31, -0.31);
      shape.lineTo(0.69, 0);
      shape.lineTo(0.31, 0.31);
      shape.lineTo(-0.62, 0.31);
      const board = new T.Mesh(
        new T.ExtrudeGeometry(shape, {
          depth: 0.1,
          bevelThickness: 0.03,
          bevelSize: 0.046,
          bevelSegments: 2,
        }),
        surface(0xd78d39),
      );
      board.position.set(0, 1.31, 0.064);
      board.rotation.y = dir === 1 ? 0 : PI;
      board.castShadow = true;
      g.add(board);
      const icon = document.createElement('canvas');
      icon.width = icon.height = 128;
      const pen = icon.getContext('2d');
      pen.font = '92px sans-serif';
      pen.textAlign = 'center';
      pen.textBaseline = 'middle';
      pen.fillText(icons[dest], 64, 67);
      const tx = new T.CanvasTexture(icon);
      tx.colorSpace = T.SRGBColorSpace;
      const badge = plane(
        g,
        dir * -0.13,
        1.31,
        0.209,
        0.636,
        0.636,
        new T.MeshBasicMaterial({ map: tx, transparent: true }),
      );
      badge.rotation.x = 0;
      return g;
    }),
  );
  const guideGlow = new T.Mesh(
    new T.RingGeometry(0.48, 0.55, 48).rotateX(-PI / 2),
    new T.MeshBasicMaterial({ color: 0xffee69, side: T.DoubleSide, transparent: true, opacity: 0.91 }),
  );
  let last = -1,
    shadowKey = '',
    lastLight = 0;
  function drawShape(index, match) {
    const c = shadow.getContext('2d');
    c.clearRect(0, 0, 512, 512);
    c.fillStyle = match ? '#7b4713' : '#392854';
    c.save();
    c.translate(256, 256);
    c.scale(0.84, 0.84);
    c.beginPath();
    if (index === 0) {
      c.moveTo(-38, -49);
      c.quadraticCurveTo(-160, -180, -244, -61);
      c.quadraticCurveTo(-160, -80, -172, 37);
      c.quadraticCurveTo(-109, 0, -77, 81);
      c.lineTo(0, 119);
      c.lineTo(77, 81);
      c.quadraticCurveTo(109, 0, 172, 37);
      c.quadraticCurveTo(160, -80, 244, -61);
      c.quadraticCurveTo(160, -180, 38, -49);
      c.lineTo(34, -111);
      c.lineTo(0, -86);
      c.lineTo(-34, -111);
    } else if (index === 1) {
      c.moveTo(-176, 168);
      c.quadraticCurveTo(-206, -102, 171, -183);
      c.quadraticCurveTo(211, 113, -176, 168);
    } else {
      c.ellipse(0, 43, 122, 108, 0, 0, PI * 2);
      c.moveTo(155, -75);
      c.arc(70, -75, 85, 0, PI * 2);
      c.moveTo(123, -110);
      c.quadraticCurveTo(232, -110, 221, -16);
      c.lineTo(126, -38);
      c.moveTo(-62, 5);
      c.quadraticCurveTo(-184, -91, -190, 0);
      c.lineTo(-104, 52);
    }
    c.fill();
    c.restore();
    print.needsUpdate = true;
  }
  function tick(dt, t, S, a, focus, active) {
    const j = S.zone,
      away = j >= 2,
      q = S.progress;
    const entering = last !== j;
    if (entering) {
      const parent = away ? world : scene;
      parent.add(hero, shade, guideGlow);
      for (let i = 2; i <= 5; i++) zones[i].visible = i === j;
      last = j;
    }
    const inPlay = active && !away;
    rewards.visible = inPlay;
    keepsakes.forEach((o, i) => {
      o.visible = j === 0 && S.stamps.includes(i);
      if (o.visible) o.rotation.z = 0.12 * sin(t * 2 + i);
    });
    posts.forEach((list, i) => list.forEach((g) => (g.visible = active && j === i)));
    windStand.visible = wind.visible = q[2] >= 4;
    fruitStand.visible = seed.visible = q[3] >= 4;
    sea.visible = q[4] >= 4;
    lantern.visible = q[5] >= 4;
    blossom.forEach((o, i) => {
      o.visible = S.final >= 3;
      o.position.y = 0.21 + 0.05 * sin(t * 3 + i);
    });
    homeBand.forEach((o, i) => {
      o.visible = S.final >= 2;
      o.rotation.y = S.quiet === 0 ? PI : 0;
      o.position.y =
        (i === 3 ? 1.18 : 0) + (S.final === 2 || a.reprise || i === 3 ? 0.11 * max(0, sin(t * 4 + i)) : 0);
    });
    beds.forEach((pair, i) =>
      pair.forEach((o, k) => {
        o.visible = S.garden[i] === k + 1;
        o.rotation.z = 0.19 * sin(t * 2 + i);
      }),
    );
    butterfly.visible = S.garden.some(Boolean);
    butterfly.position.set(4.3 + 0.78 * sin(t * 1.63), 1.14 + 0.21 * cos(t * 3), 3.68 + 0.51 * cos(t));
    tokens.forEach((list, k) =>
      list.forEach((o, i) => {
        o.visible = active && !a.shot && !a.busy && j === k && !S.found.includes(k * 9 + i);
        if (o.visible) {
          o.position.y = 0.39 + (j === 2 ? bridgeHeight(o.position.x) : 0) + 0.1 * sin(t * 2 + i);
          o.rotation.y = t * 1.3 + i;
        }
      }),
    );
    guideGlow.visible = !!focus && active && !a.busy && !a.shot;
    if (guideGlow.visible) {
      guideGlow.position.set(focus.x, 0.068 + (j === 2 ? bridgeHeight(focus.x) : 0), focus.z);
      guideGlow.scale.setScalar(1 + 0.13 * sin(4 * t));
    }
    for (const { mix, parent } of actors)
      if (parent.visible && (parent !== rewards || inPlay)) mix.update(dt);
    if (!away) return;
    clock.value = t;
    world.background.set([0, 0, 0xacdfcf, 0xffdfac, 0x81d6f1, 0x231949][j]);
    world.fog.color.copy(world.background);
    world.fog.density = j === 4 ? 0.025 : j === 3 ? 0.027 : 0.038;
    sun.color.set(j === 5 ? 0x989dff : j === 3 ? 0xffcf88 : 0xffebbd);
    sky.color.set(j === 5 ? 0xb3baff : 0xfff2df);
    sky.groundColor.set(j === 5 ? 0xb997e4 : 0xffe3c1);
    sky.intensity = j === 5 ? 1.25 : 1.91;
    if (j === 2) {
      pipes.forEach((o, i) => {
        o.material.emissive.setHex(S.pipes.includes(i) ? 0x795c00 : 0);
        o.rotation.z = a.flash === i ? 0.11 * sin(t * 24) : 0;
      });
      climbCane(dt, min(caneGrips.length, max(0, S.vine)), entering, a.climbing);
      boards.forEach((o, i) => (o.visible = i < 4 || i >= 12 || i < 4 + S.boards * 2));
      bankLeaf.visible = q[2] === 0;
      if (q[2] === 4 || (entering && q[2] === 3)) snailProgress = 1;
      else if (q[2] === 3) snailProgress = min(1, snailProgress + dt * 0.087);
      snails.forEach((o, i) => {
        const x = q[2] < 3 ? -4.28 - 0.6 * i : 4.81 - 0.6 * i - 9.09 * (1 - snailProgress);
        o.position.set(x, bridgeHeight(x) + 0.01, 2.59);
      });
      hanger.visible = chimes.visible = q[2] === 4;
      chimes.rotation.x = 0.13 * sin(t * 3);
      const ride = a.mode === 'raft';
      raft.visible = ride || q[2] >= 3;
      raft.position.set(ride ? laneX(a.lane, true) : 1.76, raftY(t), ride ? 4.95 : 4.58);
      if (ride) toto.position.set(raft.position.x, raft.position.y + 0.16, raft.position.z + 0.52);
      else toto.position.set(5.38, 0, -0.62);
      raftDrops.forEach((o, i) => {
        o.visible = ride && i === a.round;
        o.position.set(laneX(a.way, true), 1.67, 1.1 + a.fall * 3.24);
      });
    }
    if (j === 3) {
      pushes = entering ? S.nudges : min(S.nudges, pushes + dt * 2.75);
      big.position.x = mangoX(pushes);
      big.rotation.z = (-pushes * PI) / 2;
      big.position.y = mangoBase(big);
      big.visible = q[3] < 2;
      pip.position.x = big.position.x - 0.88;
      const catching = a.mode === 'catch',
        rolling = a.mode === 'roll';
      markers.forEach((o, i) => {
        o.visible = catching;
        o.material.color.set(i === a.way + 1 ? 0xffad13 : 0xe9c096);
      });
      fruit.visible = catching || rolling;
      catcher.position.x = catching ? laneX(a.lane, false) : 0;
      if (catching) {
        fruit.position.set(laneX(a.way, false), 3.56 - 3 * a.fall * a.fall, 0.8);
        fruit.rotation.z = -t * 5;
      }
      if (rolling) {
        const track = tracks[a.way > 0 ? 1 : 0];
        rollProgress = a.fall * a.fall;
        fruit.rotation.z = -rollProgress * 6.5;
        const segment = rollProgress * 4;
        const drops = Math.floor(segment) + T.MathUtils.smoothstep(segment % 1, 0.52, 0.97);
        const floor = track.y - drops * 0.218 + 0.08;
        const radius = mangoBase(fruit);
        fruit.position.set(5.37 + 2.44 * rollProgress, floor + radius, track.z);
      }
      const lift = q[3] >= 3 ? 1 : a.mode === 'lift' ? a.fall : 0,
        descent = min(1, lift / 0.69);
      basket.position.y = 2.1 - 2.03 * descent;
      for (const rope of ropes) {
        const bottom = basket.position.y + 0.61;
        rope.scale.y = 4.55 - bottom;
        rope.position.y = (4.55 + bottom) * 0.5;
      }
      const out = max(0, (lift - 0.69) / 0.31);
      kiki.position.set(
        3.52 - out * 1.56,
        basket.position.y * (1 - out) + 1.18 * sin(PI * out),
        -0.89 + out * 0.07,
      );
      hiddenPeg.visible = S.clues <= 2;
      clues.forEach((o, i) => (o.visible = i >= S.clues));
    }
    if (j === 4) {
      ramp.rotation.y = S.path[0] ? 0 : PI / 2;
      stone.position.x = S.path[1] ? -4.12 : -5.36;
      crawl = entering ? S.turtle : min(S.turtle, crawl + dt * 1.36);
      hatchlings.forEach((o, i) => {
        const walking = crawl < S.turtle,
          swimming = crawl > 2.93;
        const x = trailX(crawl) + 0.69 * (i - 1),
          z = trailZ(crawl) + 0.12 * sin(5 * i);
        const rise = i === 1 && S.path[0] ? 0.25 * T.MathUtils.smoothstep(1.2 - abs(z - 1.38), 0, 0.64) : 0;
        o.position.set(x, swimming ? -0.068 + 0.032 * sin(4 * t + i) : 0.006 + rise, z);
        o.rotation.y = PI - 0.21 + (walking ? 0.11 * sin(13 * t + i) : 0);
      });
      crab.rotation.y = 0.18 + 0.13 * sin(t * 4);
      shells.forEach((o, i) => {
        o.material.emissive.setHex(a.flash === i ? 0xde8428 : 0);
        o.scale.y = a.flash === i ? 2.38 : 1.23;
      });
      conch.rotation.y = shellAngle(S.conch);
      arrow.visible = q[4] === 3;
    }
    if (j === 5) {
      const key = S.shadow + ':' + S.shapes;
      if (key !== shadowKey) {
        drawShape(S.shadow, S.shapes === 3);
        shadowKey = key;
      }
      lulu.position.y = 1.32 + 0.26 * sin(t * 2.6);
      moon.material.color.set(S.shapes === 3 ? 0xfff6bc : 0xffda84);
      lights.forEach((o, i) => o.material.color.set(i < S.light ? 0xffcf49 : 0x775eb4));
      const l = lights[min(3, S.light)].position;
      flight.set(l.x + 0.59 + 0.16 * cos(t), 1.45 + 0.18 * sin(3 * t), l.z - 0.42);
      fire.position.lerp(flight, entering ? 1 : 1 - Math.exp(-dt * 5));
      dots.forEach((o, i) => {
        const u = i / 59;
        o.position.set(
          -10 + 19 * u,
          0.51 + 1.36 * (0.5 + 0.5 * sin(t * 0.85 + i * 11)) + 0.65 * sin(i * 0.2),
          1.57 + 2.07 * cos(i * 0.74 + t * 0.21),
        );
        o.scale.setScalar(0.028 + 0.024 * (0.5 + 0.5 * sin(t * 2 + (S.light >= 4 ? 0 : i))));
      });
    }
  }
  return {
    world,
    tick,
    get turtleStep() {
      return last === 4 ? crawl : null;
    },
  };
}
export const bridgeHeight = (x) => max(0, 0.35 * (1 - (x / 3.12) ** 2));
