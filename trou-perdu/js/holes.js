// Les 7 mondes ; leurs trous sont dans holes2.js, holes3.js et holes4.js
import { FORET, CIEL, LAVE, ABYSSES, GIVRE } from './holes2.js';
import { FORET3, CIEL3, LAVE3, ABYSSES3, GIVRE3 } from './holes3.js';
import { PIRATE, NEON } from './holes4.js';
import { PARS } from './pars.js';
export const WORLDS = [
  { id: 'foret', n: 'Le Boisé des géants', d: 'Champignons, vieux chênes et lucioles', holes: FORET },
  { id: 'ciel', n: "L'archipel des nuages", d: 'Îles volantes, marbre blanc et cascades', holes: CIEL },
  { id: 'lave', n: 'La forge du dragon', d: 'Lave, basalte et marteaux géants', holes: LAVE },
  { id: 'abysses', n: 'Les abysses', d: 'Cité engloutie, coraux et méduses', holes: ABYSSES },
  { id: 'givre', n: 'Le palais de givre', d: 'Neige, cristaux et aurores boréales', holes: GIVRE },
  { id: 'pirate', n: "L'île aux pirates", d: 'Galion, canons, grotte au trésor et kraken', holes: PIRATE },
  { id: 'neon', n: 'La mégapole néon', d: 'Toits métalliques, lasers et pluie fluo', holes: NEON }];
[FORET3, CIEL3, LAVE3, ABYSSES3, GIVRE3].forEach((R, i) => { for (const k in R) WORLDS[i].holes[k] = R[k]; }); // les trous sculptés remplacent les anciens
WORLDS.forEach((w, i) => w.holes.forEach((o, k) => o.par = PARS[i]?.[k] || 3));
export const build = (w, h) => { const o = WORLDS[w].holes[h], c = o.make().dress(w).done(); c.name = o.n; c.par = o.par; return c; };
