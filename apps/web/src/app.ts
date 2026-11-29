import { Command, Component, Mount, Subscription, UiSchema } from "@effect/ui";
import { Html, HtmlCommand } from "@effect/ui/html";
import { Button } from "ds/components/button";
import { Effect, Layer, Schema, Stream } from "effect";

import { Header } from "./header.ts";
import { Icon } from "./icons/icon.ts";
import { PracticeClock, practiceNow } from "./practice-clock.ts";
import { SettingsStore } from "./settings-store.ts";
import { AppSettingsSchema } from "./settings.ts";
import { AnimateTyping } from "./typing-motion.ts";
import {
  TypingSessionSchema,
  advanceSession,
  calculateAccuracy,
  calculateWpm,
  createSession,
  nextTimedMode,
  remainingSeconds,
  updateTyping,
} from "./typing-session.ts";

const typingTextClass =
  "text-[clamp(1.5rem,4vw,2.2rem)] leading-[1.8] tracking-normal whitespace-pre";
const iconButtonClass =
  "size-11 text-muted-foreground hover:text-typing-correct aria-pressed:bg-muted aria-pressed:text-typing-correct dark:hover:bg-muted";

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
  CycledMode: {},
  Ticked: { now: Schema.Number, startedAt: Schema.Number },
});

export class SaveSettings extends Command.Service<SaveSettings>()(
  "Mangosteen/SaveSettings",
  { args: { settings: AppSettingsSchema }, mode: "queue" }
) {
  static readonly layer = this.toLayer(
    Effect.gen(function* layer() {
      const store = yield* SettingsStore;
      return ({ settings }) => store.save(settings);
    })
  );
}

export const App = Html.component({
  name: "Mangosteen",
  props: Schema.Struct({ settings: AppSettingsSchema }),
  model: Schema.Struct({
    session: TypingSessionSchema,
    settings: AppSettingsSchema,
  }),
  message: Message,
})
  .make({
    init: ($) => ({
      session: createSession($.props.settings.mode),
      settings: $.props.settings,
    }),
    update: {
      UpdatedTyping: ($, input) =>
        $.evolve({ session: updateTyping($.model.session, input) }),
      ChangedSelection: ($, { cursor }) =>
        $.model.session.finished
          ? $.evolve({})
          : $.evolve({
              session: {
                ...$.model.session,
                cursor: Math.min(cursor, $.model.session.typed.length),
              },
            }),
      ClickedPractice: ($) =>
        $.run(HtmlCommand.focus(TypingInput, () => Component.noop)),
      ClickedRestart: ($) =>
        $.evolve({ session: createSession($.model.settings.mode) }).run(
          HtmlCommand.focus(TypingInput, () => Component.noop)
        ),
      ToggledBlockCursor: ($) => {
        const settings = {
          ...$.model.settings,
          cursorStyle:
            $.model.settings.cursorStyle === "block"
              ? ("line" as const)
              : ("block" as const),
        };
        return $.evolve({ settings }).run(
          SaveSettings.make({ settings }),
          HtmlCommand.focus(TypingInput, () => Component.noop)
        );
      },
      CycledMode: ($) => {
        const settings = {
          ...$.model.settings,
          mode: nextTimedMode($.model.settings.mode),
        };
        return $.evolve({
          settings,
          session: createSession(settings.mode),
        }).run(
          SaveSettings.make({ settings }),
          HtmlCommand.focus(TypingInput, () => Component.noop)
        );
      },
      Ticked: ($, { now, startedAt }) =>
        $.model.session.startedAt === startedAt
          ? $.evolve({ session: advanceSession($.model.session, now) })
          : $.evolve({}),
    },
    subscriptions: ({ model }) => [
      model.session.startedAt !== null &&
        !model.session.finished &&
        Subscription.make(
          "practice-timer",
          model.session.startedAt,
          (startedAt) =>
            Stream.tick("100 millis").pipe(
              Stream.mapEffect(() =>
                PracticeClock.pipe(Effect.flatMap((clock) => clock.now))
              ),
              Stream.map((now) => Message.Ticked({ now, startedAt }))
            )
        ),
    ],
    view: (h, { session, settings }) => {
      const wpm = calculateWpm(session);
      const accuracy = session.finished ? calculateAccuracy(session) : null;

      const practice = h.main
        .class("grid min-h-svh cursor-text grid-cols-1 place-items-center p-8")
        .on("click", Message.ClickedPractice())
        .children(
          h.p
            .class("sr-only")
            .attr("id", "practice-sentence")
            .children(session.prompt),
          h.div
            .class(
              "typing-surface relative w-full max-w-4xl",
              settings.cursorStyle === "block" && "block-cursor"
            )
            .children(
              h.div
                .class(
                  typingTextClass,
                  "typing-viewport text-muted-foreground motion-safe:transition-opacity motion-safe:duration-200",
                  session.finished && "opacity-60"
                )
                .onMount(AnimateTyping({ cursor: session.cursor }))
                .attr("aria-hidden", "true")
                .children(
                  h.div
                    .class("typing-track")
                    .children(
                      [...session.prompt, "\u00A0"].map((character, index) =>
                        h.span
                          .class(
                            "relative",
                            index < session.typed.length &&
                              (session.typed[index] === character
                                ? "text-typing-correct"
                                : "bg-typing-error-surface text-typing-error underline underline-offset-[0.2em]")
                          )
                          .children(character)
                      )
                    ),
                  !session.finished && h.div.class("typing-caret")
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
                  ...(session.mode._tag === "Passage"
                    ? { maxlength: String(session.prompt.length) }
                    : {}),
                  rows: "1",
                })
                .prop("readOnly", session.finished)
                .value(session.typed)
                .on("input", ({ value, selectionStart, composing }) =>
                  composing
                    ? undefined
                    : Message.UpdatedTyping({
                        value,
                        cursor: selectionStart ?? value.length,
                        now: practiceNow(),
                      })
                )
                .on("compositionend", ({ value }) =>
                  Message.UpdatedTyping({
                    value,
                    cursor: value.length,
                    now: practiceNow(),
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
                  Button(h, {
                    className: iconButtonClass,
                    onPress: Message.ClickedRestart(),
                    size: "icon-lg",
                    variant: "ghost",
                  })
                    .attrs({
                      "aria-label": "Restart typing practice",
                      title: "Restart (Tab, then Enter)",
                    })
                    .children(Icon(h, { name: "refresh" })),
                  Button(h, {
                    className: iconButtonClass,
                    onPress: Message.ToggledBlockCursor(),
                    size: "icon-lg",
                    variant: "ghost",
                  })
                    .attrs({
                      "aria-label": "Block cursor",
                      "aria-pressed": String(settings.cursorStyle === "block"),
                      title:
                        settings.cursorStyle === "block"
                          ? "Use line cursor"
                          : "Use block cursor",
                    })
                    .children(Icon(h, { name: "cursor-text" }))
                ),
              h.div
                .class(
                  "absolute bottom-full left-1/2 mb-6 flex -translate-x-1/2 gap-6 whitespace-nowrap text-[clamp(1.5rem,4vw,2rem)] font-semibold text-typing-correct tabular-nums"
                )
                .children(
                  session.mode._tag === "Timed" &&
                    Button(h, {
                      className:
                        "h-auto px-2 py-0 text-[length:inherit] font-semibold text-typing-correct tabular-nums",
                      onPress: Message.CycledMode(),
                      variant: "ghost",
                    })
                      .attrs({
                        role: "timer",
                        "aria-label": `Time remaining: ${remainingSeconds(session)} seconds. Change duration`,
                        title: "Change duration",
                      })
                      .children(`${remainingSeconds(session)}s`),
                  session.startedAt !== null &&
                    h.p
                      .attr("aria-label", "Typing speed in words per minute")
                      .attr("title", "Typing speed based on correct characters")
                      .children(`${wpm} WPM`),
                  accuracy !== null &&
                    h.p
                      .attr("title", "Typing accuracy")
                      .children(
                        `${accuracy}%`,
                        h.span.class("sr-only").children(" accuracy")
                      )
                ),
              h.p
                .class("sr-only")
                .attr("role", "status")
                .children(
                  accuracy === null
                    ? ""
                    : `Test complete. ${wpm} WPM. ${accuracy}% accuracy.`
                )
            )
        );
      return h.div.children(Header(h), practice);
    },
  })
  .pipe(
    Component.provide(
      Layer.merge(
        PracticeClock.layer,
        SaveSettings.layer.pipe(Layer.provide(SettingsStore.layer))
      )
    )
  );
