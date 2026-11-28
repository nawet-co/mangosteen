import type { Html } from "@effect/ui/html";

import { timedDurations } from "./typing-session.ts";
import type { PracticeMode } from "./typing-session.ts";

const modeButtonClass =
  "cursor-pointer rounded px-2 py-1 text-muted hover:text-accent aria-pressed:bg-surface aria-pressed:text-accent focus-visible:outline-2 focus-visible:outline-accent";

export const PracticeControls = <M>(
  h: Html.H<M>,
  mode: PracticeMode,
  onChange: (mode: PracticeMode) => M
) =>
  h.div
    .class(
      "absolute top-full left-1/2 mt-20 flex -translate-x-1/2 gap-1 whitespace-nowrap text-sm"
    )
    .attrs({ role: "group", "aria-label": "Practice mode" })
    .children(
      timedDurations.map((seconds) =>
        h.button
          .class(modeButtonClass)
          .attrs({
            type: "button",
            "aria-label": `${seconds} second timed practice`,
            "aria-pressed": String(
              mode._tag === "Timed" && mode.seconds === seconds
            ),
          })
          .on("click", onChange({ _tag: "Timed", seconds }))
          .children(`${seconds}s`)
      ),
      h.button
        .class(modeButtonClass)
        .attrs({
          type: "button",
          "aria-pressed": String(mode._tag === "Passage"),
        })
        .on("click", onChange({ _tag: "Passage" }))
        .children("passage")
    );
