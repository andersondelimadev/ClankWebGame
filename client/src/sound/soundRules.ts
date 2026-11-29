/**
 * Quais sons tocar a partir do que aconteceu. Função pura: recebe os eventos de um envio e
 * devolve no máximo dois sons. Não toca nada e não conhece React.
 */
import type { GameEvent } from "@clank/engine";

export type SoundName =
  | "roar" | "hurt" | "turn" | "knockout" | "escape" | "victory" | "defeat"
  | "treasure" | "card" | "coins" | "strike" | "drum" | "step" | "clank" | "heal";

export interface Cue {
  sound: SoundName;
  /** De 0 a 1, antes do volume escolhido pela pessoa. */
  volume: number;
}

export interface Listener {
  myId: string;
  /** Falso para quem só assiste. */
  playing: boolean;
  /** Bots no ritmo rápido: os sons miúdos viram metralhadora. */
  fastBots: boolean;
}

const HIGH = 3;
const MEDIUM = 2;
const LOW = 1;
const MAX_PER_BATCH = 2;
/** Volume do que acontece com os outros. */
const OTHERS_VOLUME = 0.45;

interface Candidate {
  sound: SoundName;
  priority: number;
  /** De quem é o acontecimento; ausente = da mesa toda. */
  playerId?: string;
}

type Rules = {
  [Type in GameEvent["type"]]: (event: Extract<GameEvent, { type: Type }>, listener: Listener) => Candidate | null;
};

const silent = () => null;
const own = (sound: SoundName, priority: number) => (event: { playerId: string }) => ({
  sound,
  priority,
  playerId: event.playerId,
});

/** Um tipo novo de evento só compila depois de dizer como soa (ou que é mudo). */
const RULES: Rules = {
  dragonAttacked: () => ({ sound: "roar", priority: HIGH }),
  playerDamaged: own("hurt", HIGH),
  turnChanged: ({ playerId }, { myId }) => (playerId === myId ? { sound: "turn", priority: HIGH, playerId } : null),
  playerKnockedOut: own("knockout", HIGH),
  playerEscaped: own("escape", HIGH),
  gameEnded: ({ winnerId }, { myId, playing }) => ({
    sound: winnerId === null || (playing && winnerId !== myId) ? "defeat" : "victory",
    priority: HIGH,
  }),
  treasureObtained: own("treasure", MEDIUM),
  cardPlayed: own("card", MEDIUM),
  cardAcquired: own("coins", MEDIUM),
  itemBought: own("coins", MEDIUM),
  monsterDefeated: own("strike", MEDIUM),
  countdownAdvanced: () => ({ sound: "drum", priority: MEDIUM }),
  playerMoved: own("step", LOW),
  clankChanged: ({ playerId, delta }) => (delta > 0 ? { sound: "clank", priority: LOW, playerId } : null),
  roomEffect: ({ playerId, effect }) =>
    effect === "healingFountain" ? { sound: "heal", priority: LOW, playerId } : null,
  cardTrashed: silent,
  rowCardReplaced: silent,
};

export function soundsFor(events: GameEvent[], listener: Listener): Cue[] {
  const candidates = events.flatMap((event) => {
    const rule = RULES[event.type] as (e: GameEvent, l: Listener) => Candidate | null;
    const found = rule(event, listener);
    if (!found) return [];
    const mine = found.playerId === undefined || found.playerId === listener.myId;
    if (!mine && found.priority < HIGH) return [];
    if (listener.fastBots && found.priority === LOW) return [];
    return [{ ...found, volume: mine ? 1 : OTHERS_VOLUME }];
  });

  // Os mais importantes primeiro; o mesmo som toca uma vez só, no volume mais alto pedido.
  candidates.sort((a, b) => b.priority - a.priority || b.volume - a.volume);
  const chosen = new Map<SoundName, Cue>();
  for (const { sound, volume } of candidates) {
    if (!chosen.has(sound) && chosen.size < MAX_PER_BATCH) chosen.set(sound, { sound, volume });
  }
  return [...chosen.values()];
}
