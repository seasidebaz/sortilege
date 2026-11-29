// Virtual deck: a stand-in for when the real deck isn't to hand.
// Mirrored in ios/Arcana/Model/VirtualDeck.swift — keep the two in step.
//
// The deck remembers its order and each card's orientation between readings.
// Reversals come from shuffling: one shuffle turns roughly half the deck round
// before mixing (as you would by rotating half a physical deck before riffling).
// Drawn cards go to the bottom, so drawing without shuffling carries on from
// where the last reading left off.

/** A deck in new-box order, all upright. */
export const freshDeck = cards => ({ order: cards.map(c => ({ id: c.id, reversed: false })), shuffledAt: null, drawnSince: 0 });

/** Turn ~40–60% of the deck round (if reversals are on), then mix it thoroughly. */
export function shuffle(deck, { reversals = true, rnd = Math.random, now = Date.now() } = {}) {
  const order = deck.order.map(c => ({ ...c }));
  if (reversals) {
    const turned = Math.floor(order.length * (0.4 + rnd() * 0.2));
    for (let i = 0; i < turned; i++) order[i].reversed = !order[i].reversed;
  }
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return { order, shuffledAt: now, drawnSince: 0 };
}

/**
 * Take the top card not already in the spread and put it on the bottom.
 * With reversals off the card is always read upright (its stored orientation is kept).
 */
export function draw(deck, { exclude = new Set(), reversals = true } = {}) {
  const i = deck.order.findIndex(c => !exclude.has(c.id));
  if (i < 0) return { card: null, deck };
  const card = deck.order[i];
  return {
    card: { id: card.id, reversed: reversals && card.reversed },
    deck: { ...deck, order: [...deck.order.slice(0, i), ...deck.order.slice(i + 1), card], drawnSince: deck.drawnSince + 1 },
  };
}

/** Keep a saved deck valid if the card list ever changes (drop unknown ids, append missing ones). */
export function reconcile(deck, cards) {
  if (!deck?.order) return freshDeck(cards);
  const ids = new Set(cards.map(c => c.id));
  const order = deck.order.filter(c => ids.has(c.id));
  const have = new Set(order.map(c => c.id));
  return { ...deck, order: [...order, ...cards.filter(c => !have.has(c.id)).map(c => ({ id: c.id, reversed: false }))] };
}

/** Did any card in this reading come from the virtual deck? */
export const drawnInApp = placements => Object.values(placements).some(p => p.drawn);
