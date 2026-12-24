# Project: Sarvam AI Year-End Hackathon 2026 entry

The hackathon runs 25–30 Dec 2026. **All work should be done by the evening of 29 Dec (~19:00 IST).** The code must call Sarvam AI products and live in this public repo.

## Git commits (follow exactly)

- **Commit as the repo owner** (RajRudra06), using the git identity already configured. **Never add a `Co-Authored-By: Claude` trailer or a "Generated with Claude Code" line** to commits or PRs.
- **Commit only at meaningful checkpoints, then push to `main` right away.** A checkpoint is one of:
  - a feature, or a core part of one, now works
  - an architecture or planning decision has been written down
  - an important bug or issue has been fixed
  - a new Sarvam product has been wired in and works
- **No trivial commits.** Bundle small tweaks, few-line changes and README touch-ups into the next real checkpoint. The only exception is a small change that matters on its own, such as a fix that unblocks everything.
- **Commit every day from 25 to 29 Dec:** at least 1, ideally 2–5 meaningful commits a day. Daily commits count toward the leaderboard streak and the GitHub contribution graph.
- Commit messages say what changed and why, in the imperative. Example: "Add Saaras speech-to-text for voice notes".

## Secrets

- The API key lives in `.env` as `SARVAM_API_KEY`. `.env` is gitignored. Never commit it, print it or paste it anywhere.
- `.env.example` is the committed template that lists the variable names with no values. Keep it in sync whenever a new variable is added.
