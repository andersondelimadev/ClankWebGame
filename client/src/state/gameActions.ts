/** As jogadas. Cada uma limpa o aviso de erro anterior e vai para o servidor. */
import type { MarketItemId } from "@clank/engine";
import { connection, useSession } from "./sessionStore";

function play(message: string, argument?: unknown) {
  useSession.setState({ actionError: null });
  connection.send(message, argument);
}

export const gameActions = {
  playCard: (cardId: string) => play("play_card", cardId),
  /** Uma mensagem só: o motor joga a mão de forma atômica (ver `playAllCards`). */
  playAllCards: () => play("play_all_cards"),
  acquireCard: (slotIndex: number) => play("acquire_card", slotIndex),
  fightMonster: (slotIndex: number) => play("fight_monster", slotIndex),
  acquireFromReserve: (cardId: string) => play("acquire_from_reserve", cardId),
  movePlayer: (roomId: string) => play("move_player", roomId),
  teleportTo: (roomId: string) => play("teleport_to", roomId),
  takeArtifact: () => play("take_artifact"),
  resolveChoice: (optionIndex: number) => play("resolve_choice", optionIndex),
  resolveDiscardChoice: (cardId: string) => play("resolve_discard_choice", cardId),
  resolvePick: (targetIndex: number) => play("resolve_pick", targetIndex),
  leaveDungeon: () => play("leave_dungeon"),
  buyMarketItem: (item: MarketItemId) => play("buy_market_item", item),
  endTurn: () => play("end_turn"),
};
