import { getCard } from "./cards.js";
import type { CardDefinition, ConditionId, PlayerState } from "./types.js";

export interface Condition {
  /** Vale para este jogador agora? `source` é a carta que pergunta. */
  isMet: (player: PlayerState, source?: CardDefinition) => boolean;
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
  hasMonkeyIdol: {
    isMet: (player) => player.monkeyIdolsHeld.length > 0,
    reason: "tem um Ídolo de Macaco",
  },
  hasCrown: {
    isMet: (player) => player.crowns > 0,
    reason: "tem uma coroa",
  },
  // "Another companion in your play area": a própria carta não conta para si.
  hasOtherCompanion: {
    isMet: (player, source) =>
      player.playedThisTurn.filter((id) => getCard(id).isCompanion).length > (source?.isCompanion ? 1 : 0),
    reason: "tem outro Companheiro em jogo",
  },
  // "Two of the following: chalice, dragon egg, and monkey idol": dois tipos diferentes.
  hasTwoRelics: {
    isMet: (player) =>
      [
        player.secretsHeld.includes("Chalice"),
        player.secretsHeld.includes("Dragon Egg"),
        player.monkeyIdolsHeld.length > 0,
      ].filter(Boolean).length >= 2,
    reason: "tem duas relíquias",
  },
};
