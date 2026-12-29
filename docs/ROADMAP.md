# Roadmap: the second build (26–29 Dec)

Decided on 26 Dec after a full tour of the live app (every screen, real Sarvam calls). This file says what
changes and why; the code and tests say how.

## Who it is for

Two families, one app:

| Family | Book | Parent | What they need |
|---|---|---|---|
| English-medium | English school books | Speaks Marathi, Tamil… at home, may not read English | The story in the home language, and questions to ask in it |
| State-board / rural | Books in Marathi, Tamil, Odia… | May not read English at all | The whole app readable in their language, not just the story |

So there are three languages, each chosen by a different moment:

| Language | Who sets it | Where |
|---|---|---|
| App language (buttons, labels, parent screens) | Parent, at setup | Parent area; defaults to the home language |
| Hero's language (what the child hears) | Parent, per child | Child's profile |
| Book language | Detected or picked per book | Book / snap screen |

**The parent drives, the child plays.** Setup, checking the scanned text, books and settings are parent
screens; the story screens are big and voice-first for the child. Parent-only actions (edit or delete a
child, backup, settings) sit behind a press-and-hold gate.

**No login.** Children and stories stay on the phone (no sign-up for judges; a child's data never leaves
the device). A backup file moves them to another phone.

## The session, stage by stage

| # | Stage | What changes |
|---|---|---|
| 1 | Snap | After the photo: "Is this from a book?" Pick a book, add one (title, page number), or "Just this page" |
| 2 | Check | Unchanged (parent fixes any misread word) |
| 3 | Kit | 105B also gets the book so far (a running summary), so page 7 builds on pages 1–6. Each character has a gender; a page with no character gets a kid-friendly guide with a name |
| 4 | Meet | The hero greets the child in a voice matching the character (female or male Bulbul voice per language; female when unknown) |
| 5 | Hear it | Four ways: **tells the story**, **explains the page**, **word for word**, **repeat after me** (the child says each sentence back; Saaras checks it) |
| 6 | What happened → Play → Quiz → Teach | Shared by all modes, adapting to the mode chosen. The step bar is tappable: the child can go back to any step |

**Books.** A book keeps its pages, its hero and a running summary. The hero is each page's main character
by default; the parent can lock one character as the book's hero. Single pages without a book still work.

## Looks

- **Morning mode:** a sunrise palette (sky blue to peach, cream cards, the same lamp-yellow buttons, a sun
  instead of the moon). Follows the time of day; a toggle overrides it.
- **Landing page:** text that fits both families ("Reading, together"), a top nav, and a scroll story where
  the hero hops through each stage. Tapping a language plays the hero's hello in Bulbul's voice.

## Later

- The hero calls the child (Sarvam Voice Agents), after a spike to check it runs in the browser.
- Dictate for the retelling (character names as keyterms); the page's picture read by a Token Factory
  vision model.

## The judge's tour (decided 29 Dec)

A judge comes with no book, no child and a few minutes, and should still try every feature live. So the
app gets a one-tap way in, real pages to snap, and a list of everything to try.

| # | Stage | What happens | Live Sarvam calls |
|---|---|---|---|
| 1 | Landing | "Try a sample story" opens the app as a made-up demo child (labelled "Demo"), skipping setup | none |
| 2 | Ready shelf | The demo child already has a 2-page book with page 1 read, and one finished story, so the buddy knows them from the start | none (made once by 105B and saved) |
| 3 | Photo screen | "No book at hand? Try a sample page": page 2 of the demo book (Hindi), "The Clever Rabbit" (Hindi) and "The Thirsty Crow" with a drawing (English). Shown to every family, not only judges | Document AI reads it; Gemma on Token Factory describes a drawing; 105B writes the kit |
| 4 | Try everything | A card on the demo child's home lists each feature with the product behind it and a "Try it" button, and ticks what has been tried: a sample page, the four ways to hear it, the mix-up, the quiz, teaching it back, the buddy's five choices, page 2 into the book, a grown-up's voice, switching language, and every call in "How it works" | each feature's own |

Setup stays as it is for real families. The demo child's stories are made up, and the grown-up's voice is
the Bulbul sample, so no real person's voice or data is used.
