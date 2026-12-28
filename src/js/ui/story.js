/* Image à partager en story. */
import { cap, fmt, fmtDate, hm, shortEx } from '../core/utils.js';
import { shortTitle } from '../core/schedule.js';
import { logMinutes } from '../core/logs.js';
import { $, $$ } from './dom.js';
import { openSheet } from './sheet.js';
import { doneWave } from './wave.js';
import { logById } from './feel.js';
import { logVolume, monthTitle, monthWave, splitWeight } from './recap.js';

function sessionStory(log, wave) {
  const prs = ((log.report && log.report.prs) || [])
    .filter((pr) => pr.prev > 0 && pr.value > pr.prev)
    .sort((a, b) => b.value / b.prev - a.value / a.prev);
  const volume = logVolume(log);
  const hero = splitWeight(volume);
  const sets = wave.reduce((sum, group) => sum + group.sets.length, 0);
  const min = logMinutes(log);
  const duration = min > 1 && min < 300 ? [[hm(min), 'durée']] : [];
  const story = {
    title: shortTitle(log),
    sub: cap(
      fmtDate(log.date, {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
      }),
    ),
    bars: wave,
    file: `seance-${log.date}`,
  };
  if (prs.length) {
    return Object.assign(story, {
      hero: fmt(prs[0].value, 2),
      unit: 'kg',
      label: 'Nouveau record',
      text: `${shortEx(prs[0].name)}, avant ${fmt(prs[0].prev, 2)} kg`,
      stats: [[String(sets), 'séries'], [hero.join(' '), hero[1] === 't' ? 'soulevées' : 'soulevés'], ...duration],
    });
  }
  return Object.assign(story, {
    hero: hero[0],
    unit: hero[1],
    label: hero[1] === 't' ? 'Tonnes soulevées' : 'Kilos soulevés',
    text: 'sur toute la séance',
    stats: [[String(wave.length), wave.length > 1 ? 'exercices' : 'exercice'], [String(sets), 'séries'], ...duration],
  });
}

export function monthStory(recap) {
  const tons = splitWeight(recap.tons);
  const stats = [
    [String(recap.logs.length), recap.logs.length > 1 ? 'séances' : 'séance'],
    [String(recap.records.length), recap.records.length > 1 ? 'records' : 'record'],
  ];
  if (recap.min) {
    stats.push([hm(recap.min), 'à la salle']);
  }
  return {
    title: monthTitle(recap.ym).replace(/ \d+$/, ''),
    sub: recap.ym.slice(0, 4),
    bars: monthWave(recap),
    hero: tons[0],
    unit: tons[1],
    label: tons[1] === 't' ? 'Tonnes soulevées' : 'Kilos soulevés',
    text: recap.records.length
      ? `Meilleur record : ${recap.records[0].name}, ${fmt(recap.records[0].value, 2)} kg`
      : 'sur tout le mois',
    stats,
    file: `bilan-${recap.ym}`,
  };
}

/* Dessine l'image 1080 × 1920. style : red, ink ou photo. */
async function drawStory(canvas, story, style, photo) {
  const font = (weight, size, stretch = '') =>
    `${weight} ${stretch ? `${stretch} ` : ''}${size}px Archivo, -apple-system, sans-serif`;
  try {
    await Promise.all([
      document.fonts.load(font(800, 90, 'expanded')),
      document.fonts.load(font(800, 90, 'condensed')),
      document.fonts.load(font(600, 40)),
    ]);
  } catch {}
  const width = 1080;
  const height = 1920;
  const pad = 88;
  const inner = width - pad * 2;
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  const red = '#e4202b';
  if (style === 'photo' && photo) {
    const scale = Math.max(width / photo.naturalWidth, height / photo.naturalHeight);
    const w = photo.naturalWidth * scale;
    const h = photo.naturalHeight * scale;
    ctx.drawImage(photo, (width - w) / 2, (height - h) / 2, w, h);
    const shade = ctx.createLinearGradient(0, 0, 0, height);
    [
      [0, 0.62],
      [0.3, 0.3],
      [0.5, 0.34],
      [0.72, 0.72],
      [1, 0.8],
    ].forEach(([stop, alpha]) => shade.addColorStop(stop, `rgba(0,0,0,${alpha})`));
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, width, height);
  } else {
    ctx.fillStyle = style === 'red' ? red : '#0b0b0c';
    ctx.fillRect(0, 0, width, height);
  }
  const white = '#fff';
  const soft = 'rgba(255,255,255,.78)';
  const barColor = style === 'ink' ? '#ff3b3f' : '#fff';
  ctx.textBaseline = 'alphabetic';
  const write = (text, x, y, weight, size, stretch, color, maxWidth) => {
    let fitted = size;
    ctx.font = font(weight, fitted, stretch);
    const textWidth = ctx.measureText(text).width;
    if (maxWidth && textWidth > maxWidth) {
      fitted = Math.floor((fitted * maxWidth) / textWidth);
      ctx.font = font(weight, fitted, stretch);
    }
    ctx.fillStyle = color;
    ctx.fillText(text, x, y);
    return ctx.measureText(text).width;
  };
  write(story.title, pad - 4, 360, 800, 116, 'expanded', white, inner);
  write(story.sub, pad, 424, 550, 42, '', soft, inner);
  const barCount = story.bars.reduce((sum, group) => sum + group.sets.length, 0);
  const groupGap = 22;
  const barGap = 7;
  const gaps = story.bars.reduce((sum, group) => sum + (group.sets.length - 1) * barGap, 0);
  const barWidth = Math.min(46, (inner - (story.bars.length - 1) * groupGap - gaps) / barCount);
  const maxValue = Math.max(1, ...story.bars.flatMap((group) => group.sets.map((set) => set.v)));
  let left = pad;
  const midY = 690;
  const waveHeight = 340;
  ctx.fillStyle = barColor;
  story.bars.forEach((group) => {
    group.sets.forEach((set) => {
      const h = Math.max(barWidth, waveHeight * (set.v ? 0.24 + 0.76 * (set.v / maxValue) ** 0.5 : 0.12));
      const radius = Math.min(barWidth / 2, 14);
      ctx.beginPath();
      ctx.moveTo(left + radius, midY - h / 2);
      ctx.arcTo(left + barWidth, midY - h / 2, left + barWidth, midY + h / 2, radius);
      ctx.arcTo(left + barWidth, midY + h / 2, left, midY + h / 2, radius);
      ctx.arcTo(left, midY + h / 2, left, midY - h / 2, radius);
      ctx.arcTo(left, midY - h / 2, left + barWidth, midY - h / 2, radius);
      ctx.closePath();
      ctx.fill();
      left += barWidth + barGap;
    });
    left += groupGap - barGap;
  });
  ctx.font = font(800, 110, 'condensed');
  const unitWidth = ctx.measureText(story.unit).width + 24;
  const heroWidth = write(story.hero, pad - 12, 1230, 800, 400, 'condensed', white, inner - unitWidth);
  write(story.unit, pad - 12 + heroWidth + 24, 1230, 800, 110, 'condensed', soft);
  const shift = /,/.test(story.hero) ? 46 : 0;
  write(story.label, pad, 1322 + shift, 800, 62, '', white, inner);
  write(story.text, pad, 1382 + shift, 550, 42, '', soft, inner);
  const colWidth = inner / 3;
  story.stats.slice(0, 3).forEach(([value, label], i) => {
    write(value, pad + i * colWidth, 1530 + shift, 800, 78, 'condensed', white, colWidth - 20);
    write(label, pad + i * colWidth, 1578 + shift, 550, 36, '', soft, colWidth - 20);
  });
}

export let story = null;

export function openStory(data) {
  story = {
    data,
    style: 'red',
    photo: null,
    file: null,
    k: 0,
  };
  const canShare = matchMedia('(pointer: coarse)').matches && !!navigator.canShare;
  openSheet(
    `<h2>Image de story</h2><canvas id="cv" role="img" aria-label="Aperçu de l'image"></canvas><div class="seg" role="group" aria-label="Fond">${[
      ['red', 'Rouge'],
      ['ink', 'Noir'],
      ['photo', 'Ma photo'],
    ]
      .map(
        ([style, label]) =>
          `<button data-a="sstyle" data-v="${style}" aria-pressed="${style === 'red'}">${label}</button>`,
      )
      .join(
        '',
      )}</div><button class="big" data-a="sshare" id="ss" disabled><span>${canShare ? 'Partager' : "Enregistrer l'image"}</span></button><input type="file" id="sph" accept="image/*" hidden>`,
  );
  redrawStory();
}

export async function redrawStory() {
  const job = story;
  const version = ++job.k;
  const canvas = $('#cv');
  if (!canvas) {
    return;
  }
  $('#ss').disabled = true;
  $$('[data-a=sstyle]').forEach((button) => button.setAttribute('aria-pressed', button.dataset.v === job.style));
  await drawStory(canvas, job.data, job.style, job.photo);
  const isPhoto = job.style === 'photo';
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, isPhoto ? 'image/jpeg' : 'image/png', 0.92));
  if (story !== job || job.k !== version || !blob) {
    return;
  }
  job.file = new File([blob], `carnet-${job.data.file}.${isPhoto ? 'jpg' : 'png'}`, {
    type: blob.type,
  });
  if ($('#ss')) {
    $('#ss').disabled = false;
  }
}

export async function shareStory() {
  const file = story && story.file;
  if (!file) {
    return;
  }
  if (
    matchMedia('(pointer: coarse)').matches &&
    navigator.canShare &&
    navigator.canShare({
      files: [file],
    })
  ) {
    try {
      await navigator.share({
        files: [file],
      });
      return;
    } catch (err) {
      if (err.name === 'AbortError') {
        return;
      }
    }
  }
  const link = document.createElement('a');
  link.href = URL.createObjectURL(file);
  link.download = file.name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 4000);
}

export const openSessionStory = (id) => {
  const log = logById(id);
  if (log) {
    openStory(sessionStory(log, doneWave(log)));
  }
};
