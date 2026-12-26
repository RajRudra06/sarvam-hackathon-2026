import { readFileSync, writeFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { speakInVoice } from "@/lib/sarvam/voice-clone";
import { recordTiming } from "./timings";

/** One voice-cloning call (~₹0.2): the sample grown-up (a Hindi clip) reads a Marathi line. */
describe("Voice cloning reads in a grown-up's voice (live)", () => {
  it("the Hindi sample voice reads a Marathi line, as MP3", async () => {
    const clip = new Blob([readFileSync("public/voices/sample-grown-up.wav")], { type: "audio/wav" });
    const line = "एक कावळा खूप तहानलेला होता. त्याने मडक्यात एक एक खडा टाकला, आणि पाणी वर आलं.";
    const started = Date.now();
    const { audio, seconds } = await speakInVoice(line, "mr-IN", clip);
    recordTiming("Voice cloning: Marathi line in the sample voice", Date.now() - started, { characters: line.length, seconds });
    const mp3 = Buffer.from(audio, "base64");
    writeFileSync("test-results/clone-mr.mp3", mp3);
    // An MP3 starts with an ID3 tag or a frame sync (0xFFE…).
    expect(mp3.subarray(0, 3).toString("latin1") === "ID3" || (mp3[0] === 0xff && (mp3[1] & 0xe0) === 0xe0)).toBe(true);
    expect(mp3.length).toBeGreaterThan(10_000);
  });
});
