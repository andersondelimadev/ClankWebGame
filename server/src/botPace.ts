/** Quanto esperar antes da próxima jogada de um bot, para dar tempo de acompanhar. */
import type { GameEvent } from "@clank/engine";

/** Pausa antes de cada jogada, em milissegundos; `null` = parado. */
export const BOT_SPEEDS = { slow: 2200, normal: 1100, fast: 400, paused: null } as const;

export type BotSpeed = keyof typeof BOT_SPEEDS;

/** Chega pela rede, então pode ser qualquer coisa. */
export function isBotSpeed(value: unknown): value is BotSpeed {
  return typeof value === "string" && Object.hasOwn(BOT_SPEEDS, value);
}

/** A cena do dragão fica 2,6 s na tela (`DRAGON_SCENE_MS` no cliente), mais um respiro. */
const AFTER_DRAGON_MS = 2800;

/** `scale` encurta a pausa das jogadas nos testes; a espera pela cena do dragão não. */
export function botDelay(speed: BotSpeed, events: GameEvent[], scale = 1): number | null {
  const base = BOT_SPEEDS[speed];
  if (base === null) return null;
  const pause = Math.round(base * scale);
  return events.some((event) => event.type === "dragonAttacked") ? Math.max(pause, AFTER_DRAGON_MS) : pause;
}
