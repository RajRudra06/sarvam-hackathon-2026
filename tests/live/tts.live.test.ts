import { describe, expect, it } from "vitest";
import { HOST_VOICES, speak } from "@/lib/sarvam/tts";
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
    expect(Object.keys(HELLO).sort()).toEqual(Object.keys(HOST_VOICES).sort());
  });

  it.each(Object.keys(HOST_VOICES))("speaks %s with its host voice", async (language) => {
    const started = Date.now();
    const audio = await speak(HELLO[language], language);
    recordTiming(`Bulbul: greeting in ${language} (${HOST_VOICES[language]})`, Date.now() - started, {});
    const bytes = Buffer.from(audio, "base64");
    expect(bytes.subarray(0, 4).toString("ascii")).toBe("RIFF"); // a WAV file
    expect(bytes.length).toBeGreaterThan(10_000); // real speech, not an empty clip
  });
});
