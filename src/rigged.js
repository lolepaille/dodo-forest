// The modelled dodo: a bird with a skeleton (one .glb file), moved by the same code as the simple
// bird. Both builds use it: the computer version with the full model and its own textures, the
// handheld with a lighter copy and one plain colour picture. The simple bird is still built, but only as an invisible puppet: every
// frame the turn of each of its joints is copied onto the matching bone of the model, so walking,
// running, jumping, pecking and the happy wiggle all carry over without a second set of animation.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { Dodo } from './dodo.js';

/** The line of a shut eye on white, for the eyelids: a soft dip when she blinks, an arch when she is happy. */
function closedEye(happy) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const pen = canvas.getContext('2d');
  pen.fillStyle = '#ffffff';
  pen.fillRect(0, 0, 128, 128);
  pen.strokeStyle = '#3b2824';
  pen.lineWidth = 9;
  pen.lineCap = 'round';
  pen.beginPath();
  if (happy) { pen.moveTo(30, 78); pen.quadraticCurveTo(64, 30, 98, 78); }
  else { pen.moveTo(30, 62); pen.quadraticCurveTo(64, 92, 98, 62); }
  pen.stroke();
  const map = new THREE.CanvasTexture(canvas);
  map.flipY = false;                                         // the same way up as the model's own pictures
  map.colorSpace = THREE.SRGBColorSpace;
  return map;
}

const key = (name) => name.toLowerCase().replace(/[^a-z]/g, '');     // "wing.L", "wingL", "Wing_L" -> "wingl"
const q = new THREE.Quaternion(), turn = new THREE.Quaternion(), still = new THREE.Quaternion();
const v = new THREE.Vector3(), axis = new THREE.Vector3();

export class RiggedDodo extends Dodo {
  /**
   * bytes: the .glb as a Uint8Array. height: scale the model to stand this tall (0 keeps its own size).
   * skin: a colour picture (JPEG bytes) to draw her with, flat-lit, when the .glb carries no textures.
   */
  constructor(hd, bytes, { height = 0, tint = null, wing = 1, skin = null } = {}) {
    super(hd);
    this.wingGain = wing;                  // 1 follows the puppet's wings fully; less for wings modelled against the body
    this.skin = skin;
    this.lids = [];                        // eyelids: small skin patches over the eyes, shown only while they are shut
    this.rig = new THREE.Group();          // leans, waddles and squashes with the puppet's "tilt"
    this.root.add(this.rig);
    this.bones = null;
    const data = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
    new GLTFLoader().parse(data, '', (gltf) => this.adopt(gltf.scene, height, tint),
      (error) => console.error('Dodo model did not load; keeping the simple bird.', error));
  }

  adopt(model, height, tint) {
    model.updateMatrixWorld(true);
    let size = 1;
    if (height > 0) {
      const box = new THREE.Box3().setFromObject(model);
      size = height / Math.max(0.001, box.max.y - box.min.y);
      model.scale.multiplyScalar(size);
      model.position.y -= box.min.y * size;                 // feet on the ground
    }
    this.size = size;
    const bones = {};
    model.traverse((o) => {
      if (o.isBone) {
        const parentTurn = o.parent.getWorldQuaternion(new THREE.Quaternion());
        bones[key(o.name)] = {
          bone: o,
          rest: o.quaternion.clone(), at: o.position.clone(), scale: o.scale.clone(),
          world: o.getWorldQuaternion(new THREE.Quaternion()),            // how the bone sits in her own axes
          worldInv: o.getWorldQuaternion(new THREE.Quaternion()).invert(),
          parentInv: parentTurn.invert(),
        };
      }
      if (o.isMesh) {
        o.castShadow = o.receiveShadow = true;
        o.frustumCulled = false;                             // a skinned mesh moves away from its resting bounds
        const name = o.name.toLowerCase();
        if (name.startsWith('lid')) {
          o.material = this.lidMaterial || (this.lidMaterial = this.plain({ map: closedEye(false), polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
          o.castShadow = false;
          o.visible = false;
          this.lids.push(o);
        } else if (name.startsWith('mouth')) {
          o.material = this.mouthMaterial || (this.mouthMaterial = this.plain({ side: THREE.DoubleSide }));
          o.castShadow = false;
        } else if (this.skin) o.material = this.paint();
      }
    });
    if (tint) {
      const tinted = new Set();
      model.traverse((o) => { if (o.isMesh && o.material && o.material.color && !tinted.has(o.material)) { tinted.add(o.material); o.material.color.multiply(tint); } });
    }
    if (this.lids.length) this.lidLooks = [this.lidMaterial.map, closedEye(true)];      // blinking, happy
    this.rig.add(model);
    this.bones = bones;
    this.tilt.visible = false;                               // the puppet keeps moving, unseen
    this.pose();
  }

  /** One flat-lit material from the colour picture. The bytes are decoded directly, with no file to fetch. */
  paint() {
    if (this.painted) return this.painted;
    const material = new THREE.MeshLambertMaterial({ color: 0xffffff });
    createImageBitmap(new Blob([this.skin], { type: 'image/jpeg' })).then((bitmap) => {
      const map = new THREE.Texture(bitmap);
      map.flipY = false;                                     // the way .glb models address their pictures
      map.colorSpace = THREE.SRGBColorSpace;
      map.needsUpdate = true;
      material.map = map;
      material.needsUpdate = true;
    });
    this.painted = material;
    return material;
  }

  /** A plain material for the small extra pieces, coloured point by point; flat-lit on the handheld. */
  plain(options) {
    return this.skin ? new THREE.MeshLambertMaterial({ vertexColors: true, ...options })
      : new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, metalness: 0, ...options });
  }

  /** Turn a bone by the same amount, about the same axes of her body, as a part of the puppet. */
  follow(name, part, lift = 0, gain = 1) {
    const b = this.bones[name];
    if (!b) return;
    turn.copy(part.quaternion);
    if (gain !== 1) turn.slerpQuaternions(still, part.quaternion, gain);
    q.copy(b.worldInv).multiply(turn).multiply(b.world);
    b.bone.quaternion.copy(b.rest).multiply(q);
    if (lift !== 0) {
      v.set(0, lift / this.size, 0).applyQuaternion(b.parentInv);
      b.bone.position.copy(b.at).add(v);
    } else b.bone.position.copy(b.at);
  }

  /** Squash a bone along her up-and-down axis (for blinking eyes). */
  flatten(name, amount) {
    const b = this.bones[name];
    if (!b) return;
    for (const [i, c] of ['x', 'y', 'z'].entries()) {
      axis.set(i === 0 ? 1 : 0, i === 1 ? 1 : 0, i === 2 ? 1 : 0).applyQuaternion(b.world);
      b.bone.scale[c] = b.scale[c] * (1 + (amount - 1) * axis.y * axis.y);
    }
  }

  pose() {
    if (!this.bones) return;
    this.rig.rotation.copy(this.tilt.rotation);
    this.rig.scale.copy(this.tilt.scale);
    this.follow('hips', this.torso, this.torso.position.y - 0.26);
    this.follow('head', this.head);
    this.follow('jaw', this.jaw);
    this.follow('wingl', this.wings[0], 0, this.wingGain);
    this.follow('wingr', this.wings[1], 0, this.wingGain);
    this.follow('tail', this.tail);
    this.follow('legl', this.legs[0], this.legs[0].position.y - 0.23);
    this.follow('legr', this.legs[1], this.legs[1].position.y - 0.23);
    this.flatten('eyel', this.eyes[0].scale.y);
    this.flatten('eyer', this.eyes[1].scale.y);
    // eyelids: the puppet squashes its eyes to blink (very flat) or to smile (a little less flat)
    if (this.lids.length) {
      const open = this.eyes[0].scale.y;
      const shut = open < 0.5;
      if (shut) this.lidMaterial.map = this.lidLooks[open > 0.17 ? 1 : 0];
      for (const lid of this.lids) lid.visible = shut;
    }
  }

  update(dt, state) {
    super.update(dt, state);
    this.pose();
  }
}
