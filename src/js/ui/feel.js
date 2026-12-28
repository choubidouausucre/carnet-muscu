/* Ressenti de fin de séance. */
import { esc } from '../core/utils.js';
import { mk, persist } from '../core/state.js';
import { allLogs } from '../core/logs.js';
import { $, $$ } from './dom.js';
import { openSheet } from './sheet.js';

const FEEL_QUESTIONS = [
  ['rpe', 'Difficulté', 10],
  ['energy', 'Énergie', 5],
  ['pump', 'Sensation dans le muscle', 5],
  ['sleep', 'Sommeil de la nuit', 5],
  ['sore', 'Courbatures en arrivant', 5],
  ['pain', 'Douleur aux articulations', ['Aucune', 'Légère', 'Gênante']],
];

export const logById = (id) => allLogs().find((log) => log.id === id);

export function openFeel(id) {
  const log = logById(id);
  if (!log) {
    return;
  }
  const feel = log.feel || {};
  openSheet(`<h2>Comment c'était ?</h2>${FEEL_QUESTIONS.map(
    ([key, label, scale]) =>
      `<div><b>${label}</b><div class="scale" role="group" aria-label="${label}">${
        Array.isArray(scale)
          ? scale
              .map(
                (text, i) =>
                  `<button data-a="rate" data-k="${key}" data-v="${i}" aria-pressed="${feel[key] === i}">${text}</button>`,
              )
              .join('')
          : Array.from(
              {
                length: scale,
              },
              (_, i) =>
                `<button data-a="rate" data-k="${key}" data-v="${i + 1}" aria-pressed="${feel[key] === i + 1}">${i + 1}</button>`,
            ).join('')
      }</div></div>`,
  ).join('')}
    <label class="fld">Un mot à retenir<textarea id="fnote" rows="2">${esc(feel.note || '')}</textarea></label><button class="big" data-a="feelok" data-id="${id}" data-d="${log.date}"><span>Enregistrer</span></button>`);
}

export function saveFeel(log) {
  const feel = log.feel || {};
  $$('.scale [aria-pressed=true]').forEach((button) => {
    feel[button.dataset.k] = +button.dataset.v;
  });
  const note = $('#fnote').value.trim();
  if (note) {
    feel.note = note;
  } else {
    delete feel.note;
  }
  feel.at = Date.now();
  log.feel = feel;
  persist([mk(log.date)]);
}
