import assert from "node:assert/strict";
import { test } from "node:test";

import { Effect } from "effect";

import { makeSettingsStore } from "./settings-store.ts";
import { defaultSettings } from "./settings.ts";
import type { AppSettings } from "./settings.ts";

const memoryStorage = () => {
  const values = new Map<string, string>();
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => {
      values.set(key, value);
    },
  };
};

test("restores duration, cursor, and theme from a fresh store instance", () => {
  const storage = memoryStorage();
  const store = makeSettingsStore(() => storage);
  assert.deepEqual(Effect.runSync(store.load), defaultSettings);
  const settings: AppSettings = {
    cursorStyle: "block",
    mode: { _tag: "Timed", seconds: 60 },
    theme: "forest",
  };
  Effect.runSync(store.save(settings));
  const refreshed = makeSettingsStore(() => storage);
  assert.deepEqual(Effect.runSync(refreshed.load), settings);
  Effect.runSync(refreshed.save({ ...settings, cursorStyle: "line" }));
  assert.deepEqual(Effect.runSync(store.load), {
    ...settings,
    cursorStyle: "line",
  });
});

test("migrates the legacy cursor setting and prefers the combined record", () => {
  const storage = memoryStorage();
  storage.setItem("mangosteen.cursorStyle", "block");
  const store = makeSettingsStore(() => storage);
  const migrated = Effect.runSync(store.load);
  assert.deepEqual(migrated, { ...defaultSettings, cursorStyle: "block" });
  Effect.runSync(
    store.save({
      ...migrated,
      cursorStyle: "line",
      mode: { _tag: "Timed", seconds: 120 },
    })
  );
  assert.deepEqual(Effect.runSync(store.load), {
    ...defaultSettings,
    cursorStyle: "line",
    mode: { _tag: "Timed", seconds: 120 },
  });
});

test("defaults missing or unknown themes without discarding existing settings", () => {
  const storage = memoryStorage();
  const store = makeSettingsStore(() => storage);
  const cursorStyle = "block";
  const mode = { _tag: "Timed", seconds: 60 };
  for (const theme of [undefined, "daylight", "unavailable", 42]) {
    storage.setItem(
      "mangosteen.settings",
      JSON.stringify({ version: 1, settings: { cursorStyle, mode, theme } })
    );
    assert.deepEqual(Effect.runSync(store.load), {
      cursorStyle,
      mode,
      theme: defaultSettings.theme,
    });
  }
});

test("falls back safely for corrupt, invalid, or unsupported settings", () => {
  const storage = memoryStorage();
  const store = makeSettingsStore(() => storage);
  for (const raw of [
    "invalid json",
    "null",
    JSON.stringify({ version: 2, settings: defaultSettings }),
    JSON.stringify({
      version: 1,
      settings: { cursorStyle: "unknown", mode: defaultSettings.mode },
    }),
    JSON.stringify({
      version: 1,
      settings: { cursorStyle: "line", mode: { _tag: "Timed", seconds: -1 } },
    }),
    JSON.stringify({
      version: 1,
      settings: { cursorStyle: "line", mode: { _tag: "Timed", seconds: 45 } },
    }),
  ]) {
    storage.setItem("mangosteen.settings", raw);
    assert.deepEqual(Effect.runSync(store.load), defaultSettings);
  }
});

test("storage access and write failures leave settings usable", () => {
  const inaccessible = makeSettingsStore(() => {
    throw new Error("Storage unavailable");
  });
  assert.deepEqual(Effect.runSync(inaccessible.load), defaultSettings);
  assert.doesNotThrow(() => Effect.runSync(inaccessible.save(defaultSettings)));
  const storage = memoryStorage();
  const readOnly = makeSettingsStore(() => ({
    getItem: storage.getItem,
    setItem: () => {
      throw new Error("Quota exceeded");
    },
  }));
  assert.doesNotThrow(() => Effect.runSync(readOnly.save(defaultSettings)));
});
