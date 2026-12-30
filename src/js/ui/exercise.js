/* Fiche et historique d'un exercice. */
import { MUSCLES } from '../data/program.js';
import { EXALT } from '../data/exercises.js';
import { cap, esc, fmt, shortEx } from '../core/utils.js';
import { dayById, effEx, exInDay, findEx } from '../core/program.js';
import { shortTitle } from '../core/schedule.js';
import { bestSetLabel, exHistory } from '../core/logs.js';
import { etaText, goalOf, goalProgress } from '../core/goals.js';
import { targetWeight } from '../core/progress.js';
import { $ } from './dom.js';
import { openSheet } from './sheet.js';
import { lineChart } from './chart.js';
import { core, fmtKg, plainText, shortDate } from './format.js';
import { refresh } from './days.js';

export function goalHTML(goal, label, eta) {
  const { cur, target, pct } = goalProgress(goal);
  return `<div class="goal"><div><span>${esc(label)}</span><span class="n">${cur == null ? '—' : fmt(cur, 1)}<small> / ${fmt(target, 1)} ${esc(goal.unit || 'kg')}${goal.reps ? ` × ${goal.reps}` : ''}</small></span></div><span class="trk"><i style="transform:scaleX(${(pct || 0).toFixed(3)})"></i></span><p>${esc(cap(eta || (goal.reps && cur == null ? `pas encore de série de ${goal.reps} reps` : 'pas encore de date')))}</p></div>`;
}

const sheetGoal = (exId) => {
  const goal = goalOf(exId);
  return goal ? goalHTML(goal, 'Juin 2027', etaText(goal)) : '';
};

export function openExercise(id, dayId) {
  const found = exInDay(id, dayId);
  if (!found) {
    return;
  }
  const ex = found.ex;
  const view = effEx(ex);
  const next = core().next[view.id] || {};
  const versions = [
    {
      i: null,
      n: ex.name,
    },
  ].concat(
    (EXALT[ex.id] || []).map((alt, i) => ({
      i,
      n: alt[0],
    })),
  );
  openSheet(
    `<h2>${esc(shortEx(view.name))}</h2><p class="meta">${esc((MUSCLES[view.muscle] || {}).label || '')}${view.pr ? `, record ${fmtKg(view.pr)} kg` : ''}</p>${view.type === 'wr' ? '<div class="hc"></div>' : ''}${sheetGoal(view.id)}
    <div class="rows"><button role="switch" aria-checked="${!!ex.enabled}" data-a="exon" data-x="${id}" data-d="${found.day.id}"><span>Dans ma séance</span><i class="sw"></i></button>${view.type === 'time' ? '' : `<div><span>Séries</span><span class="stp"><button data-a="exsets" data-x="${id}" data-d="${found.day.id}" data-v="-1" aria-label="Une série de moins">−</button><b>${ex.sets}</b><button data-a="exsets" data-x="${id}" data-d="${found.day.id}" data-v="1" aria-label="Une série de plus">+</button></span></div>`}</div>
    ${view.type === 'wr' ? `<label class="fld">Charge de la prochaine fois (kg)<input id="exw" inputmode="decimal" enterkeyhint="done" data-x="${esc(view.id)}" value="${next.w != null || targetWeight(view) != null ? fmt(targetWeight(view), 2) : ''}"></label>` : ''}
    ${versions.length > 1 ? `<div><b>Version</b><div class="rows">${versions.map((version) => `<button data-a="exuse" data-x="${id}" data-d="${found.day.id}" data-v="${version.i == null ? '' : version.i}" aria-pressed="${(ex.use == null ? null : ex.use) === version.i}"><span>${esc(shortEx(version.n))}</span></button>`).join('')}</div></div>` : ''}${adviceHTML(view, ex)}`,
    refresh,
  );
  drawStrength(view.id);
}

export const adviceHTML = (view, base) =>
  `${(view.cues || []).length ? `<ul class="cues">${view.cues.map((cue) => `<li>${esc(cue)}</li>`).join('')}</ul>` : ''}${view.tip || (base && base.tip) ? `<p class="hint">${esc(plainText(view.tip || base.tip))}</p>` : ''}`;

/* Une valeur par séance : le 1RM estimé. */
export const strengthPoints = (id) =>
  exHistory(id)
    .filter((h) => h.e1)
    .map((h) => ({
      x: h.date,
      y: h.e1,
      top: bestSetLabel(h.entry),
    }));

export function drawStrength(id) {
  const box = $('.hc');
  if (!box) {
    return;
  }
  const points = strengthPoints(id);
  if (points.length < 2) {
    box.remove();
    return;
  }
  box.innerHTML = '<div class="read"><b></b><span></span></div><div class="chart"></div>';
  const [value, label] = [$('.read b', box), $('.read span', box)];
  requestAnimationFrame(() =>
    lineChart($('.chart', box), points, {
      read: (i) => {
        value.textContent = points[i].top;
        label.textContent = shortDate(points[i].x);
      },
    }),
  );
}

export function openHistory(id) {
  const baseId = String(id).split('@')[0];
  const found = findEx(id);
  if (found) {
    openSheet(
      `<h2>${esc(shortEx(found.ex.name))}</h2><p class="meta">${found.ex.pr ? `Record ${fmtKg(found.ex.pr)} kg` : 'Historique'}</p><div class="hc"></div>${sheetGoal(id)}<button class="big alt" data-a="ex" data-x="${esc(baseId)}"><span>Régler cet exercice</span></button>`,
    );
    drawStrength(id);
  }
}

export function openAddExercise(dayId) {
  const day = dayById(dayId);
  openSheet(
    `<h2>Ajouter à ${esc(shortTitle(day))}</h2><div class="rows">${day.exercises
      .filter((ex) => !ex.enabled)
      .map(
        (ex) =>
          `<button data-a="exadd" data-x="${ex.id}" data-d="${day.id}"><span>${esc(shortEx(ex.name))}<small>${esc((MUSCLES[ex.muscle] || {}).label || '')}, ${ex.sets} × ${esc(ex.reps)}</small></span><span class="txt">Ajouter</span></button>`,
      )
      .join('')}</div>`,
  );
}
