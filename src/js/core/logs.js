/* Séances enregistrées : lecture, volumes, durées, suppression. */
import { e1rm, fmt, monthKey, num } from './utils.js';
import { mk, month, persist, S } from './state.js';
import { findEx } from './program.js';

export function allLogs() {
  return Object.values(S.months)
    .flatMap((m) => m.logs || [])
    .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : (a.startedAt || 0) - (b.startedAt || 0)));
}

export const logsOn = (date) => ((S.months[monthKey(date)] || {}).logs || []).filter((l) => l.date === date);

export function lastEntryFor(exId) {
  const logs = allLogs();
  for (let i = logs.length - 1; i >= 0; i--) {
    const e = logs[i].entries.find((x) => x.exId === exId && x.sets.some((s) => s.done));
    if (e) return { log: logs[i], entry: e };
  }
  return null;
}

export const partsOf = (s) => (s.L || s.R ? [s.L, s.R].filter(Boolean) : [s]);

const sidesOf = (s) => (s && (s.L || s.R) ? [s.L, s.R].filter(Boolean) : [s]);

export const setDoneParts = (s) => sidesOf(s).filter((x) => x && x.done);

export const bestE1 = (entry) => Math.max(0, ...entry.sets.flatMap(setDoneParts).map((x) => e1rm(num(x.w), num(x.r))));

export const entryVolume = (entry) =>
  entry.sets.reduce((a, s) => a + setDoneParts(s).reduce((b, x) => b + (num(x.w) || 0) * (num(x.r) || 0), 0), 0);

export const maxReps = (entry) => Math.max(0, ...entry.sets.flatMap(setDoneParts).map((x) => num(x.r) || 0));

export function bestSetLabel(entry) {
  let best = null;
  entry.sets.forEach((s) =>
    setDoneParts(s).forEach((x) => {
      const v = x.w ? e1rm(num(x.w), num(x.r)) : num(x.r) || 0;
      if (!best || v > best.v) best = { v, x };
    }),
  );
  if (!best) return '—';
  return best.x.w ? `${fmt(best.x.w, 2)} × ${best.x.r}` : best.x.t ? best.x.t : `${best.x.r} reps`;
}

export function uniGap(entry) {
  if (!entry || !entry.uni) return null;
  let L = 0;
  let R = 0;
  entry.sets.forEach((s) => {
    if (s.L && (s.L.done || s.L.done === undefined)) L += (num(s.L.w) || 1) * (num(s.L.r) || 0);
    if (s.R && (s.R.done || s.R.done === undefined)) R += (num(s.R.w) || 1) * (num(s.R.r) || 0);
  });
  if (!L || !R) return null;
  return { pct: (Math.abs(L - R) / Math.max(L, R)) * 100, weak: L < R ? 'L' : 'R' };
}

export function exHistory(exId) {
  return allLogs()
    .map((l) => {
      const e = l.entries.find((x) => x.exId === exId);
      if (!e) return null;
      const parts = e.sets
        .filter((s) => s.done)
        .flatMap(partsOf)
        .filter((x) => x.w);
      if (!parts.length) return { date: l.date, entry: e, top: null, e1: null };
      return {
        date: l.date,
        entry: e,
        top: Math.max(...parts.map((x) => x.w)),
        e1: Math.max(...parts.map((x) => e1rm(x.w, x.r))),
      };
    })
    .filter(Boolean);
}

/* Durée réelle : si la séance est restée ouverte (oubli du bouton Terminer), on s'arrête 5 min après la dernière série. */
export function lastActivity(entries) {
  let mx = 0;
  const see = (x) => {
    if (x && x.at && x.at > mx) mx = x.at;
  };
  (entries || []).forEach((e) => {
    (e.sets || []).forEach((st) => {
      see(st);
      see(st.L);
      see(st.R);
    });
    (e.warm || []).forEach(see);
  });
  return mx;
}

function logSpan(log) {
  if (!log.endedAt || !log.startedAt) return null;
  let end = log.endedAt;
  const last = lastActivity(log.entries);
  if (end - log.startedAt > 3 * 36e5 && last > log.startedAt) end = Math.min(end, last + 5 * 60000);
  return Math.max(60000, end - log.startedAt);
}

export const logMinutes = (log) => {
  const ms = logSpan(log);
  return ms ? Math.round(ms / 60000) : null;
};

/* Retire la séance, annule les records qu'elle avait battus et les objectifs « prochaine fois » qu'elle avait posés. */
export function deleteLogData(log) {
  const m = month(log.date);
  m.logs = m.logs.filter((l) => l.id !== log.id);
  const ids = new Set(log.entries.map((e) => e.exId));
  const mine = m.prs.filter((p) => p.src === 'séance' && p.date === log.date && ids.has(p.exId));
  mine.forEach((p) => {
    const fx = findEx(p.exId);
    if (fx && fx.ex.pr === p.value) fx.ex.pr = p.prev;
  });
  m.prs = m.prs.filter((p) => !mine.includes(p));
  if (log.report && log.report.next && S.core.next) {
    Object.keys(log.report.next).forEach((k) => {
      const cur = S.core.next[k];
      if (!cur || cur.date !== log.date) return;
      const prev = allLogs()
        .filter((l) => !l.deload && l.report && l.report.next && l.report.next[k])
        .pop();
      if (prev) S.core.next[k] = Object.assign({ date: prev.date }, prev.report.next[k]);
      else delete S.core.next[k];
    });
  }
  persist(['core', mk(log.date)]);
}
