import { BrowserHost } from "@effect/ui/html";
import { Effect, Layer } from "effect";

import { App } from "./app.ts";
import { SettingsStore } from "./settings-store.ts";

const root = document.querySelector("#root");
if (root) {
  Effect.gen(function* startApp() {
    const store = yield* SettingsStore;
    const settings = yield* store.load;
    const devTools =
      import.meta.env.DEV &&
      new URLSearchParams(location.search).has("devtools")
        ? yield* Effect.promise(() => import("@effect/ui-devtools")).pipe(
            Effect.map(({ DevTools }) =>
              DevTools.layer({ exclude: ["Ticked"], position: "BottomRight" })
            )
          )
        : Layer.empty;

    yield* Layer.launch(
      BrowserHost.mount(App, { settings }, root).pipe(Layer.provide(devTools))
    );
  }).pipe(Effect.provide(SettingsStore.layer), Effect.runFork);
}
