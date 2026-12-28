/* Accueil : une page par jour à balayer, bande des jours en haut. */
import { addDays, cap, clamp, daysBetween, dowOf, fmtDate, mondayOf, parseISO, today } from '../core/utils.js';
import { sessionDayFor, shortTitle } from '../core/schedule.js';
import { allLogs, logsOn } from '../core/logs.js';
import { $, $$, reducedMotion } from './dom.js';
import { active, currentView, longDate } from './format.js';
import { doneWave } from './wave.js';
import { renderDone, renderPlanned } from './dayPages.js';
import { closeForgotten, keepAwake, renderSession, tick } from './session.js';
import { updateDock } from './dock.js';
import { applyTheme } from './settings.js';
import { renderProgress } from './progress.js';

let firstDay;

let dayCount;

/* Index du jour affiché, compté depuis firstDay. */
export let curIndex = 0;

export let logCache = [];

export let openedOn = today();

export const dateAt = (i) => addDays(firstDay, i);

export const dayIndex = (date) => clamp(daysBetween(firstDay, date), 0, dayCount - 1);

export const pages = () => $('#pager').children;

function miniBars(date) {
  const done = logsOn(date);
  if (done.length) {
    const tops = doneWave(done[0]).map((group) => Math.max(...group.sets.map((set) => set.v)));
    const max = Math.max(1, ...tops);
    return tops
      .filter(Boolean)
      .slice(0, 6)
      .map((top) => `<i style="height:${Math.round(4 + 10 * (top / max) ** 0.5)}px"></i>`)
      .join('');
  }
  if (sessionDayFor(date) && date >= today()) {
    return '<i style="height:6px"></i><i style="height:10px"></i><i style="height:7px"></i>';
  }
  return '';
}

function buildStrip() {
  logCache = allLogs();
  const now = today();
  const first = logCache.length ? logCache[0].date : now;
  const yearAgo = addDays(now, -364);
  firstDay = mondayOf(first < yearAgo ? yearAgo : first > addDays(now, -7) ? addDays(now, -7) : first);
  dayCount = daysBetween(firstDay, addDays(mondayOf(now), 20)) + 1;
  $('#strip').innerHTML = `<i id="sel"></i>${Array.from(
    {
      length: dayCount,
    },
    (_, i) => {
      const date = dateAt(i);
      return `<button class="day${dowOf(date) === 1 ? ' mon' : ''}" data-a="day" data-i="${i}"></button>`;
    },
  ).join('')}`;
  $('#pager').innerHTML = Array.from(
    {
      length: dayCount,
    },
    () => '<div class="page"></div>',
  ).join('');
  refreshStrip();
}

function refreshStrip() {
  const now = today();
  $$('.day').forEach((el, i) => {
    const date = dateAt(i);
    const done = logsOn(date).length > 0;
    const planned = sessionDayFor(date);
    el.classList.toggle('now', date === now);
    el.classList.toggle('done', done);
    el.innerHTML = `${'DLMMJVS'[dowOf(date)]}<b>${parseISO(date).getDate()}</b><span class="mini">${miniBars(date)}</span>`;
    el.setAttribute(
      'aria-label',
      `${longDate(date)}${done ? ', séance faite' : planned ? `, ${shortTitle(planned)}` : ', repos'}`,
    );
  });
}

let shownWeek = -1;

let pageWidth = 1;

let dayLefts = [];

const widthOf = (el) => el.getBoundingClientRect().width;

function measureStrip() {
  pageWidth = widthOf($('#pager')) || 1;
  const left = $('#strip').getBoundingClientRect().left;
  dayLefts = $$('.day').map((el) => el.getBoundingClientRect().left - left);
}

function moveCursor(pos) {
  const near = Math.round(pos);
  const p = clamp(Math.abs(pos - near) < 0.01 ? near : pos, 0, dayCount - 1);
  const i = Math.floor(p);
  const from = dayLefts[i] || 0;
  const to = dayLefts[i + 1] == null ? from : dayLefts[i + 1];
  $('#sel').style.transform = `translateX(${(from + (to - from) * (p - i)).toFixed(2)}px)`;
}

/* iPhone, appli installée : remplit aussi le bas de l'écran. */
export function fitStandalone() {
  const fullScreen =
    navigator.standalone === true && innerWidth < innerHeight && Math.abs(screen.width - innerWidth) <= 2;
  const style = document.documentElement.style;
  if (fullScreen) {
    style.setProperty('--h', `${screen.height}px`);
  } else {
    style.removeProperty('--h');
  }
}

export function onPagerScroll() {
  const pager = $('#pager');
  if (!pager.clientWidth) {
    return;
  }
  const pos = pager.scrollLeft / pageWidth;
  moveCursor(pos);
  const i = Math.round(pos);
  ensurePage(Math.floor(pos));
  ensurePage(Math.ceil(pos));
  if (i !== curIndex) {
    curIndex = i;
    onDayChange();
  }
}

/* Après un changement de jour : bande, mois, bouton, et pages lointaines vidées. */
function onDayChange() {
  const date = dateAt(curIndex);
  const week = Math.floor(curIndex / 7);
  if (week !== shownWeek) {
    const rail = $('#rail');
    rail.scrollTo({
      left: week * widthOf(rail),
      behavior: shownWeek < 0 || reducedMotion() ? 'auto' : 'smooth',
    });
    shownWeek = week;
  }
  $('#month').textContent = cap(
    fmtDate(addDays(mondayOf(date), 3), {
      month: 'long',
      year: 'numeric',
    }),
  );
  $$('.day[aria-current]').forEach((el) => el.removeAttribute('aria-current'));
  $$('.day')[curIndex].setAttribute('aria-current', 'date');
  $('#head').dataset.m = active() && active().date === date ? 'run' : 'week';
  updateDock();
  clearTimeout(onDayChange.t);
  onDayChange.t = setTimeout(() => {
    ensurePage(curIndex - 1);
    ensurePage(curIndex + 1);
    [...pages()].forEach((page, i) => {
      page.inert = i !== curIndex;
      if (Math.abs(i - curIndex) > 3 && page.firstChild) {
        page.textContent = '';
        page.on = 0;
      }
    });
  }, 180);
}

export function goToDate(date, smooth) {
  const pager = $('#pager');
  const i = dayIndex(date);
  ensurePage(i);
  const near = Math.abs(i - curIndex) <= 1;
  pager.scrollTo({
    left: i * pageWidth,
    behavior: smooth && near && !reducedMotion() ? 'smooth' : 'instant',
  });
  if (!smooth || !near) {
    onPagerScroll();
  }
}

/* Construit la page d'un jour si elle ne l'est pas encore. */
function ensurePage(i) {
  const page = pages()[i];
  if (page && !page.on) {
    renderPage(i);
  }
}

function renderPage(i) {
  const page = pages()[i];
  if (!page) {
    return;
  }
  page.on = 1;
  const date = dateAt(i);
  const act = active();
  if (act && act.date === date) {
    renderSession(page);
    return;
  }
  const done = logsOn(date);
  if (done.length) {
    renderDone(page, done, date);
  } else {
    renderPlanned(page, date);
  }
}

/* Reconstruit les pages proches après un changement de données. */
export function refresh() {
  logCache = allLogs();
  [...pages()].forEach((page) => {
    page.on = 0;
  });
  refreshStrip();
  [curIndex - 1, curIndex, curIndex + 1].forEach(ensurePage);
  $('#head').dataset.m = active() && active().date === dateAt(curIndex) ? 'run' : 'week';
  if (currentView() === 'progres') {
    renderProgress();
  }
  updateDock();
}

/* Reconstruit tout l'écran : ouverture, changement de date, restauration, rotation. */
export function boot() {
  applyTheme();
  logCache = allLogs();
  shownWeek = -1;
  buildStrip();
  const date = active() ? active().date : today();
  curIndex = dayIndex(date);
  fitStandalone();
  measureStrip();
  $('#pager').scrollTo({
    left: curIndex * pageWidth,
    behavior: 'instant',
  });
  moveCursor(curIndex);
  [curIndex - 1, curIndex, curIndex + 1].forEach((i) => {
    const page = pages()[i];
    if (page) {
      page.on = 0;
    }
  });
  ensurePage(curIndex);
  onDayChange();
  closeForgotten();
  if (active()) {
    keepAwake(true);
    tick();
  }
  openedOn = today();
}
