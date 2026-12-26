// Only + - * / and the Math functions that give the same bits in every engine
// (sqrt, round, abs, min, max, imul). sin, cos, atan2, hypot, exp and pow are left to each
// engine by the spec, and they do differ.

const PI = 3.141592653589793;
const TWO_PI = 6.283185307179586;
const HALF_PI = 1.5707963267948966;
const LIMIT = 1e9;

/** Sine. Returns 0 for NaN, Infinity or |x| >= 1e9, so a simulation never catches a NaN. */
export function sin(x) {
  if (!(Math.abs(x) < LIMIT)) return 0;
  const k = Math.round(x / TWO_PI);
  let r = x - k * TWO_PI;
  if (r > HALF_PI) r = PI - r;
  else if (r < -HALF_PI) r = -PI - r;
  const r2 = r * r;
  return (
    r *
    (1 +
      r2 *
        (-1 / 6 +
          r2 *
            (1 / 120 +
              r2 *
                (-1 / 5040 +
                  r2 *
                    (1 / 362880 +
                      r2 *
                        (-1 / 39916800 +
                          r2 * (1 / 6227020800 + r2 * (-1 / 1307674368000 + r2 * (1 / 355687428096000)))))))))
  );
}

/** Cosine. Returns 1 for NaN, Infinity or |x| >= 1e9. */
export function cos(x) {
  if (!(Math.abs(x) < LIMIT)) return 1;
  return sin(x + HALF_PI);
}

// atan(z) for z in [0, 1]: halve the angle twice, then a short series.
function atanUnit(z) {
  const a = z / (1 + Math.sqrt(1 + z * z));
  const b = a / (1 + Math.sqrt(1 + a * a));
  const b2 = b * b;
  const s = b * (1 + b2 * (-1 / 3 + b2 * (1 / 5 + b2 * (-1 / 7 + b2 * (1 / 9 + b2 * (-1 / 11))))));
  return 4 * s;
}

/** Angle of (x, y) in (-PI, PI]. atan2(0, 0) is 0. Returns 0 for values it can't handle. */
export function atan2(y, x) {
  const ax = Math.abs(x);
  const ay = Math.abs(y);
  if (!(ax < LIMIT) || !(ay < LIMIT)) return 0;
  if (ax === 0 && ay === 0) return 0;
  let a = ax >= ay ? atanUnit(ay / ax) : HALF_PI - atanUnit(ax / ay);
  if (x < 0) a = PI - a;
  if (y < 0) a = -a;
  return a;
}

/** Distance. Math.hypot is the function that disagrees the most between engines; this one can't. */
export function hypot(x, y) {
  return Math.sqrt(x * x + y * y);
}

/**
 * Fixed-step clock: feed it real frame times, get whole ticks back.
 * It adds up ticks instead of seconds, so 30, 60, 120 and 240 Hz screens run the same number of steps.
 */
export class FixedStepClock {
  constructor(ticksPerSecond = 60, maxTicksPerFrame = 6) {
    this.stepSeconds = 1 / ticksPerSecond;
    this.ticksPerSecond = ticksPerSecond;
    this.maxTicksPerFrame = maxTicksPerFrame;
    this.tick = 0;
    this.pending = 0;
  }

  /** Calls onTick(stepSeconds, tick) for each whole step. Returns how far we are into the next one, 0 to 1. */
  advance(frameSeconds, onTick) {
    const dt = frameSeconds > 0 ? Math.min(0.25, frameSeconds) : 0;
    this.pending += dt * this.ticksPerSecond;
    let steps = 0;
    while (this.pending + 1e-7 >= 1 && steps < this.maxTicksPerFrame) {
      this.pending = Math.max(0, this.pending - 1);
      this.tick += 1;
      steps += 1;
      onTick(this.stepSeconds, this.tick);
    }
    // After a long pause, drop the backlog instead of trying to catch up forever.
    if (this.pending > 1) this.pending = 0;
    return Math.min(1, this.pending);
  }

  /** Call it when the tab comes back from the background. */
  discardPending() {
    this.pending = 0;
  }
}

/** Short hash of 31,250 results, to compare two engines at a glance. */
export function fingerprint(m = { sin, cos, atan2, hypot }) {
  const f = new Float64Array(1);
  const u = new Uint32Array(f.buffer);
  let h = 0x811c9dc5;
  const add = (v) => {
    f[0] = v;
    h = Math.imul(h ^ u[0], 0x01000193) >>> 0;
    h = Math.imul(h ^ u[1], 0x01000193) >>> 0;
  };
  for (let i = 0; i < 10000; i++) {
    const x = (i - 5000) * 0.0137 + i / 7;
    add(m.sin(x));
    add(m.cos(x));
  }
  for (let a = 0; a < 75; a++) {
    for (let b = 0; b < 75; b++) {
      const y = (a - 37) * 0.37 + 0.011;
      const x = (b - 37) * 0.91 - 0.007;
      add(m.atan2(y, x));
      add(m.hypot(x, y));
    }
  }
  return h.toString(16).padStart(8, "0");
}
