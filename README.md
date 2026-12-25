<p align="center">
  <img src="docs/images/banner.png" alt="Kahani Saathi: your child's story, retold at home in your language" width="100%">
</p>

<p align="center">
  <a href="https://kahani-saathi-liard.vercel.app"><b>▶ Try it live</b></a>
  &nbsp;·&nbsp;
  <a href="https://drive.google.com/file/d/1boKE9T9yCeT2zppzzfpWhdIj5R61MneJ/view?usp=sharing"><b>🎬 Watch the demo (1:22)</b></a>
  &nbsp;·&nbsp;
  Built on 6 Sarvam AI products
  &nbsp;·&nbsp;
  11 languages
  &nbsp;·&nbsp;
  Sarvam AI Year-End Hackathon 2026, Track 01: Read More Books
</p>

---

A child reads a page of a school book in English. At home, the family speaks Marathi. **Kahani Saathi** closes that gap.

A parent snaps the page. The story's own hero (here, the crow) explains it to the child **in the language spoken at home**, out loud, and plays with them. Then the child becomes the teacher: they tell the story back to Aai in their own words, and the app shows which parts they taught and what to ask about the rest. No red crosses.

## See it work

Real screens from the live app: an English page of *The Thirsty Crow*, for a Marathi-speaking 8-year-old. The [demo video](https://drive.google.com/file/d/1boKE9T9yCeT2zppzzfpWhdIj5R61MneJ/view?usp=sharing) (1:22, with sound) shows the same session end to end, recorded on the live app with real Sarvam calls.

<table>
  <tr>
    <td align="center" width="33%"><img src="docs/images/1-home.png" width="240"><br><b>1. Snap the page</b><br>Each child has a shelf; a new page starts with the camera</td>
    <td align="center" width="33%"><img src="docs/images/3-hero.png" width="240"><br><b>2. The hero appears</b><br>The crow says hello in Marathi, out loud, by itself</td>
    <td align="center" width="33%"><img src="docs/images/4-story.png" width="240"><br><b>3. The crow tells it</b><br>Each sentence lights up as Bulbul reads it</td>
  </tr>
  <tr>
    <td align="center"><img src="docs/images/5-play.png" width="240"><br><b>4. Play</b><br>Spot the mix-up, then a quiz with a second try, never a red cross</td>
    <td align="center"><img src="docs/images/6-recording.png" width="240"><br><b>5. The child teaches</b><br>They tell the story out loud, in their own words</td>
    <td align="center"><img src="docs/images/7-taught.png" width="240"><br><b>6. What they taught</b><br>Ticks for told parts, questions for Aai for the rest</td>
  </tr>
</table>

## How it works

| Step | What happens | Sarvam product | Time |
|---|---|---|---|
| 1. Scan | The photo of the page becomes text, in reading order | **Document AI** | ~2 s |
| 2. Check | "Is this the page?" A parent can fix a misread word | | |
| 3. Story kit | One call writes the whole session in the child's language: the hero's greeting and telling, what happened, new words, a mix-up and an easy/tricky quiz | **Sarvam 105B** | 3–7 s |
| 4. Listen | The hero reads it all aloud in a storytelling voice | **Bulbul** v4 | ~1 s |
| 4b. Word for word | On a switch: the book page itself, translated faithfully into the child's language and read aloud, with the original underneath for the parent | **Sarvam Translate** (Mayura when the script is unknown) | ~2 s |
| 5. Play | Spot the mix-up, then the quiz | | |
| 6. Teach it back | The child retells the story by voice | **Saaras** v4 | ~0.4 s |
| 7. What did they teach? | Each story event becomes a yes/no question about the child's words, all in one call | **Sarvam Prism** | ~0.2 s |

The times are from the live app. A full session (scan to checked retelling) makes 9 Sarvam calls, plus one translation if the child asks for the page word for word.

### Languages

- **The book:** English or any of 10 Indian languages (Hindi, Marathi, Bengali, Tamil, Telugu, Kannada, Malayalam, Gujarati, Punjabi, Odia).
- **The child:** the same 10 plus English, each with its own Bulbul voice.

The book and the child don't need to match. Tested live: English page → Marathi, Hindi page → Tamil, and a Marathi retelling of a Hindi page checked by Prism.

## What we learned building it

- **Story kits in 3 seconds, not 30.** Sarvam 105B reasons by default, and on this task the reasoning ate the whole budget (6,141 of 6,144 tokens). With `reasoning_effort: "none"`, a kit takes 3–7 s instead of 25–35 s.
- **Checking the model's language.** Without reasoning, the model sometimes slips into the page's language. Every kit is checked against a schema, and each field's script is checked against the child's language (Tamil fields must be in Tamil script). Problems go back to the model once, as a precise list.
- **Asking Prism the right question.** We tuned the wording on six hand-labelled retellings: full, half, wrong ending, unrelated, and Marathi and English retellings of a Hindi page. Asking about each event's *main point* got 22 of 24 right. Stricter wordings failed a child for skipping small details; looser ones credited events never told. One extra question, "is this even this story?", scores an unrelated answer 0.02 against 0.98 for a real retelling.
- **A real-browser bug the mocks missed.** Chrome labels recordings `audio/webm;codecs=opus`, and Saaras rejects any type with parameters. The app now sends the bare type, and an end-to-end test speaks a real Marathi recording into Chrome's microphone to keep it fixed.
- **Picking the translator by reading the output.** On the crow page, Mayura turned the crow into a pigeon (कबुतरा) in the last line, every time, and ran the paragraphs together; its colloquial mode left English words in. Sarvam-Translate, given the whole page at once, kept the crow and the paragraphs (though it made the crow a "she" in Marathi). So the app uses Sarvam-Translate, and Mayura only when the book's script is unknown, since only Mayura detects it. A live test checks for the pigeon.
- **Nothing stored on a server.** Pages and stories stay in the browser. The server only passes requests to Sarvam with the API key, which never reaches the browser.

## Tests

| Suite | What it checks | Result |
|---|---|---|
| Unit (135) | Sarvam mocked: retries, Document AI parsing, JSON repair, schema and script checks, every endpoint, recording, retelling checks | ✅ all pass |
| Live Sarvam | Real scans, kits in Marathi and Tamil, all 11 voices, spoken retellings in 3 languages, Prism on 4 retellings | ✅ all pass |
| End to end | Chrome, full flow, errors, voice teach-back with a fake microphone | ✅ all pass |
| Live end to end | The whole flow on the deployed site with real audio: scan → Marathi kit → voice → spoken retelling → Prism | ✅ 36 s |

<details>
<summary><b>Run it yourself</b></summary>

Needs Node.js 20+ and a [Sarvam API key](https://indus.sarvam.ai/key-management).

```bash
git clone https://github.com/RajRudra06/sarvam-hackathon-2026.git && cd sarvam-hackathon-2026
npm install && cp .env.example .env   # then put your key in .env as SARVAM_API_KEY
npm run dev                            # http://localhost:3000
```

Tests: `npm test` (free), `npm run test:e2e` (free), `npm run test:live` and `npm run test:e2e:live` (use credits).
</details>

<details>
<summary><b>Code map</b></summary>

```
src/app/api/        scan, page-kit, speak, transcribe, check-retelling
src/lib/sarvam/     Sarvam client (timeouts, retries, call trace), Document AI, 105B, Bulbul, Saaras, Prism
src/lib/pagekit/    story kit schema, prompt, repairs and language checks
src/lib/teachback/  the retelling check (Prism questions and cut-offs)
src/components/     the screens
tests/              unit, live and end-to-end tests
```
</details>

## Coming next

A hero you can talk to at any time, a voice that matches each character, a calmer one-step-per-screen design, and a short recap card for parents.
