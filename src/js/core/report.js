/* Bilan d'une séance : note sur 100, points forts, conseils pour la prochaine fois. */
import { clamp, fmt, fmtInt, lc, listFr, num, repsMin, shortEx } from './utils.js';
import { findEx } from './program.js';
import { bestE1, bestSetLabel, entryVolume, maxReps, setDoneParts, uniGap } from './logs.js';
import { isBodyweight, progNext, SIDE_LABEL, unitOf, wUnit } from './progress.js';

export function computeReport(log, prev, newPRs) {
  const parts = [];
  const add = (key, label, max, ratio, detail, src) =>
    parts.push({ key, label, max, pts: Math.round(max * clamp(ratio, 0, 1) * 10) / 10, detail, src });
  const work = log.entries.filter((e) => e.type !== 'time' && e.sets.length);
  let n = 0;
  let sum = 0;
  work.forEach((e) => {
    const rmin = repsMin(e.treps);
    e.sets.forEach((s) =>
      setDoneParts(s).forEach((x) => {
        n++;
        let sc = 1;
        if (rmin && x.r != null) sc = Math.min(1, x.r / rmin);
        if (e.type === 'wr' && e.tw && x.w != null && x.w < e.tw * 0.975) sc *= Math.max(0.5, x.w / e.tw);
        sum += sc;
      }),
    );
  });
  add(
    'cibles',
    'Charges et reps cibles',
    30,
    n ? sum / n : 1,
    n ? `${Math.round((sum / n) * 100)} % des cibles atteintes` : 'Aucune série avec cible',
    ['pratique'],
  );
  const prevBy = {};
  if (prev)
    prev.entries.forEach((e) => {
      prevBy[e.exId] = e;
    });
  const per = work.map((e) => {
    const p = prevBy[e.exId] && prevBy[e.exId].sets.length ? prevBy[e.exId] : null;
    const cur = e.type === 'wr' ? bestE1(e) : maxReps(e);
    const pv = p ? (e.type === 'wr' ? bestE1(p) : maxReps(p)) : null;
    const ratio = pv ? cur / pv : null;
    return {
      exId: e.exId,
      name: e.name,
      cur: bestSetLabel(e),
      prev: p ? bestSetLabel(p) : null,
      vol: entryVolume(e),
      pvol: p ? entryVolume(p) : null,
      ratio,
      trend: ratio == null ? 'new' : ratio >= 1.01 ? 'up' : ratio >= 0.99 ? 'eq' : 'down',
    };
  });
  const wp = per.filter((x) => x.ratio != null);
  if (log.deload)
    add(
      'progression',
      'Progression vs dernière séance identique',
      20,
      0.85,
      "Semaine légère : la progression n'est pas attendue cette semaine",
      ['delavier2'],
    );
  else
    add(
      'progression',
      'Progression vs dernière séance identique',
      20,
      wp.length
        ? wp.reduce((a, x) => a + (x.ratio >= 1.01 ? 1 : x.ratio >= 0.99 ? 0.7 : x.ratio >= 0.95 ? 0.4 : 0.15), 0) /
            wp.length
        : 0.7,
      wp.length
        ? `${wp.filter((x) => x.trend === 'up').length} exercice(s) en hausse sur ${wp.length}`
        : 'Première séance de ce type : référence posée',
      ['schoenfeld2017'],
    );
  const vol = work.reduce((a, e) => a + entryVolume(e), 0);
  const pvol = prev ? prev.entries.filter((e) => e.type !== 'time').reduce((a, e) => a + entryVolume(e), 0) : 0;
  const vr = pvol ? vol / pvol : null;
  if (log.deload)
    add(
      'volume',
      'Volume total vs séance précédente',
      15,
      1,
      `${fmtInt(vol)} kg : volume réduit volontairement (semaine légère)`,
      ['delavier2'],
    );
  else
    add(
      'volume',
      'Volume total vs séance précédente',
      15,
      vr == null ? 0.7 : clamp((vr - 0.8) / 0.2, 0, 1),
      vr == null
        ? `${fmtInt(vol)} kg, pas de séance précédente`
        : `${fmtInt(vol)} kg contre ${fmtInt(pvol)} kg (${vr >= 1 ? '+' : ''}${fmt((vr - 1) * 100, 0)} %)`,
      ['schoenfeld2017'],
    );
  /* Un repos coupé ne compte contre toi que si la série d'après a perdu des reps. */
  const rests = [];
  let cutOk = 0;
  log.entries.forEach((e) => {
    const rmin = repsMin(e.treps);
    e.sets.forEach((s) =>
      setDoneParts(s).forEach((x) => {
        if (!x.rt || x.rb == null) return;
        const r = x.rb / x.rt;
        const held = !rmin || (num(x.r) || 0) >= rmin;
        const v = r >= 0.8 && r <= 1.5 ? 1 : r > 1.5 ? 0.8 : held ? 1 : 0.5 + r * 0.5;
        if (r < 0.8 && held) cutOk++;
        rests.push(v);
      }),
    );
  });
  const okR = rests.filter((v) => v >= 0.999).length;
  const restQ = rests.length ? rests.reduce((a, v) => a + v, 0) / rests.length : 1;
  add(
    'repos',
    'Repos',
    5,
    restQ,
    rests.length
      ? `${okR}/${rests.length} repos sans perte de reps${cutOk ? ` (dont ${cutOk} coupé${cutOk > 1 ? 's' : ''} sans conséquence)` : ''}`
      : 'Repos non mesurés',
    ['schoenfeld2016', 'singer2024'],
  );
  const regs = work
    .filter((e) => e.sets.length >= 2)
    .map((e) => {
      const rs = e.sets
        .flatMap(setDoneParts)
        .map((x) => num(x.r) || 0)
        .filter((r) => r > 0);
      if (rs.length < 2) return { e, v: 1, drop: 0 };
      const drop = (Math.max(...rs) - Math.min(...rs)) / Math.max(...rs);
      return { e, v: drop <= 0.2 ? 1 : drop <= 0.35 ? 0.6 : 0.3, drop };
    });
  add(
    'regularite',
    "Régularité des reps d'une série à l'autre",
    10,
    regs.length ? regs.reduce((a, x) => a + x.v, 0) / regs.length : 1,
    regs.length ? `${regs.filter((x) => x.v === 1).length}/${regs.length} exercices réguliers (écart ≤ 20 %)` : '—',
    ['pratique'],
  );
  const wpl = log.entries.filter((e) => e.warmPlanned > 0);
  const wdn = wpl.filter((e) => e.warmDone >= e.warmPlanned);
  add(
    'chauffe',
    'Séries de chauffe faites',
    10,
    wpl.length ? wdn.length / wpl.length : 1,
    wpl.length ? `${wdn.length}/${wpl.length} exercices chauffés` : 'Pas de chauffe prévue',
    ['mccrary2015', 'fradkin2010'],
  );
  const gaps = log.entries
    .filter((e) => e.uni)
    .map((e) => ({ e, g: uniGap(e) }))
    .filter((x) => x.g);
  add(
    'equilibre',
    'Équilibre gauche / droite',
    10,
    gaps.length
      ? gaps.reduce((a, x) => a + (x.g.pct <= 5 ? 1 : x.g.pct <= 10 ? 0.7 : x.g.pct <= 15 ? 0.4 : 0.15), 0) /
          gaps.length
      : 1,
    gaps.length
      ? gaps.map((x) => `${shortEx(x.e.name)} ${fmt(x.g.pct, 0)} %`).join(' · ')
      : "Pas d'unilatéral aujourd'hui",
    ['bishop2018'],
  );
  const score = Math.round(parts.reduce((a, p) => a + p.pts, 0));

  const STRONG = {
    cibles: 'Charges et reps cibles tenues',
    progression: 'Tu progresses par rapport à la dernière fois',
    volume: 'Volume en hausse',
    repos: 'Repos bien gérés',
    regularite: "Reps régulières d'une série à l'autre",
    chauffe: 'Chauffe faite sur tous les gros mouvements',
    equilibre: 'Bon équilibre gauche / droite',
  };
  const strengths = parts
    .filter((p) => p.pts / p.max >= 0.9 && !(p.key === 'equilibre' && !gaps.length))
    .map((p) => STRONG[p.key]);
  (newPRs || []).forEach((p) =>
    strengths.unshift(`Nouveau record : ${shortEx(p.name)} à ${fmt(p.value, 2)} ${unitOf(p.exId)}`),
  );
  per
    .filter((x) => x.trend === 'up')
    .slice(0, 2)
    .forEach((x) => strengths.push(`${shortEx(x.name)} en progrès (${x.prev} → ${x.cur})`));

  const axes = [];
  const next = {};
  work.forEach((e) => {
    const fx = findEx(e.exId);
    const ex = fx ? fx.ex : {};
    const ps = e.sets.flatMap(setDoneParts);
    if (!ps.length) return;
    const pn = progNext(e, ex);
    if (!pn) return;
    if (e.type !== 'wr') {
      next[e.exId] = { r: pn.r };
      return;
    }
    const rirs = ps.map((x) => x.rir).filter((v) => v != null);
    const avgRir = rirs.length ? rirs.reduce((a, b) => a + b, 0) / rirs.length : null;
    const lest = isBodyweight(ex, e) ? ' de lest' : '';
    if (pn.kind === 'jump')
      axes.push({
        p: 1,
        txt: `Tu as dépassé la fourchette au ${lc(e.name)} : passe directement à ${fmt(pn.w, 2)} ${wUnit(ex)}${lest} × ${pn.r} (calculé sur ta meilleure série, +10 % max).`,
        src: ['pratique', 'refalo2023'],
      });
    else if (pn.kind === 'up')
      axes.push({
        p: 2,
        txt: `Monte à ${fmt(pn.w, 2)} ${wUnit(ex)}${lest} au ${lc(e.name)} la prochaine fois : tes séries ont atteint ${pn.rmax} reps.`,
        src: ['pratique', 'refalo2023'],
      });
    else if (pn.kind === 'hold')
      axes.push({
        p: 3,
        txt: `Reste à ${fmt(pn.from, 2)} ${wUnit(ex)} au ${lc(e.name)} et vise ${pn.r} reps sur chaque série avant de monter.`,
        src: ['pratique'],
      });
    next[e.exId] = { w: pn.w, r: pn.r, from: pn.from };
    if (avgRir != null && avgRir >= 3.5)
      axes.push({
        p: 2,
        txt: `Au ${lc(e.name)}, tu as fini loin de l'échec (RIR moyen ${fmt(avgRir, 1)}) : rapproche-toi de 1 à 3 reps en réserve.`,
        src: ['refalo2023', 'zourdos2016'],
      });
  });
  gaps
    .filter((x) => x.g.pct >= 10)
    .forEach((x) =>
      axes.push({
        p: 1,
        txt: `Écart gauche / droite de ${fmt(x.g.pct, 0)} % au ${lc(x.e.name)} : commence par le côté ${SIDE_LABEL[x.g.weak]} (le plus faible) et aligne les reps de l'autre côté dessus.`,
        src: ['bishop2018', 'delavier2'],
      }),
    );
  regs
    .filter((x) => x.drop > 0.35)
    .forEach((x) =>
      axes.push({
        p: 3,
        txt: `Gros écart de reps entre tes séries au ${lc(x.e.name)} : prends ton repos complet ou baisse légèrement la charge.`,
        src: ['schoenfeld2016'],
      }),
    );
  if (rests.length >= 4 && restQ < 0.75)
    axes.push({
      p: 2,
      txt: "Tes repos coupés t'ont coûté des reps : sur les gros mouvements, garde au moins 2 min 30.",
      src: ['schoenfeld2016', 'singer2024'],
    });
  const missed = wpl.filter((e) => e.warmDone < e.warmPlanned);
  if (missed.length)
    axes.push({
      p: 1,
      txt: `Fais toutes tes séries de chauffe avant ${missed
        .slice(0, 2)
        .map((e) => lc(e.name))
        .join(' et ')}.`,
      src: ['mccrary2015'],
    });
  axes.sort((a, b) => a.p - b.p);
  return { score, parts, per, prs: newPRs || [], strengths: strengths.slice(0, 5), axes: axes.slice(0, 5), next };
}

const WEAK_TXT = {
  cibles: 'tenir tes charges et tes reps cibles',
  progression: 'retrouver tes perfs de la dernière fois',
  volume: 'le volume, en baisse par rapport à la dernière fois',
  repos: 'respecter tes temps de repos',
  regularite: "garder des reps régulières d'une série à l'autre",
  chauffe: 'faire toutes tes séries de chauffe',
  equilibre: "l'écart entre ta gauche et ta droite",
};

export const verdictOf = (score) =>
  score >= 85
    ? 'Très bonne séance'
    : score >= 70
      ? 'Bonne séance'
      : score >= 55
        ? 'Séance correcte'
        : 'Séance à reprendre';

export function summarize(r, log) {
  const out = [`${verdictOf(r.score)}${log && log.deload ? ' de semaine légère' : ''} : ${r.score}/100.`];
  const ups = r.per
    .filter((x) => x.trend === 'up')
    .map((x) => lc(x.name))
    .slice(0, 2);
  const pr =
    r.prs && r.prs.length
      ? `record battu au ${lc(r.prs[0].name)} (${fmt(r.prs[0].value, 2)} ${unitOf(r.prs[0].exId)})`
      : '';
  if (ups.length) out.push(`Tu progresses sur ${listFr(ups)}${pr ? `, avec un ${pr}` : ''}.`);
  else if (pr) out.push(`Nouveau ${pr}.`);
  else if (r.per.some((x) => x.trend === 'down'))
    out.push(
      "Un peu en dessous de la dernière fois sur certains exercices : fatigue ou repos trop courts, rien d'alarmant sur une séance.",
    );
  else if (r.per.some((x) => x.trend === 'eq')) out.push('Performances stables par rapport à la dernière fois.');
  const weak = r.parts.slice().sort((a, b) => a.pts / a.max - b.pts / b.max)[0];
  if (weak && weak.pts / weak.max < 0.7) out.push(`À travailler en priorité : ${WEAK_TXT[weak.key]}.`);
  return out.join(' ');
}
