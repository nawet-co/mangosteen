import { Command, UiSchema } from "@effect/ui";
import { Html } from "@effect/ui/html";
import { Api } from "@mangosteen/api";
import { Effect, Schema } from "effect";
import { FetchHttpClient } from "effect/http";
import { HttpApiClient } from "effect/http-api";

const Message = UiSchema.TaggedEnum({
  CheckConnection: {},
  Connected: {},
  ConnectionFailed: {},
});

const CheckConnection = Command.make("CheckConnection", {}, () =>
  Effect.gen(function* checkApiHealth() {
    const client = yield* HttpApiClient.make(Api, {
      baseUrl: import.meta.env.VITE_API_URL ?? "http://localhost:3000",
    });
    yield* client.system.health();
    return Message.Connected();
  }).pipe(
    Effect.provide(FetchHttpClient.layer),
    Effect.timeout("5 seconds"),
    Effect.catch(() => Effect.succeed(Message.ConnectionFailed()))
  )
);

export const App = Html.component({
  name: "Mangosteen",
  model: Schema.Struct({
    connection: Schema.Literals(["idle", "checking", "connected", "failed"]),
  }),
  message: Message,
}).make({
  init: () => ({ connection: "idle" }),
  update: {
    CheckConnection: ($) =>
      $.evolve({ connection: "checking" }).run(CheckConnection.make()),
    Connected: ($) => $.evolve({ connection: "connected" }),
    ConnectionFailed: ($) => $.evolve({ connection: "failed" }),
  },
  view: (h, model) =>
    h.main.children(
      h.p.class("brand").children("mangosteen"),
      h.h1.children("Find your rhythm."),
      h.p.class("intro").children("A quieter place to practice typing."),
      h.section.attr("aria-label", "API connection").children(
        h.p.attr("role", "status").children(
          {
            idle: "Ready to connect.",
            checking: "Connecting…",
            connected: "Connected to the Mangosteen API.",
            failed:
              "Could not reach the API. Check that the backend is running.",
          }[model.connection]
        ),
        h.button
          .attr("type", "button")
          .on("click", Message.CheckConnection())
          .children("Check connection")
      )
    ),
});
