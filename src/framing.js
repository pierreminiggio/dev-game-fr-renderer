// Pure camera maths: is a world point inside the camera's view?
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a) => { const l = Math.hypot(...a); return [a[0] / l, a[1] / l, a[2] / l]; };

/**
 * @param {{position:number[], lookAt:number[]}} camera
 * @param {number[]} point
 * @param {{fov:number, aspect:number}} lens  vertical field of view in degrees, width/height
 */
export function isInFrustum(camera, point, { fov, aspect }) {
  const forward = norm(sub(camera.lookAt, camera.position));
  const right = norm(cross(forward, [0, 1, 0]));
  const up = cross(right, forward);
  const d = sub(point, camera.position);
  const depth = dot(d, forward);
  if (depth <= 0.05) return false;
  const tanY = Math.tan((fov * Math.PI) / 360);
  const tanX = tanY * aspect;
  return Math.abs(dot(d, right) / depth) <= tanX && Math.abs(dot(d, up) / depth) <= tanY;
}
