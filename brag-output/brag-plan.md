# Brag Plan: Blott

## What is this app?
Blott is a fast, private desktop notepad with AI built in — write and organize notes locally, then chat with all of them at once, with everything AES-256 encrypted and nothing ever leaving your machine.

## The angle
Most "AI notes" apps are a wrapper around a cloud database. Blott's whole pitch is the opposite: instant, keyboard-first capture (even when the app isn't open) plus an AI that reads across your entire local vault — and none of it touches a server. The video plays that straight, like a real product demo: show the speed, show the AI, land on the privacy claim as the twist that makes it more than "just another notes app."

## Hook (first 2-3 seconds)
Wordmark on near-black with the amber glow: **"Blott."** under it, one line lands: **"Notes that think with you."** Confident, no setup needed — the name and the promise, together.

## Key moments (the middle)
- **Quick Capture from anywhere** — `Alt+Space` opens the floating capture window over the desktop (even with Blott closed), text is typed in, `Enter` saves it.
- **Ask AI across every note** — the "Ask your notes" panel receives a typed question and streams back an answer with a `[1]` citation, exactly as the real UI renders it.
- **Command Palette + floating sticky note** — `Ctrl+K` snaps open a scrollable action list, then a note is pinned as an always-on-top glass card floating over the desktop wallpaper.

## Outro / punchline
**"100% local. AES-256 encrypted. Nothing leaves your machine."** — then the wordmark returns with the CTA: **"Blott — free for Windows, macOS, Linux."**

## User flow worth showing
1. **Entry:** `Alt+Space` anywhere on the desktop → Quick Capture window appears.
2. **Key action:** a thought is typed and saved with `Enter`; separately, a question is typed into "Ask your notes."
3. **Result:** the captured note exists in the sidebar; the AI answer streams back with a cited source `[1]`.

## Tone
- Preset: `app-store`
- Creative direction: a real, confident product demo for a keyboard-first power tool — feature-card clean, not jokey, closes on a CTA like a genuine download page.
- Interpretation: title-case feature labels, 1-2 supporting details per scene, clean slide/wipe transitions (0.35-0.45s), no aggression, no chaos — let the actual UI and the privacy claim carry the weight.

## Format: landscape — 1920x1080
## Duration: 20s

## Visual identity (from the project)
- Background: primary backdrop is the app's true-black dark-mode scale (`#000000` → `#0a0a0a` → `#121212` → `#1e1e1e` for elevation); the real editor/Ask-AI scene keeps its native light-mode white (`#ffffff`) background since that's the actual screenshot content.
- Accent: warm amber/brown — `#c87020` (brown-600, primary buttons/CTA) and `#de8c3e` (brown-400, dark-mode highlight), with the glow treatment `rgba(200,112,32,0.15)` used in the app's own `shadow-glow`.
- Text: `#f3f4f6`-ish light text on dark scenes, `#111827`-ish near-black text on the light-mode UI scene.
- Display font: Google Sans (also body font — the app uses one family throughout).
- Body font: Google Sans.
- Strongest visual element: the floating glass card (Quick Capture / pinned sticky note) suspended over the app's vivid purple-to-red gradient wallpaper — the single most cinematic real asset available, used for the hook's atmosphere and the Quick Capture / sticky-note beats.

## Share copy (draft)
Blott: capture a thought from anywhere with Alt+Space, then ask AI anything across every note you've written — all of it stays local, AES-256 encrypted, forever.

## Audio direction
- Role: warm, confident bed with sparse, motion-matched professional accents
- Music: `happy-beats-business-moves-vol-10-by-ende-dot-app.mp3` (60s, 109.96 BPM) — plenty of headroom for a 20s cut, upbeat but not chaotic, fits `app-store` restraint
- Music treatment: starts at 0.0s under the hook at low-medium volume, holds steady through the middle scenes, subtle volume lift into the outro slam, clean fade-out over the final ~0.5s
- Music cue guidance: preset read from `assets/music/cues/happy-beats-business-moves-vol-10-by-ende-dot-app.music-cues.json`. Target strong cues: **15.82s** (Scene 4→5 transition, palette/sticky → privacy line), **18.01s** (privacy line → outro CTA/wordmark slam), **20.19s** available if the final hold needs to extend slightly. Beat grid in-window is dense (~0.55s spacing) — fine for accent ticks, too fast for sequential text reveals, so any sequential text (palette list) holds each item to its readability floor rather than snapping to every beat.
- Audio-reactive treatment: subtle — the amber glow behind the wordmark may breathe gently with the music's low end on Scene 1 and Scene 5; nothing else reacts to audio.
- SFX posture: moderate, motion-matched, professional restraint — one sound per real interaction, never layered or dense.
- Audio-coupled moments: Quick Capture typing (light key ticks), Enter-to-save (soft confirm pop), Ask AI question typed + answer stream-in (typing ticks + a gentle "answer arrived" tone), Ctrl+K palette open (crisp UI open sound) and its list items (soft, fast taps if they cascade), sticky note pinning to the desktop (a soft "land"/glass-set sound).
- Restraint rule: no cartoon or game-like SFX, no sound on every single frame of motion — only on real user actions and the outro slam.

## Storyboard

### Scene 1 — Hook — 2.5s
Near-black backdrop (`#000000`→`#0a0a0a`) with a soft amber glow (`rgba(200,112,32,0.15)`) behind center. The Blott wordmark (from `assets/blott.png` mark + "Blott" in Google Sans, medium-heavy weight) scales/settles in, then the line "Notes that think with you." fades in beneath it and holds.
Sequential/interaction: none
Audio intent: confident, immediate — the music bed starts clean under the reveal, no dead air
Audio-coupled idea: none
Music: upbeat bed starts at 0.0s, low-medium volume
Transition mood: clean → Scene 2

### Scene 2 — Quick Capture, from anywhere — 4.0s
Recreate the real Quick Capture screenshot: the app's purple-to-red gradient desktop wallpaper, with the small glass "Quick Capture" window (cream/amber header, "Capture a quick note…" placeholder) appearing center. Title-case label "Quick Capture" and detail line "Alt+Space — even when Blott is closed" appear near the window. Simulate typing a short real note into the field, then it saves.
Sequential/interaction: yes — cursor/keyboard simulates typing a short note ("Pitch deck feedback — fix slide 4") character by character, then Enter confirms and the window dismisses
Audio intent: quick, satisfying — capture should feel instant
Audio-coupled idea: type the note with light key ticks; a soft confirm pop on Enter/save
Music: steady bed continues
Transition mood: clean slide → Scene 3

### Scene 3 — Ask your notes — 5.0s
Recreate the real "Ask your notes" panel docked beside the editor (light-mode UI, matching the actual screenshot: white background, tag chips, amber sparkle icon). Title-case label "Ask AI" with detail "Answers your notes, cited like [1]." A question is typed into the "Do anything with AI…" input, then a short streamed answer appears in the panel with a visible `[1]` citation marker.
Sequential/interaction: yes — question types in character by character, then the answer streams in line by line (2-3 short lines), citation `[1]` lands last
Audio intent: focused, a little magic — this is the app's signature feature
Audio-coupled idea: typing ticks for the question; a gentle rising tone or soft chime as the answer completes and the citation lands
Music: steady bed, slight lift starting near the end of this scene
Transition mood: clean slide → Scene 4

### Scene 4 — Command Palette + pinned note — 4.0s
Two-beat scene: (a) the Command Palette opens (white panel, "Search notes, commands…", ACTIONS/NAVIGATE rows) over the dimmed editor — title-case label "Command Palette", detail "Ctrl+K — jump anywhere instantly"; (b) quick clean-slide transition to the floating always-on-top sticky note (glass card) over the gradient wallpaper — label "Floating Notes", detail "Pinned on top of everything you do."
Sequential/interaction: yes — palette rows (New Note, Ask your notes, Open Settings) appear in quick succession top to bottom before the cut; the sticky note settles into place with a small scale-in
Audio intent: fast and capable, then a settled, tactile landing
Audio-coupled idea: crisp UI-open sound for the palette; soft "land" sound as the sticky note settles into the desktop
Music: bed at its fullest presence here, approaching the strong cue at 15.82s for the scene's exit
Transition mood: clean, timed to land on the 15.82s strong beat → Scene 5

### Scene 5 — Privacy punch + outro — 4.5s
Cut back to the near-black backdrop from Scene 1. First the line "100% local. AES-256 encrypted." settles (title-case, generous letter-spacing), then "Nothing leaves your machine." lands beneath it and holds briefly. Clean slide-up to the outro: the Blott wordmark returns, amber glow present, with the CTA line "Free for Windows, macOS, Linux." beneath it.
Sequential/interaction: yes — two-part sequential text (privacy line, then the "nothing leaves your machine" line), each held to its full readability floor, not snapped to consecutive beats; wordmark/CTA slam timed to land on the 18.01s strong cue
Audio intent: settle into confidence, then a satisfying final beat
Audio-coupled idea: none on the privacy lines (let them breathe); a single clean outro "landing" tone under the wordmark slam at 18.01s
Music: subtle volume lift into the slam, then a clean fade-out over the last ~0.5s
Transition mood: soft hold → end

**Music mood for this video:** upbeat, clean, business-confident (matches `app-store` restraint)
**Audio summary:** A steady, confident bed carries the whole video with light motion-matched SFX on real interactions (typing, saving, opening the palette, pinning a note), building gently into a single satisfying beat-synced landing on the wordmark at the outro, then fading out clean.
