import assert from "node:assert/strict";
import { test } from "node:test";

import { HtmlCommand } from "@effect/ui/html";
import { Story } from "@effect/ui/testing";

import { App, LoadCursorPreference } from "./app.ts";

test("timer subscriptions stop on completion and restart without resetting cursor preference", () => {
  const story = Story.start(App, {});
  story.resolve(LoadCursorPreference, {
    _tag: "LoadedCursorPreference",
    blockCursor: true,
  });
  assert.deepEqual(story.subscriptions, []);
  story.send({ _tag: "UpdatedTyping", value: "the", cursor: 3, now: 1000 });
  assert.deepEqual(story.subscriptions, ["practice-timer:1000"]);
  story.subscription("practice-timer:1000", {
    _tag: "Ticked",
    now: 31_000,
    startedAt: 1000,
  });
  assert.equal(story.model.session.finished, true);
  assert.deepEqual(story.subscriptions, []);
  story.send({ _tag: "ClickedRestart" });
  story.resolve(HtmlCommand.Focus, { found: true });
  assert.equal(story.model.blockCursor, true);
  assert.equal(story.model.session.startedAt, null);
  assert.equal(story.model.session.typed, "");
  story.send({ _tag: "UpdatedTyping", value: "t", cursor: 1, now: 40_000 });
  assert.deepEqual(story.subscriptions, ["practice-timer:40000"]);
  story.send({ _tag: "Ticked", now: 99_000, startedAt: 1000 });
  assert.equal(story.model.session.finished, false);
  assert.equal(story.model.session.elapsed, 0);
  story.send({ _tag: "ChangedMode", mode: { _tag: "Timed", seconds: 60 } });
  story.resolve(HtmlCommand.Focus, { found: true });
  assert.deepEqual(story.subscriptions, []);
  assert.deepEqual(story.model.session.mode, { _tag: "Timed", seconds: 60 });
  assert.equal(story.model.session.typed, "");
  assert.equal(story.model.blockCursor, true);
  assert.deepEqual(story.pending, []);
});
