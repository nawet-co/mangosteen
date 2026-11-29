import type { Html } from "@effect/ui/html";

export const Header = <M>(h: Html.H<M>) =>
  h.header.class("site-header").children(
    h.img.attrs({
      alt: "Mangosteen",
      width: "48",
      height: "48",
      loading: "lazy",
      decoding: "async",
      fetchpriority: "low",
      src: `${import.meta.env?.BASE_URL ?? "/"}mangosteen-logo.svg`,
    })
  );
