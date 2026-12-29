/* Contenu d'une page de jour : séance prévue, repos ou séance faite. */
import { addDays, daysBetween, esc, fmtDate, hm, num, shortEx, today } from '../core/utils.js';
import { effEx, P } from '../core/program.js';
import { isDeload, isShifted, missedRecent, pauseOn, sessionDayFor, shortTitle } from '../core/schedule.js';
import { entryVolume, logMinutes, maxReps, partsOf } from '../core/logs.js';
import { targetWeight } from '../core/progress.js';
import { allBody } from '../core/goals.js';
import { dayMinutes } from '../core/steps.js';
import { $ } from './dom.js';
import { core, fmtKg, fmtVolume, longDate } from './format.js';
import { bindWave, doneWave, plannedWave, waveHTML } from './wave.js';
import { logCache } from './days.js';

/* Deux rappels au maximum : séance manquée, jambes, pesée, bilan du mois. */
function dayNotes() {
  const notes = [];
  const now = today();
  const planned = sessionDayFor(now);
  const missed = missedRecent();
  if (missed) {
    notes.push([
      `${esc(shortTitle(missed.day))} de ${fmtDate(missed.date, {
        weekday: 'long',
      })} n'est pas faite.`,
      'start',
      `data-d="${missed.day.id}"`,
      'La faire ce soir',
    ]);
  }
  const log = logCache.filter((lastLegs) => /^jambes/.test(lastLegs.dayId)).pop();
  const legsAgo = log ? daysBetween(log.date, now) : 0;
  const day = P().find((legsDay) => /^jambes/.test(legsDay.id));
  if (legsAgo >= 9 && day && !(planned && planned.id === day.id) && !(missed && missed.day.id === day.id)) {
    notes.push([`${legsAgo} jours sans jambes.`, 'start', `data-d="${day.id}"`, 'Les faire ce soir']);
  }
  const body = allBody()
    .filter((lastWeigh) => lastWeigh.weight)
    .pop();
  const weighAgo = body ? daysBetween(body.date, now) : 99;
  if (weighAgo >= 4) {
    notes.push([
      body ? `Dernière pesée il y a ${weighAgo} jours.` : "Aucune pesée pour l'instant.",
      'weigh',
      '',
      'Me peser',
    ]);
  }
  const prevMonth = addDays(`${now.slice(0, 7)}-01`, -1).slice(0, 7);
  if (
    +now.slice(8) <= 7 &&
    core().recapSeen !== prevMonth &&
    logCache.filter((log) => log.date.startsWith(prevMonth)).length >= 3
  ) {
    notes.unshift([
      `Ton bilan de ${fmtDate(`${prevMonth}-01`, {
        month: 'long',
      })} est prêt.`,
      'month',
      `data-m="${prevMonth}"`,
      'Le voir',
    ]);
  }
  if (isDeload(now) && planned) {
    notes.unshift(['Semaine légère : moitié des séries, mêmes charges.', '', '', '']);
  }
  return notes
    .slice(0, 2)
    .map(
      ([text, action, attrs, label]) =>
        `<div class="note"><span>${text}</span>${action ? `<button class="txt" data-a="${action}" ${attrs}>${label}</button>` : ''}</div>`,
    )
    .join('');
}

function exerciseRow(ex, day) {
  const view = effEx(ex);
  const w = view.type === 'wr' ? targetWeight(view) : null;
  const next = core().next[view.id];
  return `<li><button data-a="ex" data-x="${esc(ex.id)}" data-d="${day.id}"><span class="nm">${esc(shortEx(view.name))}</span><span class="w">${view.type === 'time' ? `${view.minutes || ''}<small>min</small>` : `${fmtKg(w)}<small>kg</small>`}</span><span class="s">${view.type === 'time' ? 'cardio' : `${view.sets} × ${esc(view.reps)}${view.perSide ? ' par côté' : ''}`}</span>${next && next.r && view.type === 'wr' ? `<span class="d2">vise ${next.r}</span>` : ''}</button></li>`;
}

const pastButton = (date) =>
  `<button class="txt" data-a="past" data-d="${date}">Ajouter une séance déjà faite</button>`;

export function renderPlanned(page, date) {
  const day = sessionDayFor(date);
  const now = today();
  const pause = pauseOn(date);
  const notes = date === now ? dayNotes() : '';
  if (!day) {
    let next = null;
    for (let n = 1; n < 9 && !next; n++) {
      const candidate = addDays(date, n);
      if (sessionDayFor(candidate)) {
        next = candidate;
      }
    }
    const last = date === now ? logCache[logCache.length - 1] : null;
    page.innerHTML = `<div class="in"><h1>${pause ? 'Pause' : 'Repos'}</h1><p class="meta">${longDate(date)}</p>${notes}${
      date >= now && next
        ? `<p class="sum">Prochaine séance : ${esc(shortTitle(sessionDayFor(next)))}, ${fmtDate(next, {
            weekday: 'long',
            day: 'numeric',
          })}.</p>`
        : ''
    }${
      last
        ? `<button class="lastl" data-a="open" data-d="${last.date}"><b>Dernière séance</b><span class="meta">${esc(shortTitle(last))}, ${fmtDate(
            last.date,
            {
              weekday: 'long',
              day: 'numeric',
            },
          )}</span>${waveHTML(doneWave(last))}</button>`
        : ''
    }${date < now ? pastButton(date) : ''}</div>`;
    return;
  }
  const wave = plannedWave(day);
  const caption = `${wave.reduce((sum, group) => sum + group.sets.length, 0)} séries · environ ${hm(dayMinutes(day))}`;
  const hidden = day.exercises.filter((ex) => !ex.enabled).length;
  page.innerHTML = `<div class="in"><h1>${esc(shortTitle(day))}</h1><p class="meta">${longDate(date)}${isShifted(date) ? ', déplacée' : ''}${date < now ? ', pas faite' : ''}</p>${notes}${waveHTML(wave)}<p class="cap">${caption}</p>
    <ol class="exs">${day.exercises
      .filter((ex) => ex.enabled)
      .map((ex) => exerciseRow(ex, day))
      .join('')}</ol>
    <div class="acts">${date < now ? pastButton(date) : ''}${date >= now ? `<button class="txt" data-a="move" data-d="${date}">Déplacer</button>` : ''}${hidden ? `<button class="txt" data-a="addex" data-d="${day.id}">Ajouter un exercice (${hidden})</button>` : ''}</div></div>`;
  bindWave(page, wave, caption);
}

export function renderDone(page, logs, date) {
  const waves = logs.map(doneWave);
  const captions = [];
  page.innerHTML = `<div class="in">${logs
    .map((log, i) => {
      const report = log.report;
      const byExercise = {};
      (report ? report.per : []).forEach((per) => {
        byExercise[per.exId] = per;
      });
      const min = logMinutes(log);
      const volume = log.entries.reduce((sum, entry) => sum + entryVolume(entry), 0);
      const caption = [
        min && min > 1 && min < 300 ? hm(min) : '',
        fmtVolume(volume),
        report ? `${report.score} sur 100` : '',
      ]
        .filter(Boolean)
        .join(' · ');
      captions[i] = caption;
      return `<section data-k="${i}"${i ? ' style="margin-top:48px"' : ''}><h1>${esc(shortTitle(log))}</h1><p class="meta">${longDate(date)}</p>${waveHTML(waves[i])}<p class="cap">${caption}</p>${
        log.copied
          ? `<div class="note"><span>Recopiée de ta séance du ${fmtDate(log.copied, {
              day: 'numeric',
              month: 'long',
            })}. Les charges sont à vérifier.</span><button class="txt" data-a="edit" data-id="${log.id}">Corriger</button></div>`
          : ''
      }${report && report.summary ? `<p class="sum">${esc(report.summary.replace(/^[^.]*\.\s*/, ''))}</p>` : ''}
      <ol class="exs">${log.entries
        .filter((entry) => entry.sets.length)
        .map((entry) => {
          const per = byExercise[entry.exId];
          const top = Math.max(0, ...entry.sets.flatMap(partsOf).map((part) => num(part.w) || 0));
          const isRecord = report && report.prs.some((pr) => pr.exId === entry.exId);
          return `<li><button data-a="hist" data-x="${esc(entry.exId)}"><span class="nm">${esc(shortEx(entry.name))}</span><span class="w">${entry.type === 'time' ? esc((entry.sets[0].t || '').replace(/:00$/, '')) + '<small>min</small>' : top ? `${fmtKg(top)}<small>kg</small>` : `${maxReps(entry)}<small>reps</small>`}</span><span class="s">${
            entry.type === 'time'
              ? 'cardio'
              : esc(
                  entry.sets
                    .map((set) =>
                      partsOf(set)
                        .map((part) => ((num(part.w) || 0) !== top && part.w ? `${fmtKg(part.w)}×${part.r}` : part.r))
                        .filter((text, j, all) => !j || all[0] !== text)
                        .join('/'),
                    )
                    .join(', '),
                )
          }</span>${isRecord ? '<span class="d2 up">record</span>' : per && per.trend === 'up' ? '<span class="d2 up">en hausse</span>' : per && per.trend === 'down' ? '<span class="d2">en baisse</span>' : ''}</button></li>`;
        })
        .join('')}</ol>
      ${log.feel && log.feel.note ? `<p class="sum">Ta note : ${esc(log.feel.note)}</p>` : ''}${
        report && report.axes.length
          ? `<p class="lbl">Pour la prochaine fois</p><ul class="cues" style="margin-top:8px">${report.axes
              .slice(0, 3)
              .map((axis) => `<li>${esc(axis.txt)}</li>`)
              .join('')}</ul>`
          : ''
      }
      <div class="acts"><button class="txt" data-a="story" data-id="${log.id}">Image de story</button><button class="txt" data-a="edit" data-id="${log.id}">Corriger</button><button class="txt" data-a="feel" data-id="${log.id}" data-d="${date}">Ressenti</button><button class="quiet" data-a="dellog" data-id="${log.id}" data-d="${date}">Supprimer</button></div></section>`;
    })
    .join('')}</div>`;
  $('.in', page).insertAdjacentHTML(
    'beforeend',
    `<div class="acts">${date < today() ? pastButton(date) : '<button class="txt" data-a="pick">Faire une autre séance</button>'}</div>`,
  );
  logs.forEach((log, i) => bindWave($(`[data-k="${i}"]`, page), waves[i], captions[i]));
}
