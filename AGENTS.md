# AGENTS.md — Dev Game FR Renderer

Instructions for any AI agent (or developer) working on this repository. Follow them for every change.

## Project

`dev-game-fr-renderer` renders the intro video of the **Dev Game FR** YouTube channel: a 3D scene
(a room and a full-body character) is drawn frame by frame in headless Chromium, then encoded to an
mp4 with ffmpeg. The code runs on **GitHub Actions**.

- `src/timeline.js` — the video as a pure function of time (`computeFrame(t)`); no THREE, no DOM.
- `src/framing.js`, `src/render-plan.js`, `src/static-path.js`, `src/screen.js` — small pure helpers.
- `src/episode.js` + `episodes/<id>.json` — an episode as data (hook, chapters, narration, code steps with the output they promise: `stdout`, `error`, or `infinite` for a loop that never ends; `stdin` for the answers typed at `input()` prompts, shown in `stdout` as a terminal would, which may then precede an `error`).
- `src/episode-timeline.js` — the whole episode as a pure function of time: 3D intro, then the code scene (typing, run, output).
- `src/python-highlight.js` — Python syntax colouring that works on half-typed code.
- `src/code-edit.js` — the keystrokes that turn one program into the next. `src/episode-id.js` — cleans a typed episode id.
- `src/narration.js`, `src/code-speech.js` — inline code in narration (between backticks) and how it is read aloud.
- `src/voice.js`, `src/speech.js`, `src/azure-tts.js`, `src/retime.js`, `src/wav.js` — narration jobs and voice providers (Azure, Piper), SSML with
  English programming terms, re-timing the episode on the real audio length, WAV I/O.
- `src/sfx.js`, `src/audio-events.js`, `src/mix.js` — synthesised sound effects, which sound plays when (derived from the
  timeline), and the ffmpeg mix (voice + effects, normalised to about -16 LUFS).
- `src/scene.js` — builds the room and character; THREE and the canvas factory are injected.
- `src/main.js` + `public/index.html` — browser entry point exposing `window.renderAt(t)` (`?episode=<id>` for a full episode).
- `scripts/render.mjs` — serves the repo, drives Chromium, encodes with ffmpeg (`--episode <id>`, `--times` for PNGs only).
- `scripts/verify-snippets.mjs`, `scripts/chapters.mjs` — run every episode snippet with Python; print the YouTube chapters.
- `scripts/voice.mjs`, `scripts/sfx-sampler.mjs`, `scripts/lib/assemble-audio.mjs` — synthesise and measure the narration; write a sampler of the sound effects; build the audio track.
- `.github/workflows/` — `test.yml` (unit tests), `verify-episodes.yml` (episode code runs and prints what it promises),
  `voice.yml` (listen to the sound effects, synthesise and measure the narration), `inspect.yml` (PNG of chosen instants),
  `render.yml` (full video with sound), `thumbnail.yml` (thumbnail alone), `metadata.yml` (title, description, subtitles alone).
- `src/metadata.js`, `src/subtitles.js` — title and description (from the episode's `seo` entry; a description has no `<` or `>`), SRT from the
  narration. `src/thumbnail.js`, `src/thumbnail-page.js`, `public/thumbnail.html`, `scripts/thumbnail.mjs` — thumbnail (from `thumbnail`).

Commands: `npm ci`, `npm test`, `npm run verify` (needs Python 3), `npm run chapters -- <episode-id>`. Node 22.

## Shorts

Every episode has a vertical version, `shorts-<id>` (the id typed in a workflow), built from `episodes/<id>.json` and
`episodes-shorts/<id>.json` (same file name).

- The shorts file holds `ready` and only what must differ: each of its entries **replaces** the whole entry of the long
  episode (`hook`, `intro`, `seo`, `thumbnail`, `chapters`, ...). `id` and `format` cannot be changed. `ready` is never
  inherited. **A new episode needs its shorts file** (`{ "ready": false }`), a test checks it.
- A short lasts at most 180 s (`SHORTS_MAX_SECONDS`), the YouTube limit.
- The frame (`src/shorts-layout.js`, `.short` rules of `public/index.html`: update both together): the code alone while it
  is typed, its output under it once it runs, or in its place when both would be too small; the narration one caption at a
  time; the whole question with the countdown of a challenge; the whole text for a chapter without code; the bottom of the
  screen left empty, because YouTube covers it.
- Long code lines make small characters on a vertical screen. Before marking a short ready, look at its frames
  (`inspect` workflow) and, if needed, give it shorter lines through its `chapters` entry.
- A short has a vertical thumbnail and no chapter list in its description.

## Delivery requirements

For **every** change, deliver:

1. **A zip** containing every file you **created or edited**, and nothing else, each at its exact
   repository path so the changes can be dragged and dropped onto the repo root.
   - Do this even if only one file changed.
   - The zip root is the repository root: no wrapping folder, no unchanged files, no `node_modules/`, no `out/`.
   - Include `package.json` and `package-lock.json` whenever dependencies change.
   - Name it `dev-game-fr-renderer-<short-description>.zip`.
2. **In the chat, a list of `rm` commands** for every file that must be deleted to apply the change
   (paths relative to the repository root). If nothing has to be deleted, say so explicitly.
   Deleted files are never put in the zip.
3. A short summary of what changed and how it was verified (which tests ran, which workflows were
   not run and should be run).

## Development requirements

- **Use TDD for every new feature and every fix.**
  1. Write a failing test first and run it. It must fail for the right reason (missing behaviour, not a typo).
  2. Write the minimum code that makes it pass.
  3. Refactor with the tests green.
  - A bug fix starts with a regression test that reproduces the bug.
  - Never delete, skip or weaken a test to make it pass. Change a test only when the requirement changed.
- Run `npm test` before delivering. All tests must pass.
- Keep logic **pure and injectable** so it can be unit-tested in Node (`node:test`, no framework): put
  decisions in `src/timeline.js` or small helpers; keep `src/main.js` and `scripts/render.mjs` thin.
  Anything that needs WebGL or Chromium cannot be unit-tested, so extract every testable rule from it.
- Sound is derived from the same timeline as the picture (`audioEvents`): never hard-code a sound time elsewhere.
  Sound effects are synthesised in code (no sound files), with a seeded random generator so renders are reproducible.
- Narration: default provider is Azure AI Speech with a *multilingual* French voice, because only those can say English
  programming terms inside a French sentence (`<lang xml:lang="en-US">`, see `src/speech.js`). The list of terms is
  `DEFAULT_TERMS`, extended per episode with `terms`. Piper stays as a free offline fallback (French only, no English terms;
  `fr_FR-siwis-medium` is on Piper's commercial-use list, CC BY 4.0, so it needs attribution. The description never mentions the voice:
  `voice.mjs` prints the attribution as a warning, and it must be published elsewhere if a Piper video is posted).
  Secrets live in GitHub (`AZURE_SPEECH_KEY`, `AZURE_SPEECH_REGION`) and must never be logged or written to files.
  Pin `piper-tts` in `requirements-voice.txt`; never cache Piper voice files (voices are retrained under the same names).
- Episode flag `ready` (`true` or `false`, optional, in `episodes/<id>.json`): it tells the **content manager** that the
  episode is ready to be posted. Set it to `true` only when the episode is finished (script, code steps, timing and credits
  all reviewed). Absent or `false` means "not ready". The renderer itself ignores it; `validateEpisode` only checks that it
  is a boolean.
- The artifact of `render.yml` is **flat**: `scripts/collect-artifact.mjs` copies `video.mp4`, `thumbnail.jpg`, `title.txt`, `description.txt` and `subtitles.srt` into `out/publish/`
  and only those files are uploaded. The content manager's downloader package loses files that sit in sub-folders of an artifact.
  Never upload `out/voice/...` or any other nested path; a test checks the workflow.
- Narration writing rules (enforced by tests and `validateEpisode`, so a violation fails `npm test`):
  - Code quoted in a narration goes between backticks, **always** for `range` and `import`: they are also French words,
    so outside backticks they are read in French ("on la range dans une variable"). It is shown in colour in the subtitle and read by `code-speech.js`:
    `range(1, 6)` is "range de 1 à 6"; a built-in function or keyword is said in English; a function invented by the author with a
    French name is said in French; every comma between the parameters of another call is said "virgule".
  - Never list outputs with commas: write "0, puis 1, puis 2".
  - English words use the American accent (`en-US`), with a short pause before and after (`PAUSE_BEFORE_MS`, `PAUSE_AFTER_MS`).
    "Python" is pronounced in French and is not in `DEFAULT_TERMS`. Do not write a `spoken` override unless the narration cannot say it.
  - The multilingual voice can read a French word as English ("ranger" as a park ranger). Fix it once for every
    episode in `RESPELLINGS` (`src/speech.js`): a French spelling that sounds the same, for the voice only.
- Every time you design the next code step, ask: should the viewer see the previous program being changed, or a new one
  being written? A step with `"edit": true` keeps the previous program (and its output) on screen, then deletes and retypes
  only what differs (`src/code-edit.js`). Use it to solve the problem just shown, to fix a trap, or to grow the same program.
  Leave it out for a new example, a new subject or a challenge unrelated to what is on screen. It works across chapters.
- The playlist never ends: no episode is "the last" or "final" one (no « dernier épisode », « pour finir », « fin de la
  saison »). A recap always leads to a « prochain épisode » **and names its
  topic**: before writing an outro, plan the next episode in `docs/episode-plan.md`. And a hook catches attention on its own subject.
- Text shown by the programs says « Sauvegardé », not « Sauvé ».
- The 3D intro belongs to its episode: every `episodes/<id>.json` has an `intro` entry (`caption` announcing the topic,
  and `filename`, `code`, `stdout`, optional `stdin` for the monitor: at most 4 lines of 28 characters). `npm run verify`
  runs that code too. Each snippet runs in its own empty folder, so file examples must create the files they read.
- In 16:9, a step too tall to stack is shown with code and output side by side (`needsSideBySide`, computed from the
  stylesheet's line heights: update both together). Keep an ordinary program within 10 lines and its output within 14.
  A project's complete program may have up to 16 lines of 56 characters: it is shown in a smaller font (`dense`).
- Every few episodes is a project (`NN-projet-…`). It ends with a chapter `complet` showing a program the viewer can
  keep and really use (its own file name, inputs and outputs, or a file or web page it produces). Say which
  demonstration lines to remove for real use.
- Narration is always spoken before it is acted upon: a step with `countdown` waits for the end of the chapter's narration,
  then counts down on screen (a beep per number) before the answer is typed.
- The video must stay **deterministic**: the frame for a time `t` depends only on `t`
  (no `Math.random()`, no wall-clock time, no real-time animation loop).
- Visual changes: add or extend a check that does not need a full render. Prefer the `inspect` workflow
  (PNG of specific instants) over `render`; use the full render only to validate the final video.
  When you add a notable instant to check, add it to the default `times` of `inspect.yml` and the `inspect` script.

## Conventions

- ES modules, no build step, no transpiler. Pin dependency versions exactly (`--save-exact`); `three` stays on `0.128.0`.
- Units are metres and radians. The character faces +Z by default.
- The code scene is laid out in `vmin` units so one stylesheet serves 9:16 and 16:9. Every chapter must leave enough time
  for its code steps (`scheduleErrors` checks it, in tests and in `npm run verify`).
- On-screen text is French with typographic apostrophes (’).
- Tutorial code is never written only in a script or a scene: every code step lives in `episodes/<id>.json` with its
  expected `stdout` (or expected `error`, or the line printed forever in `infinite`), and `npm run verify` must pass. Episodes must also satisfy the YouTube chapter
  rules (at least 3 chapters, first at 0:00, each at least 10 seconds).
- GitHub Actions: pass workflow inputs through `env:` variables, never directly inside `run:` scripts.
- Keep functions small and name things after the video (selfie, jump, seat, screen), not after the implementation.

## Definition of done

- [ ] A failing test existed before each feature or fix, and `npm test` now passes.
- [ ] The zip contains exactly the created and edited files, at their repository paths.
- [ ] The chat message lists the `rm` commands (or says none are needed).
- [ ] Anything that could only be verified by a workflow (inspect / render) is called out.
