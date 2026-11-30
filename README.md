# Murmur: voice-first notes
 
Say a note out loud from any browser tab and it appears on your notes site. Summarize it, turn it into a mind map or a graph, and screenshot formulas by voice. No backend, no account, and no API keys needed.
 
**Live demo:** https://mra-codes.github.io/MurMur/
 
## Quick start (Docker, one command)
 
    docker compose up --build
 
Then open **http://localhost:3000** in Chrome or Edge. Stop with Ctrl+C, then run `docker compose down`.
 
Without Docker: `npx serve .` or `python3 -m http.server 3000`, then open http://localhost:3000. The microphone needs localhost or HTTPS.
 
## How to use
 
1. Open the site. A short skippable tutorial starts on your first visit (replay it with the **Tutorial** button).
2. Click **Start listening** and allow the microphone. Keep the Murmur tab open and pinned.
3. Click **Share screen or tab** and pick the tab you will work in, such as YouTube, or Entire Screen. Do not share the Murmur tab itself.
4. Switch to your video or book and speak your commands.
5. Come back to Murmur to edit and search notes, then open **Short notes**, **Mind map** or **Graph**, or **Export .md**.
## Voice commands
 
| Say | Result |
|---|---|
| `note ...`, `note down ...`, `save note ...`, `remember ...` | Save a text note |
| `snap`, `screenshot`, `capture`, `capture formula` | Screenshot the shared screen into a note |
| `snap label ...`, `snap and label ...`, `snap as ...` | Screenshot with a label |
| `label last image ...` | Add or change the label of the latest screenshot |
| `edit last note ...` | Replace the text of the latest note |
| `append to last note ...` | Add text to the latest note |
| `delete last note` | Remove the latest note |
| `show notes`, `show summary`, `show mind map`, `show graph`, `show commands` | Switch tabs |
 
The quick-add box accepts the same phrases, so everything can be tested without a microphone. The full list is also in the **Commands** tab.
 
## Optional AI
 
Everything works without a key: summaries, mind maps and graphs are built locally in the browser. For higher-quality results, open the **AI** tab and add any LLM API key, plus the API base URL and model name for any provider with an OpenAI-compatible chat endpoint. Settings are stored only in your browser's localStorage, are never sent anywhere except your chosen provider, and are never committed to the repo. If no key is set or a call fails, the app falls back to the local methods.
 
## Project files
 
| File | Purpose |
|---|---|
| `index.html` | Layout, styling and tutorial markup |
| `app.js` | Voice parser, screen capture, notes, local summary/mind map/graph, optional AI, tutorial |
| `Dockerfile`, `nginx.conf` | Serve the static site on port 3000 |
| `docker-compose.yml` | One-command start with `3000:3000` |
 
## Limits
 
- Voice works only while the Murmur tab stays open. Chrome's Memory Saver can discard idle tabs, so pin the tab or exclude the site.
- Chrome and Edge only, because of the Web Speech API. The browser vendor processes the audio.
- Protected DRM video (Netflix and similar) may capture black.
- Notes live in localStorage (about 5 MB). Export regularly.
 
