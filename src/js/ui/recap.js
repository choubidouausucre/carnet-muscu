/* Bilan du mois. */
import { addDays, cap, esc, fmt, fmtDate, fmtInt, hm, shortEx, today } from '../core/utils.js';
import { getS, persist } from '../core/state.js';
import { findEx } from '../core/program.js';
import { shortTitle } from '../core/schedule.js';
import { allLogs, bestSetLabel, entryVolume, exHistory, logMinutes } from '../core/logs.js';
import { $, $$ } from './dom.js';
import { openSheet } from './sheet.js';
import { core, fmtKg, shortDate } from './format.js';
import { scrubWave, waveHTML } from './wave.js';

export const logVolume = (log) => log.entries.reduce((sum, entry) => sum + entryVolume(entry), 0);

export const splitWeight = (kg) => (kg >= 1000 ? [fmt(kg / 1000, kg >= 100000 ? 0 : 1), 't'] : [fmtInt(kg), 'kg']);

const shiftMonth = (ym, delta) => {
  const [year, month] = ym.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1 + delta, 1)).toISOString().slice(0, 7);
};

export const monthTitle = (ym) =>
  cap(
    fmtDate(`${ym}-01`, {
      month: 'long',
      year: 'numeric',
    }),
  );

const monthName = (ym) =>
  fmtDate(`${ym}-01`, {
    month: 'long',
  });

/* Chiffres d'un mois (ym = AAAA-MM), comparés au mois d'avant et aux 60 jours précédents. */
export function monthRecap(ym) {
  const all = allLogs();
  const logs = all.filter((log) => log.date.startsWith(ym));
  const start = `${ym}-01`;
  const since = addDays(start, -60);
  const exIds = [
    ...new Set(
      logs
        .filter((log) => !log.deload)
        .flatMap((log) => log.entries.filter((entry) => entry.type === 'wr').map((entry) => entry.exId)),
    ),
  ];
  const gains = [];
  exIds.forEach((exId) => {
    const found = findEx(exId);
    if (!found) {
      return;
    }
    const history = exHistory(exId).filter((point) => point.e1);
    const inMonth = history.filter((point) => point.date.startsWith(ym));
    const before = history.filter((point) => point.date < start && point.date >= since);
    if (!inMonth.length) {
      return;
    }
    const best = (points) => points.reduce((top, point) => (point.e1 > top.e1 ? point : top));
    let from;
    let to;
    if (before.length) {
      from = best(before);
      to = best(inMonth);
    } else if (inMonth.length > 1) {
      from = inMonth[0];
      to = inMonth[inMonth.length - 1];
    } else {
      return;
    }
    gains.push({
      id: exId,
      name: shortEx(found.ex.name),
      pct: to.e1 / from.e1 - 1,
      a: bestSetLabel(from.entry),
      b: bestSetLabel(to.entry),
    });
  });
  gains.sort((a, b) => b.pct - a.pct);
  const byExercise = {};
  ((getS().months[ym] || {}).prs || []).forEach((pr) => {
    if (pr.prev == null || !(pr.value > pr.prev) || !findEx(pr.exId)) {
      return;
    }
    const known = byExercise[pr.exId];
    byExercise[pr.exId] = {
      id: pr.exId,
      name: shortEx(findEx(pr.exId).ex.name),
      value: pr.value,
      prev: known ? known.prev : pr.prev,
      date: pr.date,
    };
  });
  const records = Object.values(byExercise).sort((a, b) => b.value / b.prev - a.value / a.prev);
  const prevYm = shiftMonth(ym, -1);
  const prevLogs = all.filter((log) => log.date.startsWith(prevYm));
  const fullPrev = all.length && all[0].date <= `${prevYm}-07`;
  const thisMonth = today().slice(0, 7);
  return {
    ym,
    live: ym === thisMonth,
    logs,
    tons: logs.reduce((sum, log) => sum + logVolume(log), 0),
    before: fullPrev && prevLogs.length ? prevLogs.reduce((sum, log) => sum + logVolume(log), 0) : null,
    beforeName: monthName(prevYm),
    min: logs.reduce((sum, log) => {
      const min = logMinutes(log);
      return sum + (min > 1 && min < 300 ? min : 0);
    }, 0),
    force: gains,
    up: gains.filter((gain) => gain.pct >= 0.005).length,
    records,
    prev: all.some((log) => log.date < start) ? prevYm : null,
    next: ym < thisMonth ? shiftMonth(ym, 1) : null,
  };
}

const signedPct = (pct) => `${pct >= 0.005 ? '+' : pct <= -0.005 ? '−' : ''}${fmt(Math.abs(pct) * 100, 0)}\u00a0%`;

export const monthWave = (recap) =>
  recap.logs.map((log) => ({
    name: shortTitle(log),
    sets: [
      {
        v: logVolume(log),
        d: 1,
        t: '',
        l: log,
      },
    ],
  }));

export function openMonth(ym) {
  const recap = monthRecap(ym);
  const total = splitWeight(recap.tons);
  const fmtTons = (kg) => splitWeight(kg).join(' ');
  const diff = recap.before == null || recap.live ? null : recap.tons - recap.before;
  if (!recap.live && core().recapSeen !== ym) {
    core().recapSeen = ym;
    persist(['core']);
  }
  const arrow = (target, label, path) =>
    `<button class="ico" data-a="month" data-m="${target || ''}" aria-label="${label}"${target ? '' : ' disabled'}><svg viewBox="0 0 24 24"><path d="${path}"/></svg></button>`;
  const summary = `${recap.logs.length} séance${recap.logs.length > 1 ? 's' : ''}${recap.min ? `, ${hm(recap.min)} à la salle` : ''}`;
  openSheet(`<div class="mh"><h2>${esc(monthTitle(ym))}</h2><span>${arrow(recap.prev, 'Mois précédent', 'M15 5l-7 7 7 7')}${arrow(recap.next, 'Mois suivant', 'M9 5l7 7-7 7')}</span></div>
    ${
      recap.logs.length
        ? `<div class="read"><b>${total[0]}</b><span>${total[1] === 't' ? 'tonnes soulevées' : 'kilos soulevés'}<br>${diff == null ? (recap.live ? 'mois en cours' : recap.prev ? 'premier mois complet' : 'tes débuts dans Carnet') : `${fmtTons(Math.abs(diff))} de ${diff >= 0 ? 'plus' : 'moins'} qu'en ${esc(recap.beforeName)}`}</span></div>
    <div>${waveHTML(monthWave(recap)).replace('class="wave"', 'class="wave mw"')}<p class="cap">${summary}</p></div>
    ${
      recap.force.length
        ? `<div><div class="mt"><b>Force</b><span>${recap.up} exercice${recap.up > 1 ? 's' : ''} en hausse sur ${recap.force.length}</span></div><div class="rows tight">${recap.force
            .filter((gain) => gain.pct >= 0.005)
            .slice(0, 3)
            .map(
              (gain) =>
                `<button data-a="hist" data-x="${esc(gain.id)}"><span>${esc(gain.name)}<small>${esc(gain.a)} → ${esc(gain.b)}</small></span><span class="r${gain.pct >= 0.005 ? ' up' : ''}">${signedPct(gain.pct)}</span></button>`,
            )
            .join('')}</div></div>`
        : ''
    }
    ${
      recap.records.length
        ? `<div><div class="mt"><b>Records</b><span>${recap.records.length}</span></div><div class="rows tight">${recap.records
            .slice(0, 3)
            .map(
              (record) =>
                `<button data-a="hist" data-x="${esc(record.id)}"><span>${esc(record.name)}</span><span class="r"><b class="n" style="color:var(--fg)">${fmtKg(record.value)} kg</b><small>avant ${fmtKg(record.prev)}</small></span></button>`,
            )
            .join('')}</div></div>`
        : ''
    }
    <button class="big" data-a="mstory" data-m="${ym}"><span>En faire une image</span></button>`
        : '<p class="sum">Aucune séance ce mois-ci.</p>'
    }`);
  const wave = $('.mw');
  if (wave) {
    const caption = $('.cap', wave.parentNode);
    const logs = recap.logs;
    scrubWave(wave, monthWave(recap), (text) => {
      if (!text) {
        caption.textContent = summary;
        caption.classList.remove('on');
      } else {
        const log = logs[$$('i', wave).findIndex((bar) => bar.classList.contains('h'))];
        caption.textContent = `${cap(shortDate(log.date))} · ${shortTitle(log)} · ${fmtTons(log.entries.reduce((sum, entry) => sum + entryVolume(entry), 0))}`;
        caption.classList.add('on');
      }
    });
  }
}
