# Dev Game FR Renderer

Renders the Dev Game FR intro video: a character does a selfie hook, jumps to his desk, and the camera
zooms into the code editor on his monitor (about 7.5 seconds, vertical 9:16 or horizontal 16:9).

```bash
npm ci
npm test                      # unit tests (Node's built-in runner)
npx playwright install chromium
npm run inspect               # PNGs of key instants in out/inspect (needs Chromium)
npm run render                # full video in out/video.mp4 (needs Chromium and ffmpeg)
npm run render -- --episode 1-boucle-for --fps 10 --scale 0.5   # quick low-quality test of the full episode
npm run inspect:episode       # PNGs of key instants of the episode
npm run verify                # runs every episode code snippet with Python and checks its output
npm run chapters -- 1-boucle-for   # YouTube chapter list for the description
node scripts/thumbnail.mjs --episode 1-boucle-for   # out/thumbnail.jpg (needs Chromium)
npm run sfx-sampler            # out/sfx-sampler.wav: one of each sound effect
AZURE_SPEECH_KEY=... AZURE_SPEECH_REGION=... npm run voice -- --episode 1-boucle-for   # narration (Azure), lengths, retimed chapters
npm run voice -- --episode 1-boucle-for --provider piper   # free offline fallback (see requirements-voice.txt), French only
```

On GitHub, use the **Actions** tab: *Tests* (runs automatically), *Inspect frames* (choose instants,
get PNGs), *Render video* (choose format, fps, size, get the mp4). See `AGENTS.md` for the working rules.

## Episode files

Each episode is a JSON file in `episodes/` (see `episodes/1-boucle-for.json`): hook line, chapters with narration, and the
code steps with the output they promise. A step that calls `input()` lists the typed answers in `stdin`
(for example `["20"]`); its `stdout` is what a terminal shows, so each prompt line ends with its answer. The `intro` entry sets what the 3D intro announces and what the monitor shows. The optional `ready` flag (`true` / `false`) is read by the content manager:
`true` means the episode is ready to be posted.

## Shorts

Every episode also has a vertical version: type `shorts-<episode id>` (for example `shorts-1-boucle-for`) as the episode in
any workflow or script. It reuses the long episode, laid out for a portrait screen. `episodes-shorts/<episode id>.json`
holds its own `ready` flag and, if needed, entries that replace those of the long episode. See `AGENTS.md`.
