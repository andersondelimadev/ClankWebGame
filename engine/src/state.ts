/** O estado completo de uma partida. Só dados; as regras estão nos outros módulos. */
import type { QueuedAction } from "./cardActions.js";
import type { DungeonRowState } from "./dungeonRow.js";
import type { GameEvent } from "./events.js";
import type { TurnState } from "./turnState.js";
import type {
  CountdownState,
  MarketState,
  PendingAction,
  PlayerState,
  ReserveState,
  TreasureState,
} from "./types.js";

export interface GameState extends CountdownState, TreasureState {
  players: PlayerState[];
  currentPlayerIndex: number;
  dungeonRow: DungeonRowState;
  reserve: ReserveState;
  market: MarketState;
  turnNumber: number;
  phase: "playing" | "ended";
  log: string[];
  /** Tudo o que aconteceu, em ordem; só cresce (como o `log`). Ver `events.ts`. */
  events: GameEvent[];
  /** Pontuação final por jogador — só definida quando `phase === "ended"`. */
  finalScores?: Record<string, number>;
  /**
   * Decisão pendente do jogador da vez (escolha, teleporte ou descarte). Enquanto não for
   * `null`, nenhuma outra ação é permitida.
   */
  pending: PendingAction | null;
  /** Ações de cartas que ainda vão acontecer; param enquanto houver uma decisão pendente. */
  queue: QueuedAction[];
  /** O que vale só durante o turno atual. */
  turn: TurnState;
}
