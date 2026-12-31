/* Ajustements ponctuels de décembre 2026, joués une seule fois par téléphone. */
import { clone, today, uid } from '../core/utils.js';
import { mk, month, persist } from '../core/state.js';
import { dayById } from '../core/program.js';
import { tmplDayFor } from '../core/schedule.js';
import { allLogs, logsOn } from '../core/logs.js';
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

/* Aligne l'appli sur les séances déplacées dans l'agenda le 29 décembre : dos mercredi 30, jambes jeudi 31, pecs volume samedi 16 janvier.
   Un jour déjà déplacé à la main dans l'appli n'est pas touché. */
export function alignAgenda() {
  const state = core();
  if (state.plan3012) {
    return;
  }
  state.plan3012 = today();
  const shift = (state.shift = state.shift || {});
  const free = (date) => shift[date] === undefined;
  const now = today();
  if (now <= '2026-12-31' && free('2026-12-30') && !shift['2026-12-31']) {
    if (shift['2026-12-28'] === 'pull') {
      shift['2026-12-28'] = '';
    }
    shift['2026-12-30'] = 'pull';
    shift['2026-12-31'] = 'jambes';
  }
  if (now <= '2027-01-14' && free('2027-01-14') && free('2027-01-16')) {
    shift['2027-01-14'] = '';
    shift['2027-01-16'] = 'pecs2';
  }
  persist(['core']);
}

/* Dos décalé au jeudi 31 décembre, jambes sautées cette semaine-là (demande de Charles du 30).
   Ne touche à rien si les deux jours ne sont plus ceux posés par alignAgenda. */
export function moveBackTo31() {
  const state = core();
  if (state.plan3112) {
    return;
  }
  state.plan3112 = today();
  const shift = (state.shift = state.shift || {});
  if (shift['2026-12-30'] === 'pull' && shift['2026-12-31'] === 'jambes' && !logsOn('2026-12-30').length) {
    shift['2026-12-30'] = '';
    shift['2026-12-31'] = 'pull';
  }
  persist(['core']);
}

/* Dos encore décalé, du jeudi 31 décembre au vendredi 1er janvier (demande de Charles du 31).
   Ne touche à rien si la séance est faite ou déjà déplacée à la main. */
export function moveBackTo0101() {
  const state = core();
  if (state.plan0101) {
    return;
  }
  state.plan0101 = today();
  const shift = (state.shift = state.shift || {});
  if (shift['2026-12-31'] === 'pull' && !shift['2027-01-01'] && !logsOn('2026-12-31').length) {
    shift['2026-12-31'] = '';
    shift['2027-01-01'] = 'pull';
  }
  persist(['core']);
}

/* Salle fermée le 1er janvier : dos le samedi 2 à la place de pecs volume, sauté cette semaine-là (choix de Charles du 31).
   Ne touche à rien si une des deux séances est faite ou déjà déplacée à la main. */
export function moveBackTo0201() {
  const state = core();
  if (state.plan0201) {
    return;
  }
  state.plan0201 = today();
  const shift = (state.shift = state.shift || {});
  const done = logsOn('2027-01-01').length || logsOn('2027-01-02').length;
  if (shift['2027-01-01'] === 'pull' && shift['2027-01-02'] === 'pecs2' && !done) {
    shift['2027-01-01'] = '';
    shift['2027-01-02'] = 'pull';
  }
  persist(['core']);
}

/* Semaine du 4 janvier décalée (demande de Charles du 31) : pecs volume lundi, pecs force mercredi, jambes jeudi, dos vendredi comme d'habitude.
   Ne touche à rien si un de ces jours est déjà déplacé à la main ou fait. */
export function shiftWeek0401() {
  const state = core();
  if (state.plan0401) {
    return;
  }
  state.plan0401 = today();
  const shift = (state.shift = state.shift || {});
  const week = { '2027-01-04': 'pecs2', '2027-01-06': 'push', '2027-01-07': 'jambes' };
  const free = (date) => shift[date] === undefined && !logsOn(date).length;
  if (today() <= '2027-01-04' && Object.keys(week).every(free)) {
    Object.assign(shift, week);
  }
  persist(['core']);
}
