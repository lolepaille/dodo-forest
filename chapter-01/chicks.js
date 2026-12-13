import * as T from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { expression } from './expression.js';
import chick from '../blender/island/rigs/Chick.glb';

let prototype;
export const chickReady = new GLTFLoader()
  .parseAsync(chick.buffer.slice(chick.byteOffset, chick.byteOffset + chick.byteLength), '')
  .then(({ scene }) => {
    prototype = scene.getObjectByName('ChickRoot');
    if (!prototype) throw Error('Missing ChickRoot');
  });

export function family(scene) {
  return [-1, 0, 1].map((j, i) => {
    const bird = clone(prototype);
    const lookup = (name) => bird.getObjectByName(name);
    const skin = lookup('ChickSkin');
    skin.castShadow = true;
    skin.frustumCulled = false;
    skin.material = skin.material.clone();
    skin.material.roughness = .8;
    skin.material.metalness = 0;
    skin.material.color.setHex([0xffe4ce, 0xfff9ed, 0xfff6c3][i]).multiplyScalar(1.12);
    const face = expression(skin.material);
    bird.scale.setScalar([0.888, 0.812, 0.874][i]);
    bird.position.set(j * 0.624, 0.357, -1.55 - Math.abs(j) * 0.226);
    bird.rotation.y = -j * 0.23;
    const crown = lookup('Crown');
    crown.rotation.z = [-0.19, 0.14, 0.24][i];
    crown.scale.y = [0.84, 1, 1.06][i];
    crown.rotation.y = [.28,-.15,-.74][i];
    const pivot = lookup('HeadPivot'),
      jaw = lookup('Jaw'),
      wingL = lookup('WingLeft'),
      wingR = lookup('WingRight');
    const tail = lookup('Tail');
    scene.add(bird);
    bird.pose = (now, active, cheer, dt, player, speaking, mouth) => {
      const excited = cheer || active;
      const bob = now * [2.7, 3.6, 2.4][i] + i * 2.717;
      const beat = Math.max(0, Math.sin(bob * (cheer ? 3 : 1)));
      const blink = (now + i * 1.351 + 0.65) % [4.36, 3.56, 5.52][i];
      const open = T.MathUtils.smoothstep(Math.abs(blink - 0.108), 0.018, 0.108);
      tail.rotation.x = .14*Math.sin(bob*1.28) + (cheer ? .22 : 0);
      crown.rotation.x = .075*Math.sin(bob*1.45)+beat*.09;
      bird.position.y = (i === 1 ? 0.403 : 0.358) + beat * (cheer ? 0.125 : active ? 0.025 : 0.009);
      const yaw = T.MathUtils.clamp(
        Math.atan2(player.x - bird.position.x, Math.max(0.7, player.z - bird.position.z)) * 0.35,
        -0.38,
        0.38,
      );
      const attention = active ? -0.06 : speaking ? -j * 0.33 : yaw - j * 0.12;
      face(open, T.MathUtils.clamp((attention-pivot.rotation.y)*.52,-.14,.14), active ? mouth : cheer ? .55 : 0);
      pivot.rotation.y = T.MathUtils.lerp(pivot.rotation.y, attention, 1 - Math.exp(-5 * dt));
      pivot.rotation.x = -0.135 + 0.036 * Math.sin(bob) + (active ? 0.063 * Math.cos(12 * now) : 0);
      pivot.rotation.z =
        0.046 * Math.sin(0.71 * bob) + [0.028, -0.042, -0.061][i] + (active ? 0.12 * Math.sin(now * 3.1) : 0);
      jaw.rotation.x = T.MathUtils.lerp(
        jaw.rotation.x,
        active ? mouth * 0.255 : cheer ? 0.135 : 0,
        1 - Math.exp(-dt * 35),
      );
      wingL.rotation.z =
        0.012 - 0.05 * Math.sin(bob) - (excited ? 0.38 * (0.5 + 0.5 * Math.sin(now * 16 + i)) : 0);
      wingR.rotation.z = -wingL.rotation.z;
    };
    return bird;
  });
}
