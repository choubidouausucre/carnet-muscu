/* Courbe avec lecture au doigt. */
import { daysBetween, fmt, parseISO } from '../core/utils.js';
import { $, reducedMotion } from './dom.js';
import { scrub } from './scrub.js';

export function lineChart(el, points, { goal, read }) {
  const width = el.clientWidth;
  const height = 170;
  if (!width || !points.length) {
    return;
  }
  const values = points.map((point) => point.y).concat(goal ? [goal] : []);
  let min = Math.min(...values);
  let max = Math.max(...values);
  const pad = Math.max((max - min) * 0.12, max * 0.01, 0.5);
  min -= pad;
  max += pad;
  const span = Math.max(1, daysBetween(points[0].x, points[points.length - 1].x));
  const left = 8;
  const right = width - 10;
  const bottom = height - 26;
  const xOf = (date) => (points.length === 1 ? right : left + (daysBetween(points[0].x, date) / span) * (right - left));
  const yOf = (value) => 10 + (1 - (value - min) / (max - min)) * (bottom - 14);
  const coords = points.map((point) => [xOf(point.x), yOf(point.y)]);
  const label = (date) =>
    parseISO(date).toLocaleDateString('fr-FR', {
      day: 'numeric',
      month: 'short',
    });
  el.innerHTML = `<svg viewBox="0 0 ${width} ${height}" aria-hidden="true">${goal ? `<line class="gl" x1="${left}" x2="${right}" y1="${yOf(goal)}" y2="${yOf(goal)}"/><text x="${left}" y="${yOf(goal) - 7}">objectif ${fmt(goal, 1)}</text>` : ''}
    <line class="ax" x1="0" x2="${width}" y1="${bottom}" y2="${bottom}"/><g class="cl"><path class="ln" d="M${coords.map((point) => point.map((n) => n.toFixed(1)).join(' ')).join('L')}"/>${coords.length < 26 ? coords.map((point) => `<circle class="pt" cx="${point[0].toFixed(1)}" cy="${point[1].toFixed(1)}" r="4"/>`).join('') : ''}</g>
    <line class="hl2" x1="0" x2="0" y1="6" y2="${bottom}" opacity="0"/><circle class="hd" r="7"/><text x="${left}" y="${height - 6}">${label(points[0].x)}</text>${points.length > 1 ? `<text x="${width}" y="${height - 6}" text-anchor="end">${label(points[points.length - 1].x)}</text>` : ''}</svg>`;
  const dot = $('.hd', el);
  const guide = $('.hl2', el);
  const show = (i, active) => {
    dot.style.transform = `translate(${coords[i][0]}px,${coords[i][1]}px)`;
    guide.style.transform = `translateX(${coords[i][0]}px)`;
    guide.setAttribute('opacity', active ? 1 : 0);
    read(i, active);
  };
  show(coords.length - 1, false);
  scrub(
    el,
    (px) => coords.reduce((best, point, i) => (Math.abs(point[0] - px) < Math.abs(coords[best][0] - px) ? i : best), 0),
    (i) => show(i, true),
    () => show(coords.length - 1, false),
  );
  if (!reducedMotion()) {
    $('.cl', el).animate(
      [
        {
          clipPath: 'inset(-10px 100% -10px -10px)',
        },
        {
          clipPath: 'inset(-10px -10px -10px -10px)',
        },
      ],
      {
        duration: 600,
        easing: 'cubic-bezier(.77,0,.175,1)',
      },
    );
  }
}
