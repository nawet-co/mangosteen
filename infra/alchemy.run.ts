import * as Cloudflare from "@alchemy.run/cloudflare";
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
    const web = yield* Cloudflare.Website.Vite("Web", {
      domain: "mangosteen.abbes.dev",
      rootDir: "../apps/web",
      assets: { notFoundHandling: "single-page-application" },
      memo: {
        include: [
          "**/*",
          "../../packages/ds/package.json",
          "../../packages/ds/src/**",
          "../../tsconfig.base.json",
        ],
        lockfile: true,
      },
    });
    return { web: web.url };
  })
);
