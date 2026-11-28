import * as Cloudflare from "@alchemy.run/cloudflare";
import { Api } from "@mangosteen/api";
import { Effect, FileSystem, Layer, Path } from "effect";
import { Etag, HttpPlatform, HttpRouter } from "effect/http";
import { HttpApiBuilder } from "effect/http-api";

const HttpPlatformLayer = HttpPlatform.layer.pipe(
  Layer.provide(FileSystem.layerNoop({}))
);

const SystemLayer = HttpApiBuilder.group(Api, "system", (handlers) =>
  handlers.handle("health", () =>
    Effect.succeed({ status: "ok", service: "mangosteen-api" })
  )
);

export default Cloudflare.Worker(
  "Api",
  { main: import.meta.url },
  Effect.gen(function* makeApiWorker() {
    return {
      fetch: yield* HttpRouter.toHttpEffect(
        HttpApiBuilder.layer(Api).pipe(
          Layer.provide(SystemLayer),
          Layer.provide([Etag.layer, HttpPlatformLayer, Path.layer]),
          // The public health endpoint permits cross-origin reads.
          Layer.provide(
            HttpRouter.cors({
              allowedOrigins: ["*"],
              allowedMethods: ["GET", "OPTIONS"],
            })
          )
        )
      ),
    };
  })
);
