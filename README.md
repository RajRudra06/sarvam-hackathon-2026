# Kahani Saathi

**Your child's story, retold at home in your language.**

Kahani Saathi is a reading companion for Indian children. A child reads a page of any book, in English or an Indian language. A parent snaps a photo of it. The story's own hero then explains the page to the child **in the language spoken at home**, out loud, and plays a quiz and a "spot the mix-up" game with them. Then the child becomes the teacher: they tell the story to a grown-up in their own words, and the app shows which parts they taught and what to ask about the rest.

Built for the Sarvam AI Year-End Hackathon 2026, Track 01: Read More Books.

## How it works

| Step | What happens | Sarvam product |
|---|---|---|
| 1. Pick a page | Take a photo (up to 4 pages), tap a sample page, or type the text | — |
| 2. Scan | The photo is turned into text, keeping the reading order | **Document AI** (Sarvam Vision) |
| 3. Check | "Is this your page?" A parent can fix any misread word before anything else runs | — |
| 4. Story kit | One call writes everything the session needs, in the child's language: the hero's greeting and explanation, what happened, new words, a funny mix-up and an easy/tricky quiz | **Sarvam 105B** |
| 5. Listen | The hero reads it all aloud in a storytelling voice | **Bulbul** (v4 Flash) |
| 6. Play | Spot the mix-up, then the quiz, with instant feedback | — |
| 7. Teach it back | The child tells the story to a grown-up in their own words, by voice or typing. The recording is sent in 25-second pieces | **Saaras** (v4, speech to text) |
| 8. What did they teach? | Each story event becomes a yes/no question about the child's words, plus one "is this even this story?" check, all in one call. Told parts get a tick; missed parts become questions the grown-up can ask | **Sarvam Prism** |

A **Behind the scenes** panel lists every Sarvam call the session made and how long it took.

**Example:** an English page of *The Thirsty Crow*, for a Marathi-speaking 8-year-old. Document AI reads the page in about 2 s. Sarvam 105B writes the kit in about 3 s, with the crow (कावळा) telling the story in the first person in Marathi. Bulbul then speaks it in about 1 s. When the child retells it in Marathi, Saaras writes it down in about 0.4 s and Prism checks the 4 events in about 0.2 s.

### Languages

- **Book:** English and 10 Indian languages (Hindi, Bengali, Tamil, Telugu, Kannada, Malayalam, Marathi, Gujarati, Punjabi, Odia), or "another Indian language" for Document AI to detect.
- **Child:** the same 10 Indian languages plus English, each with its own Bulbul voice.

Tested live: English page → Marathi kit, Hindi page → Tamil kit, a spoken greeting in all 11 voices, spoken retellings in Marathi, Tamil and Hindi, and a Marathi retelling of a Hindi page checked by Prism.

### Checking a retelling

The wording of Prism's questions was chosen on six hand-labelled retellings (full, half, a different ending, unrelated, and Marathi and English retellings of a Hindi page). Asking about each event's *main point* got 22 of 24 calls right at a 0.5 cut-off. Stricter wordings marked a child wrong for leaving out small details ("one by one"), and looser ones credited events the child never told. One extra question, "is this a retelling of this story?", catches unrelated answers: an off-topic sentence scored 0.02 against 0.98 for a real retelling.

### Design notes

- **Fast story kits.** Sarvam 105B reasons by default, and on this task the reasoning used the whole token budget (6,141 of 6,144 tokens). With `reasoning_effort: "none"`, a kit takes 3–7 s instead of 25–35 s.
- **Checked output.** Without reasoning, the model sometimes drifts into the page's language. Every kit is validated against a schema, and each field's script is checked against the child's language (for example, Tamil fields must be in Tamil script). Any problem goes back to the model once, as a precise list. Small structural slips, such as the quiz answer always being in the same position, are fixed in code.
- **Nothing stored on a server.** Pages and kits stay in the browser. The server only passes requests to Sarvam with the API key, which never reaches the browser.

## Setup

You need **Node.js 20 or later** and a **Sarvam API key** ([get one here](https://indus.sarvam.ai/key-management)).

```bash
git clone https://github.com/RajRudra06/sarvam-hackathon-2026.git
cd sarvam-hackathon-2026
npm install
cp .env.example .env
```

Open `.env` and set your key:

```
SARVAM_API_KEY=your-key-here
```

Start the app:

```bash
npm run dev
```

Then open http://localhost:3000, choose the child's language, and tap a sample page.

To run a production build instead: `npm run build`, then `npm start`.

## Tests

| Command | What it runs | Cost |
|---|---|---|
| `npm test` | Unit tests with Sarvam mocked: client retries, Document AI parsing, JSON repair, schema and language checks, endpoints, scan polling, speech to text, retelling checks | Free |
| `npm run typecheck` | TypeScript check | Free |
| `npm run test:e2e` | End-to-end tests in Chrome with recorded API replies: the full flow, errors, settings, voice, teaching it back through Chrome's fake microphone | Free |
| `npm run test:live` | Live Sarvam tests: real scans, real story kits in Marathi and Tamil, all 11 voices, spoken retellings, retelling checks | Uses credits |
| `npm run test:e2e:live` | The full flow in Chrome against the real APIs | Uses credits |

The end-to-end tests use the Chrome installed on your machine.

## Project layout

```
src/
  app/                  page and API routes: /api/scan, /api/scan/[jobId], /api/page-kit, /api/speak,
                        /api/transcribe, /api/check-retelling
  components/           the screens: page input, text check, story kit, quiz, listen buttons, teach it back
  lib/sarvam/           Sarvam client (timeouts, retries, call trace), Document AI, 105B chat, Bulbul,
                        Saaras, Prism
  lib/teachback/        the retelling check (Prism questions and cut-offs)
  lib/pagekit/          story kit schema, prompt, builder, repairs and language checks
  lib/client/           browser-side calls, recorder, settings, sample pages
public/samples/         two sample pages (our own text)
tests/                  unit, live and end-to-end tests
```

## Coming next

The host's fixed lines and buttons in the child's language, "say the page" for parents who can't type an Indian script, read-aloud checking, a funny retelling, a summary card, saving sessions in the browser, and a parent recap.
