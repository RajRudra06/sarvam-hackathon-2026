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
| 5 | Hear it | Five ways: **tells the story**, **explains the page**, **word for word**, **repeat after me** (the child says each sentence back; Saaras checks it) and **a grown-up reads it** (in their own voice, cloned once with consent) |
| 6 | What happened → Play → Quiz → Teach | Shared by all modes, adapting to the mode chosen. The step bar is tappable: the child can go back to any step |

**Books.** A book keeps its pages, its hero and a running summary. The hero is each page's main character
by default; the parent can lock one character as the book's hero. Single pages without a book still work.

## Looks

- **Morning mode:** a sunrise palette (sky blue to peach, cream cards, the same lamp-yellow buttons, a sun
  instead of the moon). Follows the time of day; a toggle overrides it.
- **Landing page:** text that fits both families ("Reading, together"), a top nav, and a scroll story where
  the hero hops through each stage. Tapping a language plays the hero's hello in Bulbul's voice.

## Later (both built on 27–28 Dec)

- The hero calls the child: built as the **voice buddy** on Sarvam Voice Agents. It knows the child's shelf,
  and its card on home offers five ways to talk.
- Dictate writes down the child's retelling, with the story's names as its vocabulary (Saaras as the
  fallback), and a Token Factory vision model reads the page's picture.

## The judge's way in (decided 29 Dec, changed the same afternoon)

A judge comes with no book. The first try was a separate track (a made-up demo child, a ready shelf and a
10-item checklist); Rudra found it felt like a checkpoint dumped on the judge, and pulled them away from
the story, which is the product. So judges take **the same track as every family**, and the only thing
they lack, a book, comes from a small library of sample books: real published pages, and pages printed for
the app.

| # | Stage | What a judge does | What is new |
|---|---|---|---|
| 1 | Setup | The same 3 questions (name and animal, home language, age) | nothing: picking their own language is the point |
| 2 | Photo screen | "No book? Pick a sample page" beside the camera opens a sheet of sample books | the sheet |
| 3 | Reading | The page's real photos go through Document AI, then the check screen, like any photo | nothing |
| 4 | Book | A sample page goes straight into its book (made on first use), so page 2 carries on from page 1 | samples know their book |
| 5 | Next page | "Read the next page" offers that book's next sample page first | the suggestion |
| 6 | Buddy, grown-up's voice, language switch | As for every family; the buddy knows what the judge read | nothing |
| 7 | Behind the scenes | Every Sarvam call of the visit, with times, from the sidebar or the phone menu | for everyone |

**The library** has two groups. **Real books:** *लाल बरसाती* (The Red Raincoat, Hindi), by Kiran Kasturia,
illustrated by Zainab Tambawalla, translated by Arti Smit (Pratham Books on StoryWeaver, CC BY 4.0): six
printed pages in two parts of three, so Document AI reads real published pages with their pictures. Only one
was taken, since StoryWeaver asks for a login after one book. **Printed for Kahani Saathi:** 6 stories, 10
printed pages in 5 languages (4 scripts), each in a different world so the
scenes differ: *The Thirsty Crow* (English, 1 page with a drawing, a hot garden), *बंदर और मगरमच्छ* (Hindi,
2 pages, a river), *चतुर खरगोश* (Hindi, 1 page, a jungle well), *चिऊ आणि काऊ* (Marathi, 2 pages, a stormy
night), a little fish lost in the sea (Tamil, 2 pages, the first with a drawing) and a little star visiting
the earth (Bengali, 2 pages, the night sky). Old fables and folk tales retold for the app; the Tamil and
Bengali text by Sarvam 105B from an English draft, checked by translating it back.
