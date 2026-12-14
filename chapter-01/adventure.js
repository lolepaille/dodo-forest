import { lettering } from './storybook/labels.js';
import { animals } from './wildlife.js';
import { meetAnimal } from './friends.js';
import { pipesX, lights, clues, mangoX, stops, trailX, trailZ, raftY, laneX } from './placement.js';
import { createView, bridgeHeight, ziggyStart, caneGrips } from './islandView.js';
import mapSrc from '../The Secret of the Singing Tree/02 Island map/Island map.png';
import { icons, places, discoveries, favours, exits } from './journal.js';
import * as T from 'three';

const $ = (id) => document.getElementById(id);
const { min, max, abs, hypot, sin, cos, PI } = Math;
const clamp = (x, a, b) => max(a, min(b, x));
const notes = [392, 494, 587, 784, 988];
const tunes = [
  [196, 294, 392, 494],
  [392, 523, 659, 784],
  [247, 330, 294, 392],
  [131, 165, 196, 262],
  [523, 659, 784, 988],
];
const signatures = ['Water', 'Wind', 'Fruit', 'Tide', 'Light'];
const signs = ['💧', '🎋', '🥭', '🐚', '✨'];
const chapter = [
  'The Singing Tree',
  'The first dive',
  'The bridge that sneezed',
  'The mango that rolled uphill',
  'Footprints at the edge of the sea',
  'A lantern for the dark',
];
const cues = ['🦇 Bat', '🍃 Leaf', '🐦 Dodo'];
export function adventure(api) {
  const { p, hero, scene, cam, shade, assets, tone, hint, celebrate, save, release, warp, touch } = api;
  const view = createView(api),
    panel = $('storybook'),
    heading = $('storyName'),
    line = $('storyLine'),
    choices = $('storyOptions'),
    map = $('paintedMap');
  map.src = mapSrc;
  function fresh() {
    return {
      zone: 0,
      progress: [4, 4, 0, 0, 0, 0],
      pipes: [],
      vine: 0,
      boards: 0,
      nudges: 0,
      caught: 0,
      clues: 0,
      path: [false, false],
      turtle: 0,
      conch: 0,
      shadow: 0,
      shapes: 0,
      light: 0,
      final: 0,
      band: [],
      order: [],
      garden: [0, 0, 0],
      found: [],
      stamps: [],
      jobs: {},
      job: -1,
      track: -1,
      bedtime: 0,
      played: 0,
    };
  }
  const S = fresh(),
    a = { mode: '', busy: false, flash: -1, lane: 0, way: 0, fall: 0, round: 0 };
  let active = false,
    t = 0,
    flashEnd = 0,
    selected = 0,
    items = [],
    back = null,
    task = null,
    lock = 0,
    camCut = true,
    lastMode = '',
    timer = 0,
    finish = null,
    menu = '',
    lastMusic = 0,
    bar = 0,
    lastZone = 0;
  const near = (x, z, r = 1.42) => hypot(x - p.x, z - p.z) < r;
  const songs = () => S.progress.slice(2, 5).filter((n) => n === 4).length;
  const note = (i, n = 0) => {
    tone(notes[i], n, 0.53, 0.14);
    a.flash = i;
    flashEnd = t + 0.46;
  };
  function music(i, delay = 0) {
    tunes[i].forEach((pitch, k) => tone(pitch, delay + k * 0.18, 0.48, 0.095));
  }
  function close() {
    items = [];
    menu = '';
    a.climbing = false;
    a.shot = '';
    back = null;
    panel.hidden = true;
    release();
    choices.replaceChildren();
    $('chart').hidden = !active;
  }
  function pick(i) {
    if (!items[i] || items[i][2]) return;
    const fn = items[i][1];
    close();
    fn();
  }
  function focus(i) {
    if (!items.length) return;
    selected = (i + items.length) % items.length;
    Array.from(choices.children).forEach((el, k) => el.classList.toggle('sel', k === selected));
    if (choices.children[selected]) choices.children[selected].scrollIntoView({ block: 'nearest' });
  }
  function box(title, text, list, cancel = null, type = 'card', first = 0) {
    release();
    menu = type;
    items = list;
    back = cancel;
    panel.hidden = false;
    panel.className = type;
    lettering(heading, title);
    lettering(line, text);
    $('atlas').hidden = type !== 'atlas';
    $('bookBack').hidden = !back;
    $('chart').hidden = true;
    choices.replaceChildren(
      ...list.map(([caption, fn, disabled], i) => {
        const b = document.createElement('button');
        lettering(b, caption);
        b.disabled = !!disabled;
        b.onclick = () => pick(i);
        return b;
      }),
    );
    focus(first);
  }
  function cancel() {
    if (back) {
      const fn = back;
      close();
      fn();
    } else if (a.busy && ['catch', 'raft'].includes(a.mode)) abort();
  }
  function card(title, text, fn = () => {}, caption = 'Keep going') {
    box(title, text, [[caption, fn]], fn);
  }
  const progress = (j) =>
    j < 2 ? '✓' : S.progress[j] >= 4 ? '✓' : j === 5 && songs() < 3 ? '🔒' : S.progress[j] + '/4';
  const coords = [
    [49, 43, 26, 28],
    [82, 41, 27, 29],
    [16, 50, 26, 23],
    [19, 22, 26, 23],
    [49, 79, 37, 20],
    [53, 10, 32, 19],
  ];
  coords.forEach(([x, y, w, h], i) => {
    const b = document.createElement('button');
    b.setAttribute('aria-label', places[i]);
    b.style.cssText = 'left:' + (x - w / 2) + '%;top:' + (y - h / 2) + '%;width:' + w + '%;height:' + h + '%';
    b.onclick = () => pick(i);
    $('atlas').append(b);
  });
  function travel(j) {
    if (j === 5 && songs() < 3) {
      card(
        'Three sounds open the cave',
        [2, 3, 4]
          .filter((i) => S.progress[i] < 4)
          .map((i) => icons[i] + ' ' + places[i])
          .join('   ·   '),
        atlas,
        'Back to the map',
      );
      return;
    }
    if (a.busy) abort();
    close();
    if (j !== S.zone) {
      S.track = -1;
      S.job = -1;
    }
    S.zone = j;
    const [x, z] = [
      [0.29, 2.6],
      [16.86, 2.36],
      [-8.44, 2.15],
      [-8.85, 2.18],
      [-8.73, 1.42],
      [-8.57, 2.52],
    ][j];
    warp(x, z);
    camCut = true;
    save();
    music(j === 0 ? S.bedtime : j - 1);
    hint(icons[j] + '  ' + chapter[j], 2.45);
  }
  function atlas() {
    if (!active || a.busy) return;
    const finale =
      S.final >= 4
        ? 'The island is singing'
        : S.progress[5] === 4
          ? 'The last voice is at home'
          : songs() === 3
            ? 'The mountain is calling'
            : 'Choose a path  ·  ' + songs() + ' / 3 sounds';
    box(
      'The Singing Tree',
      finale,
      [
        ...places.map((name, j) => [icons[j] + ' ' + name + '   ' + progress(j), () => travel(j)]),
        ['📖  Field book', journal],
        ['🌱  Garden', gardenTrip],
        ['Back to Didi', close],
      ],
      close,
      'atlas',
      S.zone === 0
        ? songs() < 3
          ? [2, 3, 4].find((j) => S.progress[j] < 4)
          : S.progress[5] === 4
            ? 0
            : 5
        : 0,
    );
  }
  function learn(index, back) {
    release();
    meetAnimal(index, {
      back,
      stamps: S.stamps,
      collect(i) {
        S.stamps.push(i);
        save();
        music(2);
      },
    });
  }
  function animalPages() {
    const next = animals.findIndex((_, i) => !S.stamps.includes(i));
    learn(next < 0 ? 0 : next, journal);
  }
  function journal() {
    const j = S.zone,
      k = j * 9,
      f = j * 5;
    box(
      places[j],
      S.found.length +
        ' / 54 discoveries     ·     ' +
        favours.filter((job, i) => S.jobs[i] === job.legs.length).length +
        ' / 30 favours',
      [
        ['🪶  Find treasures', () => findPage(j, k)],
        ['🌺  Help friends', () => jobsPage(j, f)],
        ['🎵  Listen', listen],
        ['🗺  Map', atlas],
        [
          'Clear trail',
          () => {
            S.track = S.job = -1;
            save();
          },
        ],
        ['🌸  Animals of Mauritius  ' + S.stamps.length + ' / ' + animals.length, animalPages],
      ],
      atlas,
      'book',
    );
  }
  function findPage(j, k) {
    box(
      'Nine little secrets',
      'Pick a feather to follow its trail.',
      discoveries[j].map(([name], i) => {
        const id = k + i,
          found = S.found.includes(id);
        return [
          (found ? '✓ ' : ['🌿 ', '♫ ', '🪶 '][Math.floor(i / 3)]) + name,
          () => {
            if (found) {
              music(i % 5);
              findPage(j, k);
            } else if (j === 2 && S.boards < 4 && discoveries[j][i][1] > -3) {
              hint('Mend the bridge first to reach this feather.', 3);
            } else {
              S.track = id;
              S.job = -1;
              save();
            }
          },
        ];
      }),
      journal,
      'book',
    );
  }
  function jobsPage(j, k) {
    const open = j < 2 || S.progress[j] >= 4;
    box(
      'Small favours',
      open
        ? 'Choose a friend to help. Finish the walk at your own pace.'
        : 'Bring back this place’s sound to open these walks.',
      favours.slice(k, k + 5).map((job, i) => {
        const id = k + i,
          done = S.jobs[id] === job.legs.length,
          locked = !open || (id === 29 && S.final < 4);
        return [
          (locked ? '🔒 ' : done ? '✓ ' : '') + job.name,
          () => {
            S.job = id;
            S.track = -1;
            if (done || !S.jobs[id]) S.jobs[id] = 0;
            save();
            hint(job.legs[S.jobs[id]][2], 2.3);
          },
          locked,
        ];
      }),
      journal,
      'book',
    );
  }
  function listen() {
    box(
      'Bedtime sounds',
      'Choose a sound for your next visit to the tree.',
      signatures.map((name, i) => [
        signs[i] + ' ' + name + (S.bedtime === i ? ' ✓' : ''),
        () => {
          S.bedtime = i;
          save();
          music(i);
          listen();
        },
        i > 0 && S.progress[i + 1] < 4,
      ]),
      journal,
      'book',
    );
  }
  function gardenTrip() {
    travel(0);
    warp(4.36, 2.91);
    garden();
  }
  function garden() {
    box(
      'Flower Garden',
      'Pick a bed, tuck in a seed and tip the leaf cup.',
      S.garden.map((v, i) => [
        (v ? '🌸 ' : '🌱 ') + ['Left', 'Middle', 'Right'][i],
        () => {
          box(
            'Choose a seed',
            'Which flower shall we grow?',
            ['🌺  Hibiscus', '🌼  Daisy'].map((label, k) => [
              label,
              () => {
                box(
                  'A drink for the seed',
                  'Tip the leaf cup towards the new seed.',
                  ['Left', 'Middle', 'Right'].map((label, l) => [
                    label,
                    () => {
                      if (l !== i) {
                        tone(240);
                        card(
                          'A thirsty seed',
                          'Look for the ' + ['left', 'middle', 'right'][i] + ' bed.',
                          garden,
                          'Try again',
                        );
                        return;
                      }
                      S.garden[i] = k + 1;
                      save();
                      celebrate();
                      hint('A new flower for the butterflies!', 2);
                    },
                  ]),
                  garden,
                );
              },
            ]),
            garden,
          );
        },
      ]),
      close,
    );
  }
  function story(j, stage, msg) {
    S.progress[j] = stage;
    save();
    celebrate();
    if (stage < 4) {
      hint(msg, 4.3);
      return;
    }
    music(j - 1, 0.61);
    if (j === 5) {
      card(
        'The empty beat',
        'Lulu hears two taps. A pause. The feather points down a hollow root. Didi knows who made that stitch.',
        () => travel(0),
        'Follow the root home',
      );
      return;
    }
    box(
      signs[j - 1] + '  ' + signatures[j - 1] + ' joins the song',
      msg,
      [
        [songs() === 3 ? 'To the mountain' : 'Choose a path', atlas],
        ['Keep exploring', close],
        ['Help friends', journal],
      ],
      close,
    );
  }
  function sceneBeat(mode, len, done) {
    release();
    a.busy = true;
    a.mode = mode;
    a.fall = 0;
    timer = len;
    finish = done;
  }
  function abort() {
    const ride = a.mode === 'raft';
    a.mode = '';
    a.busy = false;
    a.fall = 0;
    finish = null;
    release();
    close();
    if (ride) warp(5.21, 1.27);
  }
  function startRide(mode, repeat = false) {
    a.lane = 0;
    a.round = mode === 'catch' && !repeat ? S.caught : 0;
    a.repeating = repeat;
    a.misses = 0;
    a.way = [-1, 1, 0][a.round];
    a.fall = 0;
    a.mode = mode;
    a.busy = true;
    if (mode === 'raft') warp(0, 4.74);
    else warp(0, 1.82);
    release();
  }
  function steer(dx) {
    if (!a.busy || !['catch', 'raft'].includes(a.mode)) return;
    a.lane = clamp(a.lane + dx, -1, 1);
    tone(320 + a.lane * 65, 0, 0.14, 0.06);
  }
  function rideTick(dt) {
    a.fall = min(1, a.fall + dt / (a.misses ? 4.3 : 2.78));
    if (a.fall < 1) return;
    if (a.lane !== a.way) {
      a.misses++;
      a.fall = 0;
      tone(233);
      if (a.misses >= 2) {
        a.lane = a.way;
        hint('A friend helps you line up!', 1.64);
      } else hint('Here it comes again!', 1.48);
      return;
    }
    note(a.round);
    a.round++;
    a.misses = 0;
    const raft = a.mode === 'raft';
    if (!raft && !a.repeating && a.round < 3) {
      S.caught = a.round;
      save();
    }
    if (a.round === 3) {
      const repeat = a.repeating;
      abort();
      if (repeat) {
        celebrate();
        hint('Three in a row!', 2);
        return;
      }
      if (raft)
        story(2, 4, 'A breath runs through the chimes. The last snail finally sets off with its lunch.');
      else {
        S.caught = 3;
        story(3, 2, 'Two mangoes for the lift. One for the chicks!');
      }
    } else {
      a.fall = 0;
      a.way = [-1, 1, 0][a.round];
    }
  }
  function boardGame() {
    a.shot = 'bridge';
    const pattern = [0, 1, 1, 0],
      want = pattern[S.boards];
    box(
      'A bridge for snails',
      'Fit the ' + (want ? 'long' : 'short') + ' plank.  ' + S.boards + ' of 4 fitted.',
      [
        ['Short   ▰', 0],
        ['Long   ▰▰', 1],
      ].map(([label, i]) => [
        label,
        () => {
          if (i !== want) {
            tone(233);
            boardGame();
            line.textContent = 'Try the other length. The snails can wait.';
            return;
          }
          note(S.boards);
          S.boards++;
          save();
          if (S.boards === 4) story(2, 3, 'The bridge holds! Cross it to meet Toto.');
          else boardGame();
        },
      ]),
      close,
    );
  }
  function vineGame() {
    a.climbing = true;
    const next = caneGrips[S.vine].side === 1 ? 1 : 0;
    box(
      'A knot up high',
      'Help Ziggy jump to the glowing leaf.  ' + S.vine + ' / 3',
      ['Left', 'Right'].map((name, i) => [
        (i === next ? '🍃  ' : '') + name,
        () => {
          if (i === next) {
            note(S.vine);
            S.vine++;
            save();
          } else tone(246);
          if (S.vine >= caneGrips.length)
            story(2, 2, 'Achoo! The leaf pops free. Pull the vine to the bridge.');
          else vineGame();
        },
      ]),
      close,
    );
  }
  function roll() {
    a.shot = 'slide';
    box(
      'A rolling tune',
      'Choose a track for the last mango.',
      ['Low log', 'High log'].map((label, i) => [
        label,
        () => {
          a.way = i ? 1 : -1;
          music(2);
          sceneBeat('roll', 1.7, () =>
            story(
              3,
              4,
              'The hollow log drums a crooked little rhythm. A seed falls into Didi’s garden pouch.',
            ),
          );
        },
      ]),
      close,
    );
  }
  function echoGame(kind, round = 0, hit = 0, wrong = false) {
    a.shot = kind;
    const beach = kind === 'shell',
      labels = beach ? ['🪸 Pink', '☀ Gold', '🟣 Violet'] : ['🎋 Wind', '🥭 Fruit', '🐚 Tide'];
    const pattern = beach
      ? [
          [0, 1],
          [1, 1, 2],
          [2, 0, 1],
        ][round]
      : [0, 1, 2, 0];
    if (!hit) pattern.forEach((pitch, k) => tone(notes[pitch], 0.19 + k * 0.38, 0.31, 0.13));
    box(
      beach ? 'Crab Orchestra' : 'The echo chamber',
      (wrong ? 'Listen again   ' : '') + pattern.map((v, k) => (k < hit ? '✓' : labels[v])).join('  '),
      labels.map((label, i) => [
        label,
        () => {
          note(i);
          if (i !== pattern[hit]) {
            echoGame(kind, round, 0, true);
            return;
          }
          if (hit + 1 < pattern.length) {
            echoGame(kind, round, hit + 1);
            return;
          }
          if (beach && round < 2) {
            echoGame(kind, round + 1);
            return;
          }
          if (beach && S.progress[4] === 4) {
            celebrate();
            hint('The band takes a bow!');
          } else if (beach) story(4, 3, 'Sand shakes out of a great spiral shell.');
          else story(5, 4);
        },
      ]),
      close,
    );
  }
  function turnShell() {
    a.shot = 'conch';
    box(
      'The tide sings low',
      'Face the opening towards the sea.  ' + ['→', '↓', '←', '↑'][S.conch],
      [
        [
          'Turn the shell',
          () => {
            S.conch = (S.conch + 1) % 4;
            tone(247);
            save();
            turnShell();
          },
        ],
        [
          'Listen',
          () => {
            if (S.conch === 3)
              story(
                4,
                4,
                'Two knocks from deep inside the shell. The crab puts his ear to it. “Who’s in there?”',
              );
            else {
              turnShell();
              line.textContent =
                'Look for the waves at the top. Turn the opening towards them. ' +
                ['→', '↓', '←', '↑'][S.conch];
            }
          },
        ],
      ],
      close,
    );
  }
  function shadows() {
    a.shot = 'shadow';
    box(
      'Shadow Shapes',
      'Turn the lantern until you see a ' + ['bat', 'leaf', 'dodo'][S.shapes] + '.',
      [
        [
          'Turn the light',
          () => {
            S.shadow = (S.shadow + 1) % 3;
            note(S.shadow);
            save();
            shadows();
          },
        ],
        [
          'Wake the shadow',
          () => {
            if (S.shadow !== S.shapes) {
              shadows();
              line.textContent =
                'That looks like a ' + ['bat', 'leaf', 'dodo'][S.shadow] + '. Try one more turn.';
              return;
            }
            note(S.shapes);
            S.shapes++;
            save();
            if (S.shapes >= 3 && S.progress[5] === 4) {
              celebrate();
              hint('The stone choir is awake!');
            } else if (S.shapes >= 3) story(5, 2, 'One firefly is still awake. Follow its golden trail.');
            else shadows();
          },
        ],
      ],
      close,
      'card',
      0,
    );
  }
  function returnFeather() {
    S.final = 1;
    save();
    tone(523);
    tone(523, 0.32);
    card(
      'A stitch in the nest',
      'The little chick ties the feather beside its twin. One high note slips out. Everyone turns. She ducks.',
    );
  }
  function seating() {
    box(
      'Room for a little voice',
      '“Do I have to sing in front of everybody?” asks the smallest chick.',
      ['Turn the band towards the tree', 'Soften the shells with leaves'].map((label, i) => [
        label,
        () => {
          S.quiet = i;
          S.final = 2;
          save();
          hint('“Just tell me,” says Didi. “I’m right here.”', 4);
        },
      ]),
      close,
    );
  }
  function leaveConcert() {
    if (a.reprise) {
      a.reprise = false;
      S.band = [...S.order];
    }
    close();
  }
  function concert() {
    const open = [0, 1, 2, 3].filter((i) => !S.band.includes(i));
    if (!open.length) {
      box(
        'The Great Forest Concert',
        'The band grows quiet. The smallest chick leans against Didi.',
        ['Sit beside her', 'Tap twice'].map((label, i) => [
          label,
          () => {
            if (i) {
              tone(420);
              tone(420, 0.28);
            }
            sceneBeat('solo', 1.24, () => {
              if (!a.reprise) S.final = 3;
              a.reprise = false;
              S.order = [...S.band];
              save();
              celebrate();
              tone(1046, 0.48, 1.32, 0.19);
              S.order.forEach((id, k) => music(id, 0.88 + k * 0.56));
              card(
                'The Singing Tree',
                '“Mummy, did you hear me?”    “All the way up the mountain.”',
                () => bedtime(),
                'One more time',
              );
            });
          },
        ]),
        leaveConcert,
      );
      return;
    }
    box(
      'The Great Forest Concert',
      'Bring in the band in any order.  ' + S.band.map((i) => signs[i]).join(' '),
      open.map((i) => [
        signs[i] + '  ' + signatures[i],
        () => {
          S.band.push(i);
          music(i);
          save();
          concert();
        },
      ]),
      leaveConcert,
    );
  }
  function goodnight(song) {
    const memories = [
      [
        6,
        '“Were you really a tadpole, Bubbles?” The smallest chick wiggles a pretend tail beneath Didi’s wing.',
      ],
      [
        5,
        '“Look, Mummy! Ziggy’s got pollen on his nose again.” He tiptoes to the next flower. This time he doesn’t sneeze.',
      ],
      [
        2,
        'Pip saves one last piece of mango for the smallest chick. “Breakfast,” she whispers, already half asleep.',
      ],
      [7, '“Are the babies swimming now?” Didi nods. The smallest chick paddles her feet in her sleep.'],
      [4, '“Where did Lulu drop her seed?” asks the chick. “Let’s look for a little tree together one day.”'],
      [
        3,
        '“Goodnight, Kiki,” the chick whispers. High in her nest box, the little kestrel tucks in her wings.',
      ],
      [1, '“Tomorrow,” yawns the chick, “let’s see where Toto planted a tree.”'],
    ];
    const first = memories[song];
    const memory = S.stamps.includes(first[0]) ? first : memories.find(([id]) => S.stamps.includes(id));
    return memory?.[1] || 'The tree had never sung alone. Tonight, the whole island sings with it.';
  }
  function bedtime() {
    a.shot = 'bedtime';
    box(
      'One more time',
      'Which sound should the chicks hear at bedtime?',
      signatures.map((name, i) => [
        signs[i] + ' ' + name,
        () => {
          S.bedtime = i;
          S.final = 4;
          S.played++;
          save();
          music(i);
          celebrate();
          a.shot = 'bedtime';
          card('Goodnight, little explorer', goodnight(i), atlas, 'Keep exploring');
        },
      ]),
      close,
    );
  }
  function objective(x, z, title, verb, run, r = 1.58) {
    return { x, z, title, verb, run, r };
  }
  function mainQuest() {
    const j = S.zone,
      q = S.progress[j],
      O = objective;
    if (j === 0) {
      if (S.progress[5] === 4) {
        if (S.final === 0) return O(0, -0.51, '🪶  Put it back', 'Help finish the stitch', returnFeather, 2);
        if (S.final === 1) return O(-2.31, 1.1, '🐣  Room for a little voice', 'Seat the friends', seating);
        if (S.final === 2) return O(0.15, 1.61, '🎵  The Great Forest Concert', 'Conduct the band', concert);
        if (S.final === 3) return O(2.62, -0.6, '🌙  One more time', 'Choose a bedtime tune', bedtime);
      }
      if (S.final < 4) {
        const next = [2, 3, 4, 5].find((i) => S.progress[i] < 4);
        return O(
          -9.87,
          1.95,
          icons[next] + '  ' + places[next],
          next === 2 ? 'Take the trail' : 'Choose a trail',
          next === 2 ? () => travel(2) : atlas,
          1.32,
        );
      }
    }
    if (j === 2) {
      if (q === 0) {
        const i = [0, 1, 2].find((i) => !S.pipes.includes(i));
        return O(
          pipesX[i],
          i === 2 ? 0.79 : 0.22,
          '🎋  Follow the sneeze   ' + S.pipes.length + ' / 3',
          'Sound the bamboo',
          () => {
            S.pipes.push(i);
            note(i);
            if (S.pipes.length === 3)
              story(2, 1, 'Ziggy the day gecko   ·   Achoo! Was that pollen? Look up!');
            else save();
          },
          1.52,
        );
      }
      if (q === 1)
        return O(ziggyStart.x, ziggyStart.z, '🦎  A knot up high', 'Help Ziggy climb', vineGame, 1.75);
      if (q === 2) return O(-3.71, 1.75, '🪵  A bridge for snails', 'Fit the planks', boardGame);
      if (q === 3)
        return O(
          ...stops.toto,
          '🐢  A pocket of wind',
          'Ride with Toto',
          () =>
            card(
              'Toto’s Taxi',
              'Steer left and right to catch three floating chimes. Miss one and it floats back.',
              () => startRide('raft'),
              'Climb aboard',
            ),
          1.97,
        );
    }
    if (j === 3) {
      if (q === 0)
        return O(
          mangoX(S.nudges) - 0.46,
          2.54,
          '🥭  Two pink feet   ' + S.nudges + ' / 3',
          'Push with Pip',
          () => {
            note(S.nudges);
            S.nudges++;
            if (S.nudges === 3)
              story(3, 1, 'Pip the pink pigeon   ·   A mango for me? Let’s lower the basket!');
            else save();
          },
        );
      if (q === 1)
        return O(...stops.catcher, '🧺  The softest landing', 'Catch three mangoes', () =>
          card(
            'Mango Catch',
            'Move the basket under the glowing patch. Pip will roll any missed fruit back to you.',
            () => startRide('catch'),
            'Catch!',
          ),
        );
      if (q === 2) {
        const [x, z, label] = clues[S.clues] || [...stops.lift, 'Fit the peg'];
        return O(x, z, '🔎  Treasure Hunt   ' + S.clues + ' / 3', label, () => {
          if (S.clues < 3) {
            note(S.clues);
            S.clues++;
            save();
            hint(
              ['', 'Next, a curled root.', 'Now a little pile of reeds.', 'Kiki the kestrel needs this peg!'][
                S.clues
              ],
            );
          } else
            sceneBeat('lift', 2, () => story(3, 3, 'Kiki   ·   It’s snug like my nest box, but it moves!'));
        });
      }
      if (q === 3) return O(...stops.slide, '🥭  A rolling tune', 'Release the mango', roll);
    }
    if (j === 4) {
      if (q === 0)
        return O(...stops.dune, '🐢  Which way is wet?', 'Shade the dune', () =>
          story(4, 1, 'Three little heads! Can you clear their path?'),
        );
      if (q === 1) {
        if (!S.path[0] || !S.path[1]) {
          const i = Number(S.path[0]);
          return O(
            ...(i ? stops.stone : stops.log),
            '🐢  Turtle Rescue',
            i ? 'Move the stone' : 'Turn the log',
            () => {
              box(
                'Turtle Rescue',
                i ? 'Roll the stone away from the little tracks.' : 'Which way should the ramp point?',
                (i
                  ? ['Across the tracks', 'Towards the palm']
                  : ['Towards the waves', 'Across the beach']
                ).map((label, k) => [
                  label,
                  () => {
                    if (k === i) {
                      S.path[i] = true;
                      note(i);
                      save();
                      hint(i ? 'Walk with the little ones.' : 'That makes a ramp!', 2);
                    } else {
                      tone(270);
                      hint('The flippers still need a clear path.', 2);
                    }
                  },
                ]),
                close,
              );
            },
          );
        }
        return O(
          trailX(S.turtle) + 1.48,
          trailZ(S.turtle) + 0.08,
          '🐢  Walk the babies to the water',
          'Call the hatchlings',
          () => {
            note(S.turtle);
            S.turtle++;
            if (S.turtle === 3) story(4, 2, 'All safe. Someone is waving a claw!');
            else save();
          },
        );
      }
      if (q === 2)
        return O(...stops.crab, '🦀  Two small conductors', 'Answer the crab', () => echoGame('shell'));
      if (q === 3) return O(...stops.conch, '🐚  The tide sings low', 'Turn the conch', turnShell);
    }
    if (j === 5) {
      if (q === 0)
        return O(-4.16, 0.43, '🌙  Three little lights', 'Join the three sounds', () => {
          music(1);
          music(2, 0.62);
          music(3, 1.26);
          story(5, 1, 'Lulu the fruit bat   ·   One last seed to drop. Wake the stone choir!');
        });
      if (q === 1) return O(-5.58, -0.4, '🦇  Where the shadows sleep', 'Turn the lantern', shadows, 1.88);
      if (q === 2) {
        const [x, z] = lights[S.light];
        return O(
          x,
          z,
          '✨  Firefly Trails   ' + S.light + ' / 4',
          'Share a blink',
          () => {
            note(S.light);
            S.light++;
            if (S.light === 4) story(5, 3, 'They are blinking together. Listen to the cave.');
            else save();
          },
          1.04,
        );
      }
      if (q === 3) return O(...stops.echo, '🎵  The empty beat', 'Play the echo', () => echoGame('cave'));
    }
  }
  function findTask() {
    const j = S.zone;
    if (S.job >= 0) {
      const job = favours[S.job],
        at = S.jobs[S.job] || 0;
      if (job?.j === j && at < job.legs.length) {
        const [x, z, verb] = job.legs[at];
        return objective(
          x,
          z,
          '🌺  ' + job.name + '   ' + at + ' / ' + job.legs.length,
          verb,
          () => {
            S.jobs[S.job] = at + 1;
            note(at);
            if (at + 1 === job.legs.length) {
              if (S.job === 2) S.garden = S.garden.map((v, i) => v || [1, 2, 1][i]);
              if (S.job === 11) notes.forEach((n, k) => tone(n, k * 0.21));
              S.job = -1;
              celebrate();
              card(job.name, job.end, journal, 'Field book');
            }
            save();
          },
          1.34,
        );
      }
    }
    const treasure = (i) => {
      const [label, x, z] = discoveries[j][i],
        id = j * 9 + i;
      return objective(
        x,
        z,
        '🪶  ' + label,
        ['Look closer', 'Listen', 'Collect'][Math.floor(i / 3)],
        () => {
          S.found.push(id);
          S.track = -1;
          save();
          music(i % 5);
          hint(label + '   ·   ' + S.found.length + ' of 54', 2.4);
        },
        1.08,
      );
    };
    if (S.track >= 0 && Math.floor(S.track / 9) === j && !S.found.includes(S.track))
      return treasure(S.track % 9);
    const quest = mainQuest();
    if (quest && near(quest.x, quest.z, quest.r)) return quest;
    const trail = ([x, z, dest]) =>
      objective(x, z, icons[dest] + '  ' + places[dest], 'Take the trail', () => travel(dest), 1.01);
    const exit = exits[j].find(([x, z]) => near(x, z, 1.01));
    if (exit) return trail(exit);
    if (quest && j >= 2) return quest;
    if (j === 0 && near(2.6, -0.92, 1.3))
      return objective(
        2.6,
        -0.92,
        '💧  The little spring',
        'Play the water song',
        () => {
          music(0);
          tone(680, 1);
          tone(680, 1.29);
        },
        1.3,
      );
    if (j === 0 && near(4.38, 3.82, 1.31))
      return objective(4.38, 3.39, '🌱  Flower Garden', 'Plant a seed', garden);
    if (j === 0 && S.final >= 4 && near(0, -0.4, 1.97))
      return objective(
        0,
        -0.4,
        '🎵  The Singing Tree',
        'Play another concert',
        () => {
          a.reprise = true;
          S.band = [];
          concert();
        },
        2,
      );
    if (j > 1 && S.progress[j] === 4) {
      const location = [
        [...stops.toto, 'Ride with Toto', () => startRide('raft', true)],
        [...stops.catcher, 'Catch mangoes', () => startRide('catch', true)],
        [...stops.crab, 'Play the shells', () => echoGame('shell')],
        [
          -5.56,
          0.04,
          'Play with shadows',
          () => {
            S.shapes = 0;
            S.shadow = 0;
            shadows();
          },
        ],
      ][j - 2];
      if (near(location[0], location[1]))
        return objective(...location.slice(0, 2), icons[j] + '  ' + places[j], location[2], location[3]);
    }
    const i = discoveries[j].findIndex(([, x, z], i) => near(x, z, 0.93) && !S.found.includes(j * 9 + i));
    if (i >= 0) return treasure(i);
    if (j >= 2 && !quest) {
      const dest = j === 5 ? 0 : songs() === 3 ? 5 : [2, 3, 4].find((i) => S.progress[i] < 4);
      const onward = exits[j].find((e) => e[2] === dest);
      if (onward && S.final < 4) return trail(onward);
      if (S.final < 4) return objective(8.31, 3.15, '🗺  ' + places[dest], 'Choose a trail', atlas);
    }
    return quest;
  }
  function update(activeNow) {
    active = activeNow;
    if (active && S.zone < 2) {
      const j = p.x > 11.44 ? 1 : 0;
      if (j !== S.zone) {
        S.zone = j;
        S.job = S.track = -1;
      }
    }
    task = active ? findTask() : null;
    $('chart').hidden = !active || !!menu || a.busy;
    $('steer').hidden = !active || !['raft', 'catch'].includes(a.mode);
    $('steer').classList.toggle('desktop', !touch);
    return task;
  }
  function hud() {
    if (menu || (a.busy && !['raft', 'catch'].includes(a.mode))) return null;
    if (a.busy)
      return [
        (a.mode === 'raft' ? '🐢  Toto’s Taxi' : '🥭  Mango Catch') + '   ' + a.round + ' / 3',
        '←   Steer   →     ·     ' + ['Left', 'Middle', 'Right'][a.way + 1],
      ];
    if (!task && S.zone >= 2)
      return [
        icons[S.zone] + '  ' + places[S.zone],
        touch ? 'Tap Map for the field book' : 'Map   Tab     ·     Field book   J',
      ];
    if (!task) return null;
    const pad = navigator.getGamepads?.()[0];
    const action = touch ? 'Peck' : pad ? 'B' : 'E';
    return [
      task.title,
      near(task.x, task.z, task.r)
        ? action + '   ·   ' + task.verb
        : touch
          ? 'Follow the lights   ·   Map'
          : pad
            ? 'Follow the lights   ·   X for map'
            : 'Follow the lights    ·    Tab for map',
    ];
  }
  function key(code) {
    if (!active) return false;
    if (menu) {
      const jump = menu === 'atlas' ? 2 : 1;
      if (['ArrowLeft', 'KeyA'].includes(code)) focus(selected - 1);
      if (['ArrowRight', 'KeyD'].includes(code)) focus(selected + 1);
      if (['ArrowUp', 'KeyW'].includes(code)) focus(selected - jump);
      if (['ArrowDown', 'KeyS'].includes(code)) focus(selected + jump);
      if (['Space', 'Enter', 'KeyE'].includes(code)) pick(selected);
      if (['Escape', 'Tab'].includes(code)) cancel();
      return true;
    }
    if (a.busy) {
      if (['ArrowLeft', 'KeyA'].includes(code)) steer(-1);
      if (['ArrowRight', 'KeyD'].includes(code)) steer(1);
      if (code === 'Escape') cancel();
      return true;
    }
    if (code === 'Tab' || code === 'KeyQ') {
      atlas();
      return true;
    }
    if (code === 'KeyJ') {
      journal();
      return true;
    }
    return false;
  }
  function gamepad(press) {
    if (!active) return false;
    if (menu || a.busy) {
      if (press(14)) key('ArrowLeft');
      else if (press(15)) key('ArrowRight');
      else if (press(12)) key('ArrowUp');
      else if (press(13)) key('ArrowDown');
      else if (press(0) || press(1)) key('KeyE');
      else if (press(9) || press(2)) key('Escape');
      return true;
    }
    if (press(2)) {
      atlas();
      return true;
    }
    return false;
  }
  function act() {
    if (!active) return false;
    if (menu || a.busy) return true;
    task = findTask();
    if (task && near(task.x, task.z, task.r)) {
      task.run();
      return true;
    }
    if (S.zone >= 2) {
      hint(task ? 'Follow the little lights.' : 'Open the map to travel.');
      return true;
    }
    return false;
  }
  function walk(dx, dz, dt) {
    let x = clamp(p.x + dx * dt, -10.13, 10.13),
      z = clamp(p.z + dz * dt, -1.49, 4.92);
    // Keep a walking lane in front of actors and stop at the visible edge
    // of bulky props. Reapply on load for saves made inside old geometry.
    function avoid(cx, cz, r) {
      const ox = x - cx,
        oz = z - cz,
        d = hypot(ox, oz);
      if (d >= r) return;
      x = cx + (d ? ox / d : 0) * r;
      z = cz + (d ? oz / d : 1) * r;
    }
    if (S.zone === 2) {
      if (x < -3.04) {
        z = max(z, -0.01);
        if (x > -5.48 && x < -4.32) z = max(z, 1.34);
        if (!S.vine) avoid(ziggyStart.x, ziggyStart.z, 0.9);
      }
      avoid(5.38, -0.62, 1.12);
      if (S.boards < 4) x = min(x, -3.04);
      else if (abs(x) < 3.05) {
        if (abs(z - 1.75) > 1.02 && abs(p.x) >= 3.05) x = Math.sign(p.x) * 3.05;
        else z = clamp(z, 0.73, 2.77);
      }
    }
    if (S.zone === 3) {
      avoid(0, 0.8, 1.19);
      avoid(3.52, -0.89, 1.38);
      avoid(mangoX(S.nudges) - 0.88, 1.38, 0.79);
      if (S.progress[3] < 2) avoid(mangoX(S.nudges), 1.38, 0.88);
      if (x > 4.9 && x < 8.46) z = max(z, 0.53);
      if (S.progress[3] >= 3) avoid(1.96, -0.82, 0.77);
    }
    if (S.zone === 4) {
      avoid(1, -1, 1.01);
      avoid(6.69, -0.56, 1.09);
      for (const sx of [-0.78, 1.02, 2.82]) avoid(sx, 0.29, 1.01);
      avoid(S.path[1] ? -4.12 : -5.36, -0.02, 0.85);
      if (S.path[0]) avoid(-7.6, 1.38, 0.58);
      // Move the whole row's boundary with the babies. Three overlapping
      // circles can push Didi back into the previous hatchling.
      const crawl = view.turtleStep ?? S.turtle;
      if (crawl < 2.93) {
        const center = trailX(crawl);
        avoid(clamp(x, center - 0.69, center + 0.69), trailZ(crawl), 0.92);
      }
    }
    if (S.zone === 5) {
      if (x > 6.29 && x < 9.04) z = max(z, 0.13);
      for (const [lx, lz] of lights) avoid(lx - 0.78, lz - 0.61, 0.53);
    }
    p.x = clamp(x, -10.13, 10.13);
    p.z = clamp(z, -1.49, 4.92);
    const floor = S.zone === 2 ? bridgeHeight(x) : 0;
    return floor;
  }
  const aim = new T.Vector3(),
    eye = new T.Vector3(),
    look = new T.Vector3();
  function frame(dt, now, renderer) {
    t = now;
    if (t > flashEnd) a.flash = -1;
    const j = S.zone;
    if (a.busy) {
      if (['raft', 'catch'].includes(a.mode)) {
        rideTick(dt);
        if (a.busy) {
          const raft = a.mode === 'raft';
          p.x = laneX(a.lane, raft);
          p.z = raft ? 4.34 : 2.03;
          p.y = raft ? raftY(t) + 0.156 : 0;
          hero.rotation.y = PI;
        }
      } else {
        a.fall = min(1, a.fall + dt / timer);
        if (a.fall >= 1) {
          const fn = finish;
          abort();
          fn?.();
        }
      }
    }
    if ((S.final === 2 || a.reprise) && S.band.length && j === 0 && active && now >= lastMusic) {
      lastMusic = now + 0.46;
      S.band.forEach((i) => tone(tunes[i][bar % 4], i * 0.067, 0.39, S.quiet ? 0.032 : 0.052));
      bar++;
    }
    if (j >= 2) {
      const ride = a.mode === 'raft',
        catching = a.mode === 'catch',
        special = ride || catching;
      const x = special ? 0 : clamp(p.x, -8.74, 8.74);
      const center = a.shot === 'shadow' ? -5.64 : x;
      const range = cam.aspect < 0.8 ? 1.18 : 1;
      const portrait = (cam.fov - 43) / 25;
      eye.set(
        center,
        ride ? 7.8 : catching ? 5.08 : 3.62 + portrait * 0.39,
        special ? (ride ? 11.55 : 10.43) * range : (p.z + 7.37) * (1 + 0.08 * portrait),
      );
      aim.set(
        center,
        menu ? 1.13 : special ? 0.61 : (j === 5 ? 1.12 : 0.95) - 0.14 * portrait,
        ride ? 2.24 : catching ? 0.75 : p.z - 1.18,
      );
      // Include the entire bent cane even if Didi approached from behind the pipes.
      if (j === 2 && a.climbing) {
        eye.set(-4.91, 4.11, 9.28 * range);
        aim.set(-4.91, 1.46, 0.49);
      }
      // Keep the active pieces above the choice panel, regardless of approach.
      const shot = a.shot || a.mode;
      const frameAt = (x, y, z, d, up) => {
        const distance = d * Math.max(1, 0.58 / (cam.aspect * Math.tan((cam.fov * PI) / 360)));
        eye.set(x, y + up * distance, z + distance);
        aim.set(x, y, z);
      };
      if (shot === 'shell') frameAt(1, -0.49, 0.7, 6.25, 0.83);
      if (shot === 'conch') frameAt(6.4, -0.29, -0.85, 5.45, 0.83);
      if (shot === 'cave') frameAt(7.52, 0.08, -0.49, 5.86, 0.46);
      if (shot === 'shadow') frameAt(-5.64, 1.26, -1.34, 8.27, 0.31);
      if (shot === 'slide' || shot === 'roll')
        frameAt(6.58, shot === 'slide' ? 0.44 : 0.84, -0.84, 6.26, 0.47);
      if (shot === 'lift') frameAt(3, 1.49, -0.59, 6.91, 0.39);
      if (shot === 'bridge') frameAt(-0.68, 0.04, 2, 7.32, 0.66);
      const lerp = camCut || lastMode !== a.mode ? 1 : 1 - Math.exp(-dt * 7.2);
      cam.position.lerp(eye, lerp);
      look.lerp(aim, lerp);
      cam.lookAt(look);
      cam.updateMatrixWorld();
      shade.position.set(p.x, ride ? p.y + 0.022 : 0.024 + (j === 2 ? bridgeHeight(p.x) : 0), p.z);
      if (a.shot === 'shell' || a.shot === 'conch') hero.visible = shade.visible = false;
      camCut = false;
      lastMode = a.mode;
    }
    view.tick(dt, t, S, a, task, active);
    return j >= 2 ? view.world : scene;
  }
  function restore(state) {
    if (!state) return;
    Object.assign(S, state);
    if (S.zone >= 2) {
      const [x, z] = S.position || [-8.8, 2.1];
      warp(x, z);
    }
    if (S.final === 4) music(S.bedtime);
  }
  function dump() {
    const data = { ...S };
    delete data.stamps; // Shared across the clearing, falls and later chapters in this slot.
    if (a.reprise) data.band = [...S.order];
    if (S.zone >= 2) data.position = a.mode === 'raft' ? [5.36, 0.64] : [p.x, p.z];
    return data;
  }
  $('chart').onclick = atlas;
  $('bookBack').onclick = cancel;
  $('goLeft').onclick = () => steer(-1);
  $('goRight').onclick = () => steer(1);
  $('dropOut').onclick = cancel;
  return {
    S,
    a,
    restore,
    update,
    frame,
    dump,
    hud,
    key,
    gamepad,
    act,
    walk,
    atlas,
    travel,
    journal,
    learn,
    get focus() {
      return task;
    },
    get blocked() {
      return !!menu || a.busy;
    },
    get away() {
      return S.zone >= 2;
    },
    get menu() {
      return menu;
    },
    get enabled() {
      return active;
    },
    get aim() {
      if (!task) return null;
      if (S.zone === 1 && abs(p.x - task.x) > 8 && ((p.x < 20 && task.x > 28) || (p.x > 28 && task.x < 20)))
        return [p.x < 20 ? 19.32 : 28.68, 2.36, 1.28];
      if (
        S.zone === 2 &&
        abs(p.x) > 3.05 &&
        Math.sign(p.x) * (task.x - p.x) < 0 &&
        Math.sign(p.x) * task.x < 3.05 &&
        abs(p.z - 1.75) > 0.9
      )
        return [Math.sign(p.x) * 3.12, 1.75, 1.25];
      return [task.x, task.z, 1.42];
    },
  };
}
