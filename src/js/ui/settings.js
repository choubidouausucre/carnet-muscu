/* Réglages, pesée et thème. */
import { fmtDate, today } from '../core/utils.js';
import { allBody } from '../core/goals.js';
import { $, $$ } from './dom.js';
import { Dial } from './dial.js';
import { openSheet } from './sheet.js';
import { core } from './format.js';

export function openWeigh() {
  const last = allBody()
    .filter((b) => b.weight)
    .pop();
  openSheet(
    `<h2>Me peser</h2><p class="meta">Le matin, à jeun. Deux fois par semaine suffit.</p><div class="dials one" style="margin-inline:0"><div id="wd"></div></div><label class="fld">Date<input type="date" id="wdate" value="${today()}" max="${today()}"></label><button class="big" data-a="weighok"><span>Enregistrer</span></button>`,
  );
  openWeigh.d = new Dial($('#wd'), {
    label: 'Poids',
    unit: 'kg',
    value: last ? last.weight : core().profile.weightKg || 70,
    step: 0.1,
    min: 30,
    max: 200,
    major: 1,
    gap: 11,
    onChange() {},
  });
}

/* Date lisible tirée du numéro de version (heure UTC posée au build). */
const versionText = () => {
  const m = __VERSION__.match(/^v(\d{4})(\d\d)(\d\d)(\d\d)(\d\d)/);
  if (m) {
    return `Version du ${new Date(Date.UTC(+m[1], m[2] - 1, +m[3], +m[4], +m[5])).toLocaleString('fr-FR', {
      day: 'numeric',
      month: 'long',
      hour: '2-digit',
      minute: '2-digit',
    })}`;
  }
  return '';
};

export function openSettings() {
  const settings = core().settings;
  const toggle = (key, label, hint) =>
    `<button role="switch" aria-checked="${settings[key] !== false}" data-a="set" data-k="${key}"><span>${label}${hint ? `<small>${hint}</small>` : ''}</span><i class="sw"></i></button>`;
  openSheet(`<h2>Réglages</h2><div class="seg" role="group" aria-label="Apparence">${[
    ['auto', 'Auto'],
    ['light', 'Clair'],
    ['dark', 'Sombre'],
  ]
    .map(
      ([value, label]) =>
        `<button data-a="theme" data-v="${value}" aria-pressed="${(settings.theme || 'auto') === value}">${label}</button>`,
    )
    .join('')}</div>
    <div class="rows">${toggle('autoRest', 'Repos automatique', 'Le chrono part dès que tu valides')}${toggle('sound', 'Sons', 'Fin de repos')}${toggle('countBeep', 'Compte à rebours', 'Un bip à 10 s, puis 3, 2, 1')}${toggle('haptics', 'Vibrations')}</div>
    <div class="rows"><button data-a="export"><span>Sauvegarder mes données<small>${
      settings && core().lastBackup
        ? `dernière le ${fmtDate(core().lastBackup, {
            day: 'numeric',
            month: 'long',
          })}`
        : 'jamais faite'
    }</small></span></button><button data-a="import"><span>Restaurer une sauvegarde</span></button><button data-a="update"><span>Chercher une mise à jour<small>${versionText()}</small></span></button></div><input type="file" id="imp" accept="application/json,.json" hidden>`);
}

export function applyTheme() {
  const theme = core().settings.theme;
  const root = document.documentElement;
  if (theme === 'light' || theme === 'dark') {
    root.dataset.theme = theme;
  } else {
    delete root.dataset.theme;
  }
  $$('meta[name=theme-color]').forEach((meta, i) => {
    meta.content = theme === 'dark' || (theme !== 'light' && i) ? '#000000' : '#ffffff';
  });
}
