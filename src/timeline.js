// The whole video as a pure function of time: computeFrame(t) -> everything the scene needs.
// Units are metres, angles are radians. No THREE here, so it is unit-testable.
export const DURATION = 7.5;
export const FOV = 50;
export const BASE_HOOK_SECONDS = 2.1; // hook line length for which the base intro needs no extra selfie time
const JUMP_AT = 2.5; // the jump starts here when the hook line is short
const HOOK_GAP = 0.4; // pause between the end of the hook line and the jump
const HOLD_AT = 2; // the selfie pose is held at this instant while a long hook line is spoken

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

/** Extra seconds of selfie needed so that the jump starts 0.4 s after the end of the hook line. */
export const introDelay = (hookSeconds) => Math.round(Math.max(0, hookSeconds + HOOK_GAP - JUMP_AT) * 1000) / 1000;

/**
 * @param time seconds since the start of the intro
 * @param options delay: extra selfie seconds (see introDelay); hook: caption text; hookSeconds: how long the voice speaks;
 *   topic: caption announcing the subject, once seated
 */
export function computeFrame(time, { delay = 0, hook = CAPTIONS[0][1], hookSeconds = BASE_HOOK_SECONDS, topic = CAPTIONS[2][1] } = {}) {
  const real = clamp(time, 0, DURATION + delay);
  // `t` is the position in the choreography: it is held at HOLD_AT while the hook line is still being spoken.
  const t = real <= HOLD_AT ? real : real <= HOLD_AT + delay ? HOLD_AT : real - delay;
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
    position = [CAM.A[0] + Math.sin(real * 1.5) * 0.04, CAM.A[1], CAM.A[2]];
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

  const caption = [[0, hook], CAPTIONS[1], [CAPTIONS[2][0], topic]].filter(([from]) => t >= from).at(-1)[1];
  return {
    t,
    progress: t / DURATION,
    caption,
    character: { x, y, z, rotY: Math.PI * e, scaleY: 1 - 0.08 * crouch },
    pose: {
      legL: legs, legR: legs,
      armLX: -0.9 * sit, armRX: -0.9 * sit,
      armLZ: -2.6 * air,
      armRZ: Math.max(wave * (2.5 + Math.sin(real * 7) * 0.25), 2.6 * air),
    },
    face: {
      lid: real % 3.3 < 0.12 ? 1 : 0.01,
      mouthOpen: real < hookSeconds ? 0.15 + 0.85 * Math.abs(Math.sin(real * 13)) : 0.01,
    },
    camera: { position, lookAt },
  };
}
