import { Command, Component, Mount, UiSchema } from "@effect/ui";
import { Html, HtmlCommand, HtmlSubscription } from "@effect/ui/html";
import { Effect, Schema } from "effect";

import { Icon } from "./icons/icon.ts";
import { AnimateTyping } from "./typing-motion.ts";

const sentence =
  "the quiet morning opens slowly as sunlight spills across the room and the city begins to wake beyond the window. you rest your hands on the keyboard, take a steady breath, and let each word arrive at its own pace. somewhere outside, a bicycle rolls past the bakery while a warm breeze carries the scent of fresh bread through the open door. there is no need to rush the next sentence; find a comfortable rhythm, keep your shoulders loose, and let accuracy lead the way. with every small movement, the distance between thought and action grows a little shorter, until the keys feel familiar and the words flow like water over smooth stones. follow that feeling through the afternoon, past the rustle of leaves and the soft return of rain, and carry it with you into whatever comes next.";
const typingTextClass =
  "text-[clamp(1.5rem,4vw,2.2rem)] leading-[1.8] tracking-normal whitespace-pre";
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
  LoadedCursorPreference: { blockCursor: Schema.Boolean },
  Ticked: { now: Schema.Number },
});

const cursorPreferenceKey = "mangosteen.cursorStyle";
const LoadCursorPreference = Command.make("LoadCursorPreference", {}, () =>
  Effect.try(() => localStorage.getItem(cursorPreferenceKey) === "block").pipe(
    Effect.catch(() => Effect.succeed(false)),
    Effect.map((blockCursor) => Message.LoadedCursorPreference({ blockCursor }))
  )
);
const SaveCursorPreference = Command.make(
  "SaveCursorPreference",
  { args: { blockCursor: Schema.Boolean }, mode: "queue" },
  ({ blockCursor }) =>
    Effect.try(() =>
      localStorage.setItem(cursorPreferenceKey, blockCursor ? "block" : "line")
    ).pipe(Effect.ignore, Effect.as(Component.noop))
);

const initialModel = () => ({
  typed: "",
  cursor: 0,
  startedAt: null,
  elapsed: 0,
  finished: false,
});

const calculateWpm = (typed: string, elapsed: number): number => {
  if (elapsed <= 0) {
    return 0;
  }

  let correctCharacters = 0;
  for (let index = 0; index < typed.length; index += 1) {
    if (typed[index] === sentence[index]) {
      correctCharacters += 1;
    }
  }

  return Math.round((correctCharacters * 12_000) / elapsed);
};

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
  init: ($) =>
    $.set({ ...initialModel(), blockCursor: false }).run(
      LoadCursorPreference.make()
    ),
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
        SaveCursorPreference.make({ blockCursor: !$.model.blockCursor }),
        HtmlCommand.focus(TypingInput, () => Component.noop)
      ),
    LoadedCursorPreference: ($, { blockCursor }) => $.evolve({ blockCursor }),
    Ticked: ($, { now }) =>
      $.model.startedAt === null || $.model.finished
        ? $.evolve({})
        : $.evolve({ elapsed: Math.max(0, now - $.model.startedAt) }),
  },
  subscriptions: ({ model }) => [
    model.startedAt !== null &&
      !model.finished &&
      HtmlSubscription.onAnimationFrame(() => {
        const now = performance.now();
        return now - (model.startedAt ?? now) - model.elapsed >= 100
          ? Message.Ticked({ now })
          : undefined;
      }),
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
              .class(typingTextClass, "typing-viewport text-muted")
              .onMount(AnimateTyping({ cursor: model.cursor }))
              .attr("aria-hidden", "true")
              .children(
                h.div
                  .class("typing-track")
                  .children(
                    [...sentence, "\u00A0"].map((character, index) =>
                      h.span
                        .class(
                          "relative",
                          index < model.typed.length &&
                            (model.typed[index] === character
                              ? "text-accent"
                              : "bg-error-surface text-error underline underline-offset-[0.2em]")
                        )
                        .children(character)
                    )
                  ),
                h.div.class("typing-caret")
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
                rows: "1",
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
                    title: "Restart (Tab, then Enter)",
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
            model.startedAt !== null &&
              h.p
                .class(
                  "absolute bottom-full left-1/2 mb-6 -translate-x-1/2 whitespace-nowrap text-[clamp(1.5rem,4vw,2rem)] font-semibold text-accent tabular-nums"
                )
                .attr("aria-label", "Typing speed in words per minute")
                .attr("title", "Typing speed based on correct characters")
                .children(`${calculateWpm(model.typed, model.elapsed)} WPM`)
          )
      ),
});
