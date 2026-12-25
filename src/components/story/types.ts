import type { PageKit } from "@/lib/pagekit/schema";
import type { TraceEntry } from "@/lib/sarvam/client";

type Character = PageKit["characters"][number];

/** What every story step gets: the kit, its hero, the child's language (code and HTML lang) and a way on. */
export interface StepProps {
  kit: PageKit;
  host: Character;
  language: string;
  lang: string;
  childName: string;
  onTrace: (trace: TraceEntry[]) => void;
  onNext: () => void;
}
