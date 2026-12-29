/* Raccourcis pour la page et les animations. */

export const $ = (sel, root = document) => root.querySelector(sel);

export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

const reduceQuery = matchMedia('(prefers-reduced-motion: reduce)');

export const reducedMotion = () => reduceQuery.matches;

export const EASE_OUT = 'cubic-bezier(.23,1,.32,1)';
