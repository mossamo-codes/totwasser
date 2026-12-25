// Wie alles heißt, was man einsammeln kann
import * as G from './game.js';
export const NAME = { ...G.ITEMS, faust: 'Fäuste', verband: 'Erste-Hilfe-Paket', munition: 'Munition', tasche: 'Tasche', muenzen: 'Münzen', jacke: 'Kinderjacke', malbuch: 'Milas Malbuch', kochmesser: 'Yusufs Messer', ...Object.fromEntries(Object.entries(G.ARMS).map(([k, w]) => [k, w.name])), ...Object.fromEntries(Object.entries(G.PARTS).map(([k, p]) => [k, p.name])) };
