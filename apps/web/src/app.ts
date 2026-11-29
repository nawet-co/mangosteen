import { Command, Component, Mount, Subscription, UiSchema } from "@effect/ui";
import { Dialog } from "@effect/ui-kit/Dialog";
import { Html, HtmlCommand } from "@effect/ui/html";
import { Button } from "ds/components/button";
import { Input } from "ds/components/input";
import { Effect, Layer, Schema, Stream } from "effect";

import { Header } from "./header.ts";
import { Icon } from "./icons/icon.ts";
import { PracticeClock, practiceNow } from "./practice-clock.ts";
import { SettingsStore } from "./settings-store.ts";
import { AppSettingsSchema } from "./settings.ts";
import { ThemeSchema, themes } from "./themes.ts";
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
const typingErrorClass =
  "bg-typing-error-surface text-typing-error underline underline-offset-[0.2em]";
const iconButtonClass =
  "size-11 text-muted-foreground hover:text-typing-correct aria-pressed:bg-muted aria-pressed:text-typing-correct dark:hover:bg-muted";

const TypingInput = Html.ref("Mangosteen.typing", "textarea");
const FocusTyping = Mount.make("FocusTyping", {}, (node: HTMLTextAreaElement) =>
  Effect.sync(() => node.focus({ preventScroll: true }))
);
const ApplyTheme = Mount.make(
  "ApplyTheme",
  { args: { theme: ThemeSchema } },
  (node: HTMLElement, _args, changes) =>
    Stream.runForEach(changes, ({ theme }) =>
      Effect.sync(() => {
        const document = node.ownerDocument;
        const root = document.documentElement;
        root.dataset.theme = theme;
        root.classList.toggle(
          "dark",
          themes.some(({ id, tone }) => id === theme && tone === "Dark")
        );
        const background = document.defaultView
          ?.getComputedStyle(root)
          .getPropertyValue("--background")
          .trim();
        if (background) {
          document
            .querySelector('meta[name="theme-color"]')
            ?.setAttribute("content", background);
        }
      })
    )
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
  ChangedTheme: { theme: ThemeSchema },
  ChangedThemePicker: { open: Schema.Boolean },
  SearchedThemes: { query: Schema.String },
  CycledMode: {},
  Ticked: { now: Schema.Number, startedAt: Schema.Number },
});

const themeOption = (
  h: Html.H<typeof Message.Type>,
  { id, label }: (typeof themes)[number],
  selected: boolean
) =>
  h.button
    .key(id)
    .attrs({ type: "button", "aria-pressed": String(selected) })
    .class(
      "grid w-full grid-cols-[minmax(6.25rem,1fr)_minmax(0,2.5fr)] items-center gap-2 rounded-xl p-1.5 text-left text-sm hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:gap-4"
    )
    .on("click", Message.ChangedTheme({ theme: id }))
    .children(
      h.span
        .class("flex min-w-0 items-center gap-1 ps-1 font-medium")
        .children(
          h.span
            .class(
              "size-1.5 shrink-0 rounded-full bg-typing-stats",
              !selected && "invisible"
            )
            .attr("aria-hidden", "true"),
          h.span.class("truncate").children(label)
        ),
      h.span
        .attrs({ "data-theme": id, "aria-hidden": "true" })
        .class(
          "block rounded-lg border border-foreground/15 bg-background px-2 py-2 text-sm text-muted-foreground sm:px-3"
        )
        .children(
          h.span.class("text-typing-correct").children("the qu"),
          h.span.class(typingErrorClass).children("u"),
          h.span.class("text-typing-correct").children("et"),
          h.span.class(
            "inline-block h-[1em] w-px bg-[var(--typing-caret-color)] align-[-0.15em]"
          ),
          " morning opens slowly."
        )
    );

const themePicker = (
  h: Html.H<typeof Message.Type>,
  theme: typeof ThemeSchema.Type,
  open: boolean,
  query: string
) => {
  const search = query.trim().toLowerCase();
  const matches = themes.filter(({ label, tone }) =>
    `${label} ${tone}`.toLowerCase().includes(search)
  );

  return Dialog(h, {
    key: "theme-picker",
    props: { open },
    onEmit: (event) =>
      event._tag === "Settled"
        ? undefined
        : Message.ChangedThemePicker({ open: event._tag === "RequestedOpen" }),
    view: (dialog) =>
      h.div.children(
        dialog
          .trigger(
            Button(h, {
              className: iconButtonClass,
              size: "icon-lg",
              variant: "ghost",
            }).attrs({ "aria-label": "Themes", title: "Themes" })
          )
          .children(
            h.span
              .class(
                "size-5 rounded-full border border-current bg-linear-to-br from-background from-50% to-typing-stats to-50%"
              )
              .attr("aria-hidden", "true")
          ),
        dialog.portal(h.dialog)?.children(
          dialog.backdrop(h.div.class("fixed inset-0 bg-overlay")),
          dialog
            .viewport(h.div.class("fixed inset-0 grid place-items-center p-4"))
            .children(
              dialog
                .popup(
                  h.div
                    .class(
                      "flex max-h-[min(34rem,calc(100dvh-2rem))] w-full max-w-lg cursor-default flex-col overflow-hidden rounded-2xl border border-border bg-background text-foreground shadow-xl"
                    )
                    .on("click", () => {
                      // Leave focus within the dialog when its fields are clicked.
                    })
                )
                .children(
                  h.div
                    .class("grid shrink-0 gap-2 border-b border-border p-3")
                    .children(
                      h.div
                        .class("flex items-center justify-between ps-1")
                        .children(
                          dialog
                            .title(h.h2.class("text-base font-semibold"))
                            .children("Themes"),
                          dialog.close(
                            Button(h, {
                              className: "text-lg text-muted-foreground",
                              size: "icon-sm",
                              variant: "ghost",
                            })
                              .attrs({
                                "aria-label": "Close themes",
                                title: "Close",
                              })
                              .children("×")
                          )
                        ),
                      dialog.initialFocus(
                        Input(h, {
                          props: { value: query },
                          onUpdate: ({ value }) =>
                            Message.SearchedThemes({ query: value }),
                        }).attrs({
                          type: "search",
                          "aria-label": "Search themes",
                          placeholder: "Search themes",
                          autocomplete: "off",
                        })
                      )
                    ),
                  h.div
                    .class(
                      "grid min-h-0 gap-1 overflow-y-auto overscroll-contain p-3"
                    )
                    .children(
                      matches.length === 0
                        ? h.p
                            .class("p-2 text-sm text-muted-foreground")
                            .attr("role", "status")
                            .children("No matching themes")
                        : matches.map((preset) =>
                            themeOption(h, preset, preset.id === theme)
                          )
                    )
                )
            )
        )
      ),
  });
};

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
    themePickerOpen: Schema.Boolean,
    themeQuery: Schema.String,
  }),
  message: Message,
})
  .make({
    init: ($) => ({
      session: createSession($.props.settings.mode),
      settings: $.props.settings,
      themePickerOpen: false,
      themeQuery: "",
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
      ChangedTheme: ($, { theme }) => {
        if ($.model.settings.theme === theme) {
          return $.evolve({});
        }
        const settings = { ...$.model.settings, theme };
        return $.evolve({ settings }).run(SaveSettings.make({ settings }));
      },
      ChangedThemePicker: ($, { open }) =>
        $.evolve({ themePickerOpen: open, themeQuery: "" }),
      SearchedThemes: ($, { query }) => $.evolve({ themeQuery: query }),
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
    view: (h, { session, settings, themePickerOpen, themeQuery }) => {
      const wpm = calculateWpm(session);
      const accuracy = session.finished ? calculateAccuracy(session) : null;

      const practice = h.main
        .class("grid min-h-svh cursor-text grid-cols-1 place-items-center p-8")
        .onMount(
          ApplyTheme({ theme: settings.theme }).pipe(
            Mount.map(() => Component.noop)
          )
        )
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
                                : typingErrorClass)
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
                  "absolute top-full left-1/2 mt-4 flex w-max -translate-x-1/2 gap-2"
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
                    .children(Icon(h, { name: "cursor-text" })),
                  themePicker(h, settings.theme, themePickerOpen, themeQuery)
                ),
              h.div
                .class(
                  "absolute bottom-full left-1/2 mb-6 flex -translate-x-1/2 gap-6 whitespace-nowrap text-[clamp(1.5rem,4vw,2rem)] font-semibold text-typing-stats tabular-nums"
                )
                .children(
                  session.mode._tag === "Timed" &&
                    Button(h, {
                      className:
                        "h-auto px-2 py-0 text-[length:inherit] font-semibold text-typing-stats tabular-nums",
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
