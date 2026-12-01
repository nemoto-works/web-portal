import test from 'node:test';
import assert from 'node:assert/strict';
import { Countdown, formatDuration } from './timer.mjs';
test('pause/resume preserves milliseconds and finishes only once', () => {
  const timer = new Countdown(10); timer.start(1000); timer.pause(2450);
  assert.equal(timer.remainingMs, 8550); timer.tick(9000); assert.equal(timer.remainingMs, 8550);
  timer.start(10000); assert.equal(timer.tick(18549), false); assert.equal(timer.seconds, 1);
  assert.equal(timer.tick(18550), true); assert.equal(timer.tick(20000), false); assert.equal(timer.seconds, 0);
});
test('delayed background update uses deadline, reset and restart work', () => {
  const timer = new Countdown(300); timer.start(1000); assert.equal(timer.tick(800000), true);
  assert.equal(timer.ratio, 0); timer.start(900000); assert.equal(timer.seconds, 300);
  timer.tick(910000); timer.reset(); assert.equal(timer.seconds, 300); assert.equal(timer.running, false);
});
test('duration boundaries and formatting', () => {
  for (const seconds of [0, -1, NaN, 1.5, 30001]) assert.throws(() => new Countdown(seconds), RangeError);
  assert.equal(new Countdown(1).seconds, 1); assert.equal(new Countdown(30000).seconds, 30000);
  assert.equal(formatDuration(30000), '500:00'); assert.equal(formatDuration(59.1), '01:00');
});
