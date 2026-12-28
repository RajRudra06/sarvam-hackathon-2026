/**
 * The page kit: everything one reading session needs, made once per page set by Sarvam 105B.
 *
 * Language rule: `events[].text` and `events[].askBack` are short English (used for checking answers, and
 * shown to an English-reading parent); everything the child or the parent at home sees or hears is in
 * the child's (home) language, including `events[].askBackHome`.
 */
import { z } from "zod";
import { SceneSchema } from "@/lib/scene/spec";

export const CharacterSchema = z.object({
  name: z.string().min(1),
  emoji: z.string().min(1).max(16),
  /** One short line: who they are in the story. */
  role: z.string().min(1),
  /** Picks the host's voice: male for a male character, otherwise the female voice. Old kits have none. */
  gender: z.enum(["female", "male", "unknown"]).optional(),
  /** A friendly guide animal the kit adds when nothing on the page can host it (a page of facts with no one in it). */
  guide: z.boolean().optional(),
});

export const EventSchema = z.object({
  id: z.string().min(1),
  /** Short English sentence, e.g. "The crow dropped pebbles into the pitcher." */
  text: z.string().min(3),
  /** The same event in the child's language, for display. */
  childText: z.string().min(1),
  emoji: z.string().min(1).max(16),
  /** English question the parent can ask about this event, e.g. "What did the crow put in the pot?" */
  askBack: z.string().min(3),
  /**
   * The same question in the home language, for a parent who can't read English (the point of the app).
   * Optional only so kits saved before 26 Dec still load; new kits must have it (language-check.ts).
   */
  askBackHome: z.string().min(3).optional(),
  /**
   * The hero's own line for this card, in the first person, in the child's language ("I was so thirsty…"),
   * so the hero tells the cards as "I" the way they tell the whole story. Kits before 28 Dec have none
   * and show `childText`.
   */
  says: z.string().min(1).optional(),
  /** What this moment looks like, drawn by the app (src/components/scene/). Kits before 28 Dec have none. */
  scene: SceneSchema.optional(),
});

export const HardWordSchema = z.object({
  word: z.string().min(1),
  /** Simple meaning in the child's language. */
  meaning: z.string().min(1),
});

export const QuizQuestionSchema = z.object({
  id: z.string().min(1),
  /** "picture": answered by looking at the page's picture (only when Token Factory saw one). */
  kind: z.enum(["what", "who", "why", "order", "truefalse", "word", "picture"]),
  level: z.enum(["easy", "tricky"]),
  /** In the child's language. */
  question: z.string().min(3),
  options: z.array(z.string().min(1)).min(2).max(4),
  /** Index of the right option. */
  answer: z.number().int().min(0),
});

export const PageKitSchema = z
  .object({
    title: z.string().min(1),
    characters: z.array(CharacterSchema).min(1).max(6),
    /** Name of the character who hosts the session; must be one of `characters`. */
    host: z.string().min(1),
    events: z.array(EventSchema).min(2).max(8),
    hardWords: z.array(HardWordSchema).max(10),
    /** The host greets the child, in character, in the child's language. */
    greeting: z.string().min(3),
    /** The host tells the page simply, as a story, in the first person, in the child's language ("tells it" mode). */
    explanation: z.string().min(10),
    /** The host explains what the page means and why things happen, simply ("explains" mode). Old kits have none. */
    meaning: z.string().min(10).optional(),
    /** Two or three questions a curious child might ask the host about this page, with the host's answers from the page (child's language). */
    wonder: z.array(z.object({ q: z.string().min(3), a: z.string().min(5) })).max(4).optional(),
    /** The host retells one detail wrongly on purpose, for "spot the mix-up". */
    mixUp: z.object({
      line: z.string().min(3),
      wrongDetail: z.string().min(1),
      correctDetail: z.string().min(1),
    }),
    quiz: z.array(QuizQuestionSchema).min(3).max(8),
    /** A teaser that makes the child want to read the next page, in the child's language. */
    nextHook: z.string().min(3),
  })
  .superRefine((kit, ctx) => {
    if (!kit.characters.some((c) => c.name === kit.host)) {
      ctx.addIssue({ code: "custom", path: ["host"], message: `host "${kit.host}" must be one of the characters' names` });
    }
    const ids = kit.events.map((e) => e.id);
    if (new Set(ids).size !== ids.length) {
      ctx.addIssue({ code: "custom", path: ["events"], message: "event ids must be unique" });
    }
    kit.quiz.forEach((q, i) => {
      if (q.answer >= q.options.length) {
        ctx.addIssue({ code: "custom", path: ["quiz", i, "answer"], message: `answer ${q.answer} points past the ${q.options.length} options` });
      }
    });
  });

export type PageKit = z.infer<typeof PageKitSchema>;
export type StoryEvent = z.infer<typeof EventSchema>;

/** What a story card says: the hero's own first-person line where the kit has one. */
export const cardLine = (e: StoryEvent): string => e.says ?? e.childText;
export type QuizQuestion = z.infer<typeof QuizQuestionSchema>;
