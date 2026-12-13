import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import tortoise from '../blender/island/rigs/Toto.glb';
import { expression } from './expression.js';
import { MathUtils } from 'three';

let model;
export const totoReady = new GLTFLoader().parseAsync(
  tortoise.buffer.slice(tortoise.byteOffset, tortoise.byteOffset + tortoise.byteLength), ''
).then(({scene}) => {
  model = scene.getObjectByName('TotoRoot');
  if (!model) throw Error('Missing TotoRoot');
});

export function meetToto(scene) {
  const get = name => model.getObjectByName(name);
  const skin = get('TotoSkin'), head = get('HeadPivot'), neck = get('Neck');
  const jaw = get('Jaw'), tail = get('Tail');
  skin.castShadow = true;
  skin.frustumCulled = false;
  skin.material.roughness = .78;
  const face = expression(skin.material, 'toto');
  model.scale.setScalar(1.36);
  model.position.set(8,.003,-1.62);
  scene.add(model);
  model.pose = (now, dt, player, speaking, energy) => {
    const direction = MathUtils.clamp(Math.atan2(player.x - 8, Math.max(.5,player.z+1.62)), -.88, .88);
    const ease = 1 - Math.exp(-dt*3.5);
    model.rotation.y += (direction*.33-model.rotation.y)*ease;
    neck.rotation.y += (direction*.32-neck.rotation.y)*ease;
    head.rotation.y += (direction*.29-head.rotation.y)*ease;
    neck.rotation.x = .045*Math.sin(now*1.33) + (speaking ? .055*Math.sin(now*4.3) : 0);
    head.rotation.x = .036+.022*Math.cos(now*1.45)+energy*.08;
    head.rotation.z = (speaking ? .098 : .035)*Math.sin(now*2.33);
    jaw.rotation.x += (energy*.19-jaw.rotation.x)*(1-Math.exp(-dt*28));
    tail.rotation.y = .16*Math.sin(now*2.2);
    face(MathUtils.smoothstep(Math.abs((now+1.7)%4.92-.15),.025,.148),direction*.084,energy);
  };
  return model;
}
