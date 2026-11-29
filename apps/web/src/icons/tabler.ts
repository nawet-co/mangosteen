export const tablerIcons = {
  check: {
    paths: ["M5 12l4 4l10 -10"],
  },
  refresh: {
    paths: [
      "M20 11a8.1 8.1 0 0 0 -15.5 -2m-.5 -4v4h4",
      "M4 13a8.1 8.1 0 0 0 15.5 2m.5 4v-4h-4",
    ],
  },
  "cursor-text": {
    paths: [
      "M10 12h4",
      "M9 4a3 3 0 0 1 3 3v10a3 3 0 0 1 -3 3",
      "M15 4a3 3 0 0 0 -3 3v10a3 3 0 0 0 3 3",
    ],
  },
} as const;

export type TablerIconName = keyof typeof tablerIcons;
