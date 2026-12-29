/* Accès à l'état et mise en forme pour l'affichage. */
import { fmt, fmtDate, fmtInt } from '../core/utils.js';
import { getS } from '../core/state.js';
import { $ } from './dom.js';

export const core = () => getS().core;

export const active = () => core().active;

export const NBSP = '\xA0';

export const fmtKg = (value) => (value == null ? '—' : fmt(value, 2));

export const longDate = (date) =>
  fmtDate(date, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });

export const shortDate = (date) =>
  fmtDate(date, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });

export const currentView = () => $('#app').dataset.view;

export const plainText = (html) => {
  const tpl = document.createElement('template');
  tpl.innerHTML = String(html || '');
  return tpl.content.textContent;
};

export const fmtVolume = (kg) => (kg >= 1000 ? `${fmt(kg / 1000, 1)} t` : `${fmtInt(kg)} kg`);
