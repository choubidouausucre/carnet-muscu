/* Poids, objectifs et séries par muscle. */
import { addDays, clamp, daysBetween, mondayOf, num, parseISO, today } from './utils.js';
import { S } from './state.js';
import { findEx, P } from './program.js';
import { allLogs, exHistory, setDoneParts } from './logs.js';

export const allBody = () =>
  Object.values(S.months)
    .flatMap((m) => m.body || [])
    .sort((a, b) => a.date.localeCompare(b.date));

export const latestWeight = () => {
  const b = allBody().filter((x) => x.weight);
  return b.length ? b[b.length - 1].weight : null;
};

const latestMeasure = (f) => {
  const b = allBody().filter((x) => x[f]);
  return b.length ? b[b.length - 1][f] : null;
};

function sessionsThisWeek(muscle) {
  const start = mondayOf(today());
  return allLogs().filter(
    (l) => l.date >= start && l.entries.some((e) => e.muscle === muscle && e.sets.some((s) => s.done)),
  ).length;
}

/* Charge d'un objectif : le record, ou, si l'objectif fixe des reps (« 200 kg × 10 »), la plus lourde tenue sur ce nombre de reps. */
const topAtReps = (entry, reps) => {
  const loads = entry.sets
    .flatMap(setDoneParts)
    .filter((x) => (num(x.r) || 0) >= reps && num(x.w) != null)
    .map((x) => num(x.w));
  return loads.length ? Math.max(...loads) : null;
};

function goalLoad(g) {
  const fx = findEx(g.exId);
  if (!fx) return null;
  if (!g.reps) return fx.ex.pr;
  const loads = goalHistory(g)
    .map((h) => topAtReps(h.entry, g.reps))
    .filter((w) => w != null);
  return loads.length ? Math.max(...loads) : null;
}

/* Séances qui comptent pour l'objectif : l'exercice, plus ses jumeaux (g.also), comme l'incliné haltères fait un autre jour. */
const goalHistory = (g) =>
  [g.exId]
    .concat(g.also || [])
    .flatMap(exHistory)
    .filter((h) => !g.since || h.date >= g.since)
    .sort((a, b) => a.date.localeCompare(b.date));

export function goalProgress(g) {
  let cur = null;
  if (g.type === 'poids') cur = latestWeight();
  else if (g.type === 'pr') cur = goalLoad(g);
  else if (g.type === 'mesure') cur = latestMeasure(g.field);
  let target = g.target;
  let start = g.start;
  if (g.type === 'mesure' && g.lower && target == null) {
    const f = allBody().find((x) => x[g.field]);
    if (f) {
      target = f[g.field];
      start = f[g.field];
    }
  } else if (g.type === 'habit') cur = sessionsThisWeek(g.muscle || 'cardio');
  else if (g.type === 'libre') cur = g.current != null ? g.current : null;
  let pct = null;
  if (cur != null && target != null) {
    if (g.type === 'habit' || start == null) pct = g.lower ? (cur <= target ? 1 : 0) : clamp(cur / target, 0, 1);
    else if (target !== start) pct = clamp((cur - start) / (target - start), 0, 1);
    else pct = g.lower ? (cur <= target ? 1 : 0) : cur >= target ? 1 : 0;
  }
  return { cur, pct, target };
}

/* Pente par jour (moindres carrés) sur des points { x: date, y }. null s'il n'y a pas assez de recul (3 points, 14 jours). */
function trendPerDay(pts) {
  if (pts.length < 3) return null;
  const xs = pts.map((p) => daysBetween(pts[0].x, p.x));
  if (xs[xs.length - 1] < 14) return null;
  const n = xs.length;
  const mx = xs.reduce((a, b) => a + b, 0) / n;
  const my = pts.reduce((a, p) => a + p.y, 0) / n;
  let sxy = 0;
  let sxx = 0;
  xs.forEach((x, i) => {
    sxy += (x - mx) * (pts[i].y - my);
    sxx += (x - mx) ** 2;
  });
  return sxx ? sxy / sxx : null;
}

/* « À ce rythme : vers mars 2027 » pour un objectif de poids ou de charge, d'après les 12 dernières semaines. */
export function etaText(g) {
  if (!g || g.target == null || (g.type !== 'poids' && g.type !== 'pr')) return '';
  const since = addDays(today(), -84);
  let pts;
  let cur;
  if (g.type === 'poids') {
    pts = allBody()
      .filter((x) => x.weight && x.date >= since)
      .map((x) => ({ x: x.date, y: x.weight }));
    cur = latestWeight();
  } else {
    if (!findEx(g.exId)) return '';
    pts = goalHistory(g)
      .map((x) => ({ x: x.date, y: g.reps ? topAtReps(x.entry, g.reps) : x.top }))
      .filter((x) => x.y != null && x.x >= since);
    cur = goalLoad(g);
  }
  if (cur == null) return '';
  if (g.lower ? cur <= g.target : cur >= g.target) return 'objectif atteint';
  if (g.stage && cur < g.stage.target) return g.stage.text;
  const s = trendPerDay(pts);
  if (s == null)
    return g.type === 'poids'
      ? 'encore quelques pesées pour estimer une date'
      : 'encore quelques séances pour estimer une date';
  if ((g.lower ? -s : s) <= 0.0005) return `pas de ${g.lower ? 'baisse' : 'hausse'} nette ces dernières semaines`;
  const days = Math.ceil((g.target - cur) / s);
  if (days > 1100) return 'à ce rythme, dans plus de 3 ans';
  const eta = addDays(today(), days);
  return `à ce rythme : vers ${parseISO(eta).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })}${g.deadline && eta > g.deadline ? " (après l'échéance)" : ''}`;
}

/* Objectif affiché sur la fiche d'un exercice (ou de sa variante). */
export const goalOf = (exId) =>
  S.core.goals.find((g) => g.type === 'pr' && (g.exId === exId || (g.also || []).includes(exId)));

export function weeklyPlannedSets() {
  const out = {};
  P().forEach((d) =>
    d.exercises.forEach((e) => {
      if (e.enabled) out[e.muscle] = (out[e.muscle] || 0) + (e.sets || 0);
    }),
  );
  return out;
}

export function doneSetsSince(date) {
  const out = {};
  allLogs()
    .filter((l) => l.date >= date)
    .forEach((l) =>
      l.entries.forEach((e) => {
        const n = e.sets.filter((s) => s.done).length;
        if (n) out[e.muscle] = (out[e.muscle] || 0) + n;
      }),
    );
  return out;
}
