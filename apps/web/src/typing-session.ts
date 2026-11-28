import { Schema } from "effect";

export const timedDurations = [15, 30, 60, 120] as const;
export const PracticeModeSchema = Schema.TaggedUnion({
  Timed: { seconds: Schema.Literals(timedDurations) },
  Passage: {},
});
export type PracticeMode = typeof PracticeModeSchema.Type;
export const defaultMode: PracticeMode = { _tag: "Timed", seconds: 30 };

export const nextTimedMode = (mode: PracticeMode): PracticeMode => {
  if (mode._tag === "Passage") {
    return defaultMode;
  }
  const index = timedDurations.indexOf(mode.seconds);
  return {
    _tag: "Timed",
    seconds: timedDurations[(index + 1) % timedDurations.length] ?? 30,
  };
};

export const TypingSessionSchema = Schema.Struct({
  mode: PracticeModeSchema,
  prompt: Schema.String,
  typed: Schema.String,
  cursor: Schema.Number,
  startedAt: Schema.NullOr(Schema.Number),
  elapsed: Schema.Number,
  finished: Schema.Boolean,
});
export type TypingSession = typeof TypingSessionSchema.Type;

const passage =
  "the quiet morning opens slowly as sunlight spills across the room and the city begins to wake beyond the window. you rest your hands on the keyboard, take a steady breath, and let each word arrive at its own pace. somewhere outside, a bicycle rolls past the bakery while a warm breeze carries the scent of fresh bread through the open door. there is no need to rush the next sentence; find a comfortable rhythm, keep your shoulders loose, and let accuracy lead the way. with every small movement, the distance between thought and action grows a little shorter, until the keys feel familiar and the words flow like water over smooth stones. follow that feeling through the afternoon, past the rustle of leaves and the soft return of rain, and carry it with you into whatever comes next.";

export const createSession = (
  mode: PracticeMode = defaultMode
): TypingSession => ({
  mode,
  prompt: passage,
  typed: "",
  cursor: 0,
  startedAt: null,
  elapsed: 0,
  finished: false,
});

export const advanceSession = (
  session: TypingSession,
  now: number
): TypingSession => {
  if (session.startedAt === null || session.finished) {
    return session;
  }
  const elapsed = Math.max(session.elapsed, now - session.startedAt);
  if (session.mode._tag === "Timed") {
    const limit = session.mode.seconds * 1000;
    return {
      ...session,
      elapsed: Math.min(elapsed, limit),
      finished: elapsed >= limit,
    };
  }
  return { ...session, elapsed };
};

export const updateTyping = (
  session: TypingSession,
  input: {
    readonly value: string;
    readonly cursor: number;
    readonly now: number;
  }
): TypingSession => {
  const current = advanceSession(session, input.now);
  if (current.finished) {
    return current;
  }
  const normalized = input.value.replaceAll(/[\r\n]/gu, " ");
  const typed =
    current.mode._tag === "Passage"
      ? normalized.slice(0, current.prompt.length)
      : normalized;
  let { prompt } = current;
  if (current.mode._tag === "Timed") {
    while (prompt.length < typed.length + passage.length) {
      prompt += ` ${passage}`;
    }
  }
  return {
    ...current,
    prompt,
    typed,
    cursor: Math.max(0, Math.min(input.cursor, typed.length)),
    startedAt: current.startedAt ?? (typed.length > 0 ? input.now : null),
    finished: current.mode._tag === "Passage" && typed.length === prompt.length,
  };
};

export const remainingSeconds = (session: TypingSession): number | null =>
  session.mode._tag === "Timed"
    ? Math.ceil(
        Math.max(0, session.mode.seconds * 1000 - session.elapsed) / 1000
      )
    : null;

export const calculateWpm = (session: TypingSession): number => {
  if (session.elapsed <= 0) {
    return 0;
  }
  let correctCharacters = 0;
  for (let index = 0; index < session.typed.length; index += 1) {
    if (session.typed[index] === session.prompt[index]) {
      correctCharacters += 1;
    }
  }
  return Math.round((correctCharacters * 12_000) / session.elapsed);
};

export const calculateAccuracy = (session: TypingSession): number => {
  if (session.typed.length === 0) {
    return 0;
  }
  let correctCharacters = 0;
  for (let index = 0; index < session.typed.length; index += 1) {
    if (session.typed[index] === session.prompt[index]) {
      correctCharacters += 1;
    }
  }
  return Math.round((correctCharacters / session.typed.length) * 100);
};
