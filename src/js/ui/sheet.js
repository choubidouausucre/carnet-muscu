/* Feuille qui monte du bas de l'écran. */
import { clamp } from '../core/utils.js';
import { $ } from './dom.js';

let sheetOpen = false;

let returnFocus = null;

let onSheetClose = null;

export const isSheetOpen = () => sheetOpen;

/* onClose est appelé quand la feuille se ferme. */
export function openSheet(html, onClose) {
  $('#toast').classList.remove('on');
  const sheet = $('#sheet');
  const body = $('#sbody');
  body.innerHTML = html;
  body.scrollTop = 0;
  sheet.style.transform = '';
  onSheetClose = onClose || null;
  if (!sheetOpen) {
    returnFocus = document.activeElement;
    sheetOpen = true;
    sheet.inert = false;
    ['#jour', '#progres', '#dock'].forEach((sel) => {
      $(sel).inert = true;
    });
    sheet.getBoundingClientRect();
    sheet.classList.add('on');
    $('#scrim').classList.add('on');
  }
  const title = $('h2', body);
  if (title) {
    title.tabIndex = -1;
    title.style.outline = 'none';
    title.focus({
      preventScroll: true,
    });
    sheet.setAttribute('aria-label', title.textContent);
  }
}

export function closeSheet() {
  if (!sheetOpen) {
    return;
  }
  sheetOpen = false;
  const sheet = $('#sheet');
  sheet.style.transform = '';
  sheet.style.transition = '';
  sheet.classList.remove('on');
  sheet.inert = true;
  const scrim = $('#scrim');
  scrim.style.opacity = '';
  scrim.classList.remove('on');
  const view = $('#app').dataset.view;
  $('#jour').inert = view !== 'jour';
  $('#progres').inert = view !== 'progres';
  $('#dock').inert = false;
  if (returnFocus && returnFocus.isConnected) {
    returnFocus.focus({
      preventScroll: true,
    });
  }
  const onClose = onSheetClose;
  onSheetClose = null;
  if (onClose) {
    onClose();
  }
}

/* La feuille se ferme en la tirant par la poignée, ou par son contenu une fois en haut. */
export function initSheet() {
  const sheet = $('#sheet');
  const body = $('#sbody');
  let pointer = null;
  let startY;
  let baseY;
  let trail;
  let dragging;
  sheet.addEventListener('pointerdown', (ev) => {
    if (!/INPUT|TEXTAREA|SELECT/.test(ev.target.tagName)) {
      pointer = ev.pointerId;
      baseY = new DOMMatrix(getComputedStyle(sheet).transform).m42;
      startY = ev.clientY;
      trail = [[ev.timeStamp, startY]];
      dragging = !!ev.target.closest('.gr');
    }
  });
  sheet.addEventListener('pointermove', (ev) => {
    if (ev.pointerId !== pointer) {
      return;
    }
    const dy = ev.clientY - startY;
    if (!dragging) {
      return;
    }
    if (!sheet.hasPointerCapture(pointer)) {
      sheet.setPointerCapture(pointer);
    }
    trail.push([ev.timeStamp, ev.clientY]);
    if (trail.length > 6) {
      trail.shift();
    }
    const raw = baseY + dy;
    const y = raw > 0 ? raw : raw * 0.15;
    sheet.style.transition = 'none';
    sheet.style.transform = `translateY(${y}px)`;
    const scrim = $('#scrim');
    scrim.style.transition = 'none';
    scrim.style.opacity = String(0.5 * clamp(1 - y / sheet.offsetHeight, 0, 1));
  });
  const end = (ev) => {
    if (ev.pointerId !== pointer || ((pointer = null), !dragging)) {
      return;
    }
    const first = trail[0];
    const last = trail[trail.length - 1];
    const speed = last[0] > first[0] ? (last[1] - first[1]) / (last[0] - first[0]) : 0;
    const travel = last[1] - startY + baseY;
    sheet.style.transition = '';
    $('#scrim').style.transition = '';
    if (travel > sheet.offsetHeight * 0.4 || speed > 0.6) {
      closeSheet();
    } else {
      sheet.style.transform = '';
      $('#scrim').style.opacity = '';
    }
  };
  sheet.addEventListener('pointerup', end);
  sheet.addEventListener('pointercancel', end);
  let touchY = null;
  body.addEventListener(
    'touchstart',
    (ev) => {
      touchY = body.scrollTop <= 0 && !/INPUT|TEXTAREA/.test(ev.target.tagName) ? ev.touches[0].clientY : null;
    },
    {
      passive: true,
    },
  );
  body.addEventListener(
    'touchmove',
    (ev) => {
      if (touchY == null) {
        return;
      }
      const dy = ev.touches[0].clientY - touchY;
      if (!dragging && dy > 8 && body.scrollTop <= 0) {
        dragging = true;
        startY = ev.touches[0].clientY;
      }
      if (dragging && ev.cancelable) {
        ev.preventDefault();
      }
      if (!dragging && dy < -4) {
        touchY = null;
      }
    },
    {
      passive: false,
    },
  );
}
