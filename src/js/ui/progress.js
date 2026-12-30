/* Écran Progrès. */
import { MUSCLES } from '../data/program.js';
import { addDays, cap, daysBetween, esc, fmt, fmtDate, fmtInt, shortEx, today } from '../core/utils.js';
import { getS } from '../core/state.js';
import { findEx } from '../core/program.js';
import { shortTitle } from '../core/schedule.js';
import { entryVolume } from '../core/logs.js';
import { plateaus } from '../core/progress.js';
import { allBody, doneSetsSince, etaText, goalProgress, weeklyPlannedSets } from '../core/goals.js';
import { $, $$ } from './dom.js';
import { lineChart } from './chart.js';
import { core, fmtKg, NBSP, shortDate } from './format.js';
import { scrubWave } from './wave.js';
import { goToDate, logCache } from './days.js';
import { setView } from './dock.js';
import { strengthPoints } from './exercise.js';

let strengthEx = null;

export function renderProgress() {
  const page = $('#progres');
  const now = today();
  const logs = logCache;
  const volume = logs.reduce((sum, log) => sum + log.entries.reduce((s, entry) => s + entryVolume(entry), 0), 0);
  const goals = core().goals.filter((goal) => goal.type === 'pr' || goal.type === 'poids');
  const goalIds = goals.filter((goal) => goal.exId).map((goal) => goal.exId);
  const counts = {};
  logs.forEach((log) =>
    log.entries.forEach((entry) => {
      if (entry.type === 'wr') {
        counts[entry.exId] = (counts[entry.exId] || 0) + 1;
      }
    }),
  );
  const tracked = [...new Set(goalIds.concat(Object.keys(counts).sort((a, b) => counts[b] - counts[a])))]
    .filter((id) => counts[id] >= 2 && findEx(id) && strengthPoints(id).length >= 2)
    .slice(0, 14);
  if (!tracked.includes(strengthEx)) {
    strengthEx = tracked[0];
  }
  const week = doneSetsSince(addDays(now, -6));
  const muscles = Object.keys(MUSCLES).filter((m) => MUSCLES[m].target && (week[m] || weeklyPlannedSets()[m]));
  const scale = Math.max(24, ...muscles.map((m) => Math.max(week[m] || 0, MUSCLES[m].target[1])));
  const records = Object.values(getS().months)
    .flatMap((month) => month.prs || [])
    .filter((pr) => pr.prev != null && pr.value > pr.prev && findEx(pr.exId))
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 6);
  const stuck = plateaus().slice(0, 3);
  const body = allBody().filter((b) => b.weight);
  page.innerHTML = `<div class="in"><h1>Progrès</h1><p class="meta">${logs.length} séances, ${fmtInt(volume / 1000)} tonnes soulevées</p>
    ${
      logs.length
        ? `<div class="rows" style="margin-top:18px"><button data-a="month" data-m="${logs[logs.length - 1].date.slice(0, 7)}"><span>Bilan de ${fmtDate(
            logs[logs.length - 1].date,
            {
              month: 'long',
            },
          )}<small>Tonnes, records et force gagnée</small></span><span class="txt">Voir</span></button></div>`
        : ''
    }
    ${tracked.length ? `<section class="blk" style="margin-top:28px"><h2>Force</h2><div class="hs">${tracked.map((id) => `<button data-a="sel" data-x="${esc(id)}" aria-pressed="${id === strengthEx}">${esc(shortEx(findEx(id).ex.name).replace(/^Développé /, 'Dév. '))}</button>`).join('')}</div><div class="read" id="fr"><b></b><span></span></div><div class="chart" id="fc"></div></section>` : ''}
    <section class="blk"><h2>Objectifs de juin 2027</h2><p class="hint">Atteint quand la charge et les reps y sont. Haltères : charge par haltère.</p>${goals
      .map((goal) => {
        const progress = goalProgress(goal);
        const eta =
          goal.type === 'poids' && body.length && daysBetween(body[body.length - 1].date, now) > 14
            ? 'pèse-toi pour avoir une estimation à jour'
            : etaText(goal);
        return `<div class="goal"><div><span>${esc(goal.label)}</span><span class="n">${progress.cur == null ? '—' : fmt(progress.cur, 1)}<small> / ${fmt(progress.target, 1)} kg${goal.reps ? ` × ${goal.reps}` : ''}</small></span></div><span class="trk"><i style="transform:scaleX(${(progress.pct || 0).toFixed(3)})"></i></span><p>${esc(cap(eta || 'pas encore de date'))}</p></div>`;
      })
      .join('')}</section>
    ${
      logs.length
        ? `<section class="blk"><h2>Toutes mes séances</h2><div class="wave all" id="as">${logs
            .slice(-60)
            .map((log) => `<i style="height:${Math.max(10, log.report ? (log.report.score - 40) * 1.66 : 30)}%"></i>`)
            .join('')}</div><p class="cap" id="ac"></p></section>`
        : ''
    }
    <section class="blk"><h2>Séries sur 7 jours</h2><div style="margin-top:12px">${muscles
      .map((m) => {
        const info = MUSCLES[m];
        const done = week[m] || 0;
        return `<div class="vol"><span>${esc(info.label.replace('Ischio-jambiers', 'Ischios'))}</span><span class="trk"><i style="transform:scaleX(${done / scale})"></i><u class="zn" style="left:${(info.target[0] / scale) * 100}%;width:${((info.target[1] - info.target[0]) / scale) * 100}%"></u></span><span class="n">${done}</span></div>`;
      })
      .join(
        '',
      )}</div><p class="hint" style="margin-top:8px">Entre les deux traits : la zone visée pour ce muscle.</p></section>
    <section class="blk"><h2>Poids</h2>${body.length ? '<div class="read" id="wr"><b></b><span></span></div><div class="chart" id="wc"></div>' : '<p class="sum">Pèse-toi une première fois pour lancer la courbe.</p>'}</section>
    ${stuck.length ? `<section class="blk"><h2>Ça stagne</h2><div class="rows">${stuck.map((plateau) => `<button data-a="ex" data-x="${esc(plateau.ex0.id)}"><span>${esc(shortEx(plateau.ex.name))}<small>Trois séances sans hausse</small></span><span class="txt">Changer</span></button>`).join('')}</div></section>` : ''}
    ${records.length ? `<section class="blk"><h2>Derniers records</h2><div class="rows">${records.map((pr) => `<button data-a="hist" data-x="${esc(pr.exId)}"><span>${esc(shortEx(findEx(pr.exId).ex.name))}<small>${shortDate(pr.date)}</small></span><span class="r"><b class="n" style="color:var(--fg)">${fmtKg(pr.value)} kg</b><small>avant ${fmtKg(pr.prev)}</small></span></button>`).join('')}</div></section>` : ''}</div>`;
  drawStrengthChart();
  if (body.length) {
    const [valueEl, labelEl] = [$('#wr b'), $('#wr span')];
    const weightGoal = goals.find((goal) => goal.type === 'poids');
    lineChart(
      $('#wc'),
      body.map((b) => ({
        x: b.date,
        y: b.weight,
      })),
      {
        goal: weightGoal && weightGoal.target,
        read: (i) => {
          valueEl.textContent = fmt(body[i].weight, 1);
          labelEl.textContent = `kg, ${shortDate(body[i].date)}`;
        },
      },
    );
  }
  if (logs.length) {
    const recent = logs.slice(-60);
    const caption = $('#ac');
    const hint = 'Glisse dessus, relâche pour ouvrir la séance';
    caption.textContent = hint;
    scrubWave(
      $('#as'),
      [
        {
          name: '',
          sets: recent.map((log) => ({
            l: log,
            t: '',
          })),
        },
      ],
      () => {},
      (set) => {
        setView('jour');
        goToDate(set.l.date, false);
      },
    );
    const wave = $('#as');
    const bars = $$('i', wave);
    new MutationObserver(() => {
      const i = bars.findIndex((bar) => bar.classList.contains('h'));
      const log = recent[i];
      const text = log
        ? `${cap(shortDate(log.date))} · ${shortTitle(log)}${log.report ? ` · ${log.report.score}` : ''}`
        : hint;
      if (caption.textContent !== text) {
        caption.textContent = text;
        caption.classList.toggle('on', !!log);
      }
    }).observe(wave, {
      subtree: true,
      attributes: true,
      attributeFilter: ['class'],
    });
  }
}

export function drawStrengthChart() {
  if (!strengthEx || !$('#fc')) {
    return;
  }
  const points = strengthPoints(strengthEx);
  const goal = core().goals.find((goal) => goal.exId === strengthEx);
  const [value, label] = [$('#fr b'), $('#fr span')];
  lineChart($('#fc'), points, {
    read: (i) => {
      value.textContent = points[i].top;
      const gain = points[i].y / points[0].y - 1;
      label.innerHTML = `${esc(shortDate(points[i].x))}${i ? `<br><span class="${gain > 0.005 ? 'up' : ''}">${gain >= 0 ? '+' : '−'}${fmt(Math.abs(gain) * 100, 0)}${NBSP}% de force</span>` : '<br>point de départ'}`;
    },
  });
}

export const selectStrength = (exId) => {
  strengthEx = exId;
};
