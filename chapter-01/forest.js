import gala from './regions/Gala.webp';
import { festival } from './regions.js';
// Didi's home. All surfaces are in world space so the overhanging roots,
// low plants and the distant cascade move separately as the camera follows her.
import * as T from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import home from './forest/Home.webp';
import jungle from './forest/Forest.webp';
import verge from './forest/Verge.webp';

const loader = new T.TextureLoader();
export const forestReady = Promise.all(
  [home, jungle, verge, gala].map(async (src) => {
    const map = await loader.loadAsync(src);
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = 4;
    return new T.MeshBasicMaterial({ map, side: T.DoubleSide, alphaTest: 0.42, fog: false });
  }),
);

const { sin, cos, exp, abs } = Math;
const mound = (n) => exp(-n * n);
export function relief(nx, ny, point, rect = [0, 0, 1, 1]) {
  const g = new T.PlaneGeometry(1, 1, nx, ny);
  const { position, uv } = g.attributes;
  const [x, y, w, h] = rect;
  for (let i = 0; i < position.count; i++) {
    const u = uv.getX(i),
      v = uv.getY(i);
    position.setXYZ(i, ...point(u, v));
    uv.setXY(i, x + w * u, 1 - y - h * (1 - v));
  }
  return g;
}

export function plantForest(scene, materials, blob) {
  const [bark, forest, leaves, evening] = materials;
  const firelights = festival(scene);
  const add = (name, g, m) => {
    const o = new T.Mesh(g, m);
    o.name = name;
    scene.add(o);
    return o;
  };
  // Left and right edges fold around the stage for angled dialogue shots.
  add(
    'Cascade',
    relief(92, 8, (u, v) => {
      const x = (u - 0.5) * 36;
      const curve = Math.max(0, abs(x) - 13);
      return [x + 1.25, 12 * v - 0.65, -8.44 + curve * 0.78 + Math.max(0, 0.12 - v) * 14];
    }),
    forest,
  );
  // Fold a shaded stretch of the distant foliage around the west edge,
  // where the camera looks behind the banana plant at the hidden flower.
  add(
    'Western grove',
    relief(
      20,
      4,
      (u, v) => [-13.52 - 0.32 * sin(u * Math.PI), v * 8.5 - 0.7, 9.15 - u * 16.82],
      [0.5, 0.12, 0.466, 0.88],
    ),
    forest,
  );
  const makeTrunk = (height) =>
    relief(78, 48, (u, v) => {
      const x = (u - 0.5) * 9.26;
      const y = v * 6.2 - 0.23;
      const roots = mound((abs(x) - 1.84) / 0.61) * mound(y / 1.88);
      const canopy = Math.max(0, v - 0.36);
      return [
        x * (1 + canopy * 0.63) + 0.01,
        y + canopy * 3.81 + Math.max(0, v - 0.91) * height,
        -3.88 + roots * 0.94 + 0.48 * mound(y / 0.84) - 0.84 * canopy,
      ];
    });
  const trunk = makeTrunk(0),
    canopy = makeTrunk(37);
  const tree = add('SingingTree', trunk, bark);
  blob(0, -3.18, 10.6, 3.85, 0.84);
  for (const x of [-1.86, 1.86]) blob(x, -2.54, 2.93, 1.63, 0.76);

  const garden = [];
  // Rectangles exclude neighbouring plants, including mipmap margins.
  const plants = [
    [18, 14, 727, 447],
    [778, 20, 741, 438],
    [12, 509, 738, 458],
    [781, 534, 734, 431],
  ];
  function bed(kind, x, z, w, angle = 0, scale = 1) {
    const [left, top, width, height] = plants[kind];
    const h = ((w * height) / width) * scale;
    garden.push(
      relief(
        9,
        5,
        (u, v) => {
          const side = (u - 0.5) * w;
          const front = w * (0.13 * sin(Math.PI * u) - 0.065 * v);
          return [
            x + side * cos(angle) + front * sin(angle),
            v * h - 0.058 + 0.04 * sin(u * 19 + x) * (1 - v),
            z - side * sin(angle) + front * cos(angle),
          ];
        },
        [left / 1536, top / 1024, width / 1536, height / 1024],
      ),
    );
    if (z > -5) blob(x, z, w * 1.36, w * 0.49, 0.56);
  }
  for (const args of [
    [3, -12.5, -5.35, 3.4, 0.17],
    [3, -9.1, -5.28, 3.36, 0.15],
    [1, -6.79, -5.6, 2.74, 0.17],
    [3, -4.82, -5.88, 2.93, 0.2],
    [3, -4.61, -4.06, 2.07, -0.1, 0.85],
    [3, -2.66, -5.74, 3.13, 0.13],
    [3, 3.86, -5.59, 3.41, -0.2],
    [1, 6.11, -5.63, 3.54, -0.18],
    [3, 8.6, -5.64, 3.7, -0.23],
    [2, 11, -5.66, 3.4, -0.17],
    [2, -13, -2, 3, 0.61],
    [3, -12.7, 1, 3, 0.77],
    [0, -12.9, 3.3, 2.55, 0.79],
    [1, -12.5, 4.9, 2.55, 0.68],
    [1, -11, -3.73, 3.9],
    [2, -9.3, -3.88, 2.3],
    [0, -10.2, -2.62, 1.87],
    [3, -8.13, -3.1, 2.72],
    [3, -8.89, -1.38, 1.46, 0.11],
    [1, -6.97, -3.77, 2.46],
    [0, -5.36, -2.97, 1.93, 0.13],
    [3, -4.71, -2.45, 1.22, 0.26],
    [2, -3.94, -3.08, 1.45, 0.28],
    [3, -2.3, -2.83, 1.34, 0.11],
    [3, 1.53, -2.61, 0.92, -0.09],
    [1, 2.51, -2.88, 1.66, -0.35],
    [0, 3.92, -2.76, 2.02, -0.24],
    [2, 5.55, -3.33, 2.91, -0.26],
    [3, 6.6, -2.86, 1.85],
    [1, 7.28, -4.09, 3.13],
    [2, 9.38, -4.06, 2.86],
    [3, 9.87, -2.74, 1.89],
    [0, 11.33, -2.92, 2.63, -0.31],
    [2, 12.83, -2.74, 3.81, -0.33, 1.12],
    [1, 12.86, -1.46, 2.7, -0.46],
    [3, 14.51, -1.12, 3.04, -0.46],
    [3, 15.73, -1.42, 2.98, -0.62],
    [1, -10.94, 5.86, 2.17],
    [0, -8.9, 5.93, 1.93],
    [3, -6.83, 6.05, 2.44],
    [2, -4.41, 6.32, 1.82],
    [3, -2.72, 6.05, 2.78],
    [1, -0.56, 6.3, 1.7],
    [3, 1.54, 6.29, 2.35],
    [0, 3.8, 6.24, 2.19],
    [2, 5.8, 6.15, 1.66],
    [1, 7.28, 6.15, 2.28],
    [3, 9.21, 6.14, 2.02],
    [0, 11.11, 6.38, 1.85],
    [3, 12.81, 6.31, 2.9],
  ])
    bed(...args);
  add('Hibiscus and ferns', mergeGeometries(garden), leaves);
  const rain = new T.Color(0x756892),
    day = new T.Color(),
    haze = new T.Color(0xdaf2ff);
  // Moving catchlights on the two cascades. Restrict the shimmer to
  // reflected blue-white water, leaving the adjacent rocks still.
  const clock = { value: 0 };
  forest.onBeforeCompile = (s) => {
    s.uniforms.forestTime = clock;
    s.fragmentShader =
      'uniform float forestTime;\n' +
      s.fragmentShader.replace(
        '#include <map_fragment>',
        `
      #include <map_fragment>
      vec2 p = vMapUv;
      float area=(1.-smoothstep(.052,.079,abs(p.x-.282)))*(1.-smoothstep(.15,.21,abs(p.y-.337)));
      float cool=smoothstep(-.04,.016,diffuseColor.b-diffuseColor.r)*smoothstep(.1,.48,diffuseColor.b);
      float ripple=sin(247.*p.y+forestTime*7.+sin(p.x*311.)*2.);
      diffuseColor.rgb *= 1. + area*cool*(.19*ripple+.07*sin(p.x*439.+p.y*67.+forestTime*4.));
    `,
      );
  };
  return (night, time, showConcert, band) => {
    tree.material = showConcert ? evening : bark;
    tree.geometry = showConcert ? canopy : trunk;
    firelights(showConcert, time, band);
    clock.value = time;
    bark.color.copy(day).lerp(rain, night);
    leaves.color.copy(bark.color);
    forest.color.copy(haze).lerp(rain, night);
    if (showConcert) {
      forest.color.set(0x535399);
      leaves.color.set(0x9481c8);
    }
  };
}

// Sunlight under a broken canopy. A separate random stream keeps collectibles
// and the other regions independent of the placement of individual leaves.
export function paintFloor(c) {
  let seed = 30377;
  const rand = () => ((seed = Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  function spot(x, z, rx, rz, color) {
    c.save();
    c.translate(x, z);
    c.rotate(-0.38);
    c.scale(rx, rz);
    const gradient = c.createRadialGradient(0, 0, 0, 0, 0, 1);
    gradient.addColorStop(0, color);
    gradient.addColorStop(1, color.slice(0, 7) + '00');
    c.fillStyle = gradient;
    c.fillRect(-1, -1, 2, 2);
    c.restore();
  }
  for (let i = -13; i <= 14; i += 1.6) {
    spot(i, -5.7, 4.5, 2.88, '#145835ce');
    spot(i, -3.4, 4.6, 3.22, '#184834ab');
    spot(i, 6.2, 4.1, 2.48, '#124c468e');
  }
  for (let i = 0; i < 52; i++) {
    const x = rand() * 25 - 12,
      z = rand() * 8 - 2.2;
    spot(x, z, 2.51, 1.04, '#4d45383e');
    for (let j = 0; j < 17; j++) {
      const a = rand() * 2 - 1;
      spot(x + a, z - a * 0.4 + rand() * 0.54, 0.26 + rand() * 0.34, 0.09 + rand() * 0.13, '#fff3aad8');
    }
  }
  const clearingSeed = seed;
  for (let i = 14.8; i <= 35; i += 1.65) {
    spot(i, -2.34, 3.46, 2.02, '#073e38ac');
    spot(i, 6.32, 3.77, 2.44, '#0b423dbf');
  }
  for (let i = 0; i < 48; i++) {
    const x = rand() * 19 + 14,
      z = rand() * 7.5 - 1.7;
    spot(x, z, 2.1, 0.77, '#46413130');
    for (let j = 0; j < 9; j++) {
      const a = rand() * 1.67 - 0.83;
      spot(x + a, z - a * 0.37 + rand() * 0.33, 0.24 + rand() * 0.21, 0.07 + rand() * 0.11, '#fffcc09f');
    }
  }
  seed = clearingSeed;
  // A few fallen petals pick up the colours of the nearest hibiscus.
  function petals(x, z) {
    for (let j = 0; j < 4; j++) {
      c.save();
      c.translate(x + rand() * 0.86 - 0.43, z + rand() * 0.62 - 0.31);
      c.rotate(rand() * 6.28);
      const s = 0.052 + 0.073 * rand();
      c.scale(s, s);
      c.fillStyle = '#65312c66';
      c.beginPath();
      c.ellipse(0, 0.18, 1.16, 0.57, 0, 0, Math.PI * 2);
      c.fill();
      const g = c.createLinearGradient(-1, -0.5, 0.6, 0.6);
      g.addColorStop(0, '#ffcf69');
      g.addColorStop(0.4, '#fd6041');
      g.addColorStop(1, '#a71c29');
      c.fillStyle = g;
      c.beginPath();
      c.moveTo(-1.1, 0);
      c.bezierCurveTo(0.44, -0.86, 1.2, -0.74, 1.03, 0.1);
      c.bezierCurveTo(0.86, 0.7, -0.32, 0.68, -1.1, 0);
      c.fill();
      c.restore();
    }
  }
  for (const [x, z] of [
    [-5, 0.1],
    [-3.3, 0.6],
    [-1.96, 2.6],
    [2.28, 1.73],
    [4.46, -0.37],
    [9.52, -0.17],
    [-9.8, -0.13],
  ])
    petals(x, z);
  for (let i = 0; i < 520; i++) {
    const x = rand() * 24 - 12,
      z = rand() * 8 - 2.3;
    c.fillStyle = i % 7 === 0 ? '#c2693f9c' : '#ffeebe96';
    c.beginPath();
    c.ellipse(x, z, 0.027 + rand() * 0.058, 0.012 + rand() * 0.018, rand() * 1.3 - 0.65, 0, Math.PI * 2);
    c.fill();
  }
  for (const [x, z] of [
    [14.8, 1.2],
    [17.46, 0.53],
    [18.4, 3.13],
    [29.12, 1.3],
    [30.46, 2.77],
    [32.24, 0.49],
  ])
    petals(x, z);
}

// Colour variation follows the actual surfaces of the nest and log. The
// removable patch shares the weave so both pieces line up during repairs.
export function fibres(mesh, wood = false) {
  const material = mesh.material.clone();
  mesh.material = material;
  material.customProgramCacheKey = () => (wood ? 'forest-bark' : 'forest-straw');
  material.onBeforeCompile = (s) => {
    s.vertexShader =
      'varying vec3 localSite;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nlocalSite = position;');
    s.fragmentShader =
      'varying vec3 localSite;\n' +
      s.fragmentShader.replace(
        '#include <color_fragment>',
        '#include <color_fragment>\n' +
          (wood
            ? `
      float a = atan(localSite.y-.3, localSite.x+.065);
      float w = localSite.z*1.7;
      float bark = a*32.+4.*sin(w+a)+1.6*cos(a*8.+w*2.)+.45*sin(w*8.+a*13.);
      float groove=smoothstep(.52,1.,sin(bark));
      float glint=smoothstep(.7,1.,cos(bark));
      float moss=smoothstep(.03,.105,diffuseColor.g-diffuseColor.r);
      float noise=sin(251.*localSite.x)*cos(176.*localSite.z);
      float edge=1.-smoothstep(2.16,2.18,abs(localSite.z));
      float cut=1.-.39*groove+.15*glint+.065*sin(3.*bark);
      diffuseColor.rgb*=mix(1.,mix(cut,.79+.14*noise+.12*sin(w*23.+a*44.),moss),edge);
    `
            : `
      float r=length(localSite.xz*vec2(.81,1.));
      float a=atan(localSite.x,localSite.z);
      float spiral=r*93.+a+4.*sin(6.*a+localSite.y*29.)+sin(21.*a);
      float thread=sin(spiral+sin(a*3.)+2.*sin(localSite.y*100.));
      float core=1.-smoothstep(.083,.125,diffuseColor.g);
      float shine=.93+.135*thread+.073*cos(2.*spiral);
      vec3 straw=vec3(.24,.087,.014)*shine;
      diffuseColor.rgb=mix(diffuseColor.rgb*(1.14+.14*thread),straw,core*.69);
    `),
      );
  };
}
