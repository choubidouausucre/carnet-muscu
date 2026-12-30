/* État de l'appli et sauvegarde dans le téléphone (localStorage). La clé et la structure des données ne doivent jamais changer sans reprise des anciennes données. */
import { DEFAULT_PROGRAM } from '../data/program.js';
import { EXMETA } from '../data/exercises.js';
import { addDays, clone, mondayOf, monthKey, today } from './utils.js';
import { rebalanceV4, rebalanceV5, rebalanceV6, rebalanceV7, rebalanceV8, rebalanceV9, rebalanceV13, rebalanceV14, rebalanceV15 } from './migrations.js';

const LS_KEY = 'carnet-charles-v1';

const SCHEMA = 1;

const store = {
  get(k) {
    try {
      return localStorage.getItem(k);
    } catch (e) {
      return null;
    }
  },
  set(k, v) {
    try {
      localStorage.setItem(k, v);
      return true;
    } catch (e) {
      return false; /* stockage plein ou bloqué : l'app continue en mémoire */
    }
  },
};

function defaultGoals() {
  return [
    {
      id: 'g1',
      type: 'poids',
      label: '74 kg sec',
      target: 74,
      start: 70,
      unit: 'kg',
      deadline: '2027-06-30',
      suggested: true,
    },
    {
      id: 'g6',
      type: 'mesure',
      field: 'taille',
      label: 'Tour de taille stable (perte de gras)',
      target: null,
      start: null,
      unit: 'cm',
      deadline: '',
      lower: true,
      suggested: true,
    },
    {
      id: 'g2',
      type: 'pr',
      exId: 'p-incline',
      label: 'Développé incliné',
      target: 80,
      start: 60,
      unit: 'kg',
      deadline: '2027-06-30',
      suggested: true,
    },
    {
      id: 'g7',
      type: 'pr',
      exId: 'j-squat',
      label: 'Squat',
      target: 140,
      start: 100,
      unit: 'kg',
      deadline: '2027-06-30',
      suggested: true,
    },
    {
      id: 'g8',
      type: 'habit',
      muscle: 'cardio',
      label: 'Marches inclinées cette semaine',
      target: 5,
      start: 0,
      unit: 'marches',
      deadline: '',
      suggested: true,
    },
    {
      id: 'g5',
      type: 'mesure',
      field: 'poitrine',
      label: 'Tour de poitrine',
      target: null,
      start: null,
      unit: 'cm',
      deadline: '',
      suggested: true,
    },
  ];
}

function defaultCore() {
  const program = clone(DEFAULT_PROGRAM);
  program.forEach((d) => {
    if ((d.dow || []).length > 1) d.pick = d.dow[0];
  });
  return {
    /* 9 et non PROGRAM_VERSION : une installation neuve rejoue les mises à jour v10 et suivantes (charges du 26/11, une seule séance jambes…). */
    schema: SCHEMA,
    programVersion: 9,
    updatedAt: 0,
    profile: {
      name: 'Charles',
      heightCm: 173.5,
      weightKg: 70,
      age: 21,
      ageConfirmed: false,
      bodyFat: null,
      gym: 'Fitness Park du Chesnay',
    },
    settings: {
      restSec: 180,
      autoRest: true,
      perExerciseRest: true,
      sound: true,
      countBeep: true,
      haptics: true,
      theme: 'auto',
    },
    program,
    goals: defaultGoals(),
    next: {},
    uniFirst: {},
    shift: {},
    quiz: { box: {}, wrong: {} },
    altPR: {},
    lastBackup: null,
    cycle: { start: mondayOf(today()), every: 7, skip: null, rotFor: mondayOf(today()) },
    active: null,
  };
}

function emptyMonth() {
  return { logs: [], body: [], journal: {}, prs: [], health: {}, updatedAt: 0 };
}

let FIX_SAVE = false;

export function normalizeCore(c) {
  const d = defaultCore();
  c = c || {};
  const out = Object.assign(d, c);
  out.profile = Object.assign(defaultCore().profile, c.profile || {});
  out.settings = Object.assign(defaultCore().settings, c.settings || {});
  if (!Array.isArray(out.program) || !out.program.length) out.program = defaultCore().program;
  if (!Array.isArray(out.goals)) out.goals = [];
  ['next', 'uniFirst', 'shift'].forEach((k) => {
    if (!out[k] || typeof out[k] !== 'object') out[k] = {};
  });
  if (!out.quiz || typeof out.quiz !== 'object') out.quiz = { box: {}, wrong: {} };
  out.quiz.box = out.quiz.box || {};
  out.quiz.wrong = out.quiz.wrong || {};
  if (out.active && !out.active.v) {
    out.active.v = 2;
    (out.active.entries || []).forEach((e) => {
      e.warm = e.warm || [];
      e.uni = false;
    });
    out.active.at = null;
    out.active.rest = null;
  }
  if ((c.programVersion || 1) < 3) {
    /* Nouveau programme par défaut : on garde les charges déjà saisies sur les exercices conservés. */
    const prs = {};
    (Array.isArray(c.program) ? c.program : []).forEach((d) =>
      (d.exercises || []).forEach((e) => {
        if (e.pr != null) prs[e.id] = e.pr;
      }),
    );
    out.program = defaultCore().program;
    out.program.forEach((d) =>
      d.exercises.forEach((e) => {
        if (prs[e.id] != null) e.pr = prs[e.id];
      }),
    );
    out.goals = defaultGoals();
    out.profile.goal = 'recompo74';
    /* Installation neuve : on part du programme de base et on rejoue les mises à jour v10 et suivantes
         (charges du 26/11, une seule séance jambes, dos le vendredi…), sinon un nouvel écran d'accueil repart de zéro. */
    out.programVersion = 9;
    out.updatedAt = Date.now();
  }
  if ((out.programVersion || 1) < 4) {
    rebalanceV4(out.program);
    out.rebalance = { v: 4, date: today() };
    out.programVersion = 4;
    out.updatedAt = Date.now();
  }
  if ((out.programVersion || 1) < 5) {
    rebalanceV5(out.program);
    out.rebalance = { v: 5, date: today() };
    out.programVersion = 5;
    out.updatedAt = Date.now();
  }
  if ((out.programVersion || 1) < 6) {
    rebalanceV6(out.program);
    out.rebalance = { v: 6, date: today() };
    out.programVersion = 6;
    out.updatedAt = Date.now();
  }
  if ((out.programVersion || 1) < 7) {
    rebalanceV7(out.program);
    out.rebalance = { v: 7, date: today() };
    out.programVersion = 7;
    out.updatedAt = Date.now();
  }
  if ((out.programVersion || 1) < 8) {
    rebalanceV8(out.program);
    /* L'objectif « séances avec abdos » part avec eux. Tes séances déjà faites gardent leurs séries d'abdos dans l'historique. */
    out.goals = out.goals.filter((g) => !(g.type === 'habit' && (g.muscle || 'abdos') === 'abdos'));
    out.rebalance = { v: 8, date: today() };
    out.programVersion = 8;
    out.updatedAt = Date.now();
  }
  if ((out.programVersion || 1) < 9) {
    const fly = rebalanceV9(out.program);
    if (fly === 'name' || fly === 'on' || fly === 'add') out.rebalance = { v: 9, date: today(), fly };
    out.programVersion = 9;
    out.updatedAt = Date.now();
  }
  /* Réparation du 2/12 : un écran d'accueil installé le 1/12 est parti du programme de base sans les mises à jour v10+
       (samedi jambes, anciennes charges). Si la séance du samedi est encore active, on rejoue ces mises à jour une fois. */
  if (!c.fix1202 && (out.programVersion || 1) >= 10) {
    const j2 = (out.program || []).find((d) => d.id === 'jambes2');
    if (j2 && !j2.hidden && (j2.dow || []).length) out.programVersion = 9;
  }
  out.fix1202 = true;
  if ((out.programVersion || 1) < 11) {
    (out.program || []).forEach((d) => {
      if (d.id === 'jambes2' && !(d.dow || []).length) d.hidden = true;
    });
    if (out.programVersion >= 10) {
      out.programVersion = 11;
      out.updatedAt = Date.now();
    }
  }
  if ((out.programVersion || 1) < 10) {
    /* v10 : charges de travail du 26 novembre ; curl pupitre à deux bras ; hip thrust et fentes retirés (pas faits). */
    const W10 = {
      'p-incline': 62.5,
      'p-conv': 35,
      'p-xover': 12.5,
      'e-lat': 7.5,
      'e-curlm': 40,
      'j-squat': 120,
      'd-sdt': 160,
      'j-legext': 85,
      'j-legcurl': 50,
      'j-mollets': 50,
      'j-x100': 5,
      'd-tractions': 70,
      'd-horizontal': 65,
      'd-pullover': 32.5,
      'e-oiseau': 32.5,
      'e-y': 14,
      'e-pupitre': 40,
      'e-marteau': 22,
      'v-incl': 34,
      'p-dips': 0,
      'p-ecartes': 27.5,
      'v-xover': 12.5,
      'd-overhead': 22.5,
      'd-ext': 35,
      'e-poignet': 20,
      'e-extpoignet': 10,
      'j2-presse': 150,
      'j2-curl': 40,
      'j-add': 30,
      'j2-mollets': 40,
    };
    const stamp = today();
    out.next = out.next || {};
    Object.keys(W10).forEach((id) => {
      out.next[id] = Object.assign({}, out.next[id] || {}, { w: W10[id], date: stamp, from: 'charles' });
    });
    (out.program || []).forEach((d) =>
      (d.exercises || []).forEach((e) => {
        if (e.id === 'e-pupitre') {
          e.perSide = false;
          if (/unilat/i.test(e.name)) e.name = 'Curl pupitre (deux bras)';
        }
        if (e.id === 'j2-hip' || e.id === 'j2-fentes') e.enabled = false;
        if (e.id === 'p-dips' && /lest/i.test(e.name)) e.name = 'Dips (poids du corps, lesté quand ça devient facile)';
      }),
    );
    /* Une seule séance jambes : le mercredi garde tout et récupère la presse ; le samedi devient un jour de repos. */
    const jw = (out.program || []).find((d) => d.id === 'jambes');
    const js = (out.program || []).find((d) => d.id === 'jambes2');
    if (jw && js) {
      const pi = (js.exercises || []).findIndex((e) => e.id === 'j2-presse');
      if (pi >= 0 && !jw.exercises.some((e) => e.id === 'j2-presse')) {
        const pr = Object.assign({}, js.exercises[pi], { sets: 2, enabled: true });
        js.exercises.splice(pi, 1);
        const at = jw.exercises.findIndex((e) => e.id === 'd-sdt');
        jw.exercises.splice(at >= 0 ? at + 1 : jw.exercises.length, 0, pr);
      }
      /* Pour tenir dans le créneau de 1 h 30 : la série de 100 du haut des pecs saute (les pecs restent dans leur zone). */
      jw.exercises.forEach((e) => {
        if (e.id === 'j-x100') e.enabled = false;
        if (e.id === 'j2-presse') e.sets = 2;
        if (e.id === 'w-mer' && e.minutes === 20) {
          e.minutes = 15;
          e.reps = '15 min';
          e.name = e.name.replace('20 min', '15 min');
        }
      });
      if (/rappel pecs/.test(jw.title || '')) jw.title = 'Jambes';
      if (/série de 100/.test(jw.note || ''))
        jw.note =
          'Ta seule séance jambes de la semaine. Le squat est ton mouvement test : il doit monter régulièrement. La presse vient juste après le soulevé, pendant que tu es chaud.';
      js.dow = [];
      delete js.pick;
      if (js.alt) js.alt.dow = [];
      if (out.shift)
        Object.keys(out.shift).forEach((d) => {
          if (out.shift[d] === 'jambes2' && d >= today()) delete out.shift[d];
        });
    }
    (out.program || []).forEach((d) => {
      if (d.id === 'jambes2') d.hidden = true;
    });
    out.programVersion = 11;
    out.updatedAt = Date.now();
  }
  if ((out.programVersion || 1) < 12) {
    /* v12 : exercice principal de chaque séance marqué, dos le vendredi et pecs volume le jeudi (un jour entre jambes et dos).
         Les séances déjà prévues cette semaine gardent leur jour : le changement vaut à partir de la semaine prochaine. */
    const KEYS = ['p-incline', 'j-squat', 'd-tractions', 'v-incl'];
    (out.program || []).forEach((d) =>
      (d.exercises || []).forEach((e) => {
        if (KEYS.includes(e.id) && e.key == null) e.key = true;
      }),
    );
    const pl = (out.program || []).find((d) => d.id === 'pull');
    const pv = (out.program || []).find((d) => d.id === 'pecs2');
    const same = (a, b) => JSON.stringify(a || []) === JSON.stringify(b || []);
    if (pl && pv && same(pl.dow, [4]) && same(pv.dow, [5])) {
      const t0 = today();
      const sh = (out.shift = out.shift || {});
      const mon = mondayOf(t0);
      /* On garde l'ancien jour du dos cette semaine seulement s'il ne tombe pas le lendemain des jambes. */
      const wed = addDays(mon, 2);
      const legsDay = (out.program || []).find((d) => (d.dow || []).includes(3));
      const wedId = Object.prototype.hasOwnProperty.call(sh, wed) ? sh[wed] : legsDay ? legsDay.id : '';
      const keep = !/^jambes/.test(wedId || '') && addDays(mon, 3) >= t0;
      if (keep)
        [
          [addDays(mon, 3), 'pull'],
          [addDays(mon, 4), 'pecs2'],
        ].forEach(([dt, id]) => {
          if (!Object.prototype.hasOwnProperty.call(sh, dt)) sh[dt] = id;
        });
      pl.dow = [5];
      pv.dow = [4];
      if (/^19 h/.test(pl.time || '')) pl.time = '18 h 30 – 20 h (avant le live)';
      if (/avant le live/.test(pv.time || '')) pv.time = '19 h – 20 h 30';
      if (pl.alt && same(pl.alt.dow, [4]) && pv.alt && same(pv.alt.dow, [5])) {
        pl.alt.dow = [5];
        pv.alt.dow = [4];
        const tt = pl.alt.time;
        pl.alt.time = pv.alt.time;
        pv.alt.time = tt;
      }
      if (/ont travaillé la veille au semi soulevé/.test(pl.note || ''))
        pl.note =
          "Dos en entretien : peu de séries mais lourdes et propres. Placé le vendredi : un jour de repos après le semi soulevé de terre du mercredi, tes lombaires arrivent fraîches. Au tirage horizontal, buste calé, pas d'élan.";
      if (/4 jours après la séance de force/.test(pv.note || ''))
        pv.note =
          'Séance volume : charges moyennes, contraction et sensations, 3 jours après la séance de force. Commence toujours par le développé incliné haltères, avant le pec fly et les dips.';
      out.rebalance = { v: 12, date: t0, keep };
    }
    out.programVersion = 12;
    out.updatedAt = Date.now();
  }
  if ((out.programVersion || 1) < 13) {
    rebalanceV13(out.program);
    out.rebalance = { v: 13, date: today() };
    out.programVersion = 13;
    out.updatedAt = Date.now();
  }
  if ((out.programVersion || 1) < 14) {
    rebalanceV14(out.program);
    out.rebalance = { v: 14, date: today() };
    out.programVersion = 14;
    out.updatedAt = Date.now();
  }
  if ((out.programVersion || 1) < 15) {
    if (rebalanceV15(out.program)) {
      /* L'oiseau à la machine était déjà fait comme variante du face pull : on repart de cette charge. */
      const old = out.next['e-oiseau@1'];
      if (old && !out.next['e-oiseaum']) out.next['e-oiseaum'] = clone(old);
    }
    out.rebalance = { v: 15, date: today() };
    out.programVersion = 15;
    out.updatedAt = Date.now();
  }

  /* Une couleur par séance : 2e séance pecs en rose, 2e séance jambes en orange. */
  out.program.forEach((d) => {
    if (d.id === 'pecs2' && d.plate === 'red') d.plate = 'pink';
    if (d.id === 'jambes2' && d.plate === 'yellow') d.plate = 'orange';
  });
  /* Fiches exercices (muscles, matériel, consignes, sources) : on complète sans écraser ce que tu as modifié. */
  out.program.forEach((d) =>
    (d.exercises || []).forEach((e) => {
      const meta = EXMETA[e.id];
      if (meta)
        Object.keys(meta).forEach((k) => {
          if (e[k] == null) e[k] = clone(meta[k]);
        });
    }),
  );
  return out;
}

export function normalizeMonth(m) {
  m = m || {};
  return {
    logs: Array.isArray(m.logs) ? m.logs : [],
    body: Array.isArray(m.body) ? m.body : [],
    journal: m.journal && typeof m.journal === 'object' ? m.journal : {},
    prs: Array.isArray(m.prs) ? m.prs : [],
    health: m.health && typeof m.health === 'object' ? m.health : {},
    updatedAt: m.updatedAt || 0,
  };
}

function defaultState() {
  const t = today();
  const months = {};
  months[monthKey(t)] = emptyMonth();
  months[monthKey(t)].body.push({ date: t, weight: 70 });
  return { core: normalizeCore(defaultCore()), months };
}

function loadState() {
  const raw = store.get(LS_KEY);
  if (raw) {
    try {
      const o = JSON.parse(raw);
      if (o && o.core) {
        const months = {};
        Object.keys(o.months || {}).forEach((k) => {
          months[k] = normalizeMonth(o.months[k]);
        });
        if (o.core && !o.core.fix1202) FIX_SAVE = true;
        return { core: normalizeCore(o.core), months };
      }
    } catch (e) {
      /* données illisibles : on repart des valeurs par défaut */
    }
  }
  return defaultState();
}

export let S = loadState();

const dirty = new Set();

let saveTimer = null;

const SAVE = { at: 0, fail: false };

export function saveLocal() {
  const ok = store.set(LS_KEY, JSON.stringify(S));
  const was = SAVE.fail;
  SAVE.fail = !ok;
  if (ok) SAVE.at = Date.now();
  try {
    const el = document.getElementById('topSub');
    if (el) {
      el.innerHTML = subLine();
      if (ok) {
        el.classList.remove('saved');
        void el.offsetWidth;
        el.classList.add('saved');
      }
    }
  } catch (e) {
    /* écran pas encore prêt */
  }
  if (!ok && !was && typeof notify === 'function')
    setTimeout(
      () =>
        notify('Sauvegarde impossible sur ce téléphone : exporte tes données depuis Sauvegarde', {
          alarm: true,
          ms: 7000,
        }),
      0,
    );
  return ok;
}

export const mk = (date) => 'm:' + monthKey(date);

export function month(date) {
  const k = monthKey(date);
  if (!S.months[k]) S.months[k] = emptyMonth();
  return S.months[k];
}

function touch(key) {
  const now = Date.now();
  if (key === 'core') S.core.updatedAt = now;
  else {
    const m = S.months[key.slice(2)];
    if (m) m.updatedAt = now;
  }
  dirty.add(key);
}

/* Enregistre localement puis pousse vers la base Claude si elle est disponible. */
export function persist(keys, delay) {
  keys.forEach(touch);
  clearTimeout(saveTimer);
  if (delay)
    saveTimer = setTimeout(() => {
      saveLocal();
      scheduleSync();
    }, delay);
  else {
    saveLocal();
    scheduleSync();
  }
}

export const backupText = () =>
  JSON.stringify({ app: 'carnet-charles', schema: SCHEMA, exportedAt: new Date().toISOString(), data: S });

/* Message à l'écran : l'interface branche le sien au démarrage avec setToast. */
let toastHook = () => {};
const notify = (msg) => toastHook(msg);
export const setToast = (fn) => {
  toastHook = fn;
};

/* Restes de l'ancienne version (synchronisation et ligne d'état) : sans effet ici. */
const noop = () => {};
const scheduleSync = noop;
const subLine = () => '';

export const getS = () => S;
/* Remplace tout l'état : restauration d'une sauvegarde ou annulation. */
export const setS = (state) => {
  S = state;
};
