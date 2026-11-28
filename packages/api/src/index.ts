import { Schema } from "effect";
import { HttpApi, HttpApiEndpoint, HttpApiGroup } from "effect/http-api";

export const Health = Schema.Struct({
  status: Schema.Literal("ok"),
  service: Schema.Literal("mangosteen-api"),
});

export const Api = HttpApi.make("MangosteenApi").add(
  HttpApiGroup.make("system").add(
    HttpApiEndpoint.get("health", "/api/health", { success: Health })
  )
);
