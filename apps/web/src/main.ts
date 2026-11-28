import { BrowserHost } from "@effect/ui/html";
import { Effect, Layer } from "effect";

import { App } from "./app.ts";
import { SettingsStore } from "./settings-store.ts";

import "./styles/index.css";

const root = document.querySelector("#root");
if (root) {
  Effect.gen(function* startApp() {
    const store = yield* SettingsStore;
    const settings = yield* store.load;
    yield* Layer.launch(BrowserHost.mount(App, { settings }, root));
  }).pipe(Effect.provide(SettingsStore.layer), Effect.runFork);
}
