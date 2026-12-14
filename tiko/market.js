import * as T from 'three';
import { $, V, scene, cam, clamp, tiko, atmosphere, village, run, craft, actors, renderer } from './world.js';
import { marketView, spools } from './market-view.js';
const { sin, cos, hypot, min, max, PI } = Math;
const key = 'dodo-forest.tiko.port.1';
const blank = () => ({
  served: 0,
  met: false,
  buttons: 0,
  best: null,
  finished: false,
  area: 'market',
  route: 0,
});
const colours = ['Red', 'Blue', 'Yellow', 'Green'];
const notes = [0, 4, 7, 12];
const tickets = [
  [0, 1],
  [2, 0, 2],
  [1, 2, 1, 0],
];
const food = ['Alouda', 'Dholl puri', 'Mango'];
const crops = [
  [132, 218, 163, 137],
  [343, 252, 215, 107],
  [1288, 213, 164, 110],
];
const marketStops = [
  { label: 'Fruit', x: -7.92, z: 0.25, action: 'Look' },
  { label: 'Mina', x: -2.62, z: -0.17, action: 'Talk' },
  { label: 'Curtain', x: 2.62, z: -0.17, action: 'Peek' },
  { label: 'Ziggy', x: 7.33, z: 0.64, action: 'Talk' },
];
export function portLouis({ setMode, ask, ping, chime, say, walk, axis, button, clear, isPaused, toBay }) {
  let state = blank(),
    visited = false;
  try {
    const data = JSON.parse(localStorage.getItem(key));
    if (
      data &&
      Number.isInteger(data.served) &&
      data.served >= 0 &&
      data.served <= 3 &&
      Number.isInteger(data.buttons) &&
      data.buttons >= 0 &&
      data.buttons <= 4
    ) {
      state = { ...blank(), ...data };
      visited = true;
    }
  } catch {}
  function save() {
    visited = true;
    try {
      localStorage.setItem(key, JSON.stringify(state));
    } catch {}
  }
  const bird = tiko.root,
    p = bird.position;
  let view,
    area = '',
    t = 0,
    vy = 0,
    goal,
    near,
    places = [],
    message = '',
    until = 0,
    score = 0,
    bump = 0,
    side = 0,
    aim = null,
    finish = 0;
  function hint(s) {
    message = s;
    until = t + 2.5;
  }
  function forget() {
    goal = null;
    aim = null;
  }
  function hide() {
    finish = 0;
    if (view) view.root.visible = false;
    area = '';
    $('task').classList.remove('ribbon');
    $('task').setAttribute('aria-label', 'See objective');
    $('marketBoard').replaceChildren();
    forget();
  }
  function status() {
    if (area === 'market')
      return state.served < 3
        ? 'Help Mina   ' + state.served + ' / 3'
        : !state.met
          ? 'Find Ziggy'
          : 'Find the blue awning';
    if (area === 'loft')
      return state.buttons === 4 ? 'Try the fruit cart' : 'Ribbon   ' + state.buttons + ' / 4';
    if (area === 'ride') return 'Mangoes   ' + score + ' / 8';
    return 'The flying dodo!';
  }
  function guide() {
    if (area === 'market')
      return state.served < 3
        ? 'Tap Mina under the red awning'
        : !state.met
          ? 'Look by the flowers'
          : 'Peek behind the pink curtain';
    if (area === 'loft') return state.buttons === 4 ? 'Climb aboard' : 'Read the stripes from top to bottom';
    if (area === 'ride') return 'Steer for mangoes. Hop over baskets!';
    return 'Look at the shape of the kite';
  }
  function direction() {
    if (area === 'market') return marketStops[state.served < 3 ? 1 : !state.met ? 3 : 2];
    return places.find((o) => (state.buttons === 4 ? o.label === 'Cart' : o.index === state.buttons));
  }
  function markers() {
    const puzzle = area === 'loft' && state.buttons < 4;
    $('task').classList.toggle('ribbon', puzzle);
    $('task').setAttribute(
      'aria-label',
      puzzle ? 'Top to bottom. Red, blue, yellow, green. See objective' : 'See objective',
    );
    $('marketBoard').replaceChildren();
    places =
      area === 'market'
        ? marketStops
        : area === 'loft'
          ? [
              ...(state.buttons === 4
                ? [{ label: 'Cart', x: 0, z: 0.98, action: 'Ride' }]
                : spools
                    .map((x, index) => ({ index, x, z: 0.57, label: colours[index], action: 'Press' }))
                    .filter((o) => o.index >= state.buttons)),
              { label: 'Exit', x: -8.36, z: 1.35, action: 'Leave' },
            ]
          : [];
    for (const stop of places) {
      const mark = (stop.mark = button('marketBoard', '!', () => go(stop), 'mark'));
      mark.setAttribute('aria-label', stop.label);
      const label = document.createElement('span');
      label.textContent = stop.label;
      mark.append(label);
    }
  }
  function positionMarkers() {
    const edges = [[], []];
    for (const o of places) {
      const a = V(
        o.x,
        o.label === 'Ziggy'
          ? 0.99
          : o.label === 'Cart'
            ? 1.61
            : o.label === 'Exit'
              ? 1.25
              : o.index == null
                ? 2.97
                : 1.65,
        o.z - 0.65,
      ).project(cam);
      const x = innerWidth * (a.x + 1) * 0.5;
      const b = o.mark;
      b.classList.toggle('next', o === direction() && o.index == null);
      b.style.left = clamp(x, 41, innerWidth - 41) + 'px';
      b.firstChild.nodeValue = o.index == null ? '!' : '♪';
      if (x < 82 || x > innerWidth - 82) {
        const lane = x < innerWidth / 2 ? 0 : 1;
        b.style.left = (lane ? innerWidth - 41 : 41) + 'px';
        edges[lane].push(o);
        b.firstChild.nodeValue = lane ? '›' : '‹';
      } else
        b.style.top =
          clamp(innerHeight * (1 - a.y) * 0.5, Math.max(104, innerHeight * 0.26), innerHeight * 0.59) + 'px';
    }
    for (const list of edges) {
      // Keep the next objective reachable when several shops are off screen.
      list.sort(
        (a, b) =>
          Number(b === direction()) - Number(a === direction()) || Math.abs(a.x - p.x) - Math.abs(b.x - p.x),
      );
      list.forEach((o, i) => {
        o.mark.style.top = Math.max(108, innerHeight * 0.29) + i * min(69, innerHeight * 0.145) + 'px';
      });
    }
  }
  function show(areaName, x = 0, z = 2.36) {
    area = areaName;
    clear();
    forget();
    near = null;
    until = 0;
    setMode(area);
    atmosphere();
    village.visible = run.visible = craft.visible = false;
    view.root.visible = true;
    scene.fog = new T.FogExp2(0xffddac, area === 'ride' ? 0.031 : 0.015);
    scene.add(bird);
    bird.rotation.set(0, 0.26, 0);
    bird.scale.setScalar(1);
    p.set(x, 0, z);
    vy = 0;
    markers();
    say(status());
    $('hint').textContent = guide();
    $('act').textContent = 'Guide me';
    if (area === 'market' || area === 'loft') {
      state.area = area;
      finish = 0;
      save();
    }
  }
  function draw() {
    view.frame(area, t, state.buttons);
    positionMarkers();
    renderer.render(scene, cam);
  }
  function visit(where = state.area, x, z) {
    show(where === 'loft' ? 'loft' : 'market', x, z);
    draw();
  }
  function enter(assets) {
    view ??= marketView(assets);
    const first = !visited;
    visit();
    if (first)
      ask(
        'Runaway at Port Louis',
        'The ribbon from the hay smells of mangoes. A pink pigeon waves from the market. “That’s my ribbon! Where did you find it?”',
        [['Meet Mina', () => go(marketStops[1])], ['Look around']],
      );
    else if (state.finished) results(false);
  }
  function menu() {
    const choices = [['Keep playing']];
    if (area === 'ride') choices.push(['Retry ride', ride]);
    if (area !== 'market') choices.push(['Market stalls', () => visit('market')]);
    if (state.finished && area !== 'ride') choices.push(['Ride again', ride]);
    choices.push(['Village', () => walk(true)], ['Story cover', () => location.reload()]);
    ask(
      'Port Louis Market',
      area === 'loft' && state.buttons < 4 ? 'Read from the top. Red, blue, yellow, green.' : guide(),
      choices,
    );
  }
  function go(o) {
    if (!o || isPaused()) return;
    if (hypot(p.x - o.x, p.z - o.z) > 1.23) {
      goal = o;
      return;
    }
    forget();
    tiko.startPeck();
    if (o.label === 'Fruit') {
      ask(
        'Two ways to roll',
        '“Take the left aisle for a gentle ride or the right for a faster one,” says Mina. Pick your route now or at the cart.',
        [
          [
            'Left · gentle',
            () => {
              state.route = 0;
              save();
              hint('Gentle route chosen');
            },
          ],
          [
            'Right · quick',
            () => {
              state.route = 1;
              save();
              hint('Quick route chosen');
            },
          ],
        ],
      );
    } else if (o.label === 'Mina') {
      if (state.served === 3)
        ask('Mina’s lunch rush', '“Everyone’s fed! Come back for another shift whenever you like.”', [
          ['Another shift', () => order(0, [], true)],
          ['Keep exploring'],
        ]);
      else
        ask(
          'Mina’s lunch rush',
          '“Three orders to go! Alouda is the pink drink. Dholl puri is the golden flatbread. Pack each tray from left to right.”',
          [['Ready!', () => order(state.served)], ['Later']],
        );
    } else if (o.label === 'Ziggy') {
      if (state.served < 3)
        ask(
          'Ziggy the day gecko',
          '“I saw it too! A huge shadow over the flowers. Help Mina first. I’ll watch from up here.”',
          [['Find Mina', () => go(marketStops[1])], ['Explore']],
          0,
        );
      else
        ask(
          'Ziggy’s shortcut',
          '“I followed a string up the wall with my sticky toes. It goes behind the pink curtains under the blue awning!”',
          [
            [
              'Follow the string',
              () => {
                state.met = true;
                save();
                go(marketStops[2]);
              },
            ],
            [
              'Explore',
              () => {
                state.met = true;
                save();
              },
            ],
          ],
          0,
        );
    } else if (o.label === 'Curtain') {
      if (state.served < 3 || !state.met)
        ask(
          'A little draught',
          'A long string disappears into a fold in the cloth. Who knows where it leads?',
          [[state.served < 3 ? 'Ask Mina' : 'Ask Ziggy', () => go(direction())], ['Explore']],
        );
      else {
        visit('loft', 0, 2.71);
        if (state.buttons < 4)
          ask(
            'The ribbon passage',
            '“The colours of Mauritius!” Four reels hold the cart still. Match them to the stripes on the ribbon, starting at the top.',
            [['Find the reels']],
          );
      }
    } else if (o.label === 'Exit') visit('market', 2.65, 1.64);
    else if (o.label === 'Cart') briefing();
    else if (o.index === state.buttons) {
      ping(notes[o.index], 0.1, true);
      state.buttons++;
      save();
      tiko.startJoy();
      markers();
      if (state.buttons === 4) {
        until = 0;
        p.z = max(1.85, p.z);
        chime();
        draw();
        briefing();
      } else hint('That’s it! Which stripe comes next?');
    } else {
      ping(-8);
      hint('Try ' + colours[state.buttons].toLowerCase() + ' first');
    }
  }
  function icon(i) {
    const c = document.createElement('canvas');
    c.width = 124;
    c.height = 106;
    c.className = 'dish';
    c.setAttribute('aria-label', food[i]);
    c.getContext('2d').drawImage(view.atlas, ...crops[i], 0, 0, c.width, c.height);
    return c;
  }
  function order(index, packed = [], practice = false, wrong = false) {
    const ticket = tickets[index];
    const choose = (i) => {
      if (ticket[packed.length] !== i) {
        ping(-9);
        return order(index, packed, practice, true);
      }
      ping(4 + packed.length * 3);
      packed.push(i);
      if (packed.length < ticket.length) return order(index, packed, practice);
      chime();
      if (!practice) {
        state.served = index + 1;
        save();
      }
      if (index === 2) {
        tiko.startJoy();
        ask(
          'The last tray!',
          '“That ribbon belongs to my grandpa’s invention,” says Mina. “It blew away this morning. Ziggy saw where it went!”',
          [
            [practice ? 'Back to the stalls' : 'Find Ziggy', practice ? undefined : () => go(marketStops[3])],
            ['Explore'],
          ],
        );
      } else
        ask(
          'Order packed!',
          index === 0
            ? '“One drink and one warm dholl puri. Lovely!”'
            : '“Two mangoes and a pink alouda. Perfect!”',
          [['Next order', () => order(index + 1, [], practice)], ['Take a break']],
        );
    };
    ask(
      'Tray ' + (index + 1) + ' of 3',
      wrong ? 'Look for the picture with the gold ring.' : 'Pack the tray from left to right.',
      [...food.map((name, i) => [name, () => choose(i)]), ['Take a break']],
    );
    const row = document.createElement('div');
    row.className = 'tray';
    ticket.forEach((i, j) => {
      const cell = document.createElement('span');
      cell.append(icon(i));
      cell.className = j < packed.length ? 'packed' : j === packed.length ? 'wanted' : '';
      row.append(cell);
    });
    $('words').append(row);
    for (const [i, b] of [...$('choices').children].entries())
      if (i < 3) {
        b.prepend(icon(i));
        b.classList.add('dishButton');
        b.setAttribute('aria-label', food[i]);
      }
  }
  function briefing() {
    const label = state.route ? 'Quick ride' : 'Gentle ride';
    ask(
      'The runaway cart',
      'The string is caught on a wheel! Steer for eight mangoes. Hop over baskets with Jump or Space. A bump just slows you down.',
      [
        [label, ride],
        [
          state.route ? 'Gentle ride' : 'Quick ride',
          () => {
            state.route = 1 - state.route;
            save();
            ride();
          },
        ],
        ['Wait here'],
      ],
    );
  }
  function ride() {
    score = bump = side = finish = 0;
    show('ride');
    view.cart.add(bird);
    p.set(0, 0.44, 0);
    bird.rotation.set(0, 0, 0);
    bird.scale.setScalar(0.98);
    view.cart.position.set(0, 0, 0);
    view.cart.rotation.set(0, PI, 0);
    for (const { g } of view.items) {
      g.visible = true;
      g.position.x = (state.route ? -1 : 1) * g.userData.lane;
    }
    $('act').textContent = 'Jump';
    draw();
  }
  function replay() {
    ask(
      'Replay Port Louis?',
      'Start again at Mina’s stall. You’ll keep your best ride and all your village progress.',
      [
        ['Keep playing', () => results(false)],
        [
          'Replay market',
          () => {
            state = { ...blank(), best: state.best };
            visited = false;
            enter();
          },
        ],
      ],
    );
  }
  function results(after) {
    ask(
      after ? 'A dodo that flies!' : 'Mina’s grandpa’s kite',
      (after ? 'You caught ' + score + ' / 8 mangoes! ' : 'Best ride • ' + (state.best || 0) + ' / 8. ') +
        'The village shadow was a dodo kite! A tiny note on its tail reads “Meet me at the harbour.”',
      [
        ['To the harbour', toBay],
        ['See the kite', reveal],
        ['Ride again', briefing],
        ['Market stalls', () => visit('market')],
        ['Replay market', replay],
        ['Village', () => walk(true)],
      ],
    );
  }
  function reveal() {
    show('kite');
    view.cart.add(bird);
    p.set(0, 0.44, 0);
    bird.rotation.set(0, 0.16, 0);
    view.cart.position.set(0, 0, -66);
    view.cart.rotation.set(0, 0.1, 0);
    for (const { g } of view.items) g.visible = false;
    $('act').textContent = 'Read note';
    draw();
  }
  function hop() {
    if (isPaused()) return;
    if (area === 'ride') {
      if (view.cart.position.y <= 0 && vy <= 0 && !finish) {
        vy = 5.9;
        ping(9);
      }
    } else if (area !== 'kite' && p.y === 0) {
      vy = 4.6;
      ping(7);
    }
  }
  function act() {
    if (area === 'kite') {
      finish = 0;
      results(false);
    } else if (area === 'ride') hop();
    else if (goal) goal = null;
    else go(near || direction());
  }
  function touch(e) {
    if (area === 'ride') {
      aim = clamp((e.clientX / innerWidth - 0.5) * 7, -2.72, 2.72);
      return;
    }
    if (area === 'kite') return;
    const ray = new T.Raycaster();
    ray.setFromCamera({ x: (2 * e.clientX) / innerWidth - 1, y: 1 - (2 * e.clientY) / innerHeight }, cam);
    const point = ray.ray.intersectPlane(new T.Plane(V(0, 1, 0), 0), V());
    if (point) goal = { x: clamp(point.x, -9.4, 9.4), z: clamp(point.z, 0.61, 4) };
  }
  function stroll(dt) {
    let [dx, dz] = axis(),
      speed = 0;
    if (dx || dz) goal = null;
    if (goal) {
      dx = goal.x - p.x;
      dz = goal.z - p.z;
      if (hypot(dx, dz) < (goal.mark ? 1.16 : 0.14)) {
        const end = goal;
        goal = null;
        if (end.mark) {
          go(end);
          return;
        }
        dx = dz = 0;
      }
    }
    const len = hypot(dx, dz);
    if (len > 0.02) {
      speed = 4.57 * min(1, goal ? 1 : len);
      const turn = Math.atan2(dx, dz) - bird.rotation.y;
      bird.rotation.y += Math.atan2(sin(turn), cos(turn)) * min(1, 14 * dt);
      p.x = clamp(p.x + (dt * dx * speed) / len, -9.4, 9.4);
      p.z = clamp(p.z + (dt * dz * speed) / len, 0.61, 4);
    }
    if (p.y > 0 || vy > 0) {
      vy -= 13 * dt;
      p.y += vy * dt;
      if (p.y <= 0) {
        p.y = vy = 0;
        tiko.land(0.6);
      }
    }
    if (area === 'loft' && state.buttons === 4 && Math.abs(p.x) < 1.43 && p.z < 1.63) p.z = 1.63;
    if (area === 'market' && Math.abs(p.x - 7.52) < 1.17 && p.z < 1.29) p.z = 1.29;
    tiko.update(dt, { speed, grounded: p.y <= 0, vy, walkSpeed: 2.45, runSpeed: 4.5 });
    near = places.find((o) => hypot(o.x - p.x, o.z - p.z) < 1.23);
    $('act').textContent = goal ? 'Stop' : near ? near.action : 'Guide me';
  }
  function race(dt) {
    const cart = view.cart,
      c = cart.position;
    const dx = axis()[0];
    if (dx) aim = null;
    const turn = aim === null ? dx : clamp((aim - c.x) * 4, -1, 1);
    side = T.MathUtils.damp(side, turn * 5.5, 12, dt);
    c.x = clamp(c.x + side * dt, -2.75, 2.75);
    if (c.y > 0 || vy > 0) {
      vy -= 14.5 * dt;
      c.y = max(0, c.y + vy * dt);
      if (c.y === 0) {
        vy = 0;
        tiko.land(0.45);
      }
    }
    bump = max(0, bump - dt);
    const step = dt * (state.route ? 5.36 : 3.94) * (bump ? 0.45 : 1);
    c.z -= step;
    cart.rotation.set(
      0.027 * sin(25 * t) + 0.055 * vy,
      PI - side * 0.029,
      side * 0.028 + (bump ? 0.15 * sin(bump * 22) : 0.018 * sin(t * 18)),
    );
    for (const w of view.wheels) w.rotation.x += step / 0.27;
    for (const { g, item, obstacle } of view.items) {
      if (!g.visible) continue;
      if (!obstacle) {
        item.rotation.y = t * 2;
        item.position.y = 1 + 0.09 * sin(t * 4);
      }
      const dz = c.z - g.position.z;
      if (dz > 1) continue;
      if (dz < -1.14) {
        g.visible = false;
        continue;
      }
      if (Math.abs(g.position.x - c.x) > 1.14) continue;
      if (obstacle) {
        if (c.y > 0.46 || dz < -0.65) continue;
        bump = 0.72;
        ping(-14);
        hint('Bump! Try Jump next time');
      } else {
        score++;
        ping(2 + score);
        hint('Mango!   ' + score + ' / 8');
      }
      g.visible = false;
    }
    if (c.z <= -66) {
      state.best = max(score, state.best || 0);
      state.finished = true;
      save();
      chime();
      reveal();
      finish = 2.55;
    }
  }
  function step(dt) {
    t += dt;
    if (area === 'market' || area === 'loft') {
      actors.forEach((a) => a.update(dt));
      stroll(dt);
    } else {
      if (area === 'ride') race(dt);
      tiko.update(dt, { speed: 0, grounded: true, vy: 0, walkSpeed: 2.45, runSpeed: 4.5 });
      if (area === 'ride') {
        tiko.wings[0].rotation.z = 1.52 + 0.16 * sin(t * 8);
        tiko.wings[1].rotation.z = -1.52 - 0.16 * sin(t * 8);
        tiko.head.rotation.z = side * 0.055;
        tiko.jaw.rotation.x = bump ? 0.65 : 0.23;
      } else {
        tiko.head.rotation.z = 0.21 * sin(t * 2);
        tiko.jaw.rotation.x = 0.22 + 0.18 * sin(t * 3);
        if (finish > 0 && (finish -= dt) <= 0) {
          finish = 0;
          results(true);
        }
      }
      tiko.pose();
    }
    if (!area) return;
    view.frame(area, t, state.buttons);
    positionMarkers();
    say(status());
    $('hint').textContent = t < until ? message : guide();
  }
  return {
    enter,
    menu,
    hide,
    act,
    hop,
    step,
    touch,
    forget,
    get active() {
      return !!area;
    },
    get visited() {
      return visited;
    },
  };
}
