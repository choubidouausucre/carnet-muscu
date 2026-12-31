/* Point d'entrée : écouteurs, reprise des données, premier affichage. L'ordre des appels compte. */
import { num, today } from './core/utils.js';
import { getS, normalizeCore, normalizeMonth, persist, saveLocal, setS, setToast } from './core/state.js';
import { ensureCycle } from './core/schedule.js';
import { goalsV14, goalsV15, goalsV17, retargetV13 } from './core/progress.js';
import { $ } from './ui/dom.js';
import { initHaptics } from './ui/haptics.js';
import { closeSheet, initSheet, isSheetOpen } from './ui/sheet.js';
import { toast } from './ui/toast.js';
import { active, core, currentView } from './ui/format.js';
import { boot, fitStandalone, onPagerScroll, openedOn } from './ui/days.js';
import {
  closeForgotten,
  forgetFocus,
  keepAwake,
  loadDial,
  repsDial,
  restartRestBar,
  saveSoon,
  tick,
} from './ui/session.js';
import { redrawStory, story } from './ui/story.js';
import { renderProgress } from './ui/progress.js';
import { ACTIONS } from './ui/actions.js';
import { addMissedBackSession, alignAgenda, moveBackTo0101, moveBackTo0201, moveBackTo31, planHolidays, shiftWeek0401 } from './ui/oneOff.js';
import { watchUpdates } from './ui/update.js';

let resizeTimer = 0;
let lastWidth = innerWidth;
let scrollFrame = 0;

document.addEventListener('click', (ev) => {
  const target = ev.target.closest('[data-a]');
  if (target && ACTIONS[target.dataset.a]) {
    ACTIONS[target.dataset.a](target);
  }
});

document.addEventListener('input', (ev) => {
  if (ev.target.id === 'rnote' && active()) {
    active().note = ev.target.value.trim();
    saveSoon();
  }
});

document.addEventListener('change', async (ev) => {
  if (ev.target.id === 'exw') {
    const w = num(ev.target.value);
    const exId = ev.target.dataset.x;
    if (w != null && w >= 0) {
      core().next[exId] = Object.assign({}, core().next[exId], {
        w,
        date: today(),
        from: 'charles',
      });
      persist(['core']);
    }
  }
  if (ev.target.id === 'sph' && ev.target.files[0] && story) {
    const job = story;
    const image = new Image();
    const url = URL.createObjectURL(ev.target.files[0]);
    ev.target.value = '';
    image.onload = () => {
      if (job.url) {
        URL.revokeObjectURL(job.url);
      }
      job.url = url;
      job.photo = image;
      job.style = 'photo';
      if (story === job) {
        redrawStory();
      }
    };
    image.onerror = () => toast("Cette photo ne s'ouvre pas");
    image.src = url;
  }
  if (ev.target.id === 'imp' && ev.target.files[0]) {
    try {
      const parsed = JSON.parse(await ev.target.files[0].text());
      const data = parsed.data || parsed;
      if (!data.core || !data.months) {
        throw new Error('format');
      }
      const before = JSON.stringify(getS());
      const months = {};
      Object.keys(data.months).forEach((key) => {
        months[key] = normalizeMonth(data.months[key]);
      });
      setS({
        core: normalizeCore(data.core),
        months,
      });
      goalsV14();
      goalsV15();
      goalsV17();
      persist(['core']);
      closeSheet();
      boot();
      toast('Sauvegarde restaurée', 'Annuler', () => {
        setS(JSON.parse(before));
        persist(['core']);
        boot();
      });
    } catch {
      toast("Ce fichier n'est pas une sauvegarde de Carnet");
    }
  }
});

document.addEventListener('keydown', (ev) => {
  if (ev.key === 'Escape' && isSheetOpen()) {
    closeSheet();
  }
});

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') {
    saveLocal();
    return;
  }
  closeForgotten();
  if (today() !== openedOn) {
    boot();
  }
  if (active()) {
    keepAwake(true);
    restartRestBar();
    tick();
  }
});

addEventListener('pagehide', () => saveLocal());

addEventListener('resize', () => {
  fitStandalone();
  if (innerWidth !== lastWidth) {
    lastWidth = innerWidth;
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      forgetFocus();
      boot();
      if (currentView() === 'progres') {
        renderProgress();
      }
    }, 150);
  }
});

setToast((text) => toast(text));

initHaptics(() => core().settings.haptics !== false);

initSheet();

$('#pager').addEventListener(
  'scroll',
  () => {
    scrollFrame ||= requestAnimationFrame(() => {
      scrollFrame = 0;
      onPagerScroll();
    });
  },
  {
    passive: true,
  },
);

ensureCycle();

retargetV13();

goalsV14();

goalsV15();

goalsV17();

addMissedBackSession();

planHolidays();

alignAgenda();

moveBackTo31();

moveBackTo0101();

moveBackTo0201();

shiftWeek0401();

boot();

saveLocal();

if (document.fonts) {
  document.fonts.ready.then(() => {
    [loadDial, repsDial].forEach((dial) => dial && dial.measure());
  });
}

watchUpdates();
