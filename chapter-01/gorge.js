// The central rock shelf and the top of the water mesh meet at the same
// world-space height. The shelf stays visible while the mill is stopped.
import * as T from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { relief } from './forest.js';
import rocks from './falls/Gorge.webp';
import cascade from './falls/Water.webp';
import crown from './falls/Canopy.webp';
import bank from './falls/Bank.webp';

const load = new T.TextureLoader();
export const gorgeReady = Promise.all(
  [rocks, cascade, bank, crown].map(async (path) => {
    const texture = await load.loadAsync(path);
    texture.colorSpace = T.SRGBColorSpace;
    texture.anisotropy = 4;
    return texture;
  }),
);
const { sin, cos, PI, abs } = Math;
const { smoothstep } = T.MathUtils;

function material(map) {
  return new T.MeshBasicMaterial({ map, fog: false, side: T.DoubleSide, alphaTest: 0.44 });
}

// The translucent fringe on the cutout sheets was matted against white.
// Cut the neutral matte in the material before the alpha test.
function foliage(texture) {
  const m = material(texture);
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace(
      '#include <map_fragment>',
      `
    #include <map_fragment>
    float matte = min(diffuseColor.r,min(diffuseColor.g,diffuseColor.b));
    if (matte>.49) discard;
    if (matte>.26 && max(diffuseColor.r,max(diffuseColor.g,diffuseColor.b))-matte<.30) discard;
    diffuseColor.rgb-=vec3(.66,.54,.75)*max(0.,matte-.09);
    `,
    );
  };
  return m;
}

function shelf(scene, texture, crownMap) {
  const g = relief(144, 60, (u, v) => {
    const x = (u - 0.5) * 27.4;
    // The ledges in the painted rock face are 305 and 98 pixels down.
    const y = v < 0.58 ? v * 4.55 - 0.24 : v < 0.86 ? (v - 0.58) * 10.18 + 2.399 : (v - 0.86) * 20 + 5.25;
    const shelf = smoothstep(v, 0.57, 0.614);
    const bank = smoothstep(abs(x), 2.16, 6.9);
    const z =
      -3.5 -
      1.43 * shelf -
      0.61 * v -
      0.25 * smoothstep(v, 0.86, 0.93) +
      bank * (0.24 * sin(2 * x) + 0.13 * cos(x * 3));
    return [
      24 + x,
      y,
      z + Math.max(x - 10, 0) * 0.56 + 1.56 * smoothstep(-x, 4.18, 6.9) - 5.54 * smoothstep(-x, 8.92, 13.15),
    ];
  });
  const o = new T.Mesh(g, material(texture));
  o.name = 'Gorge';
  scene.add(o);
  // The overhead boughs roll forward over the camera, also on tall screens.
  const roof = relief(110, 30, (u, v) => {
    const x = (u - 0.5) * 28;
    const base = 4.34 + 1.35 * Math.cos(x * 0.37) + 0.26 * sin(x * 1.53);
    return [24 + x, base + (v - 0.26) * 9.8, -2.97 + 9.43 * smoothstep(v, 0.36, 1)];
  });
  const canopy = new T.Mesh(roof, foliage(crownMap));
  canopy.name = 'Overhang';
  scene.add(canopy);
  const upper = new T.Mesh(
    relief(48, 10, (u, v) => [10 + 28 * u, 7.49 + 10 * v, -6.43], [0, 0.13, 1, -0.13]),
    material(texture),
  );
  scene.add(upper);
  const wall = new T.Mesh(
    relief(
      24,
      7,
      (u, v) => [35.61 + 0.29 * sin(PI * u), v * 9.3 - 0.49, -4.28 + u * 13.25],
      [0.03, 0.016, 0.31, 0.98],
    ),
    o.material,
  );
  scene.add(wall);
}

function banks(scene, atlas, blob) {
  const beds = [];
  const rects = [
    [4, 187, 760, 287],
    [780, 6, 752, 497],
    [8, 563, 755, 428],
    [779, 518, 735, 469],
  ];
  function place(kind, x, y, z, width, yaw = 0, stretch = 1) {
    const [left, top, w, h] = rects[kind];
    const height = ((abs(width) * h) / w) * stretch;
    beds.push(
      relief(
        18,
        12,
        (u, v) => {
          const q = (u - 0.5) * width;
          const depth = abs(width) * (0.089 * sin(PI * u) - 0.078 * v + 0.021 * sin(6.28 * u + 1.53 * v));
          const base = 0.03 * sin(19 * u + x);
          return [
            x + q * cos(yaw) + depth * sin(yaw),
            y + v * height + base,
            z - q * sin(yaw) + depth * cos(yaw),
          ];
        },
        [left / 1536, top / 1024, w / 1536, h / 1024],
      ),
    );
    if (y < 0.03 && z > -3 && (x < 18.2 || x > 29.24)) blob(x, z, abs(width) * 1.08, 1.29, 0.55);
  }
  // A separate plane of half-height columns on each side of the waterfall.
  for (const row of [
    [1, 14.59, -0.12, -1.59, -6.35, 0.09, 1.34],
    [3, 15.13, -0.24, -1.45, 5.76, 0.02, 1.22],
    [2, 12.57, -0.14, -0.95, -2.5, 0.29, 1.15],
    [3, 19.36, -0.19, -2.82, -4.63, 0.12, 1.06],
    [0, 20.23, -0.15, -2.42, 3.8, 0.27],
    [2, 19.27, -0.13, -1.84, 2.65, 0.19],
    [0, 16.96, -0.11, -1.35, 3.61, 0.13],
    [2, 15.86, -0.11, -0.72, 2.77, 0.19],
    [2, 13.05, -0.19, -0.54, 2.15, 0.35],
    [3, 27.62, -0.11, -3.29, 4.21, -0.13, 1.36],
    [2, 27.64, -0.08, -2.65, 2.59, -0.15],
    [0, 27.42, -0.17, -2.2, 3.37, -0.29],
    [1, 31.96, -0.18, -3.38, 7.13, -0.01, 1.45],
    [3, 32.36, -0.2, -2.58, -5.46, -0.16, 1.36],
    [1, 34.97, -0.18, -1.77, 5.24, -0.52, 1.42],
    [0, 30.05, -0.21, -2.33, 3.83, -0.05],
    [2, 33.74, -0.13, -1.37, 3.05, -0.12],
    [0, 34.47, -0.19, 1.38, 3.84, -1.05],
    [2, 34.33, -0.09, 3.53, 2.13, -1],
    [3, 34.88, -0.28, 5.97, 3.57, -0.67],
    [0, 33.56, -0.09, 6.4, 2.55, -0.14],
    [2, 31.24, -0.12, 6.39, 2.16],
    [0, 29.46, -0.15, 5.89, 2.51, -0.16],
    [2, 27.44, -0.15, 5.72, 2.19, -0.24],
    [0, 24.68, -0.18, 5.84, 3.35, 0.18],
    [0, 21.09, -0.19, 5.62, -3.38, 0.16],
    [2, 19.82, -0.16, 6.05, 2.38],
    [2, 17.12, -0.08, 5.91, 1.92, -0.2],
    [0, 15.16, -0.1, 5.98, 3.18, 0.12],
  ])
    place(...row);
  const o = new T.Mesh(mergeGeometries(beds), foliage(atlas));
  o.name = 'Banks';
  scene.add(o);
}

// Follow the arcing lip and accelerate the white streaks down each face.
function curtains(env, texture, clock) {
  const list = [env.getObjectByName('Curtain0'), env.getObjectByName('Curtain1')];
  list.forEach((o, i) => {
    const sheet = material(texture);
    sheet.transparent = true;
    sheet.depthWrite = false;
    sheet.alphaTest = 0.025;
    sheet.forceSinglePass = true;
    sheet.onBeforeCompile = (s) => {
      s.uniforms.clock = clock;
      s.fragmentShader =
        'uniform float clock;\n' +
        s.fragmentShader.replace(
          '#include <map_fragment>',
          `
    #include <map_fragment>
    vec2 p=vMapUv;
    float drop=max(0.,.89-p.y);
    float stream=sin(p.x*78.+sin(p.x*29.)*3.1+drop*3.);
    float thread=sin(p.x*318.+3.9*stream+drop*3.8);
    float fall=sin(52.*sqrt(.02+drop)-clock*17.+stream*3.+thread);
    float bright=smoothstep(.64,1.,fall+thread*.27);
    diffuseColor.rgb*=.86+.043*thread+.061*stream+.06*fall;
    diffuseColor.rgb+=vec3(.26,.23,.21)*bright*smoothstep(.04,.18,drop);
    vec2 fade=smoothstep(vec2(.0),vec2(.075),min(p,1.-p));
    diffuseColor.a*=fade.x*fade.y;
   `,
        );
    };
    o.geometry = relief(
      48,
      28,
      (u, v) => {
        const amount = (0.887 - v) / 0.765;
        const h =
          (i ? 2.54 : 5.33) - amount * (i ? 2.36 : 2.91) + 0.056 * sin(30 * u) * smoothstep(amount, 0.74, 1);
        const lip = Math.sqrt(Math.max(0, amount + 0.025));
        const depth =
          (i ? -3.79 : -5.1) +
          lip * (i ? 1.24 : 1.06) +
          smoothstep(amount, 0.84, 1.18) * (0.39 + 0.23 * sin(u * 17));
        return [
          (u - 0.5) * (i ? 5.78 : 4.57),
          i && h < 0.13 ? 0.13 + (h - 0.13) * 0.24 : h,
          depth + 0.079 * sin(PI * u),
        ];
      },
      i ? [1, 0, -1, 1] : [0, 0, 1, 1],
    );
    o.material = sheet;
    o.castShadow = false;
    o.renderOrder = i ? 2 : 1;
  });
  return list;
}

// A soft spectrum forms in the spray only once the second tier is running.
function mist(env) {
  const geom = relief(64, 14, (u, v) => {
    const a = PI * (0.1 + 0.8 * u),
      r = 3.79 + (v - 0.5) * 1.39;
    return [24.68 + cos(a) * r, 0.42 + sin(a) * r * 0.855, -2.34 - 0.47 * sin(a)];
  });
  const mat = new T.ShaderMaterial({
    uniforms: { strength: { value: 0 } },
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    vertexShader:
      'varying vec2 at;void main(){at=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec2 at;uniform float strength;
    void main(){
      float side=pow(sin(3.14159*at.x),.75);
      float alpha=side*exp(-17.*pow(abs(at.y-.5),2.))*strength;
      vec3 tint=.505+.48*cos(vec3(4.87,3.22,1.71)-at.y*6.5);
      gl_FragColor=vec4(tint,alpha);
      #include <colorspace_fragment>
    }`,
  });
  const rainbow = new T.Mesh(geom, mat);
  rainbow.name = 'Rainbow';
  rainbow.renderOrder = 3;
  env.add(rainbow);
  return (k, t) => {
    const amount = smoothstep(k, 0.59, 0.97);
    rainbow.visible = amount > 0.001;
    mat.uniforms.strength.value = amount * (0.52 + 0.044 * sin(2.1 * t));
  };
}

export function drawGorge(scene, env, assets, blob, clock) {
  const [rock, water, atlas, crownMap] = assets;
  for (const name of ['Basalt', 'HangingGarden', 'Foam']) env.remove(env.getObjectByName(name));
  shelf(scene, rock, crownMap);
  banks(scene, atlas, blob);
  return { tiers: curtains(env, water, clock), mist: mist(env) };
}

// Pigment follows moving wood and leaves. Each pad keeps its own hint glow.
export function detail(mesh, kind) {
  const mat = mesh.material.clone();
  mesh.material = mat;
  mat.customProgramCacheKey = () => 'falls-' + kind;
  mat.onBeforeCompile = (s) => {
    s.vertexShader =
      'varying vec3 site;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nsite=position;');
    const paint = {
      wood: `
      float rings=55.*p.y+2.*sin(p.x*3.8+p.z)+.52*sin(11.*p.x)+2.1*sin(p.z*13.)+3.*b;
      float grain=.093*sin(rings)+.08*sin(2.58*rings)+.073*sin(3.12*rings+.26*a);
      diffuseColor.rgb*=vec3(1.14,1.09,.93)+.129*a+.106*b+grain-.055*f;
      diffuseColor.rgb+=vec3(.1,.058,.021)*smoothstep(.85,1.,sin(rings))*max(0.,a);
    `,
      stone: `
      diffuseColor.rgb*=.92+.25*a+.19*b+.16*f;
      diffuseColor.rgb+=vec3(.016,.021,.047)*(1.+a);
      diffuseColor.rgb+=vec3(.064,.043,.024)*smoothstep(.73,1.,b)*max(0.,f);
    `,
      leaf: `
      float angle=atan(p.z,p.x);
      float vein=sin(angle*73.+length(p.xz)*13.);
      diffuseColor.rgb*=vec3(.98,.85,1.2)+.103*b+.142*a+.029*f+.15*smoothstep(.81,.97,vein);
      diffuseColor.rgb+=vec3(.28,.23,.21)*smoothstep(.932,1.,a)*max(0.,f);
    `,
    };
    s.fragmentShader =
      'varying vec3 site;\n' +
      s.fragmentShader.replace(
        '#include <color_fragment>',
        `
    #include <color_fragment>
    {
      vec3 p=site;
      float a=sin(15.*p.x+sin(22.*p.z))*cos(23.*p.y+12.*p.z);
      float b=sin(21.*p.z+4.*a)*sin(8.*p.x-7.*p.y);
      float f=cos(77.*p.x+10.*b)*sin(92.*p.y+98.*p.z);
      ${paint[kind]}
    }
  `,
      );
  };
}
