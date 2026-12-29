/* Choisir une séance et la déplacer. */
import { addDays, cap, clone, daysBetween, esc, fmtDate, hm, today } from '../core/utils.js';
import { persist } from '../core/state.js';
import { P } from '../core/program.js';
import { pauseOn, sessionDayFor, shortTitle, tmplDayFor } from '../core/schedule.js';
import { logsOn } from '../core/logs.js';
import { dayMinutes } from '../core/steps.js';
import { haptic } from './haptics.js';
import { closeSheet, openSheet } from './sheet.js';
import { toast } from './toast.js';
import { active, core, longDate } from './format.js';
import { goToDate, logCache, refresh } from './days.js';

export function openPicker(from) {
  const pastDate = typeof from == 'string' ? from : '';
  if (active()) {
    toast("Termine d'abord ta séance en cours");
    return;
  }
  openSheet(
    `<h2>${
      pastDate
        ? `Séance faite ${fmtDate(pastDate, {
            weekday: 'long',
            day: 'numeric',
          })}`
        : 'Quelle séance ?'
    }</h2><div class="rows">${P()
      .map((day) => {
        const last = logCache.filter((log) => log.dayId === day.id).pop();
        return `<button data-a="start" data-d="${day.id}"${pastDate ? ` data-p="${pastDate}"` : ''}><span>${esc(day.title)}<small>${last ? `faite il y a ${daysBetween(last.date, today())} jours` : 'jamais faite'}</small></span><span class="r">${hm(dayMinutes(day))}</span></button>`;
      })
      .join('')}</div>`,
  );
}

export function openMove(date) {
  const day = sessionDayFor(date);
  if (!day) {
    return;
  }
  const days = [-2, -1, 1, 2]
    .map((n) => addDays(date, n))
    .filter((d) => d >= today() && !pauseOn(d) && !logsOn(d).length);
  openSheet(
    `<h2>Déplacer ${esc(shortTitle(day))}</h2><p class="meta">Prévue ${longDate(date)}. Seulement cette fois-ci.</p><div class="rows">${days
      .map((d) => {
        const other = sessionDayFor(d);
        return `<button data-a="moveto" data-f="${date}" data-t="${d}"><span>${cap(
          fmtDate(d, {
            weekday: 'long',
            day: 'numeric',
          }),
        )}</span><span class="r">${other ? `échange avec ${esc(shortTitle(other))}` : 'libre'}</span></button>`;
      })
      .join('')}</div>`,
  );
}

/* Échange les séances de deux dates, sans toucher à la semaine type. */
export function moveSession(from, to) {
  const day = sessionDayFor(from);
  const other = sessionDayFor(to);
  const shift = (core().shift = core().shift || {});
  const before = clone(shift);
  shift[to] = day.id;
  shift[from] = other ? other.id : '';
  [from, to].forEach((date) => {
    const usual = tmplDayFor(date);
    if (shift[date] === (usual ? usual.id : '')) {
      delete shift[date];
    }
  });
  persist(['core']);
  closeSheet();
  goToDate(to, true);
  refresh();
  haptic(2);
  toast(
    `${shortTitle(day)} : ${fmtDate(to, {
      weekday: 'long',
      day: 'numeric',
    })}`,
    'Annuler',
    () => {
      core().shift = before;
      persist(['core']);
      refresh();
      goToDate(from, true);
    },
  );
}
