const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
let notes = JSON.parse(localStorage.getItem('murmur.notes') || '[]'), tab = 'notes', stream = null, rec = null, want = false, aiCache = null, editing = null;
const STOP = new Set('the a an and or of to in on is are was were be it this that for with as at by from i we you my so but not have has had do does can will just about into than then them they there their what when which who how'.split(' '));
const COMMANDS = [
  ['note … / note down … / save note … / remember …', 'Save a text note'],
  ['snap / screenshot / capture / capture formula', 'Screenshot the shared screen into a note'],
  ['snap label <name> / snap and label <name> / snap as <name>', 'Screenshot and label it in one go'],
  ['label last image <name> / label that <name>', 'Add or change the label of your latest screenshot'],
  ['edit last note <new text>', 'Replace the text of your latest note or label'],
  ['append to last note <text>', 'Add more text to your latest note'],
  ['delete last note', 'Remove your latest note'],
  ['show notes / show summary / show mind map / show graph / show commands', 'Switch tabs by voice'],
  ['(typing) any text, or “snap label …”', 'The quick-add box accepts the same commands']];
const persist = () => { try { localStorage.setItem('murmur.notes', JSON.stringify(notes)); } catch (e) { toast('Storage full: export and clear old notes'); } };
let tt; function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('show'); document.title = '✓ ' + m.slice(0, 40); clearTimeout(tt); tt = setTimeout(() => { t.classList.remove('show'); document.title = 'Murmur: voice-first notes'; }, 3500); }
function beep(f = 880) { try { const a = new AudioContext(), o = a.createOscillator(); o.frequency.value = f; o.connect(a.destination); o.start(); o.stop(a.currentTime + 0.12); } catch (e) {} }
const last = (f = () => true) => [...notes].reverse().find(f);
function addNote(text, img) {
  notes.push({ id: crypto.randomUUID(), at: Date.now(), text: text || '', img: img || null });
  aiCache = null; persist(); render(); beep(img ? 660 : 880); toast((img ? 'Snapped' : 'Saved') + (text ? ': ' + text : ''));
}
function setTab(t) { tab = t; document.querySelectorAll('#tabs [data-t]').forEach((x) => x.classList.toggle('on', x.dataset.t === t)); render(); }

// ---- screen capture (works in background tabs via ImageCapture) ----
async function enableScreen() {
  try {
    stream = await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: 15 }, audio: false });
    const v = $('#vid'), t = stream.getVideoTracks()[0]; v.srcObject = stream; await v.play().catch(() => {});
    $('#scr').textContent = 'Screen sharing ✓'; $('#scr').classList.add('ok'); toast('Screen capture ready. Say “snap”.');
    t.onended = () => { stream = null; $('#scr').textContent = 'Share screen or tab'; $('#scr').classList.remove('ok'); toast('Screen sharing stopped'); };
  } catch (e) { toast('Screen share was cancelled'); }
}
async function frame() {
  const t = stream && stream.getVideoTracks()[0]; if (!t || t.readyState !== 'live') return null;
  if (window.ImageCapture) { try { return await new ImageCapture(t).grabFrame(); } catch (e) {} }
  const v = $('#vid'); return v.videoWidth ? v : null;
}
async function snap(label) {
  const f = await frame(); if (!f) { beep(300); return toast('Share your screen or the YouTube tab first'); }
  const w = f.width || f.videoWidth, h = f.height || f.videoHeight, k = Math.min(1, 1280 / w), c = document.createElement('canvas');
  c.width = w * k; c.height = h * k; c.getContext('2d').drawImage(f, 0, 0, c.width, c.height);
  addNote(label, c.toDataURL('image/jpeg', 0.75));
}

// ---- voice command parser ----
function parse(raw) {
  const s = raw.trim().replace(/[.!?]+$/, ''); let m;
  if ((m = s.match(/^(?:edit|change|update)\s+(?:the\s+)?last\s*(?:note|image|snap|label)?\s*(?:to|:)?\s*(.+)/i))) { const n = last(); if (!n) return toast('Nothing to edit'); n.text = m[1]; persist(); render(); return toast('Updated: ' + m[1]); }
  if ((m = s.match(/^(?:append|add)\s+(?:to\s+)?(?:the\s+)?last\s+note\s*(.+)/i))) { const n = last(); if (!n) return; n.text = (n.text + ' ' + m[1]).trim(); persist(); render(); return toast('Appended'); }
  if (/^delete\s+(?:the\s+)?last\s*(?:note|snap|image)?$/i.test(s)) { const n = last(); if (!n) return; notes = notes.filter((x) => x !== n); persist(); render(); return toast('Deleted last note'); }
  if ((m = s.match(/^label\s+(?:the\s+)?(?:last|previous|that|this)\s*(?:snap|image|screenshot|capture|one)?\s*(?:as|to|:)?\s*(.+)/i))) { const n = last((x) => x.img); if (!n) return toast('No screenshot to label'); n.text = m[1]; persist(); render(); return toast('Labelled: ' + m[1]); }
  if ((m = s.match(/^(?:show|open|generate|go to)\s+(?:my\s+|the\s+)?(notes|summary|short notes|mind ?map|diagram|graph|chart|commands|settings)/i))) { const k = m[1].toLowerCase(); return setTab(/note/.test(k) && !/short/.test(k) ? 'notes' : /summary|short/.test(k) ? 'sum' : /mind|diagram/.test(k) ? 'map' : /graph|chart/.test(k) ? 'chart' : /command/.test(k) ? 'cmds' : 'set'); }
  if ((m = s.match(/^(?:snap|snaps|snack|take\s+(?:a\s+)?(?:screenshot|snap)|screen\s?shot|capture(?:\s+the)?(?:\s+screen|\s+formula|\s+equation|\s+this)?)\b[,:]?\s*(?:and\s+)?(?:label(?:ed)?|caption|as|called|named)?\s*[,:]?\s*(.*)/i))) return snap(m[1]);
  if ((m = s.match(/^(?:note down|save note|note|remember)\b[,:]?\s+(.+)/i))) return addNote(m[1]);
  $('#heard').textContent = 'Heard: “' + s.slice(0, 60) + '” (no command)';
}
function toggleMic() {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) return toast('Voice needs Chrome or Edge. You can still type.');
  const b = $('#mic');
  if (want) { want = false; rec.stop(); document.body.classList.remove('live'); b.classList.remove('on'); $('#micl').textContent = 'Start listening'; $('#dot').className = 'dot'; return; }
  rec = new SR(); rec.continuous = true; rec.lang = 'en-US';
  rec.onresult = (e) => { for (let i = e.resultIndex; i < e.results.length; i++) if (e.results[i].isFinal) parse(e.results[i][0].transcript); };
  rec.onend = () => { if (want) try { rec.start(); } catch (e) {} };
  rec.onerror = (e) => { if (e.error === 'not-allowed') { want = false; document.body.classList.remove('live'); b.classList.remove('on'); $('#dot').className = 'dot'; toast('Microphone blocked. Allow it in the address bar.'); } };
  want = true; rec.start(); document.body.classList.add('live'); b.classList.add('on'); $('#micl').textContent = 'Listening… tap to stop'; $('#dot').className = 'dot on';
}

// ---- local intelligence ----
const words = (t) => (t.toLowerCase().match(/[a-z][a-z'-]{2,}/g) || []).filter((w) => !STOP.has(w));
function freq(texts) { const f = {}; texts.forEach((t) => words(t).forEach((w) => (f[w] = (f[w] || 0) + 1))); return f; }
function localSummary() {
  const sents = notes.flatMap((n) => n.text.split(/(?<=[.!?])\s+/)).filter((s) => s.length > 3), f = freq(sents);
  const score = (s) => words(s).reduce((a, w) => a + f[w], 0) / Math.sqrt(words(s).length || 1);
  const top = new Set([...sents].sort((a, b) => score(b) - score(a)).slice(0, 5));
  return { source: 'local', summary: sents.slice(0, 2).join(' '), bullets: sents.filter((s) => top.has(s)) };
}
function localMap() {
  const f = freq(notes.map((n) => n.text)), keys = Object.keys(f).sort((a, b) => f[b] - f[a]).slice(0, 6), used = new Set();
  const branches = keys.map((k) => ({ name: k, children: notes.filter((n) => !used.has(n.id) && n.text.toLowerCase().includes(k)).slice(0, 3).map((n) => (used.add(n.id), n.text)) })).filter((b) => b.children.length);
  const rest = notes.filter((n) => !used.has(n.id)).map((n) => n.text).slice(0, 4);
  if (rest.length) branches.push({ name: 'Other', children: rest });
  return { root: 'My notes', branches };
}
function localChart() {
  const re = /([A-Za-z][A-Za-z ]{2,22}?)\s*(?:is|=|:|at|takes|of|in)?\s+(\d+(?:\.\d+)?)/g, labels = [], values = [];
  notes.forEach((n) => { let x; re.lastIndex = 0; while ((x = re.exec(n.text))) { labels.push(x[1].trim()); values.push(+x[2]); } });
  return { title: 'Numbers found in your notes', labels: labels.slice(0, 10), values: values.slice(0, 10) };
}
async function ai() {
  if (aiCache) return aiCache;
  const key = localStorage.getItem('murmur.key');
  const base = { summary: localSummary().summary, bullets: localSummary().bullets, mindmap: localMap(), chart: localChart(), source: 'local' };
  if (!key || !notes.length) return base;
  try {
    const prompt = `Turn these personal notes into study material. Reply with ONLY JSON: {"summary":string,"bullets":string[],"mindmap":{"root":string,"branches":[{"name":string,"children":string[]}]},"chart":{"title":string,"labels":string[],"values":number[]}}. Chart uses numeric data from the notes (empty arrays if none).\n\n${notes.map((n) => '- ' + n.text).join('\n')}`;
    const base_url = (localStorage.getItem('murmur.base') || 'https://api.openai.com/v1').replace(/\/+$/, '');
    const r = await fetch(base_url + '/chat/completions', { method: 'POST',
      headers: { 'content-type': 'application/json', authorization: 'Bearer ' + key },
      body: JSON.stringify({ model: localStorage.getItem('murmur.model') || 'gpt-4o-mini', temperature: 0.3, messages: [{ role: 'user', content: prompt }] }) });
    const j = await r.json(); if (!r.ok) throw new Error(j.error?.message || r.status);
    const t = j.choices[0].message.content;
    return (aiCache = { ...JSON.parse(t.slice(t.indexOf('{'), t.lastIndexOf('}') + 1)), source: 'AI' });
  } catch (e) { return { ...base, source: 'local (AI failed: ' + e.message + ')' }; }
}

const cut = (s, n) => (s.length > n ? s.slice(0, n - 1) + '…' : s);
function mapSvg(m) {
  const W = 760, H = 520, cx = W / 2, cy = H / 2, b = m.branches || []; let o = `<line x1="0" y1="0" x2="0" y2="0"/>`;
  b.forEach((br, i) => {
    const a = (i / b.length) * 2 * Math.PI - Math.PI / 2, bx = cx + Math.cos(a) * 130, by = cy + Math.sin(a) * 130;
    o += `<line x1="${cx}" y1="${cy}" x2="${bx}" y2="${by}" stroke="#4FA4F4" stroke-width="2"/>`;
    (br.children || []).forEach((c, j, arr) => {
      const a2 = a + (j - (arr.length - 1) / 2) * 0.38, lx = cx + Math.cos(a2) * 235, ly = cy + Math.sin(a2) * 200;
      o += `<line x1="${bx}" y1="${by}" x2="${lx}" y2="${ly}" stroke="#4FA4F455"/><text x="${lx}" y="${ly}" text-anchor="${lx < cx ? 'end' : 'start'}" dx="${lx < cx ? -4 : 4}">${esc(cut(c, 30))}</text>`;
    });
    o += `<circle cx="${bx}" cy="${by}" r="30" fill="#0B1B3D" stroke="#4FA4F4"/><text x="${bx}" y="${by + 4}" text-anchor="middle">${esc(cut(br.name, 9))}</text>`;
  });
  return `<svg viewBox="0 0 ${W} ${H}">${o}<circle cx="${cx}" cy="${cy}" r="42" fill="#8A2BE2"/><text x="${cx}" y="${cy + 4}" text-anchor="middle">${esc(cut(m.root || 'Notes', 12))}</text></svg>`;
}
function chartSvg(c) {
  if (!c.values?.length) return '<p class="mut">No numbers found yet. Try “note memoized takes 10 steps”.</p>';
  const W = 760, H = 340, max = Math.max(...c.values), bw = Math.min(70, (W - 60) / c.values.length - 10);
  return `<h3>${esc(c.title)}</h3><svg viewBox="0 0 ${W} ${H}">` + c.values.map((v, i) => {
    const h = (v / max) * 240, x = 40 + i * (bw + 10);
    return `<rect x="${x}" y="${280 - h}" width="${bw}" height="${h}" rx="4" fill="#4FA4F4"/><text x="${x + bw / 2}" y="${272 - h}" text-anchor="middle">${v}</text><text x="${x + bw / 2}" y="300" text-anchor="middle">${esc(cut(c.labels[i] || '', 10))}</text>`;
  }).join('') + '</svg>';
}
async function render() {
  const v = $('#view'), q = $('#q').value.toLowerCase();
  if (tab === 'cmds') return (v.innerHTML = `<h3>Voice commands</h3><p class="mut">Start every phrase with the command word. Everything else you say is ignored.</p><div class="cmdlist">${COMMANDS.map(([a, b]) => `<div><code>${esc(a)}</code><span>${esc(b)}</span></div>`).join('')}</div>`);
  if (tab === 'set') {
    const g = (k, d = '') => esc(localStorage.getItem('murmur.' + k) || d);
    v.innerHTML = `<h3>Optional AI</h3><p class="mut">Everything works without a key. Add any LLM API key for smarter summaries, mind maps and graphs. Any provider with an OpenAI-compatible chat endpoint works. Your settings stay in this browser only.</p>
    <label class="mut">LLM API key</label><input type="password" id="key" placeholder="Paste any LLM API key" value="${g('key')}">
    <label class="mut">API base URL</label><input type="text" id="base" placeholder="https://api.openai.com/v1" value="${g('base')}">
    <label class="mut">Model name</label><input type="text" id="model" placeholder="gpt-4o-mini" value="${g('model')}">
    <div class="row"><button id="sk" class="pri">Save</button><button id="ck">Remove</button></div>`;
    $('#sk').onclick = () => { ['key', 'base', 'model'].forEach((k) => localStorage.setItem('murmur.' + k, $('#' + k).value.trim())); aiCache = null; toast('AI settings saved'); };
    $('#ck').onclick = () => { ['key', 'base', 'model'].forEach((k) => localStorage.removeItem('murmur.' + k)); aiCache = null; render(); toast('AI settings removed'); };
    return;
  }
  if (tab === 'notes') {
    const list = notes.filter((n) => n.text.toLowerCase().includes(q)).reverse();
    v.innerHTML = list.length ? `<div class="grid">${list.map((n) => `<article class="n ${n.img ? 'snap' : ''}"><time>${new Date(n.at).toLocaleString()}</time>${n.img ? `<img src="${n.img}" alt="capture" data-z="${n.id}">` : ''}
      ${editing === n.id ? `<textarea id="ed" rows="3">${esc(n.text)}</textarea><div class="acts"><button data-s="${n.id}" class="pri">Save</button><button data-c="1">Cancel</button></div>`
      : `<p>${esc(n.text) || '<span class="mut">No label. Click Edit to add one.</span>'}</p><div class="acts"><button data-e="${n.id}">Edit</button><button data-d="${n.id}">Delete</button></div>`}</article>`).join('')}</div>`
      : '<p class="mut empty">No notes yet. Start listening, switch tabs, and say “note …”.</p>';
    v.querySelectorAll('[data-d]').forEach((b) => (b.onclick = () => { notes = notes.filter((n) => n.id !== b.dataset.d); aiCache = null; persist(); render(); }));
    v.querySelectorAll('[data-e]').forEach((b) => (b.onclick = () => { editing = b.dataset.e; render(); $('#ed').focus(); }));
    v.querySelectorAll('[data-c]').forEach((b) => (b.onclick = () => { editing = null; render(); }));
    v.querySelectorAll('[data-s]').forEach((b) => (b.onclick = () => { const n = notes.find((x) => x.id === b.dataset.s); n.text = $('#ed').value.trim(); editing = null; aiCache = null; persist(); render(); toast('Note updated'); }));
    v.querySelectorAll('[data-z]').forEach((i) => (i.onclick = () => { $('#lb img').src = i.src; $('#lb').classList.add('show'); }));
    return;
  }
  if (!notes.length) return (v.innerHTML = '<p class="mut empty">Take a few notes first.</p>');
  v.innerHTML = '<p class="mut">Working…</p>'; const r = await ai(); if (tab === 'notes' || tab === 'set' || tab === 'cmds') return;
  v.innerHTML = `<small class="mut">Source: ${esc(r.source)}</small>` + (tab === 'sum' ? `<h3>Summary</h3><p>${esc(r.summary)}</p><ul>${(r.bullets || []).map((b) => `<li>${esc(b)}</li>`).join('')}</ul>` : tab === 'map' ? mapSvg(r.mindmap || localMap()) : chartSvg(r.chart || localChart()));
}
$('#mic').onclick = toggleMic; $('#scr').onclick = enableScreen; $('#q').oninput = () => tab === 'notes' && render(); $('#lb').onclick = () => $('#lb').classList.remove('show');
$('#txt').onkeydown = (e) => { if (e.key === 'Enter' && e.target.value.trim()) { const t = e.target.value.trim(); parse(/^(snap|screenshot|capture|label|edit|append|delete|show)/i.test(t) ? t : 'note ' + t); e.target.value = ''; } };
document.querySelectorAll('#tabs [data-t]').forEach((b) => (b.onclick = () => setTab(b.dataset.t)));
$('#exp').onclick = () => {
  const md = '# My notes\n\n' + notes.map((n) => `- ${new Date(n.at).toLocaleString()}: ${n.text}${n.img ? ' (screenshot)' : ''}`).join('\n');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([md], { type: 'text/markdown' })); a.download = 'murmur-notes.md'; a.click();
};
render();
// ---- skippable tutorial ----
const TOUR = [
  ['Welcome to Murmur', 'Take notes by voice from any tab. Say it out loud and it appears here. This 5-step tour takes under a minute, and you can skip it anytime.', null],
  ['1. Start listening', 'Press the big mic button on the left and allow the microphone. Keep this tab open (pin it), then switch to YouTube, a book or any page and speak.', null],
  ['2. Share your screen or tab', 'Press Share screen or tab and pick the tab you will work in, such as YouTube. This lets the command “snap” capture formulas and slides. Do not share this Murmur tab.', null],
  ['3. Voice commands', 'Start each phrase with a command word. The full list is always in the Commands tab, shown behind this card.', 'cmds'],
  ['4. Summaries, mind map, graph', 'Open Short notes, Mind map or Graph to turn your notes into study material. Add any LLM API key under AI for smarter results, or use it keyless.', 'sum'],
];
let step = 0;
function tour(show) {
  const t = $('#tour'); t.classList.toggle('show', show); if (!show) { localStorage.setItem('murmur.tour', '1'); setTab('notes'); document.querySelectorAll('#tabs button').forEach((b) => b.classList.remove('glow')); return; }
  const [h, body, tg] = TOUR[step];
  $('#tstep').textContent = `Step ${step + 1} of ${TOUR.length}`; $('#tt').textContent = h; $('#tb').innerHTML = `<p>${esc(body)}</p>` + (tg === 'cmds' ? `<div class="cmdlist mini">${COMMANDS.slice(0, 6).map(([x, y]) => `<div><code>${esc(x)}</code><span>${esc(y)}</span></div>`).join('')}</div>` : '');
  $('#tprev').style.visibility = step ? 'visible' : 'hidden'; $('#tnext').textContent = step === TOUR.length - 1 ? 'Finish' : 'Next';
  document.querySelectorAll('#tabs button').forEach((b) => b.classList.toggle('glow', !!tg && b.dataset.t === tg));
  if (tg) setTab(tg); else setTab('notes');
}
$('#tnext').onclick = () => (step === TOUR.length - 1 ? tour(false) : (step++, tour(true)));
$('#tprev').onclick = () => { step = Math.max(0, step - 1); tour(true); };
$('#tskip').onclick = () => tour(false); $('#help').onclick = () => { step = 0; tour(true); };
document.addEventListener('keydown', (e) => e.key === 'Escape' && $('#tour').classList.contains('show') && tour(false));
if (!localStorage.getItem('murmur.tour')) tour(true);
