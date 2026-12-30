import { Vector3, MathUtils } from "three";
export const views = ["Chase", "Cockpit", "Orbit", "Wing", "Nose", "Flyby"];

export function director() {
  const anchor = new Vector3(),
    up = new Vector3(),
    focus = new Vector3();
  let time = 0,
    side = 1,
    fresh = true;
  function reset() {
    time = 0;
    side = 1;
    fresh = true;
  }
  function track(camera, view, dt, pos, rot, speed, size, floor) {
    time += dt;
    const framing = Math.max(1, 1 / camera.aspect) * size;
    const offset = camera.position;
    up.set(0, 1, 0).applyQuaternion(rot);
    if (view === 5) {
      // Place the lens ahead of the ship and track it from a fixed world point.
      if (
        fresh ||
        time > 5 ||
        anchor.distanceTo(pos) > Math.max(120, speed * 1.65)
      ) {
        time = 0;
        if (!fresh) side *= -1;
        fresh = false;
        anchor
          .set(side * 18 * framing, 6 * framing, -Math.max(25, speed * 1.2))
          .applyQuaternion(rot)
          .add(pos);
        anchor.y = Math.max(anchor.y, floor(anchor) + 8);
        camera.up.copy(up);
      }
      offset.copy(anchor);
      const distance = offset.distanceTo(pos);
      if (distance < 13 * framing)
        offset
          .sub(pos)
          .normalize()
          .multiplyScalar(13 * framing)
          .add(pos);
      camera.fov = MathUtils.clamp(
        (2 * Math.atan((10 * framing) / Math.max(distance, 1)) * 180) / Math.PI,
        11,
        62,
      );
    } else {
      if (view === 2) {
        const a = time * 0.34 - 0.84;
        offset.set(
          18 * Math.sin(a),
          5.8 + 3 * Math.sin(time * 0.49),
          18 * Math.cos(a),
        );
      } else if (view === 3) offset.set(16, 3.4 + Math.sin(time * 0.6), 8);
      else offset.set(-7, 4, -20);
      offset.multiplyScalar(framing).applyQuaternion(rot).add(pos);
      camera.fov = 49;
      camera.up.copy(up);
    }
    offset.y = Math.max(offset.y, floor(offset) + 5);
    focus.set(0, 0, -1).applyQuaternion(rot).add(pos);
    camera.lookAt(focus);
  }
  return { track, reset };
}
