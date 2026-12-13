import { lettering } from './storybook/labels.js';
import * as T from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { expression } from './expression.js';
import { cast } from './cast.js';

import { animals } from './wildlife.js';
const $ = (id) => document.getElementById(id);
const book = $('friends'),
  stage = $('turntable');
let padButtons = [],
  index = 0,
  ticket = 0,
  actor,
  mixer,
  face,
  drag,
  yaw,
  clock = 0,
  tilt,
  renderer;
let scene, camera, anchor, shadow;
function studio() {
  renderer = new T.WebGLRenderer({ canvas: stage, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  scene = new T.Scene();
  camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 15);
  camera.position.set(0, 0.65, 5);
  camera.lookAt(0, 0, 0);
  const key = new T.DirectionalLight(0xfff4e3, 2.25);
  key.position.set(-3, 4, 3);
  const rim = new T.DirectionalLight(0xffecc1, 1.85);
  rim.position.set(1, 3, -4);
  anchor = new T.Group();
  scene.add(new T.HemisphereLight(0xfffcf2, 0xffe5cf, 2.05), key, rim, anchor);
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const ctx = c.getContext('2d'),
    g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, '#48331570');
  g.addColorStop(0.6, '#48331530');
  g.addColorStop(1, '#48331500');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  shadow = new T.Mesh(
    new T.PlaneGeometry(1, 1),
    new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), transparent: true, depthWrite: false }),
  );
  shadow.rotation.x = -Math.PI / 2;
  scene.add(shadow);
}
function frame() {
  if (!renderer || !book.open) return;
  const w = stage.clientWidth,
    h = stage.clientHeight;
  renderer.setSize(w, h, false);
  const half = Math.max(0.63, (0.64 * h) / w);
  camera.top = half;
  camera.bottom = -half;
  camera.right = (half * w) / h;
  camera.left = -camera.right;
  camera.updateProjectionMatrix();
}
function dispose(model) {
  model?.traverse((o) => {
    if (o.isMesh) {
      o.geometry.dispose();
      o.material.map?.dispose();
      o.material.dispose();
      o.skeleton?.dispose();
    }
  });
}

let visit = null,
  selected = 0,
  solved = false,
  speaking = null;
const answers = [$('pickA'), $('pickB')];
function localVoice() {
  return window.speechSynthesis?.getVoices().find((v) => v.localService && /^en[-_]/i.test(v.lang));
}
function stopVoice() {
  if (speaking) window.speechSynthesis.cancel();
  speaking = null;
}
function refreshVoice() {
  $('readAnimal').hidden = !localVoice() || $('mute').getAttribute('aria-pressed') === 'true';
}
window.speechSynthesis?.addEventListener('voiceschanged', refreshVoice);
$('readAnimal').onclick = () => {
  const voice = localVoice();
  if (!voice) return;
  stopVoice();
  const a = animals[index];
  const line = solved
    ? a.fact
    : a.question + ' ' + a.choices.join(' or ') + '? ' + $('animalHint').textContent;
  const phrase = new SpeechSynthesisUtterance(a.name + '. ' + a.kind + '. ' + line);
  phrase.voice = voice;
  phrase.lang = voice.lang;
  phrase.rate = 0.88;
  speaking = phrase;
  phrase.onend = phrase.onerror = () => {
    if (speaking === phrase) speaking = null;
  };
  speechSynthesis.speak(phrase);
};
function selectChoice(i) {
  selected = i;
  answers.forEach((b, k) => b.classList.toggle('sel', k === i));
}
function counter() {
  lettering(
    $('animalTitle'),
    visit ? '🌸  ' + visit.stamps.length + ' / ' + animals.length + ' flowers' : 'Island friends',
  );
}
function answer(i) {
  if (solved) return;
  stopVoice();
  const a = animals[index];
  if (i !== a.answer) {
    $('animalHint').textContent = a.clue;
    selectChoice(1 - i);
    if (answers.includes(document.activeElement)) answers[selected].focus();
    frame();
    return;
  }
  const earned = visit && !visit.stamps.includes(index);
  if (earned) visit.collect(index);
  reveal(earned);
}
function reveal(earned) {
  solved = true;
  counter();
  $('pageLine').textContent = animals[index].fact;
  $('animalHint').textContent = earned
    ? visit.stamps.length === animals.length
      ? 'All twelve flowers are blooming by the nest!'
      : 'A new flower by the nest for the chicks!'
    : visit
      ? '✓ Flower earned'
      : '✓ You found it!';
  $('answers').hidden = true;
  $('again').hidden = false;
  frame();
}
answers.forEach((b, i) => (b.onclick = () => answer(i)));
function question() {
  stopVoice();
  const a = animals[index];
  solved = false;
  $('pageLine').textContent = a.question;
  $('animalHint').textContent = visit
    ? visit.stamps.includes(index)
      ? '✓ Flower earned'
      : 'Grow a flower for the chicks.'
    : '';
  answers.forEach((b, k) => (b.textContent = a.choices[k]));
  selectChoice(0);
  $('answers').hidden = false;
  $('again').hidden = true;
  frame();
}
$('again').onclick = question;
async function turn(i) {
  const mine = ++ticket;
  index = (i + cast.length) % cast.length;
  const { name, kind, home } = animals[index];
  counter();
  refreshVoice();
  $('home').textContent = home;
  $('pageName').textContent = name;
  $('kind').textContent = kind;
  if (visit?.stamps.includes(index)) reveal(false);
  else question();
  $('number').textContent = index + 1 + ' / ' + cast.length;
  const footer = $('friends').querySelector('footer');
  if (book.open && !matchMedia('(prefers-reduced-motion: reduce)').matches)
    footer.animate(
      [
        { transform: 'scaleX(0.94) skewY(-0.5deg)', opacity: 0.6 },
        { transform: 'none', opacity: 1 },
      ],
      { duration: 230, easing: 'ease-out' },
    );
  $('friends').dataset.page = index;
  $('friends').dataset.ready = 'false';
  stage.setAttribute('aria-label', name + ' in 3D. Drag to turn.');
  mixer?.stopAllAction();
  mixer = null;
  face = null;
  anchor.clear();
  dispose(actor);
  actor = null;
  shadow.visible = false;
  drag = null;
  tilt = 0;
  clock = 0;
  yaw = [0.38, -0.42, 0.73, -0.8, 0.3, 0.19, 0.2, 0.43, 0.16, 0.22, 0.28, 1.02][index];
  try {
    const bytes = cast[index];
    const { scene: root, animations } = await new GLTFLoader().parseAsync(
      bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength),
      '',
    );
    if (mine !== ticket) {
      dispose(root);
      return;
    }
    actor = root;
    root.traverse((o) => {
      if (!o.isMesh) return;
      o.frustumCulled = false;
      if (index <= 1 || index === 5)
        face = expression(o.material, index === 5 ? 'gecko' : index === 1 ? 'toto' : 'chick');
    });
    if (index === 11) {
      const mat = root.getObjectByName('FireflySkin').material;
      const pulse = { value: 0 };
      face = () => {
        pulse.value = 0.38 + 0.62 * Math.pow(0.5 + 0.5 * Math.cos(clock * 3.2), 2);
      };
      mat.onBeforeCompile = (shader) => {
        shader.uniforms.pulse = pulse;
        shader.vertexShader =
          'varying float lantern;\n' +
          shader.vertexShader.replace(
            '#include <begin_vertex>',
            '#include <begin_vertex>\nlantern = smoothstep(.22,.49,-position.z)*(1.-smoothstep(.32,.49,position.y));',
          );
        shader.fragmentShader =
          'varying float lantern; uniform float pulse;\n' +
          shader.fragmentShader.replace(
            '#include <emissivemap_fragment>',
            '#include <emissivemap_fragment>\ntotalEmissiveRadiance += lantern*pulse*vec3(1.6,1.03,.12);',
          );
      };
    }
    const box = new T.Box3().setFromObject(root, true),
      center = box.getCenter(new T.Vector3());
    const size = box.getSize(new T.Vector3());
    const scale = 1 / Math.max(size.x, size.y, size.z * 0.86);
    root.position.copy(center).multiplyScalar(-1);
    anchor.scale.setScalar(scale);
    anchor.add(root);
    shadow.position.y = -size.y * scale * 0.5 - 0.01;
    shadow.scale.set(1.22, 1.22, 1.22);
    shadow.visible = true;
    if (animations.length) {
      mixer = new T.AnimationMixer(root);
      mixer.clipAction(animations[0]).play();
    }
    book.dataset.ready = 'true';
  } catch (e) {
    console.error(e);
    $('pageLine').textContent = 'This friend could not load. Try another page.';
  }
}
export function bookFrame(dt) {
  if (!book.open) return false;
  const pad = navigator.getGamepads?.()[0];
  if (pad) {
    const current = pad.buttons.map((b) => b.pressed);
    const pressed = (k) => current[k] && !padButtons[k];
    if (pressed(4) || pressed(5)) turn(index + (pressed(4) ? -1 : 1));
    else if (pressed(14) || pressed(15)) {
      const dir = pressed(14) ? -1 : 1;
      if (solved) turn(index + dir);
      else selectChoice(dir < 0 ? 0 : 1);
    } else if (pressed(0)) solved ? turn(index + 1) : answer(selected);
    else if (pressed(3) && !$('readAnimal').hidden) $('readAnimal').click();
    else if (pressed(1) || pressed(9)) book.close();
    if (Math.abs(pad.axes[0]) > 0.18) yaw += pad.axes[0] * dt * 3;
    padButtons = current;
  }
  clock += dt;
  mixer?.update(dt);
  if (actor) {
    const floating = index >= 9;
    face?.(
      T.MathUtils.smoothstep(Math.abs(((clock + 1) % 4.7) - 0.12), 0.012, 0.122),
      0.045 * Math.sin(2 * clock),
      0,
    );
    anchor.rotation.set(tilt, yaw, 0, 'YXZ');
    anchor.position.y = floating ? 0.07 + 0.036 * Math.sin(3.7 * clock) : 0;
    if (floating) shadow.position.y = -0.45;
  }
  renderer.render(scene, camera);
  return true;
}
export function meetAnimal(i, session) {
  visit = session;
  index = i;
  openBook();
}
function openBook() {
  if (book.open) return;
  $('return').textContent = visit?.back ? 'Field book' : 'Back to story';
  padButtons = navigator.getGamepads?.()[0]?.buttons.map((b) => b.pressed) || [];
  book.showModal();
  if (!renderer) studio();
  frame();
  turn(index);
  if (!solved) answers[0].focus({ preventScroll: true });
}
$('browse').onclick = $('endBrowse').onclick = openBook;
$('return').onclick = () => book.close();
book.onclose = () => {
  stopVoice();
  const back = visit?.back;
  visit = null;
  ticket++;
  anchor.clear();
  dispose(actor);
  actor = null;
  mixer = null;
  face = null;
  renderer.clear();
  back?.();
};
$('before').onclick = () => turn(index - 1);
$('after').onclick = () => turn(index + 1);
stage.onpointerdown = (e) => {
  stage.setPointerCapture(e.pointerId);
  drag = [e.clientX, e.clientY, yaw, tilt];
};
stage.onpointermove = (e) => {
  if (drag) {
    yaw = drag[2] + (e.clientX - drag[0]) * 0.013;
    tilt = T.MathUtils.clamp(drag[3] + (e.clientY - drag[1]) * 0.008, -0.55, 0.88);
  }
};
stage.onlostpointercapture = () => {
  drag = null;
};
addEventListener(
  'keydown',
  (e) => {
    if (!book.open) return;
    e.stopImmediatePropagation();
    if (e.code === 'KeyF') {
      e.preventDefault();
      if (!e.repeat) book.close();
      return;
    }
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      const dir = e.key === 'ArrowLeft' ? -1 : 1;
      if (solved || e.shiftKey) turn(index + dir);
      else {
        selectChoice(dir < 0 ? 0 : 1);
        answers[selected].focus();
      }
    }
    if (e.code === 'KeyE' || (e.key === 'Enter' && (e.target === book || e.target === document.body))) {
      e.preventDefault();
      if (!e.repeat) solved ? turn(index + 1) : answer(selected);
    }
    if (e.key === 'a' || e.key === 'd') yaw += e.key === 'a' ? -0.16 : 0.16;
  },
  true,
);
addEventListener('resize', frame);
new ResizeObserver(frame).observe(stage);
