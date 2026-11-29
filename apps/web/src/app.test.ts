import assert from "node:assert/strict";
import { test } from "node:test";

import { Component } from "@effect/ui";
import { HtmlCommand } from "@effect/ui/html";
import { Story } from "@effect/ui/testing";

import { App, SaveSettings } from "./app.ts";
import { defaultSettings } from "./settings.ts";

test("timer subscriptions stop on completion and restart without resetting cursor preference", () => {
  const story = Story.start(App, {
    settings: { ...defaultSettings, cursorStyle: "block" },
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
  assert.equal(story.model.settings.cursorStyle, "block");
  assert.equal(story.model.session.startedAt, null);
  assert.equal(story.model.session.typed, "");
  story.send({ _tag: "UpdatedTyping", value: "t", cursor: 1, now: 40_000 });
  assert.deepEqual(story.subscriptions, ["practice-timer:40000"]);
  story.send({ _tag: "Ticked", now: 99_000, startedAt: 1000 });
  assert.equal(story.model.session.finished, false);
  assert.equal(story.model.session.elapsed, 0);
  story.send({ _tag: "CycledMode" });
  story.resolve(SaveSettings, Component.noop);
  story.resolve(HtmlCommand.Focus, { found: true });
  assert.deepEqual(story.subscriptions, []);
  assert.deepEqual(story.model.session.mode, { _tag: "Timed", seconds: 60 });
  assert.equal(story.model.session.typed, "");
  assert.equal(story.model.settings.cursorStyle, "block");
  assert.deepEqual(story.pending, []);
});

test("initializes from saved settings and saves both controls without resetting cursor changes", () => {
  const settings = {
    ...defaultSettings,
    mode: { _tag: "Timed" as const, seconds: 60 as const },
  };
  const story = Story.start(App, { settings });
  assert.deepEqual(story.model.session.mode, settings.mode);
  assert.equal(story.model.session.startedAt, null);
  story.send({ _tag: "UpdatedTyping", value: "the", cursor: 3, now: 1000 });
  story.send({ _tag: "ToggledBlockCursor" });
  story.expectExact(SaveSettings, HtmlCommand.Focus);
  assert.deepEqual(story.model.settings, { ...settings, cursorStyle: "block" });
  assert.equal(story.model.session.typed, "the");
  assert.equal(story.model.session.startedAt, 1000);
  story.resolve(HtmlCommand.Focus, { found: true });
  story.send({ _tag: "CycledMode" });
  assert.deepEqual(story.model.settings, {
    ...defaultSettings,
    cursorStyle: "block",
    mode: { _tag: "Timed", seconds: 120 },
  });
  assert.equal(story.model.session.startedAt, null);
  const writes = story.pending.filter(
    ({ command }) => command.name === SaveSettings.key
  );
  assert.equal(writes.length, 2);
  story.resolve(SaveSettings, Component.noop);
  story.resolve(SaveSettings, Component.noop);
  story.resolve(HtmlCommand.Focus, { found: true });
  assert.deepEqual(story.pending, []);
});

test("changing the theme saves it without closing the picker or resetting practice", () => {
  const story = Story.start(App, { settings: defaultSettings });
  story.send({ _tag: "UpdatedTyping", value: "the", cursor: 3, now: 1000 });
  const { session } = story.model;
  story.send({ _tag: "ChangedThemePicker", open: true });
  story.send({ _tag: "SearchedThemes", query: "day" });
  story.send({ _tag: "ChangedTheme", theme: "daylight" });
  story.expectExact(SaveSettings);
  assert.equal(story.model.settings.theme, "daylight");
  assert.equal(story.model.themePickerOpen, true);
  assert.equal(story.model.themeQuery, "day");
  assert.deepEqual(story.model.session, session);
  story.resolve(SaveSettings, Component.noop);
  story.send({ _tag: "ChangedTheme", theme: "daylight" });
  assert.equal(story.model.themePickerOpen, true);
  assert.deepEqual(story.pending, []);
});
