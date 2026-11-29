// Extension: the virtual deck (secondary to a real deck).
import { reconcile, shuffle, draw } from './deck.js';
import { deck, state, store, saveSettings, currentSpread, render } from './core.js';
import { placeCard } from './read.js';

state.settings.deckReversals ??= true;
let vdeck = reconcile(store.get('deck', null), deck.cards);
let open = false;
const save = () => store.set('deck', vdeck);

function fmtAgo(t) {
  const m = Math.round((Date.now() - t) / 6e4);
  return m < 1 ? 'just now' : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} d ago`;
}

function drawNext() {
  const pos = currentSpread().positions.find(p => !state.reading.placements[p.index]);
  if (!pos) return;
  const exclude = new Set(Object.values(state.reading.placements).map(p => p.cardId));
  const { card, deck: next } = draw(vdeck, { exclude, reversals: state.settings.deckReversals });
  if (!card) return;
  vdeck = next; save();
  placeCard(pos.index, card.id, card.reversed, true);
}

export default {
  readPanel(sp, filled) {
    if (!open) return `<p class="small" style="margin:4px 0 8px"><button class="link" data-act="deck-open">No deck to hand? Draw here</button></p>`;
    const status = vdeck.shuffledAt == null ? 'New-deck order — not shuffled yet'
      : `Shuffled ${fmtAgo(vdeck.shuffledAt)} · ${vdeck.drawnSince} drawn since`;
    return `<div class="vdeck">
      <div class="row"><strong class="small">Virtual deck</strong><span class="spacer"></span><button class="link small" data-act="deck-close">Hide</button></div>
      <p class="muted small">Your own deck is better: your hands choose the cards. This one remembers its order between readings, and drawn cards go to the bottom, so you can carry on without shuffling.</p>
      <div class="row">
        <button class="btn" data-act="deck-shuffle">Shuffle</button>
        <button class="btn" data-act="deck-draw" ${filled === sp.positions.length ? 'disabled' : ''}>Draw next card</button>
        <span class="muted small">${status}</span>
      </div>
      <label class="toggle small muted"><input type="checkbox" data-act="deck-rev" ${state.settings.deckReversals ? 'checked' : ''}>
        Reversals: each shuffle turns part of the deck round</label>
    </div>`;
  },

  onReadClick(t) {
    switch (t.dataset.act) {
      case 'deck-open': open = true; render(); return true;
      case 'deck-close': open = false; render(); return true;
      case 'deck-shuffle': vdeck = shuffle(vdeck, { reversals: state.settings.deckReversals }); save(); render(); return true;
      case 'deck-draw': drawNext(); return true;
      case 'deck-rev': state.settings.deckReversals = t.checked; saveSettings(); return true;
      default: return false;
    }
  },
};
