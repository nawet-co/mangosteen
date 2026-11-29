import { Component, Mount } from "@effect/ui";
import { Effect, Schema, Stream } from "effect";

const attachTypingMotion = (viewport: HTMLDivElement) => {
  const track = viewport.querySelector<HTMLElement>(".typing-track");
  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let cursor = 0;
  let position = 0;
  let target = 0;
  let velocity = 0;
  let frame = 0;
  let previousTime = 0;
  let idleTimer = 0;

  const draw = () => {
    if (!track) {
      return;
    }
    track.style.transform = `translate3d(${-position}px, 0, 0)`;
  };

  const animate = (now: number) => {
    const seconds = Math.min((now - previousTime) / 1000, 0.064);
    previousTime = now;
    const offset = position - target;
    const spring = velocity + 30 * offset;
    const decay = Math.exp(-30 * seconds);
    position = target + (offset + spring * seconds) * decay;
    velocity = (velocity - 30 * spring * seconds) * decay;
    if (Math.abs(position - target) < 0.01 && Math.abs(velocity) < 0.1) {
      position = target;
      velocity = 0;
      frame = 0;
      draw();
      return;
    }
    draw();
    frame = requestAnimationFrame(animate);
  };

  const measure = () => {
    const character = track?.children.item(cursor);
    if (!track || !(character instanceof HTMLElement)) {
      return;
    }
    const characterBounds = character.getBoundingClientRect();
    viewport.style.setProperty(
      "--typing-character-width",
      `${characterBounds.width}px`
    );
    target = characterBounds.left - track.getBoundingClientRect().left;
    if (motion.matches) {
      cancelAnimationFrame(frame);
      frame = 0;
      position = target;
      velocity = 0;
    }
    draw();
    if (!motion.matches && !frame && position !== target) {
      previousTime = performance.now();
      frame = requestAnimationFrame(animate);
    }
  };

  const observer = new ResizeObserver(measure);
  observer.observe(viewport);
  if (track) {
    observer.observe(track);
  }
  motion.addEventListener("change", measure);
  document.fonts.addEventListener("loadingdone", measure);
  measure();

  return {
    move: (nextCursor: number) => {
      if (nextCursor !== cursor) {
        viewport.dataset.typingActive = "true";
        window.clearTimeout(idleTimer);
        idleTimer = window.setTimeout(() => {
          delete viewport.dataset.typingActive;
        }, 600);
      }
      cursor = nextCursor;
      measure();
    },
    destroy: () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(idleTimer);
      delete viewport.dataset.typingActive;
      observer.disconnect();
      motion.removeEventListener("change", measure);
      document.fonts.removeEventListener("loadingdone", measure);
    },
  };
};

export const AnimateTyping = Mount.makeStream(
  "AnimateTyping",
  { args: { cursor: Schema.Number } },
  (node: HTMLDivElement, _args, changes) =>
    Stream.unwrap(
      Effect.gen(function* typingMotionScope() {
        const motion = yield* Effect.acquireRelease(
          Effect.sync(() => attachTypingMotion(node)),
          (resource) => Effect.sync(() => resource.destroy())
        );
        return changes.pipe(
          Stream.mapEffect(({ cursor }) =>
            Effect.sync(() => {
              motion.move(cursor);
              return Component.noop;
            })
          )
        );
      })
    )
);
