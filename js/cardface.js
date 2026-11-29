export function rankName(rank) {
  return ({ 1: 'Ace', 11: 'Page', 12: 'Knight', 13: 'Queen', 14: 'King' })[rank] ?? String(rank);
}

const S = 'fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"';

export const GLYPHS = {
  wands: `<path d="M7 21 17 3" ${S}/><path d="M14.5 7.5c1.8-.2 2.8.4 3 1.6M11.5 13c-1.6.3-2.4 1.2-2.4 2.3M13 10.3c1.4.5 2 1.4 1.8 2.5" ${S}/>`,
  cups: `<path d="M6 4h12c0 5.2-2.6 8.4-6 8.4S6 9.2 6 4zM12 12.4V19M8 20.5h8" ${S}/><path d="M6.4 6.2h11.2" ${S} opacity=".55"/>`,
  swords: `<path d="M12 2.5 13.4 4v11h-2.8V4zM7.5 15.5h9M12 15.5V21M10.6 21.5h2.8" ${S}/>`,
  pentacles: `<circle cx="12" cy="12" r="8.6" ${S}/><path d="M12 5 16.11 17.66 5.34 9.84h13.32L7.89 17.66z" ${S}/>`,
  major: `<path d="M12 2v20M2 12h20M5 5l14 14M19 5 5 19" ${S} opacity=".45"/><circle cx="12" cy="12" r="4.2" ${S}/><circle cx="12" cy="12" r="1.4" fill="currentColor"/>`,
};

const ROMAN = ['0', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI', 'XVII', 'XVIII', 'XIX', 'XX', 'XXI'];

export const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

export function cardLabel(card) {
  return card.arcana === 'major' ? ROMAN[card.rank] : rankName(card.rank);
}

export function glyph(card, cls = 'card-glyph') {
  return `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true">${GLYPHS[card.suit ?? 'major']}</svg>`;
}

/** Card face markup. size: 'sm' | 'md' | 'lg' */
export function cardFace(card, { reversed = false, size = 'md' } = {}) {
  return `<div class="card card-${size} el-${card.element}${reversed ? ' is-reversed' : ''}" title="${esc(card.name)}${reversed ? ' (reversed)' : ''}">
    <div class="card-inner">
      <span class="card-num">${cardLabel(card)}</span>
      ${glyph(card)}
      <span class="card-name">${esc(card.name)}</span>
    </div>
  </div>`;
}

export function cardBack(size = 'md') {
  return `<div class="card card-${size} card-back"><div class="card-inner">${glyph({ suit: null }, 'card-glyph')}</div></div>`;
}
