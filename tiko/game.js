import { harbourAssets } from './harbour-view.js';
import { harbour } from './harbour.js';
import { portLouis } from './market.js';
import { marketArt } from './market-view.js';
import { windGarden } from './wind.js';
import { fabric } from './cloth.js';
import { neighbours, steer } from './path.js';
import * as T from 'three';
import {
  $,
  V,
  clamp,
  scene,
  cam,
  renderer,
  tiko,
  village,
  run,
  work,
  craft,
  actors,
  ready,
  atmosphere,
  shade,
  shadow,
  runway,
  rings,
  straw,
  lightAt,
} from './world.js';
const { sin, cos, hypot, PI, min, max } = Math;
const key = 'dodo-forest.tiko.shadow.1',
  parts = ['Wheels', 'Bamboo', 'Cardboard', 'Twine'];
const designs = [
  {
    name: 'Glider',
    part: 'Cardboard',
    hint: 'Wide wings float longer',
    turn: 4.2,
    response: 5.4,
    power: 5.45,
    fall: 2.55,
    descent: 1.37,
    forward: 4.55,
  },
  {
    name: 'Dart',
    part: 'Dart',
    hint: 'Short wings turn faster',
    turn: 6.4,
    response: 10.8,
    power: 7.1,
    fall: 5.1,
    descent: 2.94,
    forward: 5.42,
  },
];
let design = 0,
  records = [null, null],
  misses = [0, 0, 0];
let found = new Set(),
  built = 0,
  complete = false,
  best = 0,
  muted = false,
  saved = false;
try {
  let data = JSON.parse(localStorage.getItem(key));
  if (data) {
    found = new Set(data.found.filter((x) => parts.includes(x)));
    built = found.size === 4 ? clamp(data.built, 0, 4) : 0;
    complete = !!data.complete;
    best = data.best || 0;
    design = data.design === 1 ? 1 : 0;
    if (Array.isArray(data.records) && data.records.length === 2) records = data.records;
    muted = !!data.muted;
    saved = true;
  }
} catch {}
function save() {
  try {
    localStorage.setItem(
      key,
      JSON.stringify({ found: [...found], built, complete, best, muted, design, records }),
    );
  } catch {}
}
let ac;
function ping(n = 0, vol = 0.06, whistle = false) {
  if (muted || !window.AudioContext) return;
  ac ??= new AudioContext();
  if (ac.state === 'suspended') ac.resume();
  const a = ac.createOscillator(),
    g = ac.createGain(),
    t = ac.currentTime;
  a.type = 'sine';
  a.frequency.value = 392 * 2 ** (n / 12);
  if (whistle) {
    const hz = a.frequency.value * 2;
    a.frequency.setValueAtTime(hz * 0.85, t);
    a.frequency.exponentialRampToValueAtTime(hz, t + 0.07);
    a.frequency.exponentialRampToValueAtTime(hz * 0.99, t + 0.27);
  }
  a.connect(g).connect(ac.destination);
  g.gain.setValueAtTime(0.001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.018);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.45);
  a.start();
  a.stop(t + 0.46);
}
const chime = () => [0, 4, 7, 12].forEach((x, i) => setTimeout(() => ping(x), 110 * i));
let mode = 'title',
  time = 0,
  walkTime = 0,
  modal = false,
  target,
  near,
  stick = [0, 0],
  held = false,
  pointer,
  keys = new Set(),
  vy = 0,
  score = 0,
  flightZ = 0,
  alt = 0,
  side = 0,
  drift = 0,
  crash = 0,
  flash = 0;
const bird = tiko.root,
  pos = bird.position;
const show = (id, b) => ($(id).hidden = !b);
const say = (s) => {
  $('task').textContent = s;
};
const button = (id, s, fn, cls = '') => {
  const el = document.createElement('button');
  el.textContent = s;
  el.className = cls;
  el.onclick = (e) => {
    e.stopPropagation();
    ping(3);
    fn();
  };
  $(id).append(el);
  return el;
};
const bay = harbour({
  setMode(next) {
    mode = next;
    controls();
  },
  ask,
  say,
  ping,
  chime,
  axis,
  button,
  clear,
  walk,
  toPort,
});
const port = portLouis({
  toBay,
  setMode(next) {
    mode = next;
    controls();
  },
  ask,
  ping,
  chime,
  say,
  walk,
  axis,
  button,
  clear,
  isPaused: () => modal,
});
let stock, coast;
function toBay() {
  show('cover', false);
  port.hide();
  ping(7);
  bay.enter(coast, stock);
}
if (location.hash === '#harbour') {
  $('cover').classList.add('coast');
  $('heading').querySelector('p').textContent = 'The Harbour Lights';
}
function toPort() {
  bay.hide();
  show('cover', false);
  ping(4);
  port.enter(stock);
}
if (location.hash === '#market') {
  $('cover').classList.add('port');
  $('heading').querySelector('p').textContent = 'Runaway at Port Louis';
}
const portReady = Promise.all([marketArt, harbourAssets])
  .then(([data, assets]) => {
    coast = assets;
    $('bay').disabled = false;
    $('bay').textContent = bay.visited ? 'Continue harbour' : 'Harbour lights';
    $('bay').onclick = toBay;
    show('bay', location.hash === '#harbour' || bay.visited);
    stock = data;
    $('port').disabled = false;
    $('port').textContent = port.visited ? 'Continue Port Louis' : 'Port Louis Market';
    $('port').onclick = toPort;
  })
  .catch((e) => {
    console.error(e);
    $('port').textContent = 'Market unavailable';
  });
function clear() {
  bay.forget();
  port.forget();
  keys.clear();
  held = false;
  pointer = null;
  stick = [0, 0];
  $('knob').style.transform = '';
  target = null;
}
function controls() {
  show('hud', !modal && mode !== 'title');
  show('buttons', !modal && (bay.active || port.active || ['walk', 'flight'].includes(mode)));
  show('bayBoard', !modal && mode === 'harbour');
  show('swing', !modal && mode === 'bell');
  $('hop').classList.toggle('boost', bay.active);
  $('hop').setAttribute('aria-label', bay.active ? 'Row faster' : 'Hop');
  show('marketBoard', !modal && port.active);
  show('board', !modal && mode === 'walk');
  show('parts', !modal && mode === 'build');
  show('hop', ['walk', 'market', 'loft', 'harbour'].includes(mode));
  show('stick', mode !== 'kite' && mode !== 'bell');
}
function close() {
  modal = false;
  show('veil', false);
  controls();
}
function ask(title, desc, choices, face) {
  clear();
  modal = true;
  controls();
  show('veil', true);
  $('subject').textContent = title;
  $('words').textContent = desc;
  $('choices').replaceChildren();
  show('portrait', face != null);
  if (face != null) $('portrait').style.background = 'var(--face' + face + ')';
  choices.forEach(([name, fn], i) =>
    button(
      'choices',
      name,
      () => {
        close();
        fn?.();
      },
      i ? 'alt' : '',
    ),
  );
  $('choices').firstChild.focus({ preventScroll: true });
}
function start(fresh = false) {
  ping(0);
  show('cover', false);
  if (fresh) {
    found.clear();
    music.reset();
    design = 0;
    built = 0;
    complete = false;
    save();
  }
  if (complete) {
    walk(true);
    renderer.render(scene, cam);
    return ending(false);
  }
  if (built > 0) return assemble();
  walk(true);
  renderer.render(scene, cam);
  if (fresh || !saved)
    ask(
      'A flying dodo?',
      'A great shadow swoops over the lane. “But dodos can’t fly!” gasps Tiko. “Unless… I built wings of my own?”',
      [
        [
          'Chase the shadow',
          () => {
            save();
            walkTime = 0;
          },
        ],
      ],
    );
}
Promise.all([ready, complete ? portReady : null])
  .then(() => {
    $('begin').disabled = false;
    $('begin').textContent = saved ? (complete ? 'My flight' : 'Continue') : 'Begin the story';
    $('begin').onclick = () => start();
    show('restart', saved && !['#market', '#harbour'].includes(location.hash));
    show('begin', location.hash !== '#harbour');
    $('restart').onclick = () => {
      show('cover', false);
      ask('Start again?', 'This clears Tiko’s parts and keeps your best flight.', [
        ['Keep playing', () => start()],
        ['Start again', () => start(true)],
      ]);
    };
  })
  .catch((e) => {
    console.error(e);
    $('begin').textContent = 'Couldn’t load the village';
  });
$('mute').setAttribute('aria-pressed', String(muted));
$('mute').onclick = () => {
  muted = !muted;
  $('mute').setAttribute('aria-pressed', String(muted));
  save();
  ping(3);
  $('mute').blur();
};
function pause() {
  if (modal || mode === 'title' || mode === 'end') return;
  if (bay.active) return bay.menu();
  if (port.active) return port.menu();
  let choices = [['Keep playing']];
  if (complete && stock) choices.push(['Port Louis Market', toPort]);
  if (mode === 'flight') choices.push(['Retry flight', launch]);
  if (mode !== 'walk') choices.push(['Village', () => walk(true)]);
  choices.push(['Story cover', () => location.reload()]);
  ask('Take a breather', mode === 'walk' ? directions() : 'Tiko’s parts are saved on this device.', choices);
}
$('pause').onclick = pause;
$('task').onclick = pause;
const stops = [
  { x: -11, z: 2.54, label: 'Cardboard', part: 'Cardboard', action: 'Pick up' },
  { x: -5.8, z: 0.43, label: 'Pip', part: 'Twine', action: 'Talk' },
  { x: 5.8, z: 0.58, label: 'Toto', part: 'Wheels', action: 'Talk' },
  { x: 10.88, z: 2.58, label: 'Bamboo', part: 'Bamboo', action: 'Pick up' },
  { x: 0, z: -1.3, label: 'Workshop', action: 'Enter' },
];
for (const t of stops) {
  const b = (t.marker = button('board', t.action === 'Talk' ? '!' : '+', () => visit(t), 'mark'));
  b.setAttribute('aria-label', t.label);
  const span = document.createElement('span');
  span.textContent = t.label;
  b.append(span);
}
function open(t) {
  return t.part ? !found.has(t.part) : found.size === 4;
}
const music = windGarden(village, $('board'), tiko, (note, answer) => ping(note, 0.09, answer));
let pin = null;
function directions() {
  return found.size === 4
    ? 'All four parts! Go to the yellow workshop door in the middle of the village.'
    : 'Go left for Pip’s string and the cardboard. Go right for Toto’s wheels and bamboo. Tap a gold marker to walk there. Spin all three pinwheels for a surprise!';
}
function updateVillage() {
  const all = found.size === 4;
  say(all ? 'Back to the workshop' : 'Find the parts   ' + found.size + ' / 4');
  village.getObjectByName('Parcel').visible = !found.has('Cardboard');
  village.getObjectByName('Poles').visible = !found.has('Bamboo');
  $('hint').textContent = all ? 'Follow the kite on the door' : 'Tap a marker or walk with the arrows';
}
function walk(reset = false) {
  bay.hide();
  port.hide();
  mode = 'walk';
  clear();
  controls();
  atmosphere();
  lightAt(0);
  village.visible = true;
  run.visible = false;
  craft.visible = false;
  scene.add(bird);
  bird.scale.setScalar(1);
  bird.rotation.set(0, 0.32, 0);
  if (reset) {
    pos.set(1.52, 0, 2.38);
    vy = 0;
    walkTime = 0;
  }
  updateVillage();
  cameraWalk(1);
}
function collect(part) {
  found.add(part);
  chime();
  tiko.startJoy();
  save();
  updateVillage();
  if (found.size === 4)
    ask('All four parts!', 'The yellow door has a kite on it. Let’s build our flying machine!', [
      ['To the workshop', () => visit(stops[4])],
      ['Keep exploring'],
    ]);
}
function visit(t) {
  if (mode !== 'walk' || modal) return;
  if (hypot(t.x - pos.x, t.z - pos.z) > 1.48) {
    target = t;
    return;
  }
  clear();
  tiko.startPeck();
  if (!t.part) {
    if (found.size === 4) assemble();
    else ask('Tiko’s workshop', directions(), [['Find a part', () => visit(closest())]]);
  } else if (t.part === 'Cardboard')
    ask('A box with a secret', '“Two flaps,” says Tiko. “Two wings!” The old box still smells of mangoes.', [
      ['Fold the wings', () => collect(t.part)],
    ]);
  else if (t.part === 'Bamboo')
    ask(
      'A bundle of bamboo',
      'Tiko lifts a hollow pole. “So light! This could hold my wings out straight.”',
      [['Take bamboo', () => collect(t.part)]],
    );
  else if (t.part === 'Twine')
    ask(
      'Pip’s lunch',
      '“Help me pack my lunch and you can have this ball of string!” What could a pink pigeon eat?',
      [
        [
          'A little fish',
          () =>
            ask('Pip has a clue', '“Look up! My lunch grows on a tree.”', [['Try again', () => visit(t)]], 2),
        ],
        [
          'A ripe mango',
          () =>
            ask(
              'Thank you, Tiko!',
              '“Pink pigeons like me eat fruit, leaves and flowers. We only live naturally in Mauritius!”',
              [['Take string', () => collect(t.part)]],
              2,
            ),
        ],
      ],
      2,
    );
  else racePuzzle();
}
function racePuzzle(step = 0) {
  const sequence = ['Left', 'Right', 'Right', 'Left'];
  const play = () => {
    let i = 0;
    const btns = [...$('choices').children];
    btns.forEach((b) => {
      b.disabled = true;
      b.classList.add('beat');
    });
    const id = setInterval(() => {
      btns.forEach((b) => (b.style.transform = ''));
      if (i === step + 2) {
        clearInterval(id);
        btns.forEach((b) => (b.disabled = false));
        $('words').textContent = 'Your turn! Tap the same wheels in order.';
        btns[0].focus();
        return;
      }
      const j = +(sequence[i++] === 'Right');
      ping(j ? 9 : 0);
      btns[j].style.transform = 'scale(1.16) translateY(-6px)';
      $('words').textContent = j ? 'Right!' : 'Left!';
      setTimeout(() => (btns[j].style.transform = ''), 385);
    }, 660);
  };
  let i = 0;
  const hit = (s) => {
    if (sequence[i] !== s) {
      ask(
        'One more go',
        '“Listen to my wheels first, then copy the pattern.”',
        [['Try again', () => racePuzzle(step)]],
        1,
      );
      return;
    }
    ping(s === 'Right' ? 9 : 0);
    i++;
    if (i < step + 2) {
      modal = true;
      controls();
      show('veil', true);
      $('words').textContent = 'Good! Which comes next?';
      return;
    }
    if (step === 0) ask('You got it!', '“Now try three taps.”', [['Listen', () => racePuzzle(1)]], 1);
    else
      ask(
        'Ready to roll',
        '“My old cart wheels are yours. Save me a seat!” says Toto.',
        [['Take wheels', () => collect('Wheels')]],
        1,
      );
  };
  ask(
    'Toto’s tapping wheels',
    '“Watch my wheels, then tap them in the same order!”',
    [
      ['Left', () => hit('Left')],
      ['Right', () => hit('Right')],
    ],
    1,
  );
  play();
}
function closest() {
  return stops
    .filter(open)
    .sort((a, b) => hypot(pos.x - a.x, pos.z - a.z) - hypot(pos.x - b.x, pos.z - b.z))[0];
}
function cameraWalk(k) {
  let x = clamp(pos.x, -11.33, 11.33),
    z = pos.z;
  cam.position.lerp(V(x, 2.78 + z * 0.08, 8.17 + z * 0.78), k);
  cam.lookAt(cam.position.x, 1.37, cam.position.z - 8.25);
  cam.updateMatrixWorld();
}
const vec = V();
function markers() {
  for (const t of stops) {
    const b = t.marker;
    if (!open(t)) {
      b.hidden = true;
      continue;
    }
    vec.set(t.x, t.part ? (t.action === 'Talk' ? 1.54 : 0.94) : 1.78, t.z).project(cam);
    let x = (innerWidth * (vec.x + 1)) / 2,
      y = (innerHeight * (1 - vec.y)) / 2;
    b.hidden = false;
    const edge = clamp(x, 45, innerWidth - 45);
    if (edge !== x) y = innerHeight * (t.action === 'Talk' ? 0.4 : 0.61);
    b.style.left = edge + 'px';
    b.style.top = clamp(y, innerHeight * 0.31, innerHeight * 0.68) + 'px';
    b.firstChild.nodeValue =
      edge !== x ? (x < 45 ? '‹' : '›') : t.action === 'Talk' ? '!' : t.part ? '+' : '↟';
  }
}
function villageStep(dt) {
  walkTime += dt;
  actors.forEach((m) => m.update(dt));
  shadow.position.x = -6.9 + walkTime * 3.76;
  shadow.position.z = 1.96 + 0.35 * sin(walkTime * 3);
  shadow.visible = walkTime < 5.6;
  let [dx, dz] = axis(),
    speed = 0;
  if (dx || dz) target = null;
  if (target) {
    dx = target.x - pos.x;
    dz = target.z - pos.z;
    if (hypot(dx, dz) < (target.marker ? 1.19 : 0.125)) {
      const end = target;
      target = null;
      dx = dz = 0;
      if (end.marker) visit(end);
    } else [dx, dz] = steer(pos, target);
  }
  const len = hypot(dx, dz);
  if (len > 0.02) {
    speed = 3.87 * min(1, target ? 1 : len);
    const a = Math.atan2(dx, dz);
    bird.rotation.y += Math.atan2(sin(a - bird.rotation.y), cos(a - bird.rotation.y)) * min(1, 14 * dt);
    pos.x = clamp(pos.x + (speed * dt * dx) / len, -12.56, 12.56);
    pos.z = clamp(pos.z + (speed * dt * dz) / len, -0.73, 4.24);
  }
  // Step around neighbours, keeping the action radius larger than their footprints.
  for (const [cx, cz, pad] of neighbours) {
    const x = pos.x - cx,
      z = pos.z - cz,
      r = hypot(x, z);
    if (r < pad && pos.y < 0.55) {
      const a = Math.atan2(z, x);
      pos.x = cx + pad * cos(a);
      pos.z = clamp(cz + pad * sin(a), -0.73, 4.24);
      if (target && !target.marker && hypot(target.x - cx, target.z - cz) < pad) target = null;
    }
  }
  if (pos.y > 0 || vy > 0) {
    vy -= 13 * dt;
    pos.y += vy * dt;
    if (pos.y <= 0) {
      pos.y = 0;
      vy = 0;
      tiko.land(0.66);
    }
  }
  tiko.update(dt, { speed, grounded: pos.y <= 0, vy, flutter: false, walkSpeed: 2.45, runSpeed: 4.4 });
  shade.position.set(pos.x, 0.014, pos.z);
  shade.material.opacity = 0.52 - 0.28 * pos.y;
  cameraWalk(1 - Math.exp(-7 * dt));
  markers();
  near = stops.filter((t) => open(t) || !t.part).find((t) => hypot(pos.x - t.x, pos.z - t.z) < 1.48);
  const response = music.update(dt, cam, speed > 0.02, pos.y > 0);
  pin = response.near;
  $('hint').textContent =
    response.message ||
    (found.size === 4
      ? 'Follow the kite on the door'
      : walkTime > 5 && walkTime % 16 < 10
        ? 'Try the musical pinwheels'
        : 'Tap a marker or walk with the arrows');
  $('act').textContent = near ? near.action : target ? 'Stop' : pin !== null ? 'Spin' : 'Guide me';
}

let fitting = null,
  fitTime = 0;
const clues = [
  'What lets a cart roll?',
  'Which poles hold up wings?',
  'What folds into wings?',
  'Tie it all together!',
];
const label = (p) => (p === 'Twine' ? 'String' : p);
function selectWings() {
  for (const [i, d] of designs.entries()) craft.getObjectByName(d.part).visible = built >= 3 && design === i;
}
function resetCraft() {
  for (const part of craft.children) {
    if (part === bird) continue;
    part.position.set(0, part.name === 'Rotor' ? 0.56 : 0, part.name === 'Rotor' ? 0.85 : 0);
    part.rotation.set(0, 0, 0);
  }
  fitting = null;
  fitTime = 0;
}
function assemble() {
  mode = 'build';
  clear();
  controls();
  village.visible = run.visible = false;
  atmosphere(true);
  lightAt(0);
  resetCraft();
  work.add(craft);
  craft.visible = true;
  craft.position.set(0, 0, 0);
  craft.rotation.set(0, -0.75, 0);
  work.add(bird);
  bird.scale.setScalar(0.85);
  bird.rotation.set(0, -0.6, 0);
  pos.set(2.17, 0, -1.26);
  bench();
}
function bench() {
  say(built < 4 ? clues[built] : designs[design].hint);
  $('parts').replaceChildren();
  for (const o of craft.children)
    o.visible =
      o.name === 'Cart' || (parts.indexOf(o.name) >= 0 && parts.indexOf(o.name) < built) || built === 4;
  for (const part of ['Cardboard', 'Twine', 'Wheels', 'Bamboo']) {
    if (parts.indexOf(part) < built) continue;
    button('parts', label(part), () => {
      if (part !== parts[built]) {
        const hint = [
          'They’re round.',
          'Find the long, hollow stems.',
          'Use the sides of the box.',
          'We need a knot.',
        ][built];
        ask('Try another piece', hint, [['Back to work']]);
        return;
      }
      if (fitting) fitting.position.y = 0;
      fitting = craft.getObjectByName(part);
      fitTime = 0.46;
      built++;
      save();
      chime();
      tiko.startJoy();
      bench();
    });
  }
  selectWings();
  if (built === 4) {
    for (const [i, d] of designs.entries()) {
      const option = button(
        'parts',
        d.name,
        () => {
          if (design === i) return;
          if (fitting) fitting.position.y = 0;
          design = i;
          save();
          selectWings();
          fitting = craft.getObjectByName(d.part);
          fitTime = 0.33;
          tiko.startJoy();
          ping(i ? 9 : 0);
          say(d.hint);
          for (const b of $('parts').querySelectorAll('[aria-pressed]'))
            b.setAttribute('aria-pressed', String(b === option));
        },
        'wingChoice',
      );
      option.setAttribute('aria-pressed', String(design === i));
    }
    button('parts', 'Test the wings', briefing);
  }
}
function buildStep(dt) {
  if (fitting) {
    fitTime = max(0, fitTime - dt);
    fitting.position.y = 1.12 * (fitTime / 0.46) ** 2;
    if (!fitTime) fitting = null;
  }
  const d = max(5.95, 4.98 / (cam.aspect * Math.tan((cam.fov * PI) / 360) * 2));
  cam.position.set(0.05, 1.1 + d * 0.306, d);
  cam.lookAt(0.05, 0.75, 0);
  craft.rotation.y = -0.57 + sin(time * 0.72) * 0.29;
  craft.getObjectByName('Rotor').rotation.z += dt * 3;
  tiko.update(dt, { speed: 0, grounded: true, vy: 0, walkSpeed: 2, runSpeed: 4 });
}
function briefing() {
  ask(
    designs[design].name +
      (records[design] === null ? ' • First flight' : ' • Best ' + records[design] + ' / 5'),
    designs[design].hint +
      '. Steer left and right. Hold Lift or Space to rise. Let go to glide down. Can you fly through all five golden hoops?',
    [['Let’s fly!', launch], ['Back to work']],
  );
}
function launch() {
  mode = 'flight';
  clear();
  controls();
  atmosphere();
  runway();
  if (fitting) {
    fitting.position.y = 0;
    fitting = null;
  }
  straw.visible = false;
  village.visible = false;
  run.visible = true;
  run.add(craft);
  craft.visible = true;
  craft.rotation.set(0, PI, 0);
  craft.children.forEach((o) => {
    o.visible = true;
    o.position.y = o.name === 'Rotor' ? 0.56 : 0;
  });
  resetCraft();
  selectWings();
  misses = [0, 0, 0];
  craft.add(bird);
  bird.rotation.set(0, 0, 0);
  bird.scale.setScalar(0.92);
  pos.set(0, 0.34, 0);
  rings.forEach((r) => {
    r.visible = true;
    r.userData.passed = false;
  });
  score = alt = side = flightZ = drift = vy = crash = flash = 0;
  $('act').textContent = 'Lift';
  $('hint').textContent = 'Hold Lift or Space to rise';
  say('Golden hoops   0 / 5');
  flightStep(0);
}
function flightStep(dt) {
  if (crash) {
    crash += dt;
    straw.visible = true;
    straw.position.set(side, 0, -56);
    straw.children.forEach((o, i) => {
      const angle = i * 2.4,
        k = 1 + (i % 7) * 0.51;
      o.position.set(
        cos(angle) * k * crash,
        max(0.04, 0.72 + (3 + (i % 6)) * crash - 6.8 * crash * crash),
        sin(angle) * k * crash,
      );
      o.rotation.set(i + crash * k, angle, crash * 8);
    });
    craft.rotation.z = 0.32 * sin(crash * 10) * Math.exp(-crash);
    craft.rotation.x = 0.38 * sin(min(1, crash * 1.4) * PI);
    const rotor = craft.getObjectByName('Rotor');
    const jump = min(crash, 1.3);
    rotor.position.set(-jump * 1.76, max(0.159, 0.56 + 5.6 * jump - 5.15 * jump * jump), 0.85 - jump * 1.76);
    rotor.rotation.y = jump * 6;
    rotor.rotation.x = jump * 2.8;
    const nudge = Math.exp(-crash * 2) * sin(crash * 15);
    craft.getObjectByName(designs[design].part).rotation.z = nudge * 0.18;
    if (crash > 1.65) {
      ending(true);
      return;
    }
  } else {
    const dx = axis()[0],
      lift = padLift || held || keys.has('Space') || keys.has('ArrowUp') || keys.has('KeyW');
    const plane = designs[design];
    drift += (dx * plane.turn - drift) * (1 - Math.exp(-plane.response * dt));
    side = clamp(side + drift * dt, -3.25, 3.25);
    flightZ -= dt * min(plane.forward, 3 - flightZ * 0.37);
    vy = clamp(vy + dt * (lift ? plane.power : -plane.fall), -plane.descent, 2.74);
    alt = clamp(alt + dt * vy, 0, 3.9);
    if (alt === 0 || alt === 3.9) vy = 0;
    if (flightZ < -51) alt = min(alt, -flightZ >= 56 ? 0 : (56 + flightZ) * 0.78);
    craft.position.set(side, alt, flightZ);
    const wobble = min(1, alt) * (0.042 * sin(time * 6.1) + 0.021 * cos(time * 10.3));
    craft.rotation.set(-vy * 0.055 + wobble * 0.6, PI - drift * 0.043, -drift * 0.054 + wobble);
    for (const o of rings) {
      if (o.userData.passed || flightZ > o.position.z) continue;
      o.userData.passed = true;
      if (hypot(side - o.position.x, alt + 0.84 - o.position.y) < 1.54) {
        o.visible = false;
        score++;
        ping(score * 2);
        say('Golden hoops   ' + score + ' / 5');
        flash = 0.53;
      } else {
        const dh = alt + 0.84 - o.position.y;
        misses[Math.abs(side - o.position.x) > Math.abs(dh) ? 0 : dh < 0 ? 1 : 2]++;
      }
    }
    if (flightZ <= -56) {
      crash = 0.001;
      ping(-16);
      tiko.land(0.94);
    }
  }
  flash = max(0, flash - dt);
  $('hint').textContent = crash
    ? 'Pooooof!'
    : flash
      ? 'Through the hoop!'
      : flightZ < -50
        ? 'Look out for the hay!'
        : 'Hold Lift or Space to rise';
  craft.getObjectByName('Rotor').rotation.z += dt * 23;
  tiko.update(dt, { speed: 0, grounded: true, vy: 0, walkSpeed: 2, runSpeed: 4 });
  // Counterbalance the cart and throw both wings out when the propeller flies off.
  tiko.head.rotation.z = drift * 0.033;
  tiko.head.rotation.y = -drift * 0.055;
  if (crash) {
    const brace = Math.sin(PI * min(1, crash / 1.35));
    tiko.head.rotation.x = 0.44 * Math.sin(6 * crash) * brace;
    tiko.jaw.rotation.x = 0.58 * brace;
    tiko.wings[0].rotation.z = 1.5 * brace;
    tiko.wings[1].rotation.z = -1.5 * brace;
    bird.rotation.y = 2.75 * T.MathUtils.smoothstep(crash, 0.4, 1.1);
  } else if (flash > 0) tiko.jaw.rotation.x = 0.38;
  tiko.pose();
  const a = run.rotation.x;
  lightAt(flightZ);
  cam.position.copy(
    V(side * 0.78, 4.1 + alt * 0.51, flightZ + max(8.1, 5.2 / cam.aspect)).applyAxisAngle(V(1, 0, 0), a),
  );
  cam.lookAt(V(side * 0.52, 1.45 + 0.59 * alt, flightZ - 4.5).applyAxisAngle(V(1, 0, 0), a));
}
function ending(justFinished) {
  const first = !complete;
  if (justFinished) records[design] = max(score, records[design] || 0);
  const advice =
    score === 5
      ? 'Five hoops! Can the other wings do it too?'
      : [
          design ? 'Try short taps to steer the Dart.' : 'Try the Dart for quicker turns.',
          design ? 'The Glider stays up longer.' : 'Lift a little earlier to reach the high hoops.',
          'Let go of Lift sooner for low hoops.',
        ][misses.indexOf(max(...misses))];
  complete = true;
  best = max(score, best);
  save();
  mode = 'end';
  controls();
  chime();
  ask(
    'A clue in the hay!',
    (justFinished
      ? designs[design].name + ' • ' + score + ' / 5. ' + advice + ' '
      : 'Best flight • ' + best + ' / 5. ') +
      (first
        ? 'A ribbon tickles Tiko’s beak. It says “Port Louis Market!”'
        : 'The ribbon points to Port Louis Market!'),
    [
      ['Fly again', launch],
      ['Explore', () => walk(true)],
      ['Change wings', assemble],
      ...(stock ? [['Port Louis Market', toPort]] : []),
      ['Story cover', () => location.reload()],
    ],
  );
}
function axis() {
  return [
    clamp(
      padX +
        stick[0] +
        Number(keys.has('KeyD') || keys.has('ArrowRight')) -
        Number(keys.has('KeyA') || keys.has('ArrowLeft')),
      -1,
      1,
    ),
    clamp(
      padZ +
        stick[1] +
        Number(keys.has('KeyS') || keys.has('ArrowDown')) -
        Number(keys.has('KeyW') || keys.has('ArrowUp')),
      -1,
      1,
    ),
  ];
}
function hop() {
  if (bay.active && !modal) return bay.hop();
  if (port.active && !modal) return port.hop();
  if (!modal && mode === 'walk' && pos.y === 0) {
    vy = 4.6;
    ping(7);
  }
}
function act() {
  if (bay.active && !modal) return bay.act();
  if (port.active && !modal) return port.act();
  if (mode !== 'walk' || modal) return;
  if (near) visit(near);
  else if (target) target = null;
  else if (pin !== null) music.spin(pin);
  else visit(closest());
}
$('hop').onclick = hop;
$('act').onclick = act;
$('act').onpointerdown = (e) => {
  if (mode === 'flight') {
    held = true;
    $('act').setPointerCapture(e.pointerId);
  }
};
$('act').onpointerup = $('act').onpointercancel = $('act').onlostpointercapture = () => (held = false);
$('stick').onpointerdown = (e) => {
  pointer = e.pointerId;
  $('stick').setPointerCapture(pointer);
  $('stick').onpointermove(e);
};
$('stick').onpointermove = (e) => {
  if (pointer !== e.pointerId) return;
  const r = $('stick').getBoundingClientRect(),
    dx = e.clientX - r.left - r.width / 2,
    dz = e.clientY - r.top - r.height / 2;
  const len = max(hypot(dx, dz), r.width * 0.34);
  stick = [dx / len, dz / len];
  $('knob').style.transform = 'translate(' + stick[0] * 56 + '%,' + stick[1] * 56 + '%)';
};
$('stick').onlostpointercapture = () => {
  stick = [0, 0];
  pointer = null;
  $('knob').style.transform = '';
};
$('world').onpointerdown = (e) => {
  if (bay.active && !modal) return bay.touch(e);
  if (port.active && !modal) return port.touch(e);
  if (mode !== 'walk' || modal) return;
  const ray = new T.Raycaster();
  ray.setFromCamera({ x: (e.clientX / innerWidth) * 2 - 1, y: 1 - (e.clientY / innerHeight) * 2 }, cam);
  const p = ray.ray.intersectPlane(new T.Plane(V(0, 1, 0), 0), V());
  if (p) target = { x: clamp(p.x, -12.56, 12.56), z: clamp(p.z, -0.73, 4.24) };
};
onkeydown = (e) => {
  if (modal || mode === 'title') return;
  if (e.code === 'Escape') {
    pause();
    return;
  }
  if (mode === 'build') return;
  if (['Space', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Enter', 'KeyE'].includes(e.code))
    e.preventDefault();
  if (!e.repeat) {
    if (e.code === 'Space') hop();
    if (e.code === 'KeyE' || e.code === 'Enter') act();
  }
  keys.add(e.code);
};
onkeyup = (e) => keys.delete(e.code);
onblur = () => {
  clear();
  if ((mode === 'flight' || mode === 'ride') && !modal) pause();
};
let padX = 0,
  padZ = 0,
  padLift = false,
  previous = [];
function gamepad() {
  const pad = navigator.getGamepads?.()[0];
  padX = padZ = 0;
  padLift = false;
  if (!pad) {
    previous = [];
    return;
  }
  const on = pad.buttons.map((b) => b.pressed),
    tap = (i) => on[i] && !previous[i];
  const dead = (a) => (Math.abs(a) > 0.18 ? a : 0);
  if (modal || mode === 'title' || mode === 'build') {
    const options = [
      ...$(modal ? 'choices' : mode === 'title' ? 'start' : 'parts').querySelectorAll('button'),
    ].filter((b) => !b.hidden && !b.disabled);
    if (mode === 'title' && !modal && location.hash === '#harbour')
      options.sort((a, b) => Number(b.id === 'bay') - Number(a.id === 'bay'));
    if (mode === 'title' && !modal && location.hash === '#market')
      options.sort((a, b) => Number(b.id === 'port') - Number(a.id === 'port'));
    let i = options.indexOf(document.activeElement);
    if (options.length) {
      const d = tap(14) || tap(12) ? -1 : tap(15) || tap(13) ? 1 : 0;
      if (d || i < 0) {
        i = (max(0, i) + d + options.length) % options.length;
        options[i].focus();
      }
      if (tap(0)) options[i].click();
    }
  } else {
    padX = dead(pad.axes[0]) + (on[15] ? 1 : 0) - (on[14] ? 1 : 0);
    padZ = dead(pad.axes[1]) + (on[13] ? 1 : 0) - (on[12] ? 1 : 0);
    if (tap(0)) act();
    if (tap(1)) hop();
    padLift = on[0] || on[1];
  }
  if (tap(9)) pause();
  previous = on;
}
let last = performance.now(),
  updateFabric;
ready.then(() => {
  updateFabric = fabric(tiko, craft);
});
function tick(now) {
  const dt = min(0.06, (now - last) / 1000);
  last = now;
  gamepad();
  if (!modal && mode !== 'title' && mode !== 'end') {
    time += dt;
    if (bay.active) bay.step(dt);
    else if (port.active) port.step(dt);
    else if (mode === 'walk') villageStep(dt);
    if (mode === 'build') buildStep(dt);
    if (mode === 'flight') flightStep(dt);
    updateFabric(dt, bay.active || mode === 'ride' || (mode === 'flight' && !crash), drift);
    renderer.render(scene, cam);
  }
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);
