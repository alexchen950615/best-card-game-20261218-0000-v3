// Lanternfall card art: procedural SVG scenes, one emblem per card over a faction sky.
// Every scene is drawn from primitives — harbour, moon, waves, lanterns — no image files.
import { FACTIONS } from './cards.js';

const EMBLEMS = {
  flame:'M50 12 C60 30 74 38 74 58 a24 24 0 1 1 -48 0 C26 42 38 34 42 22 C46 30 50 32 52 36 C52 26 50 18 50 12 Z',
  sword:'M68 10 L80 22 L44 58 L34 48 Z M30 52 L48 70 L40 78 L22 60 Z M20 72 a6 6 0 1 0 .1 0 Z',
  hound:'M22 62 L34 34 L48 44 L66 30 L78 44 L70 62 L78 80 L62 80 L56 66 L40 66 L34 80 L20 80 Z',
  fist:'M32 78 L32 44 a8 8 0 0 1 16 0 L48 38 a8 8 0 0 1 16 0 L64 44 a8 8 0 0 1 8 8 L72 66 a14 14 0 0 1 -14 12 Z',
  fox:'M24 20 L42 34 L58 34 L76 20 L72 52 L50 82 L28 52 Z M38 50 a4 4 0 1 0 .1 0 Z M62 50 a4 4 0 1 0 .1 0 Z',
  hammer:'M30 22 L64 22 L64 38 L48 38 L48 82 L36 82 L36 38 L30 38 Z',
  drake:'M18 66 C30 40 48 26 82 18 L70 40 L84 44 L62 58 C50 74 30 80 18 66 Z M62 34 a4 4 0 1 0 .1 0 Z',
  phoenix:'M50 84 C34 66 22 52 16 30 L36 44 C34 30 40 16 50 8 C60 16 66 30 64 44 L84 30 C78 52 66 66 50 84 Z',
  bolt:'M56 6 L26 54 L46 54 L38 94 L76 40 L54 40 Z',
  rain:'M28 40 a16 14 0 0 1 30 -8 a14 12 0 0 1 14 12 a12 10 0 0 1 -8 12 L36 56 a12 10 0 0 1 -8 -16 Z M34 66 l-4 12 M52 66 l-4 12 M70 66 l-4 12',
  scroll:'M30 14 L70 14 L70 86 L30 86 Z M40 30 L60 30 M40 44 L60 44 M40 58 L54 58',
  sun:'M50 30 a20 20 0 1 0 .1 0 Z M50 6 L50 18 M50 82 L50 94 M6 50 L18 50 M82 50 L94 50 M20 20 L28 28 M72 72 L80 80 M80 20 L72 28 M28 72 L20 80',
  crab:'M30 56 a20 16 0 0 1 40 0 a20 16 0 0 1 -40 0 Z M24 36 a10 10 0 1 0 .1 0 Z M76 36 a10 10 0 1 0 .1 0 Z M22 70 L10 82 M78 70 L90 82 M42 50 a3 3 0 1 0 .1 0 Z M58 50 a3 3 0 1 0 .1 0 Z',
  wave:'M8 62 C22 44 34 44 46 62 C58 80 72 80 92 58 L92 78 C72 96 56 92 44 78 C32 64 20 66 8 78 Z M14 40 C26 26 38 26 50 40',
  shield:'M50 8 L82 20 L82 48 C82 70 68 84 50 94 C32 84 18 70 18 48 L18 20 Z M50 22 L50 80',
  eel:'M14 70 C34 30 52 84 70 40 C78 22 88 20 92 28 C84 34 82 44 74 62 C58 96 34 44 14 70 Z',
  turtle:'M22 62 a28 20 0 0 1 56 0 Z M78 54 a9 9 0 1 0 .1 0 Z M30 72 L26 84 M66 72 L70 84 M36 50 L48 42 L62 50',
  anchor:'M50 12 a8 8 0 1 0 .1 0 Z M50 20 L50 84 M28 34 L72 34 M18 62 C24 80 38 88 50 88 C62 88 76 80 82 62 M18 62 L14 46 M18 62 L34 60 M82 62 L86 46 M82 62 L66 60',
  whale:'M10 56 C24 34 58 26 84 40 L92 26 L90 54 C82 74 40 82 18 70 Z M34 54 a4 4 0 1 0 .1 0 Z M50 74 C52 82 48 88 42 90',
  leviathan:'M8 66 C20 34 52 18 78 30 L92 14 L88 46 C96 62 84 80 60 84 C34 88 12 82 8 66 Z M40 50 a5 5 0 1 0 .1 0 Z',
  surge:'M50 92 C30 70 34 44 50 10 C66 44 70 70 50 92 Z M50 66 a10 14 0 1 0 .1 0 Z',
  snow:'M50 8 L50 92 M16 28 L84 72 M84 28 L16 72 M50 8 L38 20 M50 8 L62 20 M50 92 L38 80 M50 92 L62 80',
  ward:'M50 10 L84 26 L84 52 C84 72 68 86 50 92 C32 86 16 72 16 52 L16 26 Z M50 30 l6 14 15 2 -11 10 3 15 -13 -8 -13 8 3 -15 -11 -10 15 -2 Z',
  vortex:'M50 50 m-38 0 a38 38 0 1 1 38 38 a28 28 0 1 1 -28 -28 a18 18 0 1 1 18 18 a8 8 0 1 1 -8 -8',
  sprout:'M50 92 L50 52 M50 52 C36 52 26 42 24 26 C40 28 50 38 50 52 C50 38 60 28 76 26 C74 42 64 52 50 52 Z',
  moth:'M50 40 C34 18 14 16 12 34 C10 52 30 58 46 52 C32 58 24 72 32 82 C40 90 48 76 50 64 C52 76 60 90 68 82 C76 72 68 58 54 52 C70 58 90 52 88 34 C86 16 66 18 50 40 Z',
  boar:'M16 58 C16 38 36 26 58 30 L82 22 L78 44 C88 54 84 70 68 74 L66 86 L54 86 L52 76 L34 76 L30 86 L20 84 Z M66 46 a4 4 0 1 0 .1 0 Z',
  tree:'M50 92 L46 62 L30 46 M50 62 L70 40 M50 62 L50 34 M50 34 a18 18 0 1 0 .1 0 Z',
  stag:'M34 88 L40 58 L28 40 M40 58 L58 44 L72 52 L84 44 L76 66 L60 72 L58 88 M28 40 L20 22 M28 40 L38 24 M72 52 L80 34',
  witch:'M50 8 L76 52 L24 52 Z M14 58 L86 58 L78 68 L22 68 Z M50 68 a12 14 0 1 0 .1 0 Z',
  golem:'M32 30 L68 30 L76 52 L68 88 L54 88 L50 66 L44 88 L30 88 L24 52 Z M40 42 a4 4 0 1 0 .1 0 Z M60 42 a4 4 0 1 0 .1 0 Z',
  worldtree:'M50 94 L46 58 M50 58 C36 50 26 40 22 24 M50 58 C64 50 74 40 78 24 M50 58 L50 30 M30 22 a7 7 0 1 0 .1 0 Z M70 22 a7 7 0 1 0 .1 0 Z M50 20 a8 8 0 1 0 .1 0 Z',
  bloom:'M50 50 m-10 0 a10 10 0 1 0 20 0 a10 10 0 1 0 -20 0 M50 14 a10 16 0 1 0 .1 0 Z M50 86 a10 16 0 1 0 .1 0 Z M14 50 a16 10 0 1 0 .1 0 Z M86 50 a16 10 0 1 0 .1 0 Z',
  seeds:'M34 26 a10 14 0 1 0 .1 0 Z M62 20 a10 14 0 1 0 .1 0 Z M48 52 a10 14 0 1 0 .1 0 Z M28 74 a9 12 0 1 0 .1 0 Z M72 76 a9 12 0 1 0 .1 0 Z',
  spring:'M50 88 C26 72 22 44 36 26 C46 14 62 14 70 28 C78 42 68 56 54 54 C44 52 42 40 50 34',
  moon:'M68 12 A38 38 0 1 0 88 66 A30 30 0 1 1 68 12 Z',
  bell:'M50 14 a6 6 0 1 0 .1 0 Z M50 20 C34 28 28 44 28 62 L20 76 L80 76 L72 62 C72 44 66 28 50 20 Z M42 84 a8 8 0 1 0 16 0',
  mirror:'M50 10 a26 32 0 1 0 .1 0 Z M38 34 L58 58 M50 74 L50 92 M36 92 L64 92',
  widow:'M50 16 a14 16 0 1 0 .1 0 Z M28 92 C30 64 40 50 50 48 C60 50 70 64 72 92 Z M36 30 L64 30',
  baton:'M24 84 L72 24 M72 24 a9 9 0 1 0 .1 0 Z M30 66 a14 10 0 1 0 .1 0 Z',
  serpent:'M16 78 C40 78 30 48 52 48 C74 48 64 22 84 16 L78 34 L92 30 C84 52 66 60 52 60 C34 60 40 88 16 78 Z',
  angel:'M50 30 a12 12 0 1 0 .1 0 Z M50 42 L50 86 M50 52 C32 44 20 30 16 12 C32 18 44 30 50 44 C56 30 68 18 84 12 C80 30 68 44 50 52 Z',
  admiral:'M28 34 L72 34 L66 18 L50 28 L34 18 Z M34 48 a16 18 0 1 0 32 0 a16 18 0 1 0 -32 0 M42 48 a3 3 0 1 0 .1 0 Z M58 48 a3 3 0 1 0 .1 0 Z M40 84 L60 84',
  whisper:'M18 50 C34 30 66 30 82 50 C66 70 34 70 18 50 Z M50 50 m-9 0 a9 9 0 1 0 18 0 a9 9 0 1 0 -18 0',
  hunger:'M20 30 C34 52 66 52 80 30 L74 66 C60 84 40 84 26 66 Z M32 40 L38 54 L46 42 L54 54 L62 42 L68 54',
  requiem:'M38 78 a10 8 0 1 0 .1 0 Z M48 78 L48 22 L76 16 L76 66 a10 8 0 1 0 .1 0 Z M48 34 L76 28',
  eclipse:'M50 50 m-26 0 a26 26 0 1 0 52 0 a26 26 0 1 0 -52 0 M50 8 L50 18 M50 82 L50 92 M8 50 L18 50 M82 50 L92 50',
};

let uid = 0;

// A full card-art scene: gradient sky, moon, harbour silhouette, waves, emblem.
export function cardArtSVG(card) {
  const [light, dark] = FACTIONS[card.faction].hue;
  const id = 'g' + (++uid);
  const emblem = EMBLEMS[card.icon] || EMBLEMS.moon;
  const stars = Array.from({ length: 14 }, (_, i) => {
    const x = (i * 37 + (card.id || card.cardId || card.name).length * 11) % 100;
    const y = (i * 23 + 7) % 42;
    return `<circle cx="${x}" cy="${y}" r="${i % 3 === 0 ? 1.1 : 0.6}" fill="#fff" opacity="${0.35 + (i % 4) * 0.15}"/>`;
  }).join('');
  return `<svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" role="img" aria-label="${card.name} artwork">
    <defs>
      <linearGradient id="${id}s" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="${dark}"/><stop offset="0.62" stop-color="#101c3f"/><stop offset="1" stop-color="#070d1f"/>
      </linearGradient>
      <radialGradient id="${id}g" cx="0.5" cy="0.46" r="0.55">
        <stop offset="0" stop-color="${light}" stop-opacity="0.85"/><stop offset="1" stop-color="${light}" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <rect width="100" height="100" fill="url(#${id}s)"/>
    ${stars}
    <circle cx="82" cy="16" r="8" fill="#f4ead2" opacity="0.9"/>
    <circle cx="79" cy="14" r="7" fill="${dark}" opacity="0.55"/>
    <rect width="100" height="100" fill="url(#${id}g)"/>
    <path d="M0 84 L14 84 L18 72 L24 84 L38 84 L42 76 L48 84 L100 84 L100 100 L0 100 Z" fill="#050914" opacity="0.82"/>
    <circle cx="18" cy="70" r="2.2" fill="#ffb545"/><circle cx="42" cy="74" r="1.8" fill="#ffb545"/>
    <path d="M0 92 C14 86 26 98 40 92 C54 86 66 98 80 92 C88 89 94 90 100 92 L100 100 L0 100 Z" fill="${light}" opacity="0.28"/>
    <g transform="translate(21,14) scale(0.58)" fill="none" stroke="#fff7e0" stroke-width="5.2" stroke-linecap="round" stroke-linejoin="round">
      <path d="${emblem}"/>
    </g>
    <g transform="translate(21,14) scale(0.58)" fill="${light}" opacity="0.22"><path d="${emblem}"/></g>
  </svg>`;
}

// Decorative harbour skyline used behind the campaign map.
export function harbourSkylineSVG() {
  return `<svg viewBox="0 0 1000 560" preserveAspectRatio="none" style="position:absolute;inset:0;width:100%;height:100%">
    <circle cx="880" cy="70" r="42" fill="#f4ead2" opacity="0.85"/>
    <circle cx="862" cy="60" r="38" fill="#0d183c" opacity="0.5"/>
    ${Array.from({ length: 60 }, (_, i) =>
      `<circle cx="${(i * 167) % 1000}" cy="${(i * 89) % 300}" r="${i % 4 === 0 ? 2 : 1.1}" fill="#fff" opacity="${0.25 + (i % 5) * 0.12}"/>`).join('')}
    <path d="M0 470 L90 470 L110 410 L140 470 L260 470 L285 430 L320 470 L520 470 L545 405 L575 470 L760 470 L790 425 L825 470 L1000 470 L1000 560 L0 560 Z" fill="#050914" opacity="0.75"/>
    ${[110, 285, 545, 790].map(x => `<circle cx="${x}" cy="402" r="6" fill="#ffb545" opacity="0.9"/>`).join('')}
    <path d="M0 515 C140 495 260 535 400 515 C540 495 660 535 800 515 C880 504 940 508 1000 515 L1000 560 L0 560 Z" fill="#3ec6e0" opacity="0.16"/>
  </svg>`;
}
