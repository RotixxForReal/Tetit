/* =========================================================
   Tetit : des modèles d'IA qui tournent en local sur le téléphone.
   Chat : WebLLM (WebGPU) · Images : Janus via Transformers.js (WebGPU)
   ========================================================= */

const DEMO = new URLSearchParams(location.search).has('demo') || window.TETIT_DEMO === true;
const VERSION = '1.0';

/* ---------- Utilitaires ---------- */
const $ = (s, el = document) => el.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => (self.crypto?.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const IS_IOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const IS_STANDALONE = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;

function lsGet(k, fallback) { try { const v = localStorage.getItem(k); return v === null ? fallback : JSON.parse(v); } catch { return fallback; } }
function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* stockage indisponible */ } }
function lsDel(k) { try { localStorage.removeItem(k); } catch { /* rien */ } }

const fmtGB = bytes => bytes >= 1e9 ? `${(bytes / 1e9).toFixed(1).replace('.', ',')} Go` : `${Math.max(1, Math.round(bytes / 1e6))} Mo`;
const ramLabel = mb => mb >= 1000 ? `${(mb / 1000).toFixed(1).replace('.', ',')} Go` : `${Math.round(mb)} Mo`;

/* ---------- Icônes (traits noir et blanc) ---------- */
const ICONS = {
  menu: '<path d="M4 8h16M4 16h10"/>',
  compose: '<path d="M12 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-6"/><path d="M17.5 3.5a2.1 2.1 0 0 1 3 3L13 14l-4 1 1-4z"/>',
  chat: '<path d="M20 12a8 8 0 0 1-11.6 7.1L4 20l1-4.2A8 8 0 1 1 20 12z"/>',
  image: '<rect x="3.5" y="4.5" width="17" height="15" rx="3"/><circle cx="9" cy="10" r="1.8"/><path d="M20.5 16l-5-5L6 19.5"/>',
  send: '<path d="M12 19V5M6 11l6-6 6 6"/>',
  stop: '<rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor" stroke="none"/>',
  chevDown: '<path d="M6 9l6 6 6-6"/>',
  chevRight: '<path d="M9 6l6 6-6 6"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  checkCircle: '<circle cx="12" cy="12" r="9"/><path d="M8 12.3l2.7 2.7L16 9.7"/>',
  cloud: '<path d="M7 18a4.5 4.5 0 0 1-.6-9A6 6 0 0 1 18 9.5a4 4 0 0 1-.5 8.5"/><path d="M12 12v8M9 17l3 3 3-3"/>',
  trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="2.5"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
  redo: '<path d="M20 12a8 8 0 1 1-2.3-5.7"/><path d="M20 4v4.5h-4.5"/>',
  save: '<path d="M12 4v11M7.5 10.5L12 15l4.5-4.5"/><path d="M5 19h14"/>',
  sparkle: '<path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/>',
  cpu: '<rect x="6" y="6" width="12" height="12" rx="2"/><path d="M9.5 9.5h5v5h-5zM9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4"/>',
  alert: '<path d="M12 3.5L2.5 20h19z"/><path d="M12 10v4.5M12 17.5v.01"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5.5M12 7.5v.01"/>',
  videoOff: '<rect x="3" y="6" width="13" height="12" rx="2.5"/><path d="M16 10.5l5-3v9l-5-3M3 3l18 18"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>',
  storage: '<ellipse cx="12" cy="6" rx="7.5" ry="3"/><path d="M4.5 6v12c0 1.7 3.4 3 7.5 3s7.5-1.3 7.5-3V6M4.5 12c0 1.7 3.4 3 7.5 3s7.5-1.3 7.5-3"/>',
  phone: '<rect x="6.5" y="2.5" width="11" height="19" rx="2.5"/><path d="M11 18.5h2"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  share: '<path d="M12 3v12M7.5 7.5L12 3l4.5 4.5"/><path d="M5 12v7a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-7"/>',
};
const icon = (name, cls = '') => `<svg class="i ${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name] || ''}</svg>`;

/* ---------- Réglages ---------- */
const DEFAULT_SYSTEM = "Tu es Tetit, un assistant IA bienveillant qui tourne en local sur le téléphone de l'utilisateur. Réponds en français, de façon claire et concise, sauf si on te parle dans une autre langue.";
const settings = Object.assign({
  mode: 'chat',
  chatModel: null,
  imageModel: null,
  system: DEFAULT_SYSTEM,
  temperature: 0.7,
  thinking: false,
}, lsGet('tetit.settings', {}));
const saveSettings = () => lsSet('tetit.settings', settings);

// Modèles téléchargés jusqu'au bout (le cache seul peut contenir des téléchargements interrompus)
const downloaded = new Set(lsGet('tetit.downloaded', []));
const saveDownloaded = () => lsSet('tetit.downloaded', [...downloaded]);

/* ---------- Base de données locale (discussions, images) ---------- */
const DB = (() => {
  let dbp = null;
  const open = () => dbp ||= new Promise((resolve, reject) => {
    const r = indexedDB.open('tetit', 1);
    r.onupgradeneeded = () => {
      const db = r.result;
      db.createObjectStore('convs', { keyPath: 'id' });
      db.createObjectStore('msgs', { keyPath: 'id' }).createIndex('conv', 'convId');
      db.createObjectStore('blobs');
    };
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
  const run = (store, mode, fn) => open().then(db => new Promise((resolve, reject) => {
    const t = db.transaction(store, mode);
    const req = fn(t.objectStore(store));
    t.oncomplete = () => resolve(req?.result);
    t.onerror = t.onabort = () => reject(t.error);
  }));
  return {
    convs: () => run('convs', 'readonly', s => s.getAll()),
    putConv: c => run('convs', 'readwrite', s => s.put(c)),
    delConv: async id => {
      const msgs = await DB.msgs(id);
      await run('msgs', 'readwrite', s => { msgs.forEach(m => s.delete(m.id)); });
      await run('blobs', 'readwrite', s => { msgs.filter(m => m.blobId).forEach(m => s.delete(m.blobId)); });
      await run('convs', 'readwrite', s => s.delete(id));
    },
    msgs: convId => run('msgs', 'readonly', s => s.index('conv').getAll(convId)),
    putMsg: m => run('msgs', 'readwrite', s => s.put(m)),
    blob: id => run('blobs', 'readonly', s => s.get(id)),
    putBlob: (id, b) => run('blobs', 'readwrite', s => s.put(b, id)),
    clear: () => Promise.all(['convs', 'msgs', 'blobs'].map(n => run(n, 'readwrite', s => s.clear()))),
  };
})();

/* ---------- État ---------- */
const state = {
  catalog: { chat: [], image: [] },
  gpu: { webgpu: false, f16: false, worker: false, name: '' },
  mode: settings.mode === 'image' ? 'image' : 'chat',
  convId: null,
  msgs: [],
  busy: null, // null | 'chat' | 'image'
  loading: { chat: false, image: false },
};
const urls = new Set();
const objURL = b => { const u = URL.createObjectURL(b); urls.add(u); return u; };
const revokeAll = () => { urls.forEach(u => URL.revokeObjectURL(u)); urls.clear(); };

const chatModel = () => state.catalog.chat.find(m => m.id === settings.chatModel) || null;
const imageModel = () => state.catalog.image.find(m => m.id === settings.imageModel) || null;
const compatible = m => !m.f16 || state.gpu.f16 || DEMO;
const isDownloaded = m => downloaded.has(m.id);
const isRecommended = m => m.recommended === 'all' || m.recommended === (state.gpu.f16 ? 'f16' : 'f32');
const shortName = m => m ? m.name + (/F32/.test(m.quant || '') ? ' · F32' : '') : '';

/* ---------- Détection du matériel ---------- */
async function detectGPU() {
  const gpu = { webgpu: false, f16: false, worker: false, name: '' };
  try {
    if (navigator.gpu) {
      const adapter = await navigator.gpu.requestAdapter();
      if (adapter) {
        gpu.webgpu = true;
        gpu.f16 = adapter.features.has('shader-f16');
        const info = adapter.info || (adapter.requestAdapterInfo ? await adapter.requestAdapterInfo() : null);
        gpu.name = [info?.vendor, info?.architecture].filter(Boolean).join(' ');
      }
    }
  } catch { /* pas de WebGPU */ }
  if (gpu.webgpu) {
    gpu.worker = await new Promise(resolve => {
      try {
        const src = URL.createObjectURL(new Blob(['postMessage(!!(self.navigator && navigator.gpu))'], { type: 'text/javascript' }));
        const w = new Worker(src);
        const t = setTimeout(() => { w.terminate(); resolve(false); }, 3000);
        w.onmessage = e => { clearTimeout(t); w.terminate(); URL.revokeObjectURL(src); resolve(!!e.data); };
        w.onerror = () => { clearTimeout(t); resolve(false); };
      } catch { resolve(false); }
    });
  }
  return gpu;
}

/* ---------- Cache des modèles ---------- */
async function cacheKeys(name) {
  try { return await (await caches.open(name)).keys(); } catch { return []; }
}
async function syncDownloaded() {
  if (DEMO) return;
  // Retire les modèles dont les fichiers ont disparu (stockage vidé par le système)
  const [llm, tf] = await Promise.all([cacheKeys('webllm/model'), cacheKeys('transformers-cache')]);
  let changed = false;
  for (const id of [...downloaded]) {
    const c = state.catalog.chat.find(m => m.id === id);
    const i = state.catalog.image.find(m => m.id === id);
    const ok = c ? llm.some(k => k.url.startsWith(c.url)) : i ? tf.some(k => k.url.includes(`/${i.repo}/`)) : false;
    if (!ok) { downloaded.delete(id); changed = true; }
  }
  if (changed) saveDownloaded();
}
async function deleteModel(m) {
  if (m.kind === 'image') {
    if (Img.loadedId === m.id) await Img.unload();
    const c = await caches.open('transformers-cache').catch(() => null);
    if (c) for (const k of await c.keys()) if (k.url.includes(`/${m.repo}/`)) await c.delete(k);
  } else {
    if (Chat.loadedId === m.id) await Chat.unload();
    for (const name of ['webllm/model', 'webllm/config']) {
      const c = await caches.open(name).catch(() => null);
      if (c) for (const k of await c.keys()) if (k.url.startsWith(m.url)) await c.delete(k);
    }
  }
  downloaded.delete(m.id);
  saveDownloaded();
  renderHeader();
}

/* ---------- Moteur de chat (WebLLM) ---------- */
const Chat = {
  lib: null, engine: null, worker: null, loadedId: null, onProgress: null,
  async load(model) {
    if (this.loadedId === model.id && this.engine) return;
    await Img.unload(); // un seul modèle en mémoire à la fois sur téléphone
    const webllm = this.lib ||= await import('./vendor/web-llm.js');
    const cfg = { appConfig: webllm.prebuiltAppConfig, initProgressCallback: r => this.onProgress?.(r) };
    if (this.engine) {
      await this.engine.reload(model.id);
    } else if (state.gpu.worker) {
      this.worker = new Worker(new URL('./llm-worker.js', import.meta.url), { type: 'module' });
      this.engine = await webllm.CreateWebWorkerMLCEngine(this.worker, model.id, cfg);
    } else {
      this.engine = await webllm.CreateMLCEngine(model.id, cfg);
    }
    this.loadedId = model.id;
  },
  async *stream(model, messages) {
    const req = {
      messages, stream: true,
      temperature: settings.temperature,
      max_tokens: 1536,
    };
    if (model.thinking) req.extra_body = { enable_thinking: !!settings.thinking };
    const chunks = await this.engine.chat.completions.create(req);
    for await (const c of chunks) yield c.choices?.[0]?.delta?.content || '';
  },
  stop() { try { this.engine?.interruptGenerate(); } catch { /* rien */ } },
  async unload() {
    if (!this.engine) return;
    try { await this.engine.unload(); } catch { /* rien */ }
    this.worker?.terminate();
    this.engine = null; this.worker = null; this.loadedId = null;
    renderHeader();
  },
};

/* ---------- Moteur d'image (Janus) ---------- */
const Img = {
  worker: null, loadedId: null, seq: 0, pending: new Map(),
  ensure() {
    if (this.worker) return this.worker;
    this.worker = new Worker(new URL('./image-worker.js', import.meta.url), { type: 'module' });
    this.worker.onmessage = ({ data: d }) => {
      const p = this.pending.get(d.id);
      if (!p) return;
      if (d.type === 'load-progress' || d.type === 'gen-progress') { p.progress?.(d); return; }
      this.pending.delete(d.id);
      if (d.type === 'error') p.reject(new Error(d.message)); else p.resolve(d);
    };
    this.worker.onerror = e => this.failAll(new Error(e.message || "Le moteur d'image s'est arrêté."));
    return this.worker;
  },
  failAll(err) { for (const p of this.pending.values()) p.reject(err); this.pending.clear(); },
  call(msg, progress) {
    const id = ++this.seq;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject, progress });
      this.ensure().postMessage({ ...msg, id });
    });
  },
  async load(model, progress) {
    if (this.loadedId === model.id && this.worker) return;
    await Chat.unload();
    await this.call({ type: 'load', repo: model.repo }, progress);
    this.loadedId = model.id;
  },
  generate(prompt, progress) { return this.call({ type: 'generate', prompt }, progress); },
  async unload() {
    if (!this.worker) return;
    this.worker.terminate();
    this.worker = null; this.loadedId = null;
    this.failAll(new Error('Annulé'));
    renderHeader();
  },
};

/* ---------- Moteurs de démonstration (?demo) ---------- */
if (DEMO) {
  const fakeLoad = async (cb, total = 1.2e9) => {
    for (let p = 0; p <= 1.0001; p += 0.08) { cb(p, total); await sleep(90); }
  };
  Object.assign(Chat, {
    async load(model) {
      if (this.loadedId === model.id) return;
      await Img.unload();
      await fakeLoad(p => this.onProgress?.({ progress: p, text: `Chargement depuis le cache [${Math.round(p * 22)}/22]` }));
      this.loadedId = model.id; this.engine = {};
    },
    async *stream(model, messages) {
      const q = messages[messages.length - 1].content;
      const reply = `Bonne question ! Ici tu vois **Tetit en mode démo** : sur ton iPhone, c'est le vrai modèle *${model.name}* qui répondrait, directement sur le téléphone.\n\nTu m'as écrit : « ${q.slice(0, 80)} ».\n\nCe que je sais faire :\n- répondre à tes questions\n- écrire, résumer, traduire\n- coder, par exemple \`console.log("salut")\`\n\nEt si tu me demandes de **dessiner** quelque chose, je bascule tout seul en mode image.`;
      this._stop = false;
      for (const word of reply.split(/(\s+)/)) { if (this._stop) return; await sleep(18); yield word; }
    },
    stop() { this._stop = true; },
    async unload() { this.loadedId = null; this.engine = null; renderHeader(); },
  });
  Object.assign(Img, {
    async load(model, progress) {
      if (this.loadedId === model.id) return;
      await Chat.unload();
      await fakeLoad((p, total) => progress?.({ loaded: p * total, total }), 2.1e9);
      this.loadedId = model.id;
    },
    async generate(prompt, progress) {
      this._stop = false;
      const total = 576, t0 = performance.now();
      for (let c = 0; c <= total; c += 12) {
        if (this._stop) throw new Error('Annulé');
        progress?.({ count: c, total, elapsed: performance.now() - t0 }); await sleep(30);
      }
      return { blob: await demoArt(prompt), elapsed: performance.now() - t0 };
    },
    async unload() { this._stop = true; this.loadedId = null; renderHeader(); },
  });
}
function demoArt(prompt) {
  let h = 0;
  for (const ch of prompt) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const rnd = () => ((h = (h * 1664525 + 1013904223) >>> 0) / 4294967296);
  const c = document.createElement('canvas');
  c.width = c.height = 384;
  const g = c.getContext('2d');
  const hue = rnd() * 360;
  const bg = g.createLinearGradient(0, 0, 384, 384);
  bg.addColorStop(0, `hsl(${hue},70%,18%)`);
  bg.addColorStop(1, `hsl(${(hue + 60) % 360},70%,45%)`);
  g.fillStyle = bg; g.fillRect(0, 0, 384, 384);
  for (let i = 0; i < 14; i++) {
    const x = rnd() * 384, y = rnd() * 384, r = 20 + rnd() * 120;
    const rg = g.createRadialGradient(x, y, 0, x, y, r);
    rg.addColorStop(0, `hsla(${(hue + rnd() * 120) % 360},90%,${50 + rnd() * 30}%,0.9)`);
    rg.addColorStop(1, 'hsla(0,0%,0%,0)');
    g.fillStyle = rg; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  }
  return new Promise(r => c.toBlob(r, 'image/png'));
}

/* ---------- Intentions : chat, image ou vidéo ? ---------- */
const IMAGE_PATTERNS = [
  /\b(dessine|dessines|dessinez|dessiner)\b/i,
  /\b(g[ée]n[èeé]re|g[ée]n[ée]rer|cr[ée]e|cr[ée]er|fais|fait|faire|montre|imagine|produis|r[ée]alise|peins)\b(-?\s?(moi|nous))?.{0,30}\b(images?|photos?|illustrations?|logos?|portraits?|fonds? d'[ée]cran|wallpapers?|affiches?|ic[ôo]nes?|avatars?|tableaux?|peintures?|stickers?|dessins?)\b/i,
  /^(une |un |l'|des )?(images?|photos?|illustrations?|portraits?|logos?|peintures?|dessins?|fonds? d'[ée]cran) (de|d'|d’|du|des|avec|représentant)\b/i,
  /\b(draw|paint|sketch)\b|\b(generate|create|make)\b.{0,20}\b(image|picture|photo|illustration|logo|drawing)s?\b|\b(image|picture|photo) of\b/i,
];
const VIDEO_PATTERN = /\b(vid[ée]os?|clips?|films?|animations?|videos?)\b/i;
const MAKE_PATTERN = /\b(fais|fait|faire|g[ée]n[èeé]re|g[ée]n[ée]rer|cr[ée]e|cr[ée]er|montre|r[ée]alise|anime|make|generate|create)\b/i;
const QUESTION_PATTERN = /\?\s*$|^(qui|que|quoi|quel|quelle|quels|quelles|comment|pourquoi|o[uù]|quand|combien|est-ce|explique|raconte|traduis|r[ée]sume|[ée]cris|donne|aide|peux-tu|tu peux|c'est quoi|salut|bonjour|coucou|merci|what|why|how|who|when|where|explain|write|tell|hello|hi)\b/i;

function detectIntent(text, mode) {
  const t = text.trim();
  if (VIDEO_PATTERN.test(t) && MAKE_PATTERN.test(t)) return 'video';
  if (IMAGE_PATTERNS.some(re => re.test(t))) return 'image';
  if (mode === 'image' && QUESTION_PATTERN.test(t)) return 'chat';
  return mode;
}
function imagePrompt(text) {
  const p = text.trim()
    .replace(/^(peux-tu|tu peux|pourrais-tu|est-ce que tu peux|stp|svp|s'il te pla[iî]t|please|can you)\s+/i, '')
    .replace(/^(me |moi |nous )/i, '')
    .replace(/^(dessiner|dessinez|dessines|dessine|g[ée]n[ée]rer|g[ée]n[èeé]re|cr[ée]er|cr[ée]e|faire|fais|fait|montre|imagine|produis|r[ée]alise|peins|draw|paint|sketch|generate|create|make)\b(-?\s?(moi|nous|me)\b)?\s*/i, '')
    .replace(/^(une |un |des |l'|la |le |an |a )?(images?|photos?|illustrations?|pictures?|dessins?|peintures?|portraits?|drawings?)\s*(de |d'|d’|du |des |of |avec |représentant )?/i, '')
    .replace(/[\s?!.]*$/, '')
    .replace(/\s*(stp|svp|s'il te pla[iî]t|please)[\s.!?]*$/i, '')
    .trim();
  return p || text.trim();
}

/* ---------- Mise en forme des réponses ---------- */
function inline(s) {
  return esc(s)
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[^*\w])\*([^*\n]+)\*(?!\w)/g, '$1<em>$2</em>');
}
function blocks(text) {
  let out = '', list = null, para = [];
  const flushP = () => { if (para.length) { out += `<p>${para.map(inline).join('<br>')}</p>`; para = []; } };
  const flushL = () => { if (list) { out += `<${list.t}>${list.items.map(x => `<li>${inline(x)}</li>`).join('')}</${list.t}>`; list = null; } };
  for (const raw of text.split('\n')) {
    const line = raw.trimEnd();
    let m;
    if (!line.trim()) { flushP(); flushL(); continue; }
    if ((m = line.match(/^#{1,6}\s+(.*)/))) { flushP(); flushL(); out += `<h3>${inline(m[1])}</h3>`; continue; }
    if ((m = line.match(/^\s*[-*•]\s+(.*)/))) { flushP(); if (list?.t !== 'ul') { flushL(); list = { t: 'ul', items: [] }; } list.items.push(m[1]); continue; }
    if ((m = line.match(/^\s*\d+[.)]\s+(.*)/))) { flushP(); if (list?.t !== 'ol') { flushL(); list = { t: 'ol', items: [] }; } list.items.push(m[1]); continue; }
    flushL(); para.push(line);
  }
  flushP(); flushL();
  return out;
}
function markdown(src) {
  return src.split('```').map((part, i) => {
    if (i % 2 === 0) return blocks(part);
    const nl = part.indexOf('\n');
    return `<pre><code>${esc((nl >= 0 ? part.slice(nl + 1) : part).replace(/\n$/, ''))}</code></pre>`;
  }).join('');
}
function splitThink(text) {
  const s = text.indexOf('<think>');
  const e = text.indexOf('</think>');
  if (s === -1 && e === -1) return { think: '', answer: text, live: false };
  if (s === -1) return { think: text.slice(0, e).trim(), answer: text.slice(e + 8).trim(), live: false };
  if (e === -1) return { think: text.slice(s + 7).trim(), answer: text.slice(0, s), live: true };
  return { think: text.slice(s + 7, e).trim(), answer: (text.slice(0, s) + text.slice(e + 8)).trim(), live: false };
}
function botHTML(text) {
  const { think, answer, live } = splitThink(text);
  let h = '';
  if (think || live) {
    h += `<details class="think${live ? ' live' : ''}"${live ? ' open' : ''}><summary>${icon('chevRight')}<span>${live ? 'Réflexion…' : 'Réflexion'}</span></summary><div class="think-body">${esc(think)}</div></details>`;
  }
  return h + markdown(answer);
}
const answerOnly = text => splitThink(text).answer;

/* ---------- Rendu : en-tête et modes ---------- */
const modesEl = $('.modes');
function renderHeader() {
  const m = state.mode === 'image' ? imageModel() : chatModel();
  $('#model-name').textContent = m ? shortName(m) : (state.mode === 'image' ? "Choisir un modèle d'image" : 'Choisir un modèle');
  const dot = $('#model-dot');
  const engine = state.mode === 'image' ? Img : Chat;
  dot.className = 'dot' + (state.loading[state.mode] ? ' loading' : m && engine.loadedId === m.id ? ' ready' : '');
  modesEl.dataset.mode = state.mode;
  modesEl.querySelectorAll('.mode').forEach(b => b.setAttribute('aria-selected', String(b.dataset.mode === state.mode)));
  $('#input').placeholder = state.mode === 'image' ? "Décris l'image à créer…" : 'Écris un message…';
}
function setMode(mode, { auto = false } = {}) {
  if (state.mode === mode) return;
  state.mode = mode;
  settings.mode = mode;
  saveSettings();
  renderHeader();
  if (auto) {
    modesEl.classList.remove('bump');
    void modesEl.offsetWidth;
    modesEl.classList.add('bump');
    toast(mode === 'image' ? 'Je passe en mode image' : 'Je repasse en mode chat', mode);
  }
}

/* ---------- Rendu : fil de discussion ---------- */
const thread = $('#thread');
const nearBottom = () => thread.scrollHeight - thread.scrollTop - thread.clientHeight < 120;
const scrollDown = (force = false) => { if (force || nearBottom()) thread.scrollTo({ top: thread.scrollHeight, behavior: REDUCED ? 'auto' : 'smooth' }); };

function welcomeHTML() {
  const noGPU = !state.gpu.webgpu && !DEMO;
  const total = state.catalog.chat.length + state.catalog.image.length;
  const suggestions = [
    ['chat', 'Explique-moi les trous noirs simplement'],
    ['chat', 'Écris un petit poème sur Paris la nuit'],
    ['image', 'Dessine un chat astronaute dans l\'espace'],
    ['image', 'Génère une image d\'une forêt enchantée'],
  ];
  return `<div class="welcome">
    <div class="logo">${icon('sparkle')}</div>
    <h1>Tetit</h1>
    <p>Ton IA privée : ${total} modèles de chat et d'image qui tournent directement sur ton téléphone.</p>
    ${noGPU ? `<div class="warn-card"><strong>${icon('alert')}WebGPU n'est pas disponible</strong>
      <p>Tetit a besoin de WebGPU pour faire tourner les modèles. Sur iPhone :</p>
      <ol><li>Mets à jour vers iOS 26 ou plus récent ;</li><li>sur iOS 18, active-le dans Réglages › Apps › Safari › Avancé › Feature Flags › WebGPU.</li></ol></div>` : ''}
    ${IS_IOS && !IS_STANDALONE && !DEMO ? `<div class="warn-card"><strong>${icon('share')}Installe Tetit</strong><p>Touche Partager puis « Sur l'écran d'accueil » : tes modèles téléchargés seront mieux protégés.</p></div>` : ''}
    <div class="suggestions">
      ${suggestions.map(([k, t]) => `<button class="suggestion" data-prompt="${esc(t)}"><small>${icon(k)}${k === 'image' ? 'Image' : 'Chat'}</small>${esc(t)}</button>`).join('')}
    </div>
  </div>`;
}

function metaHTML(kind, modelId) {
  const list = kind === 'image' ? state.catalog.image : state.catalog.chat;
  const m = list.find(x => x.id === modelId);
  return `<div class="meta">${icon(kind === 'image' ? 'image' : 'sparkle')}${esc(m ? m.name : 'Tetit')}</div>`;
}

function msgEl(m) {
  const el = document.createElement('div');
  el.dataset.id = m.id;
  if (m.role === 'user') {
    el.className = 'msg user';
    el.textContent = m.text;
  } else if (m.role === 'notice') {
    el.className = 'msg notice' + (m.error ? ' error' : '');
    el.innerHTML = `${icon(m.icon || 'info')}<div><div>${m.html || esc(m.text)}</div>${m.actions ? `<div class="notice-actions">${m.actions}</div>` : ''}</div>`;
  } else if (m.kind === 'image') {
    el.className = 'msg image';
    el.innerHTML = `${metaHTML('image', m.model)}<div class="frame"></div><div class="caption">${esc(m.prompt)}</div>
      <div class="msg-actions"><button data-act="save-img">${icon('save')}Enregistrer</button><button data-act="redo-img">${icon('redo')}Refaire</button></div>`;
    DB.blob(m.blobId).then(b => { if (b) $('.frame', el).innerHTML = `<img alt="${esc(m.prompt)}" src="${objURL(b)}">`; }).catch(() => {});
  } else {
    el.className = 'msg bot';
    el.innerHTML = `${metaHTML('chat', m.model)}<div class="body">${botHTML(m.text)}</div>
      <div class="msg-actions"><button data-act="copy">${icon('copy')}Copier</button></div>`;
  }
  return el;
}

function renderThread() {
  revokeAll();
  thread.innerHTML = '';
  if (!state.msgs.length) { thread.innerHTML = welcomeHTML(); return; }
  const frag = document.createDocumentFragment();
  state.msgs.forEach(m => frag.appendChild(msgEl(m)));
  thread.appendChild(frag);
  thread.scrollTop = thread.scrollHeight;
}

async function ensureConv(firstText) {
  if (state.convId) return;
  const conv = { id: uid(), title: firstText.slice(0, 60), createdAt: Date.now(), updatedAt: Date.now() };
  await DB.putConv(conv);
  state.convId = conv.id;
  lsSet('tetit.conv', conv.id);
  thread.innerHTML = '';
}
async function addMsg(m, { persist = true } = {}) {
  Object.assign(m, { id: m.id || uid(), convId: state.convId, createdAt: Date.now() });
  state.msgs.push(m);
  if (persist) {
    await DB.putMsg(m);
    DB.convs().then(cs => { const c = cs.find(x => x.id === state.convId); if (c) { c.updatedAt = Date.now(); DB.putConv(c); } });
  }
  const el = msgEl(m);
  thread.appendChild(el);
  scrollDown(true);
  return el;
}
function notice(html, { icon: ic = 'info', error = false, actions = '' } = {}) {
  return addMsg({ role: 'notice', html, icon: ic, error, actions }, { persist: false });
}

/* ---------- Barre d'état (téléchargement / chargement) ---------- */
const statusEl = $('#status');
function showStatus(title, pct, detail = '') {
  statusEl.hidden = false;
  const known = typeof pct === 'number' && isFinite(pct);
  statusEl.innerHTML = `<div class="status-top"><b>${esc(title)}</b><span>${known ? Math.floor(pct * 100) + ' %' : ''}</span></div>
    <div class="bar${known ? '' : ' indeterminate'}"><i style="width:${known ? Math.max(2, pct * 100) : 35}%"></i></div>
    ${detail ? `<div class="status-detail">${esc(detail)}</div>` : ''}`;
}
const hideStatus = () => { statusEl.hidden = true; statusEl.innerHTML = ''; };

/* ---------- Envoi ---------- */
const input = $('#input');
const sendBtn = $('#send');
function updateSend() {
  if (state.busy) {
    sendBtn.disabled = false;
    sendBtn.classList.add('stop');
    sendBtn.innerHTML = icon('stop');
    sendBtn.setAttribute('aria-label', 'Arrêter');
  } else {
    sendBtn.classList.remove('stop');
    sendBtn.innerHTML = icon('send');
    sendBtn.setAttribute('aria-label', 'Envoyer');
    sendBtn.disabled = !input.value.trim();
  }
}
function autosize() {
  input.style.height = 'auto';
  input.style.height = Math.min(input.scrollHeight, 160) + 'px';
}

function friendlyError(err) {
  const msg = String(err?.message || err);
  if (/memory|OOM|device (was )?lost|DeviceLost|allocation|out of/i.test(msg)) return "Le téléphone manque de mémoire pour ce modèle. Choisis un modèle plus léger (filtre « Pour téléphone »).";
  if (/fetch|network|NetworkError|Load failed|ERR_/i.test(msg)) return 'Le téléchargement a été interrompu. Vérifie ta connexion puis réessaie : il reprendra où il s\'était arrêté.';
  if (/quota|QuotaExceeded|storage/i.test(msg)) return "Plus assez d'espace de stockage. Supprime un modèle dans le menu › Stockage.";
  if (/webgpu|gpu/i.test(msg)) return `Problème avec WebGPU : ${msg}`;
  return msg;
}

async function send(text) {
  text = text.trim();
  if (!text || state.busy) return;
  input.value = ''; autosize(); updateSend();
  const intent = detectIntent(text, state.mode);
  await ensureConv(text);
  await addMsg({ role: 'user', kind: 'text', text });
  if (intent === 'video') {
    const p = imagePrompt(text.replace(VIDEO_PATTERN, 'image'));
    notice("<b>La vidéo ne peut pas être générée en local.</b> Même les meilleurs téléphones n'ont pas la puissance nécessaire. Je peux créer une image à la place.", {
      icon: 'videoOff',
      actions: `<button class="btn" data-act="image-instead" data-prompt="${esc(p)}">${icon('image')}Créer une image</button>`,
    });
    return;
  }
  if (intent !== state.mode) setMode(intent, { auto: true });
  if (state.mode === 'image') await runImage(imagePrompt(text));
  else await runChat();
}

async function confirmDownload(m) {
  if (isDownloaded(m) || DEMO) return true;
  const heavy = m.ram > 3000;
  return askConfirm(
    `<b>Télécharger ${esc(m.name)} ?</b>Environ ${ramLabel(m.ram)} à télécharger une seule fois. Ensuite, il marche sans internet. Le Wi-Fi est conseillé.${heavy ? '<br><br>⚠ Ce modèle est lourd : il risque de faire planter Safari sur un téléphone.' : ''}`,
    'Télécharger',
  );
}

const loadJobs = { chat: null, image: null };
async function ensureLoaded(kind, m) {
  if (!state.gpu.webgpu && !DEMO) throw new Error("WebGPU n'est pas disponible : Tetit ne peut pas faire tourner de modèle sur ce navigateur.");
  // Un seul chargement à la fois : on attend celui en cours avant de décider
  while (loadJobs.chat || loadJobs.image) { try { await (loadJobs.chat || loadJobs.image); } catch { /* géré par l'appelant d'origine */ } }
  const engine = kind === 'image' ? Img : Chat;
  if (engine.loadedId === m.id) return true;
  if (!(await confirmDownload(m))) return false;
  loadJobs[kind] = loadModel(kind, m);
  try { return await loadJobs[kind]; } finally { loadJobs[kind] = null; }
}
async function loadModel(kind, m) {
  const fromCache = isDownloaded(m);
  state.loading[kind] = true; renderHeader();
  lsSet('tetit.loading', m.id); // si Safari plante pendant le chargement, on le saura au prochain lancement
  const title = `${fromCache ? 'Chargement' : 'Téléchargement'} de ${m.name}`;
  showStatus(title, null, 'Préparation…');
  try {
    if (kind === 'image') {
      await Img.load(m, d => showStatus(title, d.total ? d.loaded / d.total : null, d.total ? `${fmtGB(d.loaded)} sur ${fmtGB(d.total)}` : ''));
    } else {
      Chat.onProgress = r => showStatus(title, r.progress, (r.text || '').replace(/\s+/g, ' ').slice(0, 90));
      await Chat.load(m);
    }
    downloaded.add(m.id); saveDownloaded();
    return true;
  } finally {
    lsDel('tetit.loading');
    state.loading[kind] = false;
    hideStatus(); renderHeader();
  }
}

function historyFor(model) {
  const msgs = state.msgs.filter(m => (m.role === 'user' || (m.role === 'assistant' && m.kind === 'text')) && m.text);
  const out = [];
  let chars = 0;
  for (let i = msgs.length - 1; i >= 0 && out.length < 16; i--) {
    const content = msgs[i].role === 'assistant' ? answerOnly(msgs[i].text) : msgs[i].text;
    chars += content.length;
    if (chars > 6000 && out.length) break;
    out.unshift({ role: msgs[i].role, content });
  }
  if (settings.system.trim() && !/-Base-/.test(model.id)) out.unshift({ role: 'system', content: settings.system.trim() });
  return out;
}

async function runChat() {
  const m = chatModel();
  if (!m) {
    notice('Choisis d\'abord un modèle de chat.', { actions: `<button class="btn" data-act="pick" data-kind="chat">${icon('sparkle')}Choisir un modèle</button>` });
    return openPicker('chat');
  }
  state.busy = 'chat'; updateSend();
  const msg = { role: 'assistant', kind: 'text', text: '', model: m.id };
  const el = await addMsg(msg, { persist: false });
  const body = $('.body', el);
  const actions = $('.msg-actions', el);
  actions.hidden = true;
  body.innerHTML = '<div class="typing"><span></span><span></span><span></span></div>';
  try {
    if (!(await ensureLoaded('chat', m))) { el.remove(); state.msgs.pop(); return; }
    let text = '', frame = 0;
    const paint = () => { frame = 0; body.innerHTML = botHTML(text); body.classList.add('cursor'); scrollDown(); };
    for await (const delta of Chat.stream(m, historyFor(m))) {
      text += delta;
      if (!frame) frame = requestAnimationFrame(paint);
    }
    cancelAnimationFrame(frame);
    msg.text = text.trim() || '…';
    body.classList.remove('cursor');
    body.innerHTML = botHTML(msg.text);
    actions.hidden = false;
    await DB.putMsg(msg);
  } catch (err) {
    el.remove(); state.msgs.splice(state.msgs.indexOf(msg), 1);
    if (err?.message !== 'Annulé') notice(esc(friendlyError(err)), { icon: 'alert', error: true });
  } finally {
    state.busy = null; updateSend(); scrollDown();
  }
}

function paintGrid(canvas, count, total) {
  const side = Math.round(Math.sqrt(total)) || 24;
  const g = canvas.getContext('2d');
  const cell = canvas.width / side;
  const dark = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim().toLowerCase() === '#000000';
  for (let i = canvas._done || 0; i < Math.min(count, total); i++) {
    const x = i % side, y = Math.floor(i / side);
    const v = Math.floor((dark ? 40 : 150) + Math.random() * 70);
    g.fillStyle = `rgb(${v},${v},${v})`;
    g.fillRect(x * cell, y * cell, Math.ceil(cell), Math.ceil(cell));
  }
  canvas._done = Math.min(count, total);
}

async function runImage(prompt) {
  const m = imageModel();
  if (!m) {
    notice("Choisis d'abord un modèle d'image.", { actions: `<button class="btn" data-act="pick" data-kind="image">${icon('image')}Choisir un modèle</button>` });
    return openPicker('image');
  }
  state.busy = 'image'; updateSend();
  const msg = { role: 'assistant', kind: 'image', prompt, model: m.id };
  const el = document.createElement('div');
  el.className = 'msg image';
  el.innerHTML = `${metaHTML('image', m.id)}<div class="frame"><canvas width="240" height="240"></canvas><span class="progress-label">Préparation…</span></div><div class="caption">${esc(prompt)}</div>`;
  thread.appendChild(el); scrollDown(true);
  const canvas = $('canvas', el);
  const label = $('.progress-label', el);
  try {
    if (!(await ensureLoaded('image', m))) { el.remove(); return; }
    label.textContent = 'Création… 0 %';
    const res = await Img.generate(prompt, d => {
      paintGrid(canvas, d.count, d.total);
      const left = d.count > 8 ? Math.max(0, Math.round((d.elapsed / d.count) * (d.total - d.count) / 1000)) : null;
      label.textContent = `Création… ${Math.floor((d.count / d.total) * 100)} %${left !== null ? ` · ~${left} s` : ''}`;
    });
    msg.blobId = uid();
    msg.elapsed = Math.round(res.elapsed);
    await DB.putBlob(msg.blobId, res.blob);
    el.remove();
    await addMsg(msg);
  } catch (err) {
    el.remove();
    if (err?.message !== 'Annulé') notice(esc(friendlyError(err)), { icon: 'alert', error: true });
  } finally {
    state.busy = null; updateSend(); scrollDown();
  }
}

async function stopGeneration() {
  if (state.busy === 'chat') Chat.stop();
  else if (state.busy === 'image') { await Img.unload(); toast('Image annulée'); }
}

/* ---------- Actions sur les messages ---------- */
thread.addEventListener('click', async e => {
  const sug = e.target.closest('.suggestion');
  if (sug) return send(sug.dataset.prompt);
  const btn = e.target.closest('[data-act]');
  if (!btn) return;
  const el = btn.closest('.msg');
  const m = el && state.msgs.find(x => x.id === el.dataset.id);
  const act = btn.dataset.act;
  if (act === 'copy' && m) {
    try { await navigator.clipboard.writeText(answerOnly(m.text)); toast('Copié', 'check'); }
    catch { toast('Impossible de copier'); }
  } else if (act === 'save-img' && m) {
    const blob = await DB.blob(m.blobId);
    if (blob) saveImage(blob, m.prompt);
  } else if (act === 'redo-img' && m && !state.busy) {
    if (state.mode !== 'image') setMode('image', { auto: true });
    runImage(m.prompt);
  } else if (act === 'image-instead' && !state.busy) {
    btn.disabled = true;
    setMode('image', { auto: true });
    runImage(btn.dataset.prompt);
  } else if (act === 'pick') {
    openPicker(btn.dataset.kind);
  }
});

async function saveImage(blob, prompt) {
  const name = `tetit-${norm(prompt).replace(/[^a-z0-9]+/g, '-').slice(0, 40) || 'image'}.png`;
  const file = new File([blob], name, { type: 'image/png' });
  if (navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file] }); return; } catch (e) { if (e.name === 'AbortError') return; }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}

/* ---------- Feuilles ---------- */
const sheetRoot = $('#sheet-root');
let sheetTimer = null;
function openSheet(html, { short = false, label = '' } = {}) {
  clearTimeout(sheetTimer);
  const already = sheetRoot.classList.contains('show');
  sheetRoot.innerHTML = `<div class="backdrop" data-close></div><div class="sheet${short ? ' short' : ''}" role="dialog" aria-modal="true" aria-label="${esc(label)}"><div class="grabber"></div>${html}</div>`;
  sheetRoot.classList.add('open');
  if (already) sheetRoot.classList.add('show');
  else requestAnimationFrame(() => requestAnimationFrame(() => sheetRoot.classList.add('show')));
  return $('.sheet', sheetRoot);
}
function closeSheet() {
  sheetRoot.classList.remove('show');
  sheetTimer = setTimeout(() => { sheetRoot.classList.remove('open'); sheetRoot.innerHTML = ''; }, 320);
}
sheetRoot.addEventListener('click', e => { if (e.target.closest('[data-close]')) closeSheet(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && sheetRoot.classList.contains('open')) closeSheet(); });

/* ---------- Choix du modèle ---------- */
const AVATARS = { Llama: 'La', Qwen: 'Qw', Gemma: 'Ge', Phi: 'Ph', Mistral: 'Mi', 'DeepSeek R1': 'R1', Hermes: 'He', SmolLM: 'Sm', OLMo: 'Ol', StableLM: 'St', RedPajama: 'RP', TinyLlama: 'TL', WizardMath: 'Wi', Janus: 'Ja' };
const picker = { kind: 'chat', q: '', phone: true, onlyDl: false, family: 'all' };

function modelRow(m, i) {
  const kind = m.kind === 'image' ? 'image' : 'chat';
  const active = (kind === 'image' ? settings.imageModel : settings.chatModel) === m.id;
  const ok = compatible(m);
  const dl = isDownloaded(m);
  const sub = [m.maker, m.params, m.quant, m.ctx ? `${Math.round(m.ctx / 1024)}k contexte` : ''].filter(Boolean).join(' · ');
  const weight = m.ram <= 1500 ? 'Léger' : m.ram <= 3000 ? 'Moyen' : 'Lourd';
  const tags = [`<span class="tag${weight === 'Lourd' ? ' heavy' : ''}">${weight} · ${ramLabel(m.ram)}</span>`]
    .concat((m.tags || []).filter(t => t !== 'Image').map(t => `<span class="tag">${esc(t)}</span>`)).join('');
  return `<button class="model-row${active ? ' active' : ''}${ok ? '' : ' off'}" data-model="${esc(m.id)}" data-kind="${kind}" style="animation-delay:${Math.min(i, 12) * 22}ms">
    <span class="avatar">${AVATARS[m.family] || m.family.slice(0, 2)}</span>
    <span class="model-main">
      <span class="model-title"><span>${esc(m.name)}</span>${isRecommended(m) ? '<span class="star">Conseillé</span>' : ''}</span>
      <span class="model-sub">${ok ? esc(sub) : 'Incompatible avec ce téléphone (F16 non pris en charge)'}</span>
      <span class="tags">${tags}</span>
    </span>
    <span class="model-state">${active ? icon('check') : dl ? icon('checkCircle') : icon('cloud', 'dim')}</span>
  </button>`;
}

function pickerList() {
  const list = picker.kind === 'image' ? state.catalog.image : state.catalog.chat;
  const words = norm(picker.q).split(/\s+/).filter(Boolean);
  const active = picker.kind === 'image' ? settings.imageModel : settings.chatModel;
  return list
    .filter(m => { const hay = norm(`${m.name} ${m.family} ${m.maker} ${m.id} ${m.quant} ${(m.tags || []).join(' ')}`); return words.every(w => hay.includes(w)); })
    .filter(m => !picker.phone || (m.ram <= 3000 && compatible(m)))
    .filter(m => !picker.onlyDl || isDownloaded(m))
    .filter(m => picker.family === 'all' || m.family === picker.family)
    .sort((a, b) => (b.id === active) - (a.id === active) || isDownloaded(b) - isDownloaded(a) || isRecommended(b) - isRecommended(a) || compatible(b) - compatible(a) || a.ram - b.ram);
}

function renderPickerBody(sheet) {
  const items = pickerList();
  const body = $('.sheet-body', sheet);
  body.innerHTML = `<p class="count">${items.length} modèle${items.length > 1 ? 's' : ''}${picker.phone ? ' adaptés au téléphone' : ''}</p>` +
    (items.length ? items.map(modelRow).join('') : `<div class="empty-list">Aucun modèle ne correspond.</div>`);
  body.scrollTop = 0;
}

function openPicker(kind = state.mode) {
  picker.kind = kind; picker.q = ''; picker.family = 'all';
  const families = kind => [...new Set((kind === 'image' ? state.catalog.image : state.catalog.chat).map(m => m.family))];
  const chips = () => `
    <button class="chip" data-filter="phone" aria-pressed="${picker.phone}">${icon('phone')} Pour téléphone</button>
    <button class="chip" data-filter="dl" aria-pressed="${picker.onlyDl}">Téléchargés</button>
    ${families(picker.kind).length > 1 ? families(picker.kind).map(f => `<button class="chip" data-family="${esc(f)}" aria-pressed="${picker.family === f}">${esc(f)}</button>`).join('') : ''}`;
  const sheet = openSheet(`
    <header class="sheet-head"><button class="link dim" data-close>Fermer</button><h2>Modèles</h2><span></span></header>
    <div class="sheet-tools">
      <div class="seg">
        <button data-kind="chat" aria-pressed="${kind === 'chat'}">Chat (${state.catalog.chat.length})</button>
        <button data-kind="image" aria-pressed="${kind === 'image'}">Image (${state.catalog.image.length})</button>
      </div>
      <label class="search">${icon('search')}<input type="search" id="picker-q" placeholder="Rechercher : Llama, Qwen, code…" autocomplete="off"></label>
      <div class="chips" id="picker-chips">${chips()}</div>
    </div>
    <div class="sheet-body"></div>`, { label: 'Modèles' });
  renderPickerBody(sheet);

  $('#picker-q', sheet).addEventListener('input', e => { picker.q = e.target.value; renderPickerBody(sheet); });
  sheet.addEventListener('click', async e => {
    const seg = e.target.closest('.seg [data-kind]');
    if (seg) {
      picker.kind = seg.dataset.kind; picker.family = 'all'; picker.q = '';
      $('#picker-q', sheet).value = '';
      sheet.querySelectorAll('.seg button').forEach(b => b.setAttribute('aria-pressed', String(b === seg)));
      $('#picker-chips', sheet).innerHTML = chips();
      return renderPickerBody(sheet);
    }
    const chip = e.target.closest('.chip');
    if (chip) {
      if (chip.dataset.filter === 'phone') picker.phone = !picker.phone;
      else if (chip.dataset.filter === 'dl') picker.onlyDl = !picker.onlyDl;
      else picker.family = picker.family === chip.dataset.family ? 'all' : chip.dataset.family;
      $('#picker-chips', sheet).innerHTML = chips();
      return renderPickerBody(sheet);
    }
    const row = e.target.closest('.model-row');
    if (row) {
      const list = row.dataset.kind === 'image' ? state.catalog.image : state.catalog.chat;
      const m = list.find(x => x.id === row.dataset.model);
      if (!m) return;
      if (!compatible(m)) return toast('Ce modèle ne marche pas sur ce téléphone');
      await selectModel(m);
    }
  });
}

async function selectModel(m) {
  const kind = m.kind === 'image' ? 'image' : 'chat';
  if (kind === 'image') settings.imageModel = m.id; else settings.chatModel = m.id;
  saveSettings();
  closeSheet();
  if (state.mode !== kind) setMode(kind);
  renderHeader();
  toast(`${m.name} sélectionné`, 'check');
  if (state.busy) return;
  // Prépare le modèle tout de suite pour que la première réponse soit rapide
  try {
    if (await ensureLoaded(kind, m)) toast(`${m.name} est prêt`, 'check');
  } catch (err) {
    notice(esc(friendlyError(err)), { icon: 'alert', error: true });
  }
}

/* ---------- Menu : discussions et réglages ---------- */
async function openMenu() {
  const convs = (await DB.convs().catch(() => [])).sort((a, b) => b.updatedAt - a.updatedAt);
  const dlModels = [...state.catalog.chat, ...state.catalog.image].filter(isDownloaded);
  let usage = '';
  try { const est = await navigator.storage.estimate(); usage = `${fmtGB(est.usage || 0)} utilisés sur ${fmtGB(est.quota || 0)}`; } catch { /* rien */ }
  const when = ts => new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).format(ts);

  const sheet = openSheet(`
    <header class="sheet-head"><span></span><h2>Tetit</h2><button class="link" data-close>OK</button></header>
    <div class="sheet-body">
      <button class="btn wide" data-act="new" style="margin-bottom:22px">${icon('compose')}Nouvelle discussion</button>

      <p class="group-label">Discussions</p>
      <div class="group">${convs.length ? convs.map(c => `
        <div class="row conv-row${c.id === state.convId ? ' current' : ''}">
          <button class="label" data-conv="${esc(c.id)}" style="flex:1;text-align:left"><span>${esc(c.title || 'Discussion')}</span><small>${when(c.updatedAt)}</small></button>
          <button class="del-btn" data-del-conv="${esc(c.id)}" aria-label="Supprimer">${icon('trash')}</button>
        </div>`).join('') : '<div class="row"><span class="value">Aucune discussion pour l\'instant</span></div>'}</div>

      <p class="group-label">Réponses</p>
      <div class="group">
        <div class="row" style="flex-direction:column;align-items:stretch"><span class="label">Personnalité de Tetit</span><textarea id="set-system" maxlength="1200">${esc(settings.system)}</textarea></div>
        <label class="row"><span class="label">Créativité</span><input type="range" id="set-temp" min="0" max="1.5" step="0.1" value="${settings.temperature}"></label>
        <label class="row"><span class="label">Réflexion (Qwen 3)</span><input type="checkbox" class="toggle" id="set-think" ${settings.thinking ? 'checked' : ''}></label>
      </div>
      <p class="group-note">La réflexion rend les modèles Qwen 3 plus malins mais plus lents.</p>

      <p class="group-label">Stockage</p>
      <div class="group">
        <div class="row"><span class="label">${icon('storage')}<span>Espace</span></span><span class="value">${usage || '—'}</span></div>
        ${dlModels.map(m => `<div class="row"><span class="label"><span>${esc(m.name)}${m.quant ? ` <small style="color:var(--text2)">${esc(m.quant)}</small>` : ''}</span></span><span style="display:flex;align-items:center;gap:6px"><span class="value">${ramLabel(m.ram)}</span><button class="del-btn" data-del-model="${esc(m.id)}" aria-label="Supprimer ${esc(m.name)}">${icon('trash')}</button></span></div>`).join('')}
      </div>
      ${dlModels.length ? '' : '<p class="group-note">Aucun modèle téléchargé.</p>'}

      <p class="group-label">Appareil</p>
      <div class="group">
        <div class="row"><span class="label">${icon('cpu')}<span>WebGPU</span></span><span class="value">${state.gpu.webgpu ? 'Disponible' : 'Indisponible'}</span></div>
        <div class="row"><span class="label"><span>Calcul F16</span></span><span class="value">${state.gpu.f16 ? 'Oui' : 'Non (modèles F32 uniquement)'}</span></div>
        ${state.gpu.name ? `<div class="row"><span class="label"><span>Puce graphique</span></span><span class="value">${esc(state.gpu.name)}</span></div>` : ''}
      </div>

      <div class="group"><button class="row danger" data-act="wipe"><span class="label">${icon('trash')}<span>Effacer toutes les discussions</span></span></button></div>
      <p class="group-note" style="margin-top:-12px">Tetit ${VERSION}${DEMO ? ' · mode démo' : ''} · ${state.catalog.chat.length + state.catalog.image.length} modèles · tout reste sur ton appareil.</p>
    </div>`, { label: 'Menu' });

  $('#set-system', sheet).addEventListener('change', e => { settings.system = e.target.value.trim() || DEFAULT_SYSTEM; saveSettings(); });
  $('#set-temp', sheet).addEventListener('change', e => { settings.temperature = parseFloat(e.target.value); saveSettings(); });
  $('#set-think', sheet).addEventListener('change', e => { settings.thinking = e.target.checked; saveSettings(); });

  sheet.addEventListener('click', async e => {
    const t = e.target;
    if (t.closest('[data-act="new"]')) { newConversation(); return closeSheet(); }
    const conv = t.closest('[data-conv]');
    if (conv) { await openConversation(conv.dataset.conv); return closeSheet(); }
    const delConv = t.closest('[data-del-conv]');
    if (delConv) {
      if (!(await askConfirm('<b>Supprimer cette discussion ?</b>Ses messages et images seront effacés.', 'Supprimer', true))) return;
      await DB.delConv(delConv.dataset.delConv);
      if (delConv.dataset.delConv === state.convId) newConversation();
      return openMenu();
    }
    const delModel = t.closest('[data-del-model]');
    if (delModel) {
      const m = [...state.catalog.chat, ...state.catalog.image].find(x => x.id === delModel.dataset.delModel);
      if (!m || !(await askConfirm(`<b>Supprimer ${esc(m.name)} ?</b>Il faudra le retélécharger pour l'utiliser.`, 'Supprimer', true))) return;
      await deleteModel(m);
      toast('Modèle supprimé', 'trash');
      return openMenu();
    }
    if (t.closest('[data-act="wipe"]')) {
      if (!(await askConfirm('<b>Effacer toutes les discussions ?</b>Les modèles téléchargés sont conservés.', 'Tout effacer', true))) return;
      await DB.clear(); newConversation(); closeSheet(); toast('Discussions effacées', 'trash');
    }
  });
}

function newConversation() {
  if (state.busy) stopGeneration();
  state.convId = null; state.msgs = [];
  lsDel('tetit.conv');
  renderThread();
  input.focus({ preventScroll: true });
}
async function openConversation(id) {
  if (state.busy) await stopGeneration();
  state.convId = id;
  lsSet('tetit.conv', id);
  state.msgs = (await DB.msgs(id)).sort((a, b) => a.createdAt - b.createdAt);
  renderThread();
}

/* ---------- Toast et confirmation ---------- */
let toastTimer = null;
function toast(msg, ic) {
  const el = $('#toast');
  el.classList.remove('show'); void el.offsetWidth;
  el.innerHTML = (ic ? icon(ic) : '') + `<span>${esc(msg)}</span>`;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2400);
}
function askConfirm(html, okLabel, danger = false) {
  return new Promise(resolve => {
    const wrap = document.createElement('div');
    wrap.className = 'confirm';
    wrap.innerHTML = `<div class="confirm-backdrop"></div>
      <div class="confirm-box" role="alertdialog" aria-modal="true">
        <div class="confirm-card"><p>${html}</p><button class="confirm-ok${danger ? ' danger' : ''}">${esc(okLabel)}</button></div>
        <button class="confirm-cancel">Annuler</button>
      </div>`;
    document.body.appendChild(wrap);
    requestAnimationFrame(() => requestAnimationFrame(() => wrap.classList.add('show')));
    const done = v => { wrap.classList.remove('show'); setTimeout(() => wrap.remove(), 300); resolve(v); };
    $('.confirm-ok', wrap).onclick = () => done(true);
    $('.confirm-cancel', wrap).onclick = () => done(false);
    $('.confirm-backdrop', wrap).onclick = () => done(false);
  });
}

/* ---------- Évènements ---------- */
$('#menu-btn').innerHTML = icon('menu');
$('#new-btn').innerHTML = icon('compose');
$('.chev').innerHTML = icon('chevDown');
modesEl.querySelector('[data-mode="chat"]').innerHTML = `${icon('chat')}Chat`;
modesEl.querySelector('[data-mode="image"]').innerHTML = `${icon('image')}Image`;

$('#menu-btn').addEventListener('click', openMenu);
$('#new-btn').addEventListener('click', newConversation);
$('#model-chip').addEventListener('click', () => openPicker(state.mode));
modesEl.addEventListener('click', e => {
  const b = e.target.closest('.mode');
  if (b && !state.busy) setMode(b.dataset.mode);
});
$('#composer').addEventListener('submit', e => {
  e.preventDefault();
  if (state.busy) stopGeneration(); else send(input.value);
});
input.addEventListener('input', () => { autosize(); updateSend(); });
input.addEventListener('keydown', e => {
  if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); $('#composer').requestSubmit(); }
});

// Clavier iOS : on cale la hauteur de l'app sur la zone réellement visible
if (window.visualViewport) {
  const fit = () => {
    document.querySelector('.shell').style.height = `${window.visualViewport.height}px`;
    window.scrollTo(0, 0);
  };
  visualViewport.addEventListener('resize', fit);
  fit();
}

if (DEMO) window.__tetit = { detectIntent, imagePrompt }; // pour les tests

/* ---------- Démarrage ---------- */
(async function init() {
  renderHeader();
  updateSend();
  try {
    const cat = await (await fetch('models.json')).json();
    state.catalog.chat = cat.chat.map(m => ({ ...m, kind: 'chat' }));
    state.catalog.image = cat.image.map(m => ({ ...m, kind: 'image' }));
  } catch {
    toast('Impossible de charger la liste des modèles');
  }
  state.gpu = DEMO ? { webgpu: true, f16: true, worker: true, name: 'Démo' } : await detectGPU();

  if (DEMO) {
    settings.chatModel ||= 'Llama-3.2-1B-Instruct-q4f16_1-MLC';
    settings.imageModel ||= 'janus-pro-1b';
    downloaded.add(settings.chatModel); downloaded.add(settings.imageModel);
  } else {
    // Premier modèle conseillé selon le téléphone
    if (!settings.chatModel) settings.chatModel = state.gpu.f16 ? 'Llama-3.2-1B-Instruct-q4f16_1-MLC' : 'Llama-3.2-1B-Instruct-q4f32_1-MLC';
    if (!settings.imageModel) settings.imageModel = 'janus-pro-1b';
    saveSettings();
    syncDownloaded().then(renderHeader);
  }

  const lastConv = lsGet('tetit.conv', null);
  if (lastConv) await openConversation(lastConv).catch(() => newConversation());
  else renderThread();
  renderHeader();

  // Safari a-t-il planté pendant un chargement ?
  const crashed = lsGet('tetit.loading', null);
  if (crashed) {
    lsDel('tetit.loading');
    const m = [...state.catalog.chat, ...state.catalog.image].find(x => x.id === crashed);
    if (m) notice(`<b>${esc(m.name)} a fait fermer Safari.</b> Le téléphone n'avait sans doute pas assez de mémoire. Essaie un modèle plus léger.`, {
      icon: 'alert', error: true, actions: `<button class="btn" data-act="pick" data-kind="${m.kind}">${icon('sparkle')}Choisir un autre modèle</button>`,
    });
  }

  if (navigator.storage?.persist) navigator.storage.persist().catch(() => {});
  if ('serviceWorker' in navigator && location.protocol !== 'file:' && !DEMO) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
})();
