// Read view: spread board, card picker, card detail and spread overview.
import { cardFace, esc, glyph } from './cardface.js';
import {
  deck, state, spreads, currentSpread, saveReading, collect, handledBy, views, render, $, cap, modal, openModal,
} from './core.js';

export const FILTERS = [['all', 'All'], ['major', 'Major'], ['wands', 'Wands'], ['cups', 'Cups'], ['swords', 'Swords'], ['pentacles', 'Pentacles']];
export const matches = (c, f, q) => (f === 'all' || (f === 'major' ? c.arcana === 'major' : c.suit === f)) && c.name.toLowerCase().includes(q);

function renderRead() {
  const sp = currentSpread();
  const filled = Object.keys(state.reading.placements).length;
  const all = spreads();

  $('#view-read').innerHTML = `
    ${all.length > 1 ? `<div class="chips" role="group" aria-label="Spread">
      ${all.map(s => `<button class="chip" data-spread="${s.id}" aria-pressed="${s.id === sp.id}">${esc(s.name)}</button>`).join('')}
    </div>` : ''}
    <div class="reading">
      <div>
        <div class="panel">
          <div class="row"><h2>${esc(sp.name)}</h2><span class="spacer"></span>
            ${filled ? '<button class="btn" data-act="clear">Clear spread</button>' : ''}</div>
          <p class="muted small">${esc(sp.description)} Shuffle your own deck, draw, then tap each position to place the card you drew.</p>
          ${collect('readBanner').join('')}
          <div class="board-wrap">${boardHtml(sp, state.reading.placements, { selected: state.reading.selected })}</div>
          ${collect('readPanel', sp, filled).join('')}
        </div>
        ${collect('readOverview', sp).join('')}
      </div>
      <div>${detailHtml(sp)}</div>
    </div>`;
}
views.read = renderRead;

export function boardHtml(sp, placements, { selected = null, readOnly = false, maxCw = 104 } = {}) {
  const avail = Math.min(innerWidth, 1080) - 80;
  const cw = Math.round(Math.max(48, Math.min(maxCw, innerWidth * 0.17, avail / sp.columns - 14)));
  const unitW = cw + 14, unitH = cw * 1.6 + 14;
  const w = sp.columns * unitW, h = sp.rows * unitH;
  return `<div class="board" style="--cw:${cw}px;width:${w}px;height:${h}px">
    ${sp.positions.map(pos => {
      const pl = placements[pos.index];
      const card = pl && deck.byId[pl.cardId];
      const cls = ['slot', pos.rotated && 'rotated', card && 'filled', selected === pos.index && 'selected'].filter(Boolean).join(' ');
      const tag = readOnly ? 'div' : 'button';
      return `<${tag} class="${cls}" ${readOnly ? '' : `data-pos="${pos.index}"`} style="left:${pos.x * unitW}px;top:${pos.y * unitH}px"
          aria-label="${esc(`${pos.index}. ${pos.name}${card ? `: ${card.name}${pl.reversed ? ' reversed' : ''}` : ' (empty)'}`)}">
        <span class="slot-num">${pos.index}</span>
        ${card ? cardFace(card, { reversed: pl.reversed }) : `<span class="slot-name">${esc(pos.name)}</span>`}
      </${tag}>`;
    }).join('')}
  </div>`;
}

function detailHtml(sp) {
  const sel = state.reading.selected;
  const pl = sel && state.reading.placements[sel];
  if (!pl) {
    return `<div class="panel empty">
      <div style="width:64px;margin:0 auto 10px;color:var(--gold)">${glyph({ suit: null }, 'card-glyph')}</div>
      <h2>Place your first card</h2>
      <p class="muted">Tap an empty position on the spread and choose the card you drew. Its meaning${sp.positions.length > 1 ? ' — and how it speaks to the other cards —' : ''} will appear here.</p>
    </div>`;
  }
  const pos = sp.positions.find(p => p.index === sel);
  const card = deck.byId[pl.cardId];
  const o = pl.reversed ? card.reversed : card.upright;

  return `<div class="panel">
    <div class="detail-head">
      ${cardFace(card, { reversed: pl.reversed, size: 'lg' })}
      <div class="meta">
        <div class="pos-label">${pos.index}. ${esc(pos.name)}</div>
        <p class="muted small">${esc(pos.meaning)}</p>
        <h2>${esc(card.name)}${pl.reversed ? ' <span class="muted">(reversed)</span>' : ''}</h2>
        <div><span class="tag">${card.arcana === 'major' ? 'Major Arcana' : esc(cap(card.suit))}</span><span class="tag">${cap(card.element)}</span>${collect('cardTags', card.id).join('')}</div>
        <ul class="keywords">${o.keywords.map(k => `<li>${esc(k)}</li>`).join('')}</ul>
      </div>
    </div>
    <p>${esc(o.meaning)}</p>
    <p class="muted small"><em>On the card:</em> ${esc(card.symbol)}</p>
    <div class="insight"><h3>In this position</h3><p>${esc(positionReading(pos, card, pl.reversed))}</p></div>
    ${collect('detailExtras', card).join('')}

    ${collect('detailLinks', sp, sel).join('')}

    <div class="row" style="margin-top:14px">
      ${collect('detailActions', sel, card).join('')}
      <span class="spacer"></span>
      <button class="btn" data-act="change">Change</button>
      <button class="btn" data-act="remove">Remove</button>
    </div>
  </div>`;
}

function positionReading(pos, card, reversed) {
  const kw = (reversed ? card.reversed : card.upright).keywords;
  const m = pos.meaning.replace(/\.$/, '');
  return `${card.name}${reversed ? ' reversed' : ''} here suggests ${kw[0]} and ${kw[1]} as ${m[0].toLowerCase()}${m.slice(1)}.`;
}

$('#view-read').addEventListener('click', e => {
  const t = e.target.closest('button, input');
  if (!t) return;
  if (handledBy('onReadClick', t)) return;
  if (t.dataset.spread) {
    if (t.dataset.spread !== state.reading.spreadId) state.reading = { ...state.reading, spreadId: t.dataset.spread, placements: {}, selected: null, rated: [] };
    saveReading(); return render();
  }
  if (t.dataset.pos) {
    const i = +t.dataset.pos;
    if (state.reading.placements[i]) { state.reading.selected = i; saveReading(); return render(); }
    return openPicker(i);
  }
  switch (t.dataset.act) {
    case 'clear': state.reading = { ...state.reading, placements: {}, selected: null, rated: [] }; break;
    case 'change': return openPicker(state.reading.selected);
    case 'remove': delete state.reading.placements[state.reading.selected]; state.reading.selected = null; break;
    default: return;
  }
  saveReading(); render();
});

/* ---------- Card picker ---------- */
function openPicker(posIndex) {
  const pos = currentSpread().positions.find(p => p.index === posIndex);
  const current = state.reading.placements[posIndex];
  const used = new Set(Object.entries(state.reading.placements).filter(([i]) => +i !== posIndex).map(([, p]) => p.cardId));
  let filter = 'all', query = '', reversed = current?.reversed ?? false;

  openModal(`
    <div class="row"><h2 style="margin:0">${pos.index}. ${esc(pos.name)}</h2><span class="spacer"></span><button class="btn" data-close>Close</button></div>
    <p class="muted small">${esc(pos.meaning)}</p>
    <input class="search" type="search" placeholder="Search the deck…" aria-label="Search cards">
    <div class="row" style="margin-top:10px">
      <div class="chips" style="margin:0">${FILTERS.map(([k, l]) => `<button class="chip" data-filter="${k}" aria-pressed="${k === 'all'}">${l}</button>`).join('')}</div>
      <label class="toggle"><input type="checkbox" data-rev ${reversed ? 'checked' : ''}> Drawn reversed</label>
    </div>
    <div class="picker-grid"></div>`, root => {
    const grid = $('.picker-grid', root);
    const draw = () => {
      grid.innerHTML = deck.cards.filter(c => matches(c, filter, query)).map(c =>
        `<button data-card="${c.id}" ${used.has(c.id) ? 'disabled' : ''}>${cardFace(c, { reversed, size: 'sm' })}</button>`).join('') ||
        '<p class="muted">No cards match.</p>';
    };
    draw();
    $('.search', root).addEventListener('input', e => { query = e.target.value.trim().toLowerCase(); draw(); });
    root.onclick = e => {
      const b = e.target.closest('button, input');
      if (!b) return;
      if (b.hasAttribute('data-close')) return modal.close();
      if (b.dataset.filter) { filter = b.dataset.filter; root.querySelectorAll('[data-filter]').forEach(x => x.setAttribute('aria-pressed', String(x === b))); return draw(); }
      if (b.hasAttribute('data-rev')) { reversed = b.checked; return draw(); }
      if (b.dataset.card) placeCard(posIndex, b.dataset.card, reversed);
    };
  });
}

/** Put a card in a position. Extensions may take over the reveal (e.g. quiz first). */
export function placeCard(posIndex, cardId, reversed, drawn = false) {
  state.reading.placements[posIndex] = drawn ? { cardId, reversed, drawn } : { cardId, reversed };
  state.reading.selected = posIndex;
  state.reading.rated = state.reading.rated.filter(r => !r.startsWith(`${posIndex}:`));
  saveReading();
  if (handledBy('onPlaced', posIndex, cardId, reversed)) return;
  modal.close();
  render();
}
