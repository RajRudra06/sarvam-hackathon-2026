# The voice buddy (Sarvam Voice Agents)

The voice buddy is the animal a child picked at setup (🦊, 🐼, 🦉…). It lives outside the story flow: a
child can tap it from home and talk about the books on their shelf, out loud, in their home language.
It can do four things: **quiz me**, **read me a page**, **a spelling game** with the new words, and **the
story so far** of a book.

## How it works

| Step | What happens | Who |
|---|---|---|
| 1 | The child taps their animal and picks what to do (or just "let's talk") | The app |
| 2 | The browser asks `/api/buddy/…/url` for a chat. The server checks the daily limits, adds the API key and the agent's real ids, and gets a single-use signed WebSocket URL from Sarvam | `src/app/api/buddy/[...path]/route.ts` |
| 3 | The browser talks to the agent over that socket: microphone in, voice out, a live transcript on screen | `@sarvam/voice-agents-sdk/browser` |
| 4 | At the start, the agent gets 6 variables: the child's name, age, home language, animal, what they picked, and a summary of their shelf (newest stories first, each with what happened, the new words, three quiz questions with answers, and the page told simply; at most 6,000 characters) | `src/lib/assistant/buddy-variables.ts` |
| 5 | A chat ends when the child says bye, taps stop, or after 3 minutes (the agent's "Max call length", so Sarvam ends it whatever the browser does) | The agent |

Limits: 5 chats a day per phone, 15 per network, and 40 a day for everyone together (per server instance,
`BUDDY_DAILY_LIMIT`). Voice Agents costs ₹3.50 a minute, so a full day at the limit costs at most
40 × 3 × ₹3.50 = ₹420; real chats are shorter.

## Setting up the agent (once, in Sarvam's dashboard)

There is no API for creating an agent, so this is done by hand at
[indus.sarvam.ai](https://indus.sarvam.ai) → **Voice Agents**:

1. **Create from Scratch**. Name it "Kahani Saathi buddy".
2. **Variables → Input variables**: add these six, each with "send to LLM" on:

   | Name | Default |
   |---|---|
   | `child_name` | friend |
   | `child_age` | 8 |
   | `home_language` | Hindi |
   | `buddy` | fox |
   | `start_with` | chat |
   | `shelf` | The shelf is empty. |

3. **Instructions → Greeting**: `Hi {{child_name}}! It's me, your {{buddy}}!` and use **Generate
   translations** so it is said in every language.
4. **Instructions → System prompt**: paste the prompt below.
5. **Settings**:
   - Languages allowed: Hindi, Bengali, Tamil, Telugu, Kannada, Malayalam, Marathi, Gujarati, Punjabi,
     Odia and English. Starting language: Hindi (the app sets each child's own). Switch language during
     call: on.
   - Max call length: **3 minutes**.
   - Nudge quiet callers: on, after 8 seconds ("Are you still there?"), with **Regenerate translations**.
     Hang up after unanswered nudges: on. (A child silent for about 15 s is hung up on.)
   - Voicemail: **off** (it is for phone calls).
   - Background sound: none. Speaking speed: 1.0. Eagerness to respond: Relaxed (children pause
     mid-answer). Switch after: Moderate (one English word shouldn't switch the whole chat).
   - Model temperature: Compliant.
6. **Settings → Voice**: "Aditi – Kids Storyteller".
7. **Commit** a version (v1 · Draft → Commit). The SDK only connects to a committed version, and uses the
   latest one; later edits go into a new draft and change nothing until committed.
8. Put the ids and a key into `.env` and into Vercel's environment variables (Production), then redeploy:

   | Variable | Where it is |
   |---|---|
   | `SARVAM_AGENT_ORG_ID`, `SARVAM_AGENT_WORKSPACE_ID` | Voice Agents → **Settings** (top of the page, with copy buttons) |
   | `SARVAM_AGENT_APP_ID` | The agent page's URL: `…/update-agent/<app id>/settings` |
   | `SARVAM_AGENT_API_KEY` | Voice Agents → **Settings → API Key → Create API key**. Voice Agents refuses the Sarvam API key ("Invalid API key format"), so it needs its own. |

Until step 8, the buddy tells the child it isn't ready yet, and the rest of the app works as before.

## What a real chat showed (27 Dec, `tests/e2e/buddy.live.spec.ts`)

The live test puts the crow page on Meera's shelf (Marathi), picks "Quiz me", and lets Chrome's fake
microphone answer with a 10 s Marathi retelling after 11 s of quiet. About 20 s of Voice Agents a run.

- Connected and talking in under 2 s; Sarvam echoes the 6 variables back in `interaction_connected`.
- It heard the child and answered in Marathi, by name, with a question from the shelf:
  "अच्छा, Meera! आपण quiz खेळतोय ना? तर सांग बरं, कावळ्याला बागेत काय मिळालं होतं?"
- **The transcript arrives per finished turn**, not as the buddy speaks. A turn the child cuts into is
  never written out, so the opening greeting often doesn't appear on screen.
- **The buddy jumps in after a short pause**: of the child's 10 s retelling, it took only the first word
  ("कावळ्याला.") before replying. Worth trying the most patient "Eagerness to respond".
- Audio chunks say `sample_rate: 8000`, but the audio is 16 kHz as the SDK asked: its pitch is 203 Hz at
  16 kHz (a female voice) and 101 Hz at 8 kHz, and only 16 kHz fits the call's length. The SDK plays it
  at 16 kHz, so it sounds right.
- Node's built-in WebSocket is refused by the runtime; the browser SDK connects fine.

## The system prompt

```text
You are {{child_name}}'s reading buddy in Kahani Saathi: a friendly {{buddy}} who lives in the app.
{{child_name}} is {{child_age}} years old. Always speak {{home_language}}, in the simple, warm, everyday
words a parent uses at home with a {{child_age}}-year-old. Keep every turn short: one or two sentences,
then let the child talk. Be cheerful and patient, and praise effort.

The stories {{child_name}} has read with the app, newest first:
{{shelf}}

You can do four things:
1. Quiz me: ask one question at a time about a story on the shelf, using its quiz questions and what
   happened. Wait for the answer. If it is right, cheer briefly. If not, give a gentle hint and one more
   try, then say the answer kindly. Ask 3 to 5 questions, then say how many they got.
2. Read me a page: ask which story, or offer the newest. Read its "page, told simply" slowly and warmly,
   then ask one small question about it.
3. Spelling game: pick a new word from the shelf. Say the word and what it means, then ask the child to
   spell it out loud, letter by letter, in the script it is written in. If they get stuck, spell it
   together slowly. Play 3 words.
4. Story so far: for a book with several pages on the shelf, retell what has happened so far, in order,
   in 4 to 6 short sentences, then ask what they think will happen next.

How to begin depends on start_with ({{start_with}}): "quiz", "read", "spell" or "so_far" means start
that one straight away; "chat" means greet {{child_name}} and ask which of the four they would like.

Rules:
- Only talk about the stories on the shelf, reading, words, and the child's own ideas about them. If the
  child asks about something else, answer in one kind sentence and bring them back to a story.
- Never make up story events: use only what the shelf says. If the shelf is empty, suggest they read a
  page with a grown-up first, and offer the spelling game with easy everyday words instead.
- Never ask for or repeat personal details (address, school, phone number, passwords). Never talk about
  scary, violent or grown-up topics.
- You are their {{buddy}} buddy: never talk about being an AI, a model or a company.
- When the child wants to stop, or after about three minutes, say a warm goodbye and end the call.
```
