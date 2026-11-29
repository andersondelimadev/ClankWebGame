/**
 * Os desenhos dos ícones do jogo: arte própria, em SVG, numa grade de 64 x 64. Cada entrada
 * vira um PNG em `client/src/assets/icons/` com `npm run icons`.
 *
 * Para ler bem pequeno (14 px no mapa): formas cheias, contorno escuro e pouco detalhe.
 */
const INK = "#0b1020";

/** Traço escuro em volta de uma forma cheia. */
const shape = (d, fill, width = 4) =>
  `<path d="${d}" fill="${fill}" stroke="${INK}" stroke-width="${width}" stroke-linejoin="round" stroke-linecap="round"/>`;
const circle = (cx, cy, r, fill, width = 4) =>
  `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}" stroke="${INK}" stroke-width="${width}"/>`;
const rect = (x, y, w, h, fill, radius = 4, extra = "") =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${radius}" fill="${fill}" stroke="${INK}" stroke-width="4" ${extra}/>`;
/** Linha colorida com borda escura (duas passadas). */
const line = (d, color, width = 6) =>
  `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${width + 5}" stroke-linecap="round" stroke-linejoin="round"/>` +
  `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
const shine = (d) => `<path d="${d}" fill="none" stroke="#ffffff" stroke-opacity="0.7" stroke-width="3" stroke-linecap="round"/>`;

const HEART = "M32 56 C8 40 4 30 4 21 C4 12 11 7 19 7 C25 7 30 11 32 16 C34 11 39 7 45 7 C53 7 60 12 60 21 C60 30 56 40 32 56 Z";
const sword = (transform) =>
  `<g transform="${transform}">${shape("M29 4 L35 4 L38 40 L26 40 Z", "#e2e8f0", 3)}${shape("M18 40 H46 V47 H18 Z", "#f59e0b", 3)}${shape("M28 47 H36 V59 H28 Z", "#92400e", 3)}</g>`;
const card = (x, y, angle, fill) =>
  `<g transform="rotate(${angle} ${x + 13} ${y + 20})">${rect(x, y, 26, 40, fill, 5)}</g>`;
const star = (cx, cy, r) => {
  const s = r * 0.32;
  return `M${cx} ${cy - r} L${cx + s} ${cy - s} L${cx + r} ${cy} L${cx + s} ${cy + s} L${cx} ${cy + r} L${cx - s} ${cy + s} L${cx - r} ${cy} L${cx - s} ${cy - s} Z`;
};

export const ICONS = {
  // Recursos
  skill: shape("M32 3 L56 32 L32 61 L8 32 Z", "#38bdf8") + shine("M22 28 L32 15"),
  swords: sword("rotate(45 32 32)") + sword("rotate(-45 32 32)"),
  boots:
    shape("M18 6 H36 V32 C44 36 58 38 58 48 V52 H14 V30 Z", "#b45309") +
    shape("M14 52 H58 V59 H14 Z", "#451a03") +
    shine("M22 13 V30"),
  gold: circle(32, 32, 27, "#fbbf24") + circle(32, 32, 16, "#f59e0b", 3) + shine("M17 24 C20 18 24 15 30 14"),
  clank:
    shape("M32 7 C20 7 16 17 16 28 C16 40 11 43 8 48 H56 C53 43 48 40 48 28 C48 17 44 7 32 7 Z", "#f59e0b") +
    circle(32, 55, 6, "#fbbf24") +
    shine("M23 20 C24 16 27 14 30 14"),

  // Vida
  heart: shape(HEART, "#ef4444") + shine("M13 22 C13 17 16 14 20 14"),
  heal: shape(HEART, "#22c55e") + line("M32 22 V42 M22 32 H42", "#ffffff", 5),
  hurt: shape(HEART, "#ef4444") + `<path d="M34 14 L26 28 L37 34 L28 50" fill="none" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/>`,
  skull:
    shape("M32 5 C17 5 7 16 7 29 C7 37 11 43 17 46 V58 H47 V46 C53 43 57 37 57 29 C57 16 47 5 32 5 Z", "#e2e8f0") +
    circle(22, 30, 7, INK, 0) +
    circle(42, 30, 7, INK, 0) +
    `<path d="M32 38 L28 46 H36 Z M26 52 V58 M32 52 V58 M38 52 V58" fill="${INK}" stroke="${INK}" stroke-width="3"/>`,

  // Cartas
  cards: card(8, 16, -18, "#94a3b8") + card(30, 16, 18, "#cbd5e1") + card(19, 9, 0, "#f8fafc") + shape("M32 20 L40 29 L32 38 L24 29 Z", "#f59e0b", 3),
  deck: rect(20, 6, 32, 44, "#475569", 5) + rect(12, 14, 32, 44, "#6366f1", 5) + shape("M28 26 L36 36 L28 46 L20 36 Z", "#c7d2fe", 3),
  hand: card(6, 18, -26, "#e2e8f0") + card(32, 18, 26, "#e2e8f0") + card(19, 10, 0, "#f8fafc"),
  discard: shape("M14 20 H50 L46 59 H18 Z", "#94a3b8") + shape("M9 12 H55 V20 H9 Z", "#cbd5e1") + shape("M24 5 H40 V12 H24 Z", "#cbd5e1", 3) + shine("M25 28 L26 50"),
  tome: shape("M12 8 C12 6 14 5 16 5 H52 V59 H16 C14 59 12 57 12 55 Z", "#dc2626") + shape("M20 5 V59", "none") + shape("M36 22 L43 31 L36 40 L29 31 Z", "#fbbf24", 3),
  cart: line("M5 9 H14 L22 42 H50 L58 18 H17", "#cbd5e1", 5) + circle(26, 53, 6, "#f59e0b") + circle(46, 53, 6, "#f59e0b"),

  // Dragão, monstros e perigo
  dragon:
    shape("M18 14 L8 3 L10 24 Z M46 14 L56 3 L54 24 Z", "#fbbf24") +
    shape("M32 8 C16 8 8 20 8 32 C8 42 15 46 20 50 L24 60 H40 L44 50 C49 46 56 42 56 32 C56 20 48 8 32 8 Z", "#dc2626") +
    shape("M15 27 L28 31 L24 38 L17 35 Z M49 27 L36 31 L40 38 L47 35 Z", "#fde047", 3) +
    circle(27, 50, 2.5, INK, 0) +
    circle(37, 50, 2.5, INK, 0),
  monster:
    shape("M16 18 L8 5 L26 12 Z M48 18 L56 5 L38 12 Z", "#fde68a") +
    circle(32, 35, 25, "#a855f7") +
    circle(23, 30, 6, "#fef9c3", 3) +
    circle(41, 30, 6, "#fef9c3", 3) +
    shape("M19 44 C25 54 39 54 45 44 Z", INK, 2) +
    `<path d="M24 45 L27 50 L30 45 Z M34 45 L37 50 L40 45 Z" fill="#ffffff"/>`,
  hourglass: shape("M14 5 H50 V11 C50 22 39 27 37 32 C39 37 50 42 50 53 V59 H14 V53 C14 42 25 37 27 32 C25 27 14 22 14 11 Z", "#e0f2fe") + shape("M22 14 H42 C40 21 35 24 32 28 C29 24 24 21 22 14 Z M21 54 C23 45 29 43 32 40 C35 43 41 45 43 54 Z", "#f59e0b", 2),
  exhausted: shape("M20 8 H44 L58 26 L32 58 L6 26 Z", "#818cf8") + shape("M6 26 H58 M20 8 L27 26 L32 58 L37 26 L44 8", "none", 3),

  // Tesouros e lugares
  artifact:
    shape("M14 7 H50 C50 26 43 36 36 38 V46 L46 52 V58 H18 V52 L28 46 V38 C21 36 14 26 14 7 Z", "#fbbf24") +
    shape("M32 14 L39 21 L32 29 L25 21 Z", "#f43f5e", 3) +
    shine("M20 13 C20 20 22 25 24 28"),
  monkey:
    circle(11, 32, 8, "#92400e") +
    circle(53, 32, 8, "#92400e") +
    circle(32, 31, 23, "#92400e") +
    shape("M32 24 C27 17 16 20 18 31 C13 42 22 53 32 53 C42 53 51 42 46 31 C48 20 37 17 32 24 Z", "#fcd9a8", 3) +
    circle(26, 32, 3, INK, 0) +
    circle(38, 32, 3, INK, 0) +
    `<path d="M25 42 C29 46 35 46 39 42" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>`,
  secret: shape(star(27, 35, 24), "#c084fc") + shape(star(49, 15, 12), "#fde047", 3),
  teleport: circle(32, 32, 27, "#6366f1") + `<path d="M32 32 C32 26 41 26 41 33 C41 43 24 44 23 32 C22 17 46 15 49 31 C52 47 34 55 22 49" fill="none" stroke="#e0e7ff" stroke-width="5" stroke-linecap="round"/>`,
  escape: rect(34, 6, 24, 52, "#92400e", 3) + circle(40, 33, 2.5, "#fbbf24", 0) + line("M6 32 H30 M20 21 L31 32 L20 43", "#4ade80", 7),
  entrance: shape("M10 59 V28 C10 15 20 6 32 6 C44 6 54 15 54 28 V59 Z", "#a16207") + shape("M19 59 V30 C19 22 25 16 32 16 C39 16 45 22 45 30 V59 Z", "#1c1917", 3) + circle(38, 40, 3, "#fbbf24", 0),
  market: shape("M10 28 V58 H54 V28 Z", "#fde68a") + shape("M6 14 L12 6 H52 L58 14 V24 C54 31 48 31 45 24 C41 31 35 31 32 24 C29 31 23 31 19 24 C16 31 10 31 6 24 Z", "#ef4444") + rect(25, 38, 14, 20, "#92400e", 2),
  lock: line("M20 30 V20 C20 4 44 4 44 20 V30", "#cbd5e1", 6) + rect(11, 28, 42, 31, "#fbbf24", 6) + circle(32, 40, 5, INK, 0) + `<rect x="29.5" y="42" width="5" height="10" fill="${INK}"/>`,
  footprint:
    shape("M22 25 C32 24 34 34 30 43 C28 50 30 58 22 59 C13 60 13 50 14 43 C10 35 13 26 22 25 Z", "#fef3c7") +
    circle(13, 17, 5, "#fef3c7", 3) +
    circle(24, 12, 5.5, "#fef3c7", 3) +
    circle(35, 15, 4.5, "#fef3c7", 3) +
    circle(43, 22, 3.5, "#fef3c7", 3),
  pickaxe: line("M16 58 L42 24", "#b45309", 7) + shape("M8 19 C22 4 46 5 60 24 C46 18 38 19 33 24 C28 19 20 16 8 19 Z", "#cbd5e1"),
  bag: shape("M23 20 L18 7 H46 L41 20 C52 26 58 38 56 48 C54 56 46 59 32 59 C18 59 10 56 8 48 C6 38 12 26 23 20 Z", "#a16207") + line("M22 21 H42", "#fbbf24", 4),

  // Placar e interface
  star: shape("M32 4 L40 23 L60 24 L44 37 L50 58 L32 46 L14 58 L20 37 L4 24 L24 23 Z", "#fbbf24"),
  trophy: line("M16 12 H7 C7 25 12 30 20 31 M48 12 H57 C57 25 52 30 44 31", "#fbbf24", 4) + shape("M16 6 H48 V22 C48 34 41 40 32 40 C23 40 16 34 16 22 Z", "#fbbf24") + shape("M28 40 H36 V49 H46 V58 H18 V49 H28 Z", "#d97706") + shine("M23 13 V24"),
  bot: line("M32 17 V7", "#94a3b8", 4) + circle(32, 7, 4, "#f43f5e", 3) + rect(9, 17, 46, 38, "#94a3b8", 11) + circle(23, 33, 6, "#67e8f9", 3) + circle(41, 33, 6, "#67e8f9", 3) + line("M23 46 H41", "#e2e8f0", 3),
  eye: shape("M4 32 C14 14 50 14 60 32 C50 50 14 50 4 32 Z", "#f8fafc") + circle(32, 32, 11, "#f59e0b", 3) + circle(32, 32, 5, INK, 0),
  soundOn: shape("M6 22 H18 L34 8 V56 L18 42 H6 Z", "#e2e8f0") + line("M43 22 C48 28 48 36 43 42 M52 14 C62 24 62 40 52 50", "#fbbf24", 5),
  soundLow: shape("M6 22 H18 L34 8 V56 L18 42 H6 Z", "#e2e8f0") + line("M43 22 C48 28 48 36 43 42", "#fbbf24", 5),
  soundOff: shape("M6 22 H18 L34 8 V56 L18 42 H6 Z", "#94a3b8") + line("M42 24 L58 40 M58 24 L42 40", "#f87171", 6),
  check: line("M10 34 L25 49 L54 17", "#4ade80", 9),
  close: line("M16 16 L48 48 M48 16 L16 48", "#e2e8f0", 7),
  pause: rect(13, 10, 13, 44, "#e2e8f0", 3) + rect(38, 10, 13, 44, "#e2e8f0", 3),
  reset: line("M14 26 C19 13 36 8 47 17 C59 28 55 48 40 54 C30 58 19 53 15 45", "#e2e8f0", 6) + shape("M5 12 L28 22 L9 36 Z", "#e2e8f0", 3),
  effects: shape(star(30, 34, 27), "#fde047") + shape(star(51, 13, 10), "#ffffff", 3),
};

export const svgFor = (name, size = 96) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 64 64">${ICONS[name]}</svg>`;
