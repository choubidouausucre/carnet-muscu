/* Ajustements ponctuels de décembre 2026, joués une seule fois par téléphone. */
import { clone, today, uid } from '../core/utils.js';
import { mk, month, persist } from '../core/state.js';
import { dayById } from '../core/program.js';
import { tmplDayFor } from '../core/schedule.js';
import { allLogs } from '../core/logs.js';
import { toast } from './toast.js';
import { core } from './format.js';
import { goToDate } from './days.js';
import { setView } from './dock.js';

/* Dos du 21 décembre : recopié de la séance précédente s'il manque. */
export function addMissedBackSession() {
  const state = core();
  const day = '2026-12-21';
  if (state.fix2112 || today() < day) {
    return;
  }
  const logs = allLogs();
  if (!logs.length) {
    return;
  }
  state.fix2112 = today();
  let added = null;
  if (!logs.some((log) => log.dayId === 'pull' && log.date >= '2026-12-20' && log.date <= '2026-12-22')) {
    const last = logs.filter((log) => log.dayId === 'pull' && log.date < day).pop();
    if (last) {
      const entries = clone(last.entries).filter((entry) => entry.type !== 'time' && entry.sets.length);
      entries.forEach((entry) => {
        entry.warmPlanned = 0;
        entry.warmDone = 0;
        entry.sets.forEach((set) =>
          [set, set.L, set.R].forEach((part) => {
            if (part) {
              part.at = null;
              delete part.rb;
              delete part.rt;
            }
          }),
        );
      });
      month(day).logs.push({
        id: uid(),
        date: day,
        dayId: 'pull',
        title: last.title,
        startedAt: null,
        endedAt: null,
        entries,
        note: '',
        deload: false,
        copied: last.date,
        report: null,
      });
      added = true;
    }
  }
  persist(['core', mk(day)]);
  if (added) {
    setTimeout(
      () =>
        toast('Ta séance de dos de lundi est ajoutée', 'La voir', () => {
          setView('jour');
          goToDate(day, true);
        }),
      700,
    );
  }
}

/* Séances des fêtes, du 23 décembre au 3 janvier. */
export function planHolidays() {
  const state = core();
  if (state.plan2212 || today() > '2027-01-02') {
    return;
  }
  state.plan2212 = today();
  const shift = (state.shift = state.shift || {});
  Object.entries({
    '2026-12-23': 'jambes',
    '2026-12-24': '',
    '2026-12-25': '',
    '2026-12-26': 'push',
    '2026-12-27': '',
    '2026-12-28': 'pull',
    '2026-12-29': '',
    '2026-12-30': 'jambes',
    '2026-12-31': '',
    '2027-01-01': '',
    '2027-01-02': 'pecs2',
    '2027-01-03': '',
  }).forEach(([date, id]) => {
    if (date < today() || (id && !dayById(id))) {
      return;
    }
    const usual = tmplDayFor(date);
    if ((usual ? usual.id : '') === id) {
      delete shift[date];
    } else {
      shift[date] = id;
    }
  });
  persist(['core']);
}
