/* Planning : quelle séance tombe quel jour, pauses, décalages, semaine légère. */
import { addDays, cap, daysBetween, dowOf, mondayOf, today } from './utils.js';
import { persist, S } from './state.js';
import { dayById, P } from './program.js';
import { allLogs, logsOn } from './logs.js';

const dayDows = (d) => ((d.dow || []).length > 1 ? [d.pick != null ? d.pick : d.dow[0]] : d.dow || []);

/* Pause vacances : entre deux dates incluses, aucune séance n'est prévue, donc aucune n'est « manquée ». */
export const pauseOn = (date) => (S.core.pauses || []).find((p) => date >= p.from && date <= p.to) || null;

/* Alternance : 'E' (entreprise) ou 'S' (école) pour la semaine de cette date, sur un cycle de 2 semaines + 1 ; null si le réglage est coupé. */
function weekKind(date) {
  const r = S.core.rhythm;
  if (!r || !r.on || !r.start) return null;
  const w = Math.floor(daysBetween(r.start, mondayOf(date)) / 7);
  return ['E', 'E', 'S'][((w % 3) + 3) % 3];
}

const dowsAt = (d, date) => (d.alt && weekKind(date) === 'S' ? d.alt.dow || [] : dayDows(d));

/* Semaine type : la séance que le programme prévoit ce jour-là. */
export const tmplDayFor = (date) => P().find((d) => dowsAt(d, date).includes(dowOf(date))) || null;

/* Décalages ponctuels : S.core.shift[date] = id de la séance prévue à cette date précise ('' = repos). La semaine type ne bouge pas. */
export const isShifted = (date) => !!(S.core.shift && Object.prototype.hasOwnProperty.call(S.core.shift, date));

export const sessionDayFor = (date) =>
  pauseOn(date)
    ? null
    : isShifted(date)
      ? S.core.shift[date]
        ? dayById(S.core.shift[date]) || null
        : null
      : tmplDayFor(date);

export const shortTitle = (d) => cap(d.title.split(/\s*\+\s*/)[0].replace(/^Full\s+/i, ''));

function cycleNow(date) {
  const c = S.core.cycle;
  if (!c || !c.every) return null;
  let start = c.start;
  while (daysBetween(start, date) >= c.every * 7) start = addDays(start, c.every * 7);
  const week = Math.floor(daysBetween(start, date) / 7);
  return { start, week, every: c.every, deload: week === c.every - 1 && c.skip !== start };
}

export const isDeload = (date) => {
  const cy = cycleNow(date);
  return !!(cy && cy.deload) || !!(S.core.cycle && S.core.cycle.force === mondayOf(date));
};

/* Avance le début de cycle et prépare la rotation quand un nouveau cycle commence. */
export function ensureCycle() {
  const c = S.core.cycle;
  if (!c || !c.every) return;
  const cy = cycleNow(today());
  if (!cy || cy.start === c.start) return;
  c.start = cy.start;
  persist(['core']);
}

/* Séance prévue hier ou avant-hier, pas faite depuis, et pas encore traitée. */
export function missedRecent() {
  const t = today();
  const logs = allLogs();
  if (!logs.length) return null;
  const first = logs[0].date;
  for (const n of [1, 2]) {
    const d = addDays(t, -n);
    if (d <= first) continue;
    const sd = sessionDayFor(d);
    if (!sd || logsOn(d).length || (S.core.missSkip || {})[d]) continue;
    if (logs.some((l) => l.dayId === sd.id && l.date > d)) continue;
    return { date: d, day: sd, n };
  }
  return null;
}
