# Hyperframes Composition Brief: Blott

## Objective
Create a short launch-style brag video for Blott, a fast, private desktop notepad with AI built in.

## Output
- Composition directory: `brag-output/composition/`
- Rendered video: `brag-output/brag.mp4`
- Format: landscape — 1920x1080
- Duration: 20 seconds

## Source Material
- Project root: `/home/user/blott`
- Primary files read: `README.md`, `package.json`, `tailwind.config.js`, `src/index.css`, `assets/*.webp` (real app screenshots)
- Product name: Blott
- Tagline / strongest claim: "A fast, private desktop notepad with AI built in." / "100% Local & Encrypted — nothing leaves your machine."
- Key UI or visual moment to recreate: the Quick Capture floating glass window (and separately, the pinned always-on-top sticky note) suspended over the app's real purple-to-red gradient desktop wallpaper; the "Ask your notes" panel with a `[1]`-cited streamed answer; the Command Palette action list.
- Copy that must appear verbatim:
  - "Blott"
  - "Notes that think with you."
  - "Alt+Space — even when Blott is closed"
  - "Ctrl+K — jump anywhere instantly"
  - "Ask anything about your notes" (from the real empty-state copy)
  - "100% local. AES-256 encrypted."
  - "Nothing leaves your machine."
  - "Free for Windows, macOS, Linux."

## Creative Direction
- Tone preset: app-store
- Creative direction: a real, confident product demo for a keyboard-first power tool — feature-card clean, not jokey, closes on a CTA like a genuine download page.
- Interpretation: title-case feature labels, 1-2 supporting details per scene, clean slide/wipe transitions (0.35-0.45s), no aggression or chaos — let the actual UI and the privacy claim carry the weight.
- Angle: Most "AI notes" apps are a cloud wrapper. Blott's pitch is the opposite — instant keyboard-first capture (even when closed) plus an AI that reads your whole local vault, with nothing ever touching a server. Play it straight like a real demo; land the privacy claim as the twist.
- Hook: Wordmark "Blott." on near-black with an amber glow, then "Notes that think with you."
- Outro / punchline: "100% local. AES-256 encrypted. Nothing leaves your machine." → wordmark returns → "Free for Windows, macOS, Linux."
- Avoid:
  - Generic SaaS language ("streamline your workflow", etc.)
  - Abstract filler visuals — every scene must show real product UI or verbatim copy
  - Unrelated visual redesign — colors, type, and UI chrome must match the real app exactly

## Visual Identity
- Background: true-black dark-mode elevation scale `#000000` → `#0a0a0a` → `#121212` → `#1e1e1e` for brand/hook/outro scenes; native light-mode `#ffffff` for the Ask-AI/editor scene (matches the real screenshot)
- Text: light text (~`#f3f4f6`) on dark scenes; near-black text (~`#111827`) on the light-mode UI scene
- Accent: `#c87020` (brown-600, primary/CTA) and `#de8c3e` (brown-400, dark-mode highlight); glow treatment `rgba(200,112,32,0.15)`
- Display font: Google Sans (single family used app-wide)
- Body font: Google Sans
- Visual references from the project: `assets/blott.png` (wordmark/logo), the real Quick Capture screenshot (glass card over purple-to-red gradient wallpaper), the real Ask-AI panel screenshot (light mode, tag chips, sparkle icon), the real Command Palette screenshot, the real floating sticky-note screenshot

## Storyboard
Use the storyboard in `brag-output/brag-plan.md` as the creative contract.

Scene summary:
1. Hook — 2.5s — wordmark "Blott." + "Notes that think with you." on near-black with amber glow
2. Quick Capture, from anywhere — 4.0s — real Quick Capture window over the gradient wallpaper; a short note types in and saves via Enter
3. Ask your notes — 5.0s — real Ask-AI panel; a question types in, answer streams back with a `[1]` citation
4. Command Palette + pinned note — 4.0s — palette rows cascade in, quick clean-slide to the pinned sticky note settling onto the gradient wallpaper
5. Privacy punch + outro — 4.5s — "100% local. AES-256 encrypted." then "Nothing leaves your machine." → wordmark + CTA "Free for Windows, macOS, Linux."

## Audio
- Audio role: warm, confident bed with sparse, motion-matched professional accents
- Audio arc: steady bed under the whole video, slight presence lift into Scene 4→5, single clean beat-locked landing at the outro slam, fade-out over the final ~0.5s
- Music: `happy-beats-business-moves-vol-10-by-ende-dot-app.mp3` (copied to `brag-output/composition/assets/music/`)
- Music treatment: starts at 0.0s under the hook, low-medium volume; steady through the middle; subtle lift approaching the outro; clean fade-out at the very end
- Music cue guidance: bundled preset at `~/.claude/skills/brag/assets/music/cues/happy-beats-business-moves-vol-10-by-ende-dot-app.music-cues.json` (60s track, 109.96 BPM). Target strong cues: 15.82s (Scene 4→5 transition), 18.01s (privacy line → outro wordmark/CTA slam). Beat grid in-window runs ~0.55s apart — usable for accent ticks, too fast for sequential text reveals, so the palette rows and the two-part privacy lines hold to their reading-time floor rather than snapping to every beat.
- Audio-reactive treatment: subtle — the amber glow behind the wordmark may breathe gently with the music's low end in Scene 1 and Scene 5; nothing else audio-reactive.
- Audio-coupled moments:
  - Scene 2 (Quick Capture) — typing the note (light key ticks), Enter/save (soft confirm pop)
  - Scene 3 (Ask AI) — typing the question (key ticks), answer streaming in + citation landing (gentle rising tone/chime)
  - Scene 4 (Palette + sticky) — palette open (crisp UI-open sound), rows cascading (soft fast taps if used), sticky note settling onto the desktop (soft "land"/glass-set sound)
  - Scene 5 (outro) — single clean landing tone under the wordmark slam at the 18.01s beat lock
- SFX selection guidance: one sound per real interaction, moderate density, professional restraint — no layering, no sound on ambient motion.
- SFX analysis guidance: use `~/.claude/skills/brag/assets/sfx/sfx-analysis.md` (or `.json`) for selection; prefer low high-frequency-risk files for the repeated typing/key-tick moments.
- Exact SFX choice: Hyperframes chooses exact filenames, timestamps, density, and volume based on the implemented animation.
- Audio files: music already copied into `brag-output/composition/assets/music/`; copy any Hyperframes-selected SFX into `brag-output/composition/assets/` alongside it.

## Hyperframes Instructions
Load the composition-building Hyperframes domain skills — `hyperframes-core` (composition contract + `data-*` timing), `hyperframes-animation` (motion), `hyperframes-creative` (design spec, beats, audio-reactive), `hyperframes-keyframes` (seek-safe keyframes), and `hyperframes-cli` (lint/check/render). `/brag` is its own workflow: do not enter the `hyperframes` entry-point intent interview and do not route into its generic promo / launch-video workflow. Prefer native Hyperframes conventions over anything in `/brag`.

Requirements:
- Show at least one real UI, copy, or visual element from the source project (Scenes 2-4 each do).
- Keep all text readable in the final render — respect the reading-time floors from `brag-plan.md`.
- Keep the video within 15-25 seconds (target 20s exactly, per scene durations above).
- Include the planned music/SFX layer — audio was not disabled.
- Treat `/brag` audio notes as guidance, not a fixed cue sheet. Choose SFX after the visual animation exists.
- Treat music cue metadata as optional timing hints; ignore cues that hurt readability, pacing, or story. Use only 1-3 strong cue locks (15.82s, 18.01s).
- Use SFX to support motion/interaction as described above.
- Honor the planned fade-out and volume lift.
- When wiring the subtle audio-reactive glow, follow `hyperframes-creative`'s audio-reactive workflow (RMS/frequency bands) — avoid waveform/equalizer visuals, musical-note graphics, or strobing.
- Use local assets (the copied music file, `assets/blott.png`, the real screenshots in `/home/user/blott/assets/`) for any required media.
- Run `hyperframes check` before render — it is brag's single gate.
