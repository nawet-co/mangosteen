import * as Cloudflare from "@alchemy.run/cloudflare";
import Api from "@mangosteen/server/worker";
import * as Alchemy from "alchemy";
import { localState } from "alchemy/State";
import { Effect, Layer } from "effect";

export default Alchemy.Stack(
  "Mangosteen",
  {
    providers: Cloudflare.providers(),
    state: Layer.unwrap(
      Alchemy.ALCHEMY_DEV.pipe(
        Effect.orDie,
        Effect.map((dev) => (dev ? localState() : Cloudflare.state()))
      )
    ),
  },
  Effect.gen(function* makeStack() {
    const api = yield* Api;
    const web = yield* Cloudflare.Website.Vite("Web", {
      domain: "mangosteen.abbes.dev",
      rootDir: "../apps/web",
      env: { VITE_API_URL: api.url.as<string>() },
      assets: { notFoundHandling: "single-page-application" },
      memo: {
        include: [
          "**/*",
          "../../packages/api/src/**",
          "../../packages/ds/package.json",
          "../../packages/ds/src/**",
          "../../tsconfig.base.json",
        ],
        lockfile: true,
      },
    });
    return { api: api.url, web: web.url };
  })
);
