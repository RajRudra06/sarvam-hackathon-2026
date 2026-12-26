import { describe, expect, it } from "vitest";
import { speak, VOICES } from "@/lib/sarvam/tts";
import { medianPitch } from "./pitch";
import { recordTiming } from "./timings";

const HELLO: Record<string, string> = {
  "hi-IN": "नमस्ते दोस्त! चलो कहानी पढ़ें।",
  "en-IN": "Hello friend! Let's read the story.",
  "mr-IN": "नमस्कार मित्रा! चल गोष्ट वाचूया.",
  "ta-IN": "வணக்கம் நண்பா! கதை படிக்கலாம்.",
  "te-IN": "నమస్కారం మిత్రమా! కథ చదువుదాం.",
  "kn-IN": "ನಮಸ್ಕಾರ ಗೆಳೆಯ! ಕಥೆ ಓದೋಣ.",
  "bn-IN": "নমস্কার বন্ধু! চলো গল্প পড়ি।",
  "gu-IN": "નમસ્તે દોસ્ત! ચાલો વાર્તા વાંચીએ.",
  "pa-IN": "ਸਤ ਸ੍ਰੀ ਅਕਾਲ ਦੋਸਤ! ਆਓ ਕਹਾਣੀ ਪੜ੍ਹੀਏ।",
  "od-IN": "ନମସ୍କାର ବନ୍ଧୁ! ଚାଲ ଗପ ପଢ଼ିବା।",
  "ml-IN": "നമസ്കാരം കൂട്ടുകാരാ! നമുക്ക് കഥ വായിക്കാം.",
};

describe("Bulbul host voices (live)", () => {
  it("has a greeting for every voiced language", () => {
    expect(Object.keys(HELLO).sort()).toEqual(Object.keys(VOICES).sort());
  });

  // Each language's female voice must sound female and its male voice male, measured by pitch
  // (female voices measured 216–359 Hz on 26 Dec, male 105–151 Hz). Names lie; pitch doesn't.
  const cases = Object.keys(VOICES).flatMap((language) => (["female", "male"] as const).map((gender) => [language, gender] as const));
  it.each(cases)("speaks %s in its %s voice", async (language, gender) => {
    const started = Date.now();
    const audio = await speak(HELLO[language], language, { gender });
    const voice = VOICES[language][gender];
    const bytes = Buffer.from(audio, "base64");
    const hz = medianPitch(bytes);
    recordTiming(`Bulbul: ${gender} greeting in ${language} (${voice.speaker}, ${Math.round(hz)} Hz)`, Date.now() - started, {});
    expect(bytes.subarray(0, 4).toString("ascii")).toBe("RIFF"); // a WAV file
    expect(bytes.length).toBeGreaterThan(10_000); // real speech, not an empty clip
    if (gender === "female") expect(hz).toBeGreaterThan(175);
    else expect(hz).toBeLessThan(165);
  });
});
