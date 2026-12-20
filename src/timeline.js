// The whole video as a pure function of time: computeFrame(t) -> everything the scene needs.
// Units are metres, angles are radians. No THREE here, so it is unit-testable.
export const DURATION = 7.5;
export const FOV = 50;

const STAND = { x: 0, z: 1.2 };
const SEAT = { x: 2, z: -1.95 };
const CAM = {
  A: [0, 1.55, 2.5], LA: [0, 1.45, 1.2], // selfie
  C: [3.1, 1.6, -0.8], LC: [2, 1.2, -3], // beside the desk
  D: [2, 1.22, -2.7], LD: [2, 1.25, -3.5], // in front of the screen
};
export const CAPTIONS = [
  [0, 'Tu veux apprendre Python ?'],
  [2.5, 'Hop !'],
  [4.4, 'Les boucles for : c’est parti.'],
];

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const progress = (a, b, v) => clamp((v - a) / (b - a), 0, 1);
const ease = (u) => u * u * (3 - 2 * u);
const lerp = (a, b, u) => a + (b - a) * u;
const lerp3 = (a, b, u) => a.map((v, i) => lerp(v, b[i], u));

export function computeFrame(time) {
  const t = clamp(time, 0, DURATION);
  const u = progress(2.5, 3.5, t);
  const e = ease(u);
  const air = Math.sin(Math.PI * u);
  const sit = ease(progress(0.6, 1, u));
  const crouch = ease(progress(2.1, 2.5, t)) * (1 - progress(2.5, 2.7, t));
  const x = lerp(STAND.x, SEAT.x, e);
  const z = lerp(STAND.z, SEAT.z, e);
  const y = 4.8 * u * (1 - u) - 0.3 * ease(progress(0.75, 1, u)) - 0.1 * crouch;

  const wave = 1 - progress(2.1, 2.5, t);
  const legs = -(1.45 * sit + 0.5 * air);

  let position;
  let lookAt;
  if (t < 2.4) {
    position = [CAM.A[0] + Math.sin(t * 1.5) * 0.04, CAM.A[1], CAM.A[2]];
    lookAt = CAM.LA;
  } else {
    const follow = ease(progress(2.4, 4.2, t));
    position = lerp3(CAM.A, CAM.C, follow);
    position[1] += 0.5 * Math.sin(Math.PI * progress(2.4, 4.2, t));
    lookAt = lerp3([x, 1.45 + 0.8 * y, z], CAM.LC, ease(progress(3.4, 4.2, t)));
    if (t > 4.2) {
      const push = ease(progress(4.2, 6.2, t));
      position = lerp3(CAM.C, CAM.D, push);
      lookAt = lerp3(CAM.LC, CAM.LD, push);
    }
  }

  const caption = CAPTIONS.filter(([from]) => t >= from).at(-1)[1];
  return {
    t,
    progress: t / DURATION,
    caption,
    character: { x, y, z, rotY: Math.PI * e, scaleY: 1 - 0.08 * crouch },
    pose: {
      legL: legs, legR: legs,
      armLX: -0.9 * sit, armRX: -0.9 * sit,
      armLZ: -2.6 * air,
      armRZ: Math.max(wave * (2.5 + Math.sin(t * 7) * 0.25), 2.6 * air),
    },
    face: {
      lid: t % 3.3 < 0.12 ? 1 : 0.01,
      mouthOpen: t < 2.4 ? 0.15 + 0.85 * Math.abs(Math.sin(t * 13)) : 0.01,
    },
    camera: { position, lookAt },
  };
}
