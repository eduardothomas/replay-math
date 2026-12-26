import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { FixedStepClock, atan2, cos, fingerprint, hypot, sin } from "../src/index.js";

const FINGERPRINT = "6eb25fcc";

test("fingerprint never changes", () => {
  assert.equal(fingerprint(), FINGERPRINT);
});

test("close enough to the native functions for a game", () => {
  let worst = 0;
  for (let i = 0; i < 20000; i++) {
    const x = (i - 10000) * 0.0137 + i / 7;
    const y = (i % 197) * 0.37 - 33;
    worst = Math.max(worst, Math.abs(sin(x) - Math.sin(x)), Math.abs(cos(x) - Math.cos(x)));
    worst = Math.max(worst, Math.abs(atan2(y, x) - Math.atan2(y, x)));
  }
  assert.ok(worst < 1e-8, `worst error ${worst}`);
});

test("strange input never gives NaN", () => {
  for (const v of [NaN, Infinity, -Infinity, 1e300, -1e300]) {
    assert.equal(sin(v), 0);
    assert.equal(cos(v), 1);
    assert.equal(atan2(v, 1), 0);
    assert.equal(atan2(1, v), 0);
  }
  assert.equal(atan2(0, 0), 0);
  assert.equal(hypot(3, 4), 5);
});

test("every screen runs the same number of ticks", () => {
  for (const hz of [30, 60, 120, 240]) {
    const clock = new FixedStepClock(60);
    let ticks = 0;
    for (let i = 0; i < hz * 60; i++) clock.advance(1 / hz, () => ticks++);
    assert.equal(ticks, 3600, `${hz} Hz`);
  }
});

test("a long pause does not freeze the game", () => {
  const clock = new FixedStepClock(60);
  let ticks = 0;
  clock.advance(30, () => ticks++);
  assert.equal(ticks, 6);
  assert.equal(clock.advance(0, () => ticks++), 0);
  clock.advance(NaN, () => ticks++);
  assert.equal(ticks, 6);
});

test("the source only uses exact Math functions", () => {
  const source = readFileSync(new URL("../src/index.js", import.meta.url), "utf8").replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, "");
  const used = new Set([...source.matchAll(/\bMath\.(\w+)/g)].map((m) => m[1]));
  const exact = new Set(["sqrt", "round", "abs", "min", "max", "imul"]);
  assert.deepEqual([...used].filter((name) => !exact.has(name)), []);
  assert.ok(!/\*\*|\bDate\b/.test(source));
});
