// Small helpers shared by the whole game: maths, a seeded random source, and a way to build
// one coloured mesh out of many simple shapes (so each kind of plant or rock is a single draw).
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export const TAU = Math.PI * 2;
export const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
/** Frame-rate independent easing towards a target. */
export const ease = (current, target, rate, dt) => target + (current - target) * Math.exp(-rate * dt);
export function angleDelta(from, to) {
  let d = (to - from) % TAU;
  if (d > Math.PI) d -= TAU;
  if (d < -Math.PI) d += TAU;
  return d;
}

/** Seeded random numbers, so the island is the same every time. */
export function seeded(seed) {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  next.range = (lo, hi) => lo + (hi - lo) * next();
  next.pick = (list) => list[Math.floor(next() * list.length)];
  return next;
}

const colour = new THREE.Color();
const matrix = new THREE.Matrix4();
const quat = new THREE.Quaternion();
const euler = new THREE.Euler();
const vecP = new THREE.Vector3();
const vecS = new THREE.Vector3();

/** Give every corner of a shape one flat colour. */
export function paint(geo, hex) {
  const count = geo.attributes.position.count;
  const data = new Float32Array(count * 3);
  colour.setHex(hex);
  for (let i = 0; i < count; i++) {
    data[i * 3] = colour.r; data[i * 3 + 1] = colour.g; data[i * 3 + 2] = colour.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(data, 3));
  return geo;
}

/** Colour each corner by a function of its position: fn(x, y, z) returns a hex colour. */
export function paintBy(geo, fn) {
  const pos = geo.attributes.position;
  const data = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    colour.setHex(fn(pos.getX(i), pos.getY(i), pos.getZ(i)));
    data[i * 3] = colour.r; data[i * 3 + 1] = colour.g; data[i * 3 + 2] = colour.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(data, 3));
  return geo;
}

/** Move, turn and stretch a shape. p = position, r = rotation (x, y, z), s = scale. */
export function place(geo, { p = [0, 0, 0], r = [0, 0, 0], s = 1 } = {}) {
  vecP.set(p[0], p[1], p[2]);
  euler.set(r[0], r[1], r[2]);
  quat.setFromEuler(euler);
  if (typeof s === 'number') vecS.set(s, s, s); else vecS.set(s[0], s[1], s[2]);
  geo.applyMatrix4(matrix.compose(vecP, quat, vecS));
  return geo;
}

/** A coloured, placed part ready to be merged. */
export function part(geo, hex, where) {
  if (!geo.attributes.color) paint(geo, hex);
  return place(geo, where);
}

/** Join parts into one shape. Every part ends up with position, normal and colour only. */
export function join(parts, { flat = false } = {}) {
  const ready = parts.map((g) => {
    const n = g.index ? g.toNonIndexed() : g;
    for (const name of Object.keys(n.attributes)) {
      if (name !== 'position' && name !== 'normal' && name !== 'color') n.deleteAttribute(name);
    }
    if (!n.attributes.normal) n.computeVertexNormals();
    return n;
  });
  const merged = mergeGeometries(ready, false);
  if (flat) merged.computeVertexNormals();
  merged.computeBoundingSphere();
  return merged;
}

/** A round blob: an icosphere whose normals stay smooth. */
export function blob(radius, detail = 1) {
  const g = new THREE.IcosahedronGeometry(radius, detail);
  const pos = g.attributes.position;
  const normal = g.attributes.normal;
  for (let i = 0; i < pos.count; i++) {
    vecP.set(pos.getX(i), pos.getY(i), pos.getZ(i)).normalize();
    normal.setXYZ(i, vecP.x, vecP.y, vecP.z);
  }
  return g;
}

/**
 * A leaf or palm frond lying along +z from the origin, with a raised middle rib.
 * rise and droop shape its arc: it climbs at first, then bends down.
 */
export function leaf(length, width, rise = 0.35, droop = 0.75, segments = 4) {
  const positions = [];
  const row = (t) => {
    const z = length * t * (1 - 0.22 * t);
    const y = length * (rise * t - droop * t * t);
    const w = width * Math.pow(Math.sin(Math.PI * (0.06 + 0.94 * t)), 0.7);
    return [[-w, y - 0.18 * w, z], [0, y, z], [w, y - 0.18 * w, z]];
  };
  for (let i = 0; i < segments; i++) {
    const a = row(i / segments);
    const b = row((i + 1) / segments);
    for (let side = 0; side < 2; side++) {
      const a0 = a[side], a1 = a[side + 1], b0 = b[side], b1 = b[side + 1];
      positions.push(...a0, ...b0, ...a1, ...a1, ...b0, ...b1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  g.computeVertexNormals();
  return g;
}
