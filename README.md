# Murmur: voice-first notes
Say a note out loud from any browser tab; it appears on this site. No backend, no keys required.

## Run (no secrets needed)
    npx serve .        # or: python3 -m http.server 3000
Open http://localhost:3000 in **Chrome or Edge** (microphone needs localhost or HTTPS).

## Use
1. Click **Start listening** and allow the mic. Keep this tab open (pin it).
2. Optional: **Enable screen capture**, choose the tab or screen you are working in.
3. Switch to YouTube, a book, anywhere. Say:
   - "note memoized takes 10 steps" saves a note (also "note down…", "save note…", "remember…")
   - "snap" or "capture formula" saves a screenshot (add a caption: "snap quadratic formula")
4. Return to Murmur: **Notes**, **Short notes**, **Mind map**, **Graph**, **Export .md**.

AI (optional): add any LLM API key (OpenAI-compatible endpoint) under *AI*. It is stored only in your browser's localStorage and never committed. Without it, local extractive summaries, SVG mind maps and graphs are used.

## Limits (honest)
- Voice works only while the Murmur tab stays open; Chrome's Memory Saver may discard idle tabs, so pin it or exclude the site.
- Chrome/Edge only (Web Speech API; audio is processed by the browser vendor).
- Notes live in localStorage (about 5 MB); export regularly.

## Commands
note / note down / save note / remember <text> | snap / screenshot / capture / capture formula | snap label <name> / snap and label <name> | label last image <name> | edit last note <text> | append to last note <text> | delete last note | show notes / summary / mind map / graph / commands.
Screenshots: share the YouTube tab (or Entire Screen). DRM video (Netflix etc.) may capture black.

## Run with Docker (one command)
    docker compose up --build
Then open http://localhost:3000 in Chrome or Edge. Stop with Ctrl+C, then `docker compose down`.
