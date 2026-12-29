/* Programme : séances, exercices et variantes. */
import { EXALT } from '../data/exercises.js';
import { S } from './state.js';

export const P = () => S.core.program.filter((d) => !d.hidden);

export const dayById = (id) => S.core.program.find((d) => d.id === id);

export function findEx(id) {
  if (id && String(id).includes('@')) return findAlt(id);
  for (const d of P()) {
    const e = d.exercises.find((x) => x.id === id);
    if (e) return { day: d, ex: e };
  }
  return null;
}

/* Ligne d'une séance précise : un exercice présent deux fois dans la semaine s'y règle sans toucher à l'autre jour. */
export function exInDay(id, dayId) {
  const d = dayId && dayById(dayId);
  const e = d && d.exercises.find((x) => x.id === id);
  return e ? { day: d, ex: e } : findEx(id);
}

const altKey = (base, i) => `${base}@${i}`;

/* Une variante se comporte comme un exercice à part entière (historique, PR) tout en héritant muscles et consignes de l'original. */
function findAlt(key) {
  const parts = key.split('@');
  const base = parts[0];
  const i = +parts[1];
  const fx = findEx(base);
  const alt = (EXALT[base] || [])[i];
  if (!fx || !alt) return null;
  S.core.altPR = S.core.altPR || {};
  const ex = Object.assign({}, fx.ex, {
    id: key,
    name: alt[0],
    equip: alt[1],
    compound: alt[2],
    tip: '',
    note: '',
    src: 'variante',
    base,
    variant: i,
    use: null,
    enabled: true,
  });
  Object.defineProperty(ex, 'pr', {
    get: () => (S.core.altPR[key] != null ? S.core.altPR[key] : null),
    set: (v) => {
      S.core.altPR[key] = v;
    },
    enumerable: true,
    configurable: true,
  });
  return { day: fx.day, ex };
}

/* Exercice réellement fait pour une ligne du programme (original ou variante choisie à la rotation). */
export const effEx = (ex) =>
  ex && ex.use != null && (EXALT[ex.id] || [])[ex.use] ? (findAlt(altKey(ex.id, ex.use)) || { ex }).ex : ex;

export function variantsFor(key) {
  const base = String(key).split('@')[0];
  const fx = findEx(base);
  if (!fx) return [];
  return [{ key: base, name: fx.ex.name }]
    .concat((EXALT[base] || []).map((a, i) => ({ key: altKey(base, i), name: a[0] })))
    .filter((v) => v.key !== key);
}
