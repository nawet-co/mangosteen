import { Context, Effect, Layer } from "effect";

export const practiceNow = (): number => performance.now();

export class PracticeClock extends Context.Service<PracticeClock>()(
  "Mangosteen/PracticeClock",
  { make: Effect.succeed({ now: Effect.sync(practiceNow) }) }
) {
  static readonly layer = Layer.effect(this, this.make);
}
