/* Données de référence : muscles, jours et programme de départ. */

export const MUSCLES = {
  pecs: { label: 'Pectoraux', plate: 'red', target: [18, 24], prio: true },
  dos: { label: 'Dos', plate: 'blue', target: [8, 12] },
  triceps: { label: 'Triceps', plate: 'blue', target: [6, 10] },
  epaules: { label: 'Épaules', plate: 'green', target: [14, 20] },
  biceps: { label: 'Biceps', plate: 'green', target: [8, 12] },
  avantbras: { label: 'Avant-bras', plate: 'green', target: [4, 8] },
  quadris: { label: 'Quadriceps', plate: 'yellow', target: [10, 14] },
  ischios: { label: 'Ischio-jambiers', plate: 'yellow', target: [6, 10] },
  adducteurs: { label: 'Adducteurs', plate: 'yellow', target: [3, 6] },
  fessiers: { label: 'Fessiers', plate: 'yellow', target: [3, 6] },
  mollets: { label: 'Mollets', plate: 'yellow', target: [4, 8] },
  abdos: { label: 'Abdos', plate: 'orange', target: [4, 8] },
  cardio: { label: 'Cardio / marche inclinée', plate: 'orange', target: null },
};

/* type: 'wr' = charge × reps, 'reps' = répétitions (charge optionnelle), 'time' = temps + distance
   src: 'charles' = ton programme, 'delavier' = ajout/proposition tirée des livres */
export function EX(id, name, muscle, sets, reps, type, pr, extra) {
  return Object.assign(
    { id, name, muscle, sets, reps, type, pr, src: 'charles', enabled: true, perSide: false, tip: '' },
    extra || {},
  );
}

/* Objectif : sec avec les abdos visibles pour l'été 2027, puis progression des charges.
   Calé sur l'emploi du temps : cours Efrei jusqu'à 17 h 10, créneaux salle de 1 h 30 (lun, mer, jeu 19 h ; sam 14 h),
   vendredi 18 h 30 avant le live de 21 h ; mardi soir = tournage, dimanche = repos.
   Chaque séance : ~60 min de muscu (chauffe et changements de poste compris) + 20 min de marche inclinée, pour tenir dans 1 h 30.
   v4 : pecs répartis 10 séries lundi / 1 mercredi / 11 vendredi, chaque muscle dans sa zone hebdo, aucune séance au-delà du créneau.
   v5 : moins de fatigue d'un jour à l'autre. Biceps lundi + jeudi (plus jeudi puis vendredi), triceps groupés le vendredi,
        abdos lundi / jeudi / samedi (plus trois jours d'affilée), au moins un jour de pause entre deux séances d'un même muscle.
   v6 : abdos retirés à ta demande (désactivés, pas supprimés). Déroulé optimisé : polyarticulaire avant isolation, exercices à la poulie
        à la suite, et deux supersets de muscles opposés (ss = enchaîné avec l'exercice suivant) pour gagner du temps sans perdre de séries.
   v7 : supersets retirés, la salle est trop pleine pour garder deux postes ; l'option ss reste dans Modifier › exercice.
   v8 : abdos supprimés à ta demande (exercices, objectif, fiche). La marge du lundi et du vendredi va au haut des pecs :
        une série de plus au vis-à-vis poulie basse et au développé incliné haltères (pecs 11 / 1 / 12 = 24 séries).
   v9 : le pec fly (écartés machine) porte son nom courant ; réactivé ou remis s'il manquait.
   v12 : dos le vendredi, pecs volume le jeudi (un jour entre jambes et dos) ; exercice principal de chaque séance marqué key.
   v13 : objectif été 2027. Abdos de retour (crunch à la poulie lundi et vendredi), élévations latérales aussi le vendredi,
        presse en exercice principal des jambes à la place du squat, marche après les jambes à 20 min.
   v14 : presse à 4 séries.
   v15 : oiseau à la machine après les latérales du vendredi, curl marteau avant le pupitre, mollets à 4 séries.
   Un même exercice peut figurer dans deux séances : même id, donc une seule charge, un seul historique et un seul record.
   rest = repos conseillé en secondes, inc = palier de progression en kg, minutes/speed = cardio. */
const WALK = (id, minutes, tip) =>
  EX(id, `Marche inclinée · ${minutes} min · inclinaison 12 · 5 km/h`, 'cardio', 1, `${minutes} min`, 'time', null, {
    minutes,
    speed: 5,
    rest: 0,
    tip:
      tip ||
      'Après la muscu, jamais avant : tu gardes ta force pour les charges. Ne tiens pas les barres du tapis, sinon la dépense chute. Environ 250 à 300 kcal pour 30 min à ton poids (estimation).',
  });

export const DEFAULT_PROGRAM = [
  {
    id: 'push',
    title: 'Pecs force + épaules + biceps',
    dow: [1],
    time: '19 h – 20 h 30',
    plate: 'red',
    kind: 'muscu',
    warmup:
      "5 min de vélo ou de rameur léger, rotations externes à l'élastique, curl marteau léger (tendon du long biceps), puis 2 séries de montée sur l'incliné. Ceinture sur l'incliné : elle rigidifie la cage thoracique.",
    note: "Séance lourde des pecs : c'est ici que tes charges doivent monter. 6 à 8 reps sur l'incliné, 3 min de repos. Haut des pecs en priorité.",
    exercises: [
      EX('p-incline', 'Développé incliné Smith ou barre (banc 20–30°)', 'pecs', 4, '6-8', 'wr', 60, {
        key: true,
        rest: 180,
        tip: "<b>Ton mouvement de force pour le haut des pecs.</b> Étude citée par Delavier (Barnett 1995) : à 40°, l'incliné réduit l'activation du grand pectoral d'environ 30 % et augmente celle de l'avant d'épaule de 75 %. Donc banc bas (20–30°), omoplates serrées et basses, banc élargi avec 3–5 tapis (clavicules larges). Quand tes 4 séries atteignent 8 reps, +2,5 kg.",
      }),
      EX('p-conv', 'Développé machine convergente unilatéral', 'pecs', 3, '8-12', 'wr', 35, {
        perSide: true,
        rest: 90,
        tip: 'Tourne buste et genoux de 30 à 45° du côté du bras qui pousse : la convergence augmente et le centre des pecs travaille. Assis, les omoplates restent mieux en place que sur un banc.',
      }),
      EX('p-xover', 'Vis-à-vis poulie basse → haute, unilatéral', 'pecs', 4, '12-15', 'wr', null, {
        src: 'delavier',
        perSide: true,
        rest: 60,
        tip: "<b>Ton exercice haut de pecs n°1.</b> Pour Delavier, le haut des pecs répond surtout à la poulie vis-à-vis, et l'unilatéral empêche l'épaule de partir vers l'avant. Poulie basse, une main à la fois : monte en diagonale jusque devant le menton en croisant légèrement la ligne médiane, tiens 2 s.",
      }),
      EX('e-lat', 'Élévation latérale à la poulie', 'epaules', 3, '12-15', 'wr', 17.5, {
        perSide: true,
        rest: 60,
        tip: "Seul exercice d'épaules de la séance : l'avant d'épaule a déjà travaillé sur tous les développés. La poulie garde la tension en bas.",
      }),
      EX('e-curlm', 'Biceps curl machine', 'biceps', 2, '10-12', 'wr', 45, {
        rest: 60,
        tip: "Tension continue : ne redescends pas jusqu'au relâchement complet. Placé le lundi : les biceps ont 4 jours avant le vendredi.",
      }),
      WALK('w-lun', 20),
    ],
  },
  {
    id: 'jambes',
    title: 'Jambes force + rappel pecs',
    dow: [3],
    time: '19 h – 20 h 30',
    plate: 'yellow',
    kind: 'muscu',
    warmup: 'Vélo 5 min, mobilité hanches et chevilles, puis 3 séries de montée au squat (barre à vide, 60 kg, 80 kg).',
    note: 'Le squat est ton mouvement test : il doit monter régulièrement. On finit par la série de 100 du haut des pecs, à mi-chemin entre tes deux séances pecs.',
    exercises: [
      EX('j-velo', 'Échauffement vélo', 'cardio', 1, '5 min', 'time', null, {
        minutes: 5,
        rest: 0,
        tip: "Monte progressivement l'intensité.",
      }),
      EX('j-squat', 'Squat', 'quadris', 4, '6-8', 'wr', 100, {
        key: true,
        rest: 180,
        inc: 5,
        tip: '<b>Ton mouvement de force jambes.</b> Delavier conseille de faire tourner squat, presse et hack squat : ici le squat reste la référence et la presse passe au samedi. Quand tes 4 séries atteignent 8 reps : +5 kg.',
      }),
      EX('d-sdt', 'Semi soulevé de terre', 'ischios', 3, '5-8', 'wr', 170, {
        rest: 180,
        inc: 5,
        tip: 'Il travaille surtout ischios, fessiers et lombaires ; ton dos est déjà dominant. Dos neutre, ceinture sur les séries lourdes.',
      }),
      EX('j-legext', 'Leg extension', 'quadris', 3, '10-15', 'wr', 85, {
        rest: 60,
        tip: "Après le squat, pas avant : Delavier explique que la préfatigue d'un gros muscle fait surtout perdre de la force sur l'exercice de base. Tiens 1 s en haut.",
      }),
      EX('j-legcurl', 'Leg curl assis', 'ischios', 3, '10-12', 'wr', null, {
        src: 'delavier',
        rest: 60,
        tip: 'Les ischios plient la jambe (ici) et relèvent le buste (semi soulevé de terre) : Delavier conseille de travailler les deux fonctions.',
      }),
      EX('j-mollets', 'Mollets machine debout', 'mollets', 3, '12-15', 'wr', 110, {
        rest: 60,
        tip: "Jambes tendues aujourd'hui (gastrocnémiens), assis le samedi (soléaire). Tiens 1 s étiré en bas, 1 s contracté en haut.",
      }),
      EX('j-x100', 'Cross-over poulie basse → haute : série de 100 (haut des pecs)', 'pecs', 1, '100', 'wr', null, {
        src: 'delavier',
        rest: 0,
        tip: "Delavier propose une série de 100 sur un muscle en retard, ni entraîné la veille ni le lendemain : c'est le cas des pecs le mercredi. Charge très légère, mains qui montent devant le menton, épaules basses.",
      }),
      WALK(
        'w-mer',
        20,
        "Jambes fatiguées : garde l'inclinaison 12 mais tu peux descendre à 4,5 km/h. Après la muscu, jamais avant ; ne tiens pas les barres du tapis.",
      ),
    ],
  },
  {
    id: 'pull',
    title: 'Dos + biceps',
    dow: [5],
    time: '18 h 30 – 20 h (avant le live)',
    plate: 'blue',
    kind: 'muscu',
    warmup: "5 min de rameur léger, rotations externes à l'élastique, 2 séries légères de tirage.",
    note: "Dos en entretien : peu de séries mais lourdes et propres. Placé le vendredi : un jour de repos après le semi soulevé de terre du mercredi, tes lombaires arrivent fraîches. Au tirage horizontal, buste calé, pas d'élan.",
    exercises: [
      EX('d-tractions', 'Tractions lestées / tirage vertical', 'dos', 3, '6-10', 'wr', 70, {
        key: true,
        rest: 150,
        tip: 'Bloque 2 s en contraction, ne relâche pas complètement en haut. Tu progresses ici en charge, pas en nombre de séries.',
      }),
      EX('d-horizontal', 'Tirage horizontal machine', 'dos', 3, '8-12', 'wr', 65, {
        rest: 120,
        tip: 'Bloque la poignée contre le ventre 2 à 3 s avant de revenir (tension continue).',
      }),
      EX('d-pullover', 'Pull-over poulie', 'dos', 2, '12-15', 'wr', 27.5, {
        rest: 60,
        tip: 'Isolation du grand dorsal, bras quasi tendus.',
      }),
      EX('e-oiseau', "Face pull / oiseau (arrière d'épaule)", 'epaules', 3, '15', 'wr', null, {
        src: 'delavier',
        rest: 60,
        tip: "Remplace l'élévation frontale. Arrière d'épaule = posture et omoplates mieux tenues, donc des pecs qui travaillent mieux aux développés.",
      }),
      EX('e-y', 'Élévation en Y', 'epaules', 2, '12-15', 'wr', 14, {
        perSide: true,
        rest: 60,
        tip: 'Bas des trapèzes : stabilise les omoplates, ce qui aide directement tes pecs.',
      }),
      EX('e-pupitre', 'Curl pupitre unilatéral', 'biceps', 3, '8-12', 'wr', 20, {
        perSide: true,
        rest: 75,
        tip: 'Commence par le bras faible. Ne tends pas complètement en bas : protège le tendon distal du biceps.',
      }),
      EX('e-marteau', 'Curl marteau', 'biceps', 3, '10-12', 'wr', 24, {
        rest: 60,
        tip: "Prise neutre = brachial et brachio-radial, l'épaisseur du bras.",
      }),
      WALK('w-jeu', 20),
    ],
  },
  {
    id: 'pecs2',
    title: 'Pecs volume + triceps',
    dow: [4],
    time: '19 h – 20 h 30',
    plate: 'pink',
    kind: 'muscu',
    warmup:
      "5 min de vélo ou de rameur léger, rotations à l'élastique, curl marteau léger, puis 2 séries légères de développé haltères.",
    note: 'Séance volume : charges moyennes, contraction et sensations, 3 jours après la séance de force. Commence toujours par le développé incliné haltères, avant le pec fly et les dips.',
    exercises: [
      EX('v-incl', 'Développé incliné haltères (30°)', 'pecs', 4, '10-12', 'wr', null, {
        src: 'delavier',
        key: true,
        rest: 120,
        tip: "Charge moyenne, mains qui se rapprochent en haut. Arrête à l'échec sensitif. Ne descends pas les haltères au maximum : le haut des pecs est le plus exposé aux déchirures.",
      }),
      EX('p-dips', 'Dips lestés ou machine', 'pecs', 3, '8-10', 'wr', 70, {
        rest: 120,
        tip: "Déplacés du lundi au vendredi : le lundi garde 11 séries de pecs et ta séance tient dans le créneau. Buste penché en avant pour les pecs. Réduis l'amplitude si l'avant d'épaule tire. Variante relance : superlent, 4 reps en montant en 10 s.",
      }),
      EX('p-ecartes', 'Pec fly (écartés machine)', 'pecs', 3, '12-15', 'wr', 60, {
        rest: 60,
        tip: 'Le pec fly, aussi appelé pec deck ou butterfly. Postfatigue juste après le développé : croise presque les bras et tiens 2 s la contraction.',
      }),
      EX('v-xover', 'Vis-à-vis mains croisées (intérieur des pecs)', 'pecs', 2, '15-20', 'wr', null, {
        src: 'delavier',
        rest: 60,
        tip: 'Plus les mains se rapprochent et se croisent, plus le centre des pecs travaille (Méthode 3). Léger, contraction maximale.',
      }),
      EX('p-decline', 'Développé décliné haltères ou Smith', 'pecs', 2, '10-12', 'wr', 40, {
        enabled: false,
        rest: 90,
        tip: "Désactivé : les dips du vendredi travaillent déjà le bas des pecs, qui n'est pas ta priorité. Réactive-le à la place des dips si tu préfères.",
      }),
      EX('e-smith', 'Smith développé militaire', 'epaules', 3, '6-10', 'wr', 50, {
        enabled: false,
        rest: 150,
        tip: "Désactivé : l'avant d'épaule travaille déjà sur tous tes développés et tes épaules dominent tes pecs. Il te fait gagner 15 min le vendredi. Mouvement de force des épaules, en entretien. Barre au niveau du menton. Développé épaules = 14 % des blessures : pas d'ego sur la charge.",
      }),
      EX('e-front', 'Élévation frontale à la poulie', 'epaules', 3, '12-15', 'wr', 15, {
        enabled: false,
        rest: 60,
        tip: "Désactivée : l'avant d'épaule travaille déjà sur tous tes développés. Réactive-la si tu y tiens.",
      }),
      EX('d-overhead', 'Extension triceps au-dessus de la tête (poulie)', 'triceps', 3, '10-12', 'wr', 25, {
        rest: 60,
        tip: 'Bras au-dessus de la tête : étire le long chef, celui qui fait le volume du bras.',
      }),
      EX('d-ext', 'Extensions triceps à la poulie', 'triceps', 3, '10-12', 'wr', 35, {
        rest: 60,
        tip: "Coudes fixes contre le buste. Les triceps ont déjà travaillé à l'incliné et aux dips : vise la qualité.",
      }),
      EX('e-poignet', 'Curl poignet barre', 'avantbras', 2, '15-20', 'wr', null, {
        rest: 45,
        tip: "Avant-bras posés sur le banc, seuls les poignets bougent. L'extension de poignet vient juste après.",
      }),
      EX('e-extpoignet', 'Extension poignet barre', 'avantbras', 2, '15-20', 'wr', null, {
        rest: 45,
        tip: 'Charge légère, protège les tendons du coude.',
      }),
      WALK('w-ven', 20),
    ],
  },
  {
    id: 'jambes2',
    title: 'Jambes volume + fessiers',
    dow: [6],
    time: '14 h – 15 h 30',
    plate: 'orange',
    kind: 'muscu',
    warmup: 'Vélo 5 min, mobilité hanches, 2 séries légères de presse.',
    note: "Remplace le CrossFit. Deuxième séance jambes, 72 h après le squat : plus de reps, plus d'amplitude, fessiers et ischios. Les jambes sont tes plus gros muscles, c'est ce qui fait monter le poids de corps en muscle.",
    exercises: [
      EX('j2-presse', 'Presse à cuisses', 'quadris', 4, '10-15', 'wr', null, {
        rest: 120,
        inc: 5,
        tip: 'Pieds plus bas = plus de quadriceps, plus haut = plus de fessiers. Tension continue : ne verrouille pas les genoux en haut.',
      }),
      EX('j2-hip', 'Hip thrust (machine ou barre)', 'fessiers', 3, '8-12', 'wr', null, {
        src: 'delavier',
        rest: 120,
        inc: 5,
        tip: 'Menton rentré, bassin en rétroversion en haut, tiens 1 s. Gros levier pour la silhouette et la force du squat.',
      }),
      EX('j2-fentes', 'Fentes marchées haltères', 'quadris', 2, '10/jambe', 'wr', null, {
        perSide: true,
        rest: 90,
        tip: "Reprises de ton CrossFit, en version chargée. Genou avant dans l'axe du pied, buste droit.",
      }),
      EX('j2-curl', 'Leg curl allongé', 'ischios', 3, '10-15', 'wr', null, {
        rest: 60,
        tip: 'Hanches plaquées au banc. Variante relance : superlent, 4 reps en montant en 10 s.',
      }),
      EX('j-add', 'Adducteurs machine', 'adducteurs', 3, '12-15', 'wr', 30, {
        rest: 60,
        tip: "Amplitude contrôlée, pas d'à-coups en position d'écart maximal.",
      }),
      EX('j2-mollets', 'Mollets assis', 'mollets', 3, '15-20', 'wr', null, {
        rest: 45,
        tip: "Assis, jambes pliées : c'est le soléaire qui travaille. Delavier conseille d'alterner avec les mollets jambes tendues.",
      }),
      WALK('w-sam', 20),
    ],
  },
];
