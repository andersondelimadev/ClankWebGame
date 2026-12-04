/**
 * Espelho: copia o estado do motor para o estado sincronizado com os navegadores e lembra
 * até onde o log e os eventos já foram repassados. Não aplica regra nenhuma.
 */
import { outcomeOf, scoreBreakdown, type GameEngine, type GameEvent } from "@clank/engine";
import { appendLog } from "./roomLog.js";
import type { ClankRoomState } from "./schema.js";

export function createStateMirror(engine: GameEngine, target: ClankRoomState) {
  let forwardedLogLines = 0;
  let forwardedEvents = 0;
  return {
    /** Devolve os eventos que aconteceram desde a última vez, para a sala transmitir. */
    sync(): GameEvent[] {
      copyState(engine, target);
      // Só as linhas novas desde a última vez (ex: "O dragão atacou!").
      const { log } = engine.state;
      for (; forwardedLogLines < log.length; forwardedLogLines++) {
        appendLog(target, log[forwardedLogLines]);
      }
      const events = engine.state.events.slice(forwardedEvents);
      forwardedEvents += events.length;
      return events;
    },
  };
}

function copyState(engine: GameEngine, target: ClankRoomState) {
  const { state } = engine;

  target.turnNumber = state.turnNumber;
  target.currentPlayerId = state.players[state.currentPlayerIndex]?.id ?? "";
  target.dragonRageTrack = state.dragon.rageTrackPosition;
  target.blackCubesInBag = state.dragon.blackCubesInBag;
  target.countdownTrack = state.countdownTrack;
  target.countdownPlayerId = state.countdownPlayerId ?? "";
  target.marketKeysRemaining = state.market.masterKeysRemaining;
  target.marketBackpacksRemaining = state.market.backpacksRemaining;
  target.marketCrownsAvailable.clear();
  for (const value of state.market.crownsAvailable) target.marketCrownsAvailable.push(value);
  if (state.phase === "ended") target.phase = "ended";
  target.pendingJson = state.pending ? JSON.stringify(state.pending) : "";
  target.gemDiscount = state.turn.perks.gemDiscount;

  target.dungeonRowSlots.clear();
  for (const id of state.dungeonRow.slots) target.dungeonRowSlots.push(id ?? "");

  for (const [id, count] of Object.entries(state.reserve.remaining)) {
    target.reserveRemaining.set(id, count);
  }

  for (const [roomId, claimed] of Object.entries(state.claimedArtifacts)) {
    target.claimedArtifacts.set(roomId, claimed);
  }

  for (const [idolName, claimed] of Object.entries(state.claimedMonkeyIdols)) {
    target.claimedMonkeyIdols.set(idolName, claimed);
  }

  for (const enginePlayer of state.players) {
    const schemaPlayer = target.players.get(enginePlayer.id);
    if (!schemaPlayer) continue;
    schemaPlayer.knockedOut = enginePlayer.knockedOut;
    schemaPlayer.handCount = enginePlayer.hand.length;
    schemaPlayer.drawPileCount = enginePlayer.drawPile.length;
    schemaPlayer.discardPileCount = enginePlayer.discardPile.length;
    schemaPlayer.skill = enginePlayer.resources.skill;
    schemaPlayer.swords = enginePlayer.resources.swords;
    schemaPlayer.boots = enginePlayer.resources.boots;
    schemaPlayer.gold = enginePlayer.gold;
    schemaPlayer.clank = enginePlayer.clank;
    schemaPlayer.damage = enginePlayer.damage;
    schemaPlayer.roomId = enginePlayer.roomId;
    schemaPlayer.points = enginePlayer.points;
    schemaPlayer.artifactPoints = enginePlayer.artifactPoints;
    schemaPlayer.artifactsCarried = enginePlayer.artifactsCarried;
    schemaPlayer.monkeyIdolsHeld = enginePlayer.monkeyIdolsHeld.length;
    schemaPlayer.hasMasterKey = enginePlayer.hasMasterKey;
    schemaPlayer.hasBackpack = enginePlayer.hasBackpack;
    schemaPlayer.hasLeftDungeon = enginePlayer.hasLeftDungeon;
    schemaPlayer.finalScore = state.finalScores?.[enginePlayer.id] ?? -1;
    schemaPlayer.outcome = state.phase === "ended" ? outcomeOf(enginePlayer) : "";
    schemaPlayer.scoreJson = state.phase === "ended" ? JSON.stringify(scoreBreakdown(enginePlayer)) : "";
  }
}
