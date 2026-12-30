/* Progression : charge de la prochaine fois, échauffement, plateaux. */
import { e1rm, num, repsMax, repsMin, today } from './utils.js';
import { persist, S } from './state.js';
import { effEx, findEx, P } from './program.js';
import { allLogs, bestE1, lastEntryFor, setDoneParts, uniGap } from './logs.js';
import { latestWeight } from './goals.js';

const EQUIP_STEP = { barre: 2.5, smith: 2.5, halteres: 2, machine: 2.5, poulie: 2.5 };

/* Pas du sélecteur de charge : celui du matériel (haltères de 2 en 2), ou ton palier s'il est plus fin. */
export const loadStep = (ex) => {
  const st = EQUIP_STEP[(ex && ex.equip) || 'machine'] || 2.5;
  return ex && ex.inc && ex.inc < st ? ex.inc : st;
};

const roundLoad = (w, ex) => {
  const st = loadStep(ex);
  return Math.max(0, Math.round(w / st) * st);
};

/* Haltères : la charge s'entend par haltère et la progression passe d'une paire à la suivante (+2 kg). */
export function wUnit(ex) {
  return ex && ex.equip === 'halteres' ? 'kg / haltère' : 'kg';
}

export function unitOf(exId) {
  const fx = findEx(exId);
  return wUnit(fx && fx.ex);
}

function incOf(ex) {
  const i = (ex && ex.inc) || 2.5;
  if (!ex || ex.equip !== 'halteres' || i < 2) return i;
  return ex.base || i === 2.5 ? 2 : i;
}

/* Progression v13 (décembre 2026), pour tous les exercices :
     - on monte dès que toutes les séries sauf une atteignent le haut de la fourchette (toutes s'il y en a moins de 3) ;
     - si la moitié des séries dépasse le haut de 2 reps ou plus, le saut est calculé sur la meilleure série
       (1RM estimé, formule d'Epley) pour retomber au bas de la fourchette + 1, plafonné à +10 % de la charge ;
     - les reps en réserve (RIR) ne bloquent plus la hausse ;
     - exercices au poids du corps (dips) : le poids de corps compte dans le calcul, la cible reste le lest. */
export const isBodyweight = (ex, e) =>
  (ex && ex.equip === 'pdc') || /poids du corps/i.test((ex && ex.name) || (e && e.name) || '');

export function progNext(e, ex) {
  const ps = e.sets.flatMap(setDoneParts).filter((x) => (num(x.r) || 0) > 0);
  if (!ps.length) return null;
  const reps = ps.map((x) => num(x.r) || 0);
  const minR = Math.min(...reps);
  if (e.type !== 'wr') return { r: Math.max(...reps) + 1, kind: 'reps' };
  const rmin = repsMin(e.treps);
  const rmax = repsMax(e.treps);
  const ranged = !!(rmax && rmax < 50);
  const w = Math.max(...ps.map((x) => num(x.w) || 0));
  const bw = isBodyweight(ex, e) ? latestWeight() || S.core.profile.weightKg || 0 : 0;
  if (!(w > 0 || bw)) return null;
  const short = ranged ? reps.filter((r) => r < rmax).length : reps.length;
  const top = ranged && (short === 0 || (reps.length >= 3 && short <= 1));
  const over = ranged && reps.filter((r) => r >= rmax + 2).length >= Math.ceil(reps.length / 2);
  let nw = w;
  let nr = rmin || minR;
  let kind = 'stay';
  if (top) {
    nw = w + incOf(ex);
    kind = 'up';
    nr = rmin || rmax;
    if (over) {
      const tr = rmin && rmin + 1 <= rmax ? rmin + 1 : rmin || rmax;
      const best = Math.max(...ps.map((x) => e1rm((num(x.w) || 0) + bw, num(x.r) || 0)));
      const st = loadStep(ex);
      const j = Math.floor(Math.min(best / (1 + tr / 30), (w + bw) * 1.1) / st) * st - bw;
      const jr = Math.floor(j / st) * st;
      if (jr > nw) {
        nw = jr;
        kind = 'jump';
      }
      nr = tr;
    }
  } else if (rmin && reps.filter((r) => r < rmin).length > reps.length / 2) {
    nr = rmin;
    kind = 'hold';
  } else if (ranged) nr = Math.min(rmax, minR + 1);
  return { w: Math.round(nw * 100) / 100, r: nr, from: w, kind, rmax };
}

/* Une fois : recale les cibles de tous les exercices sur leur dernière séance avec la nouvelle règle. */
export function retargetV13() {
  if ((S.core.progV || 0) >= 13) return;
  const logs = allLogs().filter((l) => !l.deload);
  const seen = {};
  let n = 0;
  for (let i = logs.length - 1; i >= 0; i--) {
    (logs[i].entries || []).forEach((e) => {
      if (seen[e.exId]) return;
      const fx = findEx(e.exId);
      const ex = fx ? fx.ex : { name: e.name };
      const pn = progNext(e, ex);
      if (!pn) return;
      seen[e.exId] = true;
      /* Une charge que tu as donnée toi-même après cette séance, et plus lourde, reste la référence. */
      const cur = S.core.next[e.exId];
      if (cur && cur.date && cur.date > logs[i].date && e.type === 'wr' && (num(cur.w) || 0) >= pn.w) return;
      n++;
      S.core.next[e.exId] = Object.assign(
        { date: logs[i].date, from: 'v13' },
        e.type === 'wr' ? { w: pn.w, r: pn.r } : { r: pn.r },
      );
    });
  }
  S.core.progV = 13;
  if (n) S.core.retarget = { date: today(), n };
  persist(['core']);
}

/* Une fois : objectifs de juin 2027 donnés par Charles (incliné 80 kg, squat 140 kg). */
export function goalsV14() {
  if ((S.core.goalsV || 0) >= 14) return;
  const want = {
    'p-incline': { id: 'g2', label: 'Développé incliné', target: 80, start: 60 },
    'j-squat': { id: 'g7', label: 'Squat', target: 140, start: 100 },
  };
  Object.keys(want).forEach((exId) => {
    const w = want[exId];
    const g = S.core.goals.find((x) => x.type === 'pr' && x.exId === exId);
    if (g) {
      g.target = w.target;
      g.deadline = '2027-06-30';
    } else
      S.core.goals.push({
        id: w.id,
        type: 'pr',
        exId,
        label: w.label,
        target: w.target,
        start: w.start,
        unit: 'kg',
        deadline: '2027-06-30',
        suggested: true,
      });
  });
  S.core.goalsV = 14;
  S.core.updatedAt = Date.now();
  persist(['core']);
}

/* Une fois : objectifs réalisables pour l'été 2027. 71 kg sec remplace 74, la presse sur 10 reps remplace le squat. */
export function goalsV15() {
  if ((S.core.goalsV || 0) >= 15) return;
  const goals = S.core.goals;
  const weight = latestWeight();
  const swap = (test, goal) => {
    const at = goals.findIndex(test);
    if (at >= 0) goals[at] = goal;
    else goals.push(goal);
  };
  swap((g) => g.type === 'poids', {
    id: 'g1',
    type: 'poids',
    label: '71 kg sec, abdos visibles',
    target: 71,
    start: weight > 71 ? weight : null,
    unit: 'kg',
    deadline: '2027-05-31',
    lower: true,
    suggested: true,
  });
  swap((g) => g.type === 'pr' && (g.exId === 'j-squat' || g.exId === 'j2-presse'), {
    id: 'g7',
    type: 'pr',
    exId: 'j2-presse',
    label: 'Presse, sur 10 reps',
    target: 200,
    reps: 10,
    start: 150,
    unit: 'kg',
    deadline: '2027-06-30',
    suggested: true,
  });
  S.core.goalsV = 15;
  S.core.updatedAt = Date.now();
  persist(['core']);
}

/* Une fois : un objectif de juin 2027 (charge et reps) par exercice. Les principaux sont dans Progrès ;
   les autres (minor) seulement sur la fiche de l'exercice. Ils partent du 16 novembre : avant, certaines machines
   n'avaient pas la même échelle (dips 70 kg à la machine, mollets 110 kg). */
export function goalsV17() {
  if ((S.core.goalsV || 0) >= 17) return;
  const main = [
    ['p-incline', 'Incliné barre ou Smith', 80, 4, { start: 60 }],
    ['v-incl', 'Incliné haltères', 38, 8, { start: 28, also: ['p-incline@0'] }],
    ['j2-presse', 'Presse', 220, 10, { start: 150 }],
    ['d-tractions', 'Tirage vertical', 85, 8, { start: 60 }],
    ['d-horizontal', 'Tirage horizontal', 75, 10, { start: 55 }],
    ['e-smith', 'Militaire Smith', 60, 8, { start: 40, stage: { target: 55, text: "D'abord 55 kg, dès février" } }],
  ];
  const minor = [
    ['p-conv', 'Machine convergente', 47.5, 10],
    ['p-xover', 'Vis-à-vis bas vers haut', 20, 12],
    ['e-lat', 'Élévation latérale', 10, 12],
    ['e-curlm', 'Curl machine', 40, 10],
    ['j-legext', 'Leg extension', 95, 12],
    ['j-legcurl', 'Leg curl assis', 60, 10],
    ['j-mollets', 'Mollets debout', 65, 12],
    ['p-dips', 'Dips', 10, 10, { start: 0, unit: 'kg de lest' }],
    ['p-ecartes', 'Pec fly', 37.5, 12],
    ['v-xover', 'Vis-à-vis croisé', 17.5, 15],
    ['e-front', 'Élévation frontale', 17.5, 15],
    ['d-overhead', 'Triceps au-dessus de la tête', 25, 10],
    ['d-ext', 'Triceps à la poulie', 40, 12],
    ['d-pullover', 'Pull-over', 40, 12],
    ['e-oiseau', 'Face pull', 42.5, 15],
    ['e-oiseaum', 'Oiseau à la machine', 20, 15, { also: ['e-oiseau@1'], since: '' }],
    ['e-pupitre', 'Curl pupitre', 46, 10],
    ['e-marteau', 'Curl marteau', 24, 12],
  ];
  const goal = ([exId, label, target, reps, extra], base) =>
    Object.assign(
      { id: `juin-${exId}`, type: 'pr', exId, label, target, reps, unit: 'kg', deadline: '2027-06-30', suggested: true },
      base,
      extra,
    );
  const lifts = main
    .map((g) => goal(g))
    .concat(minor.map((g) => goal(g, { start: g[2] * 0.6, since: '2026-11-16', minor: true })));
  const kept = S.core.goals.filter((g) => !(g.type === 'pr' && lifts.some((l) => l.exId === g.exId)));
  S.core.goals = kept.filter((g) => g.type === 'poids').concat(
    lifts,
    kept.filter((g) => g.type !== 'poids'),
  );
  S.core.goalsV = 17;
  S.core.updatedAt = Date.now();
  persist(['core']);
}

export const SIDE_LABEL = { L: 'gauche', R: 'droit' };

function lastWorkWeight(exId) {
  const last = lastEntryFor(exId);
  if (!last) return null;
  const ws = last.entry.sets
    .flatMap(setDoneParts)
    .map((x) => num(x.w))
    .filter((v) => v != null && v > 0);
  return ws.length ? Math.max(...ws) : null;
}

export function targetWeight(ex) {
  const nx = (S.core.next || {})[ex.id];
  if (nx && nx.w != null) return ex.equip === 'halteres' ? roundLoad(nx.w, ex) : nx.w;
  const lw = lastWorkWeight(ex.id);
  if (lw != null) return lw;
  return ex.pr != null ? ex.pr : null;
}

/* Chauffe : vide × 10 → 50 % × 8 → 70 % × 4 → 85 % × 2 sur un polyarticulaire froid ; moins si le muscle est déjà chaud. */
export function warmupsFor(ex, tw, warmed) {
  if (ex.type !== 'wr') return [];
  const comp = !!ex.compound;
  if (warmed && !comp) return [];
  if (!tw)
    return comp
      ? warmed
        ? [{ w: null, r: 6, pct: 0.6 }]
        : [
            { w: null, r: 10, pct: 0.4 },
            { w: null, r: 5, pct: 0.7 },
          ]
      : [{ w: null, r: 12, pct: 0.5 }];
  const plan = comp
    ? warmed
      ? [[0.6, 6]]
      : [
          [0, 10],
          [0.5, 8],
          [0.7, 4],
          [0.85, 2],
        ]
    : [[0.5, 12]];
  const out = [];
  let last = -1;
  plan.forEach(([p, r]) => {
    const w =
      p === 0
        ? ex.equip === 'barre'
          ? 20
          : ex.equip === 'smith'
            ? 0
            : roundLoad(tw * 0.3, ex)
        : roundLoad(tw * p, ex);
    if (w >= tw || w <= last) return;
    out.push({ w, r, pct: p, done: false });
    last = w;
  });
  if (tw < 30 && out.length > 2) return [out[0], out[out.length - 1]];
  return out;
}

/* Côté de départ : alterné à chaque séance, sauf si le même côté est faible 2 séances de suite (on le fait alors en premier). */
export function firstSideFor(exId) {
  const hist = allLogs()
    .map((l) => l.entries.find((e) => e.exId === exId && e.uni))
    .filter(Boolean)
    .slice(-2);
  const gaps = hist.map(uniGap).filter((g) => g && g.pct >= 10);
  if (gaps.length === 2 && gaps[0].weak === gaps[1].weak) return gaps[1].weak;
  return (S.core.uniFirst || {})[exId] === 'L' ? 'R' : 'L';
}

/* Plateau : la meilleure série des 3 dernières séances ne dépasse pas celle des 3 d'avant (semaines légères exclues). */
export function plateaus() {
  const logs = allLogs().filter((l) => !l.deload);
  const out = [];
  const seen = new Set();
  P().forEach((d) =>
    d.exercises.forEach((ex0) => {
      if (!ex0.enabled || ex0.type !== 'wr') return;
      const ex = effEx(ex0);
      if (seen.has(ex.id)) return;
      seen.add(ex.id);
      const h = [];
      logs.forEach((l) => {
        const e = l.entries.find((x) => x.exId === ex.id);
        if (!e) return;
        const v = bestE1(e);
        if (v > 0) h.push({ date: l.date, e1: v });
      });
      if (h.length < 4) return;
      const last = h.slice(-3);
      const ref = Math.max(
        ...h
          .slice(0, -3)
          .slice(-3)
          .map((x) => x.e1),
      );
      if (!last.every((x) => x.e1 <= ref * 1.005)) return;
      if ((S.core.plateauSkip || {})[ex.id] === last[2].date) return;
      out.push({ ex0, ex, day: d, last: last[2].date });
    }),
  );
  return out.sort((a, b) => (b.ex.muscle === 'pecs' ? 1 : 0) - (a.ex.muscle === 'pecs' ? 1 : 0));
}
