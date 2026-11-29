// Shared shell: data, state, storage, modal, view switching and the extension hooks.
// Full app entry: main.js. Free web taster entry: taster.js (see scripts/build-taster.mjs).

/* ---------- Storage (best-effort; app works without it) ---------- */
export const store = {
  get(k, fallback) { try { return JSON.parse(localStorage.getItem(`arcana.${k}`)) ?? fallback; } catch { return fallback; } },
  set(k, v) { try { localStorage.setItem(`arcana.${k}`, JSON.stringify(v)); } catch { /* ignore */ } },
};

/* ---------- Data ---------- */
const [cardsJson, spreadsJson] = await Promise.all(
  ['cards', 'spreads'].map(f => fetch(`data/${f}.json`).then(r => r.json())));
export const deck = { cards: cardsJson.cards, byId: Object.fromEntries(cardsJson.cards.map(c => [c.id, c])) };
const allSpreads = spreadsJson.spreads;

/** Build-time options: `spreads` limits which spreads are offered (null = all). */
export const config = { spreads: null };
export const spreads = () => (config.spreads ? allSpreads.filter(s => config.spreads.includes(s.id)) : allSpreads);
export const spreadById = id => allSpreads.find(s => s.id === id) ?? allSpreads[1];
export const currentSpread = () => spreads().find(s => s.id === state.reading.spreadId) ?? spreads()[0];

/* ---------- State ---------- */
export const state = {
  view: 'read',
  settings: store.get('settings', {}),
  reading: { spreadId: 'three-card', placements: {}, selected: null, rated: [], ...store.get('reading', {}) },
  grimoireFilter: 'all',
};
export const saveReading = () => store.set('reading', state.reading);
export const saveSettings = () => store.set('settings', state.settings);

/* ---------- Extensions ----------
 * Optional features plug in as objects with any of these hooks:
 *   readBanner() → html            readPanel(spread, filled) → html
 *   readOverview(spread) → html    detailLinks(spread, posIndex) → html
 *   patterns(placed) → {title,text} cardTags(cardId) → html
 *   detailExtras(card) → html      detailActions(posIndex, card) → html
 *   grimoireMeta(card) → html      onReadClick(target) → true if handled
 *   onPlaced(posIndex, cardId, reversed) → true if it takes over the reveal
 *   onTab(view)
 */
export const ext = [];
export const collect = (hook, ...args) => ext.map(x => x[hook]?.(...args)).filter(Boolean);
export const handledBy = (hook, ...args) => ext.some(x => x[hook]?.(...args));

/* ---------- DOM helpers ---------- */
export const $ = (sel, root = document) => root.querySelector(sel);
export const cap = s => s[0].toUpperCase() + s.slice(1);
export const fmtDate = ms => {
  const d = new Date(ms);
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', ...(d.getFullYear() !== new Date().getFullYear() && { year: 'numeric' }) });
};
export const fmtDateTime = ms => `${fmtDate(ms)}, ${new Date(ms).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}`;

export const modal = $('#modal');
export function openModal(html, onMount) {
  $('.modal-body', modal).innerHTML = html;
  if (!modal.open) modal.showModal();
  onMount?.($('.modal-body', modal));
}

/* ---------- Views ---------- */
export const views = {};
export function render() { views[state.view]?.(); }
export function showView(view) {
  state.view = view;
  document.querySelectorAll('.tabs button').forEach(x => x.setAttribute('aria-selected', String(x.dataset.view === view)));
  document.querySelectorAll('.view').forEach(v => { v.hidden = v.id !== `view-${view}`; });
  render();
}

export function start() {
  if (!spreads().some(s => s.id === state.reading.spreadId)) {
    state.reading = { ...state.reading, spreadId: spreads()[0].id, placements: {}, selected: null, rated: [] };
    saveReading();
  }
  document.querySelectorAll('.tabs button').forEach(b => b.addEventListener('click', () => {
    ext.forEach(x => x.onTab?.(b.dataset.view));
    showView(b.dataset.view);
  }));
  modal.addEventListener('click', e => { if (e.target === modal) modal.close(); });
  let resizeT;
  addEventListener('resize', () => { clearTimeout(resizeT); resizeT = setTimeout(() => state.view === 'read' && render(), 150); });
  render();
}
