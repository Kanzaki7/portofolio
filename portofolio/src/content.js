/* Tout le contenu du site est ici, en français et en anglais.
   Pour le placer sur une planète : une entrée dans PLACES (game/createGame.js) et un modèle dans monde.glb. */

/** Étapes du parcours, de la plus récente à la plus ancienne. */
export const units = [
  { id: 'perso', color: '#ff7a5c', name: { fr: 'Projets personnels', en: 'Personal projects' }, dates: '2026' },
  { id: 'bbp', color: '#ffcf33', name: { fr: 'Brussels Beer Project', en: 'Brussels Beer Project' }, dates: '2025–26' },
  { id: 'tweetz', color: '#5fdc9a', name: { fr: 'Tweetz', en: 'Tweetz' }, dates: '2024–25' },
  { id: 'demain', color: '#ff9d42', name: { fr: 'Demain Sélection', en: 'Demain Sélection' }, dates: '2024' },
  { id: 'molengeek', color: '#ff8fbf', name: { fr: 'Formation MolenGeek', en: 'MolenGeek training' }, dates: '2023–24' },
  { id: 'essais', color: '#7fe0ff', name: { fr: 'Premiers essais', en: 'First tries' }, dates: '2024' },
  { id: 'cpas', color: '#9db0ff', name: { fr: 'CPAS de Jette', en: 'CPAS de Jette' }, dates: '2020–23' },
  { id: 'base', color: '#b9e832', name: { fr: 'Emrah', en: 'Emrah' }, dates: '' },
]

const github = 'https://github.com/Kanzaki7'
export const profile = { github, linkedin: 'https://www.linkedin.com/in/emrah-oztek-83475b2a9' }

/** Du plus récent au plus ancien. */
export const sites = [
  {
    id: 'leyline', unit: 'perso',
    name: 'Leyline',
    media: { video: 'leyline.mp4', poster: 'leyline.webp' },
    stack: ['Next.js', 'React', 'TypeScript', 'Supabase', 'Vercel'],
    links: { site: 'https://www.leylinemaps.com' },
    fr: {
      kind: 'Projet personnel', dates: 'Depuis avril 2026',
      intro: 'Un éditeur en ligne de cartes de relations. On ajoute des personnages, des artistes ou des idées, on indique ce qui les relie, et Leyline dessine la carte.',
      points: [
        'Conception, développement et mise en ligne de l’application',
        'Trois styles de carte : Dossier, Atlas et Affiche',
        'Une galerie de cartes prêtes à explorer, à reprendre et à compléter',
        'Export en image ou en vidéo, site en français et en anglais',
      ],
    },
    en: {
      kind: 'Personal project', dates: 'Since April 2026',
      intro: 'An online relationship map maker. Add characters, artists or ideas, say what connects them, and Leyline draws the map.',
      points: [
        'Designed, built and launched the web app',
        'Three map styles: Dossier, Atlas and Poster',
        'A gallery of ready-made maps to explore, reuse and complete',
        'Image and video export, site in French and English',
      ],
    },
  },
  {
    id: 'fpl', unit: 'perso',
    name: 'FPL Optimizer',
    media: { poster: 'fpl.webp' },
    stack: ['Python', 'SQL', 'SQLite', 'pandas', 'Next.js', 'GitHub Actions'],
    links: { site: 'https://fpl-optimizer-beta.vercel.app', code: `${github}/fpl-optimizer` },
    fr: {
      kind: 'Projet personnel', dates: 'Depuis août 2026',
      intro: 'Fantasy Premier League est un jeu où l’on compose une équipe de football avec un budget limité. Cet outil calcule la meilleure équipe possible à partir des données officielles.',
      points: [
        'Collecte automatique des données chaque matin',
        'Indicateurs calculés en SQL, puis estimation des points de chaque joueur',
        'Choix de l’équipe par optimisation linéaire, directement dans le navigateur',
        'Test sur la saison 2025-26, jamais vue pendant le réglage : 2 527 points, contre 2 305 pour l’équipe des joueurs les plus choisis',
      ],
    },
    en: {
      kind: 'Personal project', dates: 'Since August 2026',
      intro: 'Fantasy Premier League is a game where you build a football team on a limited budget. This tool works out the best possible team from the official data.',
      points: [
        'Data collected automatically every morning',
        'Indicators computed in SQL, then a points estimate for each player',
        'Team picked by linear optimisation, right in the browser',
        'Tested on the 2025-26 season, never seen during tuning: 2,527 points, against 2,305 for the team of most-picked players',
      ],
    },
  },
  {
    id: 'bbp', unit: 'bbp',
    name: 'Brussels Beer Project',
    stack: ['Shopify', 'Liquid', 'Python', 'Shopify Admin API', 'Shopify Flow', 'Brevo'],
    links: { company: 'https://beerproject.be' },
    fr: {
      kind: 'Gestionnaire e-commerce (stage)', dates: 'Août 2025 – mars 2026',
      intro: 'La boutique en ligne d’une brasserie bruxelloise : les pages, les produits, les campagnes, et les outils qui font gagner du temps à l’équipe.',
      points: [
        'Sections, blocs et modèles de page pour le thème Shopify (Online Store 2.0)',
        'Refonte de la page de réservation des visites et des expériences',
        'Export mensuel des ventes vers Business Central, en Python avec l’API Shopify',
        'Automatisations Shopify Flow, segmentation des clients et newsletters Brevo',
        'Boutique multilingue : relecture et intégration des traductions',
      ],
    },
    en: {
      kind: 'E-commerce Manager (internship)', dates: 'August 2025 – March 2026',
      intro: 'The webshop of a Brussels brewery: its pages, products and campaigns, and the tools that save the team time.',
      points: [
        'Theme sections, blocks and JSON templates for Shopify (Online Store 2.0)',
        'Reworked the booking page for brewery tours and experiences',
        'Monthly sales export to Business Central, in Python with the Shopify API',
        'Shopify Flow automations, customer segments and Brevo newsletters',
        'Multilingual store: reviewed and integrated the translations',
      ],
    },
  },
  {
    id: 'tweetz', unit: 'tweetz',
    name: 'Tweetz',
    stack: ['React', 'TypeScript', 'Figma', 'Git'],
    links: { company: 'https://www.tweetz.com' },
    fr: {
      kind: 'Développeur front-end (stage)', dates: 'Décembre 2024 – avril 2025',
      intro: 'Des interfaces pour une plateforme destinée aux créateurs de contenu, de la maquette à l’écran.',
      points: [
        'Interfaces web en React et TypeScript, dont un générateur de liens',
        'Prototypes Figma pour de nouvelles fonctionnalités',
        'Simplification du code existant et signalement de bugs',
      ],
    },
    en: {
      kind: 'Front-End Developer (internship)', dates: 'December 2024 – April 2025',
      intro: 'Interfaces for a platform aimed at content creators, from mockup to screen.',
      points: [
        'Web interfaces in React and TypeScript, including a link generator',
        'Figma prototypes for new features',
        'Simplified existing code and reported bugs',
      ],
    },
  },
  {
    id: 'demain', unit: 'demain',
    name: 'Demain Sélection',
    stack: ['Shopify', 'Liquid', 'JavaScript', 'Python', 'Figma', 'Brevo'],
    links: { company: 'https://demainselection.com' },
    fr: {
      kind: 'Développeur Shopify (stage)', dates: 'Août – novembre 2024',
      intro: 'Une boutique de vêtements de seconde main pour enfants, en ligne et à Bruxelles.',
      points: [
        'Refonte de la page d’accueil et des pages produit d’après des maquettes Figma',
        'Outils Python pour convertir les fichiers produits et calculer prix et quantités',
        'Campagnes e-mail automatisées avec Brevo',
        'Guides d’utilisation pour que l’équipe puisse continuer sans moi',
      ],
    },
    en: {
      kind: 'Shopify Developer (internship)', dates: 'August – November 2024',
      intro: 'A second-hand children’s clothing shop, online and in Brussels.',
      points: [
        'Redesigned the homepage and product pages from Figma designs',
        'Python tools to convert product files and work out prices and quantities',
        'Automated email campaigns with Brevo',
        'User guides so the team could carry on without me',
      ],
    },
  },
  {
    id: 'molengeek', unit: 'molengeek',
    name: 'MolenGeek',
    stack: ['HTML', 'CSS / Sass', 'JavaScript', 'React', 'Next.js', 'Python', 'Django', 'MySQL'],
    links: { site: 'https://molengeek.com' },
    fr: {
      kind: 'Formation de développeur web full-stack', dates: 'Octobre 2023 – juin 2024',
      intro: 'La formation qui m’a fait passer de l’administratif au code. One Crew et Memoria de los Muertos datent de cette période.',
      points: [
        'Front-end : JavaScript, puis React, Redux et Next.js',
        'Back-end : Python, Django et bases de données MySQL',
      ],
    },
    en: {
      kind: 'Full-stack web developer training', dates: 'October 2023 – June 2024',
      intro: 'The training that took me from office work to code. One Crew and Memoria de los Muertos date from this period.',
      points: [
        'Front end: JavaScript, then React, Redux and Next.js',
        'Back end: Python, Django and MySQL databases',
      ],
    },
  },
  {
    id: 'onecrew', unit: 'essais',
    name: 'One Crew',
    media: { video: 'onecrew.mp4', poster: 'onecrew.webp' },
    stack: ['Next.js', 'React', 'Redux Toolkit', 'WebGL'],
    links: { site: 'https://one-crew.vercel.app', code: `${github}/projet_next_emrah_oztek` },
    fr: {
      kind: 'Projet de formation', dates: '2024, refait en 2026',
      intro: 'On arrache les avis de recherche des pirates de One Piece pour former son équipage, puis on prend la mer.',
      points: ['141 affiches qui s’arrachent au clic, avec recherche et filtres', 'Carte marine animée que le navire traverse pendant les missions', 'Mon premier projet Next.js, appris seul, entièrement refait en 2026'],
    },
    en: {
      kind: 'Training project', dates: '2024, rebuilt in 2026',
      intro: 'Tear down the wanted posters of One Piece pirates to build a crew, then set sail.',
      points: ['141 posters that tear off when clicked, with search and filters', 'Animated sea chart the ship crosses during missions', 'My first Next.js project, self-taught, fully rebuilt in 2026'],
    },
  },
  {
    id: 'memoria', unit: 'essais',
    name: 'Memoria de los Muertos',
    media: { video: 'memoria.mp4', poster: 'memoria.webp' },
    stack: ['JavaScript', 'WebGL', 'Vite'],
    links: { site: 'https://memorydelosmuertos.netlify.app', code: `${github}/Memory_emrah_oztek` },
    fr: {
      kind: 'Projet de formation', dates: '2024, refait en 2026',
      intro: 'Un jeu de mémoire à la lueur des bougies, dans l’univers du Jour des morts mexicain : chaque paire trouvée sort un tableau du noir.',
      points: ['Onze tableaux à rallumer, trois niveaux, sur ordinateur et téléphone', 'Lumière, flammes et fumée calculées en direct par la carte graphique', 'Écrit en JavaScript, sans framework, et refait en 2026'],
    },
    en: {
      kind: 'Training project', dates: '2024, rebuilt in 2026',
      intro: 'A candlelit memory game set in Mexico’s Day of the Dead: every pair you find brings a painting out of the dark.',
      points: ['Eleven paintings to light up, three levels, on desktop and phone', 'Light, flames and smoke rendered live on the graphics card', 'Written in JavaScript, with no framework, and rebuilt in 2026'],
    },
  },
  {
    id: 'cpas', unit: 'cpas',
    name: 'CPAS de Jette',
    stack: [],
    links: {},
    fr: {
      kind: 'Assistant administratif', dates: '2020 – 2023',
      intro: 'Près de trois ans au centre public d’action sociale de Jette, avant de me former au développement.',
      points: ['Encodage et vérification des dossiers dans le logiciel de gestion', 'Traitement des factures médicales selon la réglementation INAMI'],
    },
    en: {
      kind: 'Administrative Assistant', dates: '2020 – 2023',
      intro: 'Nearly three years at the public social welfare centre in Jette, before training as a developer.',
      points: ['Entered and checked case files in the management software', 'Processed medical invoices under Belgian health insurance (INAMI) rules'],
    },
  },
  {
    id: 'about', unit: 'base',
    name: { fr: 'À propos', en: 'About me' },
    stack: ['Shopify / Liquid', 'JavaScript', 'TypeScript', 'React', 'Next.js', 'Python', 'SQL', 'Supabase', 'Figma', 'Brevo', 'Git'],
    links: { github, linkedin: profile.linkedin },
    fr: {
      kind: 'Emrah Oztek', dates: 'Bruxelles',
      intro: 'Je suis développeur web. Je construis des boutiques Shopify, des applications React et des outils Python qui suppriment les tâches répétitives.',
      text: 'Avant le code, j’ai étudié l’information et la communication, puis la sociologie et l’anthropologie à l’ULB, et travaillé près de trois ans dans l’administration. En dehors du travail, je vais voir la dernière Palme d’or au cinéma et j’analyse le jeu de Barcelone et de Chelsea.',
      points: [],
      languages: 'Français (langue maternelle), anglais (C1), roumain (C1), néerlandais (A2), espagnol (A1)',
    },
    en: {
      kind: 'Emrah Oztek', dates: 'Brussels',
      intro: 'I’m a web developer. I build Shopify stores, React apps and Python tools that remove repetitive work.',
      text: 'Before code, I studied information and communication, then sociology and anthropology at ULB, and spent nearly three years in public administration. Outside work, I go and see the latest Palme d’Or at the cinema and study how Barcelona and Chelsea play.',
      points: [],
      languages: 'French (native), English (C1), Romanian (C1), Dutch (A2), Spanish (A1)',
    },
  },
  {
    id: 'contact', unit: 'base',
    name: { fr: 'Contact', en: 'Contact' },
    stack: [],
    links: {},
    fr: { kind: 'Écrivez-moi', dates: '', intro: 'Un poste, une mission ou une question : laissez-moi un message, je vous répondrai par e-mail.', points: [] },
    en: { kind: 'Write to me', dates: '', intro: 'A job, a project or a question: leave me a message and I’ll reply by email.', points: [] },
  },
]

export const ui = {
  fr: {
    title: 'Emrah Oztek, développeur web à Bruxelles',
    role: 'Développeur web à Bruxelles. Shopify, React et Python.',
    menu: 'Tous les projets', menuNote: 'Pressé ? Choisissez une étape, on vous y dépose.',
    close: 'Fermer', previous: 'Précédent', next: 'Suivant',
    site: 'Voir le site', code: 'Voir le code', company: 'Site de l’entreprise', github: 'GitHub', linkedin: 'LinkedIn',
    tools: 'Outils', languages: 'Langues', soundOn: 'Activer la musique', soundOff: 'Couper la musique',
    motionOn: 'Activer les grands mouvements', motionOff: 'Calmer les grands mouvements',
    switchLang: 'English', switchCode: 'EN', contact: 'Me contacter', demo: 'Démonstration de',
    game: 'Planète en 3D à explorer. Flèches pour marcher, Espace pour sauter, E pour regarder. Tous les projets sont aussi dans le menu.',
    loading: 'Le touriste cherche ses claquettes…', noWebgl: 'La planète ne peut pas s’afficher sur cet appareil. Tous les projets restent accessibles depuis le menu.',
    move: 'marcher', jump: 'sauter', turn: 'tourner la vue', drag: 'glisser', touchMove: 'À gauche, glissez pour marcher. À droite, pour regarder autour.',
    explore: 'Descendre explorer', overview: 'Vue d’ensemble', orbit: 'Choisissez un monument, ou faites tourner la planète',
    look: 'Regarder', cabin: 'Entrer chez moi', board: 'Piloter l’OVNI', socks: 'Chaussettes retrouvées',
    worlds: { home: 'Planète Boulot', moon: 'Lune des projets perso', first: 'Premiers essais' },
    toast: {
      home: 'Planète Boulot. Suivez le chemin : il commence dans les classeurs et finit à la brasserie.',
      moon: 'Lune des projets perso. La gravité y est facultative, les week-ends aussi.',
      first: 'Premiers essais. Un bateau sans mer et un crâne ravi de vous voir.',
      fly: 'Ne touchez à rien : le pilote automatique connaît la route. Pour changer de cap, prenez les flèches.',
      sock: 'Une chaussette d’astronaute. Encore tiède.',
      socks: 'Cinq chaussettes. L’astronaute n’en a perdu qu’une. On ne posera pas de questions.',
    },
    astronaut: ['C’est par où, la Terre ?', 'Tout est sous contrôle.', 'Vous n’auriez pas vu une chaussette ?', 'Je fais juste un petit tour.', 'Bruxelles, vous m’entendez ?', 'J’avais dit deux minutes.', 'C’est normal que ça tourne ?'],
    form: { name: 'Nom', email: 'E-mail', message: 'Message', send: 'Envoyer le message', sending: 'Envoi…', sent: 'Message envoyé. Merci, je vous réponds bientôt.', error: 'Le message n’est pas parti. Réessayez, ou écrivez-moi sur', subject: 'Message depuis le portfolio' },
  },
  en: {
    title: 'Emrah Oztek, web developer in Brussels',
    role: 'Web developer in Brussels. Shopify, React and Python.',
    menu: 'All projects', menuNote: 'In a hurry? Pick a stop and we’ll drop you there.',
    close: 'Close', previous: 'Previous', next: 'Next',
    site: 'Visit the site', code: 'View the code', company: 'Company website', github: 'GitHub', linkedin: 'LinkedIn',
    tools: 'Tools', languages: 'Languages', soundOn: 'Turn music on', soundOff: 'Turn music off',
    motionOn: 'Turn big movements on', motionOff: 'Tone big movements down',
    switchLang: 'Français', switchCode: 'FR', contact: 'Contact me', demo: 'Demo of',
    game: '3D planet to explore. Arrow keys to walk, Space to jump, E to look. Every project is also in the menu.',
    loading: 'The tourist is looking for their sandals…', noWebgl: 'The planet can’t be displayed on this device. Every project is still available from the menu.',
    move: 'walk', jump: 'jump', turn: 'look around', drag: 'drag', touchMove: 'Drag on the left to walk, on the right to look around.',
    explore: 'Go down and explore', overview: 'Overview', orbit: 'Pick a monument, or spin the planet',
    look: 'Look at', cabin: 'Step into my place', board: 'Fly the UFO', socks: 'Socks found',
    worlds: { home: 'Planet Work', moon: 'Side Project Moon', first: 'First Tries' },
    toast: {
      home: 'Planet Work. Follow the path: it starts among the filing cabinets and ends at the brewery.',
      moon: 'Side Project Moon. Gravity is optional here, and so are weekends.',
      first: 'First tries. A ship with no sea and a skull delighted to see you.',
      fly: 'Hands off: the autopilot knows the way. To change course, grab the arrow keys.',
      sock: 'An astronaut’s sock. Still warm.',
      socks: 'Five socks. The astronaut only lost one. Let’s not ask.',
    },
    astronaut: ['Which way is Earth?', 'Everything is under control.', 'Have you seen a sock?', 'Just going for a stroll.', 'Brussels, do you copy?', 'I said two minutes.', 'Is it supposed to spin?'],
    form: { name: 'Name', email: 'Email', message: 'Message', send: 'Send message', sending: 'Sending…', sent: 'Message sent. Thank you, I’ll reply soon.', error: 'The message wasn’t sent. Try again, or write to me on', subject: 'Message from the portfolio' },
  },
}

export const nameOf = (site, lang) => (typeof site.name === 'string' ? site.name : site.name[lang])
