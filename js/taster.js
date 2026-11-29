// Free web taster entry: Daily Draw (with the virtual deck) + Grimoire. Built by scripts/build-taster.mjs.
import { config, ext, start } from './core.js';
import './read.js';
import './grimoire.js';
import virtualDeck from './ext-deck.js';

config.spreads = ['single'];
ext.push(virtualDeck);
start();
