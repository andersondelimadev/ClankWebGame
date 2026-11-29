/**
 * Marca-passo: pede ao bot uma jogada de cada vez, com uma pausa antes de cada uma. Não
 * sabe jogar (`bot.ts`), não sabe quanto esperar (`botPace.ts`) e não conhece a rede.
 */
import type { GameEngine, GameEvent } from "@clank/engine";
import type { BotMoves } from "./bot.js";

/** Agenda algo para daqui a pouco e devolve como cancelar. O relógio vem de fora. */
export type Schedule = (run: () => void, ms: number) => () => void;

export interface BotPacerOptions {
  engine: GameEngine;
  isBot: (playerId: string) => boolean;
  /** As jogadas do turno que o bot vai fazer. */
  movesFor: (botId: string) => BotMoves;
  schedule: Schedule;
  /** Quanto esperar depois destes acontecimentos; `null` = não continuar. */
  delay: (events: GameEvent[]) => number | null;
  /** Mostra a jogada feita e devolve o que aconteceu nela. */
  afterMove: () => GameEvent[];
}

export function createBotPacer({ engine, isBot, movesFor, schedule, delay, afterMove }: BotPacerOptions) {
  let cancel: (() => void) | null = null;
  let turn: { number: number; moves: BotMoves } | null = null;
  let latest: GameEvent[] = [];

  /** Chamar depois de qualquer mudança: se a vez é de um bot, agenda a próxima jogada. */
  function wake(events: GameEvent[] = latest) {
    latest = events;
    if (cancel || engine.state.phase !== "playing" || !isBot(engine.currentPlayer.id)) return;
    const ms = delay(events);
    if (ms !== null) cancel = schedule(move, ms);
  }

  function move() {
    cancel = null;
    const { turnNumber } = engine.state;
    if (turn?.number !== turnNumber) turn = { number: turnNumber, moves: movesFor(engine.currentPlayer.id) };
    // Se o turno acabou sem a vez passar, a próxima espera recomeça um turno novo.
    if (turn.moves.next().done) turn = null;
    wake(afterMove());
  }

  function stop() {
    cancel?.();
    cancel = null;
  }

  return {
    wake,
    stop,
    /** Quando o tempo de espera muda (outra velocidade, pausa, retomada). */
    reschedule() {
      stop();
      wake();
    },
  };
}

export type BotPacer = ReturnType<typeof createBotPacer>;
