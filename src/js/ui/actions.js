/* Ce que fait chaque bouton : l'attribut data-a du HTML donne le nom de l'action. */
import { clamp, clone, fmt, shortEx, today } from '../core/utils.js';
import { backupText, getS, mk, month, persist, setS } from '../core/state.js';
import { exInDay, findEx } from '../core/program.js';
import { deleteLogData } from '../core/logs.js';
import { buildSteps, makeEntry, stepKey } from '../core/steps.js';
import { $, $$ } from './dom.js';
import { haptic } from './haptics.js';
import { closeSheet } from './sheet.js';
import { toast } from './toast.js';
import { active, core, currentView } from './format.js';
import { dateAt, dayIndex, goToDate, pages, refresh } from './days.js';
import {
  adjustRest,
  checkAll,
  cursor,
  editLog,
  endRest,
  finishSession,
  forgetFocus,
  forgetUndo,
  jumpTo,
  keepAwake,
  loadDial,
  renderRunWave,
  renderSession,
  repsDial,
  saveSoon,
  skipExercise,
  startSession,
  swapExercise,
  tick,
  undoSet,
  updateSession,
} from './session.js';
import { openAddToSession, openAdvice, openSessionMenu, openSwap } from './sessionSheets.js';
import { logById, openFeel, saveFeel } from './feel.js';
import { goAction, setView, updateDock } from './dock.js';
import { moveSession, openMove, openPicker } from './planning.js';
import { openAddExercise, openExercise, openHistory } from './exercise.js';
import { applyTheme, openSettings, openWeigh } from './settings.js';
import { monthRecap, openMonth } from './recap.js';
import { monthStory, openSessionStory, openStory, redrawStory, shareStory, story } from './story.js';
import { drawStrengthChart, selectStrength } from './progress.js';
import { applyUpdate, checkUpdate } from './update.js';

export const ACTIONS = {
  go: () => goAction && goAction(),
  nav: () => {
    haptic();
    setView(currentView() === 'jour' ? 'progres' : 'jour');
  },
  day: (el) => {
    haptic();
    goToDate(dateAt(+el.dataset.i), true);
  },
  close: closeSheet,
  open: (el) => goToDate(el.dataset.d, true),
  menu: openSettings,
  runmenu: openSessionMenu,
  start: (el) => startSession(el.dataset.d, el.dataset.p),
  past: (el) => openPicker(el.dataset.d),
  all: checkAll,
  pick: () => openPicker(),
  month: (el) => {
    if (el.dataset.m) {
      haptic();
      openMonth(el.dataset.m);
    }
  },
  story: (el) => openSessionStory(el.dataset.id),
  edit: (el) => editLog(el.dataset.id),
  mstory: (el) => openStory(monthStory(monthRecap(el.dataset.m))),
  sshare: shareStory,
  sstyle: (el) => {
    haptic();
    if (el.dataset.v === 'photo') {
      $('#sph').click();
      return;
    }
    story.style = el.dataset.v;
    redrawStory();
  },
  weigh: openWeigh,
  move: (el) => openMove(el.dataset.d),
  moveto: (el) => moveSession(el.dataset.f, el.dataset.t),
  ex: (el) => openExercise(el.dataset.x, el.dataset.d),
  hist: (el) => openHistory(el.dataset.x),
  addex: (el) => openAddExercise(el.dataset.d),
  exadd: (el) => {
    const ex = exInDay(el.dataset.x, el.dataset.d).ex;
    ex.enabled = true;
    persist(['core']);
    closeSheet();
    refresh();
    toast(`${shortEx(ex.name)} ajouté`, 'Annuler', () => {
      ex.enabled = false;
      persist(['core']);
      refresh();
    });
  },
  exon: (el) => {
    const ex = exInDay(el.dataset.x, el.dataset.d).ex;
    ex.enabled = !ex.enabled;
    el.setAttribute('aria-checked', ex.enabled);
    persist(['core']);
    haptic();
  },
  exsets: (el) => {
    const ex = exInDay(el.dataset.x, el.dataset.d).ex;
    ex.sets = clamp(ex.sets + +el.dataset.v, 1, 10);
    $('b', el.parentNode).textContent = ex.sets;
    persist(['core']);
    haptic();
  },
  exuse: (el) => {
    const ex = exInDay(el.dataset.x, el.dataset.d).ex;
    ex.use = el.dataset.v === '' ? null : +el.dataset.v;
    persist(['core']);
    haptic();
    openExercise(el.dataset.x, el.dataset.d);
  },
  jump: (el) => {
    closeSheet();
    haptic();
    jumpTo(+el.dataset.e, el.dataset.s == null ? null : +el.dataset.s);
  },
  to: (el) => {
    const act = active();
    act.at = el.dataset.k;
    if (act.rest) {
      act.rest.key = act.at;
    }
    saveSoon();
    updateSession(0);
  },
  swap: openSwap,
  swapto: (el) => swapExercise(el.dataset.x),
  how: openAdvice,
  skipex: skipExercise,
  skip: () => {
    haptic();
    endRest(false);
  },
  less: () => adjustRest(-15),
  more: () => adjustRest(15),
  undo: undoSet,
  skipwarm: () => {
    const { a: act, st: step } = cursor();
    act.at = stepKey(buildSteps(act).find((s) => s.k === 'set' && s.ei === step.ei));
    if (act.rest) {
      act.rest.key = act.at;
    }
    saveSoon();
    closeSheet();
    updateSession(1);
  },
  addset: () => {
    const { a: act, st: step, e: entry } = cursor();
    if (!entry) {
      closeSheet();
      return;
    }
    const blank = () => ({
      w: entry.tw,
      r: null,
      rir: null,
      done: false,
    });
    entry.sets.push(
      entry.uni
        ? {
            L: blank(),
            R: blank(),
            done: false,
          }
        : Object.assign(blank(), {
            t: null,
            d: null,
          }),
    );
    saveSoon();
    closeSheet();
    renderRunWave();
    updateSession(0);
    toast('Une série ajoutée');
  },
  addrun: openAddToSession,
  runadd: (el) => {
    const act = active();
    const found = findEx(el.dataset.x);
    const atEnd = act.at === 'end';
    const entry = makeEntry(
      found.ex,
      new Set(act.entries.filter((e) => e.type === 'wr').map((e) => e.muscle)),
      act.deload,
    );
    entry.ss = false;
    let at = act.entries.length;
    while (!atEnd && at > 0 && act.entries[at - 1].type === 'time' && at - 1 > cursor().st.ei) {
      at--;
    }
    act.entries.splice(at, 0, entry);
    if (atEnd) {
      act.at = stepKey(buildSteps(act).find((s) => s.ei === at));
    }
    saveSoon();
    closeSheet();
    forgetFocus();
    renderSession(pages()[dayIndex(act.date)]);
    updateDock();
    toast(`${shortEx(entry.name)} ajouté`);
  },
  finish: () => {
    closeSheet();
    finishSession();
  },
  abort: () => {
    const act = clone(active());
    closeSheet();
    core().active = null;
    forgetUndo();
    keepAwake(false);
    persist(['core']);
    refresh();
    toast(act.edit ? 'Correction annulée' : 'Séance abandonnée', 'Annuler', () => {
      core().active = act;
      persist(['core']);
      keepAwake(true);
      refresh();
      tick();
    });
  },
  feel: (el) => openFeel(el.dataset.id),
  rate: (el) => {
    $$('button', el.parentNode).forEach((button) => button.setAttribute('aria-pressed', button === el));
    haptic();
  },
  feelok: (el) => {
    saveFeel(logById(el.dataset.id));
    const id = el.dataset.id;
    closeSheet();
    refresh();
    toast("C'est noté", 'Image de story', () => openSessionStory(id));
  },
  dellog: (el) => {
    const before = JSON.stringify(getS());
    deleteLogData(logById(el.dataset.id));
    refresh();
    toast('Séance supprimée', 'Annuler', () => {
      const state = JSON.parse(before);
      setS(state);
      persist(['core', mk(el.dataset.d)]);
      refresh();
    });
  },
  weighok: () => {
    const date = $('#wdate').value || today();
    const weight = Math.round(openWeigh.d.value * 10) / 10;
    const data = month(date);
    const old = data.body.find((b) => b.date === date);
    data.body = data.body.filter((b) => b.date !== date);
    data.body.push(
      Object.assign({}, old, {
        date,
        weight,
      }),
    );
    persist([mk(date)]);
    closeSheet();
    refresh();
    haptic(2);
    toast(`${fmt(weight, 1)} kg enregistrés`);
  },
  sel: (el) => {
    selectStrength(el.dataset.x);
    $$('.hs button').forEach((button) => button.setAttribute('aria-pressed', button === el));
    haptic();
    drawStrengthChart();
  },
  set: (el) => {
    const settings = core().settings;
    const key = el.dataset.k;
    settings[key] = settings[key] === false;
    el.setAttribute('aria-checked', settings[key]);
    persist(['core']);
    haptic();
  },
  theme: (el) => {
    core().settings.theme = el.dataset.v;
    persist(['core']);
    applyTheme();
    $$('.seg button').forEach((button) => button.setAttribute('aria-pressed', button === el));
    if (loadDial) {
      loadDial.measure();
    }
    if (repsDial) {
      repsDial.measure();
    }
  },
  export: async () => {
    const name = `carnet-charles-${today()}.json`;
    core().lastBackup = today();
    persist(['core']);
    const file = new File([backupText()], name, {
      type: 'application/json',
    });
    try {
      if (
        navigator.canShare &&
        navigator.canShare({
          files: [file],
        }) &&
        matchMedia('(pointer: coarse)').matches
      ) {
        await navigator.share({
          files: [file],
        });
        return;
      }
    } catch (err) {
      if (err.name === 'AbortError') {
        return;
      }
    }
    const link = document.createElement('a');
    link.href = URL.createObjectURL(file);
    link.download = name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 4000);
  },
  import: () => $('#imp').click(),
  update: () => {
    closeSheet();
    checkUpdate(true).then(applyUpdate);
  },
};
