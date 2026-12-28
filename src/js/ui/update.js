/* Mise à jour de l'appli : recherche au retour dans l'appli, chargement hors séance. */
import { saveLocal } from '../core/state.js';
import { isSheetOpen } from './sheet.js';
import { toast } from './toast.js';
import { active } from './format.js';

let registration = null;

let updateReady = false;

let lastUpdateCheck = 0;

const isTyping = () => /INPUT|TEXTAREA/.test((document.activeElement || {}).tagName || '');

/* Recharge l'appli, mais jamais pendant une séance ou une saisie. */
export function applyUpdate() {
  if (updateReady && !active() && !isSheetOpen() && !isTyping()) {
    updateReady = false;
    saveLocal();
    location.reload();
  }
}

/* Compare le numéro de version en ligne à celui de cette page. */
async function hasNewVersion() {
  try {
    const html = (
      await (
        await fetch('./', {
          cache: 'no-store',
        })
      ).text()
    ).match(/v20\d{12}/);
    return !!html && html[0] !== __VERSION__;
  } catch {
    return false;
  }
}

export async function checkUpdate(manual) {
  if (!registration || (!manual && Date.now() - lastUpdateCheck < 15000)) {
    return;
  }
  lastUpdateCheck = Date.now();
  try {
    await registration.update();
  } catch {
    if (manual) {
      toast('Pas de réseau, réessaie plus tard');
    }
    return;
  }
  if (manual) {
    if (registration.installing || registration.waiting || updateReady) {
      toast('Mise à jour en cours…');
      if (active()) {
        toast('Elle se chargera après ta séance');
      }
    } else {
      toast('Tu as la dernière version');
    }
  }
}

export function watchUpdates() {
  if ('serviceWorker' in navigator && isSecureContext) {
    let hadController = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.addEventListener('controllerchange', async () => {
      if (!hadController) {
        hadController = true;
        return;
      }
      if (await hasNewVersion()) {
        updateReady = true;
        applyUpdate();
      }
    });
    navigator.serviceWorker
      .register('sw.js', {
        updateViaCache: 'none',
      })
      .then((reg) => {
        registration = reg;
        lastUpdateCheck = Date.now();
      })
      .catch(() => {});
    document.addEventListener('visibilitychange', () => {
      applyUpdate();
      if (document.visibilityState === 'visible') {
        checkUpdate();
      }
    });
  }
}
