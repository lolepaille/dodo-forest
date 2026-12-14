// The game interpolates NeDO samples from Blender. There is no solver in the browser.
import { DoubleSide, MathUtils } from 'three';

function clip(mesh) {
  const names = mesh.morphTargetDictionary;
  const ids = ['Breeze', 'Gust'].map((name) =>
    Array.from({ length: 24 }, (_, i) => names[name + String(i).padStart(2, '0')]),
  );
  if (!ids.flat().every(Number.isInteger)) throw Error('Missing NeDO samples on ' + mesh.name);
  mesh.material.side = DoubleSide;
  mesh.material.forceSinglePass = true;
  mesh.frustumCulled = false;
  const weights = mesh.morphTargetInfluences;
  let frame = 0,
    gust = 0;
  return (dt, wind) => {
    gust = MathUtils.damp(gust, wind, 7, dt);
    frame = (frame + dt * 24 * (0.78 + 0.46 * gust)) % 24;
    const current = Math.floor(frame),
      next = (current + 1) % 24,
      t = frame - current;
    weights.fill(0);
    for (let k = 0; k < 2; k++) {
      const a = k ? gust : 1 - gust;
      weights[ids[k][current]] = (1 - t) * a;
      weights[ids[k][next]] = t * a;
    }
  };
}
export function fabric(tiko, craft) {
  const scarf = clip(tiko.rig.getObjectByName('ScarfTails'));
  const ribbon = clip(craft.getObjectByName('Pennant'));
  return function update(dt, inFlight, bank = 0) {
    const wind = inFlight ? 1 : Math.min(1, tiko.gait * 0.82 + tiko.air + tiko.run * 0.18);
    scarf(dt, wind);
    ribbon(dt, inFlight ? Math.min(1, 0.86 + Math.abs(bank) * 0.04) : 0);
  };
}
