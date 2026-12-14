import * as T from 'three';
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { V, cam, scene, load, paint, blob, pal, actors, lightAt, craft, tiko, clamp } from './world.js';
import kit from './Harbour.glb';
import baby from '../blender/island/rigs/Hatchling.glb';
const { sin, cos, PI } = Math;
export const harbourAssets = Promise.all([load(kit), load(baby)]);
export const berths = [
  { name: 'Bell', x: -10.3, z: -1.58 },
  { name: 'Grandpa', x: 0, z: -1.64 },
  { name: 'Roots', x: 10.3, z: -1.6 },
];
export const turtles = [
  [-8.6, 5.4],
  [4.35, 8.1],
];
function ocean() {
  const m = new T.ShaderMaterial({
    uniforms: { clock: { value: 0 }, hull: { value: V() }, motion: { value: 0 }, dusk: { value: 0 } },
    vertexShader: `
   varying vec3 pt;
   void main(){pt=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(pt,1.);}
  `,
    fragmentShader: `
   uniform float clock,motion,dusk;
   uniform vec3 hull;
   varying vec3 pt;
   float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
   float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1)),f.x),f.y);}
   void main(){
    float t=clock;
    vec2 p=pt.xz;
    float cloud=noise((p+vec2(t*.15,0.))*.39);
    float wav=noise(p*vec2(1.4,4.)+vec2(.5*t,-.68*t)+cloud*3.);
    float detail=noise(p*vec2(4.,13.)+vec2(-.6*t,.82*t)+wav*2.);
    float v=wav*.42+detail*.32+cloud*.26;
    vec3 sea=mix(vec3(.025,.42,.49),vec3(.14,.83,.77),smoothstep(.19,.76,v));
    sea=mix(sea,vec3(.04,.63,.72),smoothstep(8.,30.,cameraPosition.z-pt.z)*.48);
    sea=mix(sea,vec3(.8,.99,.89),smoothstep(.68,.735,v)*.81);
    float beam=1.-smoothstep(0.,5.6,abs(pt.x-cameraPosition.x*.8+5.8+2.*(wav-.5)));
    sea=mix(sea,vec3(1.,.77,.33),beam*(.18+.72*smoothstep(.45,.64,v)));
    sea+=vec3(1.,.94,.69)*smoothstep(.744,.8,v);
    vec2 a=pt.xz-hull.xy;
    vec2 axis=vec2(sin(hull.z),cos(hull.z));
    float back=-dot(axis,a);
    float side=abs(dot(vec2(axis.y,-axis.x),a));
    float line=abs(side-.62-max(back,0.)*.28-.22*(wav-.5));
    float froth=(1.-smoothstep(.01,.18,line))*smoothstep(-1.38,-.52,back)*(1.-smoothstep(.3,1.2+3.7*motion,back));
    sea=mix(sea,vec3(.93,1.,.96),froth*(.44+detail)*(.44+.56*motion));
    sea=mix(sea,sea*vec3(.63,.57,.78)+vec3(.075,.014,.086),dusk);
    sea+=vec3(1.,.64,.25)*dusk*smoothstep(.68,.81,v)*.43;
    gl_FragColor=vec4(sea,1.);
   }`,
  });
  const sea = new T.Mesh(new T.PlaneGeometry(130, 100), m);
  sea.rotation.x = -PI / 2;
  return sea;
}
function put(g, o, x, y, z, scale = 1) {
  g.add(o);
  o.position.set(x, y, z);
  o.rotation.set(0, 0, 0);
  o.scale.setScalar(scale);
  return o;
}
export function buildBay([kit, turtle], market) {
  const root = new T.Group();
  scene.add(root);
  const sea = ocean();
  root.add(sea);
  const model = (name, ...args) => put(root, kit.scene.getObjectByName(name).clone(), ...args);
  for (const name of ['Port', 'LampHouse', 'Captain', 'BellQuay', 'Mangroves']) {
    const mesh = kit.scene.getObjectByName(name);
    const map = mesh.material.map;
    map.anisotropy = 6;
    mesh.material = new T.MeshBasicMaterial({ map, side: T.DoubleSide, alphaTest: 0.44, fog: false });
  }
  const backdrop = model('Port', 0, -6, -31);
  const boat = put(root, new T.Group(), 0, 0, 0);
  const body = put(boat, kit.scene.getObjectByName('Pirogue').clone(), 0, 0, 0);
  body.material.side = T.DoubleSide;
  const oars = [-1, 1].map((s) =>
    put(boat, kit.scene.getObjectByName('Scull').clone(), s * 0.637, 0.576, 0.15),
  );
  oars[0].scale.x = -1;
  const ribbon = put(boat, craft.getObjectByName('Pennant').clone(), 0, 0.38, -1.26, 0.48);
  ribbon.frustumCulled = false;
  ribbon.morphTargetInfluences = craft.getObjectByName('Pennant').morphTargetInfluences;
  const hullShade = blob(root, 0, 0, 2.94, 4.85, 0.49);
  function island(name, x, z, size, w) {
    const o = model(name, x, -0.083, z, size);
    blob(root, x, z + 0.36, w, 3.3, 0.52);
    const m = o.clone();
    m.material = new T.MeshBasicMaterial({
      map: o.material.map,
      side: T.DoubleSide,
      transparent: true,
      depthWrite: false,
      opacity: 0.19,
    });
    m.rotation.x = -PI / 2;
    m.scale.y *= 0.39;
    m.position.set(x, 0.008, z + 0.42);
    m.scale.z = 0.006;
    root.add(m);
    return o;
  }
  island('LampHouse', -1.36, -10.4, 1.07, 9.4);
  const captain = island('Captain', 1.37, -6.27, 1.19, 3);
  island('Mangroves', 10.3, -6.58, 1.02, 9.5);
  const bell = island('BellQuay', -10.3, -6.11, 1, 6.6);
  const floats = [];
  for (const side of [-1, 1])
    for (let i = 0; i < 5; i++) floats.push(model('Float', side * 14.28, 0, -2.6 + i * 3.6, 0.81));
  const pals = turtles.map(([x, z]) => {
    const buddy = pal(root, { scene: clone(turtle.scene), animations: turtle.animations }, x, z, 1.34, 0.25);
    const shade = blob(root, x, z, 1.84, 1.74, 0.47);
    const ring = put(
      root,
      new T.Mesh(
        new T.RingGeometry(0.92, 0.957, 48),
        new T.MeshBasicMaterial({ color: 0xffdf7c, transparent: true, opacity: 0.86, side: T.DoubleSide }),
      ),
      x,
      0.047,
      z,
    );
    ring.rotation.x = -PI / 2;
    return { buddy, shade, ring };
  });
  const glow = paint(128, 128, (c) => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    for (const [at, col] of [
      [0, '#fffde9'],
      [0.18, '#ffdf76cd'],
      [0.44, '#ffc54277'],
      [1, '#ff9c0200'],
    ])
      g.addColorStop(at, col);
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 128);
  });
  const light = put(
    root,
    new T.Sprite(
      new T.SpriteMaterial({ map: glow, transparent: true, depthWrite: false, blending: T.AdditiveBlending }),
    ),
    -1.46,
    5.03,
    -9.65,
    2,
  );
  const garland = [];
  for (let j = 0; j < 21; j++) {
    const bulb = put(
      root,
      new T.Mesh(
        new T.SphereGeometry(0.116, 12, 9),
        new T.MeshBasicMaterial({ color: [0xff4d33, 0xffd158, 0xfff9c2, 0x22e7ca][j % 4] }),
      ),
      j - 10,
      3.2 + 1.43 * Math.cos((j - 10) * 0.31) ** 2,
      -5.43,
    );
    put(
      bulb,
      new T.Sprite(
        new T.SpriteMaterial({
          map: glow,
          transparent: true,
          depthWrite: false,
          blending: T.AdditiveBlending,
        }),
      ),
      0,
      0,
      0.06,
      0.71,
    );
    garland.push(bulb);
  }
  const cable = new T.Line(
    new T.BufferGeometry().setFromPoints(garland.map((m) => m.position)),
    new T.LineBasicMaterial({ color: 0x583517 }),
  );
  root.add(cable);
  const sail = put(root, market.scene.getObjectByName('Kite').clone(), 0, 0, 0);
  sail.material = new T.MeshBasicMaterial({ map: sail.material.map, alphaTest: 0.41, side: T.DoubleSide });
  const thread = new T.Line(
    new T.BufferGeometry().setFromPoints([V(), V()]),
    new T.LineBasicMaterial({ color: 0xffefbf }),
  );
  thread.frustumCulled = false;
  root.add(thread);
  const flotilla = Array.from({ length: 9 }, (_, i) => {
    const g = put(root, new T.Group(), 0, 0, 0, 0.62);
    put(g, body.clone(), 0, 0, 0);
    const lamp = put(
      g,
      new T.Mesh(
        new T.SphereGeometry(0.29, 11, 10),
        new T.MeshBasicMaterial({ color: [0xffce6d, 0xff875b, 0xfff4a4][i % 3] }),
      ),
      0,
      1,
      0,
    );
    lamp.scale.y = 1.29;
    put(
      lamp,
      new T.Sprite(
        new T.SpriteMaterial({
          map: glow,
          transparent: true,
          blending: T.AdditiveBlending,
          depthWrite: false,
        }),
      ),
      0,
      0,
      0,
      2.25,
    );
    for (const y of [0.65, 1.35])
      put(
        g,
        new T.Mesh(
          new T.CylinderGeometry(0.14, 0.13, 0.08, 10),
          new T.MeshBasicMaterial({ color: 0x903526 }),
        ),
        0,
        y,
        0,
      );
    return g;
  });
  let cycle = 0,
    dusk = 0;
  function frame(dt, time, progress, speed) {
    const p = boat.position,
      heading = boat.rotation.y,
      win = progress.lit;
    actors.forEach((m) => m.update(dt));
    dusk = dt ? T.MathUtils.damp(dusk, win ? 1 : 0, 1.3, dt) : Number(win);
    sea.material.uniforms.dusk.value = dusk;
    backdrop.material.color.setRGB(1, 1 - 0.53 * dusk, 1 - 0.31 * dusk);
    flotilla.forEach((g, i) => {
      g.visible = win;
      const phase = (time * 1.12 + 5.5 * i) % 49.5;
      g.position.set(phase - 24.75, 0.02 + 0.051 * sin(3.6 * time + i), -4.19 + 0.42 * cos(time * 0.71 + i));
      g.rotation.set(
        0.045 * sin(time * 3.2 + i),
        1.54 + 0.17 * sin(i + time * 0.7),
        0.06 * cos(i + time * 2),
      );
    });
    cycle += dt * (2.3 + speed * 3.38);
    p.y = 0.045 + 0.053 * sin(time * 2.54);
    boat.rotation.x = 0.027 * sin(2.6 * time) + speed * 0.026;
    boat.rotation.z = 0.028 * cos(time * 1.83) + 0.018 * sin(cycle);
    hullShade.position.set(p.x, 0.02, p.z);
    hullShade.rotation.z = heading;
    const u = sea.material.uniforms;
    u.clock.value = time;
    u.motion.value = speed;
    u.hull.value.set(p.x, p.z, heading);
    tiko.update(dt, { speed: 0, vy: 0, grounded: true, walkSpeed: 2.45, runSpeed: 4.5 });
    for (const [i, s] of [-1, 1].entries()) {
      const o = oars[i];
      o.rotation.order = 'YXZ';
      o.rotation.y = s * speed * 0.5 * cos(cycle);
      o.rotation.z = -s * (0.32 + 0.16 * speed * sin(cycle));
      tiko.wings[i].rotation.z = -s * (0.57 + 0.25 * speed * sin(cycle));
    }
    tiko.head.rotation.z = 0.075 * sin(time * 1.95);
    tiko.pose();
    captain.rotation.z = 0.024 * sin(time * 2);
    bell.rotation.z = progress.swing * 0.059 * sin(time * 14);
    for (const [i, b] of floats.entries()) b.position.y = 0.03 + 0.056 * cos(time * 2 + i);
    pals.forEach(({ buddy, shade, ring }, i) => {
      const [x, z] = turtles[i];
      const follows = progress.joined[i];
      let tx = x + 0.38 * sin(time + i),
        tz = z + 0.34 * cos(0.92 * time);
      if (follows) {
        const offset = (i ? 1 : -1) * 1.54;
        tx = p.x - 2.08 * sin(heading) + offset * cos(heading);
        tz = p.z - 2.08 * cos(heading) - offset * sin(heading);
      }
      if (progress.home) {
        tx = 9.38 + i * 1.84 + 0.55 * sin(time + i);
        tz = -3.9 + 0.46 * cos(time * 0.7 + i);
      }
      const a = buddy.position;
      const k = dt ? 1 - Math.exp(-dt * (follows ? 2.9 : 4)) : 1;
      a.x += (tx - a.x) * k;
      a.z += (tz - a.z) * k;
      a.y = -0.135 + 0.049 * sin(3.5 * time + i);
      // Keep the leading flippers clear of the turning hull, even on a sharp reversal.
      const dx = a.x - p.x,
        dz = a.z - p.z;
      const forward = sin(heading) * dx + cos(heading) * dz,
        across = cos(heading) * dx - sin(heading) * dz;
      const r = Math.hypot(forward / 2.39, across / 1.49);
      if (r < 1) {
        const n = Math.max(r, 0.0001);
        a.x = p.x + dx / n;
        a.z = p.z + dz / n;
      }
      const angle = follows && !progress.home ? Math.atan2(p.x - a.x, p.z - a.z) : 0.4 * sin(time + i);
      buddy.rotation.y +=
        Math.atan2(sin(angle - buddy.rotation.y), cos(angle - buddy.rotation.y)) * Math.min(1, dt * 5);
      shade.position.set(a.x, 0.024, a.z);
      ring.visible = !follows;
      ring.position.set(a.x, 0.028, a.z);
      ring.scale.setScalar(1 + 0.1 * sin(time * 3.8));
    });
    const d = Math.max(9.05, 4.48 / cam.aspect);
    cam.position.set(p.x, 3.26 + 0.099 * p.z, d + p.z);
    cam.lookAt(p.x, 1.67 + 0.075 * p.z, cam.position.z - 9.48);
    cam.updateMatrixWorld();
    lightAt(p.z);
    const half = Math.tan((cam.fov * PI) / 360) * (d + 31);
    const scale = Math.max(0.76, half / 16.5);
    backdrop.scale.set(Math.max(scale, (half * cam.aspect + 2.55) / 30), scale, 1);
    backdrop.position.set(p.x * 0.91, -6.28 * scale, p.z - 31);
    light.scale.setScalar(win ? 4.2 + sin(time * 2.3) : 1.14 + 0.28 * sin(time * 2));
    garland.forEach((o) => (o.visible = win));
    cable.visible = win;
    thread.visible = sail.visible = win;
    if (win) {
      const slim = cam.aspect < 0.88;
      sail.position.set(
        p.x + (slim ? -0.84 : -2.52) + 0.28 * sin(time * 1.5),
        (slim ? 3.36 : 2.28) + 0.12 * cos(time * 2),
        p.z - 3.23,
      );
      sail.scale.setScalar(slim ? 0.69 : 0.65);
      sail.rotation.set(0.09, 0.22 * sin(time), 0.13 * sin(1.32 * time));
      const v = thread.geometry.attributes.position;
      v.setXYZ(0, ...boat.localToWorld(V(0, 0.79, -1.66)).toArray());
      v.setXYZ(1, ...sail.localToWorld(V(-0.06, 0.95, 0.24)).toArray());
      v.needsUpdate = true;
    }
  }
  return { root, boat, frame };
}
