import { BOARD } from "./board.js";
import { getCard } from "./cards.js";
import { CONDITIONS } from "./conditions.js";
import type { CardDefinition, EndGameScaling, PlayerState } from "./types.js";

/** Bônus do token de Mastery para quem escapa da masmorra carregando um Artefato. */
export const MASTERY_BONUS = 20;

type Counters = {
  [Per in EndGameScaling["per"]]: (
    owner: PlayerState,
    deck: string[],
    scaling: Extract<EndGameScaling, { per: Per }>,
  ) => number;
};

/** O que uma pontuação por quantidade sabe contar. */
const COUNTERS: Counters = {
  gold: (owner) => owner.gold,
  card: (_owner, deck, { cardId }) => deck.filter((id) => id === cardId).length,
};

function scaledPoints(scaling: EndGameScaling, owner: PlayerState, deck: string[]): number {
  const count = COUNTERS[scaling.per] as (o: PlayerState, d: string[], s: EndGameScaling) => number;
  return Math.floor(count(owner, deck, scaling) / scaling.every) * scaling.points;
}

/** Quanto uma carta do baralho vale para quem a tem, no fim do jogo. */
function cardValue(card: CardDefinition, owner: PlayerState, deck: string[]): number {
  const { points = 0, endGameBonus, endGameScaling } = card;
  const earned = endGameBonus && CONDITIONS[endGameBonus.when].isMet(owner);
  const scaled = endGameScaling ? scaledPoints(endGameScaling, owner, deck) : 0;
  return points + (earned ? endGameBonus.points : 0) + scaled;
}

/**
 * Como a partida acabou para um jogador. CONFIRMADO no manual ("knocked out"): quem pegou um
 * Artefato e escapou das Profundezas é resgatado e conta os pontos; sem Artefato, ou ainda
 * nas Profundezas, perde a disputa.
 */
export type Outcome = "escaped" | "rescued" | "eliminated" | "inDungeon";

export function outcomeOf(player: PlayerState): Outcome {
  if (player.hasLeftDungeon) return "escaped";
  if (!player.knockedOut) return "inDungeon";
  const inDepths = BOARD.rooms[player.roomId]?.isDepths === true;
  return player.artifactsCarried > 0 && !inDepths ? "rescued" : "eliminated";
}

/**
 * Pontuação final = pontos de artefatos/coroas + Gold + valor das cartas no baralho
 * + bônus de Mastery. Eliminado pontua 0.
 *
 * Mastery: bônus para quem escapou carregando um artefato (condição `hasMastery`, que as
 * cartas também usam).
 */
export function computeFinalScores(players: PlayerState[]): Record<string, number> {
  const scores: Record<string, number> = {};
  for (const player of players) {
    if (outcomeOf(player) === "eliminated") {
      scores[player.id] = 0;
      continue;
    }
    const deckCardIds = [...player.hand, ...player.drawPile, ...player.discardPile, ...player.playedThisTurn];
    const cardPoints = deckCardIds.reduce((sum, id) => sum + cardValue(getCard(id), player, deckCardIds), 0);
    const masteryBonus = CONDITIONS.hasMastery.isMet(player) ? MASTERY_BONUS : 0;
    scores[player.id] = player.points + player.gold + cardPoints + masteryBonus;
  }
  return scores;
}

/** O que decide a classificação de um jogador. */
export interface Standing {
  score: number;
  artifactPoints: number;
  /** Quem foi eliminado fica atrás de todos, mesmo com a mesma pontuação. */
  eliminated?: boolean;
}

/**
 * Ordem da classificação (o melhor primeiro). Desempate CONFIRMADO no manual oficial: "In
 * the case of a tie, the tied player with the most valuable Artifact is the winner."
 */
export function compareStandings(a: Standing, b: Standing): number {
  const eliminatedLast = Number(a.eliminated ?? false) - Number(b.eliminated ?? false);
  return eliminatedLast || b.score - a.score || b.artifactPoints - a.artifactPoints;
}

/** O primeiro da classificação entre os que ainda disputam; ninguém, se todos caíram. */
export function pickWinner(players: PlayerState[], scores: Record<string, number>): PlayerState | undefined {
  const standing = (p: PlayerState) => ({ score: scores[p.id] ?? 0, artifactPoints: p.artifactPoints });
  return players
    .filter((p) => outcomeOf(p) !== "eliminated")
    .sort((a, b) => compareStandings(standing(a), standing(b)))[0];
}
