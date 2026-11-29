/**
 * O protocolo da partida: qual mensagem do navegador chama qual ação do motor. Uma ação
 * nova é uma linha nova aqui; a sala não muda.
 */
import type { GameEngine, MarketItemId } from "@clank/engine";

/** `argument` é o que veio pela rede; quem valida as regras é o motor. */
type GameAction = (engine: GameEngine, playerId: string, argument: unknown) => void;

export const GAME_ACTIONS: Record<string, GameAction> = {
  play_card: (engine, id, cardId) => engine.playCard(id, cardId as string),
  play_all_cards: (engine, id) => engine.playAllCards(id),
  acquire_card: (engine, id, slot) => engine.acquireCard(id, slot as number),
  fight_monster: (engine, id, slot) => engine.fightMonster(id, slot as number),
  acquire_from_reserve: (engine, id, cardId) => engine.acquireFromReserve(id, cardId as string),
  move_player: (engine, id, roomId) => engine.movePlayer(id, roomId as string),
  teleport_to: (engine, id, roomId) => engine.teleportTo(id, roomId as string),
  take_artifact: (engine, id) => engine.takeArtifact(id),
  leave_dungeon: (engine, id) => engine.leaveDungeon(id),
  buy_market_item: (engine, id, item) => engine.buyMarketItem(id, item as MarketItemId),
  end_turn: (engine, id) => engine.endTurn(id),
  resolve_choice: (engine, id, option) => engine.resolveChoice(id, option as number),
  resolve_discard_choice: (engine, id, cardId) => engine.resolveDiscardChoice(id, cardId as string),
  resolve_pick: (engine, id, target) => engine.resolvePick(id, target as number),
};
