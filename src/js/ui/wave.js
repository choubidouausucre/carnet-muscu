/* Séance en forme d'onde : une barre par série, un groupe par exercice. */
import { num, repsMin, shortEx, today } from '../core/utils.js';
import { effEx } from '../core/program.js';
import { isDeload } from '../core/schedule.js';
import { partsOf } from '../core/logs.js';
import { targetWeight } from '../core/progress.js';
import { $, $$ } from './dom.js';
import { scrub } from './scrub.js';
import { fmtKg } from './format.js';
import { cursor } from './session.js';

/* Hauteur d'une barre : charge × reps, avec des valeurs par défaut si l'une manque. */
const barValue = (w, r) => Math.max(1, (num(w) || 12) * (num(r) || 8));

/* Une série dans l'onde : v = hauteur, t = texte, d = faite, c = en cours. */
function waveGroup(name, sets) {
  return {
    name,
    sets,
  };
}

export function plannedWave(day) {
  const light = isDeload(today());
  return day.exercises
    .filter((ex) => ex.enabled)
    .map((ex) => {
      const view = effEx(ex);
      const w = view.type === 'wr' ? targetWeight(view) : null;
      const count = view.type === 'time' ? 1 : light ? Math.ceil(view.sets / 2) : view.sets;
      return waveGroup(
        shortEx(view.name),
        Array.from(
          {
            length: count,
          },
          () => ({
            v: view.type === 'time' ? 0 : barValue(w, repsMin(view.reps)),
            t: view.type === 'time' ? view.reps : `${w == null ? '' : `${fmtKg(w)} kg × `}${view.reps}`,
          }),
        ),
      );
    });
}

export const setText = (entry, set) => {
  if (entry.type === 'time') {
    return set.t || 'fait';
  }
  const parts = partsOf(set).filter((part) => part.done);
  if (!parts.length) {
    return '—';
  }
  const texts = parts.map((part) => `${part.w ? `${fmtKg(part.w)} × ` : ''}${part.r == null ? '—' : part.r}`);
  if (texts.length === 2 && texts[0] !== texts[1]) {
    return texts.join(' | ');
  }
  return texts[0];
};

export const doneWave = (log) =>
  log.entries
    .filter((entry) => entry.sets.length)
    .map((entry) =>
      waveGroup(
        shortEx(entry.name),
        entry.sets.map((set) => {
          const part = partsOf(set)[0] || {};
          return {
            v: entry.type === 'time' ? 0 : barValue(part.w, part.r),
            t: setText(entry, set),
            d: 1,
          };
        }),
      ),
    );

export function activeWave(act) {
  const step = cursor().st;
  return act.entries
    .map((entry, ei) =>
      waveGroup(
        shortEx(entry.name),
        entry.sets
          .map((set, si) => ({
            s: set,
            si,
          }))
          .filter((x) => !x.s.skip)
          .map(({ s: set, si }) => {
            const part = set.L || set;
            return {
              v:
                entry.type === 'time'
                  ? 0
                  : barValue(part.w == null ? entry.tw : part.w, part.r || entry.tr || repsMin(entry.treps)),
              d: set.done,
              c: step.ei === ei && (step.si === si || (step.k === 'warm' && si === 0)),
              ei,
              si,
              t: set.done ? setText(entry, set) : `série ${si + 1}`,
            };
          }),
      ),
    )
    .filter((group) => group.sets.length);
}

export function waveHTML(groups) {
  const max = Math.max(1, ...groups.flatMap((group) => group.sets.map((set) => set.v)));
  return `<div class="wave" aria-hidden="true">${groups.map((group) => `<div class="g" style="flex:${group.sets.length}">${group.sets.map((set) => `<i class="${set.d ? 'd' : ''}${set.c && !set.d ? ' c' : ''}" style="height:${set.v ? Math.round(24 + 76 * (set.v / max) ** 0.5) : 14}%"></i>`).join('')}</div>`).join('')}</div>`;
}

export function scrubWave(el, groups, onText, onPick) {
  const bars = $$('i', el);
  const flat = groups.flatMap((group) =>
    group.sets.map((set) => ({
      g: group,
      s: set,
    })),
  );
  let current = null;
  let centers = null;
  scrub(
    el,
    (px, width, x) => {
      centers ||= bars.map((bar) => {
        const box = bar.getBoundingClientRect();
        return box.left + box.width / 2;
      });
      let nearest = 0;
      centers.forEach((center, i) => {
        if (Math.abs(center - x) < Math.abs(centers[nearest] - x)) {
          nearest = i;
        }
      });
      return nearest;
    },
    (i) => {
      el.classList.add('scrub');
      if (current) {
        current.classList.remove('h');
      }
      current = bars[i];
      current.classList.add('h');
      onText(`${flat[i].g.name} · ${flat[i].s.t}`);
    },
    (i) => {
      el.classList.remove('scrub');
      if (current) {
        current.classList.remove('h');
      }
      current = null;
      centers = null;
      onText(null);
      if (i >= 0 && onPick) {
        onPick(flat[i].s);
      }
    },
  );
}

/* Glisser sur l'onde affiche la série visée sous la courbe. */
export function bindWave(root, groups, caption, onPick) {
  const wave = $('.wave', root);
  const cap = $('.cap', root);
  if (wave) {
    scrubWave(
      wave,
      groups,
      (text) => {
        cap.textContent = text || caption;
        cap.classList.toggle('on', !!text);
      },
      onPick,
    );
  }
}
