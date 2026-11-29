// Grimoire view: browse every card's meanings.
import { cardFace, esc } from './cardface.js';
import { deck, state, collect, views, render, $, cap, modal, openModal } from './core.js';
import { FILTERS, matches } from './read.js';

views.grimoire = () => {
  const f = state.grimoireFilter;
  $('#view-grimoire').innerHTML = `
    <div class="chips">${FILTERS.map(([k, l]) => `<button class="chip" data-gfilter="${k}" aria-pressed="${k === f}">${l}</button>`).join('')}</div>
    <div class="grimoire-grid">${deck.cards.filter(c => matches(c, f, '')).map(c =>
      `<button data-gcard="${c.id}" aria-label="${esc(c.name)}">${cardFace(c)}${collect('cardTags', c.id).join('')}</button>`).join('')}</div>`;
};

$('#view-grimoire').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.gfilter) { state.grimoireFilter = b.dataset.gfilter; return render(); }
  if (!b.dataset.gcard) return;
  const c = deck.byId[b.dataset.gcard];
  const side = (label, o) => `<h3 style="margin-top:12px">${label}</h3><ul class="keywords">${o.keywords.map(k => `<li>${esc(k)}</li>`).join('')}</ul><p>${esc(o.meaning)}</p>`;
  openModal(`
    <div class="row"><span class="spacer"></span><button class="btn" data-close>Close</button></div>
    <div class="detail-head">${cardFace(c, { size: 'lg' })}
      <div class="meta"><h2>${esc(c.name)}</h2>
        <div><span class="tag">${c.arcana === 'major' ? 'Major Arcana' : esc(cap(c.suit))}</span><span class="tag">${cap(c.element)}</span>${collect('cardTags', c.id).join('')}</div>
        <p class="muted small" style="margin-top:8px"><em>On the card:</em> ${esc(c.symbol)}</p>
        ${collect('grimoireMeta', c).join('')}</div></div>
    ${side('Upright', c.upright)}${side('Reversed', c.reversed)}`, root => {
    root.onclick = ev => { if (ev.target.closest('[data-close]')) modal.close(); };
  });
});
