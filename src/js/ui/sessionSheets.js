/* Feuilles ouvertes pendant une séance. */
import { esc, shortEx } from '../core/utils.js';
import { effEx, findEx, P, variantsFor } from '../core/program.js';
import { shortTitle } from '../core/schedule.js';
import { targetWeight } from '../core/progress.js';
import { openSheet } from './sheet.js';
import { active, fmtKg } from './format.js';
import { cursor } from './session.js';
import { adviceHTML, drawStrength } from './exercise.js';

export function openAddToSession() {
  const act = active();
  const used = new Set(act.entries.map((entry) => String(entry.exId).split('@')[0]));
  openSheet(
    `<h2>Ajouter un exercice</h2>${P()
      .map((day) => {
        const list = day.exercises.filter((ex) => !used.has(ex.id) && ex.type !== 'time');
        if (list.length) {
          return `<div><b>${esc(shortTitle(day))}</b><div class="rows">${list.map((ex) => `<button data-a="runadd" data-x="${ex.id}"><span>${esc(shortEx(effEx(ex).name))}</span><span class="r">${ex.sets} × ${esc(ex.reps)}</span></button>`).join('')}</div></div>`;
        }
        return '';
      })
      .join('')}`,
  );
}

export function openSwap() {
  const { e: entry, a: act } = cursor();
  const variants = variantsFor(entry.exId);
  const others = act.entries
    .map((x, i) => ({
      x,
      i,
    }))
    .filter((x) => x.i !== cursor().st.ei && x.x.type !== 'time' && !x.x.sets.every((s) => s.done || s.skip));
  openSheet(
    `<h2>Machine prise</h2>${
      variants.length
        ? `<div><b>Le même muscle autrement</b><div class="rows">${variants
            .map((variant) => {
              const w = targetWeight(findEx(variant.key).ex);
              return `<button data-a="swapto" data-x="${esc(variant.key)}"><span>${esc(shortEx(variant.name))}</span><span class="r">${w ? `${fmtKg(w)} kg` : 'à régler'}</span></button>`;
            })
            .join('')}</div></div>`
        : ''
    }${others.length ? `<div><b>Faire autre chose en attendant</b><div class="rows">${others.map((x) => `<button data-a="jump" data-e="${x.i}"><span>${esc(shortEx(x.x.name))}</span><span class="r">${x.x.sets.filter((s) => !s.done && !s.skip).length} séries</span></button>`).join('')}</div></div>` : ''}`,
  );
}

export function openAdvice() {
  const { e: entry } = cursor();
  const found = findEx(entry.exId);
  const base = findEx(String(entry.exId).split('@')[0]);
  openSheet(
    `<h2>${esc(shortEx(entry.name))}</h2>${found ? adviceHTML(found.ex, base && base.ex) : ''}<div class="hc"></div>`,
  );
  drawStrength(entry.exId);
}

export function openSessionMenu() {
  const act = active();
  const warming = cursor().st.k === 'warm';
  openSheet(
    `<h2>${esc(shortTitle(act))}</h2><div class="rows">${warming ? '<button data-a="skipwarm"><span>Passer la chauffe</span></button>' : ''}<button data-a="addset"><span>Une série de plus</span></button><button data-a="addrun"><span>Ajouter un exercice</span></button></div><label class="fld">Note de séance<textarea id="rnote" rows="2">${esc(act.note || '')}</textarea></label><button class="big" data-a="finish"><span>Terminer maintenant</span></button><button class="quiet" style="width:100%;justify-content:center" data-a="abort">${act.edit ? 'Annuler la correction' : 'Abandonner sans enregistrer'}</button>`,
  );
}
