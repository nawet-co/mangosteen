import assert from "node:assert/strict";
import { test } from "node:test";

import {
  advanceSession,
  calculateWpm,
  createSession,
  remainingSeconds,
  timedDurations,
  updateTyping,
} from "./typing-session.ts";

test("defaults to 30 seconds and waits for the first character", () => {
  const ready = createSession();
  assert.deepEqual(ready.mode, { _tag: "Timed", seconds: 30 });
  assert.equal(remainingSeconds(ready), 30);
  assert.equal(advanceSession(ready, 90_000).startedAt, null);
  assert.equal(
    updateTyping(ready, { value: "", cursor: 0, now: 100 }).startedAt,
    null
  );
  const running = updateTyping(ready, { value: "t", cursor: 1, now: 5000 });
  assert.equal(running.startedAt, 5000);
  assert.equal(remainingSeconds(advanceSession(running, 6000)), 29);
});

test("ends at the configured deadline even when ticks arrive late", () => {
  for (const seconds of timedDurations) {
    const running = updateTyping(createSession({ _tag: "Timed", seconds }), {
      value: "the quiet ",
      cursor: 10,
      now: 1000,
    });
    const deadline = 1000 + seconds * 1000;
    assert.equal(advanceSession(running, deadline - 1).finished, false);
    assert.equal(remainingSeconds(advanceSession(running, deadline - 1)), 1);
    const finished = advanceSession(running, deadline + 10_000);
    assert.equal(finished.finished, true);
    assert.equal(finished.elapsed, seconds * 1000);
    assert.equal(remainingSeconds(finished), 0);
    assert.equal(advanceSession(finished, deadline + 20_000), finished);
    assert.equal(
      updateTyping(finished, {
        value: "changed",
        cursor: 7,
        now: deadline + 1,
      }),
      finished
    );
  }
});

test("rejects input at and after the deadline without waiting for a tick", () => {
  const running = updateTyping(createSession(), {
    value: "the",
    cursor: 3,
    now: 1000,
  });
  const before = updateTyping(running, {
    value: "the ",
    cursor: 4,
    now: 30_999,
  });
  assert.equal(before.typed, "the ");
  for (const now of [31_000, 90_000]) {
    const expired = updateTyping(before, {
      value: "the quiet ",
      cursor: 10,
      now,
    });
    assert.equal(expired.typed, "the ");
    assert.equal(expired.finished, true);
    assert.equal(expired.elapsed, 30_000);
  }
});

test("counts only correct characters and includes time spent correcting", () => {
  const running = updateTyping(createSession({ _tag: "Timed", seconds: 120 }), {
    value: "the xxxxx ",
    cursor: 10,
    now: 1000,
  });
  assert.equal(calculateWpm(running), 0);
  assert.equal(calculateWpm(advanceSession(running, 61_000)), 1);
  const corrected = updateTyping(running, {
    value: "the quiet ",
    cursor: 10,
    now: 61_000,
  });
  assert.equal(calculateWpm(corrected), 2);
  const deleted = updateTyping(corrected, {
    value: "",
    cursor: 0,
    now: 62_000,
  });
  assert.equal(deleted.startedAt, 1000);
  assert.equal(calculateWpm(deleted), 0);
  assert.equal(advanceSession(corrected, 2000).elapsed, 60_000);
});

test("extends timed prompts while passage mode finishes at the end", () => {
  const timed = createSession();
  const typing = updateTyping(timed, {
    value: timed.prompt,
    cursor: timed.prompt.length,
    now: 100,
  });
  assert.equal(typing.finished, false);
  assert.ok(typing.prompt.length > timed.prompt.length);
  assert.ok(typing.prompt.startsWith(timed.prompt));
  const continued = updateTyping(typing, {
    value: typing.prompt,
    cursor: typing.prompt.length,
    now: 200,
  });
  assert.ok(continued.prompt.length > typing.prompt.length);
  assert.equal(continued.finished, false);
  const passage = createSession({ _tag: "Passage" });
  const started = updateTyping(passage, { value: "t", cursor: 1, now: 100 });
  const completed = updateTyping(started, {
    value: passage.prompt,
    cursor: passage.prompt.length,
    now: 1100,
  });
  assert.equal(completed.finished, true);
  assert.equal(completed.elapsed, 1000);
  assert.equal(remainingSeconds(completed), null);
});

test("restarts with the selected mode and resets all session state", () => {
  const running = updateTyping(createSession({ _tag: "Timed", seconds: 60 }), {
    value: "the",
    cursor: 3,
    now: 100,
  });
  const restarted = createSession(running.mode);
  assert.deepEqual(restarted.mode, running.mode);
  assert.equal(restarted.startedAt, null);
  assert.equal(restarted.elapsed, 0);
  assert.equal(restarted.typed, "");
  assert.equal(restarted.cursor, 0);
  assert.equal(restarted.finished, false);
  assert.equal(remainingSeconds(restarted), 60);
});
