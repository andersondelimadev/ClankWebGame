/** O log que a tela mostra: só as últimas linhas (o log completo fica no motor). */
import type { ClankRoomState } from "./schema.js";

export const MAX_LOG_LINES = 30;

export function appendLog(state: ClankRoomState, line: string) {
  state.log.push(line);
  while (state.log.length > MAX_LOG_LINES) {
    state.log.shift();
  }
}
