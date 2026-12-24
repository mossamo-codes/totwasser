// Wie alles heißt, was man einsammeln kann
import * as G from './game.js';
export const NAME = { ...G.ITEMS, faust: 'Fäuste', verband: 'Verband', munition: 'Munition', tasche: 'Tasche', ...Object.fromEntries(Object.entries(G.ARMS).map(([k, w]) => [k, w.name])) };
