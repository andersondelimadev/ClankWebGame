/**
 * Os sons do jogo, em dados: nada de arquivo para baixar nem dúvida de licença. Cada som é um
 * punhado de vozes que a Web Audio sintetiza (`synth.ts`). Um som novo é uma entrada aqui.
 */
import type { SoundName } from "./soundRules";

export interface Voice {
  /** `noise` é chiado filtrado; as demais são formas de onda. */
  wave: OscillatorType | "noise";
  /** Frequência (ou corte do filtro, no chiado) no começo e no fim, em Hz. */
  from: number;
  to?: number;
  /** Quando começa e quanto dura, em segundos. */
  at?: number;
  length: number;
  /** Altura do pico, de 0 a 1. */
  gain: number;
}

const note = (from: number, at: number, length: number, gain = 0.16, wave: OscillatorType = "triangle"): Voice => ({
  wave,
  from,
  at,
  length,
  gain,
});

export const RECIPES: Record<SoundName, Voice[]> = {
  // Rugido grave, com os cubos caindo logo depois.
  roar: [
    { wave: "sawtooth", from: 150, to: 45, length: 0.9, gain: 0.22 },
    { wave: "noise", from: 900, to: 120, length: 0.9, gain: 0.2 },
    { wave: "square", from: 900, to: 500, at: 0.55, length: 0.05, gain: 0.06 },
    { wave: "square", from: 760, to: 420, at: 0.66, length: 0.05, gain: 0.06 },
    { wave: "square", from: 640, to: 360, at: 0.75, length: 0.05, gain: 0.06 },
  ],
  hurt: [
    { wave: "sine", from: 180, to: 55, length: 0.22, gain: 0.35 },
    { wave: "noise", from: 700, to: 150, length: 0.12, gain: 0.14 },
  ],
  turn: [note(880, 0, 0.22), note(1320, 0.1, 0.35)],
  knockout: [{ wave: "triangle", from: 330, to: 55, length: 0.8, gain: 0.28 }],
  escape: [note(523, 0, 0.14), note(659, 0.11, 0.14), note(784, 0.22, 0.14), note(1047, 0.33, 0.4)],
  victory: [note(523, 0, 0.18), note(659, 0.15, 0.18), note(784, 0.3, 0.18), note(1047, 0.45, 0.6, 0.2)],
  defeat: [note(392, 0, 0.28), note(330, 0.24, 0.28), note(262, 0.48, 0.65, 0.2)],
  treasure: [note(1175, 0, 0.18, 0.1, "sine"), note(1568, 0.07, 0.2, 0.1, "sine"), note(2093, 0.14, 0.35, 0.1, "sine")],
  card: [{ wave: "noise", from: 4200, to: 1400, length: 0.12, gain: 0.2 }],
  coins: [note(1480, 0, 0.07, 0.09, "square"), note(1976, 0.06, 0.12, 0.09, "square")],
  strike: [
    { wave: "noise", from: 5000, to: 700, length: 0.16, gain: 0.2 },
    { wave: "square", from: 420, to: 160, at: 0.02, length: 0.14, gain: 0.09 },
  ],
  drum: [{ wave: "sine", from: 120, to: 48, length: 0.3, gain: 0.35 }],
  step: [{ wave: "noise", from: 1200, to: 300, length: 0.1, gain: 0.3 }],
  clank: [
    { wave: "square", from: 1760, to: 1500, length: 0.06, gain: 0.05 },
    { wave: "sine", from: 2637, to: 2400, length: 0.14, gain: 0.07 },
  ],
  heal: [note(659, 0, 0.25, 0.1, "sine"), note(988, 0.12, 0.4, 0.1, "sine")],
};
