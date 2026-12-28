/* Séance en cours : séries, chrono de repos, enregistrement, correction. */
import { clamp, clock, clone, esc, fmtDate, num, repsMin, shortEx, today, uid } from '../core/utils.js';
import { mk, month, persist } from '../core/state.js';
import { dayById, findEx } from '../core/program.js';
import { isDeload, shortTitle } from '../core/schedule.js';
import { deleteLogData, lastActivity, lastEntryFor, setDoneParts } from '../core/logs.js';
import { loadStep, targetWeight, warmupsFor } from '../core/progress.js';
import {
  buildSteps,
  entryStarted,
  firstOpenWork,
  makeEntry,
  restAfter,
  restFor,
  stepData,
  stepKey,
} from '../core/steps.js';
import { audioUnlock, beep } from '../core/audio.js';
import { computeReport, summarize, verdictOf } from '../core/report.js';
import { $, $$, EASE_OUT, reducedMotion } from './dom.js';
import { haptic } from './haptics.js';
import { Dial } from './dial.js';
import { closeSheet } from './sheet.js';
import { toast, wipe } from './toast.js';
import { active, core, fmtKg } from './format.js';
import { activeWave, scrubWave, setText, waveHTML } from './wave.js';
import { dayIndex, goToDate, logCache, pages, refresh } from './days.js';
import { logById, openFeel } from './feel.js';
import { setView, updateDock } from './dock.js';

export let loadDial = null;

export let repsDial = null;

/* Copie de la séance avant la dernière série, pour Annuler. */
export let undoState = null;

/* Exercice affiché : tant qu'il ne change pas, les réglettes restent en place. */
let focusKey = null;

/* Où en est la séance : a = séance, steps = étapes, i = index, st = étape, e = exercice, d = série. */
export function cursor() {
  const act = active();
  const steps = buildSteps(act);
  let i = steps.findIndex((step) => stepKey(step) === act.at);
  if (i < 0) {
    const first = firstOpenWork(act, steps);
    i = first ? steps.indexOf(first) : steps.length - 1;
    act.at = stepKey(steps[i]);
  }
  return {
    a: act,
    steps,
    i,
    st: steps[i],
    e: steps[i].k === 'end' ? null : act.entries[steps[i].ei],
    d: stepData(act, steps[i]),
  };
}

export const saveSoon = () => persist(['core'], 120);

/* Avec pastDate, on note après coup une séance déjà faite : ni chrono, ni échauffement. */
export function startSession(dayId, pastDate) {
  if (active()) {
    backToSession();
    return;
  }
  const day = dayById(dayId);
  if (!day) {
    return;
  }
  const warmed = new Set();
  const date = pastDate || today();
  const light = isDeload(date);
  const act = {
    v: 2,
    id: uid(),
    dayId: day.id,
    title: day.title,
    date,
    startedAt: Date.now(),
    entries: day.exercises.filter((ex) => ex.enabled).map((ex) => makeEntry(ex, warmed, light)),
    note: '',
    at: null,
    rest: null,
    deload: light,
  };
  if (pastDate) {
    act.back = true;
    act.entries.forEach((entry) => {
      entry.warm = [];
    });
  }
  if (!act.entries.length) {
    toast('Aucun exercice actif dans cette séance');
    return;
  }
  act.at = stepKey(buildSteps(act)[0]);
  core().active = act;
  persist(['core']);
  if (!pastDate) {
    audioUnlock();
    keepAwake(true);
  }
  undoState = null;
  haptic(2);
  closeSheet();
  setView('jour');
  goToDate(act.date, false);
  refresh();
  pages()[dayIndex(act.date)].scrollTop = 0;
  tick();
}

export const backToSession = () => {
  closeSheet();
  setView('jour');
  goToDate(active().date, true);
};

export function renderSession(page) {
  const { a: act, st: step, e: entry, d: data } = cursor();
  focusKey = null;
  [loadDial, repsDial].forEach((dial) => dial && dial.stop());
  loadDial = repsDial = null;
  if (step.k === 'end') {
    page.innerHTML = `<div class="in"><h1>${act.edit ? 'Corriger' : 'Terminé'}</h1><p class="sum">${act.edit ? 'Touche un exercice, puis la série à changer.' : 'Toutes les séries sont faites. Ajoute un exercice si tu en veux encore, sinon enregistre ta séance.'}</p><div class="acts"><button class="txt" data-a="addrun">Ajouter un exercice</button></div>${sessionListHTML(act, step)}</div>`;
  } else {
    page.innerHTML = `<div class="in"><section class="focus"></section>${sessionListHTML(act, step)}</div>`;
    renderFocus(page);
  }
  renderRunWave();
}

export function renderRunWave() {
  const { a: act } = cursor();
  const groups = activeWave(act);
  $('#rtitle').textContent = shortTitle(act);
  const box = $('#rwave');
  box.innerHTML = waveHTML(groups);
  const title = $('#rtitle');
  const name = shortTitle(act);
  scrubWave(
    $('.wave', box),
    groups,
    (text) => {
      title.textContent = text || name;
      $('#rtime').hidden = !!text;
    },
    (set) => {
      if (!(cursor().st.ei === set.ei && cursor().st.si === set.si)) {
        jumpTo(set.ei, set.si);
      }
    },
  );
}

function sessionListHTML(act, step) {
  return `<p class="lbl">Toute la séance</p><ol class="exs run">${act.entries
    .map((entry, i) => {
      const sets = entry.sets.filter((s) => !s.skip);
      return `<li><button class="${sets.length > 0 && sets.every((s) => s.done) ? 'full' : ''}${step.ei === i ? ' cur' : ''}" data-a="jump" data-e="${i}"><span class="nm">${esc(shortEx(entry.name))}</span><span class="s">${entry.type === 'time' ? 'cardio' : `${fmtKg(entry.tw)} kg × ${esc(entry.treps)}`}</span><span class="dots">${sets.map((s) => `<i${s.done ? ' class="d"' : ''}></i>`).join('')}</span></button></li>`;
    })
    .join('')}</ol>`;
}

const SIDE_TEXT = {
  L: 'côté gauche',
  R: 'côté droit',
};

/* Charge et reps proposées pour une série. */
function defaultsFor(entry, step, data) {
  if (step.k === 'warm') {
    return {
      w: data.w,
      r: data.r,
    };
  }
  const set = entry.sets[step.si];
  const other = step.side ? set[step.side === 'L' ? 'R' : 'L'] : null;
  return {
    w: data.w != null ? data.w : entry.tw,
    r: data.r != null ? data.r : other && other.done ? other.r : entry.tr || repsMin(entry.treps) || 10,
  };
}

/* Exercice en cours. direction : sens de l'animation (1 suivant, -1 précédent). */
function renderFocus(page, direction) {
  const { a: act, st: step, e: entry, d: data } = cursor();
  const box = $('.focus', page);
  if (!box) {
    renderSession(page);
    return;
  }
  const found = findEx(entry.exId);
  const ex = found ? found.ex : {};
  const warmCount = entry.warm.length;
  const previous = act.edit ? null : lastEntryFor(entry.exId);
  const lastTime =
    previous && entry.type !== 'time'
      ? `Dernière fois ${esc(
          previous.entry.sets
            .map((set) => setText(previous.entry, set))
            .filter((text, i, all) => i === 0 || text !== all[i - 1])
            .slice(0, 3)
            .join(', '),
        )}`
      : entry.type === 'time' || act.edit
        ? ''
        : 'Première fois sur cet exercice';
  const heading =
    step.k === 'warm'
      ? `Chauffe ${step.wi + 1} sur ${warmCount}`
      : `Série ${step.si + 1} sur ${entry.sets.length}${step.side ? `, ${SIDE_TEXT[step.side]}` : ''}`;
  const sameExercise = focusKey === `${act.id}:${step.ei}:${entry.exId}`;
  const start = defaultsFor(entry, step, data);
  const inc = loadStep(ex);
  const chips = `${entry.warm.map((w, i) => `<button class="wm${w.done ? ' d' : ''}${step.k === 'warm' && step.wi === i ? ' c' : ''}" data-a="to" data-k="warm:${step.ei}:${i}:">${w.done || (step.k === 'warm' && step.wi === i) ? `C${i + 1}` : `C${i + 1}`}</button>`).join('')}${entry.sets.map((s, i) => (s.skip ? '' : `<button class="${s.done ? 'd' : ''}${step.k === 'set' && step.si === i ? ' c' : ''}" data-a="jump" data-e="${step.ei}" data-s="${i}">${s.done || (s.L && (s.L.done || s.R.done)) ? esc(setText(entry, s)) : i + 1}</button>`)).join('')}`;
  if (sameExercise) {
    const setDial = (dial, value) => {
      if (!dial || value == null || dial.value === value) {
        return;
      }
      const delta = (value - dial.base) / dial.o.step;
      if (Math.abs(delta - Math.round(delta)) < 0.000001 && delta >= 0 && delta <= dial.n) {
        dial.to(Math.round(delta));
      } else {
        dial.stop();
        dial.setup({
          value,
          max: Math.max(dial.o.max, value * 2),
        });
        dial.draw();
      }
    };
    if (entry.type !== 'time') {
      setDial(loadDial, start.w);
      setDial(repsDial, start.r);
    }
  } else {
    box.innerHTML = `<h2>${esc(shortEx(entry.name))}</h2><p class="meta wh"></p><div class="sets"></div><div class="dials${entry.type === 'wr' ? '' : ' one'}"><div></div>${entry.type === 'wr' ? '<div></div>' : ''}</div><p class="meta lt" style="text-align:center"></p>
      <div class="tools"><button data-a="swap">Machine prise</button><button data-a="how">Conseils</button><button data-a="skipex">Passer</button></div>${cursor().a.back && !cursor().a.edit ? '<button class="txt" data-a="all" style="width:100%;text-align:center;margin-top:10px">Tout cocher aux charges prévues</button>' : ''}`;
    const [loadBox, repsBox] = $$('.dials > div', box);
    if (entry.type === 'wr') {
      loadDial = new Dial(loadBox, {
        label: 'Charge',
        unit: ex.equip === 'halteres' ? 'kg par haltère' : ex.equip === 'pdc' ? 'kg de lest' : 'kg',
        value: start.w,
        step: inc,
        max: Math.max(120, (start.w || 0) * 2),
        major: inc >= 5 ? 25 : inc === 2 ? 10 : inc < 2 ? 5 : 10,
        gap: 13,
        onChange: updateDock,
      });
      repsDial = new Dial(repsBox, {
        label: 'Répétitions',
        unit: 'reps',
        value: start.r,
        step: 1,
        min: 1,
        max: Math.max(40, start.r + 30),
        major: 5,
        gap: 15,
        onChange: updateDock,
      });
    } else {
      loadDial = null;
      repsDial = new Dial(
        loadBox,
        entry.type === 'time'
          ? {
              label: 'Durée',
              unit: 'minutes',
              value: parseInt(data.t, 10) || ex.minutes || 10,
              step: 1,
              min: 1,
              max: 90,
              major: 5,
              gap: 15,
              onChange: updateDock,
            }
          : {
              label: 'Répétitions',
              unit: 'reps',
              value: start.r,
              step: 1,
              min: 1,
              max: Math.max(60, start.r + 40),
              major: 5,
              gap: 15,
              onChange: updateDock,
            },
      );
    }
    if (direction && !reducedMotion()) {
      box.animate(
        [
          {
            transform: `translateX(${direction * 30}px)`,
            opacity: 0,
          },
          {
            transform: 'none',
            opacity: 1,
          },
        ],
        {
          duration: 280,
          easing: EASE_OUT,
        },
      );
    }
  }
  $('.wh', box).textContent = heading;
  $('.sets', box).innerHTML = chips;
  $('.lt', box).innerHTML = lastTime;
  const chip = $('.sets .c', box);
  if (chip) {
    const strip = $('.sets', box);
    strip.scrollLeft = chip.offsetLeft - strip.clientWidth / 2 + chip.offsetWidth / 2;
  }
  focusKey = `${act.id}:${step.ei}:${entry.exId}`;
}

export function updateSession(direction) {
  const page = pages()[dayIndex(active().date)];
  const { a: act, st: step } = cursor();
  if (step.k === 'end' || !$('.focus', page)) {
    renderSession(page);
    page.scrollTop = 0;
    updateDock();
    return;
  }
  const label = $('.lbl', page);
  const list = $('.exs.run', page);
  const tmp = document.createElement('div');
  tmp.innerHTML = sessionListHTML(act, step);
  label.replaceWith(tmp.children[0]);
  list.replaceWith(tmp.children[0]);
  renderFocus(page, direction);
  const groups = activeWave(act);
  const bars = $$('#rwave i');
  const sets = groups.flatMap((group) => group.sets);
  if (bars.length === sets.length) {
    bars.forEach((bar, i) => {
      const set = sets[i];
      const wasDone = bar.className.includes('d');
      bar.className = `${set.d ? 'd' : ''}${set.c && !set.d ? ' c' : ''}`;
      if (set.d && !wasDone && !reducedMotion()) {
        bar.animate(
          [
            {
              transform: 'scaleY(1.35)',
            },
            {
              transform: 'none',
            },
          ],
          {
            duration: 420,
            easing: EASE_OUT,
          },
        );
      }
    });
  } else {
    renderRunWave();
  }
  updateDock();
}

export function jumpTo(ei, si) {
  const act = active();
  const entry = act.entries[ei];
  const steps = buildSteps(act);
  const isOpen = (s) => !(stepData(act, s) || {}).done;
  const own = steps.filter((s) => s.k !== 'end' && s.ei === ei);
  if (!own.length) {
    entry.sets.forEach((s) => {
      s.skip = false;
    });
    return jumpTo(ei, si);
  }
  const target =
    si != null
      ? own.find((s) => s.k === 'set' && s.si === si && isOpen(s)) || own.find((s) => s.k === 'set' && s.si === si)
      : (entryStarted(entry) ? own.find((s) => s.k === 'set' && isOpen(s)) : own.find(isOpen)) ||
        own.find((s) => s.k === 'set');
  const direction = ei >= (cursor().st.ei || 0) ? 1 : -1;
  act.at = stepKey(target);
  if (act.rest) {
    act.rest.key = act.at;
  }
  saveSoon();
  pages()[dayIndex(act.date)].scrollTo({
    top: 0,
    behavior: reducedMotion() ? 'auto' : 'smooth',
  });
  updateSession(direction);
}

let lastValidate = 0;

/* Valide la série en cours, reporte la charge sur les suivantes et lance le repos. */
export function validateSet() {
  if (Date.now() - lastValidate < 320) {
    return;
  }
  const { a: act, steps, i, st: step, e: entry, d: data } = cursor();
  if (step.k === 'end') {
    finishSession();
    return;
  }
  lastValidate = Date.now();
  audioUnlock();
  const wasDone = data.done;
  const found = findEx(entry.exId);
  const ex = found ? found.ex : {};
  undoState = wasDone ? null : clone(act);
  [loadDial, repsDial].forEach((dial) => {
    if (dial) {
      dial.stop();
      dial.p = Math.round(dial.p);
      dial.sync(true);
    }
  });
  if (entry.type === 'time') {
    data.t = `${repsDial.value}:00`;
    if (ex.speed) {
      data.d = Math.round((ex.speed * 1000 * repsDial.value) / 60);
    }
  } else {
    if (loadDial) {
      data.w = loadDial.value;
    }
    data.r = repsDial.value;
  }
  if (act.rest) {
    closeRest();
  }
  data.done = true;
  if (!wasDone) {
    data.at = Date.now();
  }
  if (step.k === 'set') {
    const set = entry.sets[step.si];
    if (entry.uni) {
      set.done = !!(set.L.done && set.R.done);
    }
    if (entry.type === 'wr') {
      entry.sets.forEach((s, k) => {
        if (!(k < step.si)) {
          (s.L ? [s.L, s.R] : [s]).forEach((side) => {
            if (!side.done) {
              side.w = data.w;
            }
          });
        }
      });
    }
  }
  let next = steps[i + 1];
  if (wasDone || (stepData(act, next) || {}).done || next.k === 'end') {
    next =
      steps.slice(i + 1).find((s) => s.k !== 'end' && s.ei === step.ei && !stepData(act, s).done) ||
      firstOpenWork(act, steps) ||
      steps[steps.length - 1];
  }
  act.at = stepKey(next);
  const follows = next === steps[i + 1];
  if (!wasDone && next.k !== 'end' && core().settings.autoRest !== false && !act.back) {
    const rest = follows ? restAfter(act, steps, i) : step.k === 'warm' ? 75 : restFor(ex);
    if (rest > 0) {
      act.rest = {
        dur: rest,
        t0: Date.now(),
        key: act.at,
        bg: true,
      };
    }
  }
  const load = step.k === 'set' && entry.type === 'wr' ? data.w : 0;
  act.prSeen = act.prSeen || {};
  if (!wasDone && load > 0 && ex.pr != null && load > ex.pr && !(act.prSeen[entry.exId] >= load) && !act.deload) {
    act.prSeen[entry.exId] = load;
    haptic(3, 24);
    wipe(fmtKg(load), 'Nouveau record', `${shortEx(entry.name)}, avant ${fmtKg(ex.pr)} kg`);
  } else {
    haptic(2, 16);
  }
  saveSoon();
  const button = $('#go');
  button.classList.add('ok');
  setTimeout(() => button.classList.remove('ok'), 420);
  if (next.ei !== step.ei) {
    pages()[dayIndex(act.date)].scrollTop = 0;
  }
  updateSession(1);
  tick();
}

/* Coche toutes les séries restantes aux charges prévues. */
export function checkAll() {
  const { a: act, steps } = cursor();
  undoState = clone(act);
  steps.forEach((step) => {
    if (step.k !== 'set') {
      return;
    }
    const entry = act.entries[step.ei];
    const data = stepData(act, step);
    if (data.done || entry.sets[step.si].skip) {
      return;
    }
    if (entry.type === 'time') {
      const ex = (findEx(entry.exId) || {}).ex || {};
      data.t = `${ex.minutes || 10}:00`;
    } else {
      Object.assign(data, defaultsFor(entry, step, data));
    }
    data.done = true;
    const set = entry.sets[step.si];
    if (entry.uni) {
      set.done = !!(set.L.done && set.R.done);
    }
  });
  act.at = 'end';
  saveSoon();
  haptic(2);
  focusKey = null;
  renderSession(pages()[dayIndex(act.date)]);
  pages()[dayIndex(act.date)].scrollTop = 0;
  updateDock();
  toast('Touche un exercice pour corriger une série', 'Annuler', undoSet);
}

export function undoSet() {
  if (!undoState) {
    return;
  }
  core().active = undoState;
  undoState = null;
  core().active.rest = null;
  saveSoon();
  focusKey = null;
  const page = pages()[dayIndex(active().date)];
  renderSession(page);
  updateDock();
  haptic();
  toast('Série annulée');
}

/* Rouvre une séance enregistrée pour la corriger. */
export function editLog(id) {
  if (active()) {
    toast("Termine d'abord ta séance en cours");
    return;
  }
  const log = logById(id);
  if (!log) {
    return;
  }
  const blank = (w) => ({
    w,
    r: null,
    rir: null,
    done: false,
  });
  const entries = log.entries
    .filter((entry) => entry.sets.length)
    .map((entry) =>
      Object.assign(clone(entry), {
        warm: [],
        tr: null,
        ss: false,
        sets: entry.sets.map((set) => {
          const copy = clone(set);
          copy.done = true;
          if (entry.uni) {
            copy.L = copy.L || blank(entry.tw);
            copy.R = copy.R || blank(entry.tw);
          }
          return copy;
        }),
      }),
    );
  core().active = {
    v: 2,
    id: log.id,
    dayId: log.dayId,
    title: log.title,
    date: log.date,
    startedAt: Date.now(),
    entries,
    note: log.note || '',
    at: 'end',
    rest: null,
    deload: !!log.deload,
    back: true,
    edit: true,
  };
  persist(['core']);
  undoState = null;
  focusKey = null;
  haptic();
  closeSheet();
  setView('jour');
  goToDate(log.date, false);
  refresh();
  pages()[dayIndex(log.date)].scrollTop = 0;
  tick();
}

/* Enregistre la séance, ses records et son bilan. auto : séance oubliée ouverte. */
export function finishSession(auto) {
  const act = active();
  if (!act) {
    return;
  }
  const monthData = month(act.date);
  const previous = logCache.filter((l) => l.dayId === act.dayId && l.id !== act.id && l.date <= act.date).pop() || null;
  const hasLater = logCache.some((l) => l.dayId === act.dayId && l.date > act.date);
  const old = act.edit ? logById(act.id) : null;
  if (act.back && !act.edit) {
    act.entries.forEach((entry) =>
      entry.sets.forEach((set) =>
        [set, set.L, set.R].forEach((part) => {
          if (part) {
            part.at = null;
            delete part.rb;
            delete part.rt;
          }
        }),
      ),
    );
  }
  if (act.rest) {
    closeRest();
  }
  const clean = (part) =>
    part && part.done
      ? {
          w: num(part.w),
          r: num(part.r),
          rir: null,
          at: part.at || null,
          rb: part.rb,
          rt: part.rt,
          done: true,
        }
      : null;
  const entries = act.entries
    .map((entry) => ({
      exId: entry.exId,
      name: entry.name,
      muscle: entry.muscle,
      type: entry.type,
      uni: !!entry.uni,
      first: entry.first || null,
      tw: entry.tw,
      treps: entry.treps,
      warmPlanned: (entry.warm || []).length,
      warmDone: (entry.warm || []).filter((w) => w.done).length,
      sets: entry.sets
        .filter((s) => !s.skip)
        .map((set) => {
          if (entry.uni) {
            const left = clean(set.L);
            const right = clean(set.R);
            if (left || right) {
              return {
                L: left,
                R: right,
                done: true,
              };
            }
            return null;
          }
          if (set.done) {
            return {
              w: num(set.w),
              r: num(set.r),
              rir: null,
              t: set.t || null,
              d: num(set.d),
              at: set.at || null,
              rb: set.rb,
              rt: set.rt,
              done: true,
            };
          }
          return null;
        })
        .filter(Boolean),
    }))
    .filter((e) => e.sets.length || e.warmDone);
  const date = act.date;
  core().active = null;
  undoState = null;
  focusKey = null;
  keepAwake(false);
  clearTimeout(tickTimer);
  if (!entries.some((e) => e.sets.length)) {
    persist(['core']);
    refresh();
    toast("Aucune série validée : rien n'a été enregistré");
    return;
  }
  if (old) {
    deleteLogData(old);
  }
  const records = [];
  entries.forEach((entry) => {
    if (entry.type !== 'wr') {
      return;
    }
    const found = findEx(entry.exId);
    if (!found) {
      return;
    }
    const top = Math.max(
      0,
      ...entry.sets
        .flatMap(setDoneParts)
        .filter((part) => part.r > 0)
        .map((part) => part.w || 0),
    );
    if (top > 0 && top > (found.ex.pr || 0)) {
      const prev = found.ex.pr == null ? null : found.ex.pr;
      found.ex.pr = top;
      monthData.prs.push({
        date,
        exId: entry.exId,
        value: top,
        prev,
        src: 'séance',
      });
      records.push({
        exId: entry.exId,
        name: entry.name,
        value: top,
        prev,
      });
    }
  });
  const last = lastActivity(act.entries);
  const log = {
    id: act.id,
    date,
    dayId: act.dayId,
    title: act.title,
    startedAt: act.back ? null : act.startedAt,
    endedAt: act.back ? null : auto && last ? last + 300000 : Date.now(),
    entries,
    note: act.note || '',
    deload: !!act.deload,
  };
  if (old) {
    log.startedAt = old.startedAt;
    log.endedAt = old.endedAt;
    if (old.feel) {
      log.feel = old.feel;
    }
  }
  log.report = computeReport(log, previous, records);
  log.report.summary = summarize(log.report, log);
  const state = core();
  state.next = state.next || {};
  if (!log.deload && !hasLater) {
    Object.keys(log.report.next).forEach((exId) => {
      state.next[exId] = Object.assign(
        {
          date,
        },
        log.report.next[exId],
      );
    });
  }
  state.uniFirst = state.uniFirst || {};
  entries.forEach((entry) => {
    if (entry.uni && entry.first) {
      state.uniFirst[entry.exId] = entry.first;
    }
  });
  monthData.logs.push(log);
  persist(['core', mk(date)]);
  if (auto) {
    refresh();
    toast(`${shortTitle(log)} enregistrée toute seule : elle était restée ouverte`);
    return;
  }
  if (old) {
    haptic(2);
    refresh();
    pages()[dayIndex(date)].scrollTop = 0;
    toast('Séance corrigée');
    return;
  }
  haptic(3, 26);
  wipe(
    String(log.report.score),
    verdictOf(log.report.score),
    records.length ? `${records.length} record${records.length > 1 ? 's' : ''}` : shortTitle(log),
    1100,
  ).then(() => openFeel(log.id, date));
  setTimeout(() => {
    refresh();
    pages()[dayIndex(date)].scrollTop = 0;
  }, 420);
}

export function skipExercise() {
  const { a: act, st: step, e: entry } = cursor();
  entry.sets.forEach((set) => {
    if (!set.done && !(set.L && (set.L.done || set.R.done))) {
      set.skip = true;
    }
  });
  const steps = buildSteps(act);
  const next =
    steps.find((s) => s.k !== 'end' && s.ei > step.ei && !stepData(act, s).done) ||
    firstOpenWork(act, steps) ||
    steps[steps.length - 1];
  act.at = stepKey(next);
  if (act.rest) {
    act.rest.key = act.at;
  }
  saveSoon();
  renderRunWave();
  updateSession(1);
  toast(`${shortEx(entry.name)} passé`);
}

/* Remplace l'exercice en cours ; les séries déjà faites restent sur l'ancien. */
export function swapExercise(exId) {
  const { a: act, st: step, e: entry } = cursor();
  let target = entry;
  const found = findEx(exId);
  if (!found) {
    return;
  }
  const ex = found.ex;
  const next = core().next[ex.id];
  if (entry.sets.some((s) => setDoneParts(s).length)) {
    const rest = entry.sets.filter((s) => !s.skip && !setDoneParts(s).length);
    target = Object.assign(clone(entry), {
      sets: clone(rest),
    });
    rest.forEach((s) => {
      s.skip = true;
    });
    act.entries.splice(step.ei + 1, 0, target);
    step.ei += 1;
    if (!target.sets.length) {
      target.sets.push(
        Object.assign(clone(entry.sets[0]), {
          done: false,
          skip: false,
          at: null,
          r: null,
        }),
      );
    }
  }
  target.swappedFrom = target.exId;
  Object.assign(target, {
    exId: ex.id,
    name: ex.name,
    muscle: ex.muscle || target.muscle,
    tw: ex.type === 'wr' ? targetWeight(ex) : null,
    tr: next && next.r ? next.r : null,
  });
  target.warm = warmupsFor(
    ex,
    target.tw,
    act.entries.slice(0, step.ei).some((e) => e.type === 'wr' && e.muscle === target.muscle),
  );
  target.sets.forEach((set) =>
    (set.L ? [set.L, set.R] : [set]).forEach((part) => {
      if (!part.done) {
        part.w = target.tw;
      }
    }),
  );
  act.at = stepKey(
    buildSteps(act).find((s) => s.ei === step.ei && !(stepData(act, s) || {}).done) || {
      k: 'end',
    },
  );
  if (act.rest) {
    act.rest.key = act.at;
  }
  saveSoon();
  closeSheet();
  focusKey = null;
  renderSession(pages()[dayIndex(act.date)]);
  updateDock();
  toast(target.tw == null ? 'Choisis ta charge' : `Remplacé par ${shortEx(ex.name)}`);
}

/* Plus de 3 h sans rien valider : la séance est enregistrée toute seule. */
export function closeForgotten() {
  const act = active();
  if (act && act.edit) {
    if (Date.now() - act.startedAt > 3 * 3600000) {
      core().active = null;
      focusKey = null;
      persist(['core']);
      refresh();
    }
    return;
  }
  if (act && Date.now() - Math.max(lastActivity(act.entries), act.startedAt || 0) > 3 * 3600000) {
    finishSession(true);
  }
}

const restLeft = () => {
  const rest = active() && active().rest;
  if (rest) {
    return rest.dur - (Date.now() - rest.t0) / 1000;
  }
  return 0;
};

/* Clôt un repos et note sa durée prévue et réelle sur la série qu'il précédait. */
function closeRest(complete) {
  const act = active();
  const rest = act.rest;
  if (!rest) {
    return;
  }
  const step = buildSteps(act).find((s) => stepKey(s) === (rest.key || act.at));
  const data = step && stepData(act, step);
  if (data) {
    data.rt = rest.dur;
    data.rb = complete ? rest.dur : Math.min(Math.round((Date.now() - rest.t0) / 1000), rest.dur * 3);
  }
  act.rest = null;
}

export function endRest(complete) {
  closeRest(complete);
  saveSoon();
  updateDock();
  if (complete) {
    const dock = $('#dock');
    dock.classList.add('rested');
    setTimeout(() => dock.classList.remove('rested'), 1100);
  }
}

let fillAnim = null;

let fillKey = '';

let lastRestSec = 0;

let tickTimer = 0;

/* Chrono de séance et repos : se relance à chaque changement de seconde. */
export function tick() {
  clearTimeout(tickTimer);
  const act = active();
  if (!act) {
    return;
  }
  const rest = act.rest;
  $('#rtime').textContent = act.back
    ? fmtDate(act.date, {
        weekday: 'long',
        day: 'numeric',
      })
    : clock((Date.now() - act.startedAt) / 1000);
  if (rest) {
    const left = restLeft();
    if (left <= 0) {
      endRest(true);
      if (left > -3) {
        beep(880, 0.14);
        setTimeout(() => beep(1175, 0.3), 170);
        haptic(3, 22);
      }
    } else {
      const sec = Math.ceil(left);
      $('.rt').textContent = clock(sec);
      $('#rest').classList.toggle('low', sec <= 10);
      if (sec !== lastRestSec) {
        lastRestSec = sec;
        if (core().settings.countBeep !== false && rest.dur >= 20) {
          if (sec === 10) {
            beep(660, 0.2);
          } else if (sec <= 3) {
            beep(880, 0.09);
            haptic(1, 12);
          }
        }
      }
      const key = `${rest.t0}:${rest.dur}`;
      if (key !== fillKey) {
        fillKey = key;
        if (fillAnim) {
          fillAnim.cancel();
        }
        fillAnim = $('.fill').animate(
          [
            {
              transform: `scaleX(${clamp(left / rest.dur, 0, 1)})`,
            },
            {
              transform: 'scaleX(0)',
            },
          ],
          {
            duration: left * 1000,
            easing: 'linear',
            fill: 'forwards',
          },
        );
      }
    }
  }
  const now = Date.now();
  const phase = act.rest ? restLeft() * 1000 : now - act.startedAt;
  tickTimer = setTimeout(tick, act.rest ? Math.max(40, (phase % 1000) + 15) : 1000 - (phase % 1000) + 5);
}

export function adjustRest(delta) {
  const rest = active() && active().rest;
  if (rest) {
    rest.dur = Math.max(Math.round((Date.now() - rest.t0) / 1000) + 1, rest.dur + delta);
    saveSoon();
    haptic();
    tick();
  }
}

let wakeLock = null;

export async function keepAwake(on) {
  try {
    if (on && !wakeLock && navigator.wakeLock) {
      wakeLock = await navigator.wakeLock.request('screen');
      wakeLock.addEventListener('release', () => {
        wakeLock = null;
      });
    } else if (!on && wakeLock) {
      await wakeLock.release();
    }
  } catch {
    wakeLock = null;
  }
}

export const forgetFocus = () => {
  focusKey = null;
};
export const forgetUndo = () => {
  undoState = null;
};
export const restartRestBar = () => {
  fillKey = '';
};
