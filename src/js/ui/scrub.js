/* Glisser le doigt sur une courbe ou une onde pour lire ses valeurs. */
import { clamp } from '../core/utils.js';
import { haptic } from './haptics.js';

/* locate(x, largeur, clientX) donne l'index visé ; onEnd reçoit -1 si le geste est annulé. */
export function scrub(el, locate, onMove, onEnd) {
  let pointer = null;
  let last = -1;
  const update = (ev) => {
    const box = el.getBoundingClientRect();
    const index = clamp(locate(ev.clientX - box.left, box.width, ev.clientX), 0, Infinity);
    if (index !== last) {
      last = index;
      haptic(1, 5);
      onMove(index);
    }
  };
  el.addEventListener('pointerdown', (ev) => {
    pointer = ev.pointerId;
    last = -1;
    try {
      el.setPointerCapture(pointer);
    } catch {}
    update(ev);
  });
  el.addEventListener('pointermove', (ev) => {
    if (ev.pointerId === pointer) {
      update(ev);
    }
  });
  const end = (ok) => (ev) => {
    if (ev.pointerId === pointer) {
      pointer = null;
      onEnd(ok ? last : -1);
    }
  };
  el.addEventListener('pointerup', end(true));
  el.addEventListener('pointercancel', end(false));
}
