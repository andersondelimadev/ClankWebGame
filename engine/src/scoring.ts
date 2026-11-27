import { getCard } from "./cards.js";
import type { PlayerState } from "./types.js";

/** Bônus do token de Mastery para quem escapa da masmorra carregando um Artefato. */
export const MASTERY_BONUS = 20;

/**
 * Pontuação final = pontos de artefatos/coroas + Gold + valor das cartas no baralho
 * + bônus de Mastery. Regra oficial: nocauteado sem nenhum artefato (nem coroa) =
 * eliminado, pontua 0; nocauteado COM artefato = "resgatado", pontua normalmente. Uso
 * `points === 0` como proxy de "sem artefato/coroa" (é a única fonte desses pontos
 * hoje no motor).
 *
 * Mastery (CONFIRMADO): "If you make it all the way back [outside, à Entrada] before
 * being knocked out, you will receive a Mastery token worth an additional 20 points."
 * — só quem escapou de verdade (`hasLeftDungeon`, o que já implica não ter sido
 * nocauteado, já que `leaveDungeon` exige estar jogando) E está carregando pelo menos
 * 1 artefato ganha o bônus.
 */
export function computeFinalScores(players: PlayerState[]): Record<string, number> {
  const scores: Record<string, number> = {};
  for (const player of players) {
    const eliminated = player.knockedOut && player.points === 0;
    if (eliminated) {
      scores[player.id] = 0;
      continue;
    }
    const deckCardIds = [...player.hand, ...player.drawPile, ...player.discardPile, ...player.playedThisTurn];
    const cardPoints = deckCardIds.reduce((sum, id) => sum + (getCard(id).points ?? 0), 0);
    const masteryBonus = player.hasLeftDungeon && player.artifactsCarried > 0 ? MASTERY_BONUS : 0;
    scores[player.id] = player.points + player.gold + cardPoints + masteryBonus;
  }
  return scores;
}

/** O que decide a classificação de um jogador. */
export interface Standing {
  score: number;
  artifactPoints: number;
}

/**
 * Ordem da classificação (o melhor primeiro). Desempate CONFIRMADO no manual oficial: "In
 * the case of a tie, the tied player with the most valuable Artifact is the winner."
 */
export function compareStandings(a: Standing, b: Standing): number {
  return b.score - a.score || b.artifactPoints - a.artifactPoints;
}

export function pickWinner(players: PlayerState[], scores: Record<string, number>): PlayerState | undefined {
  const standing = (p: PlayerState) => ({ score: scores[p.id] ?? 0, artifactPoints: p.artifactPoints });
  return [...players].sort((a, b) => compareStandings(standing(a), standing(b)))[0];
}
