/* Fiche de chaque exercice (muscles, matériel, consignes, sources) et variantes quand la machine est prise. */

/* Fiche de chaque exercice du programme : muscles ciblés, matériel (pour arrondir les charges),
   polyarticulaire ou non (pour la chauffe), consignes courtes et sources. Fusionnée sans écraser tes modifications. */
const M = (targets, equip, compound, cues, refs) => ({ targets, equip, compound, cues, refs });

export const EXMETA = {
  'p-incline': M(
    'Haut du grand pectoral, deltoïde antérieur, triceps',
    'smith',
    true,
    [
      'Banc à 20–30°, omoplates serrées et basses',
      'Barre vers le haut de la poitrine, coudes à ~60° du buste',
      'Inspire en descendant, souffle en poussant',
    ],
    ['rodriguez2020', 'delavier3'],
  ),
  'p-xover': M(
    'Haut du grand pectoral',
    'poulie',
    false,
    [
      'Poulie basse, épaule basse et en arrière',
      'Monte en diagonale jusque devant le menton',
      'Tiens 1 à 2 s en contraction',
    ],
    ['delavier2', 'delavier3'],
  ),
  'p-conv': M(
    'Grand pectoral (centre), triceps',
    'machine',
    true,
    [
      'Tourne buste et genoux de 30–45° vers le bras qui pousse',
      'Ramène la main vers le centre en fin de poussée',
      'Omoplate plaquée au dossier',
    ],
    ['delavier3'],
  ),
  'p-dips': M(
    'Bas des pectoraux, triceps, deltoïde antérieur',
    'machine',
    true,
    [
      'Buste penché en avant pour les pecs',
      "Descends jusqu'à ~90° au coude, moins si l'épaule tire",
      'Souffle en remontant',
    ],
    ['delavier2'],
  ),
  'a-crunch': M(
    'Grand droit, obliques',
    'poulie',
    false,
    [
      'À genoux face à la poulie haute, corde tenue de chaque côté de la tête',
      'Enroule le buste, coudes vers les cuisses, hanches fixes',
      'Souffle en descendant, remonte en 2 s',
    ],
    ['pratique'],
  ),
  'e-oiseaum': M(
    'Deltoïde postérieur, trapèzes moyens',
    'machine',
    false,
    ['Poitrine contre le dossier, bras presque tendus', "Ouvre jusqu'à l'alignement des épaules, tiens 1 s", 'Retour contrôlé en 2 s'],
    ['pratique'],
  ),
  'e-lat': M(
    'Deltoïde moyen',
    'poulie',
    false,
    [
      'Buste légèrement penché, coude un peu fléchi',
      "Monte jusqu'à l'horizontale, pas plus haut",
      'Descente contrôlée en 2 s',
    ],
    ['delavier2'],
  ),
  'd-ext': M(
    'Triceps (chefs latéral et médial)',
    'poulie',
    false,
    ['Coudes collés au buste', 'Tends complètement en bas, 1 s de contraction', "Remonte jusqu'à 90° seulement"],
    ['delavierBras'],
  ),
  'j-velo': M(
    'Échauffement général',
    'cardio',
    false,
    ["Monte l'intensité progressivement", '5 minutes suffisent', 'Termine légèrement essoufflé'],
    ['fradkin2010'],
  ),
  'j-squat': M(
    'Quadriceps, fessiers, adducteurs, lombaires',
    'barre',
    true,
    [
      "Pieds largeur d'épaules, pointes un peu ouvertes",
      "Genoux dans l'axe des pieds, dos neutre",
      'Inspire et gaine avant de descendre, souffle en remontant',
    ],
    ['delavier2', 'schoenfeld2016'],
  ),
  'd-sdt': M(
    'Ischio-jambiers, fessiers, lombaires',
    'barre',
    true,
    ['Barre collée aux jambes', "Hanches vers l'arrière, dos neutre", 'Gaine fort, ceinture sur les séries lourdes'],
    ['delavier2'],
  ),
  'j-legext': M(
    'Quadriceps',
    'machine',
    false,
    ['Dos plaqué au dossier', 'Tiens 1 s jambes tendues', 'Descente contrôlée'],
    ['delavier2'],
  ),
  'j-legcurl': M(
    'Ischio-jambiers',
    'machine',
    false,
    ["Genou aligné sur l'axe de la machine", 'Plie complètement, 1 s de contraction', 'Ne décolle pas les hanches'],
    ['delavier2'],
  ),
  'j-mollets': M(
    'Gastrocnémiens (mollets)',
    'machine',
    false,
    ['Jambes tendues', '1 s étiré en bas, 1 s contracté en haut', 'Pas de rebond'],
    ['delavier2'],
  ),
  'j-x100': M(
    'Haut du grand pectoral',
    'poulie',
    false,
    ['Charge très légère', 'Mains qui montent devant le menton', "Enchaîne jusqu'à 100, micro-pauses autorisées"],
    ['delavier2'],
  ),
  'd-tractions': M(
    'Grand dorsal, biceps, rhomboïdes',
    'machine',
    true,
    ['Poitrine sortie, tire les coudes vers les hanches', 'Bloque 2 s en bas', 'Ne relâche pas complètement en haut'],
    ['delavier2'],
  ),
  'd-horizontal': M(
    'Grand dorsal, rhomboïdes, trapèzes moyens',
    'machine',
    true,
    ["Buste droit contre l'appui", 'Poignée contre le ventre 2 s', 'Reviens sans arrondir le dos'],
    ['delavier2'],
  ),
  'd-pullover': M(
    'Grand dorsal, grand rond',
    'poulie',
    false,
    ['Bras quasi tendus', "Descends jusqu'aux cuisses en serrant les dorsaux", 'Remonte lentement'],
    ['delavier2'],
  ),
  'e-oiseau': M(
    'Deltoïde postérieur, trapèzes moyens',
    'poulie',
    false,
    ['Tire la corde vers le visage, coudes hauts', 'Écarte les mains en fin de mouvement', "Pas d'élan du buste"],
    ['delavier3'],
  ),
  'e-y': M(
    'Bas des trapèzes, deltoïdes',
    'halteres',
    false,
    ['Bras en Y à 45°', 'Pouces vers le haut', 'Monte sans hausser les épaules'],
    ['delavier3'],
  ),
  'e-pupitre': M(
    'Biceps, brachial',
    'halteres',
    false,
    [
      'Bras bien plaqué au pupitre',
      'Ne tends pas complètement en bas',
      'Monte en 1 s, descends en 2 s, pense au biceps',
    ],
    ['delavierBras', 'schoenfeld2018focus'],
  ),
  'e-marteau': M(
    'Brachial, brachio-radial, biceps',
    'halteres',
    false,
    ['Prise neutre, pouces vers le haut', 'Coudes fixes', 'Pas de balancier'],
    ['delavierBras'],
  ),
  'v-incl': M(
    'Haut du grand pectoral, deltoïde antérieur',
    'halteres',
    true,
    ['Banc à 30°', 'Haltères qui se rapprochent en haut', "Ne descends pas au-delà d'un étirement confortable"],
    ['rodriguez2020', 'delavier3'],
  ),
  'p-ecartes': M(
    'Grand pectoral',
    'machine',
    false,
    [
      'Coudes légèrement fléchis et fixes',
      'Croise presque les bras, tiens 2 s',
      'Retour contrôlé, sans étirement extrême',
    ],
    ['delavier2'],
  ),
  'v-xover': M(
    'Centre du grand pectoral',
    'poulie',
    false,
    ['Mains qui se croisent devant toi', 'Charge légère', 'Contraction maximale 2 s'],
    ['delavier3'],
  ),
  'p-decline': M(
    'Bas du grand pectoral, triceps',
    'halteres',
    true,
    ['Omoplates serrées', 'Descends sous contrôle vers le bas des pecs', 'Souffle en poussant'],
    ['delavier2'],
  ),
  'e-smith': M(
    'Deltoïdes antérieur et moyen, triceps',
    'smith',
    true,
    ["Barre devant le visage, jusqu'au menton", 'Gaine les abdos, pas de cambrure', 'Souffle en poussant'],
    ['delavierBlessures', 'delavier2'],
  ),
  'e-front': M(
    'Deltoïde antérieur',
    'poulie',
    false,
    ['Bras quasi tendu', "Monte jusqu'aux yeux", "Pas d'élan"],
    ['delavier2'],
  ),
  'd-overhead': M(
    'Triceps (long chef)',
    'poulie',
    false,
    ["Dos à la poulie, coudes vers l'avant", 'Étire bien en bas', 'Tends complètement en haut'],
    ['delavierBras'],
  ),
  'e-curlm': M(
    'Biceps',
    'machine',
    false,
    ["Coudes alignés avec l'axe de la machine", 'Tension continue', 'Descente en 2 s'],
    ['delavierBras'],
  ),
  'e-poignet': M(
    'Fléchisseurs des avant-bras',
    'barre',
    false,
    ['Avant-bras posés sur les cuisses', 'Amplitude complète', 'Séries longues'],
    ['delavierBras'],
  ),
  'e-extpoignet': M(
    'Extenseurs des avant-bras',
    'barre',
    false,
    ['Prise en pronation', 'Charge légère', 'Mouvement lent'],
    ['delavierBras'],
  ),
  'j2-presse': M(
    'Quadriceps, fessiers',
    'machine',
    true,
    [
      "Pieds largeur d'épaules au milieu du plateau",
      'Descends vers 90°, bas du dos collé',
      'Ne verrouille pas les genoux',
    ],
    ['delavier2'],
  ),
  'j2-hip': M(
    'Grand fessier, ischio-jambiers',
    'machine',
    true,
    ['Haut du dos sur le banc, menton rentré', 'Pousse par les talons', 'Tiens 1 s en haut, bassin basculé'],
    ['pratique'],
  ),
  'j2-fentes': M(
    'Quadriceps, fessiers',
    'halteres',
    true,
    ['Grand pas, buste droit', 'Genou arrière qui frôle le sol', 'Pousse sur le talon avant'],
    ['delavier2'],
  ),
  'j2-curl': M(
    'Ischio-jambiers',
    'machine',
    false,
    ['Hanches plaquées au banc', 'Plie complètement', 'Descente en 2 s'],
    ['delavier2'],
  ),
  'j-add': M(
    'Adducteurs',
    'machine',
    false,
    ['Dos plaqué', 'Ferme lentement', "Pas d'à-coup en écart maximal"],
    ['pratique'],
  ),
  'j2-mollets': M(
    'Soléaire',
    'machine',
    false,
    ['Assis, genoux à 90°', '1 s étiré, 1 s contracté', 'Séries longues'],
    ['delavier2'],
  ),
};

/* Variantes par exercice : [nom, matériel, polyarticulaire]. Servent à remplacer un exercice si la machine est prise
   et à la rotation proposée à chaque nouveau cycle. Chaque variante garde son propre historique et son propre PR. */
export const EXALT = {
  'e-oiseaum': [
    ['Oiseau haltères buste penché', 'halteres', false],
    ['Oiseau à la poulie', 'poulie', false],
  ],
  'a-crunch': [['Crunch machine', 'machine', false]],
  'p-incline': [
    ['Développé incliné haltères (30°)', 'halteres', true],
    ['Développé incliné machine', 'machine', true],
  ],
  'p-xover': [
    ['Écartés inclinés haltères (haut des pecs)', 'halteres', false],
    ['Vis-à-vis bas → haut à deux bras', 'poulie', false],
  ],
  'p-conv': [
    ['Développé machine assis (type Hammer)', 'machine', true],
    ['Développé couché haltères prise neutre', 'halteres', true],
  ],
  'p-dips': [
    ['Développé décliné machine', 'machine', true],
    ['Dips assistés buste penché', 'machine', true],
  ],
  'e-lat': [
    ['Élévations latérales haltères', 'halteres', false],
    ['Élévations latérales machine', 'machine', false],
  ],
  'd-ext': [
    ['Extensions triceps corde à la poulie', 'poulie', false],
    ['Barre au front (EZ)', 'barre', false],
  ],
  'j-squat': [
    ['Hack squat', 'machine', true],
    ['Squat au Smith', 'smith', true],
  ],
  'd-sdt': [
    ['Soulevé de terre roumain haltères', 'halteres', true],
    ['Soulevé de terre jambes tendues au Smith', 'smith', true],
  ],
  'j-legext': [
    ['Fentes bulgares haltères', 'halteres', true],
    ['Presse à cuisses pieds bas', 'machine', true],
  ],
  'j-legcurl': [
    ['Leg curl allongé', 'machine', false],
    ['Leg curl debout unilatéral', 'machine', false],
  ],
  'j-mollets': [
    ['Mollets à la presse', 'machine', false],
    ['Mollets debout au Smith', 'smith', false],
  ],
  'd-tractions': [
    ['Tractions à la barre (lestées)', 'barre', true],
    ['Tirage vertical prise serrée', 'machine', true],
  ],
  'd-horizontal': [
    ['Rowing haltère un bras', 'halteres', true],
    ['Rowing poulie basse', 'poulie', true],
  ],
  'd-pullover': [
    ['Pull-over haltère allongé', 'halteres', false],
    ['Tirage bras tendus à la corde', 'poulie', false],
  ],
  'e-oiseau': [
    ['Oiseau haltères buste penché', 'halteres', false],
    ['Reverse pec deck', 'machine', false],
  ],
  'e-y': [
    ['Élévation en Y à la poulie', 'poulie', false],
    ['Face pull à la corde', 'poulie', false],
  ],
  'e-pupitre': [
    ['Curl pupitre machine', 'machine', false],
    ['Curl incliné haltères', 'halteres', false],
  ],
  'e-marteau': [
    ['Curl marteau corde à la poulie', 'poulie', false],
    ['Curl inversé barre EZ', 'barre', false],
  ],
  'v-incl': [
    ['Développé incliné au Smith', 'smith', true],
    ['Développé incliné machine', 'machine', true],
  ],
  'p-ecartes': [
    ['Écartés haltères', 'halteres', false],
    ['Vis-à-vis poulies à mi-hauteur', 'poulie', false],
  ],
  'v-xover': [
    ['Pec deck prise serrée', 'machine', false],
    ['Écartés haltères, fin de mouvement serrée', 'halteres', false],
  ],
  'p-decline': [
    ['Développé décliné machine', 'machine', true],
    ['Dips buste penché', 'machine', true],
  ],
  'e-smith': [
    ['Développé militaire haltères assis', 'halteres', true],
    ['Développé épaules machine', 'machine', true],
  ],
  'd-overhead': [
    ['Extension triceps haltère derrière la tête', 'halteres', false],
    ['Barre au front (EZ)', 'barre', false],
  ],
  'e-curlm': [
    ['Curl barre EZ', 'barre', false],
    ['Curl à la poulie basse', 'poulie', false],
  ],
  'e-poignet': [['Curl poignet haltères', 'halteres', false]],
  'e-extpoignet': [['Extension poignet haltères', 'halteres', false]],
  'j2-presse': [
    ['Hack squat', 'machine', true],
    ['Squat au Smith', 'smith', true],
  ],
  'j2-hip': [
    ['Pont fessier lesté au sol', 'barre', true],
    ['Kickback fessier à la poulie', 'poulie', false],
  ],
  'j2-fentes': [
    ['Fentes au Smith', 'smith', true],
    ['Fentes bulgares haltères', 'halteres', true],
  ],
  'j2-curl': [
    ['Leg curl assis', 'machine', false],
    ['Leg curl debout unilatéral', 'machine', false],
  ],
  'j-add': [['Adducteurs à la poulie', 'poulie', false]],
  'j2-mollets': [['Mollets debout machine', 'machine', false]],
};
