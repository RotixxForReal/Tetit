'use strict';

/* =========================================================
   Échéance — ne laisse plus rien expirer en douce.
   100 % local : aucune donnée ne quitte l'appareil.
   ========================================================= */

/* ---------- Données de référence ---------- */
const CATEGORIES = {
  papiers:     { label: 'Papiers',     emoji: '🪪', color: '#5E5CE6' },
  abonnements: { label: 'Abonnements', emoji: '💳', color: '#FF375F' },
  garanties:   { label: 'Garanties',   emoji: '🧾', color: '#FF9F0A' },
  vehicule:    { label: 'Véhicule',    emoji: '🚗', color: '#0A84FF' },
  sante:       { label: 'Santé',       emoji: '🩺', color: '#30D158' },
  maison:      { label: 'Maison',      emoji: '🏠', color: '#BF5AF2' },
  autre:       { label: 'Autre',       emoji: '📌', color: '#8E8E93' },
};

// n/u : durée par défaut (d = jours, m = mois, y = ans)
const TEMPLATES = [
  { id: 'cni',        cat: 'papiers',     title: "Carte d'identité",       n: 10, u: 'y', start: 'Délivrée le', hint: "Valable 10 ans (les anciennes cartes délivrées entre 2004 et 2021 à un adulte : 15 ans)." },
  { id: 'passeport',  cat: 'papiers',     title: 'Passeport',              n: 10, u: 'y', start: 'Délivré le', hint: "Renouvelle-le au moins 3 mois avant un voyage : les délais en mairie peuvent être longs." },
  { id: 'permis',     cat: 'papiers',     title: 'Permis de conduire',     n: 15, u: 'y', start: 'Délivré le', hint: "Le titre au format carte de crédit est valable 15 ans." },
  { id: 'sejour',     cat: 'papiers',     title: 'Titre de séjour',        n: 1,  u: 'y', start: 'Délivré le', hint: "Demande le renouvellement 2 à 4 mois avant l'expiration." },
  { id: 'essai',      cat: 'abonnements', title: 'Essai gratuit',          n: 30, u: 'd', start: 'Commencé le', hint: "Tu seras prévenu avant que l'essai devienne payant. Pense à résilier !" },
  { id: 'mensuel',    cat: 'abonnements', title: 'Abonnement mensuel',     n: 1,  u: 'm', start: 'Dernier paiement', recurring: true },
  { id: 'annuel',     cat: 'abonnements', title: 'Abonnement annuel',      n: 1,  u: 'y', start: 'Dernier paiement', recurring: true, hint: "Beaucoup d'abonnements annuels se reconduisent tacitement : tu peux résilier avant la date." },
  { id: 'garantie',   cat: 'garanties',   title: 'Garantie légale',        n: 2,  u: 'y', start: 'Acheté le', hint: "En Europe, tout produit neuf est garanti 2 ans. Garde une photo du ticket !" },
  { id: 'garantie-c', cat: 'garanties',   title: 'Garantie constructeur',  n: 1,  u: 'y', start: 'Acheté le' },
  { id: 'retour',     cat: 'garanties',   title: 'Délai de retour',        n: 14, u: 'd', start: 'Reçu le', hint: "Achat en ligne : 14 jours de rétractation à partir de la réception." },
  { id: 'ct',         cat: 'vehicule',    title: 'Contrôle technique',     n: 2,  u: 'y', start: 'Dernier contrôle' },
  { id: 'assu-auto',  cat: 'vehicule',    title: 'Assurance auto',         n: 1,  u: 'y', start: 'Souscrite le', recurring: true },
  { id: 'vidange',    cat: 'vehicule',    title: 'Entretien / vidange',    n: 1,  u: 'y', start: 'Dernier entretien', recurring: true },
  { id: 'ordonnance', cat: 'sante',       title: 'Ordonnance',             n: 3,  u: 'm', start: 'Prescrite le' },
  { id: 'vaccin',     cat: 'sante',       title: 'Rappel de vaccin',       n: 10, u: 'y', start: 'Dernière injection' },
  { id: 'dentiste',   cat: 'sante',       title: 'Contrôle dentiste',      n: 1,  u: 'y', start: 'Dernière visite', recurring: true },
  { id: 'assu-hab',   cat: 'maison',      title: 'Assurance habitation',   n: 1,  u: 'y', start: 'Souscrite le', recurring: true },
  { id: 'chaudiere',  cat: 'maison',      title: 'Entretien chaudière',    n: 1,  u: 'y', start: 'Dernier entretien', recurring: true, hint: "L'entretien annuel d'une chaudière est obligatoire en France." },
  { id: 'detecteur',  cat: 'maison',      title: 'Pile détecteur de fumée', n: 1, u: 'y', start: 'Changée le', recurring: true },
  { id: 'perso',      cat: 'autre',       title: 'Personnalisé',           n: null, u: null, start: 'Date de départ' },
];
const TPL = Object.fromEntries(TEMPLATES.map(t => [t.id, t]));
const UNITS = { d: ['jour', 'jours'], m: ['mois', 'mois'], y: ['an', 'ans'] };

/* ---------- Utilitaires ---------- */
const $ = (sel, el = document) => el.querySelector(sel);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => (self.crypto && crypto.randomUUID) ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
const norm = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const IS_IOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const IS_STANDALONE = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
const ISO_RE = /^\d{4}-\d{2}-\d{2}$/;

function lsGet(k) { try { return localStorage.getItem(k); } catch { return null; } }
function lsSet(k, v) { try { localStorage.setItem(k, v); } catch { /* stockage indisponible */ } }

/* ---------- Dates ---------- */
const pad = n => String(n).padStart(2, '0');
const toISO = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const fromISO = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const todayDate = () => { const t = new Date(); return new Date(t.getFullYear(), t.getMonth(), t.getDate()); };
const todayISO = () => toISO(todayDate());

function addDuration(iso, n, u) {
  const d = fromISO(iso);
  if (u === 'd') { d.setDate(d.getDate() + n); return toISO(d); }
  const months = u === 'm' ? n : n * 12;
  const day = d.getDate();
  d.setDate(1);
  d.setMonth(d.getMonth() + months);
  const last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  d.setDate(Math.min(day, last)); // 31 janv. + 1 mois → 28/29 févr.
  return toISO(d);
}
const daysUntil = iso => Math.round((fromISO(iso) - todayDate()) / 86400000);

const DATE_FMT = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
const DAY_FMT = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
const MONEY = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' });
const MONEY0 = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });
const fmtDate = iso => DATE_FMT.format(fromISO(iso));
const durLabel = (n, u) => (n && u) ? `${n} ${n > 1 ? UNITS[u][1] : UNITS[u][0]}` : 'Date libre';

function span(n) { // n ≥ 1 jours → texte lisible
  if (n === 1) return '1 jour';
  if (n <= 60) return `${n} jours`;
  if (n < 730) return `${Math.round(n / 30.44)} mois`;
  const y = Math.floor(n / 365.25);
  const m = Math.round((n - y * 365.25) / 30.44);
  return (m > 0 && m < 12) ? `${y} ans et ${m} mois` : `${y} ans`;
}
function status(d) {
  if (d < 0) return 'expired';
  if (d <= 7) return 'urgent';
  if (d <= 30) return 'soon';
  return 'ok';
}
function relShort(it) {
  const d = daysUntil(it.due);
  if (d < 0) return it.recurring ? 'En retard' : 'Expiré';
  if (d === 0) return "Aujourd'hui";
  if (d === 1) return 'Demain';
  if (d <= 60) return `${d} j`;
  if (d < 730) return `${Math.round(d / 30.44)} mois`;
  return `${Math.floor(d / 365.25)} ans`;
}
function relLong(it) {
  const d = daysUntil(it.due);
  const r = it.recurring;
  if (d < 0) return `${r ? 'Renouvellement passé' : 'Expiré'} depuis ${span(-d)}`;
  if (d === 0) return r ? "Se renouvelle aujourd'hui" : "Expire aujourd'hui";
  if (d === 1) return r ? 'Se renouvelle demain' : 'Expire demain';
  return `${r ? 'Se renouvelle' : 'Expire'} dans ${span(d)}`;
}
function annualCost(it) {
  if (!it.price || !it.recurring || !it.n || !it.u) return 0;
  const perYear = it.u === 'd' ? 365 / it.n : it.u === 'm' ? 12 / it.n : 1 / it.n;
  return it.price * perYear;
}
function priceLabel(it) {
  if (!it.price) return '';
  if (it.recurring && it.n && it.u) {
    const per = it.n === 1 ? (it.u === 'd' ? 'jour' : it.u === 'm' ? 'mois' : 'an') : durLabel(it.n, it.u);
    return `${MONEY.format(it.price)} / ${per}`;
  }
  return MONEY.format(it.price);
}

/* ---------- Stockage (IndexedDB) ---------- */
const DB = (() => {
  let dbp = null;
  function open() {
    if (!dbp) {
      dbp = new Promise((resolve, reject) => {
        const r = indexedDB.open('echeance', 1);
        r.onupgradeneeded = () => {
          const db = r.result;
          if (!db.objectStoreNames.contains('items')) db.createObjectStore('items', { keyPath: 'id' });
          if (!db.objectStoreNames.contains('photos')) db.createObjectStore('photos');
        };
        r.onsuccess = () => resolve(r.result);
        r.onerror = () => reject(r.error);
      });
    }
    return dbp;
  }
  function run(store, mode, fn) {
    return open().then(db => new Promise((resolve, reject) => {
      const t = db.transaction(store, mode);
      const req = fn(t.objectStore(store));
      t.oncomplete = () => resolve(req ? req.result : undefined);
      t.onerror = t.onabort = () => reject(t.error);
    }));
  }
  return {
    all: () => run('items', 'readonly', s => s.getAll()),
    put: item => run('items', 'readwrite', s => s.put(item)),
    del: id => run('items', 'readwrite', s => s.delete(id)),
    getPhoto: id => run('photos', 'readonly', s => s.get(id)),
    putPhoto: (id, blob) => run('photos', 'readwrite', s => s.put(blob, id)),
    delPhoto: id => run('photos', 'readwrite', s => s.delete(id)),
    clear: () => Promise.all([run('items', 'readwrite', s => s.clear()), run('photos', 'readwrite', s => s.clear())]),
  };
})();

/* ---------- État ---------- */
const state = { items: [], filter: 'all', query: '' };
const objectURLs = new Set();
function objURL(blob) { const u = URL.createObjectURL(blob); objectURLs.add(u); return u; }
function revokeAll() { objectURLs.forEach(u => URL.revokeObjectURL(u)); objectURLs.clear(); }

async function loadItems() {
  state.items = (await DB.all()).filter(i => i && ISO_RE.test(i.due));
}
async function saveItem(it) {
  await DB.put(it);
  const i = state.items.findIndex(x => x.id === it.id);
  if (i >= 0) state.items[i] = it; else state.items.push(it);
  render();
}
async function removeItem(id) {
  await DB.del(id);
  await DB.delPhoto(id);
  state.items = state.items.filter(x => x.id !== id);
  render();
}

/* ---------- Rendu principal ---------- */
function render() {
  $('#today').textContent = DAY_FMT.format(new Date());
  renderSummary();
  renderChips();
  renderList();
  updateBadge();
}

function renderSummary() {
  const el = $('#summary');
  const items = state.items;
  if (!items.length) { el.hidden = true; return; }
  el.hidden = false;
  const expired = items.filter(i => daysUntil(i.due) < 0).length;
  const soon = items.filter(i => { const d = daysUntil(i.due); return d >= 0 && d <= 30; }).length;
  const todo = expired + soon;
  const yearly = items.reduce((s, i) => s + annualCost(i), 0);
  const cls = expired ? 'alert' : soon ? 'warn' : 'good';
  const todoText = todo === 0
    ? 'Tout est à jour pour les 30 prochains jours'
    : `à traiter sous 30 jours${expired ? ` · dont ${expired} en retard` : ''}`;
  el.innerHTML = `
    <div class="stat ${cls}"><b>${todo === 0 ? '✓' : todo}</b><span>${todoText}</span></div>
    <div class="stat"><b>${yearly ? MONEY0.format(yearly) : '—'}</b><span>${yearly ? 'de frais récurrents par an' : 'Ajoute un prix à tes abonnements pour voir le total'}</span></div>`;
}

function renderChips() {
  const el = $('#chips');
  const counts = {};
  state.items.forEach(i => { counts[i.cat] = (counts[i.cat] || 0) + 1; });
  const cats = Object.keys(CATEGORIES).filter(c => counts[c]);
  if (state.filter !== 'all' && !counts[state.filter]) state.filter = 'all';
  if (cats.length < 2) { el.hidden = true; el.innerHTML = ''; return; }
  el.hidden = false;
  el.innerHTML = [`<button class="chip" data-cat="all" aria-pressed="${state.filter === 'all'}">Tout<small>${state.items.length}</small></button>`]
    .concat(cats.map(c => `<button class="chip" data-cat="${c}" aria-pressed="${state.filter === c}">${CATEGORIES[c].emoji} ${CATEGORIES[c].label}<small>${counts[c]}</small></button>`))
    .join('');
}

const GROUPS = [
  { key: 'expired', label: 'En retard', test: d => d < 0 },
  { key: 'week', label: 'Cette semaine', test: d => d <= 7 },
  { key: 'month', label: 'Dans le mois', test: d => d <= 30 },
  { key: 'quarter', label: 'Dans les 3 mois', test: d => d <= 90 },
  { key: 'year', label: "Dans l'année", test: d => d <= 365 },
  { key: 'later', label: 'Plus tard', test: () => true },
];

function rowHTML(it) {
  const cat = CATEGORIES[it.cat] || CATEGORIES.autre;
  const d = daysUntil(it.due);
  const sub = [fmtDate(it.due), priceLabel(it)].filter(Boolean).join(' · ');
  return `<button class="row" data-id="${esc(it.id)}">
    <span class="ico" style="--c:${cat.color}" aria-hidden="true">${cat.emoji}</span>
    <span class="row-main"><span class="row-title">${esc(it.title)}</span><span class="row-sub">${esc(sub)}</span></span>
    <span class="pill s-${status(d)}">${relShort(it)}</span>
  </button>`;
}

function renderList() {
  const el = $('#list');
  const search = $('#search').closest('.search');
  if (!state.items.length) {
    search.hidden = true;
    el.innerHTML = `
      <div class="empty">
        <div class="big">⏳</div>
        <h2>Plus rien n'expire en douce</h2>
        <p>Papiers, essais gratuits, garanties, contrôle technique… Ajoute tes dates une fois, Échéance te prévient à temps.</p>
        <div class="quick">
          ${['passeport', 'essai', 'garantie', 'ct'].map(tplButton).join('')}
        </div>
        <button class="link-btn" data-act="all-templates">Voir tous les modèles</button>
      </div>`;
    return;
  }
  search.hidden = false;
  const q = norm(state.query.trim());
  const items = state.items
    .filter(i => state.filter === 'all' || i.cat === state.filter)
    .filter(i => !q || norm(i.title).includes(q) || norm(i.notes).includes(q))
    .sort((a, b) => a.due.localeCompare(b.due) || a.title.localeCompare(b.title, 'fr'));

  if (!items.length) {
    el.innerHTML = `<div class="empty"><div class="big">🔍</div><h2>Aucun résultat</h2><p>Essaie un autre mot ou une autre catégorie.</p></div>`;
    return;
  }
  const buckets = GROUPS.map(g => ({ ...g, items: [] }));
  for (const it of items) {
    const d = daysUntil(it.due);
    buckets.find(b => b.test(d)).items.push(it);
  }
  el.innerHTML = buckets.filter(b => b.items.length).map(b => `
    <h2 class="section-title ${b.key === 'expired' ? 'expired' : ''}"><span>${b.label}</span><span>${b.items.length}</span></h2>
    <div class="list">${b.items.map(rowHTML).join('')}</div>`).join('');
}

function tplButton(id) {
  const t = TPL[id];
  const cat = CATEGORIES[t.cat];
  return `<button class="tpl" data-tpl="${t.id}">
    <span class="ico" style="--c:${cat.color}" aria-hidden="true">${cat.emoji}</span>
    <span class="t">${esc(t.title)}<small>${durLabel(t.n, t.u)}</small></span>
  </button>`;
}

function updateBadge() {
  const n = state.items.filter(i => daysUntil(i.due) <= 7).length;
  try {
    if ('setAppBadge' in navigator) {
      (n ? navigator.setAppBadge(n) : navigator.clearAppBadge()).catch(() => {});
    }
  } catch { /* non pris en charge */ }
}

/* ---------- Feuilles ---------- */
const sheetRoot = $('#sheet-root');
let sheetCloseTimer = null;

function openSheet(html, label) {
  clearTimeout(sheetCloseTimer);
  revokeAll();
  const already = sheetRoot.classList.contains('show');
  sheetRoot.innerHTML = `<div class="backdrop" data-act="close"></div><div class="sheet" role="dialog" aria-modal="true" aria-label="${esc(label)}">${html}</div>`;
  sheetRoot.classList.add('open');
  if (already) sheetRoot.classList.add('show');
  else requestAnimationFrame(() => requestAnimationFrame(() => sheetRoot.classList.add('show')));
  document.body.style.overflow = 'hidden';
  return $('.sheet', sheetRoot);
}
function closeSheet() {
  sheetRoot.classList.remove('show');
  document.body.style.overflow = '';
  sheetCloseTimer = setTimeout(() => {
    sheetRoot.classList.remove('open');
    sheetRoot.innerHTML = '';
    revokeAll();
  }, 300);
}
document.addEventListener('keydown', e => { if (e.key === 'Escape' && sheetRoot.classList.contains('open')) closeSheet(); });

/* ---------- Choix d'un modèle ---------- */
function openTemplates() {
  const byCat = Object.keys(CATEGORIES).map(c => {
    const list = TEMPLATES.filter(t => t.cat === c);
    if (!list.length) return '';
    return `<h3 class="cat-title">${CATEGORIES[c].label}</h3><div class="tpl-grid">${list.map(t => tplButton(t.id)).join('')}</div>`;
  }).join('');
  const sheet = openSheet(`
    <header class="sheet-head"><button class="link" data-act="close">Annuler</button><h2>Que veux-tu suivre ?</h2><span></span></header>
    ${byCat}`, 'Choisir un modèle');
  sheet.addEventListener('click', e => {
    const b = e.target.closest('[data-tpl]');
    if (b) openForm(null, TPL[b.dataset.tpl]);
  });
}

/* ---------- Formulaire ---------- */
function openForm(existing, tpl) {
  const t = tpl || TPL[existing?.tpl] || TPL.perso;
  const it = existing ? { ...existing } : {
    id: uid(), tpl: t.id, title: t.id === 'perso' ? '' : t.title, cat: t.cat,
    start: t.n ? todayISO() : '', n: t.n || null, u: t.u || 'm', recurring: !!t.recurring,
    price: null, notes: '', due: t.n ? addDuration(todayISO(), t.n, t.u) : '', hasPhoto: false, createdAt: Date.now(),
  };
  let newPhoto = null;
  let photoRemoved = false;

  const catOptions = Object.entries(CATEGORIES)
    .map(([k, c]) => `<option value="${k}" ${k === it.cat ? 'selected' : ''}>${c.emoji} ${c.label}</option>`).join('');
  const unitOptions = Object.entries(UNITS)
    .map(([k, l]) => `<option value="${k}" ${k === (it.u || 'm') ? 'selected' : ''}>${l[1]}</option>`).join('');

  const sheet = openSheet(`
    <header class="sheet-head">
      <button class="link" data-act="${existing ? 'back-detail' : 'back'}">${existing ? 'Annuler' : 'Modèles'}</button>
      <h2>${existing ? 'Modifier' : 'Nouvelle échéance'}</h2>
      <button class="link strong" data-act="save">OK</button>
    </header>
    <form id="form" novalidate autocomplete="off">
      <div class="group">
        <label class="field"><span>Nom</span><input name="title" value="${esc(it.title)}" placeholder="Ex. Passeport de Léa" maxlength="80" enterkeyhint="done"></label>
        <label class="field"><span>Catégorie</span><select name="cat">${catOptions}</select></label>
      </div>

      <div class="group">
        <label class="field"><span>${esc(t.start || 'Date de départ')}</span><input type="date" name="start" value="${esc(it.start || '')}"></label>
        <div class="field"><span>Durée</span>
          <div class="dur">
            <input name="n" type="text" inputmode="numeric" pattern="[0-9]*" value="${it.n || ''}" placeholder="—" aria-label="Durée">
            <select name="u" aria-label="Unité">${unitOptions}</select>
          </div>
        </div>
        <label class="field"><span>Échéance</span><input type="date" name="due" value="${esc(it.due || '')}" required></label>
        <label class="field"><span>Se renouvelle</span><input type="checkbox" class="toggle" name="recurring" role="switch" ${it.recurring ? 'checked' : ''}></label>
      </div>
      <p class="group-note">L'échéance se calcule toute seule à partir de la date et de la durée. Tu peux aussi la choisir directement.</p>

      <div class="group">
        <label class="field"><span id="price-label">Prix</span><input name="price" type="text" inputmode="decimal" value="${it.price ? String(it.price).replace('.', ',') : ''}" placeholder="Facultatif"></label>
        <label class="field stack"><span>Notes</span><textarea name="notes" rows="2" maxlength="1000" placeholder="N° de contrat, magasin, où est rangé le document…">${esc(it.notes)}</textarea></label>
      </div>

      <div class="group">
        <div class="photo-box">
          <img id="photo-preview" alt="Photo du document" hidden>
          <div class="photo-actions">
            <button type="button" class="btn small" data-act="pick-photo">📷 <span id="photo-btn-label">Photo du document</span></button>
            <button type="button" class="btn small danger" data-act="remove-photo" hidden>Retirer</button>
          </div>
          <input type="file" name="photo" accept="image/*" hidden>
        </div>
      </div>
      ${t.hint && !existing ? `<p class="hint">💡 ${esc(t.hint)}</p>` : ''}
      <button type="submit" class="btn primary">${existing ? 'Enregistrer' : 'Ajouter'}</button>
    </form>`, existing ? 'Modifier' : 'Nouvelle échéance');

  const f = $('#form', sheet);
  const E = f.elements;
  const preview = $('#photo-preview', sheet);
  const removeBtn = $('[data-act="remove-photo"]', sheet);
  const photoLabel = $('#photo-btn-label', sheet);

  const showPhoto = blob => {
    if (blob) {
      preview.src = objURL(blob); preview.hidden = false;
      removeBtn.hidden = false; photoLabel.textContent = 'Changer';
    } else {
      preview.hidden = true; preview.removeAttribute('src');
      removeBtn.hidden = true; photoLabel.textContent = 'Photo du document';
    }
  };
  if (it.hasPhoto) DB.getPhoto(it.id).then(b => b && !newPhoto && !photoRemoved && showPhoto(b)).catch(() => {});

  const updatePriceLabel = () => {
    const n = parseInt(E.n.value, 10);
    const per = n === 1 ? (E.u.value === 'd' ? 'jour' : E.u.value === 'm' ? 'mois' : 'an') : durLabel(n, E.u.value);
    $('#price-label', sheet).textContent = (E.recurring.checked && n > 0) ? `Prix / ${per}` : 'Prix (€)';
  };
  const recompute = () => {
    const n = parseInt(E.n.value, 10);
    if (E.start.value && n > 0) E.due.value = addDuration(E.start.value, n, E.u.value);
    updatePriceLabel();
  };
  E.start.addEventListener('change', recompute);
  E.n.addEventListener('input', () => { E.n.value = E.n.value.replace(/\D/g, '').slice(0, 4); recompute(); });
  E.u.addEventListener('change', recompute);
  E.recurring.addEventListener('change', updatePriceLabel);
  updatePriceLabel();

  E.photo.addEventListener('change', async () => {
    const file = E.photo.files && E.photo.files[0];
    if (!file) return;
    try {
      newPhoto = await resizeImage(file);
      photoRemoved = false;
      showPhoto(newPhoto);
    } catch {
      toast("Impossible de lire cette image");
    }
    E.photo.value = '';
  });

  async function submit() {
    const title = E.title.value.trim();
    if (!title) { toast('Donne un nom à cette échéance'); E.title.focus(); return; }
    if (!ISO_RE.test(E.due.value)) { toast("Choisis une date d'échéance"); return; }
    const n = parseInt(E.n.value, 10);
    const price = parseFloat(E.price.value.replace(/\s/g, '').replace(',', '.'));
    Object.assign(it, {
      title,
      cat: CATEGORIES[E.cat.value] ? E.cat.value : 'autre',
      start: ISO_RE.test(E.start.value) ? E.start.value : '',
      n: n > 0 ? n : null,
      u: n > 0 ? E.u.value : null,
      recurring: E.recurring.checked,
      price: price > 0 ? Math.round(price * 100) / 100 : null,
      notes: E.notes.value.trim(),
      due: E.due.value,
      updatedAt: Date.now(),
    });
    try {
      if (newPhoto) { await DB.putPhoto(it.id, newPhoto); it.hasPhoto = true; }
      else if (photoRemoved) { await DB.delPhoto(it.id); it.hasPhoto = false; }
      await saveItem(it);
    } catch {
      toast("Échec de l'enregistrement : espace de stockage plein ?");
      return;
    }
    if (existing) { openDetail(it.id); toast('Modifications enregistrées'); }
    else { closeSheet(); toast(`« ${it.title} » ajouté ✓`); }
  }

  f.addEventListener('submit', e => { e.preventDefault(); submit(); });
  sheet.addEventListener('click', e => {
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (act === 'save') submit();
    else if (act === 'back') openTemplates();
    else if (act === 'back-detail') openDetail(it.id);
    else if (act === 'pick-photo') E.photo.click();
    else if (act === 'remove-photo') { newPhoto = null; photoRemoved = true; showPhoto(null); }
  });
  if (!existing && t.id === 'perso') setTimeout(() => E.title.focus(), 350);
}

async function resizeImage(file, max = 1600) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((resolve, reject) => {
      const i = new Image();
      i.onload = () => resolve(i);
      i.onerror = reject;
      i.src = url;
    });
    const scale = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(img.naturalWidth * scale));
    c.height = Math.max(1, Math.round(img.naturalHeight * scale));
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    return await new Promise(resolve => c.toBlob(b => resolve(b || file), 'image/jpeg', 0.82));
  } finally {
    URL.revokeObjectURL(url);
  }
}

/* ---------- Détail ---------- */
function openDetail(id) {
  const it = state.items.find(x => x.id === id);
  if (!it) { closeSheet(); return; }
  const cat = CATEGORIES[it.cat] || CATEGORIES.autre;
  const d = daysUntil(it.due);
  const yearly = annualCost(it);
  const rows = [
    ['Catégorie', `${cat.emoji} ${cat.label}`],
    it.start ? [(TPL[it.tpl]?.start) || 'Date de départ', fmtDate(it.start)] : null,
    it.n ? ['Durée', durLabel(it.n, it.u)] : null,
    ['Renouvellement', it.recurring ? 'Automatique' : 'Non'],
    it.price ? ['Prix', priceLabel(it)] : null,
    yearly && !(it.n === 1 && it.u === 'y') ? ['Coût annuel', MONEY.format(yearly)] : null,
  ].filter(Boolean);
  const canRenew = it.n && it.u;
  const renewLabel = it.recurring ? "↻ Passer à l'échéance suivante" : "↻ C'est renouvelé";

  const sheet = openSheet(`
    <header class="sheet-head"><span></span><h2></h2><button class="link strong" data-act="close">OK</button></header>
    <div class="hero">
      <div class="ico" style="--c:${cat.color}" aria-hidden="true">${cat.emoji}</div>
      <h3>${esc(it.title)}</h3>
      <span class="pill s-${status(d)}">${relLong(it)}</span>
      <p class="date">le ${fmtDate(it.due)}</p>
    </div>
    <div class="group">${rows.map(([k, v]) => `<div class="kv"><span>${esc(k)}</span><span>${esc(v)}</span></div>`).join('')}</div>
    ${it.notes ? `<p class="group-label">Notes</p><div class="group"><div class="notes">${esc(it.notes)}</div></div>` : ''}
    ${it.hasPhoto ? `<p class="group-label">Document</p><div class="group"><div class="photo-view"><img id="detail-photo" alt="Photo du document"></div></div>` : ''}
    <button class="btn primary" data-act="calendar">📅 Me rappeler dans Calendrier</button>
    ${canRenew ? `<button class="btn" data-act="renew">${renewLabel}</button>` : ''}
    <button class="btn" data-act="edit">Modifier</button>
    <button class="btn danger" data-act="delete">Supprimer</button>`, it.title);

  if (it.hasPhoto) {
    DB.getPhoto(it.id).then(b => {
      const img = $('#detail-photo', sheet);
      if (b && img) img.src = objURL(b);
    }).catch(() => {});
  }

  sheet.addEventListener('click', async e => {
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (act === 'calendar') {
      if (d < 0) { toast('Cette date est déjà passée'); return; }
      openCalendarFile(buildICS([it]), `${slug(it.title)}.ics`);
    } else if (act === 'renew') {
      const next = { ...it, updatedAt: Date.now() };
      if (it.recurring) {
        next.start = it.due;
        next.due = addDuration(it.due, it.n, it.u);
        while (daysUntil(next.due) < 0) { next.start = next.due; next.due = addDuration(next.due, it.n, it.u); }
      } else {
        next.start = todayISO();
        next.due = addDuration(next.start, it.n, it.u);
      }
      await saveItem(next);
      openDetail(it.id);
      toast(`Prochaine échéance : ${fmtDate(next.due)}`);
    } else if (act === 'edit') {
      openForm(it);
    } else if (act === 'delete') {
      if (confirm(`Supprimer « ${it.title} » ?`)) {
        await removeItem(it.id);
        closeSheet();
        toast('Supprimé');
      }
    }
  });
}

/* ---------- Calendrier (.ics) ---------- */
const slug = s => norm(s).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'echeance';
const icsEscape = s => String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
function icsFold(line) {
  const enc = new TextEncoder();
  let out = '', cur = '', bytes = 0;
  for (const ch of line) {
    const b = enc.encode(ch).length;
    if (bytes + b > (out ? 74 : 75)) { out += cur + '\r\n '; cur = ''; bytes = 0; }
    cur += ch; bytes += b;
  }
  return out + cur;
}
function icsEvent(it) {
  const day = fromISO(it.due);
  const next = new Date(day); next.setDate(day.getDate() + 1);
  const ymd = x => toISO(x).replace(/-/g, '');
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const cat = CATEGORIES[it.cat] || CATEGORIES.autre;
  const left = daysUntil(it.due);
  const summary = `${cat.emoji} ${it.title} — ${it.recurring ? 'renouvellement' : 'expiration'}`;
  const desc = [
    it.recurring ? 'Renouvellement prévu ce jour.' : 'Expire ce jour.',
    it.price ? `Montant : ${priceLabel(it)}` : '',
    it.notes || '',
    '— Échéance',
  ].filter(Boolean).join('\n');
  // Rappels à 9 h : 30 jours avant, 7 jours avant, la veille et le jour même.
  const alarms = [];
  const alarm = (trigger, label) => alarms.push('BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${icsEscape(`${label} : ${it.title}`)}`, `TRIGGER:${trigger}`, 'END:VALARM');
  for (const [n, label] of [[30, 'Dans 30 jours'], [7, 'Dans 7 jours'], [1, 'Demain']]) {
    if (left > n) alarm(n === 1 ? '-PT15H' : `-P${n - 1}DT15H`, label);
  }
  if (left >= 0) alarm('PT9H', "Aujourd'hui");
  return [
    'BEGIN:VEVENT',
    `UID:${it.id}@echeance.app`,
    `DTSTAMP:${stamp}`,
    `DTSTART;VALUE=DATE:${ymd(day)}`,
    `DTEND;VALUE=DATE:${ymd(next)}`,
    `SUMMARY:${icsEscape(summary)}`,
    `DESCRIPTION:${icsEscape(desc)}`,
    'TRANSP:TRANSPARENT',
    ...alarms,
    'END:VEVENT',
  ];
}
function buildICS(items) {
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Echeance//FR', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'X-WR-CALNAME:Échéance', ...items.flatMap(icsEvent), 'END:VCALENDAR'];
  return lines.map(icsFold).join('\r\n') + '\r\n';
}
function openCalendarFile(text, name) {
  const blob = new Blob([text], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  if (IS_IOS) {
    // Sur iPhone, ouvrir le fichier affiche directement « Ajouter au Calendrier ».
    window.location.href = url;
  } else {
    const a = document.createElement('a');
    a.href = url; a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    toast('Ouvre le fichier téléchargé pour l\'ajouter à ton calendrier');
  }
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}

/* ---------- Sauvegarde ---------- */
const blobToDataURL = blob => new Promise((resolve, reject) => {
  const r = new FileReader();
  r.onload = () => resolve(r.result);
  r.onerror = () => reject(r.error);
  r.readAsDataURL(blob);
});

async function saveFile(blob, name) {
  const file = new File([blob], name, { type: blob.type });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file], title: name }); return true; }
    catch (e) { if (e.name === 'AbortError') return false; }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
  return true;
}

async function exportBackup() {
  const photos = {};
  for (const it of state.items) {
    if (!it.hasPhoto) continue;
    const b = await DB.getPhoto(it.id).catch(() => null);
    if (b) photos[it.id] = await blobToDataURL(b);
  }
  const data = { app: 'echeance', version: 1, exportedAt: new Date().toISOString(), items: state.items, photos };
  const ok = await saveFile(new Blob([JSON.stringify(data)], { type: 'application/json' }), `echeance-sauvegarde-${todayISO()}.json`);
  if (ok) { lsSet('lastBackup', todayISO()); toast('Sauvegarde exportée ✓'); }
}

function sanitizeItem(x) {
  if (!x || typeof x !== 'object' || !ISO_RE.test(x.due) || !String(x.title || '').trim()) return null;
  const n = parseInt(x.n, 10);
  const price = parseFloat(x.price);
  return {
    id: String(x.id || uid()).slice(0, 64),
    tpl: TPL[x.tpl] ? x.tpl : 'perso',
    title: String(x.title).trim().slice(0, 80),
    cat: CATEGORIES[x.cat] ? x.cat : 'autre',
    start: ISO_RE.test(x.start) ? x.start : '',
    n: n > 0 ? n : null,
    u: n > 0 && UNITS[x.u] ? x.u : null,
    recurring: !!x.recurring,
    price: price > 0 ? price : null,
    notes: String(x.notes || '').slice(0, 1000),
    due: x.due,
    hasPhoto: false,
    createdAt: Number(x.createdAt) || Date.now(),
    updatedAt: Date.now(),
  };
}

async function importBackup(file) {
  let data;
  try { data = JSON.parse(await file.text()); } catch { toast("Ce fichier n'est pas une sauvegarde valide"); return; }
  const list = Array.isArray(data?.items) ? data.items : null;
  if (!list) { toast("Ce fichier n'est pas une sauvegarde Échéance"); return; }
  let count = 0;
  for (const raw of list) {
    const it = sanitizeItem(raw);
    if (!it) continue;
    const src = data.photos && data.photos[raw.id];
    if (typeof src === 'string' && /^data:image\/(jpeg|png|webp|gif);base64,/.test(src)) {
      try {
        const blob = await (await fetch(src)).blob();
        await DB.putPhoto(it.id, blob);
        it.hasPhoto = true;
      } catch { /* photo ignorée */ }
    }
    await DB.put(it);
    count++;
  }
  await loadItems();
  render();
  closeSheet();
  toast(count ? `${count} échéance${count > 1 ? 's' : ''} importée${count > 1 ? 's' : ''} ✓` : 'Aucune échéance trouvée');
}

/* ---------- Réglages ---------- */
function openSettings() {
  const upcoming = state.items.filter(i => daysUntil(i.due) >= 0);
  const lastBackup = lsGet('lastBackup');
  const badgeSupported = 'setAppBadge' in navigator && 'Notification' in window;
  const badgeOn = badgeSupported && Notification.permission === 'granted';
  const sheet = openSheet(`
    <header class="sheet-head"><span></span><h2>Réglages</h2><button class="link strong" data-act="close">OK</button></header>

    <p class="group-label">Rappels</p>
    <button class="btn" data-act="cal-all" ${upcoming.length ? '' : 'disabled'}>📅 Tout ajouter au Calendrier (${upcoming.length})</button>
    <p class="group-note" style="margin-top:-4px">Ton iPhone te préviendra 30 jours, 7 jours et la veille de chaque échéance, même si l'app est fermée.</p>
    ${badgeSupported ? `<button class="btn" data-act="badge" ${badgeOn ? 'disabled' : ''}>${badgeOn ? '✓ Pastille activée sur l\'icône' : '🔴 Afficher une pastille sur l\'icône'}</button>
    <p class="group-note" style="margin-top:-4px">Le nombre d'échéances des 7 prochains jours s'affiche sur l'icône de l'app.</p>` : ''}

    <p class="group-label">Sauvegarde</p>
    <button class="btn" data-act="export" ${state.items.length ? '' : 'disabled'}>⬆️ Exporter mes données</button>
    <button class="btn" data-act="import">⬇️ Importer une sauvegarde</button>
    <input type="file" id="import-file" accept="application/json,.json" hidden>
    <p class="group-note" style="margin-top:-4px">${lastBackup ? `Dernière sauvegarde : ${fmtDate(lastBackup)}.` : 'Aucune sauvegarde pour l\'instant.'} Enregistre-la dans Fichiers ou iCloud Drive pour la retrouver sur un nouveau téléphone.</p>

    ${IS_IOS && !IS_STANDALONE ? `<p class="group-label">Installer sur l'iPhone</p>
    <div class="group"><ol class="steps">
      <li>Touche le bouton <b>Partager</b> en bas de Safari</li>
      <li>Choisis <b>Sur l'écran d'accueil</b></li>
      <li>Ouvre Échéance depuis son icône</li>
    </ol></div>
    <p class="group-note">Installée, l'app marche hors ligne et tes données sont mieux protégées.</p>` : ''}

    <p class="group-label">Confidentialité</p>
    <div class="group"><div class="notes">🔒 Tes données restent uniquement sur cet appareil. Pas de compte, pas de serveur, pas de pub, pas de pistage.</div></div>
    <button class="btn danger" data-act="wipe" ${state.items.length ? '' : 'disabled'}>Tout effacer</button>
    <p class="about">Échéance · version 1.0</p>`, 'Réglages');

  const fileInput = $('#import-file', sheet);
  fileInput.addEventListener('change', () => { const f = fileInput.files && fileInput.files[0]; if (f) importBackup(f); fileInput.value = ''; });

  sheet.addEventListener('click', async e => {
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (act === 'cal-all') openCalendarFile(buildICS(upcoming), 'echeance.ics');
    else if (act === 'export') exportBackup();
    else if (act === 'import') fileInput.click();
    else if (act === 'badge') {
      const p = await Notification.requestPermission().catch(() => 'denied');
      if (p === 'granted') { updateBadge(); toast('Pastille activée ✓'); openSettings(); }
      else toast(IS_IOS && !IS_STANDALONE ? "Installe d'abord l'app sur l'écran d'accueil" : 'Autorisation refusée');
    } else if (act === 'wipe') {
      if (confirm('Effacer toutes tes échéances et photos ? Cette action est définitive.')) {
        await DB.clear();
        state.items = [];
        render();
        closeSheet();
        toast('Toutes les données ont été effacées');
      }
    }
  });
}

/* ---------- Bannière d'installation ---------- */
function renderInstallBanner() {
  const el = $('#install-banner');
  if (!IS_IOS || IS_STANDALONE || lsGet('installDismissed')) { el.hidden = true; return; }
  el.hidden = false;
  el.innerHTML = `
    <strong>Installe Échéance sur ton iPhone</strong>
    <p>Touche <svg class="share-glyph" viewBox="0 0 24 24" width="17" height="17" aria-label="Partager"><path fill="currentColor" d="M12 2.5l4.2 4.2-1.4 1.4L13 6.3V15h-2V6.3L9.2 8.1 7.8 6.7 12 2.5ZM5 10h4v2H6v8h12v-8h-3v-2h4a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V11a1 1 0 0 1 1-1Z"/></svg> puis <b>« Sur l'écran d'accueil »</b>. L'app marchera hors ligne, comme une vraie.</p>
    <button class="close" aria-label="Fermer">✕</button>`;
  $('.close', el).addEventListener('click', () => { lsSet('installDismissed', '1'); el.hidden = true; });
}

/* ---------- Toast ---------- */
let toastTimer = null;
function toast(msg) {
  const el = $('#toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2600);
}

/* ---------- Évènements globaux ---------- */
sheetRoot.addEventListener('click', e => {
  if (e.target.closest('[data-act="close"]')) closeSheet();
});
$('#add-btn').addEventListener('click', openTemplates);
$('#settings-btn').addEventListener('click', openSettings);
$('#list').addEventListener('click', e => {
  const row = e.target.closest('[data-id]');
  if (row) return openDetail(row.dataset.id);
  const tpl = e.target.closest('[data-tpl]');
  if (tpl) return openForm(null, TPL[tpl.dataset.tpl]);
  if (e.target.closest('[data-act="all-templates"]')) openTemplates();
});
$('#chips').addEventListener('click', e => {
  const c = e.target.closest('[data-cat]');
  if (!c) return;
  state.filter = c.dataset.cat;
  renderChips();
  renderList();
});
$('#search').addEventListener('input', e => { state.query = e.target.value; renderList(); });

// Les jours passent : on recalcule quand l'app revient au premier plan.
let lastDay = todayISO();
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && todayISO() !== lastDay) { lastDay = todayISO(); render(); }
});

/* ---------- Démarrage ---------- */
(async function init() {
  renderInstallBanner();
  try {
    await loadItems();
  } catch {
    toast("Le stockage est indisponible (navigation privée ?)");
  }
  render();
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
})();
