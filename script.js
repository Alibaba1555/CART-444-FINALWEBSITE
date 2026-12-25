const cursor = document.getElementById('cursor');
const ring   = document.getElementById('cursor-ring');
let mx = 0, my = 0, rx = 0, ry = 0;

// The parent cursor must not remain painted over an embedded project.
let portfolioCursorVisible = false;
function hidePortfolioCursor() {
  portfolioCursorVisible = false;
  cursor.style.visibility = 'hidden';
  ring.style.visibility = 'hidden';
}
hidePortfolioCursor();
document.addEventListener('mousemove', e => {
  if (e.target instanceof HTMLIFrameElement) {
    hidePortfolioCursor();
    return;
  }
  mx = e.clientX;
  my = e.clientY;
  if (!portfolioCursorVisible) {
    rx = mx;
    ry = my;
    ring.style.left = rx + 'px';
    ring.style.top = ry + 'px';
  }
  cursor.style.left = mx + 'px';
  cursor.style.top = my + 'px';
  cursor.style.visibility = 'visible';
  ring.style.visibility = 'visible';
  portfolioCursorVisible = true;
});
function hideCursorOver(frame) {
  frame.addEventListener('pointerenter', hidePortfolioCursor);
  frame.addEventListener('mouseenter', hidePortfolioCursor);
  // Also cover a preview that loads directly underneath a stationary pointer.
  frame.addEventListener('load', () => {
    if (document.elementFromPoint(mx, my) === frame) hidePortfolioCursor();
  });
}
document.querySelectorAll('iframe').forEach(hideCursorOver);
document.documentElement.addEventListener('mouseleave', hidePortfolioCursor);
window.addEventListener('blur', hidePortfolioCursor);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) hidePortfolioCursor();
});

(function rafCursor() {
  rx += (mx - rx) * .11;
  ry += (my - ry) * .11;
  ring.style.left = rx + 'px';
  ring.style.top = ry + 'px';
  requestAnimationFrame(rafCursor);
})();

// ── How things move ──────────────────────────────────────────
// Everything travels like film through a viewer: what arrives and what leaves
// go the same way at the same time, on the same curve. Nothing fades or pops.
const RISE = 'cubic-bezier(.16,.84,.28,1)';     // coming to rest on a page that opens
const FILM = 'cubic-bezier(.62,.02,.16,1)';     // one thing taking the place of another (--film in the stylesheet)
const SINK = 'cubic-bezier(.4,.1,.7,.4)';       // leaving a page that closes
const calm = window.matchMedia('(prefers-reduced-motion: reduce)');

const onFilm = part => part.getAnimations().filter(a => a.id === 'film');
// Brings the parts of a page up from below the screen, the top one first.
function rise(parts, wait = 0) {
  if (calm.matches) return [];
  const far = window.innerHeight, letScroll = holdScroll(parts[0]);
  parts.forEach(part => onFilm(part).forEach(a => a.cancel()));
  const moves = parts.filter(part => part.getBoundingClientRect().top < far)      // the rest is further down the page
    .map((part, i) => part.animate([{translate: `0 ${far}px`}, {translate: '0 0'}],
      {id: 'film', duration: 1400, delay: wait + i * 70, easing: RISE, fill: 'backwards'}));
  Promise.allSettled(moves.map(a => a.finished)).then(letScroll);
  return moves;
}
// Lets them sink back below it, the lowest one first.
function sink(parts) {
  if (calm.matches) return Promise.resolve();
  const far = window.innerHeight, letScroll = holdScroll(parts[0]), seen = [];
  parts.forEach(part => {
    const {top, bottom} = part.getBoundingClientRect();
    if (top < far && bottom > 0) seen.unshift(part);
    else onFilm(part).forEach(a => a.pause());         // on its way up, but not in sight yet: it stays there
  });
  const moves = seen.map((part, i) => part.animate([{}, {translate: `0 ${far}px`}],
    {id: 'film', duration: 520, delay: i * Math.min(30, 120 / seen.length), easing: SINK, fill: 'forwards'}));
  return Promise.allSettled(moves.map(a => a.finished)).then(letScroll);
}
// A page that fits the screen must not offer to scroll to the parts below it.
function holdScroll(part) {
  const page = part.closest('.panel-content, .contact-content');
  if (!page || page.scrollHeight > page.clientHeight) return () => {};
  page.style.overflowY = 'hidden';
  return () => { page.style.overflowY = ''; };
}
// Closes a page that stands on the coloured tide: its parts sink, then it is put away.
function leavePage(page, parts) {
  page.classList.add('is-leaving');
  page.classList.remove('active');
  sink(parts).then(() => {
    page.classList.remove('is-leaving');
    parts.forEach(part => onFilm(part).forEach(a => a.cancel()));
  });
}
// A line of text belongs to its picture: it changes, or travels, with it.
// `settled` runs while the page has the size it will have at the end.
function changeLine(box, text, far = 0, timing = {}, settled = () => {}) {
  const old = box.lastElementChild, line = document.createElement('span'), before = box.offsetHeight;
  line.textContent = text;
  if (!far || !old) { box.replaceChildren(line); settled(); return []; }
  old.classList.add('is-leaving');
  old.setAttribute('aria-hidden', 'true');
  box.append(line);
  const after = box.offsetHeight;
  settled();
  const moves = [
    line.animate([{translate: far + 'px 0'}, {translate: '0 0'}], timing),
    old.animate([{translate: '0 0'}, {translate: -far + 'px 0'}], timing)
  ];
  if (after !== before) moves.push(box.animate([{height: before + 'px'}, {height: after + 'px'}], timing));
  return moves;
}

const PROJECT_DATA = {
  accessibleweather: {
    summary: "A talking weather station, controlled from the phone.",
    tag: 'Accessible Interaction Design · 2026 · Work in Progress',
    noGithub: false,
    github: 'https://sherwinduran.github.io/dcart484-weatherStation/software.html',
    githubLabel: 'Team website · Software page ↗',
    manualGallery: true,
    posters: {'images/weather-phone-control.mp4': 'images/weather-phone-control-poster.jpg'},
    gallery: ['images/weather-phone-control.mp4', 'images/weather-final.jpg', 'images/weather-phone-page.jpg', 'images/weather-forecast-page.jpg', 'images/weather-online.jpg', 'images/weather-forecast.jpg', 'images/weather-forecast-2.jpg', 'images/weather-inside.jpg', 'images/weather-build.jpg', 'images/weather-soldering.jpg'],
    captions: [
      'Final demo — pressing a reading on the phone makes the station say it aloud through its own speaker. Sound on.',
      'The finished station: Raspberry Pi, BME680 sensor, speaker, four buttons and two knobs in a weatherproof box.',
      'The phone page in high contrast: buttons that make the station speak, and the station voice settings, all named for TalkBack. Shown in English translation; Jérôme’s page is in French.',
      'The forecast on the phone page in online mode: the next 12 hours and three days. English translation, replaying Montréal airport data and the public forecasts for December 9, 2026.',
      'The optional online mode: choosing a Wi-Fi from the list (left), and switched on after a nightly update (right). English translation, demo data.',
      'One of the AI’s most accurate forecasts out of 152 (version 4, October 13, 2026): 0.68 °C average error over 12 hours, and rain correctly expected. The average over all 152 is 1.35 °C, against 2.23 °C for the original formula.',
      'Another strong example (October 8, 2026): the AI followed a swing of almost 14 °C over three days with an average error of 1.23 °C, against 5.66 °C for the formula. The three-day average over all 152 forecasts is 2.93 °C.',
      'Inside the station: the Pi with its speaker board, wiring, and the control board.',
      'Planning the control board layout before soldering.',
      'Soldering the boards in the lab.'
    ],
    process: `We designed the station with Jérôme, who has been blind since birth and listens to his screen reader at about three times normal speed. Early feedback replaced a joystick and menu with four direct buttons, and removed tactile stickers he did not need.<br><br>I built the software between the sensor and his phone: a Flask server on the Pi that records a reading every five minutes, a French phone page designed for TalkBack, and a local link that lets the phone make the station speak. When our final review showed the physical buttons were too fragile, the phone became the station’s controller.<br><br>With no budget for wind or rain sensors, I replaced my first formula forecast with a machine learning model trained on decades of historical weather observations. It is built to run offline on the Pi, and by version 4 it had cut the 12-hour temperature error by about 39% (2.23 °C to 1.35 °C) in historical tests. Version 5 forecasts from the first reading after switching on, where version 4 waited 72 hours, and keeps going after a power cut.<br><br>One sensor in one place cannot see weather arriving from elsewhere, so with Jérôme’s agreement I added an optional online mode. At night the station leaves its own hotspot for a few minutes, downloads finished forecasts from four public weather services through the home Wi-Fi, and comes back. Those services provide most of the accuracy for later days; my part is a correction trained on their past errors in Montréal, then an adjustment with the station’s own readings. In tests on a year of airport data, the next-day error fell from 2.98 °C to 1.25 °C. If the download fails or gets too old, the station returns to the offline model, and the page always says which mode is in use.<br><br>In December 2026 the online mode ran on the real station for the first time. The download worked, but the station was indoors, and its warm reading pushed the next day’s forecast high to 18.9 °C. I added a check that leaves out a reading too far from the public forecast. Recalculated with this check from archived forecasts, the high was 14.6 °C, the same as the warmest hourly reading at Montréal’s airport that day.`,
    reflection: `Designing for one person changed how I check my work. A symbol that looks clear can be read badly, and a speech rate that felt comfortable to me was too slow for him. I now treat what the screen reader announces as the real interface.`,
    modes: [],
    resource: 'https://alibaba1555.github.io/CART484-Final-essay/',
    resourceLabel: 'Read the project essay ↗'
  },
  archipelago: {
    summary: "An engraved chart of Montréal’s islands.",
    tag: 'Interaction Design · 2026 · Work in Progress',
    noGithub: false,
    github: 'https://github.com/Jimmy-Le/CART470Project',
    githubLabel: 'Team Repository ↗',
    manualGallery: true,
    gallery: ['images/archipelago-map.jpg', 'images/archipelago-opening.jpg', 'images/archipelago-island.jpg', 'images/archipelago-links.jpg', 'images/archipelago-eras.jpg', 'images/archipelago-dial.jpg', 'images/archipelago-fold.jpg', 'images/archipelago-street.jpg', 'images/archipelago-night.jpg', 'images/archipelago-admin.jpg'],
    captions: [
      'The main map, drawn like an old engraved chart. Every island on it can be opened.',
      'The opening: a flight along the river, where landmarks fold up from the paper map.',
      'Each island has its own page. This one has a story, a photo and a recording to listen to.',
      'Islands are linked to the places they share stories with.',
      'The same place in three eras.',
      'The dial changes the era and the page. It also finds an island by its first letters.',
      'The map folds into a paper boat on the way to the credits.',
      'The credits: a paper-cut Montréal street, with the project’s mascot, Steven Gull, on the boat.',
      'The street ends at night, in the snow.',
      'An admin page where island stories are written in French and English.'
    ],
    // The finished site runs inside the project page. `live` says which page of it
    // each picture opens ('' for none). `drawn` is what that page has on it once
    // it can be shown.
    site: 'https://alibaba1555.github.io/hochelaga-archipelago/',
    live: ['map', 'intro', 'map', 'map', 'map', 'map', 'map', 'credits', 'credits', ''],
    livePages: {
      map: {button: 'Explore the map', line: 'The live site, with sound. Open an island, or turn the dial.', drawn: '.smp-land'},
      intro: {button: 'Play the opening', line: 'The live site, with sound. Press anywhere to start the flight.', drawn: '.hf-world canvas'},
      credits: {button: 'Open the credits', line: 'The live site, with sound. Scroll or swipe to sail along the street.', drawn: '.cr-cartouche'}
    },
    process: `Hochelaga Archipelago is an interactive map of the islands around Montréal. Visitors explore the archipelago as an engraved chart, open an island to read its story, follow the links between islands, and see how the same places looked in different eras.<br><br>We are a team of five, working with our client Liz Miller, a documentary director. She provides the information about the islands, and writes and updates their stories herself through an admin page in French and English. In our group, I made the whole opening, and I worked on the map, the island pages, the admin tools and the credits.`,
    reflection: `This project taught me to design around real places and real stories: every visual detail had to support the content rather than decorate it. Working with our client also made me more careful about how history is named and framed.<br><br>The project is still in progress, with testing and the handover to our client planned for January 2027.`,
    modes: [],
    journal: 'https://alibaba1555.github.io/CART-470-Project-Journal/',
    resource: 'https://alibaba1555.github.io/hochelaga-archipelago/',
    resourceLabel: 'Live site ↗'
  },
  cornerset: {
    summary: "Find live street performances nearby.",
    journal: 'https://alibaba1555.github.io/CART-498-Project-Journal/#final-journal',
    tag: 'UX & Interface Design · 2026',
    noGithub: true,
    process: `The prototype explores two connected journeys: a performer setting up a street performance and an audience member discovering nearby music. Iterations focus on map filtering, performer profiles, short audio previews, and the flow from discovery to support.`,
    reflection: `The most important moment turned out not to be publishing a set, but the few minutes after a listener decides to walk over. They need to know what they will hear, how long the walk is, and whether the music will still be playing when they arrive. So the design offers a short audio preview, shows walking time and time left together, and confirms the arrival.<br><br>Feedback showed me what I could no longer see myself. One classmate would not have found the switch between performer and audience without instructions, so a hidden double tap gained a labelled menu item. Another asked whether this was a desktop or a phone app, which led to a full-screen map and a menu within reach of the thumb. In eight survey responses, people liked the walking simulation, but some found the screen crowded.<br><br>Location, walking, payments and Face ID are still simulated. The next step would be to test it on a real street: whether people notice the arrival message, and whether they can read the screen outdoors while walking.`,
    modes: [],
    resource: 'https://alibaba1555.github.io/CART-498-Prototype-Project-Corner-Set/',
    resourceLabel: 'Open in new tab ↗'
  },

  pacman: {
    summary: "Pac-Man with shifting rules.",
    tag: 'Game · 2024',
    systemsLabel: 'Game Modes',
    process: `The project was developed through iterative experiments. I started from the original Pac-Man mechanics, then introduced controlled disruptions — limiting vision, cloning agents, deforming the maze, and altering pacing.<br><br>Each iteration tested a specific question: how much can the system change before it stops being recognizable?`,
    reflection: `This project revealed how strongly players rely on learned patterns. Even small changes — like reduced visibility or slight spatial distortion — can create tension and uncertainty.<br><br>Looking back, the project could be pushed further by introducing more dynamic systems, such as adaptive AI or procedural level changes, allowing the game to respond to the player rather than remain fixed.`,
    modes: [
      { n: '01', title: 'Classic Mode', sub: 'Easy' },
      { n: '02', title: 'Classic Mode', sub: 'Hard' },
      { n: '03', title: 'Clone Mode' },
      { n: '04', title: 'Limited Vision', sub: 'Easy' },
      { n: '05', title: 'Limited Vision', sub: 'Hard' },
      { n: '06', title: 'Maze Deformation' },
      { n: '07', title: 'Survival Mode' },
      { n: '08', title: 'Chill Guy Mode' }
    ]
  },
  parkour: {
    summary: "Run, dodge, and chain attacks.",
    tag: 'Game · Early 2025',
    systemsLabel: 'Game Systems',
    process: `This project started from a simple side-scrolling runner, but I wanted it to feel less passive. Instead of only avoiding obstacles, I introduced combat as a core mechanic.<br><br>The player controls a knight who keeps moving forward, while dealing with enemies through normal attacks and skill-based attacks. I designed two types of enemies — melee and ranged — to create different kinds of pressure.<br><br>Throughout development, I kept adjusting the balance between movement, combat timing, and survival. The goal was to create a rhythm where the player is constantly making small decisions: attack, dodge, or recover.`,
    reflection: `What I found interesting is how quickly a simple runner becomes stressful once combat is introduced. Movement is no longer just about speed, but about timing and positioning.<br><br>The game still feels quite minimal, but that also makes every mistake more visible. Sometimes the difficulty comes more from rough transitions than intentional design.<br><br>If I continue developing this project, I would refine enemy behaviors and add clearer feedback for attacks and damage. Right now, the system works, but it could feel much more responsive and alive.`,
    modes: [
      { n: '01', title: 'Knight Runner', sub: 'Core Loop' },
      { n: '02', title: 'Normal Attack', sub: 'Close-range combat' },
      { n: '03', title: 'Skill Attack', sub: 'Stronger burst damage' },
      { n: '04', title: 'Melee Enemy', sub: 'Direct pressure' },
      { n: '05', title: 'Ranged Enemy', sub: 'Distance control' },
      { n: '06', title: 'Healing Items', sub: 'Recovery system' }
    ]
  },
  roland: {
    summary: "A medieval poem in illustrated form.",
    tag: 'Design · 2022 · Stable Diffusion',
    systemsLabel: 'About the Work',
    noGithub: true,
    gallery: ['images/La1.png','images/La2.png'],
    alts: [
      "Two pages: a king on his throne beside a knight, hooded men among torn banners, a red ribbon running across both, and French verses",
      "Two pages: a king in a church in front of a stained-glass window, a crowd seen from behind, and French verses"
    ],
    process: `In late 2022, I began exploring generative AI while it was still unfamiliar to many people around me. I deployed Stable Diffusion locally and experimented with it for this coursework project.<br><br>I selected images for their narrative relevance and visual consistency, then arranged them into spreads with the text. The main design challenge was connecting individual generated images into a coherent sequence.`,
    reflection: `This project reflects my willingness to learn unfamiliar tools early and find practical uses for them. Generating images was only one part of the process: selecting, arranging, and revising them was what turned the experiments into a coherent project.<br><br>If I developed it further, I would explore how the poem's rhythm and line breaks could shape the page layouts.`,
    modes: [
      { n: '01', title: 'Local deployment', sub: 'Stable Diffusion' },
      { n: '02', title: 'Visual experimentation', sub: 'Classical oil painting aesthetic' },
      { n: '03', title: 'Image selection', sub: 'Narrative and visual consistency' },
      { n: '04', title: 'Editorial composition', sub: 'Text and illustrated spreads' }
    ]
  },
  graphicdesign: {
    summary: "A book cover and a film poster.",
    tag: 'Graphic Design · 2023 · Book Cover · Film Poster',
    systemsLabel: 'About the Work',
    noGithub: true,
    gallery: ['images/D1.png', 'images/D2.png'],
    captions: [
      'Don Quixote — a book cover built on negative space: two silhouettes share one image.',
      'Roberto Rossellini — a tribute poster: a portrait made with a collage of film stills.'
    ],
    process: `<strong>Don Quixote.</strong> The composition uses the relationship between filled shapes and empty space to bring different figures into the same image. A smaller rider is set against a much larger silhouette, while the limited red-and-gold palette keeps attention on their outlines.<br><br><strong>Roberto Rossellini.</strong> I arranged the film stills into a repeated grid and layered a larger cutout portrait over them. The director's name anchors the top of the composition, while the ladder and smaller figure extend the collage toward the foreground.`,
    reflection: `Both pieces are about how much an image can say with little: the cover with a silhouette and almost no detail, the poster by keeping a clear hierarchy inside a dense collage. The repeated grid gives the poster structure, while the overlapping figures break its regularity.`,
    modes: [
      { n: '01', title: 'Don Quixote', sub: 'Negative-space book cover' },
      { n: '02', title: 'Roberto Rossellini', sub: 'Film-still collage poster' }
    ]
  },
  puppet: {
    summary: "Shadow puppets in an ink-wash landscape.",
    tag: 'Design · 2023 · Adobe Animate',
    systemsLabel: 'About the Work',
    noGithub: true,
    gallery: ['images/P1.png'],
    alts: [
      "Two shadow puppets in red robes meet a warrior on horseback, in front of ink-wash mountains and under a red stage curtain"
    ],
    process: `The shadow puppet animation was made in Adobe Animate, drawing directly from the 皮影戏 tradition — a Chinese performance form where articulated leather figures are manipulated behind a lit screen.<br><br>The characters were illustrated in an ink-wash register with hand-keyed movement. The goal was not to simulate physical puppetry accurately, but to preserve its quality of imprecision — the slight hesitation before a gesture, the way a sleeve doesn't quite follow the arm.`,
    reflection: `The most interesting constraint was the background: painting an ink-wash landscape means accepting that the image will never be exact. That looseness became the visual identity of the piece. Working within a traditional form also raised questions about what it means to adapt cultural material — how much to preserve, how much to translate.`,
    modes: [
      { n: '01', title: 'Frame-by-frame keyframing', sub: 'Adobe Animate' },
      { n: '02', title: 'Ink-wash illustration', sub: 'Mountain landscape' },
      { n: '03', title: 'Character rigging', sub: 'Articulated puppet joints' }
    ]
  },
  film: {
    summary: "Camera work on a student film.",
    tag: 'Design · 2023 · Short Film',
    systemsLabel: 'About the Work',
    noGithub: true,
    gallery: ['images/F1.png','images/F2.png','images/F3.png','images/F4.png','images/F5.png'],
    alts: [
      "A person sitting alone at a picnic table under large trees, seen across the roof of a parked car",
      "A man with a beard and a cap leaning on a café table and looking to the side",
      "Two pictures: a person writing notes beside a camera on a tripod, and a concert stage in purple and red light",
      "On set in a living room: a camera on a tripod, one person on the sofa and one standing with headphones",
      "A woman facing the camera between people seen from behind, in front of a red curtain, in green and pink light"
    ],
    process: `Short film production with classmates — I worked primarily on camera operation and on-set framing decisions. The process was less about following a plan and more about staying attentive to what the scene was actually doing: when to hold a shot, when to move, when a quieter choice would carry more weight than a dynamic one.<br><br>The concert and interior scenes in particular required working quickly in low light with available sources — which made exposure and composition decisions feel immediate and consequential.`,
    reflection: `What I took away from this work was a sharper sense of when to get out of the way of what is happening in front of the camera. Good cinematography is often invisible — and that invisibility is the result of many deliberate choices.`,
    modes: [
      { n: '01', title: 'Camera operation', sub: 'Handheld & tripod' },
      { n: '02', title: 'Available light', sub: 'Interior & stage' },
      { n: '03', title: 'On-set collaboration', sub: 'Multi-person crew' }
    ]
  },
  environment: {
    summary: "Industrial corridors built in Unreal Engine.",
    tag: 'Design · 2024 · Unreal Engine 4',
    noGithub: true,
    gallery: ['images/E1.png'],
    alts: [
      "Two views of the scene: a long concrete corridor with steel beams, and a dark yard with corrugated metal walls and lanterns"
    ],
    process: `I worked on the scene in Unreal Engine 4, focusing on how the arrangement of walls, overhead structures, and lighting shapes the corridor. Repeated structural elements establish depth, while material surfaces and changes in brightness give the space its industrial character.`,
    reflection: `This study explores how an environment can suggest an atmosphere before a player encounters a character or story. Lighting and spatial rhythm are central to how the corridor feels and where the eye travels.`,
    modes: []
  },
  recipe: {
    summary: "Cook with ingredients you already have.",
    tag: 'Creative Computing · 2024 · OpenAI API',
    systemsLabel: 'Features',
    noGithub: false,
    gallery: ['images/O1.png'],
    alts: [
      "The website: a search field with duck, butter, garlic and baguette, and below it the generated recipe"
    ],
    process: `The idea was simple: instead of searching for a recipe and then checking if you have the ingredients, reverse the process entirely. You enter what you already have — a few items, however odd the combination — and the site generates a fitting recipe on the spot.<br><br>Under the hood, the input (ingredients + cuisine preference + dietary flags) is assembled into a structured prompt and sent to the OpenAI API. The response is parsed and rendered as a clean recipe card with ingredients, step-by-step instructions, and estimated preparation time.`,
    reflection: `What surprised me was how much the framing of the prompt matters. Early versions returned generic results; tightening the instruction structure — specifying format, tone, and constraints — made the output dramatically more useful and consistent.<br><br>The project also raised an interesting design question: how do you make an AI-generated result feel trustworthy? Small details like structured layout, estimated times, and dietary labels helped the output feel considered rather than arbitrary.`,
    modes: [
      { n: '01', title: 'Ingredient input', sub: 'Free-form text entry' },
      { n: '02', title: 'Cuisine selector', sub: 'French, Italian, Asian…' },
      { n: '03', title: 'Dietary filters', sub: 'Gluten-free, Vegan, Dessert' },
      { n: '04', title: 'OpenAI API', sub: 'GPT-powered recipe generation' },
      { n: '05', title: 'Recipe card output', sub: 'Ingredients + instructions' }
    ]
  },
  pollution: {
    summary: "Hear a city’s air quality.",
    tag: 'Creative Computing · 2025 · Max/MSP',
    systemsLabel: 'Sound Sources',
    noGithub: true,
    gallery: ['images/O2.png'],
    alts: [
      "The Max/MSP patch: many small boxes joined by lines that lead to one audio output"
    ],
    process: `O2 is a real-time city sound system built in Max/MSP. Air quality data is pulled live from any city via API — pollutants like NO₂, PM2.5, CO, and ozone are each mapped to distinct sound textures and layered together.<br><br>A heavily polluted city generates industrial noise, low-frequency hum, and synthetic interference. A clean city produces wind, birdsong, and open natural tones. All values are summed into a single continuous audio output — a sonic portrait of a city's atmosphere at that exact moment.`,
    reflection: `What interested me most was the question of legibility: can someone hear pollution without being told what they are listening to? I used dense, mechanical textures to suggest pollution, but whether listeners interpret them as intended remains a question for future testing.<br><br>The project also raised questions about data as material. Rather than visualising air quality, sonifying it forces a different kind of attention — duration, texture, and change over time become the medium.`,
    modes: [
      { n: '01', title: 'NO₂', sub: 'Industrial / factory noise' },
      { n: '02', title: 'PM2.5', sub: 'Dense granular texture' },
      { n: '03', title: 'CO', sub: 'Low-frequency hum' },
      { n: '04', title: 'Ozone', sub: 'High resonant interference' },
      { n: '05', title: 'Clean baseline', sub: 'Wind & birdsong' },
      { n: '06', title: 'Live API pull', sub: 'Any city, real-time' }
    ]
  },
  jukebox: {
    summary: "Turn song titles into synth melodies.",
    tag: 'Creative Computing · 2025 · Max/MSP · OpenAI API',
    systemsLabel: 'Signal Chain',
    noGithub: true,
    gallery: ['images/O3.png'],
    alts: [
      "The Max/MSP patch: connected boxes for the notes and the synthesizer, with a short guide and a list of songs at the side"
    ],
    process: `The Max in Max/MSP is named after Max Mathews, a pioneer of computer music at Bell Labs. In 1961, an IBM 7094 there sang Daisy Bell: John Kelly and Carol Lochbaum programmed the voice, and Mathews the accompaniment. That recording was the direct inspiration for this patch.<br><br>The goal was to echo that sound with a melody synthesised from scratch in Max, not a sample or a recording. When a song title is entered, a Node.js bridge sends it to the OpenAI API, which returns the note sequence as pitch, length, and velocity values. Those values are then routed through a custom synthesizer — sine oscillators, resonant filters, a PWM-driven pulse wave, and an ADSR envelope — to produce the melody.<br><br>A LoFi mode layers noise, tanh distortion, and bit degradation (down to 6-bit at 11025 Hz) to push the output closer to the texture of the original 1961 IBM recording.`,
    reflection: `What surprised me was how much the LoFi processing matters. Without it, the output sounds like a clean MIDI render. With the degradation chain engaged, something shifts — the sound becomes fragile in a way that feels more like memory than music.<br><br>The project also revealed how much information is carried by imperfection. The IBM 7094 didn&#39;t sound the way it did by design — it sounded that way because of hardware constraints. Simulating those constraints intentionally is a different act entirely, and that gap is worth sitting with.`,
    modes: [
      { n: '01', title: 'Song title input', sub: 'Text → OpenAI API' },
      { n: '02', title: 'Note sequence', sub: 'Pitch · length · velocity' },
      { n: '03', title: 'Sine synthesis', sub: 'Custom oscillator chain' },
      { n: '04', title: 'Resonant filters', sub: 'Bandpass · highpass · lowpass' },
      { n: '05', title: 'LoFi mode', sub: '6-bit · noise · tanh distortion' },
      { n: '06', title: 'PWM LFO', sub: 'Auto duty-cycle modulation' }
    ]
  },
  soulslike: {
    summary: "Dodge, strike, and face the boss.",
    tag: 'Game · 2025 · Unreal Engine 4',
    systemsLabel: 'Game Systems',
    noGithub: true,
    gallery: [
      'images/soulslike-still-1.jpg',
      'images/soulslike-still-2.jpg',
      'images/soulslike-still-3.jpg',
      'images/soulslike-still-4.jpg',
      'images/soulslike-still-5.jpg',
      'images/soulslike-51.mp4',
      'images/soulslike-71.mp4'
    ],
    alts: [
      "The knight with a sword in front of a stone bridge and a stairway at night",
      "The knight facing a skeleton on a garden path at night",
      "A tall pale demon with horns in front of a door lit by a lantern",
      "A skeleton in a round stone hall",
      "A dark corner of a yard with sacks and a cart, lit by a lantern",
      "Clip: the knight fights a skeleton on a dark path",
      "Clip: the knight runs through an iron gate and fights the tall pale demon"
    ],
    posters: {'images/soulslike-51.mp4': 'images/soulslike-51-poster.jpg', 'images/soulslike-71.mp4': 'images/soulslike-71-poster.jpg'},
    process: `This project was first created as an early prototype in 2023, but at that time it remained unfinished. Recently, I returned to it and finally had the chance to turn it into a more complete playable experience.<br><br>The main focus was building a combat loop that feels heavier and more deliberate. I developed a moveset with two light attacks and four heavy combo attacks, while also adding a dodge roll so the player could avoid enemy attacks and create openings.<br><br>The overall structure is linear: the player progresses from point A to point B through a sequence of encounters. Rather than building a large world, I focused on creating a small but complete slice of a soul-like experience.`,
    reflection: `What matters most in this project is not scale, but rhythm. Once dodge timing, attack commitment, and enemy pressure are introduced, even a short level can start to feel tense and intentional.<br><br>At its current stage, the game already forms a full loop: movement, combat, enemy encounters, and a boss at the end. At the same time, it still feels like a test space rather than a fully polished game.<br><br>If I continue developing it, I would improve enemy behavior, attack feedback, and encounter pacing so the combat feels more readable, punishing, and satisfying.`,
    modes: [
      { n: '01', title: 'Linear Progression', sub: 'Point A to B flow' },
      { n: '02', title: 'Light Attacks', sub: '2-hit combat option' },
      { n: '03', title: 'Heavy Combos', sub: '4 chained attacks' },
      { n: '04', title: 'Dodge Roll', sub: 'Avoid enemy damage' },
      { n: '05', title: 'Standard Enemy', sub: 'Basic encounter' },
      { n: '06', title: 'Boss Fight', sub: 'Combat climax' }
    ]
  }
};


// Only confirmed project contexts are displayed; unknown fields remain omitted.
const PROJECT_FACTS = {
  accessibleweather: {type: 'Group project · team of three', context: 'Coursework · CART 484', role: 'Phone web interface and Flask server on the Raspberry Pi, phone-to-station voice control, and an AI weather forecast with offline and online modes', tools: 'Python · Flask · JavaScript · Raspberry Pi · BME680 · Ridge regression · Neural network', completion: 'January 2027'},
  archipelago: {completion: 'January 2027', type: 'Group project · team of five, with documentary director Liz Miller', context: 'Coursework · CART 470', role: 'Map design and development, the whole opening (3D flight, folding landmarks, lettering, and sound), island pages, admin tools, and credits', tools: 'HTML · CSS · JavaScript · three.js · OpenStreetMap data'},
  cornerset: {context: 'Coursework · CART 498', role: 'UX design, user flows, interface design, and interactive prototyping', tools: 'HTML · CSS · JavaScript'},

  pacman: {context: 'Coursework · CART 253', role: 'Game mechanics, variation design, and programming', tools: 'JavaScript · p5.js'},
  parkour: {context: 'Coursework · CART 263 · Early 2025', role: 'Gameplay design and programming', tools: 'JavaScript · Phaser'},
  roland: {context: 'Coursework · 2022', role: 'Local AI setup, image experimentation, selection, and page composition', tools: 'Stable Diffusion'},
  film: {type: 'Group project', context: 'Coursework', role: 'Camera operation and on-set framing'},
  pollution: {role: 'Sound mapping and patch development', tools: 'Max/MSP · Air quality API'},
  recipe: {role: 'Interface and recipe-generation workflow', tools: 'OpenAI API'},
  jukebox: {role: 'Patch development and sound synthesis', tools: 'Max/MSP · Node.js · OpenAI API'},
  puppet: {role: 'Illustration and animation', tools: 'Adobe Animate'},
  graphicdesign: {role: 'Negative-space composition, image collage, typography and layout'},
  environment: {role: 'Scene building, spatial composition, lighting, and everything else beyond the asset pack', tools: 'Unreal Engine 4', assets: 'Environment asset pack'},
  soulslike: {role: 'All game systems, combat, encounter design, and character rigging', tools: 'Unreal Engine 4', assets: 'Environment pack, and models and animations for the knight, skeleton, and boss'}
};

const BD = {
  'blob-photography': { cx: 89, cy: 124, r: 78 },
  'blob-design':      { cx: 107, cy: 110, r: 88 },
  'blob-other':       { cx: 79, cy: 128, r: 68 },
  'blob-game':        { cx: 100, cy: 115, r: 83 }
};

const NOISE = {
  'blob-photography': [[13,1.3,0.0],[9,2.3,1.2],[6,0.8,2.5],[11,3.0,0.9]],
  'blob-design':      [[15,1.1,1.4],[7,2.5,0.3],[10,0.9,3.0],[6,1.8,1.8]],
  'blob-other':       [[11,1.6,2.8],[8,2.0,0.7],[9,0.7,1.4],[14,2.6,3.4]],
  'blob-game':        [[10,1.9,0.7],[13,1.0,2.1],[7,2.7,0.5],[9,1.5,1.9]]
};

const FLOAT_ANIM = {
  'blob-photography': 'fa 3.9s 0s ease-in-out infinite',
  'blob-design':      'fb 4.3s 0s ease-in-out infinite',
  'blob-other':       'fc 3.6s 0s ease-in-out infinite',
  'blob-game':        'fd 4.7s 0s ease-in-out infinite'
};

const N_PTS = 6;
const f = n => Math.round(n * 10) / 10;

function blobPts(cx, cy, r, noise, t, sx = 1, sy = 1) {
  return Array.from({ length: N_PTS }, (_, i) => {
    const angle = (i / N_PTS) * Math.PI * 2 - Math.PI / 2;
    const dr = noise.reduce((s, [a, freq, p]) => s + a * Math.sin(t * freq + p + i * 1.09), 0);
    return [
      cx + Math.cos(angle) * (r + dr) * sx,
      cy + Math.sin(angle) * (r + dr) * sy
    ];
  });
}

function smoothPath(pts) {
  const N = pts.length;
  let d = `M${f(pts[0][0])},${f(pts[0][1])}`;
  for (let i = 0; i < N; i++) {
    const p1 = pts[i];
    const p2 = pts[(i + 1) % N];
    const p0 = pts[(i - 1 + N) % N];
    const p3 = pts[(i + 2) % N];
    const c1x = p1[0] + (p2[0] - p0[0]) / 6;
    const c1y = p1[1] + (p2[1] - p0[1]) / 6;
    const c2x = p2[0] - (p3[0] - p1[0]) / 6;
    const c2y = p2[1] - (p3[1] - p1[1]) / 6;
    d += `C${f(c1x)},${f(c1y)} ${f(c2x)},${f(c2y)} ${f(p2[0])},${f(p2[1])}`;
  }
  return d + 'Z';
}

function idleBlobPoints(id, t) {
  const {cx,cy,r} = BD[id];
  const idx = ['blob-photography','blob-design','blob-other','blob-game'].indexOf(id);
  const [spd,ph] = [[1.8,0],[2.1,1.4],[1.5,2.8],[2.4,.7]][idx];
  const v=t*spd+ph;
  return blobPts(cx+Math.sin(v*.5+.8)*5,cy+Math.cos(v*.6)*3,
    r+Math.sin(v*.9)*r*.09+Math.sin(v*1.1+2)*r*.08,NOISE[id],t);
}
function idleMorph(ts) {
  document.querySelectorAll('.blob:not(.flying-js)').forEach(blob => {
    if(BD[blob.id]) blob.querySelector('path').setAttribute('d',smoothPath(idleBlobPoints(blob.id,ts/1000)));
  });
  requestAnimationFrame(idleMorph);
  drawSpotlights(ts/1000);
}

// ── Four spotlights ──────────────────────────────────────────
// Each shape floats in a light of its own, and the light sways a little with it.
// They take turns being the brightest, as in a band where everyone gets a solo;
// the one under the pointer comes up at once and the others go down. When a shape
// leaves, its light looks up after it, closes and goes out; when the shape comes
// back, the light goes up to meet it and comes down with it. Without WebGL the
// shapes are simply all lit.
const SPOTLIGHTS = `#version 300 es
precision highp float;
uniform vec2 size;          // the canvas, in its own pixels
uniform float ratio;        // how many of them make one of the page's
uniform bool over;          // the dark on the shapes, or the lights on the wall behind them
uniform vec3 pool[4];       // each light: its middle and its radius,
uniform vec3 wall[4];       // the colour of the wall in it,
uniform vec2 fall[4];       // how a shadow falls in it,
uniform float level[4];     // and how bright it is
uniform vec2 spot[4];       // each shape: its middle,
uniform float edge[96];     // its outline, 24 radii, clockwise from the top,
uniform float keep[4];      // how much of its colour is left in the dark,
uniform float shade[4];     // and how dark its shadow is
uniform float reach;        // the longest of the radii
out vec4 paint;

// How far a place is outside of a shape
float away(int i, vec2 p) {
  vec2 to = p - spot[i];
  float d = length(to);
  if (d > reach + 4.) return d - reach;
  float a = fract(atan(to.y, to.x) / 6.2831853 + .25) * 24.; int k = int(a); float f = a - float(k); i *= 24;
  float p0 = edge[i + (k + 23) % 24], p1 = edge[i + k % 24], p2 = edge[i + (k + 1) % 24], p3 = edge[i + (k + 2) % 24];
  return d - p1 - .5 * f * (p2 - p0 + f * (2. * p0 - 5. * p1 + 4. * p2 - p3 + f * (3. * (p1 - p2) + p3 - p0)));
}
void main() {
  vec2 p = vec2(gl_FragCoord.x, size.y - gl_FragCoord.y) / ratio;
  float thin = .7 / ratio, most = 0.;
  vec3 light = vec3(0);
  for (int i = 0; i < 4; i++) {
    float lit = smoothstep(thin, -thin, length(p - pool[i].xy) - pool[i].z) * level[i];
    if (lit > 0. && !over) for (int j = 0; j < 4; j++) lit *= 1. - shade[j] * smoothstep(thin, -thin, away(j, p - fall[i]));
    light += wall[i] * lit;                      // where two lights meet, it is brighter
    most = max(most, lit);
  }
  if (!over) { paint = vec4(light, most); return; }
  float shape = 4., left = 1.;
  for (int i = 0; i < 4; i++) { float d = away(i, p); if (d < 2.) left = keep[i]; shape = min(shape, d); }
  paint = vec4(0., 0., 0., (1. - mix(left, 1., most)) * smoothstep(2., 1.2, shape));
}`;
const drawSpotlights = (() => {
  const layers = ['spot-light', 'spot-dark'].map((id, over) => {
    const canvas = document.getElementById(id), gl = canvas.getContext('webgl2', {antialias: false});
    if (!gl) return null;
    const program = gl.createProgram();
    for (const [type, code] of [[gl.VERTEX_SHADER, `#version 300 es
void main() { gl_Position = vec4(vec2(gl_VertexID % 2, gl_VertexID / 2) * 4. - 1., 0., 1.); }`], [gl.FRAGMENT_SHADER, SPOTLIGHTS]]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, code);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
    gl.useProgram(program);
    const at = {};
    for (const name of ['size', 'ratio', 'over', 'pool', 'wall', 'fall', 'level', 'spot', 'edge', 'keep', 'shade', 'reach']) at[name] = gl.getUniformLocation(program, name);
    gl.uniform1i(at.over, over);
    return {canvas, gl, at};
  });
  if (!layers.every(Boolean)) return () => {};

  // `wall`: the colour of the light on the wall. `keep`: what is left of the shape without it.
  const LOOK = {
    'blob-photography': {wall: [30, 38, 21], keep: .44},
    'blob-design':      {wall: [18, 38, 34], keep: .46},
    'blob-other':       {wall: [47, 18, 12], keep: .62},
    'blob-game':        {wall: [48, 37, 14], keep: .47}
  };
  const ORDER = [1, 2, 3, 2, 1, 0], hovers = window.matchMedia('(hover: hover)');      // Interaction & Design has the first solo
  const scene = document.querySelector('.scene'), names = document.createElement('div');
  names.className = 'names';                                   // above the dark, so that they can always be read
  names.setAttribute('aria-hidden', 'true');                   // a screen reader finds them on the shapes
  scene.append(names);
  // How far a light is open, by the seconds since its shape left or began to come back
  const LEAVES = [[0, 1], [.12, 1.05], [.56, .2]], COMES = [[.1, .2], [.52, 1.06], [1, 1]];
  const upTo = (v, from, to) => Math.min(1, Math.max(0, (v - from) / (to - from))), smooth = u => u * u * (3 - 2 * u);
  const along = (course, t) => {
    const k = course.findIndex(([at]) => at > t);
    if (k < 1) return course.at(k)[1];                         // before the first point, or past the last one
    const [[from, a], [to, b]] = course.slice(k - 1, k + 1);
    return a + (b - a) * smooth(upTo(t, from, to));
  };
  const shapes = [...document.querySelectorAll('.blob')].map((blob, i) => {
    const s = {i, blob, svg: blob.querySelector('svg'), path: blob.querySelector('path'), name: blob.querySelector('.blob-inner'), ...LOOK[blob.id], level: .62, sway: [0, 0], lift: 0, swell: 0, shade: 1, alone: 0};
    s.left = s.keep;
    s.course = COMES;                                          // at first they open one after the other
    s.from = 1 + [0, .22, .33, .55][i];
    s.open = .2;
    names.append(s.name);
    return s;
  });
  let last = 0, turn = 0, since = 2.4;

  // The light hangs where the shape would be without its floating
  function hang(s, box) {
    const {left, top, width, height} = s.svg.getBoundingClientRect(), view = s.svg.viewBox.baseVal, bd = BD[s.blob.id], floating = getComputedStyle(s.blob).transform;
    const {m41, m42} = new DOMMatrix(floating === 'none' ? undefined : floating);
    s.scale = parseFloat(getComputedStyle(s.svg).width) / view.width;
    const x = left + width / 2 - m41 - box.left + (bd.cx - view.width / 2) * s.scale, y = top + height / 2 - m42 - box.top + (bd.cy - view.height / 2) * s.scale;
    const fromX = box.width / 2 + (x - box.width / 2) * .45, fromY = -.32 * box.height, far = Math.hypot(x - fromX, y - fromY);
    s.home = [x, y, bd.r * s.scale];
    s.fall = [(x - fromX) / far, (y - fromY) / far].map(v => v * bd.r * s.scale * .15);
  }

  // The outline of a shape as it is now: 24 radii around its middle
  function measure(s, box) {
    const {left, top, width, height} = s.svg.getBoundingClientRect(), view = s.svg.viewBox.baseVal, {scale} = s;
    // The path is a start and some curves: eight points on each
    const q = s.path.getAttribute('d').match(/-?[\d.]+/g).map(Number), line = [];
    for (let k = 0; k < q.length - 2; k += 6) for (let u = 0; u < 1; u += .125) {
      const v = 1 - u, on = j => v * v * (v * q[k + j] + 3 * u * q[k + j + 2]) + u * u * (3 * v * q[k + j + 4] + u * q[k + j + 6]);
      line.push([on(0), on(1)]);
    }
    const middle = [0, 1].map(k => line.reduce((sum, on) => sum + on[k], 0) / line.length);
    const round = line.map(([x, y]) => [x - middle[0], y - middle[1]])
      .map(([x, y]) => [(Math.atan2(y, x) / Math.PI / 2 + 1.25) % 1, Math.hypot(x, y) * scale]).sort((a, b) => a[0] - b[0]);
    s.radii = Array.from({length: 24}, (_, i) => {
      const k = round.findIndex(([turned]) => turned >= i / 24), [b, far] = round[Math.max(0, k)], [a, near] = round.at(k > 0 ? k - 1 : -1);
      const from = k > 0 ? a : a - 1, here = k < 0 ? i / 24 - 1 : i / 24;             // past the last point, on to the first
      return near + (far - near) * (here - from) / (b - from || 1);
    });
    s.middle = [left + width / 2 - box.left + (middle[0] - view.width / 2) * scale, top + height / 2 - box.top + (middle[1] - view.height / 2) * scale];
  }

  return seconds => {
    const step = Math.min(.1, seconds - last), box = scene.getBoundingClientRect();
    last = seconds;
    if (floodCanvas.style.backgroundColor || box.right <= 0 || box.left >= innerWidth) return;      // another page covers it
    const dpr = Math.min(2, devicePixelRatio), W = Math.round(box.width * dpr), H = Math.round(box.height * dpr);
    if (layers[0].canvas.width !== W || layers[0].canvas.height !== H) {
      for (const {canvas, gl} of layers) {
        canvas.width = W;
        canvas.height = H;
        gl.viewport(0, 0, W, H);
      }
      shapes.forEach(s => hang(s, box));
    }
    const ease = (from, to, rate) => from + (to - from) * (1 - Math.exp(-step * rate));

    // Whose light is the brightest?
    const flying = shapes.find(({blob}) => blob.classList.contains('flying-js'));
    const chosen = !flying && shapes.find(({blob}) => blob.matches(':focus-visible') || hovers.matches && blob.matches(':hover'));
    if (flying) {
      flying.course = lastFlight.back ? COMES : LEAVES;
      flying.from = (lastFlight.back || lastFlight.left) / 1000;
    }
    if (flying || chosen) { turn = ORDER.indexOf((flying || chosen).i); since = seconds; }
    else if (!calm.matches && seconds - since > 4.4) { turn = (turn + 1) % ORDER.length; since = seconds; }
    const first = flying || chosen || shapes[ORDER[turn]];
    for (const s of shapes) {
      measure(s, box);
      const away = s === flying, bright = away || s.blob.classList.contains('is-pressed');
      s.level = ease(s.level, s === first ? 1 : chosen ? .32 : .62, chosen ? s === first ? 14 : 6 : flying ? 6 : 1.8);
      s.left = ease(s.left, bright ? 1 : s.keep, bright ? 12 : 3);
      s.open = ease(s.open, along(s.course, seconds - s.from), 30);
      s.glow = upTo(s.open, .2, .65);                          // it is out before it is a small point
      // The lamp swings after its shape, late and only part of the way, and grows and shrinks a little with it
      const [x, y, r] = s.home, off = calm.matches ? [0, 0] : [s.middle[0] - x, s.middle[1] - y];
      const meets = away && lastFlight.back && !calm.matches;
      if (!s.glow) s.sway = [0, 0];
      s.sway = s.sway.map((v, k) => ease(v, meets ? 0 : off[k] * .42 / Math.hypot(1, off[k] * .42 / r / .4), away ? 6 : 1.8));
      // It goes up to meet a shape that comes back, and down with it
      const up = -1.3 * r * smooth(upTo(seconds - s.from, .08, .5));
      s.lift = meets ? (off[1] + up + Math.hypot(off[1] - up, r * .35)) / 2 : ease(s.lift, 0, 4);
      s.swell = ease(s.swell, away || calm.matches ? 0 : s.radii.reduce((sum, v) => sum + v) / 24 / r - 1, 1.8);
      const [dx, dy] = [s.sway[0] + (calm.matches ? 0 : Math.sin(seconds * .7 + s.i * 1.9) * r * .03), s.sway[1]];
      s.pool = [x + dx, y + dy + s.lift, r * (1.52 + .25 * s.swell) * (calm.matches ? 1 : s.open)];
      s.shadow = [s.fall[0] - dx * .5, s.fall[1] - dy * .5];
      // The shadow goes with a shape that leaves the wall; one that comes back throws it as soon as it touches the light
      s.shade = ease(s.shade, away && !lastFlight.back ? 1 - upTo(Math.hypot(...off) / r, .3, 1.2) : 1, 20);
      // The name stays in the light when the shape leaves it, and can be read as far as it is in the light
      s.alone = ease(s.alone, away && !lastFlight.back ? 1 : 0, 12);
      const [nx, ny] = s.middle.map((v, k) => v + (s.pool[k] - v) * s.alone);
      s.name.style.zIndex = away ? 491 : '';                    // above the shape, which comes back above everything
      s.name.style.translate = `${nx.toFixed(1)}px ${ny.toFixed(1)}px`;
      s.name.style.opacity = (upTo(s.open, .45, .8) * (1 - upTo(Math.hypot(nx - s.pool[0], ny - s.pool[1]) / r, .4, 1.1)) * (.7 + .3 * s.level)).toFixed(3);
    }
    for (const {gl, at} of layers) {
      gl.uniform2f(at.size, W, H);
      gl.uniform1f(at.ratio, dpr);
      gl.uniform3fv(at.pool, shapes.flatMap(s => s.pool));
      gl.uniform3fv(at.wall, shapes.flatMap(s => s.wall.map(v => v / 255)));
      gl.uniform2fv(at.fall, shapes.flatMap(s => s.shadow));
      gl.uniform1fv(at.level, shapes.map(s => s.level * s.glow));
      gl.uniform2fv(at.spot, shapes.flatMap(s => s.middle));
      gl.uniform1fv(at.edge, shapes.flatMap(s => s.radii));
      gl.uniform1fv(at.keep, shapes.map(s => s.left));
      gl.uniform1fv(at.shade, shapes.map(s => s.shade));
      gl.uniform1f(at.reach, Math.max(...shapes.flatMap(s => s.radii)));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
  };
})();
requestAnimationFrame(idleMorph);

document.querySelectorAll('.blob').forEach(b => {
  b.addEventListener('mouseenter', () => {
    ring.style.width = '58px';
    ring.style.height = '58px';
  });
  b.addEventListener('mouseleave', () => {
    ring.style.width = '34px';
    ring.style.height = '34px';
  });
});

const floodCanvas = document.getElementById('color-flood');
const floodCtx = floodCanvas.getContext('2d');
let floodRaf = null;

function resizeFlood() {
  if (floodCanvas.width === window.innerWidth && floodCanvas.height === window.innerHeight) return;
  floodCanvas.width = window.innerWidth;
  floodCanvas.height = window.innerHeight;
}
resizeFlood();
window.addEventListener('resize', resizeFlood);

function clearFlood() {
  if (floodRaf) {
    cancelAnimationFrame(floodRaf);
    floodRaf = null;
  }
  floodCanvas.style.backgroundColor = '';
  floodCtx.clearRect(0, 0, floodCanvas.width, floodCanvas.height);
}

const EDGES = [
  { side: 'left', ph: 0.0 },
  { side: 'right', ph: 2.65 },
  { side: 'top', ph: 1.3 },
  { side: 'bottom', ph: 3.85 }
];

function drawTideStrip(side, prog, t, ph, bgColor) {
  const W = floodCanvas.width;
  const H = floodCanvas.height;
  const maxInset = (side === 'left' || side === 'right') ? W * 0.54 : H * 0.54;
  const inset = maxInset * prog;
  const amp = Math.min(72, inset * 0.48);

  function w(u) {
    return amp * (
      0.50 * Math.sin(u * 0.0038 + t * 1.15 + ph) +
      0.33 * Math.sin(u * 0.0105 - t * 0.78 + ph + 1.9) +
      0.17 * Math.sin(u * 0.0222 + t * 2.05 + ph + 4.1)
    );
  }

  const STEP = 3;
  floodCtx.fillStyle = bgColor;
  floodCtx.beginPath();

  if (side === 'left') {
    floodCtx.moveTo(0, 0);
    for (let y = 0; y <= H; y += STEP) floodCtx.lineTo(Math.max(0, inset + w(y)), y);
    floodCtx.lineTo(0, H);
  } else if (side === 'right') {
    floodCtx.moveTo(W, 0);
    for (let y = 0; y <= H; y += STEP) floodCtx.lineTo(Math.min(W, W - inset + w(y)), y);
    floodCtx.lineTo(W, H);
  } else if (side === 'top') {
    floodCtx.moveTo(0, 0);
    for (let x = 0; x <= W; x += STEP) floodCtx.lineTo(x, Math.max(0, inset + w(x)));
    floodCtx.lineTo(W, 0);
  } else {
    floodCtx.moveTo(0, H);
    for (let x = 0; x <= W; x += STEP) floodCtx.lineTo(x, Math.min(H, H - inset + w(x)));
    floodCtx.lineTo(W, H);
  }

  floodCtx.closePath();
  floodCtx.fill();
}

function drawAllTide(prog, t, bgColor) {
  floodCtx.clearRect(0, 0, floodCanvas.width, floodCanvas.height);
  EDGES.forEach(({ side, ph }) => drawTideStrip(side, prog, t, ph, bgColor));
}

function animateTideIn(bgColor, duration, onPanel, revealAt = .46) {
  clearFlood();
  const startT = performance.now();
  let panelFired = false;
  const eIO = p => p < .5 ? 2 * p * p : -1 + (4 - 2 * p) * p;

  function frame(now) {
    const elapsed = now - startT;
    const raw = Math.min(elapsed / duration, 1);
    const prog = eIO(raw);
    drawAllTide(prog, elapsed / 1000, bgColor);

    if (!panelFired && raw >= revealAt) {
      panelFired = true;
      if (onPanel) onPanel();
    }

    if (raw < 1) {
      floodRaf = requestAnimationFrame(frame);
    } else {
      floodRaf = null;
      // The bitmap is cleared on resize. Keep the settled color in CSS.
      floodCanvas.style.backgroundColor = bgColor;
      floodCtx.clearRect(0, 0, floodCanvas.width, floodCanvas.height);
    }
  }

  floodRaf = requestAnimationFrame(frame);
}

function animateTideOut(bgColor, duration, onDone) {
  if (floodRaf) {
    cancelAnimationFrame(floodRaf);
    floodRaf = null;
  }
  const startT = performance.now();
  const eOut3 = p => 1 - Math.pow(1 - p, 3);

  function frame(now) {
    const elapsed = now - startT;
    const raw = Math.min(elapsed / duration, 1);
    const prog = 1 - eOut3(raw);
    floodCanvas.style.backgroundColor = '';
    drawAllTide(prog, elapsed / 1000, bgColor);

    if (raw < 1) {
      floodRaf = requestAnimationFrame(frame);
    } else {
      clearFlood();
      if (onDone) onDone();
    }
  }

  floodRaf = requestAnimationFrame(frame);
}

const panel = document.getElementById('panel');
const panelTitle = document.getElementById('panel-title');
const panelCount = document.getElementById('panel-count');
const panelStrip = document.getElementById('panel-strip');
const worksGrid = document.getElementById('works-grid');
const closeBtn = document.getElementById('close-btn');
const homeHeader = document.querySelector('header');
const homeScene = document.querySelector('.scene');
function setHomeAvailable(available) {
  homeHeader.inert = !available;
  homeScene.inert = !available;
  if (available) standAt(cameFrom);
}
const sectionParts = () => [panel.querySelector('.panel-header'), ...worksGrid.children];
let activeBlob = null;
let cameFrom = null, cardOpened = null;      // where the page in front was opened: a shape or link at home, a row of the list
let lastFlight = {};

function flyBlob(blob) {
  releaseBlobPress(blob, true);
  const id = blob.id;
  const pathEl = blob.querySelector('path');
  const rect = blob.getBoundingClientRect();
  // Capture the complete floating transform before disabling CSS animation.
  const current = getComputedStyle(blob).transform;
  const matrix = new DOMMatrix(current === 'none' ? undefined : current);
  const floatDy = matrix.m42;
  const totalTravel = rect.bottom + 100;
  const color = blob.dataset.color;
  const n = parseInt(color.slice(1),16);
  const r=(n>>16)&255,g=(n>>8)&255,b=n&255;
  const k=(.299*r+.587*g+.114*b)>=160?.74:1;
  const bgColor=id==='blob-photography'?'#090805':`rgb(${Math.round(r*k)},${Math.round(g*k)},${Math.round(b*k)})`;
  lastFlight={id,floatDy,totalTravel,bgColor};
  if(id==='blob-photography')preloadSet(0);
  blob.classList.add('flying-js');
  blob.style.transform=matrix.toString();
  blob.style.animation='none';
  blob.style.opacity='1';
  panelStrip.style.background='rgba(255,255,255,.38)';
  const duration=id==='blob-photography'?1250:1050;
  const start=performance.now();
  lastFlight.left=start;
  let floodStarted=false;
  function frame(now) {
    if (activeBlob !== blob) return;
    // rAF time can trail performance.now() by a frame; never let progress go negative.
    const progress=Math.max(0,Math.min((now-start)/duration,1));
    const travel=progress*progress*(3-2*progress);
    const moving=new DOMMatrix(matrix.toString());
    moving.m42=matrix.m42-travel*totalTravel;
    blob.style.transform=moving.toString();
    blob.style.opacity=String(1-Math.max(0,(progress-.8)/.2));
    // Use the idle clock throughout, so the outline does not reset on click.
    const points=idleBlobPoints(id,now/1000);
    const cx=BD[id].cx,cy=BD[id].cy;
    // Acceleration pulls the leading tip upward; the lower body follows later.
    // Both envelopes start at zero, preserving the exact outline on click.
    const pull=Math.pow(Math.sin(progress*Math.PI),1.2);
    const tail=Math.pow(Math.sin(progress*Math.PI),1.6);
    const radius=BD[id].r;
    pathEl.setAttribute('d',smoothPath(points.map(([x,y])=>{
      const dy=y-cy;
      const height=Math.max(-1,Math.min(1,dy/radius));
      const leading=Math.max(0,-height);
      const trailing=Math.max(0,height);
      const width=1-.18*pull-.16*pull*leading+.06*tail*trailing;
      return [cx+(x-cx)*width,
        cy+dy*(1+.36*pull)-radius*.23*pull*leading*leading
          +radius*.16*tail*trailing*trailing];
    })));
    if(progress>=.62&&!floodStarted) {
      floodStarted=true;
      animateTideIn(bgColor,id==='blob-photography'?950:700,()=>{
        if(id==='blob-photography') {
          photoPanel.classList.add('from-home');
          openPhotoViewer(0);
        } else {panel.classList.add('active');panel.style.color='#ffffff';rise(sectionParts());}
      }, id==='blob-photography'?.72:.46);
    }
    if(progress<1)requestAnimationFrame(frame);
    else blob.style.visibility='hidden';
  }
  requestAnimationFrame(frame);
}

function returnBlob(blob) {
  const id = blob.id;
  const bd = BD[id];
  const pathEl = blob.querySelector('path');
  const { floatDy, totalTravel } = lastFlight;
  const RDUR = 1450;
  const eOut3 = t => 1 - Math.pow(1 - t, 3);
  const eOut = t => 1 - (1 - t) * (1 - t);
  const start = performance.now();
  lastFlight.back = start;

  blob.style.visibility = '';
  blob.style.opacity = '0';
  blob.style.transform = `translateY(${floatDy - totalTravel}px)`;
  blob.style.zIndex = '490';

  function frame(now) {
    const prog = Math.min((now - start) / RDUR, 1);
    const tSec = (now - start) / 1000;
    blob.style.transform = `translateY(${(floatDy - totalTravel) * (1 - eOut3(prog))}px)`;
    if (prog < .16) blob.style.opacity = String(prog / .16);
    else blob.style.opacity = '1';

    let sx, sy;
    if (prog < .14) {
      const q = eOut(prog / .14);
      sx = 2.8 - q * 2.1;
      sy = 0.02 + q * 1.26;
    } else if (prog < .82) {
      const q = eOut3((prog - .14) / .68);
      sx = 0.7 + q * .30;
      sy = 1.28 - q * .28;
    } else {
      sx = 1;
      sy = 1;
    }
    const moving = blobPts(bd.cx,bd.cy,bd.r,NOISE[id],tSec+20,sx,sy);
    const idle = idleBlobPoints(id,now/1000);
    const blend = Math.max(0,Math.min(1,(prog-.55)/.45));
    const smooth = blend*blend*(3-2*blend);
    pathEl.setAttribute('d',smoothPath(moving.map((point,i)=>point.map((v,j)=>v+(idle[i][j]-v)*smooth))));

    if (prog < 1) {
      requestAnimationFrame(frame);
    } else {
      blob.style.transform = '';
      blob.style.opacity = '';
      blob.style.zIndex = '';
      blob.style.animation = FLOAT_ANIM[id];
      blob.classList.remove('flying-js');
      setHomeAvailable(true);
    }
  }

  requestAnimationFrame(frame);
}

document.querySelectorAll('.blob').forEach(blob => {
  blob.addEventListener('click', () => {
    if (activeBlob || document.querySelector('.blob.flying-js')) return;
    activeBlob = blob;
    setHomeAvailable(false);
    panel.querySelector(".panel-content").scrollTop = 0;
    panelTitle.textContent = blob.dataset.category;
    panelCount.textContent = String(JSON.parse(blob.dataset.works).length).padStart(2, '0') + ' Works';
    document.getElementById('panel-year').textContent = blob.dataset.years || '2022-2026';

    const works = JSON.parse(blob.dataset.works);
    // Collect all photo items for the viewer
    const photoItems = works.filter(w => w.photo).map(w => w.photo);

    // Split a section into recent and earlier work (works marked "recent": true).
    const hasRecent = works.some(w => w.recent);
    const hasEarlier = works.some(w => !w.photo && !w.recent);
    const splitSection = hasRecent && hasEarlier;
    let earlierShown = false;

    worksGrid.innerHTML = works.map((w, i) => {
      const n = String(i + 1).padStart(2, '0');
      const isEarlier = splitSection && !w.recent;
      let heading = '';
      if (splitSection && i === 0) heading = `<div class="works-group-label" role="heading" aria-level="2">Recent work</div>`;
      if (isEarlier && !earlierShown) { earlierShown = true; heading = `<div class="works-group-label works-group-earlier" role="heading" aria-level="2">Earlier work</div>`; }
      return heading + renderWork(w, n, isEarlier, i);
    }).join('');

    function renderWork(w, n, isEarlier, i) {
      if (w.photo) {
        return `<div class="work-card photo-card" data-photo-index="${i}"
                     style="background-image:url('${w.photo}')">
                  <div class="photo-card-overlay">
                    <span class="photo-card-num">${n}</span>
                    <span class="photo-card-cta">View ↗</span>
                  </div>
                </div>`;
      }
      if (w.project) {
        return `<div class="work-card featured${isEarlier ? ' earlier' : (splitSection ? ' recent' : '')}" role="link" tabindex="0" data-project="${w.project}"
                     data-play="${w.play || ''}" data-github="${w.github || ''}"
                     data-title="${w.title}" data-desc="${w.desc || ''}"
                     data-year="${w.year}" data-img="${w.img || ''}">
                  <div class="work-card-ghost" aria-hidden="true">${n}</div>
                  <div class="work-card-body">
                    <div class="work-card-title" role="heading" aria-level="3">${w.title}</div>
                    ${PROJECT_DATA[w.project]?.summary ? `<p class="work-card-summary">${PROJECT_DATA[w.project].summary}</p>` : ''}
                    ${w.status ? `<div class="work-status"><span class="work-status-badge"><span aria-hidden="true">✦</span> IN PROGRESS</span><span class="work-status-date">Expected completion · ${w.expected}</span></div>` : ''}
                    <div class="work-card-year">${w.year}</div>
                    <div class="work-card-cta" aria-hidden="true">${w.play && w.play !== '#' ? 'Try prototype ↗' : 'View project ↗'}</div>
                  </div>
                </div>`;
      }
      return `<div class="work-card">
                <div class="work-card-ghost">${n}</div>
                <div class="work-card-title">${w.title}</div>
                <div class="work-card-year">${w.year}</div>
              </div>`;
    }

    // Wire photo card clicks → open photo viewer
    if (photoItems.length > 0) {
      worksGrid.querySelectorAll('.photo-card').forEach(card => {
        card.addEventListener('click', () => openPhotoViewer(parseInt(card.dataset.photoIndex)));
      });
    }

    flyBlob(blob);
  });
});

const projPanel = document.getElementById('proj-panel');
const projBack = document.getElementById('proj-back');
let gameFrame = document.getElementById('game-frame');
const gamePH = document.getElementById('game-placeholder');
const gameExtLink = document.getElementById('game-external');
const demoImage = document.getElementById('demo-image');
const demoEnlarge = document.getElementById('demo-enlarge');
const liveOpen = document.getElementById('live-open');

// Gallery state
let galleryImages = [];
let galleryCaptions = [];
let galleryAlts = [];         // what the pictures without a caption show, for screen readers
let galleryPosters = {};
let galleryIndex  = 0;
let galleryWanted = null;     // the picture asked for, while it loads or others still move
let galleryRequest = 0;
let galleryMotion = [];       // pictures on their way through the frame
let galleryTimer  = null;
let galleryManual = false;
let galleryPending = null;
let projectOpened = 0;
const isClip = src => /\.(mov|mp4|webm)$/i.test(src || '');
const stillOf = (src, posters) => isClip(src) ? posters?.[src] : src;      // a clip has a still picture to stand for it
const galleryHint = document.querySelector('.proj-controls-hint');
const mediaWrap = document.querySelector('.proj-play-wrap');
let demoVideo;
function newProjectVideo() {
  demoVideo = document.createElement('video');
  demoVideo.className = 'demo-video';
  demoVideo.controls = true;
  demoVideo.playsInline = true;
  demoVideo.preload = 'metadata';
  demoVideo.hidden = true;
  mediaWrap.append(demoVideo);
}
newProjectVideo();
function clearProjectVideo() {
  demoVideo.pause();
  demoVideo.hidden = true;
  demoVideo.onended = null;
  demoVideo.controls = true;
  demoVideo.muted = false;
  demoVideo.removeAttribute('src');
  demoVideo.removeAttribute('poster');
  demoVideo.load();
}
gamePH.classList.add('hidden');
function fitRotatedHardware() {
  const rotated = demoImage.classList.contains('hardware-rotated');
  demoImage.style.width = rotated ? Math.max(1, mediaWrap.clientHeight - 64) + 'px' : '';
  demoImage.style.height = rotated ? Math.max(1, mediaWrap.clientWidth - 100) + 'px' : '';
}
new ResizeObserver(fitRotatedHardware).observe(mediaWrap);

// The next picture is loaded first. Then it and the one on show move on
// together through the frame, with the line of text under them.
function showGalleryFrame(idx, still = false) {
  const count = galleryImages.length;
  if (!count) return;
  if (liveState === 'loading' && !still) endLive();      // another picture instead
  const at = ((idx % count) + count) % count;
  const empty = demoVideo.hidden && !demoImage.classList.contains('active');
  document.querySelectorAll('.gallery-dot').forEach((d, i) => d.classList.toggle('active', i === at));
  if (still) {                  // changed behind the full-screen viewer
    finishGallery();
    changePicture(at, 0);
    return;
  }
  galleryWanted = idx;
  if (galleryMotion.length) {   // let this movement run out, faster, and go on from there
    galleryMotion.forEach(a => a.updatePlaybackRate(2.4));
    return;
  }
  const request = ++galleryRequest;
  if (at === galleryIndex && !empty) {
    galleryWanted = null;
    startGalleryAuto();
    return;
  }
  loadStill(at).then(() => {
    if (request !== galleryRequest) return;
    // The first picture rides in with the page. If it loads later, it slides in by itself.
    const late = performance.now() - projectOpened > 600;
    changePicture(at, empty ? Number(late) : Math.sign(idx - galleryIndex));
  });
}
function loadStill(at) {
  const still = stillOf(galleryImages[at % galleryImages.length], galleryPosters);
  return still ? loadPicture(still).catch(() => {}) : Promise.resolve();
}
const pictureText = at => galleryCaptions[at] || galleryAlts[at] || '';
function changePicture(at, by) {
  const src = galleryImages[at], clip = isClip(src), caption = pictureText(at);
  const slide = by && !calm.matches, before = mediaWrap.offsetHeight;
  const leaving = slide ? takePictureOut() : null;
  galleryIndex = at;
  galleryWanted = null;

  clearProjectVideo();
  demoImage.classList.toggle('active', !clip);
  demoImage.classList.toggle('hardware-rotated', src === 'images/weather-hardware.png');
  fitRotatedHardware();
  demoEnlarge.hidden = clip;
  offerLive(at);
  clearTimeout(galleryPending);
  gamePH.classList.add('hidden');
  const external = document.getElementById('game-external');
  external.parentElement.style.display = clip ? '' : 'none';
  if (clip) {
    demoImage.removeAttribute('src');
    demoVideo.hidden = false;
    if (galleryPosters[src]) demoVideo.poster = galleryPosters[src];
    demoVideo.setAttribute('aria-label', caption || 'Project video ' + (at + 1));
    demoVideo.src = src;
    if (!galleryManual) {
      // In a gallery that runs by itself a clip plays like a GIF, muted and
      // without controls; the next picture follows when it ends.
      demoVideo.controls = false;
      demoVideo.muted = true;
      demoVideo.onended = () => showGalleryFrame(galleryIndex + 1);
      demoVideo.play().catch(() => { demoVideo.controls = true; });
    }
    external.href = src;
    external.textContent = 'Video not playing? Open the original file ↗';
  } else {
    demoImage.onload = placeEnlarge;
    demoImage.src = src;
    demoImage.alt = caption || 'Project image ' + (at + 1);
    placeEnlarge();
  }

  const far = slide ? by * (mediaWrap.clientWidth + 24) : 0;
  const timing = {duration: 1000, easing: FILM, fill: 'both'};
  const text = galleryCaptions.length ? changeLine(galleryHint, galleryLine(at), far, {...timing, delay: 50}) : [];
  if (!slide) { startGalleryAuto(); return; }

  const after = mediaWrap.offsetHeight;
  const move = (el, from, to) => el.animate([{translate: from + 'px 0'}, {translate: to + 'px 0'}], timing);
  galleryMotion = [move(clip ? demoVideo : demoImage, far, 0), move(demoEnlarge, far, 0), move(liveOpen, far, 0), ...text];
  if (leaving) galleryMotion.push(move(leaving, 0, -far));
  // Where the frame takes the height of its picture, it grows or shrinks on the way.
  if (after !== before && !frameIsFixed())
    galleryMotion.push(mediaWrap.animate([{height: before + 'px'}, {height: after + 'px'}], timing));
  const request = galleryRequest;
  Promise.allSettled(galleryMotion.map(a => a.finished)).then(() => {
    if (request !== galleryRequest) return;
    const next = galleryWanted;
    finishGallery();
    if (next === null) startGalleryAuto(); else showGalleryFrame(next);
  });
}
// What is in the frame goes into a layer of its own, to leave while the next one arrives.
function takePictureOut() {
  let layer = null;
  if (!demoVideo.hidden) {
    layer = demoVideo;                // the clip itself: it stops and goes
    layer.pause();
    layer.onended = null;
    newProjectVideo();
  } else if (demoImage.classList.contains('active')) {
    layer = document.createElement('div');
    layer.append(demoImage.cloneNode(), demoEnlarge.cloneNode(true), liveOpen.cloneNode(true));
    layer.querySelectorAll('[id]').forEach(el => el.removeAttribute('id'));
    mediaWrap.append(layer);
  }
  if (layer) {
    layer.classList.add('gallery-leaving');
    layer.inert = true;
  }
  return layer;
}
const frameIsFixed = () => getComputedStyle(mediaWrap).flexGrow !== '0';      // or else it takes the height of its picture
function finishGallery() {
  ++galleryRequest;
  galleryWanted = null;
  galleryMotion.forEach(a => a.cancel());
  galleryMotion = [];
  projPanel.querySelectorAll('.gallery-leaving, .proj-controls-hint .is-leaving').forEach(el => el.remove());
  placeEnlarge();
}
function stepGallery(by) {
  stopGalleryAuto();
  const count = galleryImages.length, idx = (galleryWanted ?? galleryIndex) + by, at = ((idx % count) + count) % count;
  showGalleryFrame(idx);
  document.getElementById('say').textContent = `${at + 1} of ${count}. ${pictureText(at)}`;
}

// At rest: the next picture loads, and where the gallery runs by itself it follows in a while.
function startGalleryAuto() {
  stopGalleryAuto();
  if (galleryImages.length < 2 || lightbox.open || !projPanel.classList.contains('active')) return;
  loadStill(galleryIndex + 1);
  if (galleryManual) return;
  if (isClip(galleryImages[galleryIndex])) return;      // a playing clip moves on by itself when it ends
  galleryTimer = setTimeout(() => showGalleryFrame(galleryIndex + 1), 3200);
}
function stopGalleryAuto() {
  clearTimeout(galleryTimer);
  galleryTimer = null;
}

let frameFallback, projectCleanup;
// Navigate the preview without adding browser history entries, so Back
// closes the project instead of stepping back inside the embedded game.
function setFrameSrc(url) {
  const target = url || 'about:blank';
  gameFrame.inert = !url;                     // an empty frame is no place to stop at
  try { gameFrame.contentWindow.location.replace(target); }
  catch (e) { gameFrame.src = target; }
}
// Every visit gets a frame of its own: a step back in the browser history
// would empty a shared one while its page is still on the way out.
function newFrame() {
  const old = gameFrame;
  gameFrame = old.cloneNode();
  gameFrame.removeAttribute('src');
  old.replaceWith(gameFrame);
  hideCursorOver(gameFrame);
}

// ── The finished site inside the project page ────────────────
// A picture that stands for a page of the site (PROJECT_DATA, `live`) has a
// button. That page loads behind the picture first. Then the two move on
// through the frame like any two pictures, while the frame opens to the width
// of the screen and the text makes room.
let liveProject = null;       // the open project, if its site can be tried here
let liveState = '';           // '', 'loading', 'on' or 'leaving'
let liveRequest = 0;
let liveMotion = [];
let liveSettled = null;       // what follows when the movement ends
const infoCol = projPanel.querySelector('.proj-info-col');
const projLayout = projPanel.querySelector('.proj-layout');
const livePage = at => liveProject?.livePages[liveProject.live[at]];
const galleryLine = at => galleryCaptions.length ? `${at + 1} / ${galleryImages.length} · ${galleryCaptions[at] || ''}` : '';

function offerLive(at) {
  const page = livePage(at);
  liveOpen.hidden = !page;
  if (page && liveState !== 'loading') liveOpen.lastElementChild.textContent = page.button;
}
// GitHub Pages publishes the whole repository of the site, with the site in its
// docs folder. If it ever publishes that folder itself, the pages move up one level.
let liveRoot = null;
async function liveAddress(name) {
  const {site} = liveProject;
  liveRoot ??= fetch(site + 'map/', {method: 'HEAD'}).then(r => r.ok ? site : site + 'docs/', () => site + 'docs/');
  return await liveRoot + name + '/';
}
// Resolves once the site has something to show. Online it shares its address with
// this page, so it can be looked at. Elsewhere its load event has to do.
function liveReady(frame, drawn) {
  return new Promise(ready => {
    const limit = setTimeout(ready, 10000);
    frame.onload = () => {
      const inside = frame.contentDocument;
      if (inside?.URL === 'about:blank') return;
      // Going from page to page in there adds no steps here: Back leads out of it.
      if (inside) frame.contentWindow.history.pushState = frame.contentWindow.history.replaceState;
      (function look() {
        if (inside && !inside.querySelector(drawn)) { setTimeout(look, 100); return; }
        setTimeout(() => { clearTimeout(limit); ready(); }, inside ? 400 : 1000);
      })();
    };
  });
}

async function openLive() {
  const page = livePage(galleryIndex);
  if (liveState || !page) return;
  if (galleryMotion.length) finishGallery();
  liveState = 'loading';
  const request = ++liveRequest;
  liveOpen.style.minWidth = liveOpen.offsetWidth + 'px';
  liveOpen.setAttribute('aria-busy', 'true');
  liveOpen.lastElementChild.textContent = 'Loading…';
  // The site opens in English, like this page, unless it was read in French before.
  try { localStorage.getItem('atlas-lang') ?? localStorage.setItem('atlas-lang', 'EN'); } catch (e) {}

  newFrame();
  gameFrame.title = document.getElementById('proj-title').textContent + ', live site';
  const {frame} = livePlaces().site;           // it loads at the size it will have
  gameFrame.style.cssText = `width:${frame.width - 2}px;height:${frame.height - 2}px`;
  const address = await liveAddress(liveProject.live[galleryIndex]);
  if (request !== liveRequest) return;
  setFrameSrc(address);
  await Promise.all([liveReady(gameFrame, page.drawn), loadStill(galleryIndex)]);
  await sleep(projectOpened + 1300 - performance.now());      // the project itself comes to rest first
  if (request !== liveRequest) return;

  // Opened by its address, the site can be ready before the picture is in its place.
  if (galleryMotion.length || !demoImage.classList.contains('active')) showGalleryFrame(galleryIndex, true);
  liveState = 'on';
  recordLive();
  projBack.textContent = '← Pictures';
  moveLive(true, () => {
    restLive();
    gameFrame.style.cssText = '';
    gameFrame.focus({preventScroll: true});
    if (document.elementFromPoint(mx, my) === gameFrame) hidePortfolioCursor();
  });
}
function closeLive() {
  if (liveState !== 'on') return;
  if (liveMotion.length) {       // still on its way in: let that run out, faster, and go back from there
    liveMotion.forEach(a => a.updatePlaybackRate(2.4));
    liveSettled = closeLive;
    return;
  }
  liveState = 'leaving';
  projBack.textContent = '← Works';
  moveLive(false, () => {
    endLive();
    liveOpen.focus({preventScroll: true});
  });
}
// Puts the pictures back at once, whatever the site was doing.
function endLive() {
  if (!liveState) return;
  ++liveRequest;
  liveState = '';
  liveSettled = null;
  settleLive();
  gameFrame.style.cssText = '';
  newFrame();                    // the site goes, and its sound with it
  projPanel.classList.remove('is-live');
  infoCol.style.cssText = '';
  projBack.textContent = '← Works';
  restLive();
  changeLine(galleryHint, galleryLine(galleryIndex));
}
function restLive() {            // the button is not busy any more
  liveOpen.removeAttribute('aria-busy');
  liveOpen.style.minWidth = '';
  offerLive(galleryIndex);
}

// Where the frame, the line under it and the project's text are, first with the
// pictures and then with the site. The page is left as it was found.
function livePlaces() {
  const was = projPanel.classList.contains('is-live'), top = projLayout.scrollTop, line = [...galleryHint.childNodes];
  const places = () => ({frame: mediaWrap.getBoundingClientRect(), line: galleryHint.getBoundingClientRect(), info: infoCol.getBoundingClientRect()});
  projPanel.classList.remove('is-live');
  infoCol.style.cssText = '';
  changeLine(galleryHint, galleryLine(galleryIndex));
  placeEnlarge();
  const pictures = places(), {left, top: y, width, height} = pictures.info;
  // The text keeps its size and its place while it is away, and so where it was scrolled to.
  infoCol.style.cssText = `left:${left}px;top:${y}px;width:${width}px;height:${height}px`;
  projPanel.classList.add('is-live');
  changeLine(galleryHint, livePage(galleryIndex).line);
  const site = places();
  if (!was) {
    projPanel.classList.remove('is-live');
    infoCol.style.cssText = '';
  }
  galleryHint.replaceChildren(...line);
  projLayout.scrollTop = top;
  return {pictures, site};
}
// Both ways the movement runs on the wide page, so the site is never resized on
// the way: only the opening it is seen through grows or shrinks.
function moveLive(opening, settled) {
  const {pictures, site} = livePlaces(), small = pictures.frame, wide = site.frame;
  const picture = document.createElement('div');
  picture.className = 'gallery-leaving';
  picture.inert = true;
  picture.append(...[...mediaWrap.children].filter(el => el.matches('.demo-image, .demo-enlarge, .live-open, .gallery-dots')).map(el => el.cloneNode(true)));
  picture.querySelectorAll('[id]').forEach(el => el.removeAttribute('id'));
  picture.style.cssText = `inset:auto;left:${small.left - wide.left}px;top:${small.top - wide.top}px;width:${small.width - 2}px;height:${small.height - 2}px`;
  mediaWrap.append(picture);
  projPanel.classList.add('is-live', 'is-moving');
  infoCol.style.cssText = `left:${pictures.info.left}px;top:${pictures.info.top}px;width:${pictures.info.width}px;height:${pictures.info.height}px`;
  liveSettled = settled;

  const text = opening ? livePage(galleryIndex).line : galleryLine(galleryIndex);
  const far = small.right - wide.left + 24, timing = {duration: calm.matches ? 0 : 1100, easing: FILM, fill: 'both'};
  // From how things are with the pictures to how they are with the site, or back.
  const move = (el, from, to) => el.animate(opening ? [from, to] : [to, from], timing);
  const at = (x, y = 0) => ({translate: `${x}px ${y}px`});
  const edges = [small.top - wide.top, wide.right - small.right, wide.bottom - small.bottom, small.left - wide.left].map(px => px + 'px').join(' ');
  const beside = pictures.info.left > small.right, aside = pictures.line.left - site.line.left;
  liveMotion = [
    move(mediaWrap, {clipPath: `inset(${edges} round 4px)`}, {clipPath: 'inset(0px 0px 0px 0px round 4px)'}),
    move(picture, at(0), at(-far)),
    move(gameFrame, at(far), at(0)),
    move(infoCol, at(0), beside ? at(innerWidth - pictures.info.left) : at(0, innerHeight - pictures.info.top)),
    // The line is seen through the same opening, clear of the text beside it.
    move(galleryHint, {...at(aside, pictures.line.top - site.line.top), clipPath: `inset(0px ${site.line.right + aside - small.right}px -9em 0px)`}, {...at(0), clipPath: 'inset(0px 0px -9em 0px)'}),
    ...changeLine(galleryHint, text, opening ? far : -far, timing)
  ];
  // The picture's line keeps the width it has under the picture, or it would run into the other one.
  galleryHint.children[opening ? 0 : 1].style.width = pictures.line.width + 'px';
  const motion = liveMotion;
  Promise.allSettled(motion.map(a => a.finished)).then(() => { if (motion === liveMotion) settleLive(); });
}
function settleLive() {
  if (!liveMotion.length) return;
  liveMotion.forEach(a => a.cancel());
  liveMotion = [];
  projPanel.classList.remove('is-moving');
  projPanel.querySelectorAll('.gallery-leaving, .proj-controls-hint .is-leaving').forEach(el => el.remove());
  const settled = liveSettled;
  liveSettled = null;
  settled?.();
}
window.addEventListener('resize', settleLive);

liveOpen.addEventListener('click', openLive);
liveOpen.addEventListener('mouseenter', () => { ring.style.width = '50px'; ring.style.height = '50px'; });
liveOpen.addEventListener('mouseleave', () => { ring.style.width = '34px'; ring.style.height = '34px'; });

function cancelProjectCallbacks() {
  clearTimeout(galleryPending);
  clearTimeout(frameFallback);
  clearTimeout(projectCleanup);
  gameFrame.onload = null;
}
function openProject(card) {
  setProjectHash(card.dataset.project);
  cancelProjectCallbacks();
  endLive();
  projPanel.querySelector('.proj-layout').scrollTop = 0;
  projPanel.querySelector('.proj-info-col').scrollTop = 0;
  const projectId = card.dataset.project || '';
  const play      = card.dataset.play    || '';
  const github    = card.dataset.github || PROJECT_DATA[projectId]?.github || '#';
  const title     = card.dataset.title   || '';
  const desc      = card.dataset.desc    || '';
  const year      = card.dataset.year    || '';
  const data      = PROJECT_DATA[projectId] || {};
  projPanel.classList.toggle('immersive-project', projectId === 'cornerset');
  projPanel.classList.toggle('map-project', ['archipelago', 'accessibleweather'].includes(projectId));
  projPanel.classList.toggle('weather-project', projectId === 'accessibleweather');
  projPanel.classList.remove('details-open');
  const toggle = document.getElementById('project-details-toggle');
  toggle.setAttribute('aria-expanded', 'false');
  toggle.textContent = 'About this project';
  const journal = document.getElementById('project-journal');
  journal.hidden = !data.journal;
  if (data.journal) journal.href = data.journal;
  const resource = document.getElementById('project-resource');
  resource.hidden = !data.resource;
  if (data.resource) { resource.href = data.resource; resource.textContent = data.resourceLabel; }

  const facts = PROJECT_FACTS[projectId] || {};
  const labels = {type: 'Project type', context: 'Context', role: 'My contribution', tools: 'Tools', assets: 'Assets', completion: 'Expected completion'};
  const factsEl = document.getElementById('project-facts');
  factsEl.replaceChildren();
  Object.entries(facts).forEach(([key, value]) => {
    const dt = document.createElement('dt'); dt.textContent = labels[key];
    const dd = document.createElement('dd'); dd.textContent = value;
    factsEl.append(dt, dd);
  });
  changeLine(galleryHint,
    projectId === 'cornerset' ? 'Interactive prototype · payments are simulated' :
    data.gallery && data.captions ? `1 / ${data.gallery.length} · ${data.captions[0]}` :
    data.gallery ? (data.gallery.length > 1 ? 'Use the arrows to browse project images' : '') :
    play && play !== '#' ? 'See the game instructions for controls' : '');


  document.getElementById('proj-title').textContent    = title;
  document.getElementById('proj-desc').innerHTML       = desc;
  document.getElementById('proj-tag').textContent      = data.tag || `Game · ${year}`;
  document.getElementById('proj-process').innerHTML    = data.process || '';
  document.getElementById('proj-reflection').innerHTML = data.reflection || '';
  document.getElementById('proj-systems-label').textContent = data.systemsLabel || 'Game Modes';

  // GitHub link: hide entirely when project has no public repo
  const ghLink = document.getElementById('proj-gh-link');
  ghLink.textContent = data.githubLabel || 'View on GitHub ↗';
  if (data.noGithub || !github || github === '#') {
    ghLink.style.display = 'none';
  } else {
    ghLink.style.display = '';
    ghLink.href = github;
  }

  // Modes list
  const modesList    = document.getElementById('proj-modes-list');
  const modesSection = modesList.closest('.proj-modes');
  const modes = data.modes || [];
  if (modes.length > 0) {
    modesList.innerHTML = modes.map(m =>
      `<li><em>${m.n}</em> ${m.title}${m.sub ? ` <span>(${m.sub})</span>` : ''}</li>`
    ).join('');
    modesSection.style.display = '';
  } else {
    modesSection.style.display = 'none';
  }

  // Reset media area
  clearTimeout(galleryPending);
  clearProjectVideo();
  galleryManual = !!data.manualGallery;
  stopGalleryAuto();
  finishGallery();
  setFrameSrc('');
  demoEnlarge.hidden = true;
  liveOpen.hidden = true;
  liveProject = data.site ? data : null;
  demoImage.classList.remove('active');
  demoImage.removeAttribute('src');
  projPanel.classList.toggle('has-gallery', !!data.gallery);
  projPanel.classList.toggle('has-live', !!liveProject);
  gamePH.classList.toggle('hidden', !!data.gallery);
  gamePH.querySelector('span').textContent = 'Loading…';

  // Remove old gallery nav if any
  document.querySelectorAll('.gallery-nav, .gallery-dots').forEach(el => el.remove());

  const ghExternal = document.getElementById('game-external');

  if (data.gallery && data.gallery.length > 0) {
    // ── Image gallery mode ──────────────────────────────────────
    galleryImages = data.gallery;
    galleryCaptions = data.captions || [];
    galleryAlts = data.alts || [];
    galleryPosters = data.posters || {};
    galleryIndex  = 0;

    // Build dot indicators
    const dots = document.createElement('div');
    dots.className = 'gallery-dots';
    dots.innerHTML = galleryImages.map((_,i) =>
      `<span class="gallery-dot${i===0?' active':''}"></span>`).join('');
    document.querySelector('.proj-play-wrap').appendChild(dots);

    // Build prev/next arrows
    const nav = document.createElement('div');
    nav.className = 'gallery-nav';
    nav.hidden = galleryImages.length < 2;
    nav.innerHTML = `<button class="gal-prev" aria-label="Previous picture">&#8592;</button><button class="gal-next" aria-label="Next picture">&#8594;</button>`;
    document.querySelector('.proj-play-wrap').appendChild(nav);

    nav.querySelector('.gal-prev').addEventListener('click', () => stepGallery(-1));
    nav.querySelector('.gal-next').addEventListener('click', () => stepGallery(1));

    projectOpened = performance.now();
    showGalleryFrame(0);
    galleryPending = setTimeout(() => gamePH.classList.remove('hidden'), 1200);      // a slow connection: say so

  } else if (play && play !== '#') {
    // ── Iframe / playable mode ──────────────────────────────────
    ghExternal.parentElement.style.display = '';
    ghExternal.href = play;
    ghExternal.textContent = 'Open in new tab ↗';
    newFrame();
    gameFrame.title = title;
    galleryPending = setTimeout(() => {
      setFrameSrc(play);
      const hide = () => gamePH.classList.add('hidden');
      gameFrame.onload = hide;
      frameFallback = setTimeout(hide, 5000);
    }, 700);          // when the page has almost come to rest
  } else {
    ghExternal.parentElement.style.display = '';
    ghExternal.href = github !== '#' ? github : '#';
    ghExternal.textContent = github !== '#' ? 'View on GitHub ↗' : 'Preview unavailable';
    gamePH.querySelector('span').textContent = 'Playable demo not embedded';
  }

  // The list moves on to the left as the project follows it in from the right.
  panel.classList.add('is-behind');
  projPanel.offsetWidth;            // a side panel for details takes its place first, unseen
  projPanel.classList.add('active');
}

function closeProject() {
  setProjectHash(null);
  cancelProjectCallbacks();
  if (liveState === 'loading') endLive();
  stopGalleryAuto();
  demoVideo.pause();
  panel.classList.remove('is-behind');
  projPanel.classList.remove('active');
  projectCleanup = setTimeout(() => {
    endLive();
    finishGallery();
    clearProjectVideo();
    demoEnlarge.hidden = true;
    liveOpen.hidden = true;
    setFrameSrc('');
    demoImage.classList.remove('active');
    demoImage.removeAttribute('src');
    gamePH.classList.add('hidden');
    gamePH.querySelector('span').textContent = 'Loading game…';
    document.querySelectorAll('.gallery-nav, .gallery-dots').forEach(el => el.remove());
    galleryImages = [];
  }, 1000);
}

projBack.addEventListener('click', () => { if (liveState === 'on') closeLive(); else closeProject(); });
projBack.addEventListener('mouseenter', () => {
  ring.style.width = '50px';
  ring.style.height = '50px';
});
projBack.addEventListener('mouseleave', () => {
  ring.style.width = '34px';
  ring.style.height = '34px';
});

document.addEventListener('click', e => {
  const card = e.target.closest('.work-card.featured');
  if (card) openProject(card);
});
// Pointing at a project loads its first picture, so it can ride in with the page.
document.addEventListener('pointerover', e => {
  const card = e.target.closest?.('.work-card.featured');
  if (!card || card.dataset.warm) return;
  card.dataset.warm = '1';
  const data = PROJECT_DATA[card.dataset.project], still = stillOf(data?.gallery?.[0], data?.posters);
  if (still) loadPicture(still).catch(() => {});
});


// ── Photo viewer panel ───────────────────────────────────────
const photoPanel   = document.getElementById('photo-panel');
const photoBack    = document.getElementById('photo-back');
// Three collections. Each photo: file name in images/photos/, width, height,
// a name that only screen readers say (it never shows on the page), then its
// place in the mosaic (left, top, width, height in %) on a wide screen and on
// a phone.
const PHOTO_SETS = [
  {
    ratio: 1.4358, phoneRatio: 0.4577,
    photos: [
      ['deer', 2200, 1467, 'Two deer under the trees', [23.747, 50.796, 51.406, 49.205], [0, 0, 100, 30.516]],
      ['green-windows', 2200, 1467, 'Trees behind a wall of windows', [0, 0, 25.183, 24.106], [0, 31.294, 68.052, 20.768]],
      ['red-leaf', 1467, 2200, 'A butterfly on a red leaf', [26.083, 0, 22.986, 49.504], [69.752, 31.294, 30.248, 20.768]],
      ['golden-forest', 2200, 1467, 'Sunlight through an autumn forest', [49.969, 0, 25.184, 24.105], [0, 52.841, 49.15, 14.999]],
      ['falls', 2200, 1467, 'The edge of the falls', [76.053, 0, 23.947, 22.922], [50.85, 52.841, 49.15, 14.999]],
      ['painted-deer', 2200, 1467, 'A deer and bamboo painted on gold', [0, 25.399, 25.183, 24.105], [0, 68.617, 49.15, 14.999]],
      ['ice-and-mist', 2200, 1467, 'Ice and mist over the river', [49.969, 25.397, 25.184, 24.105], [50.85, 68.617, 49.15, 14.999]],
      ['butterflies', 2200, 1467, 'Two butterflies', [76.053, 24.214, 23.947, 22.922], [0, 84.394, 51.141, 15.606]],
      ['spoonbill', 1467, 2200, 'A spoonbill cleaning its feathers', [0, 50.796, 22.847, 49.205], [52.841, 84.394, 22.729, 15.606]],
      ['red-birds', 1467, 2200, 'Three red birds in the water', [76.053, 48.427, 23.947, 51.573], [77.271, 84.394, 22.729, 15.606]]
    ]
  },
  {
    ratio: 1.4549, phoneRatio: 0.1967,
    photos: [
      ['kitchen-light', 1467, 2200, 'Cooking in a beam of light', [17.583, 0, 33.963, 74.127], [0, 0, 100, 29.507]],
      ['scooters', 1467, 2200, 'Scooters at a crossing', [0, 0, 16.683, 36.409], [0, 29.841, 49.15, 14.501]],
      ['street-reflection', 1467, 2200, 'A building reflected in the street', [52.445, 0, 14.489, 31.62], [50.85, 29.841, 49.15, 14.501]],
      ['low-sun', 2200, 1486, 'Low sun over the road', [67.834, 0, 32.166, 31.62], [0, 44.677, 67.773, 9.007]],
      ['ferry', 1467, 2200, 'Low sun through a boat window', [0, 37.718, 16.683, 36.409], [69.473, 44.677, 30.527, 9.007]],
      ['corner-deli', 1467, 2200, 'A corner café and deli', [52.445, 32.93, 14.273, 31.146], [0, 54.018, 30.248, 8.924]],
      ['abandoned-hall', 2200, 1467, 'An abandoned hall', [67.618, 32.93, 32.382, 31.409], [31.948, 54.018, 68.052, 8.924]],
      ['yellow-alley', 1320, 2200, 'A rider passing a yellow alley', [52.445, 65.385, 14.273, 34.615], [0, 63.276, 29.976, 9.828]],
      ['under-the-bridge', 1467, 2200, 'The city from under a bridge', [67.618, 65.649, 15.74, 34.351], [31.676, 63.276, 33.31, 9.828]],
      ['old-street', 1467, 2200, 'Walking down an old street', [84.258, 65.649, 15.742, 34.351], [66.687, 63.276, 33.313, 9.828]],
      ['restaurant-bar', 2200, 1467, 'A window at the restaurant-bar', [0, 75.436, 25.324, 24.564], [0, 73.438, 100, 13.113]],
      ['window-seats', 2200, 1467, 'People sitting by the window', [26.224, 75.436, 25.322, 24.564], [0, 86.886, 100, 13.114]]
    ]
  },
  {
    ratio: 1.3165, phoneRatio: 0.3322,
    photos: [
      ['snow-lamp', 2200, 1467, 'Three people in the snow at dusk', [0, 0, 50.199, 44.059], [0, 0, 100, 22.146]],
      ['red-plaid', 2200, 1467, 'Three men in red plaid jackets in the snow', [51.099, 0, 33.232, 29.167], [0, 22.71, 68.054, 15.071]],
      ['fish-lantern', 1467, 2200, 'A fish lantern against a glass building', [85.23, 0, 14.77, 29.167], [69.754, 22.71, 30.246, 15.071]],
      ['tall-cloud', 1467, 2200, 'A tall cloud above a blurred green bank', [51.099, 30.352, 24.001, 47.397], [0, 38.346, 32.2, 16.045]],
      ['tree-house', 1467, 2200, 'A small house in a Christmas tree', [75.999, 30.352, 24.001, 47.397], [33.9, 38.346, 32.2, 16.045]],
      ['headlights', 1467, 2200, 'Headlights in the snow', [0, 45.244, 18.78, 37.088], [67.8, 38.346, 32.2, 16.045]],
      ['sheep-walk', 2200, 1467, 'Two people walking sheep in a park', [19.68, 45.244, 30.518, 26.785], [0, 54.955, 49.15, 10.885]],
      ['dusk-tree', 2200, 1467, 'The last light behind a tree', [19.68, 73.214, 30.518, 26.785], [50.85, 54.955, 49.15, 10.885]],
      ['knights', 2200, 1467, 'Two knights in the smoke', [0, 83.516, 18.78, 16.483], [0, 66.405, 100, 22.146]],
      ['window', 2200, 1467, 'A small child looking in through a window', [51.099, 78.933, 24.002, 21.066], [0, 89.115, 49.152, 10.885]],
      ['harbour', 2200, 1467, 'Two people cycling along a small harbour', [76, 78.933, 24, 21.066], [50.852, 89.115, 49.148, 10.885]]
    ]
  }
];
const photoViewer  = photoPanel.querySelector('.photo-viewer');
const photoWrap    = photoPanel.querySelector('.photo-main-wrap');
const photoText    = photoPanel.querySelector('.photo-meta-col');
const photoMosaic  = document.getElementById('photo-mosaic');
const photoCounter = document.getElementById('photo-counter');
const photoThumbRow= document.getElementById('photo-thumb-row');
const photoFile = (photo, small) => `images/photos/${photo[0]}${small ? '-s' : ''}.jpg`;

let photoSet = 0;
let photoNext = null;       // a collection asked for while the photos were still moving
let photoHeld = null;       // photos lifted off the page, waiting for the next ones to load
let photoMotion = [];       // the movements under way, one per photo
let photoRequest = 0;
function finishPhotoMotion() {
  ++photoRequest;
  photoNext = photoHeld = null;
  photoMotion.forEach(a => a.finish());
  photoMotion = [];
  photoWrap.querySelectorAll('.is-leaving').forEach(layer => layer.remove());
}
function markPhotoSet(at) {
  photoCounter.textContent = String(at + 1).padStart(2, '0') + ' / ' + String(PHOTO_SETS.length).padStart(2, '0');
  photoThumbRow.querySelectorAll('.ph-thumb').forEach((t, i) => {
    t.classList.toggle('active', i === at);
    t.setAttribute('aria-pressed', String(i === at));
  });
}
function photoTile(photo, i) {
  const tile = document.createElement('button');
  tile.type = 'button';
  tile.className = 'photo-tile';
  tile.setAttribute('aria-label', 'Enlarge: ' + photo[3]);
  ['x', 'y', 'w', 'h'].forEach((k, n) => {
    tile.style.setProperty('--' + k, photo[4][n] + '%');
    tile.style.setProperty('--phone-' + k, photo[5][n] + '%');
  });
  const img = document.createElement('img');
  img.width = photo[1]; img.height = photo[2]; img.alt = ''; img.draggable = false; img.decoding = 'sync';
  img.src = photoFile(photo, true);
  tile.append(img);
  tile.addEventListener('click', () => openPhoto(i));
  return tile;
}

// The photos travel like film through a viewer. They rise into the page in a
// slow wave; for the next collection the old photos carry on upwards and the
// new ones follow from below, in one movement. Going back runs it downwards.
function showPhotoSet(idx, entering = false) {
  const count = PHOTO_SETS.length, target = ((idx % count) + count) % count;
  markPhotoSet(target);
  if (!entering && photoMotion.length && !photoHeld) {
    photoNext = idx;          // let this movement run out, faster, and go on from there
    photoMotion.forEach(a => a.updatePlaybackRate(2.4));
    return;
  }
  if (!entering && target === photoSet && !photoHeld) return;

  const hadFocus = photoMosaic.contains(document.activeElement);
  const by = !entering && idx < photoSet ? -1 : 1;
  const slide = !calm.matches && (entering || photoHeld?.set !== target);
  if (entering || !slide) finishPhotoMotion();
  const old = slide && !entering ? photoHeld || liftPhotos() : null;
  photoMotion.forEach(a => a.cancel());       // only when the last ones had not set off yet
  photoMotion = [];
  photoHeld = old;
  photoSet = target;
  const request = ++photoRequest;

  const {ratio, phoneRatio, photos} = PHOTO_SETS[photoSet];
  const tiles = photos.map(photoTile);
  photoMosaic.style.setProperty('--ratio', ratio);
  photoMosaic.style.setProperty('--phone-ratio', phoneRatio);
  photoMosaic.replaceChildren(...tiles);
  photoViewer.scrollTop = 0;                  // on a phone the switch sits under the photos
  if (old) old.place();
  if (hadFocus) tiles[0].focus({preventScroll: true});
  if (!slide) return sharpenTiles();

  const group = setOff(old ? old.tiles : [], tiles, by, entering);
  if (entering) group.push(...rise([photoText], 540));      // the text is the last column of the wave
  group.forEach(a => a.pause());
  photoMotion = [...group];
  // Everything waits for the new photos to load, then sets off together.
  const loaded = Promise.all(tiles.map(tile => tile.firstElementChild.decode().catch(() => {})));
  Promise.race([loaded, new Promise(done => setTimeout(done, 2500))]).then(() => {
    if (request !== photoRequest) return;
    photoHeld = null;
    group.forEach(a => a.play());
    Promise.allSettled(group.map(a => a.finished)).then(() => {
      if (request !== photoRequest) return;
      photoMotion = [];
      photoWrap.querySelectorAll('.is-leaving').forEach(layer => layer.remove());
      sharpenTiles();
      if (window.innerWidth > 800) preloadSet(photoSet + 1);
      const next = photoNext;
      photoNext = null;
      if (next !== null) showPhotoSet(next);
    });
  });
}

// Prepares the movement of everything that is, or will be, on the screen.
function setOff(leaving, arriving, by, entering) {
  const screen = window.innerHeight, wall = photoWrap.getBoundingClientRect();
  const look = isNew => tile => {
    const {left, right, top, bottom} = tile.getBoundingClientRect();
    return {tile, isNew, left, right, top, bottom, delay: 0};
  };
  const seen = one => one.bottom > 0 && one.top < screen;
  const old = leaving.map(look(false)).filter(seen), fresh = arriving.map(look(true)).filter(seen);
  // Far enough for the old photos to leave, the new ones to start outside, and
  // a clear space to stay between the two.
  const first = by > 0 ? old : fresh, second = by > 0 ? fresh : old;
  const low = Math.max(0, ...first.map(one => one.bottom)), high = Math.min(screen, ...second.map(one => one.top));
  const far = by * Math.max(screen, low, low - high + 40, screen - high);

  // The wave crosses the wall from one side to the other, and no photo starts
  // before those ahead of it in its own column, so they never run into each other.
  const wave = Math.min(entering ? 320 : 240, wall.width * .2), gap = entering ? 45 : 22;
  const line = [...old, ...fresh].sort((a, b) => a.isNew - b.isNew || (by > 0 ? a.top - b.top : b.bottom - a.bottom));
  line.forEach((one, i) => {
    const x = ((one.left + one.right) / 2 - wall.left) / wall.width;
    one.delay = wave * (by > 0 ? x : 1 - x);
    line.slice(0, i).forEach(ahead => {
      if (ahead.left > one.right - 1 || ahead.right < one.left + 1) return;
      one.delay = Math.max(one.delay, ahead.delay + (ahead.isNew === one.isNew ? gap : 0));
    });
  });
  return line.map(({tile, isNew, delay}) => {
    const path = isNew ? [`translateY(${far}px)`, 'none'] : ['none', `translateY(${-far}px)`];
    const a = tile.animate(path.map(transform => ({transform})), {
      duration: entering ? 1500 : 1100,
      delay: delay + (entering ? 160 : 0),
      easing: entering ? RISE : FILM,
      fill: 'both'
    });
    a.finished.then(() => { if (isNew) a.cancel(); }, () => {});
    return a;
  });
}
// Lifts the photos now on the page into a layer of their own, exactly where they are.
function liftPhotos() {
  const rect = photoMosaic.getBoundingClientRect(), layer = photoMosaic.cloneNode(), tiles = [...photoMosaic.children];
  layer.removeAttribute('id');
  layer.classList.add('is-leaving');
  layer.inert = true;
  // On a phone the text stands under the photos: a copy of what shows of it leaves with them.
  const box = photoText.getBoundingClientRect();
  if (getComputedStyle(photoViewer).display === 'flex' && box.top < window.innerHeight) {
    const copy = photoText.cloneNode(true);
    copy.querySelectorAll('[id]').forEach(el => el.removeAttribute('id'));
    copy.style.cssText = `position:absolute;animation:none;overflow:hidden;left:${box.left - rect.left}px;top:${box.top - rect.top}px;width:${box.width}px;height:${window.innerHeight - box.top}px;-webkit-mask-image:linear-gradient(#000 calc(100% - 56px),transparent);mask-image:linear-gradient(#000 calc(100% - 56px),transparent)`;
    tiles.push(copy);
  }
  layer.append(...tiles);
  return {set: photoSet, tiles, place() {
    if (layer.isConnected) return;
    const wall = photoWrap.getBoundingClientRect();
    layer.style.cssText += `;left:${rect.left - wall.left}px;top:${rect.top - wall.top}px;width:${rect.width}px;height:${rect.height}px`;
    photoWrap.append(layer);
  }};
}
function preloadSet(idx) {
  PHOTO_SETS[idx % PHOTO_SETS.length].photos.forEach(photo => { new Image().src = photoFile(photo, true); });
}
// The small files (1000 px) are enough for most tiles; the full file replaces
// one only where the photo is shown larger than that, as on wide screens.
function sharpenTiles() {
  PHOTO_SETS[photoSet].photos.forEach((photo, i) => {
    const img = photoMosaic.children[i].firstElementChild;
    const shown = img.offsetWidth * (window.devicePixelRatio || 1);
    if (shown < 1.25 * 1000 * Math.min(1, photo[1] / photo[2])) return;
    loadPicture(photoFile(photo)).then(() => {
      img.style.background = `url("${photoFile(photo, true)}") 0 0 / 100% 100%`;
      img.src = photoFile(photo);
    }).catch(() => {});
  });
}

function openPhotoViewer(startIdx) {
  photoThumbRow.innerHTML = PHOTO_SETS.map((set, i) =>
    `<button type="button" class="ph-thumb" aria-label="Collection ${i + 1}"><img src="${photoFile(set.photos[0], true)}" alt=""></button>`).join('');
  photoThumbRow.querySelectorAll('.ph-thumb').forEach((t, i) => t.addEventListener('click', () => {
    showPhotoSet(i);
  }));
  photoPanel.classList.add('active');
  showPhotoSet(startIdx, true);
}
photoBack.addEventListener('click', () => {
  photoNext = null;
  const low = tile => tile.getBoundingClientRect().bottom;
  const photos = photoMotion.length ? [photoWrap] : [...photoMosaic.children].sort((a, b) => low(a) - low(b));
  leavePage(photoPanel, [...photos, photoText]);
  if(photoPanel.classList.contains('from-home')) closeBtn.click();
});

// ── Full-screen picture ──────────────────────────────────────
// The picture lifts off the page, grows to fill the screen and, when closed,
// goes back to the place it came from. Under it: its order, and on project
// pictures the description.
const lightbox      = document.getElementById('photo-lightbox');
const lightboxBg    = document.getElementById('lightbox-bg');
const lightboxStage = document.getElementById('lightbox-stage');
const lightboxImg   = document.getElementById('lightbox-img');
const lightboxNote  = document.getElementById('lightbox-note');
const lightboxCount = document.getElementById('lightbox-count');
const lightboxText  = document.getElementById('lightbox-text');
const lightboxCorner = document.getElementById('lightbox-corner');
const LIFT_EASE = 'cubic-bezier(.3,.7,.1,1)';

// While open: {items, at, from, element(i), step(i), settle(), closed()}. An item is
// {src, small, w, h, order, text, name}; w and h are filled in once known.
let viewer = null;
let viewerClosing = false;
let viewerRequest = 0;
let viewerWanted = null;    // the picture asked for, while it loads or others still pass
let viewerMotion = [];      // pictures passing through
let viewerLifted = null;    // the picture on the page that is hidden while it is "in the air"

// Where the picture itself sits inside its box (object-fit: contain).
function pictureRect(img) {
  const r = img.getBoundingClientRect();
  if (!img.naturalWidth) return r;
  const s = Math.min(r.width / img.naturalWidth, r.height / img.naturalHeight);
  const w = img.naturalWidth * s, h = img.naturalHeight * s;
  return new DOMRect(r.left + (r.width - w) / 2, r.top + (r.height - h) / 2, w, h);
}
// The magnifier sits in the picture's own top-right corner.
function placeEnlarge() {
  if (!demoImage.naturalWidth || galleryMotion.length) return;
  const box = mediaWrap.getBoundingClientRect(), r = pictureRect(demoImage), gap = box.width < 500 ? 8 : 12;
  // Measured from the middle where a longer description may still take a line from the frame.
  const top = Math.max(0, r.top - box.top) + gap;
  demoEnlarge.style.top = frameIsFixed() ? `calc(50% + ${top - mediaWrap.clientHeight / 2}px)` : top + 'px';
  demoEnlarge.style.right = Math.max(0, box.right - r.right) + gap + 'px';
}
new ResizeObserver(placeEnlarge).observe(mediaWrap);

function fitLightbox() {
  const item = viewer && viewer.items[viewer.at];
  if (!item || !item.w) return;
  // Small pictures may grow a little past their own size, never into a blur.
  const s = Math.min(lightboxStage.clientWidth / item.w, lightboxStage.clientHeight / item.h, 1.6);
  lightboxImg.style.width = item.w * s + 'px';
  lightboxImg.style.height = item.h * s + 'px';
}
function describeLightbox(far, timing) {
  const item = viewer.items[viewer.at];
  lightboxCount.textContent = item.order;
  lightboxText.hidden = !item.text;
  lightboxImg.alt = item.name || item.text || 'Picture ' + item.order;
  return changeLine(lightboxText, item.text, far, timing, fitLightbox);
}
function fade(el, to, duration, delay = 0) {
  const from = getComputedStyle(el).opacity;
  el.getAnimations().forEach(a => a.cancel());
  return el.animate([{opacity: from}, {opacity: to}], {duration: calm.matches ? 0 : duration, delay, easing: 'ease', fill: 'both'});
}
function lift(el) {
  if (viewerLifted && viewerLifted !== el) viewerLifted.style.visibility = '';
  viewerLifted = el;
  if (el) el.style.visibility = 'hidden';
}
// Moves the picture between a place on the page and its full-screen place.
function fly(from, to, duration) {
  lightboxImg.getAnimations().forEach(a => a.cancel());
  const rest = lightboxImg.getBoundingClientRect();
  const frame = r => r ? `translate(${r.left - rest.left}px,${r.top - rest.top}px) scale(${r.width / rest.width},${r.height / rest.height})` : 'none';
  return lightboxImg.animate([{transform: frame(from)}, {transform: frame(to)}],
    {duration: calm.matches ? 0 : duration, easing: LIFT_EASE, fill: 'both'});
}
async function loadPicture(src) {
  const img = new Image();
  img.src = src;
  await img.decode();
  return img;
}
// The page already holds a smaller copy of a photo: show that at once, and
// put the sharp file on top when it is ready and nothing is moving.
async function sharpen(item, request, settled) {
  if (!item.small) return;
  try { await Promise.all([loadPicture(item.src), settled]); } catch (e) { return; }
  if (request !== viewerRequest || viewerClosing) return;
  lightboxImg.style.backgroundImage = `url("${item.small}")`;
  lightboxImg.src = item.src;
}
function preloadNext() {
  const item = viewer.items[(viewer.at + 1) % viewer.items.length];
  if (item.small && window.innerWidth <= 800) return;     // phones: only what is looked at
  loadPicture(item.src).then(img => { item.w = item.w || img.naturalWidth; item.h = item.h || img.naturalHeight; }).catch(() => {});
}

function openLightbox(next) {
  if (viewer || lightbox.open) return;
  const el = next.element(next.at);
  if (!el || !(el.naturalWidth || next.items[next.at].w)) return;
  viewer = next;
  viewerClosing = false;
  const item = viewer.items[viewer.at], request = ++viewerRequest, from = next.from || pictureRect(el);
  item.w = item.w || el.naturalWidth;
  item.h = item.h || el.naturalHeight;
  lightboxImg.style.backgroundImage = '';
  lightboxImg.src = el.currentSrc || el.src;
  document.getElementById('lightbox-prev').hidden = document.getElementById('lightbox-next').hidden = viewer.items.length < 2;
  describeLightbox();
  lightbox.showModal();
  fitLightbox();
  const flight = fly(from, null, 520);
  lift(el);
  fade(lightboxBg, 1, 380);
  [lightboxNote, lightboxCorner].forEach(part => fade(part, 1, 320, 180));
  sharpen(item, request, flight.finished);
  preloadNext();
}

// The pictures pass through the viewer like film, too. `pulled` is how far a
// finger has already moved the one on show.
function stepLightbox(by, pulled = 0) {
  if (!viewer || viewerClosing || viewer.items.length < 2) return;
  const idx = viewerWanted = (viewerWanted ?? viewer.at) + by;
  if (viewerMotion.length) {    // let this movement run out, faster, and go on from there
    viewerMotion.forEach(a => a.updatePlaybackRate(2.4));
    return;
  }
  const n = viewer.items.length, at = ((idx % n) + n) % n, item = viewer.items[at], request = ++viewerRequest;
  if (at === viewer.at) {
    viewerWanted = null;
    springBack();
    sharpen(item, request);
    return;
  }
  loadPicture(item.small || item.src).catch(() => null).then(img => {
    if (request !== viewerRequest || viewerClosing) return;
    if (img) {
      item.w = item.w || img.naturalWidth;
      item.h = item.h || img.naturalHeight;
    }
    passOn(at, Math.sign(idx - viewer.at), pulled);
  });
}
function passOn(at, by, pulled) {
  const request = viewerRequest, item = viewer.items[at];
  const box = lightboxImg.getBoundingClientRect(), stage = lightboxStage.getBoundingClientRect();
  const ghost = lightboxImg.cloneNode();      // the one on show, on its way out
  ghost.removeAttribute('id'); ghost.alt = ''; ghost.className = 'lightbox-ghost';
  ghost.style.cssText += `;translate:none;left:${box.left - stage.left}px;top:${box.top - stage.top}px;width:${box.width}px;height:${box.height}px`;
  lightboxStage.append(ghost);

  viewer.at = at;
  viewerWanted = null;
  // The page behind follows along, so closing returns to the right picture.
  viewer.step(at);
  lift(viewer.element(at));
  const far = by * window.innerWidth;
  const timing = {duration: calm.matches ? 0 : pulled ? 560 : 780, easing: pulled ? 'cubic-bezier(.2,.75,.25,1)' : FILM, fill: 'both'};
  const text = describeLightbox(far, timing);
  lightboxImg.getAnimations().forEach(a => a.cancel());
  lightboxImg.style.translate = lightboxImg.style.backgroundImage = '';
  lightboxImg.src = item.small || item.src;
  viewerMotion = [
    ghost.animate([{transform: 'none'}, {transform: `translateX(${-far - pulled}px)`}], timing),
    lightboxImg.animate([{transform: `translateX(${far + pulled}px)`}, {transform: 'none'}], timing),
    ...text
  ];
  Promise.allSettled(viewerMotion.map(a => a.finished)).then(() => {
    if (request !== viewerRequest) return;
    const next = viewerWanted;
    endPass();
    if (next !== null) stepLightbox(next - viewer.at);
    else { sharpen(item, request); preloadNext(); }
  });
}
function endPass() {
  viewerMotion.forEach(a => a.cancel());
  viewerMotion = [];
  viewerWanted = null;
  lightbox.querySelectorAll('.lightbox-ghost, #lightbox-text .is-leaving').forEach(el => el.remove());
}

function closeLightbox() {
  if (!viewer || viewerClosing) return;
  viewerClosing = true;
  ++viewerRequest;
  if (viewer.settle) viewer.settle();
  const el = viewer.element(viewer.at), from = lightboxImg.getBoundingClientRect();
  if (el) el.scrollIntoView({block: 'nearest', behavior: 'instant'});   // the page may have been turned or left behind
  const home = el ? pictureRect(el) : null;
  [lightboxNote, lightboxCorner].forEach(part => fade(part, 0, 160));
  const last = fade(lightboxBg, 0, 420);
  const move = home && home.width ? fly(from, home, 460) : fade(lightboxImg, 0, 260);
  Promise.allSettled([last.finished, move.finished]).then(() => { if (viewerClosing && lightbox.open) lightbox.close(); });
}
// Runs however the viewer was closed, including by the browser itself.
lightbox.addEventListener('close', () => {
  const closed = viewer;
  viewer = null;
  viewerClosing = false;
  ++viewerRequest;
  lift(null);
  endPass();
  [lightboxImg, lightboxBg, lightboxNote, lightboxCorner].forEach(el => el.getAnimations().forEach(a => a.cancel()));
  lightboxImg.style.translate = '';
  if (closed) closed.closed(closed.at);
});

function openPhoto(i) {
  const from = photoMosaic.children[i].getBoundingClientRect();      // where it is right now, even while sliding
  photoNext = null;
  markPhotoSet(photoSet);
  const {photos} = PHOTO_SETS[photoSet];
  openLightbox({
    at: i, from,
    items: photos.map((p, n) => ({src: photoFile(p), small: photoFile(p, true), w: p[1], h: p[2], order: `${n + 1} / ${photos.length}`, text: '', name: p[3]})),
    element: n => photoMosaic.children[n].firstElementChild,
    step: () => {},
    settle: finishPhotoMotion,
    closed: n => photoMosaic.children[n].focus({preventScroll: true})
  });
}
function openProjectPicture() {
  if (!demoImage.naturalWidth) return;
  if (liveState === 'loading') endLive();
  stopGalleryAuto();
  galleryWanted = null;
  const at = galleryImages.map((src, i) => i).filter(i => !isClip(galleryImages[i]));   // clips stay on the page
  openLightbox({
    at: at.indexOf(galleryIndex),
    items: at.map(i => ({src: galleryImages[i], order: `${i + 1} / ${galleryImages.length}`, text: galleryCaptions[i] || '', name: galleryAlts[i]})),
    element: () => demoImage,
    step: n => showGalleryFrame(at[n], true),
    settle: () => { if (galleryMotion.length) finishGallery(); },
    closed: () => {
      demoEnlarge.focus({preventScroll: true});
      startGalleryAuto();
    }
  });
}
demoImage.addEventListener('click', openProjectPicture);
demoEnlarge.addEventListener('click', openProjectPicture);
[demoImage, demoEnlarge].forEach(el => {
  el.addEventListener('mouseenter', () => { ring.style.width = '50px'; ring.style.height = '50px'; });
  el.addEventListener('mouseleave', () => { ring.style.width = '34px'; ring.style.height = '34px'; });
});

lightbox.addEventListener('cancel', e => { e.preventDefault(); closeLightbox(); });
document.getElementById('lightbox-prev').addEventListener('click', () => stepLightbox(-1));
document.getElementById('lightbox-next').addEventListener('click', () => stepLightbox(1));
// Anywhere except the arrows and the description closes the picture.
lightbox.addEventListener('click', e => {
  if (e.target.closest('.lightbox-note')) return;
  if (e.detail > 1 || String(getSelection())) return;       // second half of a double click, or selecting the description
  if (pinched() && !e.target.closest('button')) return;    // zoomed in with two fingers: a tap is not "close"
  closeLightbox();
});
window.addEventListener('resize', fitLightbox);
// Touch: the picture follows the finger. Let go, and it passes on to the next
// one, goes back to the page (downwards) or springs back. Pinch still zooms.
let pull = null;
function pinched() { return (window.visualViewport?.scale || 1) > 1.05; }
lightbox.addEventListener('touchstart', e => {
  if (pull) springBack();
  pull = e.touches.length === 1 && !pinched() && !viewerClosing
    ? {x: e.touches[0].clientX, y: e.touches[0].clientY, dx: 0, dy: 0, way: '', from: parseFloat(lightboxImg.style.translate) || 0, busy: viewerMotion.length > 0} : null;
}, {passive: true});
function follow(touch) {
  pull.dx = touch.clientX - pull.x;
  pull.dy = touch.clientY - pull.y;
  if (!pull.way && Math.hypot(pull.dx, pull.dy) > 8) pull.way = Math.abs(pull.dx) > Math.abs(pull.dy) ? 'x' : 'y';
  if (pull.busy) return;                                   // others still pass: this swipe waits its turn
  if (pull.way === 'x' && viewer.items.length > 1) lightboxImg.style.translate = `${pull.from + pull.dx}px 0`;
  if (pull.way === 'y') {
    const down = Math.max(0, pull.dy);
    lightboxImg.style.translate = `0 ${down}px`;
    fade(lightboxBg, 1 - Math.min(.55, down / 600), 0);
  }
}
lightbox.addEventListener('touchmove', e => { if (pull) follow(e.touches[0]); }, {passive: true});
lightbox.addEventListener('touchend', e => {
  if (!pull) return;
  follow(e.changedTouches[0]);
  const {dx, dy, way, from, busy} = pull;
  if (way === 'x' && Math.abs(dx) > 45 && viewer.items.length > 1) { pull = null; stepLightbox(dx < 0 ? 1 : -1, busy ? 0 : from + dx); }
  else if (way === 'y' && dy > 80) { pull = null; closeLightbox(); }
  else springBack();
}, {passive: true});
lightbox.addEventListener('touchcancel', () => { if (pull) springBack(); }, {passive: true});
function springBack() {
  const from = lightboxImg.style.translate;
  if (pull?.way === 'y') fade(lightboxBg, 1, 240);
  pull = null;
  if (!from) return;
  lightboxImg.style.translate = '';
  lightboxImg.animate([{translate: from}, {translate: '0 0'}], {duration: calm.matches ? 0 : 320, easing: 'cubic-bezier(.2,.8,.25,1)'});
}

document.addEventListener('keydown', e => {
  if (e.altKey || e.ctrlKey || e.metaKey) return;          // leave the browser's own shortcuts alone
  const by = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0;
  if (lightbox.open) {
    if (by) { e.preventDefault(); stepLightbox(by); }
    return;
  }
  if (!photoPanel.classList.contains('active')) return;
  if (by) { e.preventDefault(); showPhotoSet((photoNext ?? photoSet) + by); }
  if (e.key === 'Escape') photoBack.click();
});

photoBack.addEventListener('mouseenter', () => { ring.style.width='50px'; ring.style.height='50px'; });
photoBack.addEventListener('mouseleave', () => { ring.style.width='34px'; ring.style.height='34px'; });

closeBtn.addEventListener('click', () => {
  const blob = activeBlob;
  if (!blob) return;
  activeBlob = null;
  const { bgColor } = lastFlight;

  if (panel.classList.contains('active')) leavePage(panel, sectionParts());

  // The page sinks, the tide opens behind it, and the shape follows from above.
  setTimeout(() => animateTideOut(bgColor, 800, null), 450);
  setTimeout(() => returnBlob(blob), 590);
});

closeBtn.addEventListener('mouseenter', () => {
  ring.style.width = '50px';
  ring.style.height = '50px';
});
closeBtn.addEventListener('mouseleave', () => {
  ring.style.width = '34px';
  ring.style.height = '34px';
});

// ── About panel / Wheel-based crawl ─────────────────────────
const aboutPanel = document.getElementById('about-panel');
const aboutBack = document.getElementById('about-back');
const crawlScrollEl = document.getElementById('crawl-scroll');
const navAbout = document.getElementById('nav-about');
const aboutMode = document.getElementById('about-mode');
aboutMode.addEventListener('click', () => {
  const reading = aboutPanel.classList.toggle('reading-mode');
  crawlOpen = !reading;
  aboutMode.textContent = reading ? 'Cinematic view' : 'Reading view';
  aboutMode.setAttribute('aria-pressed', String(!reading));
  document.querySelector('.crawl-stage').scrollTop = 0;
  resetCrawl();
});
aboutPanel.addEventListener('keydown', e => {
  if (e.key === 'Escape') aboutBack.click();
});
let touchY = null;
aboutPanel.addEventListener('touchstart', e => { touchY = e.touches[0].clientY; }, {passive: true});
aboutPanel.addEventListener('touchmove', e => {
  if (!crawlOpen || touchY === null) return;
  const nextY = e.touches[0].clientY;
  crawlTarget = clampCrawl(crawlTarget + nextY - touchY);
  touchY = nextY;
  e.preventDefault();
}, {passive: false});


let crawlOpen = false;
let crawlPos = 0;
let crawlTarget = 0;

function getCrawlMetrics() {
  const contentH = crawlScrollEl.scrollHeight;
  const viewportH = window.innerHeight;

  const topLimit = 0;
  const startY = 0;
  const endY = -(contentH + viewportH);

  return { topLimit, startY, endY };
}

function clampCrawl(value) {
  const { topLimit, endY } = getCrawlMetrics();
  return Math.max(endY, Math.min(topLimit, value));
}

function resetCrawl() {
  const { startY } = getCrawlMetrics();
  crawlPos = startY;
  crawlTarget = startY;
  crawlScrollEl.style.transform = `translateY(${startY}px)`;
}

navAbout.addEventListener('click', e => {
  e.preventDefault();
  setHomeAvailable(false);
  document.body.classList.add('at-about');       // the home page moves aside as this one comes in
  aboutPanel.classList.add('active');
  crawlOpen = !aboutPanel.classList.contains('reading-mode');

  requestAnimationFrame(() => {
    resetCrawl();
  });
});

aboutBack.addEventListener('click', () => {
  crawlOpen = false;
  document.body.classList.remove('at-about');
  aboutPanel.classList.remove('active');
  setHomeAvailable(true);
});

aboutBack.addEventListener('mouseenter', () => {
  ring.style.width = '50px';
  ring.style.height = '50px';
});

aboutBack.addEventListener('mouseleave', () => {
  ring.style.width = '34px';
  ring.style.height = '34px';
});

document.addEventListener('keydown', e => {
  if (!crawlOpen) return;

  if (e.key === 'Escape') aboutBack.click();

  if (e.key === 'ArrowDown') {
    crawlTarget -= 90;
    crawlTarget = clampCrawl(crawlTarget);
  }

  if (e.key === 'ArrowUp') {
    crawlTarget += 90;
    crawlTarget = clampCrawl(crawlTarget);
  }

  if (e.key === 'Home') {
    resetCrawl();
  }

  if (e.key === 'End') {
    const { endY } = getCrawlMetrics();
    crawlTarget = endY;
  }
});

aboutPanel.addEventListener('wheel', e => {
  if (!crawlOpen) return;
  e.preventDefault();

  crawlTarget -= e.deltaY;
  crawlTarget = clampCrawl(crawlTarget);
}, { passive: false });

window.addEventListener('resize', () => {
  if (!crawlOpen) return;
  crawlTarget = clampCrawl(crawlTarget);
  crawlPos = clampCrawl(crawlPos);
  crawlScrollEl.style.transform = `translateY(${crawlPos}px)`;
});

let crawlLastFrame = null;
(function crawlRaf(timestamp) {
  requestAnimationFrame(crawlRaf);
  if (!crawlOpen || document.hidden) { crawlLastFrame = null; return; }
  const elapsed = crawlLastFrame === null ? 0 : Math.min((timestamp - crawlLastFrame) / 1000, 0.05);
  crawlLastFrame = timestamp;
  crawlTarget = clampCrawl(crawlTarget - 26 * elapsed);
  crawlPos += (crawlTarget - crawlPos) * 0.1;
  crawlScrollEl.style.transform = `translateY(${crawlPos}px)`;
})();

// ── Contact panel ───────────────────────────────────────────
const contactPanel = document.getElementById('contact-panel');
const contactBack = document.getElementById('contact-back');
const navContact = document.getElementById('nav-contact');

const contactParts = [...contactPanel.querySelector('.contact-content').children];
const CONTACT_BG = 'rgb(34, 24, 18)';
let contactOpen = false;

navContact.addEventListener('click', e => {
  e.preventDefault();
  if (contactOpen) return;

  contactOpen = true;
  setHomeAvailable(false);

  animateTideIn(CONTACT_BG, 950, () => {
    contactPanel.classList.add('active');
    rise(contactParts);
  });
});

contactBack.addEventListener('click', () => {
  if (!contactPanel.classList.contains('active')) return;
  leavePage(contactPanel, contactParts);

  setTimeout(() => {
    animateTideOut(CONTACT_BG, 820, () => {
      contactOpen = false;
      setHomeAvailable(true);
    });
  }, 450);
});

contactBack.addEventListener('mouseenter', () => {
  ring.style.width = '50px';
  ring.style.height = '50px';
});

contactBack.addEventListener('mouseleave', () => {
  ring.style.width = '34px';
  ring.style.height = '34px';
});

document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && contactOpen) {
    contactBack.click();
  }
});
document.getElementById('project-details-toggle').addEventListener('click', function () {
  const open = projPanel.classList.toggle('details-open');
  this.setAttribute('aria-expanded', String(open));
  this.textContent = open ? 'Close details' : 'About this project';
});

// CV card: turn toward the reader, hold, then fold into a download control.
const cvStage=document.querySelector('.crawl-stage');
const cvStory=document.getElementById('cv-story');
const cvCard=document.getElementById('cv-card');
const cvHeading=document.querySelector('.cv-heading');
const cvPreview=cvCard.querySelector('.cv-pages');
const cvLabel=cvCard.querySelector('.cv-button-label');
const cvSheen=cvCard.querySelector('.cv-sheen');
const cvScrollNote=document.querySelector('.cv-scroll-note');
// Anchor the cue to the viewport-sized panel, not the entering sticky section.
aboutPanel.appendChild(cvScrollNote);
cvScrollNote.style.opacity='0';
const cvDownloadNote=document.querySelector('.cv-download-note');
const cvSticky=cvStory.querySelector('.cv-sticky');
// Each visible face stays within 90 degrees of the viewer.
cvCard.style.backfaceVisibility='hidden';
let cvFrame=null;
const cvClamp=v=>Math.max(0,Math.min(1,v));
const cvEase=v=>{v=cvClamp(v);return v*v*(3-2*v);};
function renderCV() {
  cvFrame=null;
  if(!aboutPanel.classList.contains('active')||!aboutPanel.classList.contains('reading-mode'))return;
  const h=cvStage.clientHeight;
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fullWidth=Math.min(1200,cvStage.clientWidth-48);
  const pageHeight=fullWidth*792/612;
  const viewHeight=Math.min(pageHeight,h-150);
  const readDistance=Math.max(0,pageHeight*2+24-viewHeight);
  const intro=h*1.65, ending=h*1.6;
  const total=intro+readDistance+ending;
  cvStory.style.height=reduced?'auto':(total+h)+'px';
  const top=cvStory.getBoundingClientRect().top-cvStage.getBoundingClientRect().top;
  const distance=Math.max(0,-top);
  const turn=cvEase(distance/(h*.95));
  const grow=cvEase((distance-h*.7)/(h*.95));
  const endingProgress=reduced?0:cvClamp((distance-intro-readDistance)/ending);
  // One continuous gesture: tilt, soften the page, then settle into the button.
  // Staying short of edge-on prevents the card collapsing into a tiny sliver.
  const motion=cvEase(endingProgress);
  const angle=62*Math.sin(Math.PI*motion);
  const shrink=cvEase((endingProgress-.18)/.72);
  const fold=cvEase((endingProgress-.35)/.55);
  const arrive=cvEase((endingProgress-.68)/.28);
  const glow=reduced ? 0 : cvEase((endingProgress-.32)/.68);
  const smallWidth=Math.min(460,cvStage.clientWidth*.65,h*.52*612/792);
  const width=smallWidth+(fullWidth-smallWidth)*grow;
  const cardHeight=smallWidth*792/612+(viewHeight-smallWidth*792/612)*grow;
  cvCard.style.width=reduced?'100%':(width+(220-width)*shrink)+'px';
  cvCard.style.height=reduced?'auto':(cardHeight+(58-cardHeight)*shrink)+'px';
  cvCard.style.borderRadius=(10*(1-grow)+28*fold)+'px';
  cvCard.style.transform=reduced?'none':`translateY(${35*(1-grow)}px) rotateX(${28*(1-turn)}deg) rotateY(${-65*(1-turn)}deg) rotateZ(${-14*(1-turn)}deg) rotate3d(0.258819,0.965926,0,${angle}deg)`;
  // Keep the same shadow layers throughout so there is no on/off boundary.
  cvCard.style.boxShadow=`0 ${25-9*glow}px ${80-24*glow}px rgba(0,0,0,${.56-.12*glow}), 0 0 28px rgba(255,239,202,${.16*glow}), 0 0 85px rgba(242,213,155,${.13*glow}), 0 0 170px rgba(225,190,122,${.07*glow})`;
  // Broad ambient illumination, with a soft centre instead of a bright outline.
  if(cvSticky) cvSticky.style.background=`radial-gradient(ellipse 460px 310px at 50% calc(50% + 35px), rgba(233,210,164,${.085*glow}) 0%, rgba(211,183,131,${.045*glow}) 35%, rgba(185,155,102,${.012*glow}) 65%, transparent 100%)`;
  const readOffset=Math.min(readDistance,Math.max(0,distance-intro));
  cvPreview.style.transform=reduced?'none':`translateY(${-readOffset*(width+(220-width)*shrink)/fullWidth}px)`;
  cvPreview.style.opacity=String(1-cvEase((endingProgress-.28)/.28));
  cvLabel.style.opacity=String(arrive);
  cvSheen.style.opacity=String(.3*(1-turn));
  cvHeading.style.opacity=String(reduced?0:1-cvEase(distance/(h*.7)));
  // Position the cue beside the rendered card, including its entry and 3D turn.
  const cardRect = cvCard.getBoundingClientRect();
  const panelRect = aboutPanel.getBoundingClientRect();
  const cueAside = cvScrollNote.querySelector('.cv-scroll-aside');
  const cueWidth = cueAside.offsetWidth;
  const cueHeight = cueAside.offsetHeight;
  const cueX = Math.min(cardRect.right-panelRect.left+28, panelRect.width-cueWidth-16);
  const cueY = cardRect.top-panelRect.top+cardRect.height*.48;
  cueAside.style.left = Math.max(16,cueX)+'px';
  cueAside.style.top = cueY+'px';
  const cueEntry = cvEase((h*.88-(cueY+cueHeight*.5))/(h*.16));
  const cueOpacity = reduced ? 0 : cueEntry*(1-cvEase(distance/(h*.45)));
  cvScrollNote.style.opacity=String(cueOpacity);
  cvScrollNote.classList.toggle('is-lit', !reduced && cueOpacity > .01);
  cvDownloadNote.style.opacity=String(arrive);
  cvCard.dataset.downloadReady=String(arrive>.98);
  cvCard.tabIndex=arrive>.98?0:-1;
  cvCard.style.cursor=arrive>.98?'pointer':'default';
}
// Reading the pages must not accidentally start a download.
cvCard.addEventListener('click',e=>{if(cvCard.dataset.downloadReady!=='true')e.preventDefault();});
function scheduleCV(){if(cvFrame===null)cvFrame=requestAnimationFrame(renderCV);}
cvStage.addEventListener('scroll',scheduleCV,{passive:true});
window.addEventListener('resize',scheduleCV);
navAbout.addEventListener('click',scheduleCV);
aboutMode.addEventListener('click',scheduleCV);
window.matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change',scheduleCV);


// ── Shareable project links (#accessible-weather) ─────────────
// Every project gets its own address. Opening a project updates the URL;
// visiting a link flies into the right category and opens the project.
const slugify = t => t.split(' — ')[0].normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const PROJECT_LINKS = {};          // slug → {project, blob}
const PROJECT_SLUGS = {};          // project id → slug
document.querySelectorAll('.blob[data-works]').forEach(blob => {
  JSON.parse(blob.dataset.works).forEach(w => {
    if (!w.project) return;
    const slug = slugify(w.title);
    PROJECT_LINKS[slug] = { project: w.project, blob };
    PROJECT_SLUGS[w.project] = slug;
  });
});

/* ── An address for every section ─────────────────────────────
   #/about · #/contact · #/photography · #/design · #/computing · #/game
   and a project inside its section, e.g. #/design/corner-set, or its site
   running in the project page: #/design/hochelaga-archipelago/live.
   Each step opened on the page adds a browser history entry, so the
   browser's Back (and a mouse's side button) closes it again, the
   on-page "← Back" buttons do the same, and any address can be shared
   or opened directly. Hash addresses need no server set-up on GitHub
   Pages and keep working when index.html is opened from disk. */
const SECTION_SLUGS = {
  'blob-photography': 'photography', 'blob-design': 'design',
  'blob-other': 'computing', 'blob-game': 'game'
};
const SECTION_BLOBS = {};
Object.entries(SECTION_SLUGS).forEach(([id, slug]) => { SECTION_BLOBS[slug] = document.getElementById(id); });

let currentProjectId = null;
function setProjectHash(projectId) { currentProjectId = projectId || null; }  // called by open/closeProject

let uiRoute = '';          // the address the page is currently showing
let routing = false;       // true while the page is being driven to an address
let backPending = false;

function routeFromHash() {
  const h = decodeURIComponent(location.hash.replace(/^#\/?/, '')).replace(/\/+$/, '');
  if (PROJECT_LINKS[h]) return SECTION_SLUGS[PROJECT_LINKS[h].blob.id] + '/' + h;  // old #slug links
  return h;
}
const parseRoute = r => { const [section = '', project = '', live = ''] = r.split('/'); return {section, project, live}; };
const parentRoute = r => r.split('/').slice(0, -1).join('/');
const urlFor = r => r ? '#/' + r : location.pathname + location.search;
const sleep = ms => new Promise(res => setTimeout(res, ms));
const waitFor = (test, timeout = 6000) => new Promise(res => {
  const t0 = performance.now();
  (function poll() { if (test() || performance.now() - t0 > timeout) return res(); setTimeout(poll, 50); })();
});

function pushRoute(r) {
  if (routing || r === uiRoute) return;
  uiRoute = r;
  history.pushState({pf: 1, depth: (history.state?.depth || 0) + 1}, '', urlFor(r));
}

// Opening something on the page records its address (these run after the
// handlers that actually open it).
Object.entries(SECTION_SLUGS).forEach(([id, slug]) => {
  SECTION_BLOBS[slug].addEventListener('click', () => { if (activeBlob?.id === id) pushRoute(slug); });
});
document.addEventListener('click', e => {
  if (e.target.closest('.work-card.featured') && activeBlob && currentProjectId)
    pushRoute(SECTION_SLUGS[activeBlob.id] + '/' + PROJECT_SLUGS[currentProjectId]);
});
// The site of a project is one step further (openLive).
function recordLive() {
  const r = parseRoute(uiRoute), route = `${r.section}/${r.project}/live`;
  if (routeFromHash() === route) uiRoute = route;        // opened by its address
  else pushRoute(route);
}
navAbout.addEventListener('click', () => pushRoute('about'));
navContact.addEventListener('click', () => { if (contactOpen) pushRoute('contact'); });

// Every on-page Back (also reached through Esc) becomes a history step.
const BACK_BUTTONS = [closeBtn, projBack, photoBack, aboutBack, contactBack];
document.addEventListener('click', e => {
  if (routing) return;
  if (!BACK_BUTTONS.some(btn => btn.contains(e.target))) return;
  e.stopPropagation();
  e.preventDefault();
  goBack();
}, true);

function goBack() {
  if (!uiRoute || backPending) return;
  if (history.state?.pf && history.state.depth > 0) {
    backPending = true;
    // A site running in a project may have added steps of its own to the browser's
    // history. navigation.back() passes over them.
    if (window.navigation?.back) {
      const {committed, finished} = navigation.back();
      Promise.allSettled([committed, finished]).then(() => { backPending = false; });
    } else history.back();
  } else {                       // arrived here directly: step up to the parent
    history.replaceState({pf: 1, depth: 0}, '', urlFor(parentRoute(uiRoute)));
    // Run after this click finishes: a button's click() is ignored while
    // that same button is still dispatching a click.
    setTimeout(syncToAddress, 0);
  }
}

let syncing = null;
function syncToAddress() {
  backPending = false;
  if (syncing) { syncing.again = true; return; }
  syncing = {again: false};
  routing = true;
  driveTo(routeFromHash()).catch(() => {}).finally(() => {
    routing = false;
    const again = syncing.again;
    syncing = null;
    if (again) syncToAddress();
  });
}
window.addEventListener('popstate', syncToAddress);
window.addEventListener('hashchange', () => { if (routeFromHash() !== uiRoute) syncToAddress(); });

const homeIdle = () => !activeBlob && !document.querySelector('.blob.flying-js') &&
  !contactOpen && !aboutPanel.classList.contains('active');

async function driveTo(target) {
  let {section, project, live} = parseRoute(target);
  if (!SECTION_BLOBS[section] && section !== 'about' && section !== 'contact') section = '';
  const link = PROJECT_LINKS[project];
  if (!section || !link || SECTION_SLUGS[link.blob.id] !== section) project = '';
  if (live !== 'live' || !project || !PROJECT_DATA[link.project].site) live = '';
  target = [section, project, live].filter(Boolean).join('/');
  const cur = parseRoute(uiRoute);

  if (target !== uiRoute) {
    if (lightbox.open) lightbox.close();
    // 1. Close whatever is open but not part of the target.
    if (cur.project && (cur.section !== section || cur.project !== project)) {
      closeProject();
      uiRoute = cur.section;
      await sleep(project && cur.section === section ? 450 : 300);
    } else if (cur.live) {
      closeLive();
      uiRoute = parentRoute(uiRoute);
    }
    if (cur.section && cur.section !== section) {
      if (cur.section === 'about') aboutBack.click();
      else if (cur.section === 'contact') contactBack.click();
      else if (cur.section === 'photography') photoBack.click();
      else closeBtn.click();
      uiRoute = '';
      await waitFor(homeIdle);
    }
    // 2. Open the target section, then the project inside it.
    if (section && parseRoute(uiRoute).section !== section) {
      if (section === 'about') navAbout.click();
      else if (section === 'contact') {
        navContact.click();
        await waitFor(() => contactPanel.classList.contains('active'));
      } else {
        await waitFor(() => !document.querySelector('.blob.flying-js'));
        SECTION_BLOBS[section].click();
        await waitFor(() => panel.classList.contains('active') || photoPanel.classList.contains('active'));
      }
      uiRoute = section;
    }
    if (project && parseRoute(uiRoute).project !== project) {
      await sleep(250);
      const card = worksGrid.querySelector(`.work-card.featured[data-project="${link.project}"]`);
      if (card) { openProject(card); uiRoute = section + '/' + project; }
    }
    if (live && parseRoute(uiRoute).project === project) {      // its address stands while it loads
      openLive();
      return;
    }
  }
  // Also rewrites old-style #slug links to the #/section/slug form.
  // (Not when another step has been taken meanwhile: that one comes next.)
  if (!syncing?.again && location.hash !== (uiRoute ? '#/' + uiRoute : '')) history.replaceState(history.state, '', urlFor(uiRoute));
}

/* ── Keyboard and screen readers ──────────────────────────────
   The shapes and the rows of works are links: Tab reaches them, Enter opens
   them, Esc goes back, and the left and right arrows change the picture. Only
   the page in front can be reached. When it opens, its title is read out; on
   the way back the keyboard stands again where the page was opened. */
const PAGES = [                              // the one in front comes first
  [projPanel, 'proj-title'], [photoPanel, 'photo-title'], [panel, 'panel-title'],
  [aboutPanel, 'about-title', 'About'], [contactPanel, 'contact-title']
].map(([el, id, name]) => ({el, title: document.getElementById(id), name}));
const siteTitle = document.title;
let inFront = null;
function standAt(...places) {
  for (const place of places) {
    place?.focus({preventScroll: true});     // the pages move by themselves
    if (place && document.activeElement === place) return;
  }
}
function lookInFront() {
  const page = PAGES.find(({el}) => el.classList.contains('active')), before = inFront;
  if (page === before) return;
  inFront = page;
  PAGES.forEach(({el}) => { el.inert = el !== page?.el; });
  document.title = page ? `${page.name || page.title.textContent} — Tianshun Wu` : siteTitle;
  if (!page) return;                         // at home: setHomeAvailable
  if (!before) cameFrom = page.el === aboutPanel ? navAbout : page.el === contactPanel ? navContact : activeBlob;
  if (page.el === projPanel) cardOpened = worksGrid.querySelector(`[data-project="${currentProjectId}"]`);
  if (before?.el === projPanel && page.el === panel) standAt(cardOpened);
  else standAt(page.title, page.el.querySelector('button'));      // the title can be hidden, as in Corner Set
}
lookInFront();
PAGES.forEach(({el}) => new MutationObserver(lookInFront).observe(el, {attributeFilter: ['class']}));

document.addEventListener('keydown', e => {
  if (e.defaultPrevented || e.repeat || e.altKey || e.ctrlKey || e.metaKey || lightbox.open) return;
  if (e.key === 'Enter' && e.target.matches?.('.blob, .work-card.featured')) {
    e.preventDefault();
    e.target.click();
  } else if (inFront?.el === projPanel) {
    const by = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0;
    if (by && galleryImages.length > 1 && liveState !== 'on' && !e.target.closest('video')) { e.preventDefault(); stepGallery(by); }
    if (e.key !== 'Escape') return;
    if (projPanel.classList.contains('details-open')) document.getElementById('project-details-toggle').click();
    else projBack.click();
  } else if (inFront?.el === panel && e.key === 'Escape') closeBtn.click();
});

// Opening the site at an address: let the home scene appear, then go there.
history.replaceState({pf: 1, depth: 0}, '', location.href);
if (routeFromHash()) setTimeout(syncToAddress, 700);



/* ── Press feedback on the home blobs ─────────────────────────
   The shape flattens under the pointer, then springs back as it
   launches (or settles if the press is abandoned). */
const pressMotionOff = window.matchMedia('(prefers-reduced-motion: reduce)');

function pressBlob(blob, e) {
  if (activeBlob || document.querySelector('.blob.flying-js')) return;
  if (e.button !== undefined && e.button !== 0) return;
  const shape = blob.querySelector('.blob-shape');
  shape.getAnimations().forEach(a => a.cancel());
  blob.classList.add('is-pressed');
}

function releaseBlobPress(blob, launching) {
  const shape = blob.querySelector('.blob-shape');
  const wasPressed = blob.classList.contains('is-pressed');
  blob.classList.remove('is-pressed');
  if (pressMotionOff.matches) return;
  if (!wasPressed && !launching) return;
  // Spring from the squashed pose; a launch overshoots taller to lead the flight.
  const from = wasPressed ? '1.08 .9' : '1 1';
  shape.animate(launching ? [
    { scale: from }, { scale: '.93 1.1', offset: .35 }, { scale: '1.03 .97', offset: .7 }, { scale: '1 1' }
  ] : [
    { scale: from }, { scale: '.97 1.04', offset: .45 }, { scale: '1 1' }
  ], { duration: launching ? 480 : 380, easing: 'ease-out' });
}

document.querySelectorAll('.blob').forEach(blob => {
  blob.addEventListener('pointerdown', e => pressBlob(blob, e));
  // Dragging off while still held abandons the press. (A lifted finger also
  // fires pointerleave, but before click, so it must not cancel the launch.)
  blob.addEventListener('pointerleave', e => { if (e.buttons) releaseBlobPress(blob, false); });
  blob.addEventListener('pointercancel', () => releaseBlobPress(blob, false));
  // If no click follows the release, settle back on our own.
  blob.addEventListener('pointerup', () => setTimeout(() => {
    if (blob.classList.contains('is-pressed')) releaseBlobPress(blob, false);
  }, 400));
});
