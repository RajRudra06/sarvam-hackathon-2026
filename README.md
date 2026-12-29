<p align="center">
  <img src="docs/images/banner.png" alt="Kahani Saathi: your child's story, retold at home in your language" width="100%">
</p>

<p align="center">
  <a href="https://kahani-saathi-liard.vercel.app"><b>▶ Try it live</b></a>
  &nbsp;·&nbsp;
  <a href="https://drive.google.com/file/d/1bpDH4Ru8UfsSKDvmPnVkN85yRPZ1I9sq/view?usp=sharing"><b>🎬 Watch the demo (1:50)</b></a>
  &nbsp;·&nbsp;
  Built on 10 Sarvam AI products
  &nbsp;·&nbsp;
  11 languages
  &nbsp;·&nbsp;
  Sarvam AI Year-End Hackathon 2026, Track 01: Read More Books
</p>

---

A child brings home a story in English. At home, the family speaks Marathi. **Kahani Saathi** closes that gap.

A parent snaps the page. The story's own hero (here, the crow) tells it to the child **in the language spoken at home**, out loud, in a voice that fits the hero, and plays with them. Then the child becomes the teacher: they tell the story back to Aai in their own words, and the app shows which parts they taught and what to ask about the rest. No red crosses.

Everything around the story speaks the family's language too, in 11 languages. Pages from one book stay together, the hero remembers what happened before, and the child's own animal is always there to talk to, out loud, about everything on their shelf.

## Try it with no book

Open the [live app](https://kahani-saathi-liard.vercel.app/read), answer the three setup questions (your child's name, the language spoken at home, their age), tap **Snap a page**, then **No book? Pick a sample page**. Every sample is a real photo that goes through the same live pipeline as a family's own: Document AI reads it, the check screen shows the words, and Sarvam 105B writes the story in the home language you picked. A part of a longer book goes into its own book, and "Read the next page" offers the next part, so you see the story carry on.

| Group | Book | Language | Parts | Its world |
|---|---|---|---|---|
| Real books | *लाल बरसाती* (The Red Raincoat) by Kiran Kasturia, illustrated by Zainab Tambawalla, translated by Arti Smit ([Pratham Books, StoryWeaver](https://storyweaver.org.in/en/stories/370-laal-barsaati), CC BY 4.0) | Hindi | 2 (three printed pages each) | rain that won't come |
| Printed for Kahani Saathi | *The Thirsty Crow* | English | 1, with a drawing | a hot garden |
| | *बंदर और मगरमच्छ* (The Monkey and the Crocodile) | Hindi | 2 | a river |
| | *चिऊ आणि काऊ* (Chiu and Kau, the Marathi folk tale) | Marathi | 2 | a stormy night |
| | *மீனு என்ற சிறிய மீன்* (Meenu the Little Fish) | Tamil | 2, the first with a drawing | under the sea |
| | *ছোট্ট তারা* (The Little Star) | Bengali | 2 | the night sky |
| | *चतुर खरगोश* (The Clever Rabbit) | Hindi | 1 | a jungle well |

The printed stories are old fables and folk tales retold for the app; the Tamil and Bengali text is by Sarvam 105B from English drafts, translated back to check it. `scripts/make-sample-pages.mjs` prints them. Everything after that is the app as any family uses it: the buddy knows the stories you read, and **Behind the scenes** (in the sidebar, or the menu on a phone) lists every Sarvam call of your visit with its time.

<p align="center"><img src="docs/images/21-sample-books.png" alt="The sample books sheet: a real book, The Red Raincoat in Hindi, credited and CC BY 4.0, then six stories printed for the app in English, Hindi, Marathi, Tamil and Bengali" width="560"></p>

## See it work

Real screens from the app: an English page of *The Thirsty Crow*, for a Marathi-speaking 8-year-old (the last row, added on 28 Dec, tells it in Hindi). The [demo video](https://drive.google.com/file/d/1bpDH4Ru8UfsSKDvmPnVkN85yRPZ1I9sq/view?usp=sharing) (1:50, narrated) is one live run on a phone against the live site, with real Sarvam calls, ending in a live Voice Agents chat. The child's voice in it is made with Bulbul, and the grown-up voice is the app's labelled sample voice.

<table>
  <tr>
    <td align="center" width="33%"><img src="docs/images/1-home.png" width="240"><br><b>1. Snap the page</b><br>A new page starts with the camera; the child's voice buddy waits just below</td>
    <td align="center" width="33%"><img src="docs/images/3-hero.png" width="240"><br><b>2. The hero appears</b><br>The crow says hello in Marathi, out loud, by itself</td>
    <td align="center" width="33%"><img src="docs/images/4-story.png" width="240"><br><b>3. The crow tells it</b><br>Each sentence lights up as Bulbul reads it</td>
  </tr>
  <tr>
    <td align="center"><img src="docs/images/5-play.png" width="240"><br><b>4. Play</b><br>Spot the mix-up, then a quiz with a second try, never a red cross</td>
    <td align="center"><img src="docs/images/6-recording.png" width="240"><br><b>5. The child teaches</b><br>They tell the story out loud, in their own words</td>
    <td align="center"><img src="docs/images/7-taught.png" width="240"><br><b>6. What they taught</b><br>Ticks for told parts, questions for Aai for the rest</td>
  </tr>
  <tr>
    <td align="center"><img src="docs/images/8-explains.png" width="240"><br><b>Five ways to hear it</b><br>Here the crow explains the page and answers a curious child's questions</td>
    <td align="center"><img src="docs/images/9-book.png" width="240"><br><b>Books</b><br>Pages stay together; a grown-up can pick who tells the book</td>
    <td align="center"><img src="docs/images/10-tamil-morning.png" width="240"><br><b>The app in your language</b><br>Every button in Tamil (or any of 11), under the morning sky</td>
  </tr>
  <tr>
    <td align="center"><img src="docs/images/11-who.png" width="240"><br><b>Who will you teach?</b><br>The family, or the hero itself</td>
    <td align="center"><img src="docs/images/12-crow-asks.png" width="240"><br><b>Teaching the crow</b><br>It thanks the child, then asks about the parts left out</td>
    <td align="center"><img src="docs/images/13-note.png" width="240"><br><b>A note for Aai</b><br>On the shelf: what was taught, and questions for dinner</td>
  </tr>
  <tr>
    <td align="center"><img src="docs/images/14-story-map.png" width="240"><br><b>A map before the first story</b><br>The five steps, and the one button that moves you on</td>
    <td align="center"><img src="docs/images/15-next-step.png" width="240"><br><b>Always the next step</b><br>"Step 2/5: Story", "Next: Play", and the button stays on screen</td>
    <td align="center"><img src="docs/images/16-wait-hint.png" width="240"><br><b>It speaks up when you wait</b><br>After 8 quiet seconds, in the story's language</td>
  </tr>
  <tr>
    <td align="center"><img src="docs/images/17-scene-crow.png" width="240"><br><b>Every card, drawn from its story</b><br>"I dropped the pebbles into the pot", and they drop in</td>
    <td align="center"><img src="docs/images/18-scene-storm.png" width="240"><br><b>A stormy night stays stormy</b><br>Rain, lightning and fireflies for a scared rabbit, in Marathi</td>
    <td align="center"><img src="docs/images/19-scene-sea.png" width="240"><br><b>Under the sea</b><br>Meena the fish asks the old turtle for help, in Tamil</td>
  </tr>
</table>

## How it works

| Step | What happens | Sarvam product | Time |
|---|---|---|---|
| 1. Scan | The photo of the page becomes text, in reading order. At the same moment, a vision model says what the page's picture shows | **Document AI**, **Token Factory** (Gemma 4) | ~2 s (picture ~4 s, alongside) |
| 2. Check | "Is this the page?" A parent can fix a misread word, or what the picture shows | | |
| 3. Story kit | One call writes the whole session in the child's language: the hero's greeting and telling, what the page means, answers to a child's questions, what happened, new words, a mix-up and an easy/tricky quiz, and for each story card, the scene to draw and the hero's own line. For a page from a book, it also gets the story so far. With a picture, the hero points at what's drawn ("can you see me on the pot?") | **Sarvam 105B** | 3–7 s |
| 4. Hear it, five ways | **Tells** the story, one moving scene card at a time; **explains** what the page means and answers the child's own questions; **word for word**, the book page translated faithfully, with the original underneath for the parent; **repeat after me**, sentence by sentence, with Saaras checking each one; or **Aai reads the page** in a grown-up's own voice, recorded once (in the grown-ups' area or right from the story) | **Bulbul** v4 (a female or male voice to match the hero), **Sarvam Translate**, **Saaras**, **Content Studio** (instant voice cloning) | ~1–3 s |
| 5. Play | Spot the mix-up, then the quiz | | |
| 6. Teach it back | The child retells the story by voice, to the family or to the hero (which "can't remember" its own story). Dictate writes it down, given the story's names as vocabulary; Aai reads the clean text, with the exact words one tap away. If Dictate is down, Saaras takes over | **Dictate** | ~1.4 s |
| 7. What did they teach? | Each story event becomes a yes/no question about the child's words, all in one call. Prism checks the exact words Dictate heard, before its clean-up, so tidying can never earn credit. Missed parts become questions: for Aai, or asked aloud by the hero, with a note left on the shelf | **Sarvam Prism** | ~0.2 s |

The times are from the live app. A full session (scan to checked retelling) makes 10 Sarvam calls, plus one translation if the child asks for the page word for word.

<img src="docs/images/20-buddy-card.png" width="220" align="right" alt="The voice buddy's card on home: a panda, its bubble asking to quiz the child on The Thirsty Crow, the three stories it knows, and a button for each thing it does">

**Outside the story: the voice buddy.** On home, right under "Which page did you read today?", a card shows the child's own animal (the 🦊 or 🐼 they picked at setup), alive. Its bubble writes out what it could do from what it really knows of their shelf: "I remember all 3 of your stories!", "Shall I quiz you on The Thirsty Crow?", a new word to spell, a book's story so far. Under it are the stories it knows, and a button for each thing it does: just talk, quiz me, read me a page, spelling game, the story so far. One tap starts that chat, out loud, in the child's home language; tapping the animal opens the same five choices. It runs on **Sarvam Voice Agents**: the browser SDK talks to Sarvam directly, and the app's server only hands it a signed link. Chats are capped at 3 minutes and 5 a day per phone. Setup and full prompt: [docs/voice-buddy.md](docs/voice-buddy.md).

## Every card, drawn from its story

A young reader hears the story one card at a time. Each card is a small moving scene of that moment, made for this story. It is not picked from a few stock pictures:

- **105B describes, the app draws.** In the same story-kit call, Sarvam 105B writes each moment's scene: where it is (25 places, from a forest or a village well to under the sea), the time and the weather, the mood, who is in it and what they are doing, and the things it is about, as emoji with a motion (pebbles *drop*, grapes *sway*). The app draws that live, in the browser, with no image model, so it adds no extra call and no wait.
- **It moves.** The sun turns, clouds drift, rain slants and splashes, a storm flashes and strikes, snow drifts, trees bend in the wind, the sea rolls, and fireflies wander. The hero flies, hops or droops with Noto's animated stickers, with a 💤 or 💭 when it sleeps or thinks. The light follows the mood: a dark edge when tense, a glow for magic. A card off screen stops moving, and with reduced motion nothing moves at all.
- **The hero says "I".** Each card is the hero's own line ("I dropped the pebbles into the pot, one by one"), as in the full telling. The idea came from twok211, another entrant, during the Day 4 swap.
- **Code keeps it right.** The hero is in every card. Things stay put while the story stays in one place, so the pebbles fall into the pot from the card before. A ⛈️ becomes the storm, not an object, and a fish lives under the water, not on the waves. An unreadable scene is dropped, never the kit. A kit made before scenes existed reads each scene from its card's sentence ("thirsty" makes it hot), so old shelves get pictures too.
- **The hello, too.** The hero says hello alone, big, where their story starts (a stormy forest at night, under the sea), with nothing from the story given away.
- **An older reader** hears the whole telling at once. One scene above the text moves on through the story's moments as the hero's voice does.
- **And the recap.** At the end, the grown-ups' "what happened" list shows each part beside a small copy of its card's scene, so it looks like the story the child just read. These thumbnails draw lighter rain, and each storm flashes on its own beat, so a list of them never flashes at once.

## Made for a first try

We handed the app to a parent who had never seen it, and explained nothing. She set it up, snapped a page and heard the story, up to the quiz. The features worked; the flow didn't. On her phone, long screens pushed **Next** out of sight, and she couldn't tell which step she was on. So, on 28 Dec:

- **The main button never leaves the screen.** On every story step, in setup and on the scan, the yellow button is pinned to the bottom, on phones and on laptops (at 1366×768 the story card hid it too).
- **Where am I, what's next.** Above the step pills, in plain words: "Step 2/5: Story" and "Next: Play", then "Step 5/5: Teach" and "The last step". On a phone they get the whole width, under the buttons.
- **It speaks up when a family waits.** After 8 quiet seconds the yellow button glows, and a voice says "Tap the yellow button to go on" in the story's language (11 clips, recorded once with Bulbul, so no credits). Never over another voice or an open mic, and never when a question is waiting for an answer.
- **A story map first.** Before a family's first story: the five steps and what happens in each. A grown-up can open it again any time.
- **A menu on phones.** The laptop's sidebar (new page, the shelf and books, children, the sky, grown-ups, About, the hero's language) is one tap away on a phone too, from a menu button in the top bar. Before, those were spread over home, the top bar and the grown-ups' area.
- **No two animals move in step.** Copies of one animated sticker play in step, so the child's fox in the sidebar, by the greeting and in the buddy did the same loop at the same moment. Now only the buddy plays Noto's animation; the others are its still drawing. Each one breathes from its own point in the breath and, at random gaps, does a move of its own (a hop, a head tilt, a peek), scaled to its size. The shelf's heroes wake up when you point at their story.

## Languages

- **The book:** English or any of 10 Indian languages (Hindi, Marathi, Bengali, Tamil, Telugu, Kannada, Malayalam, Gujarati, Punjabi, Odia).
- **The child:** the same 10 plus English, each with its own Bulbul voice.
- **The app itself:** every button, hint and message in the same 11 languages, picked by the parent at setup.

The book and the child don't need to match, and the story's language can change mid-story without losing its place. Tested live: English page → Marathi, Hindi page → Tamil, and a Marathi retelling of a Hindi page checked by Prism.

## For parents

- **No sign-up.** Children, stories and books stay on the phone; a backup file moves them to a new one.
- **Depth that grows with age.** Younger children hear the story one picture card at a time, each read aloud as it comes. From 9, a child usually reads alone: the story comes whole, opens on "explains the page", and offers the tricky quiz first.
- **A grown-ups' area** behind a two-second hold: add, change or remove a child, the app's language, who tells a book, a grown-up's voice, the story map, a morning or night sky, and starting over from scratch.

## What we learned building it

- **One parent found what 41 passing tests missed.** Every end-to-end test passed, and a first-time parent still got lost: the tests clicked buttons a person couldn't see, because the test browser scrolls to them by itself. New tests check that the main button is on screen, scrolled to the top, on a phone and on a 1366×768 laptop.
- **Story kits in 3 seconds, not 30.** Sarvam 105B reasons by default, and on this task the reasoning ate the whole budget (6,141 of 6,144 tokens). With `reasoning_effort: "none"`, a kit takes 3–7 s instead of 25–35 s.
- **Checking the model's language.** Without reasoning, the model sometimes slips into the page's language. Every kit is checked against a schema, and each field's script against the child's language (Tamil fields must be in Tamil script). Problems go back to the model once, as a precise list.
- **Asking Prism the right question.** Tuned on six hand-labelled retellings: full, half, wrong ending, unrelated, and Marathi and English retellings of a Hindi page. Asking about each event's *main point* got 22 of 24 right; stricter wordings failed a child for skipping details, looser ones credited events never told. One extra question, "is this even this story?", scores an unrelated answer 0.02 against 0.98 for a real retelling.
- **A real-browser bug the mocks missed.** Chrome labels recordings `audio/webm;codecs=opus`, and Saaras rejects any type with parameters. The app sends the bare type, and an end-to-end test speaks a real Marathi recording into Chrome's microphone to keep it fixed.
- **Picking the translator by reading the output.** On the crow page, Mayura turned the crow into a pigeon (कबुतरा) in the last line, every time. Sarvam-Translate, given the whole page at once, kept the crow and the paragraphs. So the app uses Sarvam-Translate, and Mayura only when the book's script is unknown. A live test checks for the pigeon.
- **Choosing voices by measuring them.** Bulbul's speaker names don't say whether a voice is a woman's or a man's, and the hero should sound like the hero. We measured every voice's pitch (YIN): female voices sit at 202–350 Hz, male ones at 95–140 Hz, so each language gets one of each, and a live test checks all 22.
- **Translating the app's own words.** Sarvam Translate translated our `{name}` placeholder too (every child became `{नाम}`), so names now travel as `##1##` markers. Each string is translated back to English to catch drift, Hindi and Marathi were fixed by hand, and Sarvam 105B rewrites strings that come back wrong. One habit: "hero" became "heroine" in 8 languages, so a glossary sends those back and a test fails if one returns.
- **A parent's voice, kept at home.** Content Studio's instant voice cloning (`POST /voices/clone`) reads the page in a grown-up's voice. They record 10–15 s once, with consent; the phone keeps it and sends it inline with each reading, so no copy of a family's voice stays on a server (and the 50-voice limit per organisation never bites). Live, a Hindi clip read a Marathi line in 2.6 s, and Saaras heard it back word for word.
- **A voice buddy without a key in the browser.** The Voice Agents SDK makes one HTTP call for a single-use signed WebSocket URL before it talks to Sarvam directly, so a small route adds the key and swaps in the real agent ids. The key can only ever open this one agent. The browser tests run a whole chat through the real SDK against a faked socket, without spending credits.
- **Free voices where they can be.** The landing page's hellos and the "tap the yellow button" hints were recorded once with Bulbul, so visitors and waiting families cost no credits.
- **Nothing stored on a server.** Pages and stories stay in the browser. The server only passes requests to Sarvam with the API key, which never reaches the browser.

## Tests

| Suite | What it checks | Result |
|---|---|---|
| Unit (419) | Sarvam mocked: the sample library (a photo on disk for every part, the real book credited with its licence, each read in its own language), every scene (800 place × time × weather combinations drawn twice, the same each time, and lighter thumbnails), reading a scene from 105B's words or a card's sentence, the voice buddy (shelf summary, signed-URL proxy, daily limits, what its card says, an animal's moves never repeating, smaller animals moving less), retries, Document AI parsing (its own picture descriptions kept out of the page's words), JSON repair, schema and script checks, every endpoint, recording, Dictate and its Saaras fallback, picture questions, the grown-up's voice, retelling checks, books and backup, every translated string (placeholders, script, no "heroine"), readable colours in both skies, when the wait hint may play | ✅ all pass |
| Live Sarvam (46) | Real scans, kits in Marathi and Tamil (with a scene and a first-person line on every card), a book's second page, all 22 voices with their pitch, spoken retellings in 3 languages, Dictate, Gemma 4 with and without a picture, a cloned voice reading Marathi, Prism on 4 retellings, translation | ✅ all pass |
| End to end (59) | Chrome on a production build: full flow, the sample books (a Tamil sample read straight into its own book, a real book's three photos read together with its next part offered, behind the scenes from the phone menu), scene cards (the hero's hello in their story's world, 105B's scenes, a kit made before scenes, an older reader's scene following the voice, the same scenes in the grown-ups' recap), five ways to hear, the voice buddy against a faked Sarvam socket (its card and its five choices, one tap into a quiz, the corner button only on a phone), the shelf button scrolling to the shelf, the phone menu, a grown-up recording their voice through a fake microphone, books, the app in Marathi and Hindi, grown-ups' area, backup, both skies, errors, voice teach-back with Dictate up and down, and the first-try fixes: the button on screen on a phone and a laptop, the photo screen, the hero's greeting and the story card's words in one view at four phone and laptop sizes, the step line, the spoken hint, the story map, and the link preview | ✅ all pass |
| Live end to end | The whole flow on the deployed site with real audio: scan → Marathi kit → voice → spoken retelling → Prism | ✅ 36 s |
| Live voice buddy | A real Voice Agents chat: Meera (Marathi) picks "Quiz me", answers out loud through a fake microphone, and the buddy replies in Marathi with a question from her shelf | ✅ 14 s |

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
src/app/api/        scan, picture, page-kit, speak, speak-as (a grown-up's voice), transcribe, dictate, check-retelling, translate, buddy
src/lib/sarvam/     Sarvam client (timeouts, retries, call trace), Document AI, Token Factory (vision), 105B, Bulbul, voice cloning (Content Studio), Saaras, Dictate, Prism, Translate
src/lib/pagekit/    story kit schema, prompt, repairs and language checks
src/lib/scene/      a card's scene: what 105B may say, reading it, light and colour for each time and weather
src/components/scene/  drawing it: sky, 25 places, weather, characters and things, effects, mood
src/lib/teachback/  the retelling check (Prism questions and cut-offs)
src/lib/client/     on the phone: profiles, shelf, books, backup, settings, the sky, the wait hint, the story map
src/lib/i18n/       the app's words: English, 10 translations, hand fixes, glossary
src/components/     the screens (app/, story/, landing/, ui/)
scripts/            translate-ui.mjs (the app's words), record-hellos.mjs and record-hints.mjs (voices recorded once), make-sample-voice.mjs
tests/              unit, live and end-to-end tests
```
</details>

## Coming next

- **More real books in the sample library:** Tamil, Marathi and Bengali picture books from StoryWeaver's openly licensed shelf, beside the Hindi one.
- **The smallest phones:** on a 640 px tall screen the story card's words still sit just under the yellow button and need a short scroll.
