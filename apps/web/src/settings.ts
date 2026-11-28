import { Schema } from "effect";

import { defaultMode, PracticeModeSchema } from "./typing-session.ts";

export const AppSettingsSchema = Schema.Struct({
  cursorStyle: Schema.Literals(["line", "block"]),
  mode: PracticeModeSchema,
});
export type AppSettings = typeof AppSettingsSchema.Type;

export const defaultSettings: AppSettings = {
  cursorStyle: "line",
  mode: defaultMode,
};
