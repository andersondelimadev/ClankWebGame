/**
 * Eventos do jogo: o que ACONTECEU, em dados. A interface usa para animar e avisar, sem
 * precisar interpretar o texto do log (ver docs/visual/PLANO-VISUAL.md). O motor não
 * conhece quem consome.
 */
export type DamageSource = "dragon" | "tunnel" | "countdown";

export type GameEvent =
  | {
      type: "dragonAttacked";
      /** Dono de cada cubo, na ordem do sorteio; `null` = cubo preto. */
      cubes: (string | null)[];
    }
  | { type: "playerDamaged"; playerId: string; amount: number; source: DamageSource }
  | { type: "playerKnockedOut"; playerId: string }
  | { type: "countdownAdvanced"; playerId: string; space: number };
