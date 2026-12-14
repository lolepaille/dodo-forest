// Optional musical windmills in the verge. This activity never gates a story part.
import * as T from 'three';
export function windGarden(parent, board, tiko, play) {
  const vec = new T.Vector3(),
    leaves = new T.InstancedMesh(new T.SphereGeometry(1, 6, 4), new T.MeshLambertMaterial(), 62);
  const point = new T.Object3D(),
    origin = new T.Vector3();
  leaves.frustumCulled = false;
  parent.add(leaves);
  const colors = [0xff5634, 0xffb60d, 0xe63765, 0xfff0c6];
  for (let i = 0; i < leaves.count; i++) leaves.setColorAt(i, new T.Color(colors[i % 4]));
  let order = [],
    echo = [],
    beat = 0,
    bounce = 0,
    near = null,
    cheer = 5,
    clock = 0,
    look = 0,
    message = '',
    life = 0;
  const paint = (c) => new T.MeshStandardMaterial({ color: c, roughness: 0.72, side: T.DoubleSide });
  const stick = new T.CylinderGeometry(0.026, 0.045, 1.55, 10),
    knob = new T.SphereGeometry(0.088, 12, 9);
  const blade = new T.BufferGeometry();
  blade.setAttribute(
    'position',
    new T.Float32BufferAttribute(
      [0, 0, 0, -0.128, 0.28, 0, 0.037, 0.463, 0, 0.213, 0.36, 0.04, 0.102, 0.167, 0.099],
      3,
    ),
  );
  blade.setIndex([0, 1, 4, 1, 2, 4, 4, 2, 3]);
  blade.computeVertexNormals();
  const flowers = [-8.22, 2.86, 8.37].map((x, i) => {
    const z = -0.84,
      hub = new T.Group();
    const post = new T.Mesh(stick, paint(0xaf5725));
    post.position.set(x, 0.755, z - 0.05);
    post.castShadow = true;
    parent.add(post);
    hub.position.set(x, 1.5, z);
    parent.add(hub);
    const button = document.createElement('button');
    button.className = 'pin';
    button.setAttribute('aria-label', ['Red', 'Blue', 'Yellow'][i] + ' pinwheel');
    board.prepend(button);
    const cap = new T.Mesh(knob, paint(0xffca52));
    cap.position.z = 0.104;
    hub.add(cap);
    for (let j = 0; j < 5; j++) {
      const fin = new T.Mesh(
        blade,
        paint(
          [
            [0xf53622, 0xff9141],
            [0x1687d3, 0x35d8be],
            [0xffac0d, 0xffec79],
          ][i][j % 2],
        ),
      );
      fin.rotation.z = j * Math.PI * 0.4;
      hub.add(fin);
    }
    button.onclick = () => spin(i);
    return { x, z, hub, button, cap, speed: 0, inside: false, note: [0, 4, 7][i] };
  });
  function spin(i) {
    if (echo.length) return;
    const w = flowers[i];
    w.speed = 16;
    bounce = 0.46;
    play(w.note, false);
    look = Math.sign(w.x - tiko.root.position.x);
    if (!order.includes(i)) order.push(i);
    message = 'Pinwheels   ' + order.length + ' / 3';
    life = 2.5;
    if (order.length === 3) {
      echo = order.slice();
      order = [];
      beat = 0.55;
      cheer = 0;
      life = 3;
      origin.copy(tiko.root.position);
      message = 'Listen! Tiko knows your tune.';
      tiko.startJoy();
    }
  }
  function update(dt, cam, walking, soaring) {
    const p = tiko.root.position;
    clock += dt;
    cheer += dt;
    life -= dt;
    beat -= dt;
    bounce -= dt;
    if (beat <= 0 && echo.length) {
      const w = flowers[echo.shift()];
      play(w.note, true);
      w.speed = 14;
      bounce = 0.31;
      beat = 0.37;
      look = 0;
      if (!echo.length) tiko.startJoy();
    }
    near = null;
    flowers.forEach((w, i) => {
      const dist = Math.hypot(p.x - w.x, p.z - w.z);
      if (dist < 1.4) near = i;
      if (dist < 1.03 && !w.inside) {
        w.inside = true;
        spin(i);
      }
      if (dist > 1.54) w.inside = false;
      w.hub.rotation.z += dt * (1.2 + 0.37 * Math.sin(clock * 2 + i) + w.speed);
      w.speed *= Math.exp(-dt * 1.68);
      w.hub.scale.setScalar(1 + w.speed * 0.012);
      w.cap.material.emissive.setHex(order.includes(i) || w.speed > 3 ? 0xffac1b : 0x542806);
      vec.copy(w.hub.position).project(cam);
      const b = w.button;
      b.hidden = Math.abs(vec.x) > 0.96 || vec.y > 1;
      b.style.left = (vec.x + 1) * 50 + '%';
      b.style.top = (1 - vec.y) * 50 + '%';
      b.classList.toggle('sung', w.speed > 4);
    });
    // Repose only after the normal gait, so a gesture can't accumulate across frames.
    if (!walking && !soaring) {
      const focus = near === null ? 0 : Math.sign(flowers[near].x - p.x);
      const tilt = Math.min(1, Math.max(0, bounce / 0.4));
      if (focus || tilt) {
        tiko.head.rotation.y = (focus || look) * 0.39;
        tiko.head.rotation.z = (focus || look || 1) * (0.16 + 0.15 * tilt);
        tiko.head.rotation.x = -0.15 - 0.22 * tilt;
        tiko.jaw.rotation.x = 0.44 * tilt;
        tiko.wings[0].rotation.z += tilt * 0.87;
        tiko.wings[1].rotation.z -= tilt * 0.87;
        tiko.pose();
      }
    }
    for (let i = 0; i < leaves.count; i++) {
      let f = (clock * 0.25 + i * 0.617) % 1;
      if (i < 26 || cheer > 2.3) {
        const x = ((i * 8.29) % 29) - 14;
        point.position.set(x + f + Math.sin(clock + i) * 0.34, 5.7 * (1 - f), -1.25 + ((i * 1.32) % 5.9));
      } else {
        const age = cheer * (0.73 + (i % 7) * 0.06);
        point.position.set(
          origin.x + age * 1.62 * Math.cos(i * 39),
          Math.max(0.04, 0.92 + age * (4 + (i % 4) * 0.6) - 4.2 * age * age),
          origin.z + age * Math.sin(i * 39),
        );
      }
      point.rotation.set(i + 3 * clock, i + clock * 1.8, clock + i);
      point.scale.set(0.048, 0.017, 0.028).multiplyScalar(i < 26 || cheer > 2.3 ? 0.66 : 1.18);
      point.updateMatrix();
      leaves.setMatrixAt(i, point.matrix);
    }
    leaves.instanceMatrix.needsUpdate = true;
    return { near, message: life > 0 ? message : near !== null ? 'Spin all three pinwheels!' : '' };
  }
  return {
    update,
    spin,
    reset() {
      near = null;
      order = [];
      echo = [];
      life = bounce = 0;
      cheer = 5;
      flowers.forEach((w) => (w.inside = false));
    },
  };
}
