import * as T from 'three';
import { padY } from './crossing.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import landscape from './falls.glb';
import frog from '../blender/island/rigs/Bubbles.glb';
import wing from '../blender/island/rigs/Dragonfly.glb';

const load = (data) =>
  new GLTFLoader().parseAsync(data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength), '');
export const fallsReady = Promise.all([landscape, frog, wing].map(load));
const { sin, cos, PI, min, max } = Math;
const V = (...a) => new T.Vector3(...a);
const time = { value: 0 },
  flow = { value: 0 };
function water(falling) {
  const mat = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide });
  mat.onBeforeCompile = (s) => {
    s.uniforms.clock = time;
    s.uniforms.flow = flow;
    s.vertexShader =
      'varying vec3 spot;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nspot=position;');
    s.fragmentShader =
      'uniform float clock,flow; varying vec3 spot;\n' +
      s.fragmentShader.replace(
        '#include <color_fragment>',
        '#include <color_fragment>\n' +
          (falling
            ? `float thread=sin(spot.x*45.+sin(spot.y*3.+clock*6.));
      float line=sin(spot.y*5.+clock*16.+spot.x*3.+2.*thread);
      diffuseColor.rgb+=vec3(.28,.21,.12)*smoothstep(.46,1.,line)+.11*thread;`
            : `vec2 uv=spot.xz;
      float curl=sin(uv.x*4.5+clock+sin(uv.y*2.5-clock));
      float gleam=sin(uv.y*13.+clock*1.8+curl*2.)+cos(uv.x*5.6-clock+uv.y*5.);
      float echo=sin(length(uv+vec2(0.,3.18))*11.-clock*5.+curl);
      diffuseColor.rgb*=.94+.07*curl+.05*gleam;
      diffuseColor.rgb+=smoothstep(1.68,2.,gleam)*vec3(.4,.36,.23)+smoothstep(.93,1.,echo)*.13*flow;
      diffuseColor.rgb=mix(diffuseColor.rgb*vec3(.75,.81,.84),diffuseColor.rgb,flow);`),
      );
  };
  mat.customProgramCacheKey = () => (falling ? 'falls' : 'pool');
  return mat;
}
export function buildFalls(scene, assets, palette, make, blob, carry, twig) {
  const [kit, ...friends] = assets;
  const env = kit.scene,
    get = (n) => env.getObjectByName(n);
  scene.add(env);
  env.traverse((o) => {
    if (o.isMesh) {
      o.material = palette;
      o.receiveShadow = o.castShadow = true;
    }
  });
  const pool = get('Spring'),
    wheel = get('Mill'),
    peg = get('Peg'),
    foam = get('Foam');
  peg.geometry = twig.geometry;
  pool.material = water(false);
  pool.castShadow = false;
  const curtains = [get('Curtain0'), get('Curtain1')],
    sheet = water(true);
  const lower = foam.clone();
  scene.add(lower);
  lower.position.set(24, 2.49, -4.29);
  for (const c of curtains) {
    c.material = sheet;
    c.castShadow = false;
  }
  const elbows = [get('Elbow0'), get('Elbow1')];
  const pads = [0, 1, 2, 3].map((i) => get('Pad' + i));
  for (const o of [...elbows, ...pads]) o.material = palette.clone();
  for (const [x, z, s] of [
    [20.2, 3.36, 0.64],
    [26.9, 0.06, 0.94],
    [25.8, 4.04, 0.74],
  ]) {
    const l = get('Lotus').clone();
    l.position.set(x, 0.068, z);
    l.scale.setScalar(s);
    scene.add(l);
  }
  const home = pool.clone();
  home.position.set(2.6, 0.036, -0.92);
  home.scale.set(0.22, 1, 0.19);
  scene.add(home);
  const lily = get('Lotus').clone();
  lily.position.set(3.12, 0.1, -1.15);
  lily.scale.setScalar(0.62);
  scene.add(lily);
  const reward = lily.clone();
  reward.position.set(2.17, 0.09, -0.67);
  reward.material = palette.clone();
  reward.material.emissive.setRGB(0.14, 0.29, 0.65);
  scene.add(reward);
  const actors = friends.map(({ scene: root, animations }, i) => {
    const pivot = new T.Group(),
      box = new T.Box3().setFromObject(root, true),
      ctr = box.getCenter(V()),
      sz = box.getSize(V());
    pivot.scale.setScalar((i ? 0.88 : 1.38) / max(sz.x, sz.y, 0.88 * sz.z));
    root.position.sub(V(ctr.x, box.min.y, ctr.z));
    root.traverse((o) => {
      if (o.isMesh) {
        o.frustumCulled = false;
        o.castShadow = true;
      }
    });
    pivot.add(root);
    scene.add(pivot);
    const m = new T.AnimationMixer(root);
    if (animations[0]) m.clipAction(animations[0]).play();
    return { pivot, m };
  });
  const bubbles = actors[0].pivot,
    fly = actors[1].pivot;
  const ring = new T.Mesh(
    new T.TorusGeometry(0.759, 0.039, 8, 56),
    new T.MeshBasicMaterial({ color: 0xffe253 }),
  );
  scene.add(ring);
  const golden = new T.MeshBasicMaterial({ color: 0xffc43f });
  const lit = new T.MeshBasicMaterial({ color: 0x79f7fa });
  const paths = [
    [
      [29, 4.9],
      [29, 3.34],
    ],
    [
      [29, 3.34],
      [30.6, 3.34],
    ],
    [
      [30.6, 3.34],
      [30.6, 2.52],
      [32.44, 2.42],
      [32.44, 2.18],
    ],
  ];
  const jets = paths.map((path) => {
    const curve = new T.CurvePath();
    for (let i = 1; i < path.length; i++)
      curve.add(new T.LineCurve3(V(...path[i - 1], -1.35), V(...path[i], -1.35)));
    const pipe = new T.Mesh(new T.TubeGeometry(curve, 30, 0.048, 8, false), lit);
    const bead = new T.Mesh(new T.SphereGeometry(0.093, 10, 8), new T.MeshBasicMaterial({ color: 0xffffff }));
    pipe.visible = bead.visible = false;
    scene.add(pipe, bead);
    return { curve, pipe, bead };
  });
  const gems = elbows.map((o) => {
    const g = new T.Mesh(new T.SphereGeometry(0.108, 12, 9), golden);
    g.position.copy(o.position);
    g.position.z += 0.31;
    scene.add(g);
    return g;
  });
  const spray = new T.InstancedMesh(
    new T.SphereGeometry(1, 6, 4),
    new T.MeshBasicMaterial({ color: 0xd6ffff }),
    118,
  );
  spray.frustumCulled = false;
  scene.add(spray);
  const temp = new T.Object3D();
  const ripple = new T.Mesh(
    new T.RingGeometry(0.95, 1, 48).rotateX(-PI / 2),
    new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false }),
  );
  scene.add(ripple);
  const landing = blob(19.14, -0.04, 1.1, 0.7);
  let spin = [0, 0];
  function animate(dt, t, p, step, f) {
    time.value = t;
    const wet = step >= 13,
      k = wet ? min(1, (t - f.restored) * 0.65) : 0;
    flow.value = k;
    home.visible = lily.visible = wet;
    reward.visible = wet && f.blooms === 3;
    reward.rotation.y = 0.21 * sin(2 * t);
    env.visible = p.x > 6;
    for (const { pivot } of actors) pivot.visible = p.x > 7;
    if (!env.visible) {
      for (const { pipe, bead } of jets) pipe.visible = bead.visible = false;
      lower.visible = spray.visible = ring.visible = ripple.visible = landing.visible = false;
      return;
    }
    for (const { m } of actors) m.update(dt);
    ring.visible = f.board;
    ring.position.set(29 + f.selected * 1.6, 3.34, -1.31);
    elbows.forEach((o, i) => {
      const target = (-f.turns[i] * PI) / 2;
      spin[i] += Math.atan2(sin(target - spin[i]), cos(target - spin[i])) * (1 - Math.exp(-dt * 17));
      o.rotation.z = spin[i];
      o.material.emissive.setRGB(...(f.board && !f.turns[i] ? [0.08, 0.35, 0.24] : [0, 0, 0]));
      gems[i].material = f.turns[i] ? golden : lit;
    });
    jets.forEach(({ pipe, bead, curve }, i) => {
      pipe.visible = bead.visible = (f.board || wet) && f.turns.slice(0, i).every((v) => v === 0);
      if (bead.visible) {
        // Water stops at the first gap. A rotating bend can't carry the current.
        const portion = i < 2 && f.turns[i] ? 0.5 : 1;
        pipe.geometry.setDrawRange(0, pipe.geometry.index.count * portion);
        curve.getPoint(((t * 1.23) % 1) * portion, bead.position);
      }
    });
    wheel.rotation.z -= dt * k * 1.38;
    curtains.forEach((o, i) => {
      o.visible = k > i * 0.33;
      o.scale.x = min(1, max(0.001, (k - i * 0.33) * 2));
      o.position.x = 24;
    });
    foam.visible = k > 0.48;
    lower.visible = k > 0.15;
    foam.scale.set(1.28, 0.91 + 0.32 * sin(t * 7), 1.14);
    lower.scale.y = 0.78 + 0.22 * cos(t * 8);
    const dive = f.dive ? min(1, (t - f.dive) / 1.27) : 0;
    const retreat = f.dive ? min(1, max(0, (t - f.dive - 4.4) / 1.3)) : 0;
    const endX = f.big ? 24.9 : 22.38;
    const splash = t - f.dive - 1.27;
    const landed = f.dive && dive === 1;
    bubbles.position.set(
      19.14 + (endX - 19.14) * dive,
      0.64 * (1 - dive) + sin(PI * dive) * (f.big ? 3.7 : 2.46) + (landed ? -0.23 + 0.07 * sin(6 * t) : 0),
      -0.04 - 0.83 * dive,
    );
    if (retreat > 0) {
      bubbles.position.lerp(V(19.14, 0.64, -0.04), retreat);
      bubbles.position.y += sin(PI * retreat) * 1.9;
    }
    bubbles.rotation.y =
      retreat > 0
        ? -1.45
        : dive > 0 && !landed
          ? 1.5
          : Math.max(-1.05, min(1.05, (p.x - bubbles.position.x) * 0.44));
    bubbles.rotation.z = -0.16 * sin(PI * dive);
    landing.visible = !f.dive;
    landing.position.y = 0.663;
    fly.position.set(
      f.next[0] + 0.18 * sin(t * 3),
      1.14 + 0.15 * sin(t * 5),
      f.next[1] - 0.23 + 0.18 * cos(t * 3),
    );
    fly.rotation.y = sin(t * 2);
    fly.visible = step >= 9 && p.x > 10 && !f.board && (f.pad > 0 || step < 13 || step === 14);
    pads.forEach((o, i) => {
      o.position.y = padY(i, t);
      o.rotation.z = 0.038 * sin(t * 2.5 + i);
      const mark = Math.abs(f.next[0] - o.position.x) < 0.1 && Math.abs(f.next[1] - o.position.z) < 0.1;
      o.material.emissive.setRGB(...(mark ? [0.22 + 0.1 * sin(t * 5), 0.18, 0.012] : [0, 0, 0]));
    });
    peg.visible = !f.board && (step === 11 || step === 12);
    if (step === 11) peg.position.set(29.83, 0.44 + 0.06 * sin(4 * t), 2.32);
    if (step === 12) carry(peg, 0, -0.037, 0.034);
    const burst = landed && splash < 1.3;
    spray.visible = wet;
    for (let i = 0; i < 118 && wet; i++) {
      const hit = i >= 72;
      const a = hit ? (burst ? splash / 1.3 : 0) : (t * 1.3 + i * 0.73) % 1;
      const s = hit ? (burst ? 0.067 * (1 - a) : 0) : k * 0.048;
      const dist = a * (0.7 + 0.35 * sin(i * 7)) * (f.big ? 2.2 : 1.35);
      if (hit)
        temp.position.set(
          endX + cos(i * 7) * dist,
          0.06 + 4 * a * (1 - a) * (1.1 + sin(i * 8)) * (f.big ? 1.48 : 0.74),
          -0.87 + sin(i * 7) * dist,
        );
      else
        temp.position.set(
          24 + 1.97 * sin(i * 26),
          0.12 + sin(a * PI) * (0.68 + 0.33 * sin(i)),
          -2.68 + a * 0.87,
        );
      temp.scale.set(s, s * 1.5, s);
      temp.updateMatrix();
      spray.setMatrixAt(i, temp.matrix);
    }
    spray.instanceMatrix.needsUpdate = true;
    ripple.visible = !!(landed && splash < 2.5);
    if (ripple.visible) {
      ripple.position.set(endX, 0.082, -0.87);
      ripple.scale.setScalar(0.45 + splash * 1.18);
      ripple.material.opacity = 1 - splash / 2.5;
    }
  }
  return animate;
}
