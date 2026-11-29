/**
 * Os jeitos de jogar dos bots, em dados. Um jeito novo é uma entrada em `BOT_PROFILES`; o
 * bot (`bot.ts`) não muda.
 */
import type { MarketItemId } from "@clank/engine";

export interface BotProfile {
  /** Como aparece na tela. */
  label: string;
  /** Quanto um ponto de dano pesa, em Boots, na escolha do caminho. */
  damageWeight: number;
  /** A partir deste dano, procura o artefato mais perto em vez do mais valioso. */
  retreatDamage: number;
  /** Quantas Boots de distância um ponto de artefato compensa (0 = só o mais perto). */
  artifactGreed: number;
  /** Boots que o bot conta andar por turno, para saber se ainda dá tempo de sair. */
  bootsPerTurn: number;
  /** Peso de cada atributo na escolha de cartas. `clank` é quanto o barulho incomoda. */
  card: { points: number; boots: number; swords: number; skill: number; gold: number; draw: number; clank: number };
  /** O que compra no Mercado, em ordem de preferência. */
  market: MarketItemId[];
}

export const BOT_PROFILES = {
  cautious: {
    label: "cauteloso",
    damageWeight: 5,
    retreatDamage: 4,
    artifactGreed: 0.1,
    bootsPerTurn: 1.3,
    card: { points: 0.5, boots: 4, swords: 2, skill: 1.5, gold: 0.5, draw: 2, clank: 3 },
    market: ["crown"],
  },
  bold: {
    label: "ousado",
    damageWeight: 2,
    retreatDamage: 7,
    artifactGreed: 0.5,
    bootsPerTurn: 1.8,
    card: { points: 2, boots: 2.5, swords: 2, skill: 2, gold: 1, draw: 2, clank: 1 },
    market: ["crown"],
  },
} satisfies Record<string, BotProfile>;

export type BotStyle = keyof typeof BOT_PROFILES;
/** O que se escolhe na sala: um dos jeitos, ou os dois alternados. */
export type BotLevel = BotStyle | "mixed";

const STYLES = Object.keys(BOT_PROFILES) as BotStyle[];

/** Chega pela rede, então pode ser qualquer coisa. */
export function isBotLevel(value: unknown): value is BotLevel {
  return value === "mixed" || (typeof value === "string" && Object.hasOwn(BOT_PROFILES, value));
}

/** O jeito do N-ésimo bot da mesa (a contar de zero) num nível. */
export function styleFor(level: BotLevel, index: number): BotStyle {
  return level === "mixed" ? STYLES[index % STYLES.length] : level;
}
