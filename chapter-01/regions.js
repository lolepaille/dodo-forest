// Layered settings for the four island paths. The interactive props remain in islandView.
import * as T from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import kit from './regions/Stage.glb';
import valley from './regions/Valley.webp';
import grove from './regions/Grove.webp';
import lagoon from './regions/Lagoon.webp';
import peak from './regions/Mountain.webp';
import garden from './regions/Garden.webp';

const loader = new T.TextureLoader();
export const regionsReady = Promise.all([
  new GLTFLoader().parseAsync(kit.buffer.slice(kit.byteOffset, kit.byteOffset + kit.byteLength), ''),
  ...[valley, grove, lagoon, peak, garden].map(async (url) => {
    const map = await loader.loadAsync(url);
    map.flipY = false; // The glTF UV origin is at the top left.
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = 4;
    return new T.MeshBasicMaterial({ map, side: T.DoubleSide, alphaTest: 0.47, fog: false });
  }),
]);

const { sin, cos, PI } = Math;
function softMap() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 96;
  const c = canvas.getContext('2d'),
    g = c.createRadialGradient(48, 48, 0, 48, 48, 48);
  for (const [at, alpha] of [
    [0, 1],
    [0.14, 0.85],
    [0.31, 0.46],
    [0.66, 0.09],
    [1, 0],
  ])
    g.addColorStop(at, 'rgba(255,255,255,' + alpha + ')');
  c.fillStyle = g;
  c.fillRect(0, 0, 96, 96);
  return new T.CanvasTexture(canvas);
}
const glowMap = softMap();
function gleam(parent, color, x, y, z, width, height, alpha) {
  const m = new T.SpriteMaterial({
    map: glowMap,
    transparent: true,
    depthWrite: false,
    color,
    opacity: alpha,
    blending: T.AdditiveBlending,
    fog: false,
  });
  const o = new T.Sprite(m);
  o.position.set(x, y, z);
  o.scale.set(width, height, 1);
  parent.add(o);
  return o;
}
export function festival(scene) {
  const group = new T.Group();
  group.name = 'Flower lights';
  scene.add(group);
  const glow = gleam(group, 0xffad47, 0.04, 1.07, -2.95, 5.4, 3.9, 0.45);
  const stars = Array.from({ length: 22 }, (_, i) => {
    const x = -5 + (10 * ((i * 17) % 23)) / 23;
    return gleam(group, i % 3 ? 0xffdb69 : 0xfff9b5, x, 1.9, -2 + (i % 4) * 0.61, 0.25, 0.25, 0.7);
  });
  return (visible, t, band) => {
    group.visible = visible;
    if (!visible) return;
    glow.material.opacity = 0.28 + 0.034 * band + 0.04 * sin(t * 3);
    stars.forEach((o, i) => {
      o.position.y = 1.15 + (i % 6) * 0.44 + 0.32 * sin(t * 0.81 + i * 7);
      o.position.x = -5 + (10 * ((i * 17) % 23)) / 23 + 0.36 * cos(t * 0.6 + i * 4);
      o.material.opacity = 0.4 + 0.38 * sin(t * 2 + i);
      o.scale.setScalar(0.21 + 0.12 * (1 + sin(t * 3 + i * 2)) + 0.025 * band);
    });
  };
}

export function scenery(zones, assets) {
  const [kit, ...mats] = assets;
  const [valley, orchard, beach, night] = zones.slice(2);
  const [forest, gold, sea, moon, plants] = mats;
  const clock = { value: 0 };
  const part = (name) => kit.scene.getObjectByName(name).geometry;
  const wind = [];
  const panels = [];
  for (const [i, z] of [-6.35, -8, -12.4, -6.55].entries()) {
    const o = new T.Mesh(part('Panorama'), mats[i]);
    o.name = ['Valley mist', 'Orchard hills', 'Coral coast', 'Moonlit peaks'][i];
    o.position.set(0, i === 2 ? -1.03 : 0, z);
    zones[i + 2].add(o);
    panels.push(o);
  }
  // Keep the moon round when a wide display compresses the sky vertically.
  // Only the open sky needs the correction. The curved edges stay fixed.
  const summit = panels[3];
  const original = summit.geometry.attributes.position;
  summit.geometry = summit.geometry.clone();
  const vertices = summit.geometry.attributes.position;
  let lastScale = 0;
  function frameSummit(scale) {
    if (lastScale === scale) return;
    lastScale = scale;
    const ratio = (scale * 8.3 * 3) / 39;
    for (let i = 0; i < original.count; i++) {
      const x = original.getX(i),
        dx = x - 6.67;
      const sky = T.MathUtils.smoothstep(original.getY(i), 3.1, 5.48);
      const area = 1 - T.MathUtils.smoothstep(Math.abs(dx), 1.36, 5.21);
      vertices.setX(i, x + dx * (ratio - 1) * sky * area);
    }
    vertices.needsUpdate = true;
  }
  // A little movement across the horizon makes the remote layers distinct.
  for (const [m, code] of [
    [
      forest,
      `
    float water=(1.-smoothstep(.11,.19,abs(p.x-.5)))*(1.-smoothstep(.12,.32,p.y));
    diffuseColor.rgb*=1.+.12*water*sin(195.*p.y+sin(181.*p.x)+time*4.);
  `,
    ],
    [
      moon,
      `
    float cloud=exp(-110.*pow(abs(p.y-.48-.06*sin(p.x*10.+time*.08)),2.));
    diffuseColor.rgb+=vec3(.039,.045,.091)*cloud*(.65+.35*sin(p.x*26.+time*.17));
  `,
    ],
    [
      sea,
      `
    float reef=1.-smoothstep(.36,.411,p.y);
    diffuseColor.rgb*=1.+reef*(.073*sin(p.y*230.+time*3.+sin(p.x*201.)));
  `,
    ],
    [
      gold,
      `
    diffuseColor.rgb*=1.+.036*sin(p.x*51.+p.y*7.+time*.65);
  `,
    ],
  ]) {
    m.customProgramCacheKey = () => code;
    m.onBeforeCompile = (s) => {
      s.uniforms.time = clock;
      s.fragmentShader =
        'uniform float time;\n' +
        s.fragmentShader.replace(
          '#include <map_fragment>',
          '#include <map_fragment>\n{vec2 p=vec2(vMapUv.x,1.-vMapUv.y);' + code + '}',
        );
    };
  }
  function tuft(parent, name, x, z, w, h, y = 0, flip = 1, angle = 0) {
    const o = new T.Mesh(part(name), plants);
    o.position.set(x, y, z);
    o.scale.set(w * flip, h, w);
    o.rotation.y = angle;
    o.name = name;
    parent.add(o);
    if (name === 'Canopy' || name === 'Orchard') wind.push(o);
    return o;
  }
  for (const s of [-1, 1]) {
    for (const [i, x] of [4.9, 7.7, 10.9, 13.7].entries())
      tuft(valley, 'Canopy', s * x, -4.9 + 0.42 * cos(i), 4.7, 5.8 + 0.68 * sin(i * 8), 0, -s, 0.12 * s);
    tuft(valley, 'Canopy', s * 11.9, -1.25, 4.5, 5.43, 0, -s);
    tuft(orchard, 'Orchard', s * 10.64, -3.74, 7.85, 5.14, 0, -s);
    tuft(orchard, 'Orchard', s * 6.58, -6.63, 4.95, 3.4, 0, s);
    tuft(night, 'Silver', s * 10.91, -1.4, 4, 2.42, 0, s);
    for (let i = 0; i < 4; i++)
      tuft(
        night,
        'Silver',
        s * (1.22 + 3.54 * i),
        -4.7 + 0.44 * cos(i * 2 + s),
        4.48 + 0.56 * sin(i * 3 + s),
        1.77 + 0.47 * sin(i * 4.4 + s),
        0,
        i % 2 ? s : -s,
      );
  }
  tuft(orchard, 'Orchard', -0.87, -3.2, 8.55, 5.38, 0, 1);
  for (const [i, x] of [-12, -8.1, -3.25, 1.45, 7.7, 11.39].entries())
    tuft(
      beach,
      'Reef',
      x,
      -8.04 - 1.25 * sin(i * 4.2),
      [4.8, 2.8, 3.56, 2.34, 3.1, 4.6][i],
      1.15 + 0.3 * cos(i * 2),
      -0.31,
      i % 2 ? 1 : -1,
    );
  const mist = [-7, 0, 7].map((x) => gleam(valley, 0xc4f5ef, x, 1.4, -3.9, 9, 1.9, 0.26));
  const rays = [-8.6, -2.2, 5.8].map((x) => gleam(orchard, 0xffe494, x, 3.36, -2.3, 1.52, 12, 0.24));
  rays.forEach((o) => (o.material.rotation = -0.47));
  const stars = [-8, -4, 0, 4, 8].map((x) => gleam(night, 0x80deff, x, 1, -2.6, 3, 2, 0.28));
  // Folded leaves turn in three axes as they descend.
  const leaf = new T.BufferGeometry();
  leaf.setAttribute(
    'position',
    new T.Float32BufferAttribute(
      [-0.13, 0, 0, 0, 0.03, 0.058, 0.14, 0, 0, 0, 0.035, -0.058, 0, -0.025, 0],
      3,
    ),
  );
  leaf.setIndex([0, 1, 4, 1, 2, 4, 2, 3, 4, 3, 0, 4]);
  const falling = new T.InstancedMesh(leaf, new T.MeshBasicMaterial({ side: T.DoubleSide }), 22);
  falling.frustumCulled = false;
  valley.add(falling);
  const node = new T.Object3D();
  for (let k = 0; k < falling.count; k++)
    falling.setColorAt(k, new T.Color([0xffca44, 0xc9ed61, 0x8cbe46][k % 3]));
  const wings = new T.InstancedMesh(
    new T.CircleGeometry(1, 9),
    new T.MeshBasicMaterial({ side: T.DoubleSide }),
    12,
  );
  orchard.add(wings);
  wings.frustumCulled = false;
  for (let i = 0; i < 12; i++)
    wings.setColorAt(i, new T.Color([0xff702a, 0xfff4a5, 0x2fc7fc][Math.floor(i / 2) % 3]));
  return (j, t, cam) => {
    clock.value = t;
    // Keep the same framing at the top of tall displays, without cropping the foot of the painting.
    const screen = panels[j - 2];
    const portrait = T.MathUtils.smoothstep(cam.fov, 43, 68);
    screen.scale.y = T.MathUtils.lerp(
      [1.08, 0.94, 0.91, 0.71][j - 2],
      [1.32, 1.36, 1.6, 1.34][j - 2],
      portrait,
    );
    screen.position.x = cam.position.x * 0.22;
    if (j === 5) {
      frameSummit(screen.scale.y);
      screen.position.y = -0.34;
    }
    for (const o of wind)
      if (o.parent.visible)
        o.rotation.z = 0.018 * sin(t * 1.27 + o.position.x) + 0.009 * cos(t * 2.3 + o.position.x);
    if (j === 2) {
      mist.forEach((o, i) => {
        o.position.x = 7 * (i - 1) + 1.4 * sin(t * 0.27 + i);
        o.position.y = 1.31 + 0.4 * sin(t * 0.51 + i);
      });
      for (let i = 0; i < falling.count; i++) {
        const f = (t * 0.14 + i * 0.617) % 1;
        node.position.set(
          -11 + 22 * ((i * 0.381) % 1) + 0.64 * sin(f * 10 + i),
          5.5 * (1 - f),
          -2.25 + 2 * cos(i * 4.9 + f * 1.8),
        );
        node.rotation.set(f * 7 + i, f * 13, f * 6 + i);
        node.scale.setScalar(0.84 * sin(f * PI));
        node.updateMatrix();
        falling.setMatrixAt(i, node.matrix);
      }
      falling.instanceMatrix.needsUpdate = true;
    } else if (j === 3) {
      rays.forEach((o, i) => {
        o.material.opacity = 0.17 + 0.07 * cos(t * 0.84 + i);
        o.material.rotation = -0.46 + 0.05 * sin(t * 0.49 + i);
      });
      for (let i = 0; i < 6; i++) {
        const k = t * (0.79 + i * 0.035) + i * 5;
        for (let side of [-1, 1]) {
          const flap = 0.68 + sin(t * 13 + i) * 0.65;
          node.position.set(
            -10 + i * 3.94 + sin(k) * 1.35 + side * 0.075 * cos(flap),
            1.88 + 0.54 * sin(k * 1.91) + 0.16 * cos(k * 5),
            -0.67 + cos(k) * 1.08,
          );
          node.rotation.set(0.51, 0, side * flap);
          node.scale.set(0.089, 0.051, 1);
          node.updateMatrix();
          wings.setMatrixAt(2 * i + (side + 1) / 2, node.matrix);
        }
      }
      wings.instanceMatrix.needsUpdate = true;
    } else if (j === 5) stars.forEach((o, i) => (o.material.opacity = 0.21 + 0.11 * sin(t * 1.35 + i)));
  };
}
