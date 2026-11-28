import { Component, Mount, UiSchema } from "@effect/ui";
import { Html, HtmlCommand, HtmlSubscription } from "@effect/ui/html";
import { Effect, Schema } from "effect";

import { Icon } from "./icons/icon.ts";

const sentence = "the quick brown fox jumps over the lazy dog";
const typingTextClass =
  "text-[clamp(1.5rem,4vw,2.2rem)] leading-[1.8] tracking-normal whitespace-pre-wrap wrap-break-word";
const iconButtonClass =
  "grid size-11 cursor-pointer place-items-center rounded-[0.35rem] border-0 bg-transparent p-0 text-muted hover:bg-surface hover:text-accent aria-pressed:bg-surface aria-pressed:text-accent focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-accent";

const TypingInput = Html.ref("Mangosteen.typing", "textarea");
const FocusTyping = Mount.make("FocusTyping", {}, (node: HTMLTextAreaElement) =>
  Effect.sync(() => node.focus({ preventScroll: true }))
);

const Message = UiSchema.TaggedEnum({
  UpdatedTyping: {
    value: Schema.String,
    cursor: Schema.Number,
    now: Schema.Number,
  },
  ChangedSelection: { cursor: Schema.Number },
  ClickedPractice: {},
  ClickedRestart: {},
  ToggledBlockCursor: {},
  Ticked: { now: Schema.Number },
});

const initialModel = () => ({
  typed: "",
  cursor: 0,
  startedAt: null,
  elapsed: 0,
  finished: false,
});

export const App = Html.component({
  name: "Mangosteen",
  model: Schema.Struct({
    typed: Schema.String,
    cursor: Schema.Number,
    startedAt: Schema.NullOr(Schema.Number),
    elapsed: Schema.Number,
    finished: Schema.Boolean,
    blockCursor: Schema.Boolean,
  }),
  message: Message,
}).make({
  init: () => ({ ...initialModel(), blockCursor: false }),
  update: {
    UpdatedTyping: ($, { value, cursor, now }) => {
      if ($.model.finished) {
        return $.evolve({});
      }
      const typed = value.replaceAll(/[\r\n]/gu, " ").slice(0, sentence.length);
      const startedAt = $.model.startedAt ?? (typed.length > 0 ? now : null);
      return $.evolve({
        typed,
        cursor: Math.min(cursor, typed.length),
        startedAt,
        elapsed: startedAt === null ? 0 : Math.max(0, now - startedAt),
        finished: typed.length === sentence.length,
      });
    },
    ChangedSelection: ($, { cursor }) =>
      $.evolve({ cursor: Math.min(cursor, $.model.typed.length) }),
    ClickedPractice: ($) =>
      $.run(HtmlCommand.focus(TypingInput, () => Component.noop)),
    ClickedRestart: ($) =>
      $.evolve(initialModel()).run(
        HtmlCommand.focus(TypingInput, () => Component.noop)
      ),
    ToggledBlockCursor: ($) =>
      $.evolve({ blockCursor: !$.model.blockCursor }).run(
        HtmlCommand.focus(TypingInput, () => Component.noop)
      ),
    Ticked: ($, { now }) =>
      $.model.startedAt === null || $.model.finished
        ? $.evolve({})
        : $.evolve({ elapsed: Math.max(0, now - $.model.startedAt) }),
  },
  subscriptions: ({ model }) => [
    model.startedAt !== null &&
      !model.finished &&
      HtmlSubscription.onAnimationFrame(() =>
        Message.Ticked({ now: performance.now() })
      ),
  ],
  view: (h, model) =>
    h.main
      .class("grid min-h-svh cursor-text place-items-center p-8")
      .on("click", Message.ClickedPractice())
      .children(
        h.p.class("sr-only").attr("id", "practice-sentence").children(sentence),
        h.div
          .class(
            "typing-surface relative w-full max-w-4xl",
            model.blockCursor && "block-cursor"
          )
          .children(
            h.div
              .class(typingTextClass, "text-muted")
              .attr("aria-hidden", "true")
              .children(
                [...sentence, "\u200B"].map((character, index) =>
                  h.span
                    .class(
                      "relative",
                      index < model.typed.length &&
                        (model.typed[index] === character
                          ? "text-accent"
                          : "bg-error-surface text-error underline underline-offset-[0.2em]"),
                      index === model.cursor && "cursor"
                    )
                    .children(character)
                )
              ),
            h.div
              .class(
                "absolute top-full left-1/2 mt-4 flex -translate-x-1/2 gap-2"
              )
              .children(
                h.button
                  .class(iconButtonClass)
                  .attrs({
                    type: "button",
                    "aria-label": "Restart typing practice",
                    title: "Restart",
                  })
                  .on("click", Message.ClickedRestart())
                  .children(Icon(h, { name: "refresh" })),
                h.button
                  .class(iconButtonClass)
                  .attrs({
                    type: "button",
                    "aria-label": "Block cursor",
                    "aria-pressed": String(model.blockCursor),
                    title: model.blockCursor
                      ? "Use line cursor"
                      : "Use block cursor",
                  })
                  .on("click", Message.ToggledBlockCursor())
                  .children(Icon(h, { name: "cursor-text" }))
              ),
            h.textarea
              .ref(TypingInput)
              .onMount(FocusTyping().pipe(Mount.map(() => Component.noop)))
              .class(
                typingTextClass,
                "absolute inset-0 m-0 h-full w-full resize-none cursor-text border-0 p-0 opacity-0"
              )
              .attrs({
                "aria-label": "Type the practice sentence",
                "aria-describedby": "practice-sentence",
                autocomplete: "off",
                autocapitalize: "off",
                spellcheck: "false",
                maxlength: String(sentence.length),
                rows: "3",
              })
              .prop("readOnly", model.finished)
              .value(model.typed)
              .on("input", ({ value, selectionStart, composing }) =>
                composing
                  ? undefined
                  : Message.UpdatedTyping({
                      value,
                      cursor: selectionStart ?? value.length,
                      now: performance.now(),
                    })
              )
              .on("compositionend", ({ value }) =>
                Message.UpdatedTyping({
                  value,
                  cursor: value.length,
                  now: performance.now(),
                })
              )
              .on("selectionchange", ({ selectionStart }) =>
                Message.ChangedSelection({ cursor: selectionStart ?? 0 })
              ),
            model.startedAt !== null &&
              h.p
                .class(
                  "absolute top-full left-0 mt-6 text-[0.85rem] text-accent tabular-nums"
                )
                .attr("aria-label", "Typing speed in words per minute")
                .attr("title", "Raw typing speed, including mistakes")
                .children(
                  `${model.elapsed > 0 ? Math.round((model.typed.length * 12_000) / model.elapsed) : 0} WPM`
                )
          )
      ),
});
