/** O diário da partida: texto para as pessoas (`log`) e dados para a interface (`events`). */
import type { GameEvent } from "./events.js";
import type { GameState } from "./state.js";

export interface Journal {
  log: (line: string) => void;
  emit: (event: GameEvent) => void;
}

/**
 * NÃO limitar o tamanho do log nem dos eventos (confirmado por bug real em playtest). O
 * servidor percorre o log com um índice que só sobe (`lastEngineLogIndex`); se o array
 * descartasse linhas antigas ao passar de um teto, o índice ficaria errado e a
 * sincronização pararia em silêncio pelo resto da partida. O limite para a tela é
 * problema de quem exibe. Uma partida inteira não passa de algumas centenas de linhas.
 */
export function createJournal(state: GameState): Journal {
  return {
    log: (line) => void state.log.push(line),
    emit: (event) => void state.events.push(event),
  };
}
