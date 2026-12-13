// Both directions share the same landing points. Saved positions are always safe banks or pads.
const { abs, hypot, min, max, PI, sin } = Math;
export const f = {
  blooms: 0,
  board: false,
  selected: 0,
  turns: [2, 1],
  pad: 0,
  front: false,
  direction: 1,
  flight: null,
  ready: 0,
  big: false,
  dive: 0,
  restored: -10,
  next: [18.9, 0.25],
  replay: false,
};
// Didi and the pad mesh use the same wave phase, including on the return hop.
export const padY = (i, t) => 0.058 + 0.017 * sin(t * 2 + i);
function deck(i, t) {
  return i === 0 || i === 4 ? 0 : padY(i === 1 ? 0 : i === 3 ? 3 : f.front ? 2 : 1, t) + 0.052;
}
const west = [18.96, 2.36],
  east = [29.03, 2.36];
const point = (i) => [west, [21.45, 2.19], [24, f.front ? 3.29 : 0.94], [26.55, 2.19], east][i];
const eastTask = (step) => step === 10 || step === 11 || step === 12;
export function saveBank(p) {
  return {
    blooms: f.blooms,
    pad: f.pad,
    front: f.front,
    direction: f.direction,
    turns: f.replay ? [0, 0] : f.turns,
    big: f.big,
    bank: p.x > 24 ? 'east' : p.x > 13 ? 'west' : 'home',
  };
}
export function resumeBank(step, s, p) {
  if (step < 9) return;
  f.turns = step >= 13 ? [0, 0] : s.turns?.length === 2 ? s.turns : [2, 1];
  f.big = !!s.big;
  f.blooms = s.blooms || 0;
  f.front = !!s.front;
  f.direction = s.direction === -1 ? -1 : 1;
  f.pad = s.pad >= 1 && s.pad <= 3 ? s.pad : 0;
  const [x, z] = f.pad
    ? point(f.pad)
    : s.bank === 'east'
      ? east
      : s.bank === 'west'
        ? [17.2, 2.36]
        : step === 9
          ? [10.57, 3.26]
          : [0.32, 1.3];
  p.set(x, f.pad ? 0.14 : 0, z);
}
export function target(step, p) {
  const goal = [
    [18.96, 0.16, 1.61],
    [29, 2.36, 1.4],
    [29.83, 2.32, 0.91],
    [30.21, 0.12, 1.54],
    [19.12, 0.07, 1.7],
    [18.8, 3.89, 1.79],
    [2.6, -0.92, 1.16],
  ][step - 9];
  if (step === 9 && p.x < 14.1) return [15.18, 2.51, 1.2];
  if (f.pad) return [...point(f.pad + f.direction), 1.58];
  if (eastTask(step) && p.x < 24) return [...west, 1.36];
  if (!eastTask(step) && p.x > 24 && step < 16) return [...east, 1.36];
  if (step === 15 && p.x > 11.35) return [10.3, 3.35, 1.57];
  return goal || [0, -1.78, 1.52];
}
const dist = (p, q) => hypot(p.x - q[0], p.z - q[1]);
export function byWater(p) {
  return !f.pad && (dist(p, west) < 1.16 || dist(p, east) < 1.16);
}
export function leap(step, p, t, tone, dir = 0) {
  if (step < 10 || f.flight || f.board || t < f.ready || (!f.pad && !byWater(p))) return false;
  if (!f.pad) f.direction = p.x > 24 ? -1 : 1;
  else if (dir) f.direction = dir;
  const next = (f.pad || (f.direction === 1 ? 0 : 4)) + f.direction;
  f.flight = { from: p.clone(), to: point(next), next, t };
  tone(395 + next * 64, 0, 0.25, 0.12);
  return true;
}
export function crossing({ step, p, now, dx, dz, tone, enter, checkpoint, hint }) {
  if (f.flight) {
    const { from, to, next, t } = f.flight,
      u = min(1, (now - t) / 0.59);
    p.x = from.x + (to[0] - from.x) * u;
    p.z = from.z + (to[1] - from.z) * u;
    const bank = next === 0 || next === 4;
    p.y = from.y * (1 - u) + deck(next, now) * u + 1.09 * sin(PI * u);
    if (u >= 1) {
      f.flight = null;
      f.pad = bank ? 0 : next;
      f.ready = now + 0.34;
      tone(470 + next * 93, 0, 0.37);
      if (next === 2) {
        const before = f.blooms;
        f.blooms |= f.front ? 2 : 1;
        if (f.blooms !== before) {
          if (f.blooms === 3) {
            tone(784, 0.2);
            tone(988, 0.39);
            tone(1175, 0.58);
            hint('Twin lotuses! A new flower for home.', 3);
          } else hint('Try the other middle leaf on the way back!', 2.6);
        }
      }
      if (step === 10 && next === 4) {
        enter(11);
        hint('A little forked twig! Pick it up.');
      } else checkpoint();
    }
    return true;
  }
  if (f.pad) {
    p.y = deck(f.pad, now);
    if (f.pad !== 2 && abs(dz) > 0.36) f.front = dz > 0;
    if (abs(dx) > 0.27) {
      f.direction = Math.sign(dx);
      leap(step, p, now, tone, f.direction);
    }
    return true;
  }
  // Never pull Didi away from a nearby story interaction. Hop still works both ways.
  const across = step === 16 || (p.x < 24 ? eastTask(step) : step >= 13);
  if (across && byWater(p) && ((p.x < 24 && dx > 0.25) || (p.x > 24 && dx < -0.25))) {
    leap(step, p, now, tone);
    return true;
  }
  return false;
}
export function directions(step, p, touch, pad) {
  const e = touch ? 'Peck' : pad ? 'B' : 'E',
    jump = touch ? 'Hop' : pad ? 'A' : 'Space';
  if (f.board)
    return [
      f.turns[0] === 0 ? '💧  Join the water to the wheel' : '💧  Join the two bamboo bends',
      touch
        ? 'Tap a bend to turn it'
        : (pad ? 'D-pad' : '← →') +
          ' to choose   ·   ' +
          e +
          ' to turn   ·   ' +
          (pad ? 'Start' : 'Esc') +
          ' to leave',
    ];
  if (step === 16 && dist(p, [2.6, -0.92]) < 1.3)
    return ['💧  The little spring', e + '  ·  Play the water song'];
  if (f.pad || (byWater(p) && step >= 10 && (p.x > 24 ? step >= 13 : step <= 12 || step === 16))) {
    const i = f.pad ? (f.direction === 1 ? f.pad : 4 - f.pad) : 0;
    return [
      '🪷  Lily Pad Leap   ' + (i ? '●'.repeat(i) + '○'.repeat(3 - i) : '○○○'),
      f.pad && f.pad !== 2
        ? '↑ or ↓ to pick a leaf   ·   ' + jump + ' to hop'
        : jump + ' to follow the dragonfly   ·   ← → to cross',
    ];
  }
  if (step === 16 && dist(p, [30.21, 0.12]) < 2.24) return ['💧  Waterworks', e + '  ·  Try the pipes again'];
  if (step === 16 && dist(p, [19.12, 0.07]) < 2.1) return ['🐸  Another dive?', e + '  ·  Call Bubbles'];
  const tasks = [
    '🐸  Find Bubbles',
    '🪷  Cross the lily pads',
    '🌿  Pick up the forked twig',
    '💧  Fix the waterwheel',
    '🐸  Choose a dive for Bubbles',
    '🪶  Find the blue feather',
    '🪺  Bring the song home',
    '🌺  Explore the forest and falls',
  ];
  const actions = [
    'Say hello to Bubbles',
    'Hop to the next pad',
    'Pick up the twig',
    'Fit the twig and turn the pipes',
    'Choose a dive',
    'Pick up the feather',
    'Play the little pool',
    'Visit the nest',
  ];
  const near =
    !((p.x > 24 && step >= 13 && step <= 15) || (p.x < 24 && step >= 11 && step <= 12)) &&
    dist(p, target(step, p)) < [2.55, 1.2, 1.55, 2.24, 2.53, 1.67, 1.65, 2.5][step - 9];
  const help =
    step === 16
      ? 'Try the lily pads or visit the nest'
      : step === 10
        ? 'Walk right to the water'
        : step === 15
          ? 'Follow the trail back to the chicks'
          : 'Follow the golden trail';
  return [
    tasks[step - 9],
    near && !(step === 9 && p.x < 15) && !(step === 15 && p.x > 7) ? e + '  ·  ' + actions[step - 9] : help,
  ];
}
