/**
 * Uma partida em andamento: liga o motor à mesa. Depois de cada mudança, de uma pessoa ou
 * de um bot, copia o estado, avisa o que aconteceu, entrega as mãos e acorda os bots.
 * Não conhece o Colyseus: a sala entrega o que ela precisa (`Table`).
 */
import type { GameEngine, GameEvent } from "@clank/engine";
import { botTurn } from "./bot.js";
import { botDelay, isBotSpeed } from "./botPace.js";
import { createBotPacer, type Schedule } from "./botPacer.js";
import type { ClankRoomState } from "./schema.js";
import { canAdjustPace, handFor } from "./spectators.js";
import { createStateMirror } from "./stateMirror.js";

/** O que a partida precisa de quem a hospeda. */
export interface Table {
  state: ClankRoomState;
  schedule: Schedule;
  /** Quem está conectado, jogando ou assistindo. */
  viewers: () => string[];
  announce: (events: GameEvent[]) => void;
  sendHand: (viewerId: string, hand: string[]) => void;
}

export function createMatch(engine: GameEngine, table: Table, paceScale = 1) {
  const mirror = createStateMirror(engine, table.state);

  /**
   * Os eventos saem depois do estado (quem hospeda garante), para a tela nunca animar algo
   * que ainda não mostra.
   */
  function publish(): GameEvent[] {
    const events = mirror.sync();
    table.state.paceAdjustable = canAdjustPace(table.state);
    if (events.length > 0) table.announce(events);
    return events;
  }

  /** Envia só a este participante a mão que ele pode ver (ver `handFor`). */
  function showHand(viewerId: string) {
    const hand = handFor(engine, table.state, viewerId);
    if (hand) table.sendHand(viewerId, hand);
  }

  const showHands = () => table.viewers().forEach(showHand);

  const pacer = createBotPacer({
    engine,
    isBot: (id) => table.state.players.get(id)?.isBot === true,
    movesFor: (id) => botTurn(engine, id, table.state.players.get(id)!.botStyle),
    schedule: table.schedule,
    delay: (events) => botDelay(table.state.botSpeed, events, paceScale),
    afterMove: () => {
      const events = publish();
      showHands();
      return events;
    },
  });

  return {
    start() {
      const events = publish();
      showHands();
      pacer.wake(events);
    },
    /** A jogada de uma pessoa. Se o motor recusar, o erro sobe e nada mais acontece. */
    act(playerId: string, action: (engine: GameEngine) => void) {
      action(engine);
      const events = publish();
      showHand(playerId);
      pacer.wake(events);
    },
    setBotSpeed(speed: unknown) {
      if (!isBotSpeed(speed) || !canAdjustPace(table.state)) return;
      table.state.botSpeed = speed;
      pacer.reschedule();
    },
    /** Mudou quem está à mesa: mostra como ficou e, se a vez agora é de um bot, ele joga. */
    resume() {
      const events = publish();
      showHands();
      pacer.wake(events);
    },
    showHand,
    stop: pacer.stop,
  };
}

export type Match = ReturnType<typeof createMatch>;
