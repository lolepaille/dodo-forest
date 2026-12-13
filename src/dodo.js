// The dodo: built from simple round shapes to match the approved concept sheet (soft lavender
// grey, cream face and tummy, golden beak with a coral tip, white tail curl, frangipani flower),
// and moved by code so walking, running, jumping and pecking blend smoothly into each other.
import * as THREE from 'three';
import { TAU, clamp, lerp, smooth, ease, paintBy, part, join, blob } from './util.js';

const GREY = 0xa39dc2, GREY_DARK = 0x8e88b0, CREAM = 0xfbefd0, BEAK = 0xf4c247, CORAL = 0xee6b66;
const ORANGE = 0xf2933a, WHITE = 0xfbf8f0, PINK = 0xf7b0b0, EYE = 0x2b1c1c, PETAL = 0xfffdf5, POLLEN = 0xf7c531;

// plain flat-lit materials on the handheld; the computer version swaps in softer ones and more detail
let lambert = (color) => new THREE.MeshLambertMaterial({ color });
let painted = new THREE.MeshLambertMaterial({ vertexColors: true });
let DETAIL = 1;

const HEAD = new THREE.Vector3(0.345, 0.315, 0.315);

function ball(rx, ry, rz, w = 14, h = 10) {
  const g = new THREE.SphereGeometry(1, w * DETAIL, h * DETAIL);
  g.scale(rx, ry, rz);
  return g;
}

/** A sphere coloured grey with a cream patch where test(direction) is true. */
function patched(rx, ry, rz, test) {
  const g = new THREE.SphereGeometry(1, 40 * DETAIL, 26 * DETAIL);
  paintBy(g, (x, y, z) => (test(x, y, z) ? CREAM : GREY));
  g.scale(rx, ry, rz);
  return g;
}

function buildBody() {
  // cream tummy: an oval on the front, a little below the middle
  const aim = new THREE.Vector3(0, -0.12, 1).normalize();
  const g = patched(0.35, 0.37, 0.34, (x, y, z) => x * aim.x * 0.9 + y * aim.y + z * aim.z > 0.66 - Math.abs(x) * 0.12);
  return new THREE.Mesh(g, painted);
}

function buildHead() {
  // cream face: one round lobe around each eye, which leaves a small grey peak between them
  const left = new THREE.Vector3(0.36, 0.14, 0.92).normalize(), right = new THREE.Vector3(-0.36, 0.14, 0.92).normalize();
  const g = patched(HEAD.x, HEAD.y, HEAD.z, (x, y, z) => {
    const a = x * left.x + y * left.y + z * left.z, b = x * right.x + y * right.y + z * right.z;
    return Math.max(a, b) > 0.80 || (z > 0.5 && y < 0.1 && y > -0.75);
  });
  return new THREE.Mesh(g, painted);
}

function buildEye(side) {
  const eye = new THREE.Group();
  const dir = new THREE.Vector3(0.40 * side, 0.20, 0.895).normalize();
  eye.position.copy(dir).multiply(HEAD).multiplyScalar(0.985);
  eye.lookAt(eye.position.clone().add(dir));
  const rim = new THREE.Mesh(ball(0.074, 0.078, 0.03), new THREE.MeshBasicMaterial({ color: 0xffffff }));
  const pupil = new THREE.Mesh(ball(0.06, 0.065, 0.03), new THREE.MeshBasicMaterial({ color: EYE }));
  pupil.position.z = 0.014;
  const shine = new THREE.Mesh(ball(0.017, 0.017, 0.01, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff }));
  shine.position.set(0.02 * side, 0.027, 0.044);
  eye.add(rim, pupil, shine);
  return eye;
}

function buildFlower() {
  const parts = [];
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU;
    const petal = ball(0.058, 0.014, 0.036, 10, 6);
    paintBy(petal, (x) => (x < -0.012 ? POLLEN : PETAL));      // yellow near the middle
    parts.push(part(petal, 0, { p: [Math.cos(a) * 0.058, 0.004, -Math.sin(a) * 0.058], r: [0, a, 0.18] }));
  }
  parts.push(part(ball(0.022, 0.016, 0.022, 8, 6), POLLEN, { p: [0, 0.012, 0] }));
  const flower = new THREE.Mesh(join(parts), painted);
  const dir = new THREE.Vector3(0.44, 0.76, 0.42).normalize();
  flower.position.copy(dir).multiply(HEAD).multiplyScalar(1.07);
  flower.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
  flower.scale.setScalar(1.25);
  return flower;
}

function buildFoot() {
  const parts = [part(ball(0.06, 0.03, 0.07, 10, 6), ORANGE, { p: [0, 0.03, 0.02] })];
  for (const a of [-0.5, 0, 0.5]) {
    parts.push(part(ball(0.028, 0.024, 0.07, 8, 6), ORANGE, { p: [Math.sin(a) * 0.07, 0.024, 0.045 + Math.cos(a) * 0.055], r: [0, a, 0] }));
  }
  parts.push(part(new THREE.CylinderGeometry(0.036, 0.04, 0.2, 8), ORANGE, { p: [0, 0.13, 0] }));
  return join(parts);
}

export class Dodo {
  constructor(hd = null) {
    if (hd) { lambert = hd.materials.skin; painted = hd.materials.skinPainted; DETAIL = 2; }
    this.root = new THREE.Group();       // position and heading
    this.tilt = new THREE.Group();       // lean, waddle, squash and stretch (pivot at the feet)
    this.torso = new THREE.Group();      // everything above the legs (pivot at the hips)
    this.root.add(this.tilt);
    this.tilt.add(this.torso);
    this.torso.position.y = 0.26;

    const body = buildBody();
    body.position.set(0, 0.25, -0.02);
    this.torso.add(body);

    // tail: a curl of white blobs
    const tail = new THREE.Mesh(join([
      part(blob(0.095, 1), WHITE, { p: [0, 0.26, -0.37] }),
      part(blob(0.08, 1), WHITE, { p: [0, 0.37, -0.42] }),
      part(blob(0.06, 1), WHITE, { p: [0, 0.46, -0.39] }),
      part(blob(0.07, 1), WHITE, { p: [0.075, 0.29, -0.35] }),
      part(blob(0.07, 1), WHITE, { p: [-0.075, 0.29, -0.35] }),
    ]), painted);
    this.tail = tail;
    this.torso.add(tail);

    // wings hang from the shoulders
    this.wings = [1, -1].map((side) => {
      const pivot = new THREE.Group();
      pivot.position.set(0.31 * side, 0.43, -0.02);
      const wing = new THREE.Mesh(ball(0.07, 0.2, 0.15, 14, 10), lambert(GREY_DARK));
      wing.position.set(0.035 * side, -0.17, 0);
      pivot.add(wing);
      this.torso.add(pivot);
      return pivot;
    });

    // head, on a short neck pivot so it can nod and look around
    this.head = new THREE.Group();
    this.head.position.set(0, 0.55, 0.02);
    this.torso.add(this.head);
    const skull = new THREE.Group();
    skull.position.y = 0.17;
    this.head.add(skull);
    skull.add(buildHead());
    this.eyes = [buildEye(1), buildEye(-1)];
    skull.add(...this.eyes);
    for (const side of [1, -1]) {
      const cheek = new THREE.Mesh(ball(0.046, 0.032, 0.012, 10, 6), new THREE.MeshBasicMaterial({ color: PINK }));
      const dir = new THREE.Vector3(0.66 * side, -0.2, 0.72).normalize();
      cheek.position.copy(dir).multiply(HEAD).multiplyScalar(1.0);
      cheek.lookAt(cheek.position.clone().add(dir));
      skull.add(cheek);
    }
    // beak: a golden base with a big coral hooked tip, and a lower jaw that opens
    const upper = new THREE.Mesh(join([
      part(ball(0.19, 0.088, 0.16, 16, 10), BEAK, { p: [0, -0.085, 0.235] }),
      part(ball(0.098, 0.1, 0.125, 16, 10), CORAL, { p: [0, -0.125, 0.375] }),
      part(ball(0.056, 0.075, 0.062, 10, 8), CORAL, { p: [0, -0.21, 0.415] }),
    ]), painted);
    skull.add(upper);
    this.jaw = new THREE.Group();
    this.jaw.position.set(0, -0.165, 0.19);
    const lower = new THREE.Mesh(ball(0.105, 0.034, 0.11, 12, 8), lambert(0xe9b23c));
    lower.position.set(0, -0.012, 0.085);
    this.jaw.add(lower);
    skull.add(this.jaw);
    // a little tuft and the flower
    skull.add(new THREE.Mesh(join([
      part(new THREE.ConeGeometry(0.04, 0.11, 6), GREY, { p: [-0.02, 0.33, -0.03], r: [-0.3, 0, 0] }),
      part(new THREE.ConeGeometry(0.034, 0.09, 6), GREY, { p: [-0.07, 0.315, -0.05], r: [-0.3, 0, 0.4] }),
      part(new THREE.ConeGeometry(0.03, 0.08, 6), GREY, { p: [0.0, 0.31, -0.1], r: [-0.7, 0, -0.2] }),
    ]), painted));
    skull.add(buildFlower());

    // legs swing from the hips
    const foot = buildFoot();
    this.legs = [1, -1].map((side) => {
      const leg = new THREE.Group();
      leg.position.set(0.135 * side, 0.23, 0);
      const mesh = new THREE.Mesh(foot, painted);
      mesh.position.y = -0.23;
      leg.add(mesh);
      this.tilt.add(leg);
      return leg;
    });

    // a soft round shadow that stays on the ground
    this.shadow = new THREE.Mesh(new THREE.CircleGeometry(0.42, 20),
      new THREE.MeshBasicMaterial({ color: 0x1d3a26, transparent: true, opacity: 0.28, depthWrite: false }));
    this.shadow.rotation.x = -Math.PI / 2;
    this.shadow.renderOrder = 1;

    if (hd) hd.dressDodo(this, { ball, part, join, lambert, painted });

    this.stride = 0;        // walk cycle position
    this.time = 0;
    this.blink = 2.5 + Math.random() * 2;
    this.landing = 0;       // time left in the landing squash
    this.peck = 0;          // time left in a peck
    this.joy = 0;           // time left in a happy wiggle
    this.idle = 0;
    this.gait = 0;          // 0 standing .. 1 walking
    this.run = 0;           // 0 walking .. 1 running
    this.air = 0;           // 0 on the ground .. 1 in the air
  }

  startPeck() { if (this.peck <= 0) this.peck = PECK_TIME; }
  startJoy() { this.joy = 0.9; }
  land(strength) { this.landing = 0.22; this.landStrength = clamp(strength, 0.3, 1); }
  /** True at the moment the beak reaches the ground or the tree. */
  get peckHit() { return this.peck > 0 && this.peck < PECK_TIME * 0.55; }

  /**
   * speed: metres per second over the ground. grounded: feet on something. vy: vertical speed.
   * flutter: holding jump in the air.
   */
  update(dt, { speed, grounded, vy, flutter, walkSpeed, runSpeed }) {
    this.time += dt;
    const t = this.time;
    const moving = clamp(speed / walkSpeed, 0, 1);
    this.gait = ease(this.gait, grounded ? moving : 0, 12, dt);
    this.run = ease(this.run, grounded ? smooth(walkSpeed * 1.15, runSpeed * 0.95, speed) : 0, 8, dt);
    this.air = ease(this.air, grounded ? 0 : 1, grounded ? 18 : 14, dt);
    const gait = this.gait, run = this.run, air = this.air;

    this.stride += dt * speed / lerp(0.62, 1.05, run) * TAU * 0.5;
    const s = Math.sin(this.stride), c = Math.cos(this.stride);
    this.idle = speed < 0.1 && grounded ? this.idle + dt : 0;

    // peck: a quick bow from the hips, beak open on the way down
    let bow = 0;
    if (this.peck > 0) {
      this.peck -= dt;
      const k = 1 - Math.max(this.peck, 0) / PECK_TIME;
      bow = Math.sin(Math.PI * Math.pow(k, 0.8));
    }
    if (this.joy > 0) this.joy -= dt;
    const joy = this.joy > 0 ? Math.sin((0.9 - this.joy) / 0.9 * Math.PI) : 0;

    // legs
    const swing = (0.62 + 0.4 * run) * gait;
    this.legs[0].rotation.x = lerp(-s * swing, -0.75, air);
    this.legs[1].rotation.x = lerp(s * swing, -0.5, air);
    this.legs[0].position.y = 0.23 + Math.max(0, c) * 0.05 * gait;
    this.legs[1].position.y = 0.23 + Math.max(0, -c) * 0.05 * gait;

    // body: bob twice per stride, waddle from side to side, lean into a run
    const bob = Math.abs(c) * (0.028 + 0.035 * run) * gait;
    const breathe = Math.sin(t * 2.3) * 0.006 * (1 - gait);
    this.torso.position.y = 0.26 + bob + breathe + joy * 0.05 * Math.abs(Math.sin(t * 16));
    const lean = 0.06 * gait + 0.25 * run - 0.12 * air * clamp(vy * 0.12, -1, 1);
    this.tilt.rotation.x = lean;
    this.tilt.rotation.z = s * (0.11 - 0.05 * run) * gait + joy * 0.12 * Math.sin(t * 16);
    this.torso.rotation.x = bow * 1.05;

    // squash and stretch
    let stretch = 1 + air * clamp(vy * 0.012, -0.05, 0.1);
    if (this.landing > 0) {
      this.landing -= dt;
      stretch -= Math.sin(clamp(1 - this.landing / 0.22, 0, 1) * Math.PI) * 0.2 * this.landStrength;
    }
    const wide = 1 / Math.sqrt(stretch);
    this.tilt.scale.set(wide, stretch, wide);

    // head stays level, nods with the walk, looks around when standing still
    const look = this.idle > 2.5 ? Math.sin((this.idle - 2.5) * 0.9) * 0.45 * smooth(2.5, 3.5, this.idle) : 0;
    this.head.rotation.x = -lean * 0.7 + Math.sin(this.stride * 2) * 0.05 * gait + bow * 0.35 - joy * 0.25;
    this.head.rotation.y = look;
    this.head.rotation.z = -this.tilt.rotation.z * 0.6 + look * 0.2;
    this.jaw.rotation.x = Math.max(bow > 0.25 ? 0.5 * bow : 0, joy * 0.45, run * 0.18 + air * 0.3);

    // wings: tucked when calm, swept back in a run, flapping in the air
    const flap = Math.sin(t * (flutter ? 34 : 22));
    for (let i = 0; i < 2; i++) {
      const side = i === 0 ? 1 : -1;
      const calm = 0.06 + 0.1 * gait * (i === 0 ? s : -s) + joy * (0.7 + 0.3 * Math.sin(t * 20));
      const up = lerp(calm + 0.75 * run, 1.25 + 0.55 * flap, air);
      this.wings[i].rotation.z = up * side;
      this.wings[i].rotation.x = 0.55 * run * (1 - air) + 0.3 * bow;
    }
    this.tail.rotation.x = Math.sin(this.stride * 2) * 0.08 * gait - 0.2 * run + joy * 0.3 * Math.sin(t * 18);

    // blink, and happy closed eyes after a treat
    this.blink -= dt;
    if (this.blink < -0.12) this.blink = 2 + Math.random() * 3;
    const lid = joy > 0.2 ? 0.22 : this.blink < 0 ? 0.12 : 1;
    this.eyes[0].scale.y = this.eyes[1].scale.y = lid;
  }
}

const PECK_TIME = 0.5;
