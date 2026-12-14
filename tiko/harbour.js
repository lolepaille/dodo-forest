import * as T from 'three';
import { $, V, tiko, scene, cam, renderer, clamp, village, run, craft, atmosphere } from './world.js';
import { buildBay, berths, turtles } from './harbour-view.js';
const { min, max, hypot, sin, cos, PI } = Math;
const key = 'dodo-forest.tiko.harbour.1';
const fresh = () => ({ rings: 0, joined: [false, false], home: false, lit: false, mirrors: [0, 1, 0, 1] });
const stops = [...berths, ...turtles.map(([x, z], i) => ({ x, z, name: ['Pipette', 'Bibi'][i], id: i }))];
// 0 is a / mirror. Each ray starts at the left edge of the upper row.
function trace(mirrors) {
  let x = 0,
    y = 0,
    dx = 1,
    dy = 0;
  const points = ['0,25'];
  const reached = new Set();
  while (x >= 0 && x < 2 && y >= 0 && y < 2) {
    const i = x + y * 2;
    reached.add(i);
    points.push(25 + x * 50 + ',' + (25 + y * 50));
    const sign = mirrors[i] ? 1 : -1;
    [dx, dy] = [sign * dy, sign * dx];
    x += dx;
    y += dy;
  }
  points.push(clamp(x * 50 + 25, 0, 100) + ',' + clamp(y * 50 + 25, 0, 100));
  return { reached, points: points.join(' '), lit: x === 2 && y === 0 };
}
export function harbour({ ask, say, ping, chime, axis, button, setMode, clear, walk, toPort }) {
  let progress = fresh(),
    visited = false;
  try {
    const s = JSON.parse(localStorage.getItem(key));
    if (s && s.joined?.length === 2 && s.mirrors?.length === 4 && [0, 1, 2, 3].includes(s.rings)) {
      progress = s;
      visited = true;
    }
  } catch {}
  let view,
    boat,
    p,
    goal,
    nearest,
    active = false,
    ringing = false,
    elapsed = 0,
    clock = 0,
    grace = 0,
    misses = 0,
    boost = 0,
    request = '',
    until = 0,
    arrival = 0;
  const velocity = V();
  const count = () => progress.joined.filter(Boolean).length;
  const done = () => progress.home && progress.rings === 3;
  function save() {
    visited = true;
    try {
      localStorage.setItem(key, JSON.stringify(progress));
    } catch {}
  }
  function forget() {
    goal = null;
    boost = 0;
    velocity.setScalar(0);
  }
  function hide() {
    active = ringing = false;
    if (view) view.root.visible = false;
    $('swing').hidden = true;
    $('bayBoard').replaceChildren();
    forget();
  }
  function enter(assets, stock) {
    const first = !visited;
    view ??= buildBay(assets, stock[1]);
    boat = view.boat;
    p = boat.position;
    active = true;
    ringing = false;
    arrival = 0;
    until = 0;
    clear();
    setMode('harbour');
    atmosphere();
    village.visible = run.visible = craft.visible = false;
    view.root.visible = true;
    scene.fog = null;
    boat.add(tiko.root);
    tiko.root.rotation.set(0, 0, 0);
    tiko.root.position.set(0, 0.347, -0.15);
    tiko.root.scale.setScalar(0.97);
    p.set(0, 0, 3.62);
    boat.rotation.set(0, -0.63, 0);
    createMarkers();
    save();
    step(0);
    renderer.render(scene, cam);
    if (first) intro();
  }
  function intro() {
    ask(
      'The harbour lights',
      '“You found my kite!” calls Mina’s grandpa. “The lantern parade starts at sunset. Ring the jetty bell and guide two little turtles to the mangroves. Then we can light the harbour!”',
      [['Take the oars'], ['Start at the bell', () => go(stops[0])]],
    );
  }
  function choice() {
    if (progress.lit) return stops[1];
    if (progress.rings < 3) return stops[0];
    if (count() < 2) return stops[progress.joined[0] ? 4 : 3];
    return progress.home ? stops[1] : stops[2];
  }
  function instruction() {
    if (progress.lit) return 'Follow the lanterns across the bay';
    if (ringing) return elapsed < grace ? 'Let the bell swing back' : 'Ring when the bead is in the gold';
    if (done()) return 'Meet Grandpa at the lighthouse';
    if (count() === 2 && !progress.home) return 'Lead both turtles to Roots';
    return progress.rings === 3
      ? 'Find the turtles in the golden circles'
      : 'Tap the sea to row or choose a marker';
  }
  function message(s) {
    request = s;
    until = clock + 2.25;
  }
  function available(o) {
    if (progress.lit) return false;
    if (o.id != null) return !progress.joined[o.id];
    if (o === stops[0]) return progress.rings < 3;
    if (o === stops[2]) return !progress.home;
    return true;
  }
  function createMarkers() {
    $('bayBoard').replaceChildren();
    for (const stop of stops.filter(available)) {
      const mark = (stop.mark = button('bayBoard', '!', () => go(stop), 'mark'));
      mark.setAttribute('aria-label', stop.name);
      const span = document.createElement('span');
      span.textContent = stop.name;
      mark.append(span);
    }
  }
  function markers() {
    const sides = [[], []],
      placed = [];
    for (const o of stops.filter(available)) {
      const b = o.mark;
      const a = V(o.x, o.id != null ? 0.73 : 2.82, o.z - (o.id == null ? 3.3 : 0)).project(cam);
      const x = ((1 + a.x) * innerWidth) / 2,
        y = ((1 - a.y) * innerHeight) / 2;
      const border = x < 78 || x > innerWidth - 78 || a.z > 1 || y > innerHeight * 0.73;
      b.classList.toggle('next', o === choice());
      if (border) {
        sides[+(o.x >= p.x)].push(o);
        continue;
      }
      const top = clamp(y, Math.max(103, innerHeight * 0.24), innerHeight * 0.63);
      if (placed.some((pt) => Math.abs(x - pt.x) < 77 && Math.abs(top - pt.top) < 65)) {
        sides[+(o.x >= p.x)].push(o);
        continue;
      }
      placed.push({ x, top });
      b.style.left = x + 'px';
      b.style.top = top + 'px';
      b.firstChild.nodeValue = o.id == null ? '!' : '♡';
    }
    sides.forEach((list, i) =>
      list.forEach((o, j) => {
        o.mark.style.left = (i ? innerWidth - 41 : 41) + 'px';
        o.mark.style.top = max(102, innerHeight * 0.28) + j * min(73, innerHeight * 0.14) + 'px';
        o.mark.firstChild.nodeValue = o.z > p.z + 3 ? '↓' : i ? '›' : '‹';
      }),
    );
  }
  function dist(o) {
    return hypot(p.x - o.x, p.z - o.z);
  }
  function go(o) {
    if (!o || !available(o)) return;
    if (dist(o) > 1.18) {
      goal = o;
      return;
    }
    forget();
    until = 0;
    if (o.id != null) {
      join(o);
      return;
    }
    if (o.name === 'Bell') {
      ask(
        'The tide bell',
        'Pull the rope when the white bead reaches the gold band. Ring three times to call the boats.',
        [['Try the bell', startBell], ['Row away']],
      );
    } else if (o.name === 'Roots') {
      if (count() < 2)
        ask(
          'Among the roots',
          'See how the mangrove roots reach into the water? Little fish hide here. Find both turtles, then lead them back to this quiet channel.',
          [['Find a turtle', () => go(stops[progress.joined[0] ? 4 : 3])], ['Explore']],
        );
      else {
        progress.home = true;
        save();
        createMarkers();
        chime();
        tiko.startJoy();
        ask(
          'Two little swimmers',
          'Pipette and Bibi slip through the roots. They leave tiny bubbles all the way to the open sea.',
          [[done() ? 'To Grandpa' : 'Ring the bell', () => go(choice())], ['Stay here']],
        );
      }
    } else if (progress.lit) ending();
    else if (done()) mirrors();
    else
      ask(
        'Grandpa’s invitation',
        progress.home
          ? '“The turtles made it through! Can you ring the bell three times to call the boats?”'
          : progress.rings === 3
            ? '“Here come the boats. Show the little turtles the quiet way through the mangroves.”'
            : '“Our kite will lead the parade! First, call the boats with the bell and guide the two turtles through the mangroves.”',
        [['Guide me', () => go(choice())], ['Explore']],
      );
  }
  function join(o) {
    if (progress.joined[o.id]) return;
    forget();
    progress.joined[o.id] = true;
    save();
    createMarkers();
    tiko.startJoy();
    chime();
    if (count() === 1) {
      ask(
        o.name + ' says hello',
        '“I dug out of the sand and followed the waves. But where’s my sister?” A tiny flipper waves in the distance.',
        [['Find her sister', () => go(stops[progress.joined[0] ? 4 : 3])], ['I’ll steer']],
      );
    } else
      ask(
        'A trail of bubbles',
        'Both sisters are following your boat. Lead them to the mangrove roots on the right before the parade begins.',
        [['I’ll steer'], ['To the roots', () => go(stops[2])]],
      );
  }
  function startBell() {
    forget();
    ringing = true;
    elapsed = grace = misses = until = 0;
    setMode('bell');
    meter();
  }
  function stopBell() {
    ringing = false;
    until = 0;
    setMode('harbour');
  }
  function meter() {
    const x = cos(elapsed * (1.85 + 0.16 * progress.rings));
    const width = min(0.74, 0.385 + misses * 0.09);
    $('swing').style.setProperty('--bead', 50 + x * 46 + '%');
    $('swing').style.setProperty('--band', width * 92 + '%');
    $('swing').dataset.hit = String(Math.abs(x) <= width && elapsed >= grace);
  }
  function strike() {
    if (elapsed < grace) return;
    if ($('swing').dataset.hit !== 'true') {
      misses++;
      ping(-9);
      message('Wait for the gold band');
      meter();
      return;
    }
    progress.rings++;
    save();
    ping([0, 4, 7][progress.rings - 1], 0.17, true);
    view.swing = 1;
    grace = elapsed + 0.62;
    until = 0;
    meter();
    if (progress.rings === 3) {
      stopBell();
      chime();
      createMarkers();
      ask(
        'Across the water',
        'Three bright notes skip over the bay. From the quay, a dozen little flags wave back.',
        [
          [done() ? 'To Grandpa' : count() === 2 ? 'To the roots' : 'Find a turtle', () => go(choice())],
          ['Explore'],
        ],
      );
    }
  }
  function mirrors(focus = 0) {
    const path = trace(progress.mirrors);
    if (path.lit) {
      progress.lit = true;
      createMarkers();
      save();
      chime();
      tiko.startJoy();
      arrival = 4;
      p.set(0, 0, 2.34);
      boat.rotation.y = -0.76;
      return;
    }
    const names = ['Top left', 'Top right', 'Bottom left', 'Bottom right'];
    ask('Light the parade', 'Turn the mirrors. Send the light from the sun to the star.', [
      ...names.map((name, i) => [
        name,
        () => {
          progress.mirrors[i] ^= 1;
          mirrors(i);
          save();
        },
      ]),
      ['Go sailing'],
    ]);
    const board = document.createElement('div');
    board.className = 'mirrors';
    const line = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    line.setAttribute('viewBox', '0 0 100 100');
    const beam = document.createElementNS(line.namespaceURI, 'polyline');
    beam.setAttribute('points', path.points);
    line.append(beam);
    board.append(line);
    const buttons = [...$('choices').children];
    $('choices').prepend(board);
    progress.mirrors.forEach((angle, i) => {
      const b = buttons[i];
      board.append(b);
      b.setAttribute('aria-label', names[i] + ' mirror');
      b.textContent = '';
      b.className = path.reached.has(i) ? 'reflect lit' : 'reflect';
      b.style.setProperty('--angle', angle ? '45deg' : '-45deg');
    });
    buttons[focus].focus({ preventScroll: true });
  }
  function ending() {
    arrival = 0;
    ask(
      'Tiko and the flying dodo',
      '“So a dodo can fly,” says Grandpa. Tiko grins. “Only if somebody holds the string!” The little boat leads the lantern parade home.',
      [['Sail with the kite'], ['Play again', restart], ['Market', toPort], ['Village', () => walk(true)]],
    );
  }
  function restart() {
    ask(
      'Restart the harbour?',
      'Play the harbour again from the beginning. Your village and market saves stay as they are.',
      [
        ['Keep sailing'],
        [
          'Restart harbour',
          () => {
            progress = fresh();
            visited = false;
            enter();
          },
        ],
      ],
    );
  }
  function menu() {
    const options = [['Keep playing']];
    if (ringing) options.push(['Row away', stopBell]);
    else if (progress.lit) options.push(['Story ending', ending], ['Play again', restart]);
    else options.push(['Guide me', () => go(choice())]);
    options.push(['Market', toPort], ['Village', () => walk(true)], ['Story cover', () => location.reload()]);
    ask('Port Louis harbour', instruction(), options);
  }
  function touch(e) {
    if (ringing) {
      strike();
      return;
    }
    const ray = new T.Raycaster();
    ray.setFromCamera({ x: (2 * e.clientX) / innerWidth - 1, y: 1 - (2 * e.clientY) / innerHeight }, cam);
    const q = ray.ray.intersectPlane(new T.Plane(V(0, 1, 0), 0), V());
    if (q) goal = { x: clamp(q.x, -13, 13), z: clamp(q.z, -2.88, 10) };
  }
  function act() {
    if (ringing) return strike();
    if (goal) {
      forget();
      return;
    }
    if (nearest) go(nearest);
    else if (progress.lit) ending();
    else go(choice());
  }
  function hop() {
    if (ringing) return strike();
    if (boost < 0.05) {
      boost = 1;
      ping(5);
    }
  }
  function step(dt) {
    clock += dt;
    if (ringing) {
      elapsed += dt;
      meter();
    }
    if (arrival > 0 && (arrival -= dt) <= 0) {
      ending();
      return;
    }
    let [dx, dz] = ringing ? [0, 0] : axis();
    if (dx || dz) goal = null;
    if (goal) {
      dx = goal.x - p.x;
      dz = goal.z - p.z;
      if (hypot(dx, dz) < (goal.mark ? 0.97 : 0.16)) {
        const reached = goal;
        forget();
        if (reached.mark) {
          go(reached);
          return;
        }
        dx = dz = 0;
      }
    }
    const mag = hypot(dx, dz),
      v = mag > 0.02 ? ((4.86 + boost * 3.48) * min(1, goal ? mag * 1.55 : mag)) / mag : 0;
    velocity.lerp(V(dx * v, 0, dz * v), 1 - Math.exp(-dt * 7.5));
    const speed = velocity.length();
    boost = max(0, boost - dt);
    if (speed > 0.1) {
      const angle = Math.atan2(velocity.x, velocity.z) - boat.rotation.y;
      boat.rotation.y += Math.atan2(sin(angle), cos(angle)) * min(1, 7.4 * dt);
      p.x = clamp(p.x + dt * velocity.x, -13, 13);
      p.z = clamp(p.z + dt * velocity.z, -2.88, 10);
    }
    nearest = stops.find((o) => available(o) && dist(o) < 1.18);
    if (nearest?.id != null && !goal) join(nearest);
    view.swing = max(0, (view.swing || 0) - dt);
    view.frame(dt, clock, { ...progress, swing: view.swing }, min(1, speed / 5));
    if (!ringing) markers();
    $('act').textContent = ringing
      ? 'Ring'
      : goal
        ? 'Stop'
        : nearest
          ? nearest.name === 'Grandpa'
            ? 'Talk'
            : 'Visit'
          : progress.lit
            ? 'Ending'
            : 'Guide me';
    $('hint').textContent = clock < until ? request : instruction();
    say(
      progress.lit
        ? 'Lantern parade'
        : done()
          ? 'To the lighthouse'
          : 'Bell ' + progress.rings + ' / 3   ·   Turtles ' + count() + ' / 2',
    );
  }
  return {
    enter,
    hide,
    step,
    menu,
    act,
    touch,
    hop,
    forget,
    get active() {
      return active;
    },
    get visited() {
      return visited;
    },
  };
}
