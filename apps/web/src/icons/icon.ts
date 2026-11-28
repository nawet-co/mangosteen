import type { Html } from "@effect/ui/html";

import { tablerIcons } from "./tabler.ts";
import type { TablerIconName } from "./tabler.ts";

interface IconOptions {
  className?: string;
  name: TablerIconName;
}

export const Icon = <M>(h: Html.H<M>, { className, name }: IconOptions) =>
  h.svg
    .class("inline-block size-6 shrink-0", className)
    .attrs({
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      "stroke-width": "2",
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
      "aria-hidden": "true",
    })
    .children(tablerIcons[name].paths.map((d) => h.path.attr("d", d)));
