import { describe, expect, it } from "vitest";
import { speak } from "@/lib/sarvam/tts";
import { transcribe } from "@/lib/sarvam/stt";
import { recordTiming } from "./timings";

/** Bulbul says a child's retelling, Saaras writes it back down: a real round trip through both products. */
const RETELLINGS: [string, string, RegExp][] = [
  ["mr-IN", "कावळ्याला खूप तहान लागली होती. त्याने जगात खडे टाकले आणि पाणी वर आले.", /कावळ/],
  ["ta-IN", "சிங்கம் கிணற்றில் தன் நிழலைப் பார்த்து குதித்தது. முயல் எல்லா விலங்குகளையும் காப்பாற்றியது.", /சிங்க/],
  ["hi-IN", "कौए को बहुत प्यास लगी थी. उसने घड़े में कंकड़ डाले और पानी ऊपर आ गया.", /प्यास/], // Saaras may write कौए as कोए: one vowel mark, so check another word,
];

describe("Saaras writes down a spoken retelling (live)", () => {
  it.each(RETELLINGS)("%s", async (language, text, keyword) => {
    const wav = Buffer.from(await speak(text, language), "base64");
    const started = Date.now();
    const heard = await transcribe(new Blob([wav], { type: "audio/wav" }), language);
    recordTiming(`Saaras: retelling in ${language}`, Date.now() - started, { chars: heard.length });
    expect(heard).toMatch(keyword);
    expect(heard.length).toBeGreaterThan(text.length * 0.6);
  });
});

describe("Saaras accepts what browsers record (live)", () => {
  it("a recording labelled audio/webm;codecs=opus, as Chrome labels it", async () => {
    // Before the fix Saaras answered 400 "Invalid file type: audio/webm;codecs=opus" to every real recording.
    const wav = Buffer.from(await speak("कावळ्याला खूप तहान लागली होती.", "mr-IN"), "base64");
    const heard = await transcribe(new Blob([wav], { type: "audio/webm;codecs=opus" }), "mr-IN");
    expect(heard).toMatch(/कावळ/);
  });
});
