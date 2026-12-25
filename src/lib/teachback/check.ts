/**
 * Teach Aai, part 2: which story events did the child's retelling cover?
 *
 * One Prism call per retelling. The child's words are the `state`; each kit event is one yes/no
 * question about its main point; one extra question asks whether this is a retelling of this story
 * at all. Wording and cut-offs were chosen on 6 labelled retellings (Hindi, Marathi, English):
 * "main point" questions at 0.5 got 22 of 24 right; stricter wordings failed on missing details
 * ("one by one"), and looser ones credited events the child never told. Prism ignores yes/no
 * `criteria` once `instructions` are given, so none are sent.
 */
import { decide, yes, type PrismQuestion } from "@/lib/sarvam/prism";
import type { SarvamRequestOptions, TraceEntry } from "@/lib/sarvam/client";
import type { StoryEvent } from "@/lib/pagekit/schema";

/** An event counts as told at this yes-probability or above. */
export const TOLD_AT = 0.5;
/** Below this, the retelling is about something else (an off-topic answer scored 0.02, a half retelling 0.68). */
export const ON_TOPIC_AT = 0.25;
const GATE = "on_topic";

export type RetellingEvent = Pick<StoryEvent, "id" | "text" | "childText">;

export interface RetellingCheck {
  /** False when the child told a different story or something unrelated: no event is counted then. */
  onTopic: boolean;
  onTopicProbability: number;
  events: { id: string; probability: number; told: boolean }[];
  told: number;
  total: number;
}

export function retellingQuestions(events: RetellingEvent[]): Record<string, PrismQuestion> {
  const questions: Record<string, PrismQuestion> = {};
  for (const event of events) {
    questions[event.id] = {
      type: "noul",
      instructions: `Does the child's retelling include the main point of this story event? Different words, another language, or missing small details still count. Event: ${event.text} (${event.childText})`,
    };
  }
  questions[GATE] = {
    type: "noul",
    instructions: `Is this text a retelling of the following story, even a short or messy one, in any language? Story: ${events.map((e) => e.text).join(" ")}`,
  };
  return questions;
}

export async function checkRetelling(
  retelling: string,
  events: RetellingEvent[],
  options: Pick<SarvamRequestOptions, "fetchImpl" | "sleepImpl"> & { trace?: TraceEntry[] } = {},
): Promise<RetellingCheck> {
  if (events.some((e) => e.id === GATE)) throw new Error(`"${GATE}" can't be an event id.`);
  const answers = await decide(retelling, retellingQuestions(events), options);
  const onTopicProbability = yes(answers[GATE]);
  const onTopic = onTopicProbability >= ON_TOPIC_AT;
  const checked = events.map((event) => {
    const probability = yes(answers[event.id]);
    return { id: event.id, probability, told: onTopic && probability >= TOLD_AT };
  });
  return { onTopic, onTopicProbability, events: checked, told: checked.filter((e) => e.told).length, total: events.length };
}
