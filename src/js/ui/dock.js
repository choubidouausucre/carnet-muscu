/* Barre du bas : un seul bouton, dont l'action dépend de l'écran. */
import { daysBetween, shortEx, today } from '../core/utils.js';
import { sessionDayFor, shortTitle } from '../core/schedule.js';
import { logsOn } from '../core/logs.js';
import { $ } from './dom.js';
import { active, currentView, fmtKg } from './format.js';
import { curIndex, dateAt, goToDate } from './days.js';
import {
  backToSession,
  cursor,
  finishSession,
  loadDial,
  repsDial,
  startSession,
  undoState,
  validateSet,
} from './session.js';
import { openPicker } from './planning.js';
import { openWeigh } from './settings.js';
import { openSessionStory } from './story.js';
import { renderProgress } from './progress.js';

export let goAction = null;

/* Choisit le libellé et l'action du bouton principal. */
export function updateDock() {
  const act = active();
  const go = $('#go');
  const date = dateAt(curIndex);
  const now = today();
  let label;
  let value = '';
  let textual = true;
  let calm = false;
  if (act && currentView() === 'jour' && act.date === date) {
    const { st: step, e: entry, d: data } = cursor();
    if (step.k === 'end') {
      label = act.edit ? 'Enregistrer' : 'Terminer la séance';
      goAction = () => finishSession();
    } else {
      label = data.done ? 'Modifier' : 'Valider';
      textual = false;
      goAction = validateSet;
      value = repsDial
        ? entry.type === 'time'
          ? `${repsDial.value} min`
          : loadDial
            ? `${fmtKg(loadDial.value)} × ${repsDial.value}`
            : `${repsDial.value} reps`
        : '';
    }
  } else if (act) {
    label = 'Revenir à la séance';
    goAction = backToSession;
  } else if (currentView() === 'progres') {
    label = 'Me peser';
    goAction = openWeigh;
  } else {
    const day = sessionDayFor(date);
    const done = logsOn(date).length > 0;
    const todayDay = sessionDayFor(now);
    if (!done && day && (date === now || date > now || daysBetween(date, now) < 7)) {
      label = date === now ? 'Démarrer' : 'Faire ce soir';
      value = shortTitle(day);
      goAction = () => startSession(day.id);
      calm = date !== now;
    } else if (date !== now) {
      label = "Aujourd'hui";
      value = todayDay && !logsOn(now).length ? shortTitle(todayDay) : '';
      calm = true;
      goAction = () => goToDate(today(), true);
    } else if (done) {
      label = 'Image de story';
      goAction = () => openSessionStory(logsOn(date).pop().id);
    } else {
      label = 'Choisir une séance';
      calm = true;
      goAction = openPicker;
    }
  }
  $('.k', go).textContent = label;
  const valueEl = $('.v', go);
  valueEl.textContent = value;
  valueEl.classList.toggle('t', textual);
  go.classList.toggle('calm', calm);
  const resting = !!(act && act.rest);
  $('#isl').classList.toggle('open', resting);
  $('#rest').inert = !resting;
  if (resting) {
    const { st: step, e: entry } = cursor();
    $('.nx').textContent = entry ? `${shortEx(entry.name)}${step.k === 'warm' ? ', chauffe' : ''}` : '';
    $('.un').hidden = !undoState;
  }
}

export function setView(view) {
  if (currentView() !== view) {
    $('#app').dataset.view = view;
    $('#jour').inert = view !== 'jour';
    $('#progres').inert = view !== 'progres';
    $('.nav').setAttribute('aria-label', view === 'jour' ? 'Voir mes progrès' : 'Revenir aux jours');
    if (view === 'progres') {
      $('#progres').scrollTop = 0;
      renderProgress();
    }
    updateDock();
  }
}
