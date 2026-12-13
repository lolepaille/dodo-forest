// World coordinates shared by the walkable area, interaction cues and props.
export const pipesX = [-8.46, -7.02, -5.62];
export const lights = [
  [-2.44, 3.35],
  [0.29, 0.04],
  [3.04, 3.33],
  [5.59, 0.16],
];
export const clues = [
  [-5.6, 3.51, 'Split stone'],
  [-2.5, -0.28, 'Curled root'],
  [2.9, 3.62, 'The hidden peg'],
];
export const mangoX = (count) => -6.37 + count * 0.84;
export const raftY = (t) => 0.1 + 0.051 * Math.sin(t * 3);
export const laneX = (lane, raft) => lane * (raft ? 1.41 : 1.87);
export const trailX = (n) => -7.6 + Math.max(0, n - 1.63) * 0.72;
export const trailZ = (n) => 3.68 - n * 1.98;
export const shellAngle = (turns) => (-turns * Math.PI) / 2;
// Approach the side of each object, leaving standing room for Didi.
export const stops = {
  toto: [4.44, 0.42],
  catcher: [-0.95, 1.85],
  lift: [2.42, 0.41],
  slide: [5.29, 1.23],
  dune: [-8.95, 3.59],
  log: [-6.43, 2.12],
  stone: [-4.47, 0.94],
  crab: [-0.65, 1.79],
  conch: [5.58, 0.48],
  echo: [7.18, 0.96],
};
