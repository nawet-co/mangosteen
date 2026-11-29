import { Context, Effect, Layer, Schema } from "effect";

import { AppSettingsSchema, defaultSettings } from "./settings.ts";
import type { AppSettings } from "./settings.ts";
import { isTheme } from "./themes.ts";

const settingsKey = "mangosteen.settings";
const legacyCursorKey = "mangosteen.cursorStyle";
const SettingsDocumentSchema = Schema.Struct({
  version: Schema.Literal(1),
  settings: Schema.Struct({
    ...AppSettingsSchema.fields,
    theme: Schema.optionalKey(Schema.Unknown),
  }),
});
const decodeDocument = Schema.decodeUnknownSync(SettingsDocumentSchema);

type SettingsStorage = Pick<Storage, "getItem" | "setItem">;

export const makeSettingsStore = (storage: () => SettingsStorage) => ({
  load: Effect.try(() => {
    const raw = storage().getItem(settingsKey);
    if (raw === null) {
      return null;
    }
    const { theme, ...settings } = decodeDocument(JSON.parse(raw)).settings;
    return {
      ...settings,
      theme: isTheme(theme) ? theme : defaultSettings.theme,
    };
  }).pipe(
    Effect.catch(() => Effect.succeed(null)),
    Effect.flatMap((settings) =>
      settings === null
        ? Effect.try(() => ({
            ...defaultSettings,
            cursorStyle:
              storage().getItem(legacyCursorKey) === "block"
                ? ("block" as const)
                : ("line" as const),
          })).pipe(Effect.catch(() => Effect.succeed(defaultSettings)))
        : Effect.succeed(settings)
    )
  ),
  save: (settings: AppSettings) =>
    Effect.try(() =>
      storage().setItem(settingsKey, JSON.stringify({ version: 1, settings }))
    ).pipe(Effect.ignore),
});

export class SettingsStore extends Context.Service<
  SettingsStore,
  {
    readonly load: Effect.Effect<AppSettings>;
    readonly save: (settings: AppSettings) => Effect.Effect<void>;
  }
>()("Mangosteen/SettingsStore") {
  static readonly layer = Layer.sync(this, () =>
    makeSettingsStore(() => localStorage)
  );
}
