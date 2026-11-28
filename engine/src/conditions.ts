import type { ConditionId, PlayerState } from "./types.js";

export interface Condition {
  /** Vale para este jogador agora? */
  isMet: (player: PlayerState) => boolean;
  /** Trecho do log que explica por que o bônus valeu ("<jogador> <reason> — ..."). */
  reason: string;
}

/**
 * Todas as condições do tipo "se você..." das cartas. O motor não conhece nenhuma carta
 * pelo id: as cartas apontam para uma condição daqui (ver `CardDefinition`). Condição
 * nova = uma entrada neste registro, sem mexer em `GameEngine`.
 */
export const CONDITIONS: Record<ConditionId, Condition> = {
  hasArtifact: {
    isMet: (player) => player.artifactsCarried > 0,
    reason: "tem um Artefato",
  },
  // CONFIRMADO no manual oficial: o token de Mastery é de quem pegou um Artefato e voltou
  // para fora da masmorra antes de ser nocauteado.
  hasMastery: {
    isMet: (player) => player.hasLeftDungeon && player.artifactsCarried > 0,
    reason: "tem a Maestria",
  },
};
