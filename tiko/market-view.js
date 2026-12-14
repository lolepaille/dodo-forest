import * as T from 'three';
import { V, scene, cam, lightAt, paint, blob, pal, load, craft, clamp, tiko, ready } from './world.js';
import stalls from './Market.glb';
import pickups from '../blender/pickups/pickups.glb';
import gecko from '../blender/island/rigs/Ziggy.glb';
import butterfly from '../blender/island/rigs/Butterfly.glb';
const { sin, cos, PI } = Math;
export const dyes = ['#d63638', '#204daa', '#ffce28', '#3aae64'];
export const spools = [-1.9, 5.7, -5.7, 1.9];
export const marketArt = Promise.all([ready, load(stalls), load(pickups), load(gecko), load(butterfly)]);
function paving() {
  let seed = 13;
  const r = () => (seed = Math.imul(seed, 16807) >>> 0) / 4294967296;
  const tex = paint(1024, 1024, (c) => {
    c.fillStyle = '#bd8263';
    c.fillRect(0, 0, 1024, 1024);
    for (let j = 0; j < 16; j++)
      for (let i = -1; i < 11; i++) {
        const x = i * 102.4 + (j % 2) * 51.2,
          y = j * 64;
        c.fillStyle = ['#eaba83', '#e9ba87', '#e6ac74', '#f4c482', '#f8cd95'][Math.floor(r() * 5)];
        c.beginPath();
        c.roundRect(x + 1, y + 1, 101, 62, 5);
        c.fill();
        c.fillStyle = '#fff4bf91';
        c.fillRect(x + 6, y + 2, 89, 2);
        for (let n = 0; n < 65; n++) {
          c.fillStyle = n % 2 ? '#b85a3818' : '#fff4c335';
          c.beginPath();
          c.ellipse(x + r() * 102, y + r() * 64, 1 + r() * 12, 1 + r() * 4, r() * 0.4, 0, 2 * PI);
          c.fill();
        }
      }
    c.fillStyle = '#6855904f';
    for (let i = -1; i < 3; i++) {
      c.beginPath();
      c.moveTo(-1, i * 512 + 387);
      c.lineTo(1025, i * 512 - 126);
      c.lineTo(1025, i * 512 + 108);
      c.lineTo(-1, i * 512 + 620);
      c.fill();
    }
    for (let i = 0; i < 2400; i++) {
      c.fillStyle = i % 3 ? '#ffeab035' : '#95504719';
      c.beginPath();
      c.ellipse(r() * 1024, r() * 1024, 2 + r() * 39, 1 + r() * 7, -0.44, 0, 2 * PI);
      c.fill();
    }
  });
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.repeat.set(4, 10);
  return tex;
}
function attach(parent, mesh, x, y, z, scale = 1, yaw = 0) {
  mesh.position.set(x, y, z);
  mesh.scale.setScalar(scale);
  mesh.rotation.set(0, yaw, 0);
  parent.add(mesh);
  return mesh;
}
function solid(parent, geo, color, x, y, z) {
  const m = new T.Mesh(geo, new T.MeshLambertMaterial({ color }));
  m.castShadow = true;
  return attach(parent, m, x, y, z);
}
export function marketView([_, kit, goods, zig, fly]) {
  const root = new T.Group(),
    lane = new T.Group(),
    loft = new T.Group(),
    track = new T.Group();
  root.add(lane, loft, track);
  root.visible = false;
  scene.add(root);
  const bird = tiko.root;
  function prop(g, name, ...args) {
    const mesh = (kit.scene.getObjectByName(name) || goods.scene.getObjectByName(name)).clone();
    mesh.castShadow = !mesh.material.map || name === 'Mango';
    return attach(g, mesh, ...args);
  }
  const atlas = kit.scene.getObjectByName('Alouda').material.map.image;
  for (const name of ['Hall', 'Kite', 'Alouda', 'Silk', 'Bouquet', 'Produce']) {
    const m = kit.scene.getObjectByName(name),
      map = m.material.map;
    map.anisotropy = 8;
    m.material = new T.MeshBasicMaterial({ map, alphaTest: 0.46, side: T.DoubleSide, fog: false });
  }
  const ground = attach(
    root,
    new T.Mesh(new T.PlaneGeometry(40, 100), new T.MeshLambertMaterial({ map: paving(), color: 0xe9e3fb })),
    0,
    0,
    -35,
  );
  ground.receiveShadow = true;
  ground.rotation.x = -PI / 2;
  const hall = prop(root, 'Hall', 0, -3.3, -13, 1.27);
  function stall(g, name, x, z, scale = 1, a = 0) {
    prop(g, name, x, -0.034, z, scale, a);
    blob(g, x, z + 0.38, 6.5 * scale, 2.28, 0.58).rotation.z = a;
  }
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * 5.25;
    stall(lane, ['Produce', 'Alouda', 'Silk', 'Bouquet'][i], x, -2.1);
    stall(loft, i % 2 ? 'Bouquet' : 'Produce', x, -4.4, 0.97);
  }
  for (const x of [-10.5, -5.25, 0, 5.25, 10.5]) {
    prop(lane, 'Pier', x, 0, -1.79);
    prop(loft, 'Pier', x, 0, -3.9);
  }
  const gecko = pal(lane, zig, 7.52, 0.03, 1.64, -0.55);
  blob(lane, 7.52, 0.08, 2.25, 1.35);
  const moth = pal(lane, fly, 7, 1.8, 0, 0.73, 0.3);
  for (const [i, x] of [-9.1, -7.94, 8.98].entries()) {
    prop(lane, 'Basket', x, 0.05, -0.79, 0.54);
    for (let j = 0; j < 4; j++)
      prop(
        lane,
        i === 2 ? 'Bloom0' : 'Mango',
        x + 0.23 * cos(j * 2.1),
        j === 3 ? 0.57 : 0.36,
        -0.82 + 0.21 * sin(j * 2.1),
        i === 2 ? 1 : 0.55,
        j,
      );
  }
  // A row of real wooden reels. A gold button rises on each completed reel.
  const flags = spools.map((x, i) => {
    const g = attach(loft, new T.Group(), x, 0, -0.45);
    blob(loft, x, -0.45, 2.91, 1.68);
    for (const y of [0.12, 1.32]) {
      solid(g, new T.CylinderGeometry(0.67, 0.68, 0.18, 28), 0x914822, 0, y, 0);
      solid(g, new T.CylinderGeometry(0.68, 0.68, 0.08, 28), 0xce8542, 0, y + 0.024, 0);
      solid(g, new T.CylinderGeometry(0.68, 0.68, 0.024, 28), 0xffc462, 0, y + 0.072, 0);
    }
    solid(g, new T.CylinderGeometry(0.19, 0.21, 0.15, 24), 0x6b3719, 0, 1.44, 0);
    solid(g, new T.CylinderGeometry(0.56, 0.56, 1.12, 28), dyes[i], 0, 0.7, 0);
    for (let j = 0; j < 9; j++) {
      const loop = solid(g, new T.TorusGeometry(0.546, 0.038, 6, 28), dyes[i], 0, 0.31 + 0.104 * j, 0);
      loop.rotation.x = PI / 2 + 0.06 * sin(j);
    }
    const button = solid(g, new T.CylinderGeometry(0.36, 0.36, 0.12, 24), 0xffc555, 0, 1.61, 0);
    button.rotation.x = PI / 2;
    button.rotation.z = 0.1;
    solid(button, new T.TorusGeometry(0.303, 0.024, 7, 32), 0xe19325, 0, 0, 0).rotation.x = PI / 2;
    for (let k = 0; k < 4; k++)
      solid(
        button,
        new T.CylinderGeometry(0.048, 0.048, 0.13, 10),
        0x9e4616,
        0.14 * cos((k * PI) / 2),
        0,
        0.14 * sin((k * PI) / 2),
      );
    return button;
  });
  const cart = attach(root, new T.Group(), 0, 0, 0);
  prop(cart, 'Trolley', 0, 0, 0);
  const wheels = [];
  for (const s of [-1, 1]) {
    for (const d of [-1, 1]) wheels.push(prop(cart, 'TrolleyWheel', s * 0.806, 0.27, d * 0.49));
    for (let i = 0; i < 3; i++) prop(cart, 'Mango', s * 0.53, 0.92 + i * 0.037, (i - 1) * 0.4, 0.56, i + 0.5);
  }
  const pennant = attach(cart, craft.getObjectByName('Pennant').clone(), 0.76, 0.26, 0.057, 0.78);
  pennant.frustumCulled = false;
  pennant.morphTargetInfluences = craft.getObjectByName('Pennant').morphTargetInfluences;
  const shade = blob(root, 0, 0, 1.53, 1.18);
  const cartShade = blob(root, 0, 0, 2.95, 2.51);
  // The arcade repeats in 5.25 m bays. Hide the spent bays behind the camera.
  const bays = [];
  for (let j = 0; j < 16; j++) {
    const bay = attach(track, new T.Group(), 0, 0, 5.25 - j * 5.25);
    bays.push(bay);
    for (const s of [-1, 1]) {
      stall(bay, ['Produce', 'Bouquet', 'Silk', 'Produce'][(j + (s + 1)) % 4], s * 4.55, 0, 1, -s * 1.43);
      prop(bay, 'Pier', s * 4.05, 0, 2.58, 1, (-s * PI) / 2);
    }
  }
  const course = [0, -1, 0, 1, 1, 0, -1, -1, 0, 1, 0, -1];
  const items = course.map((line, i) => {
    const obstacle = i % 3 === 2;
    const g = attach(track, new T.Group(), line * 2, 0, -8 - 4.82 * i);
    g.userData.lane = line * 2;
    const item = prop(g, obstacle ? 'Basket' : 'Mango', 0, obstacle ? 0.08 : 1, 0, obstacle ? 0.66 : 1.29);
    blob(g, 0, 0, 2.3, 1.54);
    if (!obstacle) {
      const hoop = solid(g, new T.TorusGeometry(0.65, 0.024, 7, 38), 0xffdc56, 0, 1, 0);
      hoop.castShadow = false;
    }
    return { g, item, obstacle };
  });
  const kiteGroup = attach(root, new T.Group(), 0, 3, -4);
  const sail = prop(kiteGroup, 'Kite', 0.058, -0.965, 0);
  const knot = V(-0.06, 0.95, 0.24);
  const thread = new T.Line(
    new T.BufferGeometry().setFromPoints([V(), V()]),
    new T.LineBasicMaterial({ color: 0x673e24 }),
  );
  thread.frustumCulled = false;
  root.add(thread);
  const dustPos = [];
  for (let i = 0; i < 120; i++) dustPos.push(9 * sin(i * 138), 3 * cos(i * 2.15), 4 * sin(i * 3.31));
  const dust = attach(
    root,
    new T.Points(
      new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(dustPos, 3)),
      new T.PointsMaterial({ size: 0.027, color: 0xfff6ae, transparent: true, opacity: 0.8 }),
    ),
    0,
    2.8,
    0,
  );
  function frame(area, t, progress) {
    const ride = area === 'ride',
      end = area === 'kite',
      z = ride || end ? cart.position.z : 0;
    lane.visible = area === 'market';
    loft.visible = area === 'loft';
    track.visible = ride || end;
    shade.visible = !track.visible;
    cart.visible = cartShade.visible = track.visible || (loft.visible && progress === 4);
    kiteGroup.visible = thread.visible = end;
    lightAt(z);
    const { x, z: pz } = bird.position;
    shade.position.set(x, 0.016, pz);
    if (!track.visible) {
      const a = clamp(x, -8.13, 8.13);
      cam.position.set(a, 2.49 + 0.11 * pz, 8.16 + 0.79 * pz);
      cam.lookAt(a, 1.47, cam.position.z - 8.2);
      cart.position.set(0, 0, 0.22);
      cart.rotation.set(0, 0.37, 0);
      gecko.rotation.y = -0.35 + 0.26 * sin(t);
      moth.position.set(7.22 + 1.5 * sin(t * 1.36), 2.1 + 0.53 * sin(t * 2.6), 0.52 * cos(t * 0.95));
      moth.rotation.y = cos(t * 1.36);
      flags.forEach((b, i) => {
        b.visible = progress > i;
        b.position.y = 1.82 + 0.092 * sin(4 * t + i);
      });
    } else {
      for (const bay of bays) bay.visible = bay.position.z < z + 7 && bay.position.z > z - 32;
      if (ride) {
        const d = Math.max(6.65, 4.3 / cam.aspect);
        cam.position.set(cart.position.x * 0.56, 3.25 + 0.23 * (d - 6.65), z + d);
        cam.lookAt(0, 1.12, z - 4);
      } else {
        const d = Math.max(7.36, 4.1 / cam.aspect);
        cam.position.set(0, 2.15, z + d);
        cam.lookAt(0, 2.04, z - 2.6);
        const size = cam.aspect < 0.92 ? 1.09 : 0.89;
        kiteGroup.scale.setScalar(size);
        kiteGroup.position.set(
          sin(t * 1.55) * (cam.aspect < 0.92 ? 0.29 : 0.52),
          (cam.aspect < 0.92 ? 3.46 : 2.94) + 0.1 * cos(t * 1.76),
          z - 3.24,
        );
        kiteGroup.rotation.set(0.15, 0.21 * sin(t * 1.11), 0.17 * sin(t * 1.7));
        const v = thread.geometry.attributes.position;
        const origin = cart.localToWorld(V(0.74, 0.94, -0.68));
        v.setXYZ(0, ...origin.toArray());
        v.setXYZ(1, ...sail.localToWorld(knot.clone()).toArray());
        v.needsUpdate = true;
      }
    }
    cartShade.position.set(cart.position.x, 0.014, cart.position.z);
    const depth = ride ? 22 : 13;
    const distance = cam.position.z - z + depth;
    const halfHeight = distance * Math.tan((cam.fov * PI) / 360);
    const scale = Math.max(ride ? 1.64 : 1.27, (halfHeight * cam.aspect) / 15.3, (halfHeight + 5.2) / 16);
    hall.scale.setScalar(scale);
    hall.position.set(cam.position.x * 0.76, ride ? -2.68 * scale : -2.55 * scale, z - depth);
    dust.position.set(cam.position.x + sin(t * 0.24), 2.7 + sin(t * 0.53) * 0.35, z - 0.8);
    cam.updateMatrixWorld();
  }
  return { root, cart, items, frame, atlas, wheels };
}
