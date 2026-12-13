import { dialogue, lettering, icon } from './storybook/labels.js';
import { animals, companion } from './wildlife.js';
import { islandReady, bridgeHeight } from './islandView.js';
import { adventure } from './adventure.js';
let island;
const previewKey = 'dodo-forest-map-visit-v1';
import { buildFalls, fallsReady, splashAt, diveEnd } from './falls.js';
import { f, saveBank, resumeBank, target, byWater, leap, crossing, directions } from './crossing.js';
import { bookFrame } from './friends.js';
import { meetToto, totoReady } from './toto.js';
import { family, chickReady } from './chicks.js';
import * as T from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { RiggedDodo } from '../src/rigged.js';
import bird from '../src/hd/models/dodo.glb';
import kit from './glade.glb';
import pickupKit from '../blender/pickups/pickups.glb';
const $ = (id) => document.getElementById(id),
  show = (id, on) => ($(id).hidden = !on);
const { sin, cos, min, max, atan2, PI, hypot, abs } = Math,
  V = (...args) => new T.Vector3(...args),
  clamp = (x, a, b) => max(a, min(b, x));
let seed = 913;
const rand = () => (seed = Math.imul(48271, seed) >>> 0) / 4294967296,
  r = (a, b) => a + (b - a) * rand(),
  pick = (a) => a[Math.floor(rand() * a.length)];
const scene = new T.Scene(),
  cam = new T.PerspectiveCamera(43, 1, 0.05, 100),
  renderer = new T.WebGLRenderer({
    canvas: $('world'),
    antialias: true,
    powerPreference: 'high-performance',
  });
function resize() {
  cam.aspect = innerWidth / innerHeight;
  cam.fov = cam.aspect < 1 ? min(68, 43 / cam.aspect ** 0.58) : 43;
  cam.updateProjectionMatrix();
  renderer.setPixelRatio(min(1.75, devicePixelRatio, 1800 / innerWidth));
  renderer.setSize(innerWidth, innerHeight);
}
onresize = resize;
resize();
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFShadowMap;
const sun = new T.DirectionalLight(0xffe4ac, 2.05),
  sky = new T.HemisphereLight(0xfff4de, 0xffdddb, 1.87);
sun.position.set(-8, 16, 7);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -17, right: 17, top: 14, bottom: -14, near: 0.5, far: 49 });
sun.shadow.normalBias = 0.035;
sun.shadow.bias = -0.00032;
sun.shadow.radius = 3;
scene.add(sun, sun.target, sky);
scene.background = new T.Color(0x94ddec);
scene.fog = new T.FogExp2(0xb9e7df, 0.043);
const fill = new T.DirectionalLight(0xfff2db, 0.8);
fill.position.set(0, 3, 6);
scene.add(fill);
const d = new RiggedDodo(null, bird, { wing: 0.45, tint: new T.Color(0xfff8ea) });
scene.add(d.root);
const pickupsReady = new GLTFLoader().parseAsync(
  pickupKit.buffer.slice(pickupKit.byteOffset, pickupKit.byteOffset + pickupKit.byteLength),
  '',
);
let kitScene;
const load = new GLTFLoader()
  .parseAsync(kit.buffer.slice(kit.byteOffset, kit.byteOffset + kit.byteLength), '')
  .then((asset) => {
    kitScene = asset.scene;
  });
const palette = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
const models = {};
function make(name, x, z, s = 1, a = 0, y = 0) {
  const m = models[name].clone();
  m.position.set(x, y, z);
  m.scale.setScalar(s);
  m.rotation.y = a;
  scene.add(m);
  return m;
}
function canvasMap(n, draw) {
  const c = document.createElement('canvas');
  c.width = c.height = n;
  draw(c.getContext('2d'), n);
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  return map;
}
const soft = canvasMap(128, (c, n) => {
  let g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'white');
  g.addColorStop(0.55, '#ffffff8a');
  g.addColorStop(1, '#ffffff00');
  c.fillStyle = g;
  c.fillRect(0, 0, n, n);
});
const blobGeo = new T.PlaneGeometry(1, 1).rotateX(-PI / 2);
function blob(x, z, w, h, opacity = 0.4) {
  const m = new T.Mesh(
    blobGeo,
    new T.MeshBasicMaterial({ map: soft, color: 0x4e2514, transparent: true, depthWrite: false, opacity }),
  );
  m.position.set(x, 0.013, z);
  m.scale.set(w, 1, h);
  scene.add(m);
  return m;
}
const shade = blob(0, 0, 1.24, 0.84);
function ground() {
  const map = canvasMap(3072, (c, n) => {
    c.fillStyle = '#8bb44d';
    c.fillRect(0, 0, n, n);
    c.translate(n / 3, n / 2);
    c.scale(n / 60, n / 40);
    function dab(x, z, w, h, col, theta = 0) {
      c.fillStyle = col;
      c.beginPath();
      c.ellipse(x, z, w, h, theta, 0, PI * 2);
      c.fill();
    }
    // Lay down broad washes, then short strokes over the footpath.
    for (let i = 0; i < 18000; i++)
      dab(
        r(-19, 19),
        r(-14, 13),
        r(0.1, 0.68),
        r(0.05, 0.32),
        pick(['#23804d26', '#f9e75728', '#dcda5a38', '#1e99862a']),
        r(-1, 1),
      );
    const path = (x) => 1.6 + 0.59 * sin(x * 0.73) + 0.22 * cos(x * 1.38);
    for (let j = 0; j < 4; j++) {
      for (let i = 0; i < 3200; i++) {
        const x = r(-9.7, 10),
          t = rand(),
          s = 1 - j * 0.112;
        let z = path(x) + r(-1, 1) * s;
        if (t < 0.24)
          dab(
            x * 0.22,
            r(-1.2, 3.4),
            s * r(0.5, 1.45),
            s * r(0.45, 1.5),
            ['#c2c764', '#d9cc7d', '#edce85', '#f6d898'][j],
          );
        else dab(x, z, s * r(0.3, 0.91), s * r(0.3, 0.88), ['#c2c764', '#d9cc7d', '#edce85', '#f6d898'][j]);
      }
    }
    for (let i = 0; i < 3600; i++) {
      const x = r(-10.4, 10.7),
        z = path(x) + r(-1.64, 1.64);
      dab(
        x,
        z,
        r(0.02, 0.21),
        r(0.012, 0.076),
        pick(['#aa6d3224', '#fff3be52', '#ffecb963']),
        r(-0.27, 0.27),
      );
    }
    for (let i = 0; i < 240; i++)
      dab(r(-12, 12), r(-2, 6), r(0.42, 1.7), r(0.22, 0.54), '#52683c10', r(-0.8, 0.8));
    // Continue the footpath east without changing the glade's plant seed.
    const seedBefore = seed;
    for (let i = 0; i < 8900; i++)
      dab(
        r(11, 39),
        r(-9, 10),
        r(0.11, 0.68),
        r(0.05, 0.34),
        pick(['#20754f31', '#fbea6339', '#cbeb3c22', '#3c88612b']),
        r(-1, 1),
      );
    for (let i = 0; i < 5000; i++) {
      let x = r(9.6, 32.3),
        z = 2.4 + 0.34 * sin(x * 1.04),
        w = r(0.2, 1);
      if (x > 17) {
        x = r(17.7, 30.2);
        z = r(-2.6, 3.6);
      }
      if (x > 29) {
        x = r(28.9, 32.1);
        z = r(-0.54, 3.44);
      }
      dab(x, z + r(-1, 1), w, 0.71 * w, '#dacc85aa');
    }
    for (let i = 0; i < 3800; i++) {
      let x = r(10.3, 32.3),
        z = 2.4 + 0.34 * sin(x * 1.04);
      if (x > 17.7) z = r(-1.31, 3.5);
      dab(x, z + r(-0.76, 0.76), r(0.1, 0.54), r(0.08, 0.68), pick(['#fbe3a6', '#f4d597', '#efce8b']));
    }
    for (let i = 0; i < 1700; i++)
      dab(r(11, 33), r(-2, 4), r(0.03, 0.19), r(0.02, 0.07), pick(['#90440e2b', '#faffd85a']));
    seed = seedBefore;
  });
  map.anisotropy = 8;
  const mesh = new T.Mesh(
    new T.PlaneGeometry(60, 40).rotateX(-PI / 2).translate(10, 0, 0),
    new T.MeshLambertMaterial({ map }),
  );
  mesh.receiveShadow = true;
  scene.add(mesh);
}
let chicks, bells, toto, fruit, patch, reed, feather, flowers, secret, tree, particles;

// The jaw pivot sits behind the hooked tip. Measure forward in the rig's
// rest axes, then follow the live bone through turns, nods, hops and pecks.
const gripOffset = V();
function carry(obj, x, y, z) {
  const jaw = d.bones?.jaw;
  if (jaw) {
    obj.position.set(0, -0.04, 0.253).applyQuaternion(jaw.worldInv);
    jaw.bone.localToWorld(obj.position);
    jaw.bone.getWorldQuaternion(obj.quaternion).multiply(jaw.worldInv);
  } else {
    d.root.localToWorld(obj.position.set(0, 0.78, 0.54));
    obj.quaternion.copy(d.root.quaternion);
  }
  obj.position.add(gripOffset.set(x, y, z).applyQuaternion(obj.quaternion));
}
let animateFalls;
function scenery(assets, pickups) {
  kitScene.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = o.receiveShadow = true;
      o.material = palette;
      models[o.name] = o;
    }
  });
  // Use the shared pickup collection in every region, including the nest and field-book tokens.
  pickups.scene.traverse((o) => {
    if (!o.isMesh) return;
    const map = o.material.map;
    if (map) map.anisotropy = 4;
    o.material = map ? new T.MeshLambertMaterial({ map, side: T.DoubleSide }) : palette;
    o.castShadow = o.receiveShadow = true;
    o.position.set(0, 0, 0);
    models[o.name] = o;
  });
  ground();
  // Distant ridges conceal the square edge of the playable ground.
  const ridge = new T.SphereGeometry(1, 14, 9);
  for (let i = 0; i < 28; i++) {
    const a = (i * PI) / 14,
      m = new T.Mesh(ridge, new T.MeshLambertMaterial({ color: [0x508663, 0x257173, 0x80a85c][i % 3] }));
    m.position.set(21 * sin(a), -1, 21 * cos(a));
    if (m.position.x > 11) m.position.x += 22;
    m.scale.set(6, 4.9 + sin(i * 2.54) * 2.8, 5);
    scene.add(m);
  }
  make('SingingTree', 0, -5.3);
  make('Nest', 0, -1.78);
  patch = make('Patch', 0, -1.78);
  blob(0, -1.78, 3.6, 2.6, 0.7);
  chicks = family(scene);
  flowers = [0, 1].map((i) => make('Bloom' + i, 0, -0.72, 1.07, 0, 0.49));
  tree = make('BananaTree', -8, -0.65, 1.12);
  const stalk = new T.Mesh(
    new T.TubeGeometry(
      new T.CatmullRomCurve3([
        V(-0.22, 2.46, 0.02),
        V(0.08, 2.42, 0.22),
        V(0.22, 2.19, 0.4),
        V(0.224, 1.9, 0.45),
      ]),
      12,
      0.058,
      8,
      false,
    ),
    new T.MeshLambertMaterial({ color: 0x81902d }),
  );
  tree.add(stalk);
  make('Log', -4.25, 1.5);
  blob(-4.25, 1.5, 1.4, 5);
  fruit = make('Fruit', -7.75, -0.15, 1.32, -0.27, 1.26);
  toto = meetToto(scene);
  blob(8, -1.5, 2.6, 2.3);
  bells = [0, 1, 2].map((i) => {
    const x = 6 + 2 * i;
    blob(x, 1.5, 1.42, 1.17);
    return make('Bell' + i, x, 1.5);
  });
  reed = make('Reeds', 8, -0.01, 1.18);
  feather = make('Feather', 0, -1);
  secret = make('Bloom0', -10, 3, 0.95, 0, 0.46);
  // Frame the edges, keeping all three interactive spaces clear.
  for (let i = 0; i < 26; i++)
    make(i % 3 ? 'Grove' : 'Palm', r(-25, 25), r(-18, -9), r(1, 2.5), r(0, 6)).castShadow = false;
  for (let x = -18; x < 18; x += r(1.3, 2.8)) {
    if (abs(x) > 3.6) make(rand() < 0.6 ? 'Palm' : 'Grove', x, r(-7, -4.3), r(0.74, 1.36), r(0, 6));
  }
  for (const [x, z, s] of [
    [-5.1, -2.7, 0.95],
    [4, -2.9, 1.3],
    [-11.3, -1.5, 1.4],
    [11.8, -0.7, 1.3],
    [14, -1.7, 1.1],
    [-13.6, 4, 0.92],
  ])
    make('Palm', x, z, s, r(0, 6));
  for (let i = 0; i < 155; i++) {
    let x = r(-15, 15),
      z = r(-5.2, -3.02);
    if (i < 48) {
      x = pick([1, -1]) * r(11.85, 14);
      z = r(-3, 9);
    }
    if (i >= 48 && i < 90) {
      x = r(-14, 14);
      z = r(5.83, 7.15);
    }
    if (i >= 90 && i < 120) {
      z = r(-2.8, -1);
      if (abs(x) < 2.38 || abs(x - 8) < 1.9 || abs(x + 8) < 1.2) continue;
    }
    if (x > 11.2 && z > 0.02 && z < 5.6) continue;
    const s = z > 5.5 ? r(0.45, 0.91) : r(0.79, 1.58);
    make(rand() < 0.23 ? 'Stone' + pick([0, 1, 2]) : 'Fern' + pick([0, 1, 2, 3, 3]), x, z, s, r(-0.68, 0.68));
  }
  for (let i = 0; i < 170; i++) {
    let x = r(-12, 12),
      z = r(-3, 7);
    if (abs(z - 1.6 - 0.59 * sin(x * 0.73)) < 1.6 || (abs(x) < 1.8 && z < 3.6)) continue;
    make('Tuft', x, z, r(0.39, 1.16), r(0, 6));
  }
  for (let x = 15; x < 38; x += 1.45) {
    make('Grove', x, -10, r(1.2, 2.1), r(0, 6));
    if (x < 21 || x > 26) make('Palm', x, -5.3, r(0.85, 1.5), r(0, 6));
    if (x < 18.6 || x > 33) make('Fern' + pick([0, 1, 2, 3]), x, -1.3, 1.6, r(-0.6, 0.6));
  }
  for (let i = 0; i < 92; i++) {
    const x = r(13, 35),
      z = i < 42 ? r(6.3, 8) : r(-3.1, -2.23);
    if (z < 0 && x > 21.3 && x < 26.8) continue;
    make('Fern' + pick([0, 1, 2, 3, 3]), x, z, r(0.53, 1.16), r(-0.7, 0.7));
    make('Tuft', x, z * 0.84, r(0.6, 1.4));
  }
  for (let i = 0; i < 12; i++) make(i % 4 ? 'Fern1' : 'Palm', 34, r(-3, 6), r(1, 1.65));
  make('Palm', 17.2, -1.9, 1.16);
  make('Palm', 27.41, -3.25, 1.18);
  animateFalls = buildFalls(scene, assets, palette, make, blob, carry, models.Peg);
  // Group repeated plants in instanced draws.
  for (const key of Object.keys(models)) {
    if (!/^(Fern|Grove|Tuft|Palm|Stone)/.test(key)) continue;
    const all = scene.children.filter((o) => o.geometry === models[key].geometry);
    for (let lo = -30; lo < 40; lo += 10) {
      const group = all.filter((o) => o.position.x >= lo && o.position.x < lo + 10);
      if (!group.length) continue;
      const inst = new T.InstancedMesh(models[key].geometry, palette, group.length);
      group.forEach((o, i) => {
        o.updateMatrix();
        inst.setMatrixAt(i, o.matrix);
        scene.remove(o);
      });
      inst.receiveShadow = true;
      inst.castShadow = !/Tuft|Grove/.test(key);
      scene.add(inst);
    }
  }
  const geom = new T.BufferGeometry();
  geom.setAttribute('position', new T.BufferAttribute(new Float32Array(3 * 100), 3));
  particles = new T.Points(
    geom,
    new T.PointsMaterial({
      map: soft,
      size: 0.098,
      transparent: true,
      color: 0xffef91,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  );
  particles.frustumCulled = false;
  scene.add(particles);
}
const lines = LINES;
let ctx,
  master,
  playing,
  spoken,
  voiceEnd = 0,
  muted = false,
  game = 'title',
  elapsed = 0,
  now = 0,
  step = 0,
  seq = 0,
  hit = 0,
  patternTime = 0,
  glow = [0, 0, 0],
  sway = 0,
  joy = 0,
  theme = -1,
  hiddenFound = false;
const p = d.root.position,
  keys = new Set(),
  vStick = { x: 0, z: 0 },
  legacyKey = 'dodo-forest-ch1-preview-01',
  storyKey = 'dodo-forest-adventure-v1',
  visitKey = 'dodo-forest-falls-visit-v1';
let savedKey = storyKey,
  visit = null,
  warning = false;
let vy = 0,
  speed = 0,
  heading = 2.6,
  wait = 0,
  phase = 0,
  stuck = 0,
  near = 0,
  held = 0,
  story = [],
  nextAt = 0,
  afterSpeech = null,
  choice = 0,
  trail = 0;
let save = null,
  islandVisit = null;
try {
  save = JSON.parse(localStorage.getItem(storyKey) ?? localStorage.getItem(legacyKey));
  visit = JSON.parse(localStorage.getItem(visitKey));
  islandVisit = JSON.parse(localStorage.getItem(previewKey));
} catch {}
function checkpoint() {
  try {
    localStorage.setItem(
      savedKey,
      JSON.stringify({
        step,
        seq,
        theme,
        hiddenFound,
        ...saveBank(p),
        stamps: island?.S.stamps,
        island: step === 16 ? island?.dump() : undefined,
      }),
    );
  } catch {
    if (!warning) {
      hint('Progress cannot be saved in this window', 5);
      warning = true;
    }
  }
}
function soundOn() {
  if (!ctx) {
    ctx = new AudioContext();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.77;
    master.connect(ctx.destination);
    for (const row of lines) {
      const data = Uint8Array.from(atob(row.src.split(',')[1]), (c) => c.charCodeAt(0));
      ctx
        .decodeAudioData(data.buffer)
        .then((buf) => (row.buf = buf))
        .catch(() => {});
    }
  }
  ctx.resume();
}
function tone(f, delay = 0, len = 0.51, vol = 0.15) {
  if (!ctx) return;
  const t = ctx.currentTime + delay;
  for (const k of [1, 2.01]) {
    const osc = ctx.createOscillator(),
      gain = ctx.createGain();
    osc.frequency.value = f * k;
    osc.connect(gain);
    gain.connect(master);
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.exponentialRampToValueAtTime(vol / (k * k), t + 0.016);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + len);
    osc.start(t);
    osc.stop(t + len + 0.03);
  }
}
// A short filtered wind gust with soft raindrops, made entirely on the device.
let wind;
function squall() {
  const buffer = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate),
    samples = buffer.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = (rand() - 0.5) * sin((i * PI) / samples.length) ** 2;
  wind = ctx.createBufferSource();
  wind.buffer = buffer;
  const filter = ctx.createBiquadFilter(),
    g = ctx.createGain();
  filter.type = 'lowpass';
  filter.frequency.value = 1500;
  g.gain.value = 0.34;
  wind.connect(filter).connect(g).connect(master);
  wind.start();
}
function chord() {
  [392, 493.88, 587, 784].forEach((f, i) => tone(f, i * 0.107, 0.75, 0.14));
}
function hush() {
  if (playing) {
    try {
      playing.stop();
    } catch {}
    playing = null;
  }
  spoken = null;
  show('speech', false);
}
function say(i) {
  hush();
  const row = lines[i];
  spoken = i;
  voiceEnd = now + (row.buf?.duration || row.end - row.start);
  if (row.buf) {
    playing = ctx.createBufferSource();
    playing.buffer = row.buf;
    playing.connect(master);
    playing.start();
  }
  dialogue($('speech'), row);
  show('speech', true);
}
function dialog(order, fn, delay = 0.15) {
  game = 'film';
  elapsed = 0;
  story = [...order];
  nextAt = now + delay;
  afterSpeech = fn;
  hush();
  drawUI();
}
function skip() {
  if (game !== 'film') return;
  wind?.stop();
  hush();
  story = [];
  afterSpeech();
}
$('skip').onclick = skip;
$('mute').onclick = () => {
  muted = !muted;
  master.gain.value = muted ? 0 : 0.77;
  $('mute').setAttribute('aria-pressed', String(muted));
};
const patterns = [
    [0, 2],
    [1, 0, 2],
  ],
  notes = [392, 493.88, 587.33],
  colors = ['🔴', '🟡', '🔵'];
const tasks = [
  'Peck the banana plant',
  'Pick up the bananas',
  'Take breakfast to the chicks',
  'Meet Toto by the mushrooms',
  'Play the mushroom song',
  'Pick up the woven reeds',
  'Mend the gap in the nest',
  'Decorate the nest',
  'Follow the blue feather',
  'Explore the clearing',
];
const coarse = matchMedia('(pointer:coarse)').matches || navigator.maxTouchPoints > 0;
let touch = coarse,
  msg = '',
  until = 0;
function hint(t, sec = 2) {
  msg = t;
  until = now + sec;
}
function drawUI() {
  const play = game === 'play';
  for (const id of ['task', 'help']) show(id, play);
  show('touch', play && touch && !f.board);
  show('pipes', play && f.board);
  show('diveChoice', game === 'diveChoice');
  if (game === 'diveChoice') {
    $('little').classList.toggle('sel', !f.big);
    $('giant').classList.toggle('sel', f.big);
  }
  show('target', play && step !== 9);
  show('choice', game === 'choose');
  show('finish', game === 'end');
  show('title', game === 'title');
  show('skip', game === 'film');
  show('mute', game !== 'title');
  if (!play) show('target', false);
  if (game === 'choose') {
    $('red').classList.toggle('sel', choice === 0);
    $('white').classList.toggle('sel', choice === 1);
  }
}
function enter(s) {
  step = s;
  game = 'play';
  elapsed = 0;
  hit = 0;
  wait = 0;
  until = 0;
  stuck = 0;
  held = 0;
  drawUI();
  if (step === 4) {
    playPattern();
    patternTime += 1.7;
    hint('Copy the song to weave the reeds', 2.1);
  }
  if (step === 7) {
    p.set(-1.83, 0, -0.84);
    heading = 2.04;
    game = 'choose';
    drawUI();
  }
  if (step === 8) {
    trail = 0;
    hint('A feather! Where is it going?', 3);
  }
  checkpoint();
}
function playPattern() {
  patternTime = now + 0.5;
  hit = 0;
  phase = 0;
}
function bell(i) {
  glow[i] = now + 0.56;
  tone(notes[i], 0, 0.85, 0.24);
}
function copying() {
  return step === 4 && now < patternTime + patterns[seq].length * 0.77;
}
function celebrate() {
  joy = now + 1.42;
  d.startJoy();
  chord();
}
function setFlower(i) {
  if (game !== 'choose') return;
  theme = i;
  celebrate();
  enter(8);
}
$('red').onclick = () => setFlower(0);
$('white').onclick = () => setFlower(1);
function start() {
  if ($('start').disabled || game !== 'title') return;
  soundOn();
  island.S.stamps = [
    ...new Set(
      Array.isArray(save?.stamps) ? save.stamps.filter((i) => Number.isInteger(i) && animals[i]) : [],
    ),
  ];
  keys.clear();
  if (Number.isInteger(save?.step) && save.step > 0 && save.step <= 16) {
    theme = save.theme;
    seq = save.seq === 1 ? 1 : 0;
    hiddenFound = save.hiddenFound;
    p.set(save.step === 1 ? -7.4 : save.step === 4 || save.step === 5 ? 8 : 0, 0, 2.7);
    resumeBank(save.step, save, p);
    if (save.step === 16) island.restore(save.island);
    enter(save.step);
    return;
  }
  p.set(-1.52, 0, -0.42);
  heading = 2.51;
  squall();
  dialog(
    [0, 1, 2, 3, 4],
    () => {
      enter(0);
      hint('Someone has a rumbly tummy!', 2.4);
    },
    3.3,
  );
}
$('start').onclick = start;
$('islandVisit').onclick = () => {
  if (game !== 'title' || $('start').disabled) return;
  savedKey = previewKey;
  const previous = islandVisit;
  save = previous?.step === 16 ? previous : { step: 16, theme: 0, seq: 1, hiddenFound: false };
  start();
  island.update(true);
  island.atlas();
};
$('visit').onclick = () => {
  if (game !== 'title' || $('start').disabled) return;
  savedKey = visitKey;
  save = visit?.step >= 9 ? visit : { step: 9, theme: 0, seq: 1, hiddenFound: false };
  start();
  hint(step === 9 ? 'Whispering Falls   ·   Follow the feather' : 'Welcome back to the falls!', 3);
};
function replay() {
  try {
    // A blank new save takes precedence over a legacy chapter. Never wipe the original.
    localStorage.setItem(savedKey, '{}');
  } catch {}
  location.reload();
}
$('restart').onclick = replay;
$('explore').onclick = () => {
  enter(16);
  island.update(true);
  island.atlas();
};
const distance = (x, z) => hypot(p.x - x, p.z - z);
const trailPts = [
  [0.9, 0.22],
  [3.5, 1.82],
  [6.3, 3.75],
  [9.8, 4.6],
];
function goal() {
  if (step === 16 && island.enabled && island.aim) return island.aim;
  if (step >= 9) return target(step, p);
  switch (step) {
    case 0:
      return [-8, -0.65, 2.35];
    case 1:
      return [-7.47, 1.16, 1.08];
    case 2:
    case 6:
      return [0, -1.78, 1.48];
    case 3:
      return [8, -1.62, 1.86];
    case 4:
      return [6 + patterns[seq][hit] * 2, 1.5, 1.6];
    case 5:
      return [8, 0.01, 1.22];
    case 8:
      return [...trailPts[trail], 1.85];
    default:
      return [0, -1.78, 1.52];
  }
}
const ranges = [2.28, 1.55, 2.94, 2.65, 1.55, 1.8, 2.94, 0, 1.66];
function isNear() {
  if (step === 16 && island.enabled && island.focus)
    return distance(island.focus.x, island.focus.z) < island.focus.r;
  const [x, z] = goal();
  if (step >= 9) return distance(x, z) < [1.84, 1.12, 1.55, 2.24, 2.1, 1.67, 1.65, 2.5][step - 9];
  return distance(x, z) < ranges[step];
}
function turnPipe(i) {
  if (!f.board || now < wait) return;
  f.selected = i;
  wait = now + 0.17;
  f.turns[i] = (f.turns[i] + 1) % 4;
  tone(f.turns[i] ? 330 : 660, 0, 0.3);
  if (!f.turns.some(Boolean)) {
    f.board = false;
    if (f.replay) {
      f.replay = false;
      celebrate();
      drawUI();
      hint('Both bends joined!', 2);
    } else {
      heading = -1.85;
      f.restored = now;
      enter(13);
      game = 'flow';
      drawUI();
      chord();
      splashSound(2.8, 0.24);
    }
  } else checkpoint();
}
function closeBoard() {
  if (f.replay) f.turns = [0, 0];
  f.board = false;
  f.replay = false;
  drawUI();
  checkpoint();
}
$('leave').onclick = closeBoard;
for (const [i, id] of ['pipeA', 'pipeB'].entries()) $(id).onclick = () => turnPipe(i);
function splashSound(duration, volume) {
  const data = ctx.createBuffer(1, Math.floor(ctx.sampleRate * duration), ctx.sampleRate);
  const out = data.getChannelData(0);
  for (let i = 0; i < out.length; i++) out[i] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource(),
    filter = ctx.createBiquadFilter(),
    gain = ctx.createGain();
  src.buffer = data;
  filter.type = 'lowpass';
  filter.frequency.value = 1380;
  gain.gain.value = 0.001;
  gain.gain.linearRampToValueAtTime(volume, ctx.currentTime + 0.13);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
  src.connect(filter).connect(gain).connect(master);
  src.start();
}
function chooseDive(big) {
  if (game !== 'diveChoice') return;
  f.big = big;
  game = 'dive';
  elapsed = 0;
  f.dive = now;
  drawUI();
  tone(330);
  tone(494, 0.15);
  tone(660, 0.3);
  f.splashed = false;
}
$('little').onclick = () => chooseDive(false);
$('giant').onclick = () => chooseDive(true);
let brook;
function waterScene() {
  if (step >= 13 && ctx) {
    if (!brook) {
      const audio = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
      const samples = audio.getChannelData(0);
      for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
      const src = ctx.createBufferSource(),
        filter = ctx.createBiquadFilter();
      src.buffer = audio;
      src.loop = true;
      filter.frequency.value = 1200;
      brook = ctx.createGain();
      brook.gain.value = 0;
      src.connect(filter).connect(brook).connect(master);
      src.start();
    }
    brook.gain.setTargetAtTime(0.092 * clamp(1 - distance(24, -2.4) / 14, 0, 1), ctx.currentTime, 0.32);
  }
  if (f.dive && now - f.dive > diveEnd) f.dive = 0;

  if (game === 'flow' && elapsed > 3.2) {
    game = 'play';
    drawUI();
    hint('Bubbles is ready for his dive!', 3);
  }
  if (game === 'dive') {
    if (elapsed >= splashAt && !f.splashed) {
      splashSound(1.8, f.big ? 0.49 : 0.22);
      f.splashed = true;
    }
    if (elapsed > 3.85) {
      enter(step === 16 ? 16 : 14);
      celebrate();
      hint(
        f.big ? 'Bubbles   ·   Shall I do the small one now?' : 'Bubbles   ·   That was my little one!',
        3,
      );
    }
  }
}
function fallsAction() {
  if (f.flight) return;
  if (f.pad) {
    hop();
    return;
  }
  if (step === 9 && distance(18.96, 0.16) < 2.55) {
    heading = atan2(19.13 - p.x, 0.03 - p.z);
    enter(10);
    chord();
    hint('Bubbles   ·   Follow my dragonfly across!', 3);
    return;
  }
  if (step === 11 && distance(29.83, 2.32) < 1.55) {
    enter(12);
    celebrate();
    hint('This fits the wheel!', 2);
    return;
  }
  if ((step === 12 || step === 16) && distance(30.21, 0.12) < 2.24) {
    f.replay = step === 16;
    if (f.replay) f.turns = [1, 3];
    f.selected = 0;
    f.board = true;
    until = 0;
    release();
    drawUI();
    tone(440);
    return;
  }
  if ((step === 13 || step === 16) && distance(19.12, 0.07) < (step === 16 ? 2.1 : 2.53)) {
    heading = 2.18;
    game = 'diveChoice';
    f.dive = 0;
    f.big = false;
    drawUI();
    return;
  }
  if (step === 14 && distance(18.8, 3.89) < 1.67) {
    enter(15);
    celebrate();
    hint('The same stitch as our nest!', 2.75);
    return;
  }
  if (step === 15 && distance(2.6, -0.92) < 1.65) {
    enter(16);
    celebrate();
    tone(680, 0.82);
    tone(680, 1.12);
    tone(822, 1.61);
    game = 'end';
    drawUI();
    return;
  }
  if (step === 16 && distance(0, -1.78) < 2.6) {
    island.atlas();
    return;
  }
  tone(283, 0, 0.13);
}
function act() {
  if (game === 'diveChoice') {
    chooseDive(f.big);
    return;
  }
  if (f.board) {
    turnPipe(f.selected);
    return;
  }
  if (game === 'title') {
    if (document.activeElement === $('visit')) {
      $('visit').click();
      return;
    }
    start();
    return;
  }
  if (game === 'choose') {
    setFlower(choice);
    return;
  }
  if (game === 'end') {
    $('explore').click();
    return;
  }
  if (game !== 'play' || wait > now) return;
  wait = now + 0.28;
  d.startPeck();
  if (step === 16 && island.act()) return;
  if (!hiddenFound && distance(-10, 3) < 1.35) {
    hiddenFound = true;
    celebrate();
    hint('You found a wild hibiscus!', 3);
    checkpoint();
    return;
  }
  if (
    step === 4 ||
    (step >= 9 &&
      distance(8, 1.5) < 3 &&
      distance(6 + 2 * clamp(Math.round((p.x - 6) / 2), 0, 2), 1.5) < 1.57)
  ) {
    if (copying()) return;
    let i = clamp(Math.round((p.x - 6) / 2), 0, 2);
    if (distance(6 + 2 * i, 1.5) > 1.57) {
      hint('Stand beside a mushroom');
      return;
    }
    heading = atan2(6 + 2 * i - p.x, 1.5 - p.z);
    bell(i);
    if (step >= 9) return;
    if (patterns[seq][hit] !== i) {
      hint('Listen again. You can do it!', 1.3);
      playPattern();
      return;
    }
    hit++;
    stuck = 0;
    if (hit === patterns[seq].length) {
      if (!seq) {
        seq = 1;
        celebrate();
        playPattern();
        patternTime += 0.95;
        checkpoint();
      } else {
        celebrate();
        enter(5);
      }
    }
    return;
  }
  if (step >= 9) {
    fallsAction();
    return;
  }
  if (!isNear()) {
    tone(240, 0, 0.12);
    if (step < 8)
      hint(distance(goal()[0], goal()[1]) < 4 ? 'A little closer…' : 'Follow the golden trail', 1.65);
    return;
  }
  let [x, z] = goal();
  heading = atan2(x - p.x, z - p.z);
  switch (step) {
    case 0:
      sway = now;
      tone(226);
      enter(1);
      break;
    case 1:
    case 5:
      celebrate();
      enter(step + 1);
      break;
    case 2:
      celebrate();
      enter(3);
      hint('Toto has reeds for our broken nest!', 3.8);
      break;
    case 3:
      p.set(6.54, 0, -0.33);
      heading = 2.13;
      d.root.rotation.y = heading;
      vy = 0;
      dialog([6, 7], () => {
        enter(4);
      });
      break;
    case 6:
      p.set(-1.83, 0, -0.84);
      vy = 0;
      heading = 2.04;
      celebrate();
      enter(7);
      break;
  }
}
function hop() {
  if (step === 16 && island.blocked) return;
  if (step === 16 && island.away && island.S.zone === 2 && p.y <= bridgeHeight(p.x) + 0.013 && vy <= 0) {
    vy = 6.3;
    tone(335);
    return;
  }
  if (game === 'play' && step >= 10) {
    if (f.board || f.flight) return;
    if (f.pad || byWater(p)) {
      leap(step, p, now, tone);
      return;
    }
  }
  if (game === 'play' && (p.y < 0.01 || abs(p.y - 0.62) < 0.005) && vy <= 0) {
    vy = 6.3;
    tone(310, 0, 0.2, 0.075);
    tone(480, 0.065, 0.19, 0.065);
  }
}
function canMeet() {
  return game === 'play' && step !== 4 && !f.board && !f.pad && !f.flight && !island.blocked && vy === 0;
}
function meet() {
  if (!canMeet()) return;
  island.learn(companion(step, island.S));
}
$('meet').onclick = meet;
function invite() {
  const el = $('meet');
  el.hidden = !canMeet();
  if (el.hidden) return;
  const id = companion(step, island.S);
  const got = island.S.stamps.includes(id);
  const key = touch ? '' : navigator.getGamepads?.()[0] ? 'Y' : 'F';
  const label = (got ? '🌸  ' : '🔎  ') + animals[id].name;
  if (el.dataset.label === label + key) return;
  el.dataset.label = label + key;
  const name = document.createElement('span');
  name.className = 'animalName';
  name.textContent = animals[id].name;
  el.replaceChildren(icon('face' + id), name);
  if (got) el.append(icon('pink'));
  if (key) {
    const shortcut = document.createElement('small');
    shortcut.textContent = key;
    name.append(shortcut);
  }
  el.setAttribute('aria-label', 'Meet ' + animals[id].name);
}
addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.code === 'KeyF' && canMeet()) {
    e.preventDefault();
    if (!e.repeat) meet();
    return;
  }
  if (step === 16 && island?.enabled) {
    if (e.repeat && island.blocked) {
      e.preventDefault();
      return;
    }
    if (!e.repeat && island.key(e.code)) {
      e.preventDefault();
      return;
    }
  }
  if (game === 'title' && e.target === $('islandVisit') && ['Space', 'Enter'].includes(e.code)) return;
  if (
    ['Enter', 'Space'].includes(e.code) &&
    e.target.tagName === 'BUTTON' &&
    e.target.matches(':focus-visible') &&
    ['visit', 'leave', 'pipeA', 'pipeB', 'little', 'giant'].includes(e.target.id)
  )
    return;
  if ((e.target === $('browse') || e.target === $('endBrowse')) && ['Space', 'Enter'].includes(e.code))
    return;
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Enter'].includes(e.code))
    e.preventDefault();
  keys.add(e.code);
  if (e.repeat) return;
  if (f.board) {
    if (e.code === 'Escape') closeBoard();
    else if (['ArrowLeft', 'KeyA', 'ArrowRight', 'KeyD'].includes(e.code))
      f.selected = ['ArrowLeft', 'KeyA'].includes(e.code) ? 0 : 1;
    else if (['Enter', 'KeyE', 'Space'].includes(e.code)) turnPipe(f.selected);
    return;
  }
  if (game === 'diveChoice' && ['ArrowLeft', 'KeyA', 'ArrowRight', 'KeyD'].includes(e.code)) {
    f.big = !f.big;
    drawUI();
    return;
  }
  if (e.code === 'Escape') {
    skip();
    return;
  }
  if (e.code === 'KeyM' && ctx) {
    $('mute').click();
    return;
  }
  if (game === 'title' && e.code === 'KeyR') {
    replay();
    return;
  }
  if (game === 'play' && f.pad && f.pad !== 2 && ['ArrowUp', 'KeyW', 'ArrowDown', 'KeyS'].includes(e.code)) {
    f.front = ['ArrowDown', 'KeyS'].includes(e.code);
  }
  if (game === 'choose' && ['ArrowLeft', 'ArrowRight', 'KeyA', 'KeyD'].includes(e.code)) {
    choice = 1 - choice;
    drawUI();
    return;
  }
  if (e.code === 'KeyR' && game === 'end') replay();
  if (e.code === 'KeyE' || e.code === 'Enter' || (e.code === 'Space' && game !== 'play')) act();
  else if (e.code === 'Space') hop();
});
addEventListener('keyup', (e) => keys.delete(e.code));
function release() {
  keys.clear();
  vStick.x = vStick.z = 0;
  $('knob').style.transform = '';
}
addEventListener('blur', release);
document.onvisibilitychange = () => {
  if (document.hidden) {
    ctx?.suspend();
    release();
  } else ctx?.resume();
};
$('peck').onpointerdown = act;
$('jump').onpointerdown = hop;
$('stick').onpointerdown = (e) => {
  $('stick').setPointerCapture(e.pointerId);
  stick(e);
};
$('stick').onpointermove = (e) => {
  if ($('stick').hasPointerCapture(e.pointerId)) stick(e);
};
$('stick').onlostpointercapture = release;
function stick(e) {
  const b = $('stick').getBoundingClientRect(),
    x = e.clientX - b.left - b.width / 2,
    z = e.clientY - b.top - b.height / 2,
    k = max(b.width * 0.29, hypot(x, z));
  vStick.x = x / k;
  vStick.z = z / k;
  $('knob').style.transform = 'translate(' + vStick.x * 57 + '%,' + vStick.z * 57 + '%)';
}
let lastPad = [];
function move(dt) {
  const pad = navigator.getGamepads?.()[0];
  let dx = 0,
    dz = 0;
  if (pad) {
    const b = pad.buttons.map((q) => Number(q.pressed)),
      press = (i) => b[i] && !lastPad[i];
    if ((game === 'title' || game === 'end') && press(2)) {
      $(game === 'title' ? 'browse' : 'endBrowse').click();
      lastPad = b;
      return;
    }
    if (press(3) && canMeet()) {
      lastPad = b;
      meet();
      return;
    }
    if (step === 16 && island.gamepad(press)) {
      lastPad = b;
      speed = 0;
      return;
    }
    if (f.board) {
      if (press(14) || press(15)) f.selected = press(14) ? 0 : 1;
      if (press(0) || press(1)) turnPipe(f.selected);
      if (press(9)) closeBoard();
      lastPad = b;
      speed = 0;
      return;
    }
    if (game === 'diveChoice' && (press(14) || press(15))) {
      f.big = !f.big;
      drawUI();
    }
    if (game === 'choose' && (press(14) || press(15))) {
      choice = 1 - choice;
      drawUI();
    }
    if (press(0)) {
      if (game === 'play') hop();
      else act();
    }
    if (press(1)) act();
    if (press(9)) skip();
    dx = b[15] - b[14] || pad.axes[0] || 0;
    dz = b[13] - b[12] || pad.axes[1] || 0;
    lastPad = b;
  }
  speed = 0;
  if (game !== 'play' || f.board || island.blocked) return;
  const k = (a, b) => Number(keys.has(a) || keys.has(b));
  dx += k('ArrowRight', 'KeyD') - k('ArrowLeft', 'KeyA') + vStick.x;
  dz += k('ArrowDown', 'KeyS') - k('ArrowUp', 'KeyW') + vStick.z;
  const m = hypot(dx, dz);
  if (step === 16 && island.away) {
    if (m > 0.16) {
      speed = 4.6 * min(m, 1);
      heading = atan2(dx, dz);
    }
    const floor = island.walk(m ? (dx * speed) / m : 0, m ? (dz * speed) / m : 0, dt);
    vy -= 18 * dt;
    p.y += vy * dt;
    if (p.y < floor) {
      vy = 0;
      p.y = floor;
    }
    return;
  }
  if (step >= 10 && crossing({ step, p, now, dx, dz, tone, enter, checkpoint, hint })) {
    heading = (f.direction * PI) / 2;
    vy = 0;
    return;
  }
  vy -= 18 * dt;
  p.y += vy * dt;
  if (p.y < 0) p.y = vy = 0;
  if (m > 0.16) {
    speed = 4.6 * min(m, 1);
    heading = atan2(dx, dz);
    let x = clamp(p.x + (dx / m) * speed * dt, -11.08, step >= 9 ? 32.93 : 11),
      z = clamp(p.z + (dz / m) * speed * dt, -2.2, 5.12);
    if (x > 11.14 && x < 17.75) z = clamp(z, 0.65, 4.82);
    if (x >= 17.75) z = clamp(z, -0.52, 4.65);
    if (x > 18.99 && x < 29.01) x = p.x < 24 ? 18.99 : 29.01;
    if (x >= 17.9 && x < 20 && z < 1.01) z = 1.01;
    // The mossy rock at the west shore projects past the edge of the sand.
    if (x > 17.5 && x < 19 && z < 1.55) x = min(x, 18.29 + 0.7 * (z - 1));
    for (const [cx, cz, rad] of [
      ...(step === 16 && island.S.final >= 2
        ? [
            [-3.11, 0.46, 0.83],
            [-1.89, 0.46, 0.77],
            [2.07, 0.46, 0.74],
            [3.36, 0.46, 0.62],
          ]
        : []),
      [0, -1.78, 1.38],
      [8, -1.62, 1.21],
      [-8, -0.65, 0.7],
      [-5.1, -2.7, 0.79],
      [4, -2.9, 0.8],
    ]) {
      const l = hypot(x - cx, z - cz);
      if (l < rad && l > 0.001) {
        x = cx + ((x - cx) * rad) / l;
        z = cz + ((z - cz) * rad) / l;
      }
    }
    for (const cx of [6, 8, 10]) {
      const dist = hypot(x - cx, z - 1.5);
      if (dist < 0.72 && dist > 0.0001 && p.y < 0.86) {
        x = cx + (0.72 * (x - cx)) / dist;
        z = 1.5 + (0.72 * (z - 1.5)) / dist;
      }
    }
    if (abs(x + 4.25) < 0.59 && abs(z - 1.5) < 2.42 && p.y < 0.62) {
      if (abs(p.x + 4.25) < 0.59 && abs(p.z - 1.5) < 2.42) {
        p.y = 0.62;
        vy = 0;
      } else {
        if (abs(p.x + 4.25) >= 0.59) x = p.x;
        else z = p.z;
        held += dt;
        hint(touch ? 'Tap Hop to jump' : 'Space to hop over the log', 1.1);
        if (held > 0.67) {
          hop();
          held = 0;
        }
      }
    } else held = 0;
    p.x = x;
    p.z = z;
  }
  if (abs(p.x + 4.25) < 0.59 && abs(p.z - 1.5) < 2.42 && p.y < 0.62) {
    p.y = 0.62;
    vy = 0;
  }
  if (step === 8 && isNear()) {
    tone(392 * 2 ** (trail / 5));
    if (trail === 3) {
      p.set(9.31, 0, 3.82);
      vy = 0;
      heading = 0.25;
      d.root.rotation.y = heading;
      dialog([8, 9, 5], () => {
        enter(9);
        hint('Whispering Falls   ·   Keep walking right!', 3);
        chord();
      });
      return;
    }
    trail++;
  }
  if (step === 4 && phase < patterns[seq].length && now >= patternTime + phase * 0.77)
    bell(patterns[seq][phase++]);
  stuck += dt;
}
const cameraGoal = V(),
  aim = V(),
  look = V(),
  mark = V(),
  temp = V();
let shot = '',
  lastShot = '',
  storm;
function film(dt) {
  if (game !== 'film') return;
  if (spoken !== null && now >= voiceEnd) {
    hush();
    nextAt = now + 0.46;
  }
  if (spoken === null && now >= nextAt) {
    if (story.length) say(story.shift());
    else afterSpeech();
  }
}
function camera(dt) {
  if (island.away) {
    d.root.visible = shade.visible = true;
    lastShot = 'away';
    return;
  }
  const wide = max(1, 1.04 / cam.aspect) ** 0.33;
  let a = p.x,
    b = p.z;
  shot = game;
  d.root.visible = shade.visible = !f.board;
  if (island.a.shot === 'bedtime') {
    shot = 'bedtime';
    d.root.visible = shade.visible = false;
    const distance = max(4.34, 1.86 / (cam.aspect * Math.tan((cam.fov * PI) / 360)));
    cameraGoal.set(-0.12, 0.14 + distance * 0.46, -1.42 + distance);
    aim.set(0, 0.14, -1.42);
  } else if (f.board) {
    shot = 'board';
    cameraGoal.set(30.45, 3.42, -1.4 + max(7.6, 6.35 / (cam.aspect * Math.tan((cam.fov * PI) / 360) * 2)));
    aim.set(30.45, 2.62, -1.4);
  } else if (game === 'flow' || game === 'dive' || game === 'diveChoice') {
    shot = 'falls';
    const focus = game === 'flow' ? (cam.aspect < 0.85 ? 25.7 : 26.2) : 22.2;
    cameraGoal.set(
      focus,
      3.32,
      cam.aspect < 0.85 ? max(10.7, 5.33 / (cam.aspect * Math.tan((cam.fov * PI) / 360))) : 10.2,
    );
    aim.set(focus, 1.92, -1.53);
  } else if (game === 'title') {
    cameraGoal.set(0.46 * sin(now * 0.23), 1.36, 5.32 * wide);
    aim.set(-0.09, 1.01, -0.8);
  } else if (game === 'film') {
    const i = spoken ?? story[0] ?? (step === 8 ? 5 : step === 3 ? 7 : 4);
    shot = 'film' + i;
    if (i === 0) {
      cameraGoal.set(4.6 - elapsed * 0.44, 6.7 - elapsed * 0.37, 10.5 - elapsed * 0.23);
      aim.set(0, 2.7 - elapsed * 0.21, -3.6);
    } else if (i === 1) {
      cameraGoal.set(-3.4, 1.63, 5.7 - (elapsed - 9) * 0.22);
      aim.set(-0.24, 1.48, -2.12);
    } else if (i === 2 || i === 4) {
      cameraGoal.set(-0.11, 1.16, (cam.aspect < 1.24 ? 1.79 : 1.13) * wide);
      aim.set(0, 0.78, -1.68);
    } else if (i === 3) {
      cameraGoal.set(0.8, 1.32, -1.06);
      aim.set(-1.55, 0.87, -0.44);
    } else if (i === 5 || i === 8 || i === 9) {
      cameraGoal.set(a + 0.26, 1.21, b + 3.23 * wide);
      aim.set(a + 0.42, 0.67, b);
    } else {
      cameraGoal.set(7.37 + sin(elapsed * 0.5) * 0.13, 1.61, 2.76 * wide);
      aim.set(7.32, 0.65, -0.85);
    }
  } else if (game === 'choose' || game === 'end') {
    cameraGoal.set(-0.28, 2.24, 2.98 * wide);
    aim.set(0.02, 0.14, -1.42);
  } else {
    if (p.x > 14 && step >= 9) {
      const blend = clamp((p.x - 14) / 4, 0, 1);
      const offset = byWater(p) || f.pad ? clamp((24 - p.x) * 0.27, -1.41, 1.41) : p.x < 19 ? 0.63 : 0;
      const cx = p.x + offset * blend;
      cameraGoal.set(cx, 5.35 + blend * 0.55, b + 6.55 * wide + 1.88 * blend);
      aim.set(cx, 0.42 + 0.24 * blend, b - 0.52 - 1.08 * blend);
    } else {
      const puzzle = step === 4 && distance(8, 1.5) < 4.5;
      if (puzzle) {
        a = 8;
        b = 1.86;
      }
      const offset = step === 0 || step === 3 ? clamp((goal()[0] - a) * 0.17, -1, 1) : 0;
      cameraGoal.set(a + offset, 5.35, b + 6.55 * wide);
      aim.set(a + offset, 0.42, b - 0.52);
    }
  }
  const k = shot !== lastShot && !(shot === 'play' && lastShot === 'choose') ? 1 : 1 - Math.exp(-dt * 6);
  cam.position.lerp(cameraGoal, k);
  look.lerp(aim, k);
  cam.lookAt(look);
  cam.updateMatrixWorld();
  if (f.board) {
    for (let i = 0; i < 2; i++) {
      const button = $(i ? 'pipeB' : 'pipeA');
      const pt = temp.set(29 + 1.6 * i, 3.34, -1.4).project(cam);
      button.style.left = (pt.x + 1) * 50 + '%';
      button.style.top = (1 - pt.y) * 50 + '%';
      button.style.width = button.style.height =
        (0.74 * innerHeight) / (Math.tan((cam.fov * PI) / 360) * (cam.position.z + 1.4)) + 'px';
    }
  }
  lastShot = shot;
}
// Average the waveform near the playback cursor, leaving the beak closed in pauses.
function syllable() {
  if (!playing?.buffer) return 0;
  const audio = playing.buffer,
    signal = audio.getChannelData(0);
  const cursor = Math.max(0, Math.floor((audio.duration + now - voiceEnd) * audio.sampleRate));
  const end = Math.min(signal.length, cursor + Math.round(0.045 * audio.sampleRate));
  let energy = 0;
  for (let k = cursor; k < end; k++) energy += signal[k] * signal[k];
  return clamp(Math.sqrt(energy / Math.max(1, end - cursor)) * 12, 0, 1);
}
function updateObjects(dt) {
  sun.target.position.x = clamp(p.x - 6, 0, 25);
  sun.position.x = sun.target.position.x - 8;
  f.next = target(step, p);
  if (step === 9) f.next = [18.08, 0.25];
  if (step >= 10 && !f.pad && byWater(p) && (p.x > 24 ? step >= 13 : step <= 12 || step === 16))
    f.next = p.x < 24 ? [21.45, 2.19] : [26.55, 2.19];

  const intro = game === 'film' && step === 0,
    night = intro ? 1 : game === 'play' && step === 0 ? max(0, 1 - elapsed * 0.69) : 0;
  const broken = intro ? clamp((elapsed - 1.26) * 1.3, 0, 1) : 1;
  patch.visible = step >= 7 || (intro && broken < 1);
  patch.position.set(
    intro ? 4 * broken : 0,
    intro ? sin(PI * broken) * 1.6 : 0,
    -1.78 + (intro ? broken * 2 : 0),
  );
  patch.rotation.z = intro ? -4 * broken : 0;
  sun.color.set(0xffe6b8).lerp(new T.Color(0xff9958), night);
  sky.color.set(0xfff2df).lerp(new T.Color(0xa6abed), night);
  scene.fog.density = 0.043 - 0.016 * clamp((p.x - 11) / 7, 0, 1);
  scene.fog.color.set(0xb9e7df).lerp(new T.Color(0xa389ac), night);
  sky.intensity = 1.82 - 0.77 * night;
  sun.intensity = 2.08 - 0.85 * night;
  storm.visible = intro && elapsed < 4;
  if (storm.visible) {
    storm.position.set(-elapsed * 1.6, 4 - ((elapsed * 6) % 4), 0);
    storm.material.opacity = 0.52 * max(0, 1 - elapsed / 4);
  }
  for (const o of chicks) o.visible = p.x < 11.7;
  toto.visible = p.x < 20;
  const chickSpeaking = spoken === 2 || spoken === 4;
  chicks.forEach((o, i) =>
    o.pose(
      now,
      chickSpeaking && i === 1,
      joy > now,
      dt,
      p,
      chickSpeaking,
      i === 1 && chickSpeaking ? syllable() : 0,
    ),
  );
  d.root.rotation.y +=
    atan2(sin(heading - d.root.rotation.y), cos(heading - d.root.rotation.y)) * (1 - Math.exp(-dt * 17));
  d.update(dt, {
    speed,
    grounded: p.y < 0.01 || (island.away && vy === 0) || (!!f.pad && !f.flight),
    vy,
    flutter: vy < 0,
    walkSpeed: 2.67,
    runSpeed: 4.6,
  });
  if (spoken === 3 || spoken === 5) {
    d.jaw.rotation.x = 0.18 + 0.16 * sin(now * 23);
    d.head.rotation.z = 0.08 * sin(now * 3);
    d.pose();
  }
  animateFalls(dt, now, p, step, f);
  shade.position.set(
    p.x,
    f.pad && !f.flight
      ? p.y + 0.021
      : f.flight
        ? 0.097
        : abs(p.x + 4.25) < 0.5 && abs(p.z - 1.5) < 2.2 && p.y >= 0.62
          ? 0.724
          : 0.026,
    p.z,
  );
  shade.material.opacity = 0.49 / (1 + p.y);
  tree.rotation.z =
    step === 1 ? sin((now - sway) * 26) * max(0, 0.13 - (now - sway) * 0.2) : sin(now * 1.3) * 0.016;
  fruit.visible = step <= 2;
  let drop = step === 0 ? 0 : clamp((now - sway) * 1.5, 0, 1);
  fruit.position.set(
    -7.75 + 0.28 * drop,
    2.09 - 1.182 * drop + 0.44 * sin(PI * drop) + 0.03 * sin(now * 4),
    -0.15 + 1.31 * drop,
  );
  reed.visible = step === 5 || step === 6;
  reed.position.y = 0.69 + 0.1 * sin(now * 3);
  if (step === 0) tree.localToWorld(fruit.position.set(0.224, 1.88, 0.45));
  if (step === 2 || step === 6) {
    if (step === 2) {
      carry(fruit, 0, -0.012, 0.038);
      fruit.scale.setScalar(0.86);
    } else {
      carry(reed, 0, -0.23, 0.044);
      reed.scale.setScalar(1);
    }
  }
  flowers.forEach((f, i) => {
    f.visible = i === theme || (game === 'choose' && choice === i);
  });
  secret.visible = !hiddenFound;
  const totoSpeaking = spoken === 6 || spoken === 7;
  toto.pose(now, dt, p, totoSpeaking, totoSpeaking ? syllable() : 0);
  bells.forEach((o, i) => {
    const t = clamp((glow[i] - now) / 0.56, 0, 1);
    const spring = sin(t * PI);
    o.scale.set(1 - 0.08 * spring, 1 + 0.28 * spring, 1 - 0.08 * spring);
    o.material.emissive.setHex([0xff523a, 0xffca28, 0x329aff][i]).multiplyScalar(t * 1.6);
  });
  feather.visible = step === 8 || step === 9 || step >= 14;
  if (step >= 9) {
    const pos =
      step === 9
        ? [min(17.83, max(11.5, p.x + 2.2)), 0.74, 2.36]
        : step === 14
          ? [18.8, 0.68, 3.89]
          : [0.83, 0.52, -1.09];
    feather.scale.setScalar(step >= 15 ? 0.62 : 1);
    if (step === 15) {
      carry(feather, 0, -0.018, 0.025);
      feather.rotateZ(-1.08);
    } else {
      feather.position.set(...pos);
      feather.position.y += 0.07 * sin(now * 4);
      feather.rotation.set(0, 0, 0.22 * sin(now * 3));
    }
    return;
  }
  if (step === 8 && game === 'film') heading = spoken === 5 ? 0.32 : 1.26;
  const q = trailPts[trail];
  feather.position.lerp(
    temp.set(q[0] + (game === 'film' ? 0.54 : 0), 0.73 + sin(now * 3) * 0.15, game === 'film' ? 3.46 : q[1]),
    1 - Math.exp(-dt * 4),
  );
  feather.rotation.z = sin(now * 3) * 0.36;
}
function guide() {
  const [x, z, y] = goal(),
    arr = particles.geometry.attributes.position;
  const play = game === 'play',
    trailOn =
      play &&
      !f.board &&
      (step !== 16 || (island.enabled && island.focus && !island.blocked)) &&
      (!isNear() || step === 4) &&
      !(step === 4 && (copying() || stuck < 6));
  for (let i = 0; i < arr.count; i++) {
    if (i < 24 && trailOn) {
      const t = (now * 0.35 + i / 24) % 1;
      arr.setXYZ(
        i,
        p.x + (x - p.x) * t,
        0.2 +
          (island.away && island.S.zone === 2 ? bridgeHeight(p.x + (x - p.x) * t) : 0) +
          0.045 * sin(now * 5 + i),
        p.z + (z - p.z) * t,
      );
    } else if (i < 48 && joy > now) {
      const t = 1 - (joy - now) / 1.42;
      arr.setXYZ(i, p.x + cos(i * 2.4) * t * 2, 0.55 + sin(PI * t) * 1.64, p.z + sin(i * 2.4) * t * 2);
    } else
      arr.setXYZ(
        i,
        11 * sin(53 * i) + sin(now * 0.62 + i),
        1.5 + 1.42 * sin(i * 66 + 0.54 * now),
        -1.4 + 4.1 * cos(i * 7 + now * 0.18),
      );
  }
  arr.needsUpdate = true;
  if (!play) return;
  const symbols = ['🍌', '🍌', '🪺', '🐢', '♫', '🌾', '🪺', '🌺', '🪶', ''];
  const task =
    step === 4
      ? copying()
        ? 'Listen to Toto…'
        : 'Your turn  ' + patterns[seq].map((a, i) => (i < hit ? '✓' : colors[a])).join(' ')
      : symbols[step] + '  ' + tasks[step];
  const waterHelp = step >= 9 ? directions(step, p, touch, navigator.getGamepads?.()[0]) : null;
  const extra = step === 16 && island.enabled ? island.hud() : null;
  const label = extra ? extra[0] : waterHelp ? waterHelp[0] : task;
  if (step === 16) {
    show('task', !island.blocked || !!extra);
    show('help', !island.blocked || !!extra);
    show('touch', touch && !island.blocked && !f.board);
  }
  lettering($('task'), label);
  const flag =
    (step !== 16 || (island.enabled && island.focus && !island.blocked)) &&
    !f.board &&
    !f.flight &&
    (step !== 4 || (!copying() && stuck > 6));
  show('target', flag);
  if (flag) {
    mark.set(x, y + 0.21 + 0.09 * sin(now * 4), z).project(cam);
    const off = abs(mark.x) > 0.86 || abs(mark.y) > 0.78 || mark.z > 1;
    const el = $('target');
    el.style.left = 50 + clamp(mark.x, -0.88, 0.88) * 50 + '%';
    el.style.top = 50 - clamp(mark.y, -0.76, 0.62) * 50 + '%';
    el.style.transform =
      'translate(-50%,-50%) rotate(' +
      (off ? atan2(-mark.y * innerHeight, mark.x * innerWidth) - PI / 2 : 0) +
      'rad)';
  }
  let tip = touch ? 'Use the stick to walk' : 'Walk  ← ↑ ↓ →     ·     Hop  Space     ·     Peck  E';
  if (step === 4)
    tip = copying()
      ? 'Watch which caps light up'
      : (touch ? 'Tap Peck' : 'Press E') + ' beside each mushroom';
  else if (isNear())
    tip = step === 8 ? 'Walk to the feather' : (touch ? 'Tap Peck' : 'Press E') + '  ·  ' + tasks[step];
  if (waterHelp) tip = waterHelp[1];
  if (hiddenFound === false && distance(-10, 3) < 1.35)
    tip = touch ? 'Peck the wildflower' : 'E  ·  Peek inside the flower';
  if (extra) tip = extra[1];
  lettering($('help'), until > now ? msg : tip);
}
function drizzle() {
  const pts = [];
  for (let i = 0; i < 880; i++) {
    let x = r(-15, 19),
      y = r(-6, 10),
      z = r(-9, 8);
    pts.push(x, y, z, x - 0.125, y - 0.42, z);
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pts, 3));
  storm = new T.LineSegments(
    g,
    new T.LineBasicMaterial({ color: 0xc9f3ff, transparent: true, depthWrite: false }),
  );
  scene.add(storm);
}
let last = 0;
function tick(ms) {
  const wall = document.hidden ? 0 : min(0.8, (ms - last) / 1000),
    dt = min(0.075, wall);
  last = ms;
  if (bookFrame(dt)) {
    lastPad = navigator.getGamepads?.()[0]?.buttons.map((b) => Number(b.pressed)) || [];
    requestAnimationFrame(tick);
    return;
  }
  elapsed += wall;
  now += wall;
  film(dt);
  waterScene();
  move(dt);
  updateObjects(dt);
  island.update(step === 16 && game === 'play' && !f.board && !f.flight && !f.pad);
  camera(dt);
  const world = island.frame(dt, now, renderer);
  if (particles.parent !== world) world.add(particles);
  guide();
  invite();
  renderer.render(world, cam);
  requestAnimationFrame(tick);
}
if (QA)
  window.debugGlade = {
    scene,
    get world() {
      return d.root.parent;
    },
    hero: d.root,
    shade,
    get fruit() {
      return fruit;
    },
    get reed() {
      return reed;
    },
    get feather() {
      return feather;
    },
    falls: f,
    get island() {
      return island;
    },
    cam,
    enter,
    advance: (seconds) => {
      now += seconds;
      elapsed += seconds;
    },
    state: () => ({
      game,
      step,
      seq,
      hit,
      spoken,
      p: p.toArray(),
      theme,
      trail,
      copy: copying(),
      calls: renderer.info.render.calls,
      tri: renderer.info.render.triangles,
      rig: !!d.bones,
    }),
    go: (x, z) => p.set(x, 0, z),
    skip,
    goal,
    act,
    hop,
  };
Promise.all([load, chickReady, totoReady, fallsReady, islandReady, pickupsReady])
  .then((assets) => {
    scenery(assets[3], assets[5]);
    island = adventure({
      scene,
      cam,
      p,
      hero: d.root,
      shade,
      assets: assets[4],
      models,
      soft,
      palette,
      tone,
      hint,
      celebrate,
      touch,
      save: checkpoint,
      release,
      warp: (x, z) => {
        f.pad = 0;
        f.flight = null;
        vy = 0;
        speed = 0;
        heading = 0.6;
        lastShot = 'travel';
        p.set(x, 0, z);
        release();
        until = 0;
      },
    });
    drizzle();
    bells.forEach((o) => (o.material = palette.clone()));
    p.set(-1.06, 0, 0.48);
    heading = 0.51;
    d.root.rotation.y = heading;
    $('start').disabled = false;
    $('visit').disabled = false;
    $('islandVisit').disabled = false;
    if (islandVisit?.step === 16) $('islandVisit').textContent = 'Continue island visit';
    else if (save?.step === 16) $('islandVisit').hidden = true;
    if (visit?.step >= 9) $('visit').textContent = 'Continue falls visit';
    if (save?.step >= 9 && !visit?.step) $('visit').hidden = true;
    $('start').textContent = save?.step > 0 ? 'Continue' : 'Begin the story';
    if (save?.step > 0) {
      const btn = document.createElement('button');
      btn.textContent = 'Start over';
      btn.style.cssText = 'margin-top:1.3em;font-size:.72em';
      btn.onclick = replay;
      $('title').append(btn);
    }
    requestAnimationFrame(tick);
  })
  .catch((e) => {
    console.error(e);
    $('start').textContent = 'Could not load the glade';
  });
