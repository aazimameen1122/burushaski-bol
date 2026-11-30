# Burushaski Bol

A voice-first web prototype for learning **Burushaski** — an endangered language isolate
spoken in Srinagar, Jammu & Kashmir, by a small community of a few hundred people.

Built for the **Scaler × Wispr Flow "India Runs on Voice" Hackathon, Round 2**
(theme: Inclusive Education). One core flow, end to end: **ask by voice → hear the answer
in a real elder's recorded voice → listen and repeat.**

## The idea

No speech technology today transcribes Burushaski — there is no ASR model for it, and the
language's last fluent generation in Srinagar is its elders. So this app does not pretend
to "understand" Burushaski. Instead:

- **You speak** in English, Urdu or Hindi (languages speech recognition does support).
- **Burushaski answers in the elder's own voice** — every word is a real recording from a
  community elder, trimmed to the exact moment the word is spoken.
- **Listen & Repeat** lets you record yourself and play your voice back-to-back with the
  elder's — honest self-comparison practice, with no fake scoring.

## What it does

1. **Voice ask** — one big mic button. Ask "What is the Burushaski word for house?", or
   just say "house", or say a Burushaski word. The matching entry is found across English
   meanings, Burushaski words, and Urdu/Kashmiri equivalents.
2. **Answer card** — the Burushaski word in Latin and Perso-Arabic script, IPA, part of
   speech, English meaning, Urdu and Kashmiri equivalents, and example sentences from both
   the Srinagar and Gilgit varieties — with the elder's pronunciation auto-played.
3. **Listen & Repeat** — Word of the Day practice: hear the elder, record yourself,
   compare both back to back.
4. **Browse** — all 62 verified dictionary entries, searchable.
5. **Oral archive** — four full elder recordings: the folktale *An Intelligent Old Man*,
   *Um Ba Khudaye*, and two folk songs.

## How to run

It is a fully static site — no build step, no backend, no API keys.

```bash
docker compose up
# open http://localhost:8080
```

Or without Docker:

```bash
cd burushaski-bol
python3 -m http.server 8000
# open http://localhost:8000
```

**Environment variables:** none. There are no API keys, secrets, or
environment variables to configure — the app runs entirely from the files
in this repo.

Or deploy the folder as-is to GitHub Pages (Settings → Pages → deploy from branch).
Voice input needs Chrome/Edge (Web Speech API) and, on some browsers, an HTTPS or
localhost origin — typing the question always works as a fallback.

## What was pre-existing

The dictionary data (`data.json`, 62 unique verified entries) and **all recordings** —
the 62 word pronunciations in `audio/words/` and the four oral recordings in
`audio/oral/` — come from the **Srinagar Burushaski Digital Archive** project, a
community documentation effort. They are reused here unchanged; this prototype only adds
the voice-first interface around them. Each entry's `play_start` / `play_end` marks the
trimmed segment of the elder's recording where the word is spoken.

## Tech

- Plain HTML, CSS and JavaScript — no framework, no dependencies.
- Web Speech API (`webkitSpeechRecognition`) for English (`en-IN`), Urdu (`ur-PK`) and
  Hindi (`hi-IN`) input.
- `MediaRecorder` for the learner's own practice recordings (kept in the browser, never
  uploaded).
- No API keys, no backend, no network calls beyond the site's own files.

## Honest limits

- Burushaski itself is **never** transcribed, translated by a model, or scored — no such
  technology exists for it. All Burushaski audio is genuine elder recordings.
- The dictionary holds 62 verified entries; a word outside the archive honestly says so
  rather than inventing an answer.
- Speech recognition quality depends on the browser and the speaker's accent; the typed
  fallback is always available.
