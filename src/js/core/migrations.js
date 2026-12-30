/* Mises à jour du programme déjà enregistré, version par version. Ne jamais modifier une migration publiée : en ajouter une. */
import { EX } from '../data/program.js';

/* v4 : semaine rééquilibrée pour tenir dans les créneaux. On déplace et on désactive, on ne supprime rien :
     charges, variantes, PR et exercices ajoutés restent ; tout se réactive d'un geste dans Séance › Modifier. */
export function rebalanceV4(prog) {
  const at = (id) => {
    for (const d of prog) {
      const i = (d.exercises || []).findIndex((e) => e.id === id);
      if (i >= 0) return { d, i, e: d.exercises[i] };
    }
    return null;
  };
  const pecs2 = prog.find((d) => d.id === 'pecs2');
  const dips = at('p-dips');
  if (dips && dips.d.id === 'push' && pecs2) {
    dips.d.exercises.splice(dips.i, 1);
    const j = pecs2.exercises.findIndex((e) => e.id === 'v-incl');
    pecs2.exercises.splice(j >= 0 ? j + 1 : 0, 0, dips.e);
  }
  if (pecs2 && pecs2.title === 'Pecs volume + épaules + bras') pecs2.title = 'Pecs volume + bras';
  ['p-decline', 'e-smith', 'c-planche'].forEach((id) => {
    const x = at(id);
    if (x) x.e.enabled = false;
  });
  const fentes = at('j2-fentes');
  if (fentes && fentes.e.sets === 3) fentes.e.sets = 2;
  const walk = at('w-jeu');
  if (walk && walk.e.minutes === 30)
    Object.assign(walk.e, { minutes: 20, reps: '20 min', name: String(walk.e.name).replace('30 min', '20 min') });
}

/* v5 : moins de fatigue d'un jour à l'autre. Même règle qu'en v4 : on déplace et on désactive, on ne supprime rien,
     et on ne touche à un texte ou à un nombre de séries que s'il est encore celui d'origine. */
export function rebalanceV5(prog) {
  const at = (id) => {
    for (const d of prog) {
      const i = (d.exercises || []).findIndex((e) => e.id === id);
      if (i >= 0) return { d, i, e: d.exercises[i] };
    }
    return null;
  };
  const day = (id) => prog.find((d) => d.id === id);
  const move = (id, from, to, after) => {
    const x = at(id),
      dest = day(to);
    if (!x || x.d.id !== from || !dest) return;
    x.d.exercises.splice(x.i, 1);
    let j = dest.exercises.findIndex((e) => e.id === after);
    if (j < 0) {
      j = dest.exercises.findIndex((e) => e.muscle === 'cardio' && e.minutes != null && /^w-/.test(e.id));
      j = j < 0 ? dest.exercises.length : j;
    } else j += 1;
    dest.exercises.splice(j, 0, x.e);
  };
  /* Biceps : lundi + jeudi au lieu de jeudi puis vendredi. Triceps : groupés le vendredi. */
  move('e-curlm', 'pecs2', 'push', 'e-lat');
  move('d-ext', 'push', 'pecs2', 'd-overhead');
  const curlm = at('e-curlm');
  if (curlm && curlm.e.tip === "Tension continue : ne redescends pas jusqu'au relâchement complet.")
    curlm.e.tip +=
      ' Placé le lundi pour que les biceps aient 72 h avant le jeudi, au lieu de travailler jeudi puis vendredi.';
  /* Abdos : lundi, jeudi, samedi plutôt que jeudi, vendredi, samedi d'affilée. */
  const eabs = at('e-abs');
  if (eabs && eabs.e.enabled !== false) {
    eabs.e.enabled = false;
    if (eabs.e.tip === 'Enroule le bassin vers le haut, ne balance pas les jambes.')
      eabs.e.tip =
        "Désactivé : avec lui, les abdos travaillaient jeudi, vendredi et samedi d'affilée. Ils passent à lundi, jeudi et samedi, avec une série de plus le lundi et le samedi. Réactive-le si tu préfères. " +
        eabs.e.tip;
  }
  ['a-abs', 'p-crunch'].forEach((id) => {
    const x = at(id);
    if (x && x.e.sets === 3) x.e.sets = 4;
  });
  const push = day('push'),
    pull = day('pull'),
    pecs2 = day('pecs2');
  if (push && push.title === 'Pecs force + épaules + triceps') push.title = 'Pecs force + épaules + biceps';
  if (pecs2 && pecs2.title === 'Pecs volume + bras') pecs2.title = 'Pecs volume + triceps';
  if (
    pecs2 &&
    pecs2.warmup ===
      "Relevés de jambes en échauffement global, rotations à l'élastique, curl marteau léger, puis 2 séries légères de développé haltères."
  )
    pecs2.warmup =
      "5 min de vélo ou de rameur léger, rotations à l'élastique, curl marteau léger, puis 2 séries légères de développé haltères.";
  if (
    pull &&
    pull.note === 'Dos en entretien : peu de séries mais lourdes et propres. Séance plus courte, donc 30 min de marche.'
  )
    pull.note =
      "Dos en entretien : peu de séries mais lourdes et propres. Tes lombaires ont travaillé la veille au semi soulevé de terre : au tirage horizontal, buste calé, pas d'élan.";
  const planche = at('c-planche');
  if (planche && typeof planche.e.tip === 'string')
    planche.e.tip = planche.e.tip.replace(
      'tes abdos ont déjà 12 séries sur 4 jours.',
      'tes abdos ont déjà 11 séries sur 3 jours.',
    );
}

/* v6 : abdos retirés à ta demande et déroulé des séances optimisé. Même règle : on désactive et on déplace, on ne supprime rien,
     et on ne touche à un texte que s'il est encore celui d'origine. */
export function rebalanceV6(prog) {
  const at = (id) => {
    for (const d of prog) {
      const i = (d.exercises || []).findIndex((e) => e.id === id);
      if (i >= 0) return { d, i, e: d.exercises[i] };
    }
    return null;
  };
  const day = (id) => prog.find((d) => d.id === id);
  /* Place un exercice juste avant la marche de sa séance (ou à la fin s'il n'y en a pas). */
  const beforeWalk = (x) => {
    const ex = x.d.exercises;
    ex.splice(x.i, 1);
    const j = ex.findIndex((e) => e.muscle === 'cardio' && e.minutes != null && /^w-/.test(e.id));
    ex.splice(j < 0 ? ex.length : j, 0, x.e);
  };
  /* Abdos : désactivés, rangés après la muscu. Rien n'est supprimé : réactive-les dans Séance › Modifier. */
  const OFF = 'Désactivé à ta demande : abdos retirés du programme. Réactive-le si tu veux les reprendre. ';
  const absTips = {
    'a-abs':
      'Échauffement global : les abdos en séries longues montent la température du corps plus vite que le cardio (Méthode 3). Décolle le bassin, ne lance pas les cuisses.',
    'd-abs':
      'Angle « rotation » de tes abdos. Coude vers le genou opposé à mi-chemin, tiens 2 s, ne repose pas la tête.',
    'p-crunch': "Souffle en t'enroulant, tête penchée en avant, regarde tes abdos. Ne tire pas avec les bras.",
  };
  Object.keys(absTips).forEach((id) => {
    const x = at(id);
    if (!x || x.e.enabled === false) return;
    x.e.enabled = false;
    if (x.e.tip === absTips[id]) x.e.tip = OFF + x.e.tip;
  });
  /* Ceux qui ouvraient la séance (lundi, jeudi, vendredi) sont rangés juste avant la marche, sauf si tu les avais déplacés. */
  ['a-abs', 'd-abs', 'e-abs'].forEach((id) => {
    const x = at(id);
    if (x && x.e.enabled === false && x.i === 0) beforeWalk(x);
  });
  const eabs = at('e-abs');
  if (eabs && typeof eabs.e.tip === 'string')
    eabs.e.tip = eabs.e.tip.replace(
      "Désactivé : avec lui, les abdos travaillaient jeudi, vendredi et samedi d'affilée. Ils passent à lundi, jeudi et samedi, avec une série de plus le lundi et le samedi. Réactive-le si tu préfères. ",
      OFF,
    );
  const planche = at('c-planche');
  if (planche && typeof planche.e.tip === 'string')
    planche.e.tip = planche.e.tip.replace(
      'Désactivé pour tenir dans le créneau : tes abdos ont déjà 11 séries sur 3 jours. Réactive-le si tu as du temps. ',
      OFF,
    );
  /* Lundi : le développé convergent (polyarticulaire) passe avant le vis-à-vis (isolation), et les deux exercices à la poulie se suivent. */
  const push = day('push');
  if (push) {
    const ids = push.exercises.map((e) => e.id);
    const xo = ids.indexOf('p-xover');
    const cv = ids.indexOf('p-conv');
    if (xo >= 0 && cv === xo + 1) {
      const t = push.exercises[xo];
      push.exercises[xo] = push.exercises[cv];
      push.exercises[cv] = t;
    }
  }
  /* Supersets antagonistes : quadriceps / ischios le mercredi, fléchisseurs / extenseurs d'avant-bras le vendredi. */
  [
    ['j-legext', 'j-legcurl'],
    ['e-poignet', 'e-extpoignet'],
  ].forEach(([a, b]) => {
    const x = at(a),
      y = at(b);
    if (x && y && x.d === y.d && y.i === x.i + 1 && x.e.ss == null) x.e.ss = true;
  });
  /* Échauffement global sans abdos : vélo ou rameur, comme le vendredi. */
  const pull = day('pull'),
    j2 = day('jambes2');
  if (
    push &&
    push.warmup ===
      "Relevés de bassin en échauffement global, rotations externes à l'élastique, curl marteau léger (tendon du long biceps), puis 2 séries de montée sur l'incliné. Ceinture sur l'incliné : elle rigidifie la cage thoracique."
  )
    push.warmup =
      "5 min de vélo ou de rameur léger, rotations externes à l'élastique, curl marteau léger (tendon du long biceps), puis 2 séries de montée sur l'incliné. Ceinture sur l'incliné : elle rigidifie la cage thoracique.";
  if (
    pull &&
    pull.warmup ===
      "Crunchs avec rotation en échauffement global, rotations externes à l'élastique, 2 séries légères de tirage."
  )
    pull.warmup = "5 min de rameur léger, rotations externes à l'élastique, 2 séries légères de tirage.";
  if (j2 && j2.title === 'Jambes volume + fessiers + abdos') j2.title = 'Jambes volume + fessiers';
}

/* v7 : plus de superset, la salle est trop pleine pour garder deux postes à la fois. Les exercices restent à leur place,
     chacun avec son repos normal ; l'option reste dans Modifier › exercice. */
export function rebalanceV7(prog) {
  prog.forEach((d) =>
    (d.exercises || []).forEach((e) => {
      if (e.ss === true) e.ss = false;
      if (e.id === 'e-poignet' && e.tip === "Enchaîne avec l'extension de poignet en superset.")
        e.tip = "Avant-bras posés sur le banc, seuls les poignets bougent. L'extension de poignet vient juste après.";
    }),
  );
}

/* v8 : abdos supprimés à ta demande, cette fois pour de bon (plus désactivés : retirés du programme).
     La marge du lundi et du vendredi va au haut des pecs, ton point faible : une série de plus au vis-à-vis
     et au développé incliné haltères, soit 24 séries de pecs par semaine, le haut de la zone. */
export function rebalanceV8(prog) {
  const DIPS_OLD = 'Déplacés du lundi au vendredi : le lundi passe à 10 séries de pecs';
  prog.forEach((d) => {
    if (!Array.isArray(d.exercises)) return;
    d.exercises = d.exercises.filter((e) => e.muscle !== 'abdos');
    d.exercises.forEach((e) => {
      if ((e.id === 'p-xover' || e.id === 'v-incl') && e.sets === 3) e.sets = 4;
      if (e.id === 'p-dips' && typeof e.tip === 'string')
        e.tip = e.tip.replace(DIPS_OLD, 'Déplacés du lundi au vendredi : le lundi garde 11 séries de pecs');
      if (e.id === 'e-smith' && typeof e.tip === 'string')
        e.tip = e.tip.replace(
          'travaille déjà sur tes 22 séries de développés',
          'travaille déjà sur tous tes développés',
        );
    });
  });
}

/* v9 : pec fly. C'est l'exercice « Écartés machine » : on lui donne son nom courant. Désactivé, on le réactive ;
     supprimé, on le remet après les autres exercices de pecs. Renvoie ce qui a été fait, pour le dire sur l'accueil. */
export function rebalanceV9(prog) {
  const NAME = 'Pec fly (écartés machine)';
  for (const d of prog) {
    const e = (d.exercises || []).find((x) => x.id === 'p-ecartes');
    if (!e) continue;
    const renamed = e.name === 'Écartés machine';
    if (renamed) e.name = NAME;
    if (e.enabled === false) {
      e.enabled = true;
      return 'on';
    }
    return renamed ? 'name' : 'own';
  }
  if (prog.some((d) => (d.exercises || []).some((e) => /pec\s*-?\s*(fly|deck)|butterfly/i.test(e.name || ''))))
    return 'own';
  const day =
    prog.find((d) => d.id === 'pecs2') || prog.find((d) => (d.exercises || []).some((e) => e.muscle === 'pecs'));
  if (!day || !Array.isArray(day.exercises)) return null;
  let j = -1;
  day.exercises.forEach((e, i) => {
    if (e.muscle === 'pecs' && e.enabled !== false) j = i;
  });
  day.exercises.splice(
    j + 1,
    0,
    EX('p-ecartes', NAME, 'pecs', 3, '12-15', 'wr', null, {
      rest: 60,
      tip: 'Le pec fly, aussi appelé pec deck ou butterfly. Croise presque les bras et tiens 2 s la contraction, retour contrôlé sans étirement extrême.',
    }),
  );
  return 'add';
}

/* v13 : objectif été 2027. Seuls le programme et les textes changent : charges, records et historique restent tels quels. */
export function rebalanceV13(prog) {
  const day = (id) => prog.find((d) => d.id === id && Array.isArray(d.exercises));
  const push = day('push');
  const pull = day('pull');
  const legs = day('jambes');
  /* Après le dernier exercice de muscu, donc avant la marche. */
  const addLast = (d, ex) => {
    if (d.exercises.some((e) => e.id === ex.id)) return;
    let at = d.exercises.length;
    while (at > 0 && d.exercises[at - 1].type === 'time') at--;
    d.exercises.splice(at, 0, ex);
  };
  const crunch = () =>
    EX('a-crunch', 'Crunch à la poulie', 'abdos', 3, '10-15', 'wr', null, {
      rest: 60,
      tip: "Commence léger pour trouver le mouvement : c'est le buste qui s'enroule, pas les bras qui tirent.",
    });
  if (push) addLast(push, crunch());
  if (pull) {
    /* Copie de la ligne du lundi : même id, donc même charge et même historique. */
    const lat = push && push.exercises.find((e) => e.id === 'e-lat');
    if (lat && !pull.exercises.some((e) => e.id === 'e-lat')) {
      const copy = Object.assign({}, lat, {
        sets: 3,
        reps: '12-15',
        enabled: true,
        ss: false,
        tip: "Deuxième passage de la semaine : c'est le côté de l'épaule qui élargit la silhouette. La poulie garde la tension en bas.",
      });
      const at = pull.exercises.findIndex((e) => e.id === 'e-y');
      if (at >= 0) pull.exercises.splice(at + 1, 0, copy);
      else addLast(pull, copy);
    }
    addLast(pull, crunch());
    if (/semi soulevé de terre du mercredi/.test(pull.note || ''))
      pull.note =
        "Dos en entretien : peu de séries mais lourdes et propres. Au tirage horizontal, buste calé, pas d'élan. On finit par les épaules, les bras et les abdos.";
  }
  if (legs) {
    legs.exercises.forEach((e) => {
      /* Douloureux : ils restent dans la liste, désactivés, avec leur historique. */
      if (e.id === 'j-squat' || e.id === 'd-sdt') {
        e.enabled = false;
        delete e.key;
      }
      if (e.id === 'j2-presse') {
        e.enabled = true;
        e.key = true;
      }
      if (e.id === 'j-legext' && /^Après le squat/.test(e.tip || ''))
        e.tip = e.tip.replace('Après le squat', 'Après la presse');
      if (e.id === 'w-mer' && e.minutes === 15) {
        e.minutes = 20;
        e.reps = '20 min';
        e.name = e.name.replace('15 min', '20 min');
      }
    });
    if (/squat/.test(legs.warmup || ''))
      legs.warmup = 'Vélo 5 min, mobilité hanches et chevilles, puis des séries de montée à la presse.';
    if (/squat/.test(legs.note || ''))
      legs.note =
        'Ta seule séance jambes de la semaine. La presse est ton exercice principal : elle passe en premier et doit monter régulièrement.';
  }
}

/* v14 : la presse, exercice principal des jambes, passe de 2 à 4 séries. Un autre réglage choisi dans l'appli est gardé. */
export function rebalanceV14(prog) {
  const legs = prog.find((d) => d.id === 'jambes');
  const press = legs && (legs.exercises || []).find((e) => e.id === 'j2-presse');
  if (press && press.sets === 2) press.sets = 4;
}

/* v15 : arrière d'épaule, avant-bras et mollets renforcés. Renvoie vrai si l'oiseau à la machine vient d'être ajouté. */
export function rebalanceV15(prog) {
  const day = (id) => prog.find((d) => d.id === id && Array.isArray(d.exercises));
  const legs = day('jambes');
  const calves = legs && legs.exercises.find((e) => e.id === 'j-mollets');
  if (calves && calves.sets === 3) calves.sets = 4;
  const pull = day('pull');
  if (!pull) return false;
  const list = pull.exercises;
  const at = (id) => list.findIndex((e) => e.id === id);
  /* Curl marteau avant le curl pupitre, avec plus de repos. */
  if (at('e-marteau') >= 0 && at('e-pupitre') >= 0 && at('e-marteau') > at('e-pupitre')) {
    const [hammer] = list.splice(at('e-marteau'), 1);
    list.splice(at('e-pupitre'), 0, hammer);
    if (hammer.rest === 60) hammer.rest = 90;
  }
  if (at('e-oiseaum') >= 0) return false;
  const lat = at('e-lat');
  list.splice(
    lat >= 0 ? lat + 1 : at('e-y') + 1,
    0,
    EX('e-oiseaum', 'Oiseau à la machine', 'epaules', 3, '12-15', 'wr', null, {
      rest: 60,
      tip: "Juste après les latérales : c'est l'arrière de l'épaule, ton point à remplir. Léger et propre, sans tirer avec le dos.",
    }),
  );
  return true;
}
