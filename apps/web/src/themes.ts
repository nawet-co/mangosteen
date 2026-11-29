import { Schema } from "effect";

export const themes = [
  { id: "mangosteen", label: "Mangosteen", tone: "Dark" },
  { id: "daylight", label: "Daylight", tone: "Bright" },
] as const;

export const ThemeSchema = Schema.Literals(themes.map(({ id }) => id));
export const isTheme = Schema.is(ThemeSchema);
export const defaultTheme = themes[0].id;
