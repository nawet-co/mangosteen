import { BrowserHost } from "@effect/ui/html";
import { Effect, Layer } from "effect";

import { App } from "./app.ts";

import "./styles/index.css";

const root = document.querySelector("#root");
if (root) {
  Layer.launch(BrowserHost.mount(App, {}, root)).pipe(Effect.runFork);
}
