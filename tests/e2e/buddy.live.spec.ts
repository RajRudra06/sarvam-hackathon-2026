import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { expect, test } from "@playwright/test";

/**
 * Live: one real chat with the voice buddy (Sarvam Voice Agents), as a child would have it.
 * Costs about a minute of Voice Agents (~₹3.50), so it runs only when asked:
 *   npx playwright test --project=live tests/e2e/buddy.live.spec.ts
 * Needs SARVAM_AGENT_* in .env and a committed agent version (docs/voice-buddy.md).
 *
 * The child: Meera, Marathi, with the crow page on her shelf. She picks "Quiz me". Chrome's fake
 * microphone stays quiet while the buddy greets her and asks, then "says" a 10 s Marathi retelling
 * of the crow story (thirsty, a pot, pebbles), which answers any question about it.
 */
const MEERA = { id: "meera", name: "Meera", avatar: "🦊", language: "mr-IN", age: 8 };
const QUIET_SECONDS = 11;

/** The retelling with silence in front, so the child answers after the buddy's first turn. */
function delayedAnswer(): string {
  const wav = readFileSync("tests/fixtures/retelling-mr.wav");
  let offset = 12;
  let fmt: Buffer | null = null;
  let data: Buffer | null = null;
  while (offset + 8 <= wav.length) {
    const id = wav.toString("ascii", offset, offset + 4);
    const size = wav.readUInt32LE(offset + 4);
    if (id === "fmt ") fmt = wav.subarray(offset + 8, offset + 8 + size);
    if (id === "data") data = wav.subarray(offset + 8, offset + 8 + size);
    offset += 8 + size + (size % 2);
  }
  if (!fmt || !data) throw new Error("retelling-mr.wav has no fmt or data chunk");
  const bytesPerSecond = fmt.readUInt32LE(8);
  const pcm = Buffer.concat([Buffer.alloc(bytesPerSecond * QUIET_SECONDS), data, Buffer.alloc(bytesPerSecond * 30)]);
  const header = Buffer.alloc(12);
  header.write("RIFF", 0, "ascii");
  header.writeUInt32LE(4 + 8 + fmt.length + 8 + pcm.length, 4);
  header.write("WAVE", 8, "ascii");
  const fmtHead = Buffer.alloc(8);
  fmtHead.write("fmt ", 0, "ascii");
  fmtHead.writeUInt32LE(fmt.length, 4);
  const dataHead = Buffer.alloc(8);
  dataHead.write("data", 0, "ascii");
  dataHead.writeUInt32LE(pcm.length, 4);
  mkdirSync("test-results", { recursive: true });
  const file = path.resolve("test-results/buddy-mic.wav");
  writeFileSync(file, Buffer.concat([header, fmtHead, fmt, dataHead, pcm]));
  return file;
}

test.use({
  launchOptions: {
    args: [
      "--use-fake-ui-for-media-stream",
      "--use-fake-device-for-media-stream",
      `--use-file-for-fake-audio-capture=${delayedAnswer()}%noloop`,
      "--autoplay-policy=no-user-gesture-required",
    ],
  },
});

/** Sarvam's socket messages from the last run, written even when an expect fails. */
const frames: string[] = [];
/** The buddy's voice as Sarvam sent it (raw 16-bit PCM), to check its sample rate by ear or by pitch. */
const voice: Buffer[] = [];
test.afterEach(() => {
  writeFileSync("test-results/buddy-live-frames.txt", frames.join("\n"));
  writeFileSync("test-results/buddy-voice.pcm", Buffer.concat(voice));
});

test("@live the voice buddy: a real quiz chat in Marathi about the crow story, answered out loud", async ({ page }) => {
  test.setTimeout(180_000);
  const errors: string[] = [];
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  // Sarvam's messages on the socket, without the audio, so a failed chat says why it ended.
  frames.length = 0;
  voice.length = 0;
  const t0 = Date.now();
  const audio = { "→": 0, "←": 0 };
  const note = (dir: "→" | "←", payload: string | Buffer) => {
    const at = `${((Date.now() - t0) / 1000).toFixed(1)}s`;
    if (typeof payload !== "string") return void frames.push(`${at} ${dir} [binary ${payload.length} bytes]`);
    try {
      const msg = JSON.parse(payload);
      if (dir === "←" && msg.audio_base64 && voice.length < 400) voice.push(Buffer.from(msg.audio_base64, "base64"));
      if (/audio/.test(msg.type ?? "")) {
        if (audio[dir]++ === 0) frames.push(`${at} ${dir} first ${msg.type}, fields: ${Object.keys(msg).join(", ")}; ${JSON.stringify(Object.fromEntries(Object.entries(msg).filter(([, v]) => typeof v !== "string" || v.length < 80)))}`);
        return;
      }
      const brief = { ...msg, ...(msg.agent_variables ? { agent_variables: Object.keys(msg.agent_variables) } : {}) };
      frames.push(`${at} ${dir} ${msg.type ?? "(no type)"} ${JSON.stringify(brief).slice(0, 300)}`);
    } catch {
      frames.push(`${at} ${dir} ${payload.slice(0, 200)}`);
    }
  };
  page.on("websocket", (ws) => {
    // The signed link carries its one-time call token in the path (/token/…) as well as the query: hide both.
    frames.push(`socket ${ws.url().replace(/(\/token\/)[^/?]+/gi, "$1…").replace(/([?&](sig|signature|token|key)[^=]*=)[^&]*/gi, "$1…").slice(0, 400)}`);
    ws.on("framesent", (f) => note("→", f.payload));
    ws.on("framereceived", (f) => note("←", f.payload));
    ws.on("close", () => frames.push(`${((Date.now() - t0) / 1000).toFixed(1)}s socket closed; audio messages sent ${audio["→"]}, received ${audio["←"]}`));
  });

  // Meera and her crow page, put straight into the phone's storage (no other Sarvam calls).
  await page.addInitScript((profile) => {
    localStorage.setItem("kahani-saathi:profiles", JSON.stringify([profile]));
    localStorage.setItem("kahani-saathi:active-profile", profile.id);
  }, MEERA);
  await page.goto("/read");
  await expect(page.locator("[data-ready]")).toBeAttached();
  const kit = JSON.parse(readFileSync("tests/fixtures/thirsty-crow.pagekit.hi.json", "utf8"));
  await page.evaluate(
    async ({ entry }) =>
      new Promise<void>((resolve, reject) => {
        const open = indexedDB.open("keyval-store");
        open.onupgradeneeded = () => open.result.createObjectStore("keyval");
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const tx = open.result.transaction("keyval", "readwrite");
          tx.objectStore("keyval").put([entry], "kahani-saathi:shelf");
          tx.oncomplete = () => resolve();
          tx.onerror = () => reject(tx.error);
        };
      }),
    {
      entry: {
        id: "live-crow",
        profileId: MEERA.id,
        createdAt: Date.now(),
        language: "hi-IN",
        bookLanguage: "en-IN",
        pages: ["The Thirsty Crow\n\nIt was a hot summer day. A crow had been flying for a long time, and he was very thirsty."],
        kit,
      },
    },
  );
  await page.reload();
  await expect(page.locator("[data-ready]")).toBeAttached();

  // From the buddy's card on home: it knows the story, and "Quiz me" starts the quiz chat at once.
  const card = page.getByTestId("buddy-card");
  await expect(card.getByTestId("buddy-knows")).toContainText(kit.title, { timeout: 15_000 });
  const started = Date.now();
  await card.getByRole("button", { name: /Quiz me/ }).click();
  const sheet = page.getByTestId("buddy");

  const lines = sheet.getByTestId("buddy-transcript").locator("li");
  // Sarvam writes a turn out only when it ends, and the child cuts into the buddy's long first
  // turn (greeting + question), so the first line is usually the buddy's reply to the child.
  await expect(lines.first()).toBeVisible({ timeout: 35_000 });
  const firstLineMs = Date.now() - started;

  // Wait for the child's answer to be heard, and for the buddy to reply to it.
  const whoSaid = async () =>
    lines.evaluateAll((items) => items.map((li) => (li.classList.contains("ml-8") ? "child" : "buddy")));
  await expect
    .poll(
      async () => {
        const who = await whoSaid();
        const child = who.indexOf("child");
        return child >= 0 && who.slice(child + 1).includes("buddy");
      },
      { timeout: 45_000, intervals: [1_000] },
    )
    .toBe(true);

  const transcript = await lines.evaluateAll((items) =>
    items.map((li) => ({ who: li.classList.contains("ml-8") ? "child" : "buddy", text: li.textContent?.replace(/^(Buddy|You):\s*/, "").trim() })),
  );
  await sheet.getByRole("button", { name: "Stop" }).click();
  await expect(sheet.getByText("That was fun! See you soon.")).toBeVisible({ timeout: 10_000 });
  const seconds = Math.round((Date.now() - started) / 1000);

  writeFileSync("test-results/buddy-live.json", JSON.stringify({ firstLineMs, seconds, transcript, errors }, null, 2));
  // The buddy speaks the child's home language: Marathi, in Devanagari.
  expect(transcript.filter((l) => l.who === "buddy").every((l) => /[\u0900-\u097F]/.test(l.text ?? ""))).toBe(true);
  await expect(sheet.getByTestId("chats-left")).toHaveText("Chats left today: 4");
});
