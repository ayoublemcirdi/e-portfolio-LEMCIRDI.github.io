/*
 * Project data — edit this file to add or update a project.
 *
 * categories: any of "prog" (Programming & Software Engineering),
 *             "ai" (Artificial Intelligence & Data Science),
 *             "math" (Mathematics & Scientific Computing),
 *             "eng" (Engineering Projects).
 * Text fields, tags and tech items take { en, fr } (or a plain string). A value of null renders as a clearly
 * marked "[To complete]" placeholder in the detail view.
 * demo: name of an interactive demo in assets/js/demos.js, or leave it out.
 * github: repository URL, or null while not published.
 */
window.PROJECTS = [
  {
    id: 'tipe',
    demo: 'faraday',
    year: '2026',
    categories: ['eng', 'math'],
    tags: ['MATLAB', { en: 'Optics', fr: 'Optique' }, { en: 'Faraday effect', fr: 'Effet Faraday' }, { en: 'Modelling', fr: 'Modélisation' }],
    title: {
      en: 'Optical-fibre magnetic-field sensor',
      fr: 'Capteur de champ magnétique à fibre optique'
    },
    label: { en: 'TIPE · Physics & MATLAB', fr: 'TIPE · Physique & MATLAB' },
    summary: {
      en: 'Light propagation in optical fibres, the Faraday effect and numerical modelling of a magneto-optical sensor.',
      fr: 'Propagation de la lumière dans les fibres optiques, effet Faraday et modélisation numérique d’un capteur magnéto-optique.'
    },
    context: {
      en: 'TIPE scientific research project (2026), carried out during scientific preparatory classes (CPGE).',
      fr: 'Projet de recherche scientifique TIPE (2026), réalisé en classes préparatoires scientifiques (CPGE).'
    },
    goals: {
      en: 'Research question: how can guided light, despite attenuation, be used to convert a magnetic field into a measurable optical signal through Faraday rotation?',
      fr: 'Problématique : comment utiliser la lumière guidée, malgré l’atténuation, pour transformer un champ magnétique en signal optique mesurable grâce à la rotation de Faraday ?'
    },
    approach: {
      en: [
        ['Optical propagation', 'Studied guided modes, losses in silica fibres and the physics of light polarisation.'],
        ['Magneto-optical sensor', 'Investigated a microstructured fibre with a cobalt ferrite (CoFe₂O₄) nanoparticle coating to enhance Faraday rotation.'],
        ['Numerical modelling', 'Used a Langevin-type model, polarisation coupling, Malus’s law and MATLAB simulation to analyse the sensor response.'],
        ['Interpretation', 'Examined calibration, optical signal measurement and field reconstruction.']
      ],
      fr: [
        ['Propagation optique', 'Étude des modes guidés, des pertes dans la silice et de la polarisation lumineuse.'],
        ['Capteur magnéto-optique', 'Étude d’une fibre microstructurée dotée d’un revêtement contenant des nanoparticules de ferrite de cobalt (CoFe₂O₄) pour renforcer la rotation de Faraday.'],
        ['Modélisation numérique', 'Modèle de type Langevin, couplage de polarisation, loi de Malus et simulations MATLAB.'],
        ['Interprétation', 'Analyse de l’étalonnage, de la mesure du signal optique et de la reconstruction du champ.']
      ]
    },
    tech: ['MATLAB', { en: 'Langevin-type model', fr: 'Modèle de type Langevin' }, { en: 'Malus’s law', fr: 'Loi de Malus' }, { en: 'Polarisation optics', fr: 'Optique de polarisation' }],
    challenges: null,
    results: {
      en: 'Under the model assumptions, the report estimates about 150 cm of bare silica fibre versus 2.8 cm of functionalised fibre to produce a 45° rotation: an approximately 53× reduction in required length. These are simulated values, not experimental prototype measurements.',
      fr: 'Dans les hypothèses du modèle, le rapport estime qu’une rotation de 45° requiert environ 150 cm de fibre de silice nue, contre 2,8 cm de fibre fonctionnalisée, soit un gain d’environ 53 fois. Il s’agit de résultats de simulation, et non de mesures d’un prototype physique.'
    },
    stat: { value: '≈53×', label: { en: 'shorter fibre for a 45° rotation (simulated)', fr: 'plus courte : la fibre nécessaire pour une rotation de 45° (simulé)' } },
    figure: {
      src: 'assets/img/tipe-results.webp',
      fallback: 'assets/img/tipe-results.png',
      width: 908, height: 511,
      alt: { en: 'Simulated calibration curve and required fibre length for silica versus CoFe₂O₄-functionalised fibre', fr: 'Courbe d’étalonnage simulée et longueur de fibre nécessaire : silice contre fibre fonctionnalisée CoFe₂O₄' },
      caption: { en: 'Extract from the 2026 TIPE presentation: simulated magneto-optical sensor response.', fr: 'Extrait de la présentation TIPE 2026 : réponse simulée du capteur magnéto-optique.' }
    },
    documents: [
      { href: 'assets/docs/TIPE_Ayoub_Lemcirdi.pdf', label: { en: 'Full TIPE report (PDF)', fr: 'TIPE complet (PDF)' } }
    ],
    github: null
  },
  {
    id: 'ada',
    demo: 'stack',
    year: '2026',
    categories: ['prog'],
    tags: ['Ada', { en: 'Algorithms', fr: 'Algorithmique' }, { en: 'Stacks', fr: 'Piles' }, { en: 'Testing', fr: 'Tests' }],
    title: {
      en: 'Stack-based syntax checker',
      fr: 'Vérificateur syntaxique à piles'
    },
    label: { en: 'ENSEEIHT · Ada', fr: 'ENSEEIHT · Ada' },
    summary: {
      en: 'A generic-stack algorithm that checks nested delimiters and reports syntax errors, with assertions and test cases.',
      fr: 'Algorithme utilisant une pile générique pour vérifier l’imbrication de délimiteurs et détecter les erreurs, avec assertions et tests.'
    },
    context: {
      en: 'Academic programming project at ENSEEIHT, 2026.',
      fr: 'Projet académique de programmation à l’ENSEEIHT, 2026.'
    },
    goals: {
      en: 'Detect unbalanced parentheses or brackets in an input sequence and locate the error.',
      fr: 'Détecter les parenthèses et crochets mal appariés dans une chaîne et retrouver la position de l’erreur.'
    },
    approach: {
      en: [
        ['Algorithm', 'Use a generic stack and push/pop operations while scanning each character.'],
        ['Testing', 'Use assertions, postconditions and test inputs to validate both correct and incorrect sequences.']
      ],
      fr: [
        ['Algorithme', 'Utiliser une pile générique et les opérations empiler/dépiler lors de la lecture.'],
        ['Tests', 'Employer assertions, postconditions et jeux d’essais valides ou incorrects.']
      ]
    },
    tech: ['Ada', { en: 'Generic packages', fr: 'Paquetages génériques' }, { en: 'Stacks', fr: 'Piles' }, { en: 'Assertions & postconditions', fr: 'Assertions & postconditions' }],
    challenges: null,
    results: {
      en: 'What I learned: modularity, generic packages, algorithmic rigour and debugging.',
      fr: 'Apports : modularité, paquetages génériques, rigueur algorithmique et débogage.'
    },
    github: null
  },
  {
    id: 'matlab',
    demo: 'matrix',
    year: '2026',
    categories: ['math', 'eng'],
    tags: ['MATLAB', { en: 'Modelling', fr: 'Modélisation' }, { en: 'Automatic control', fr: 'Automatique' }],
    title: {
      en: 'Electrical & control-system modelling',
      fr: 'Modélisation de circuits et de systèmes automatiques'
    },
    label: { en: 'ENSEEIHT · MATLAB', fr: 'ENSEEIHT · MATLAB' },
    summary: {
      en: 'Numerical computation, matrix operations, image processing and models of electrical circuits and automatic-control systems.',
      fr: 'Calcul numérique, opérations matricielles, traitement d’images et modélisation de circuits électriques et de systèmes asservis.'
    },
    context: {
      en: 'Engineering coursework and lab sessions at ENSEEIHT, 2026.',
      fr: 'Travaux pratiques d’ingénierie à l’ENSEEIHT, 2026.'
    },
    goals: {
      en: 'Go from numerical computation to the modelling of electrical circuits and automatic-control systems.',
      fr: 'Passer du calcul numérique à la modélisation de circuits électriques et de systèmes automatiques.'
    },
    approach: {
      en: [
        ['Numerical methods', 'Matrices, indexing, random data and computational methods.'],
        ['Image processing', 'Reading and displaying matrix-based images using imread, imagesc and imshow.'],
        ['Electrical circuits', 'Using mathematical models and simulations to study circuit behaviour.'],
        ['Automatic control', 'Studying the dynamics and responses of controlled systems.']
      ],
      fr: [
        ['Méthodes numériques', 'Matrices, indexation, nombres aléatoires et outils de calcul.'],
        ['Traitement d’images', 'Lecture et affichage d’images matricielles avec imread, imagesc et imshow.'],
        ['Circuits électriques', 'Étude de comportements de circuits à l’aide de modèles mathématiques et de simulations.'],
        ['Automatique', 'Étude de la dynamique et des réponses de systèmes commandés.']
      ]
    },
    tech: ['MATLAB', { en: 'Matrix computation', fr: 'Calcul matriciel' }, { en: 'Image processing', fr: 'Traitement d’images' }, { en: 'Control systems', fr: 'Systèmes asservis' }],
    challenges: null,
    results: null,
    resultsHint: {
      en: 'The exact circuit models and simulation screenshots will be added as each lab is documented.',
      fr: 'Les schémas précis et captures de simulation seront ajoutés lorsque chaque TP sera documenté.'
    },
    github: null
  }
];
