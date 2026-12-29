/* Déroulé d'une séance : ordre des séries, repos, durée estimée. */
import { S } from './state.js';
import { effEx, findEx } from './program.js';
import { firstSideFor, targetWeight, warmupsFor } from './progress.js';

const restDefault = () => S.core.settings.restSec || 180;

export const restFor = (ex) => (S.core.settings.perExerciseRest && ex && ex.rest != null ? ex.rest : restDefault());

/* Superset : un exercice marqué « ss » s'enchaîne avec le suivant, série par série.
     30 s pour changer de poste, puis un repos tel que chaque muscle garde au moins son repos habituel. */
const SS_SWITCH = 30;

const setSec = (ex) => (ex.perSide || ex.uni ? 90 : 45);

const ssRest = (a, b) => Math.max(SS_SWITCH, restFor(a) - SS_SWITCH - setSec(b), restFor(b) - SS_SWITCH - setSec(a));

/* Pour chaque exercice de la liste, l'index de son partenaire de superset (ou -1). */
function ssPairs(list) {
  const pm = list.map(() => -1);
  for (let i = 0; i < list.length - 1; i++)
    if (list[i].ss && pm[i] < 0 && list[i].type !== 'time' && list[i + 1].type !== 'time') {
      pm[i] = i + 1;
      pm[i + 1] = i;
    }
  return pm;
}

/* Durée estimée : séries + repos, séries de chauffe (≈ 75 s chacune), ≈ 1 min pour changer de poste, et la marche.
     Un superset compte des tours (série A, changement de poste, série B, repos), puis les séries restantes au repos normal. */
export function dayMinutes(d) {
  const warmed = new Set();
  let sec = 0;
  const en = d.exercises.filter((e) => e.enabled);
  const pm = ssPairs(en);
  en.forEach((e0, i) => {
    if (e0.minutes != null) {
      sec += e0.minutes * 60;
      return;
    }
    const e = effEx(e0);
    const p = pm[i];
    if (p > i) {
      const b = effEx(en[p]);
      const n = Math.min(e.sets || 0, b.sets || 0);
      sec +=
        n * (setSec(e) + SS_SWITCH + setSec(b) + ssRest(e, b)) +
        ((e.sets || 0) - n) * (setSec(e) + restFor(e)) +
        ((b.sets || 0) - n) * (setSec(b) + restFor(b)) +
        120;
    } else if (p < 0) sec += (e.sets || 0) * (setSec(e) + restFor(e)) + 60;
    if (e.type === 'wr') {
      sec += warmupsFor(e, targetWeight(e), warmed.has(e.muscle)).length * 75;
      if (e.muscle) warmed.add(e.muscle);
    }
  });
  return sec / 60;
}

export const stepKey = (st) =>
  st.k === 'end' ? 'end' : `${st.k}:${st.ei}:${st.k === 'warm' ? st.wi : st.si}:${st.side || ''}`;

/* Superset : les chauffes des deux exercices d'abord, puis série 1 de A, série 1 de B, série 2 de A… */
export function buildSteps(act) {
  const steps = [];
  const pm = ssPairs(act.entries);
  const pushSet = (e, ei, si) => {
    const s = e.sets[si];
    if (!s || s.skip) return;
    if (e.uni) (e.first === 'R' ? ['R', 'L'] : ['L', 'R']).forEach((side) => steps.push({ k: 'set', ei, si, side }));
    else steps.push({ k: 'set', ei, si });
  };
  act.entries.forEach((e, ei) => {
    if (pm[ei] >= 0 && pm[ei] < ei) return;
    (e.warm || []).forEach((w, wi) => steps.push({ k: 'warm', ei, wi }));
    if (pm[ei] > ei) {
      const bi = pm[ei];
      const b = act.entries[bi];
      (b.warm || []).forEach((w, wi) => steps.push({ k: 'warm', ei: bi, wi }));
      for (let si = 0; si < Math.max(e.sets.length, b.sets.length); si++) {
        pushSet(e, ei, si);
        pushSet(b, bi, si);
      }
    } else e.sets.forEach((x, si) => pushSet(e, ei, si));
  });
  steps.push({ k: 'end' });
  return steps;
}

export function stepData(act, st) {
  if (!st || st.k === 'end') return null;
  const e = act.entries[st.ei];
  if (st.k === 'warm') return e.warm[st.wi];
  const s = e.sets[st.si];
  return st.side ? s[st.side] : s;
}

/* 1 : on passe de A à B dans un superset (changement de poste) ; 2 : de B à A (repos du tour) ; 0 : pas un enchaînement de superset. */
function ssStep(act, steps, i) {
  const st = steps[i];
  const nx = steps[i + 1];
  if (!st || st.k !== 'set' || !nx || nx.k !== 'set') return 0;
  const p = ssPairs(act.entries)[st.ei];
  return p >= 0 && nx.ei === p ? (p > st.ei ? 1 : 2) : 0;
}

const entryEx = (e) => {
  const fx = findEx(e.exId);
  return fx ? fx.ex : { uni: e.uni };
};

export function restAfter(act, steps, i) {
  const st = steps[i];
  const nx = steps[i + 1];
  if (!nx || nx.k === 'end') return 0;
  const ex = entryEx(act.entries[st.ei]);
  if (st.k === 'warm') return nx.k === 'warm' ? 45 : 75;
  if (st.side && nx.k === 'set' && nx.ei === st.ei && nx.si === st.si) return 0;
  const ss = ssStep(act, steps, i);
  if (ss === 1) return SS_SWITCH;
  if (ss === 2) return ssRest(entryEx(act.entries[nx.ei]), ex);
  return restFor(ex);
}

/* Ligne de séance pour un exercice du programme (variante du cycle comprise). */
export function makeEntry(ex0, warmed, deload) {
  const ex = effEx(ex0);
  const uni = !!ex.perSide && ex.type !== 'time';
  const tw = ex.type === 'wr' ? targetWeight(ex) : null;
  const warm = warmupsFor(ex, tw, warmed.has(ex.muscle));
  if (ex.type === 'wr' && ex.muscle) warmed.add(ex.muscle);
  const nx = (S.core.next || {})[ex.id];
  const mk = () => ({ w: tw, r: null, rir: null, done: false });
  const nSets = deload ? Math.max(1, Math.ceil((ex.sets || 1) / 2)) : Math.max(1, ex.sets || 1);
  const sets = Array.from({ length: nSets }, () =>
    uni ? { L: mk(), R: mk(), done: false } : Object.assign(mk(), { t: null, d: null }),
  );
  return {
    exId: ex.id,
    name: ex.name,
    muscle: ex.muscle,
    type: ex.type,
    uni,
    first: uni ? firstSideFor(ex.id) : null,
    tw,
    treps: ex.reps,
    tr: nx && nx.r ? nx.r : null,
    warm,
    sets,
    ss: !!ex0.ss,
  };
}

export const entryStarted = (e) =>
  e.sets.some((s) => s.done || (s.L && (s.L.done || s.R.done))) || (e.warm || []).some((w) => w.done);

/* Première série encore à faire (avec sa chauffe si l'exercice n'est pas commencé) ; null si tout est fait. */
export function firstOpenWork(act, steps) {
  const open = (x) => !(stepData(act, x) || {}).done;
  const s = steps.find((x) => x.k === 'set' && open(x));
  if (!s) return null;
  if (entryStarted(act.entries[s.ei])) return s;
  return steps.find((x) => x.ei === s.ei && x.k !== 'end' && open(x)) || s;
}
