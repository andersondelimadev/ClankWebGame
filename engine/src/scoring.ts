import { BOARD } from "./board.js";
import { getCard } from "./cards.js";
import { CONDITIONS } from "./conditions.js";
import { MAJOR_SECRETS_REFERENCE, MINOR_SECRETS_REFERENCE } from "./cards.js";
import { MARKET_ITEM_POINT_VALUE, MONKEY_IDOL_VALUE, type CardDefinition, type EndGameScaling, type PlayerState } from "./types.js";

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

/** De onde vem cada grupo de pontos na contagem final. */
export type ScoreKind = "artifact" | "idol" | "crown" | "market" | "secret" | "gold" | "card" | "mastery" | "other";

/** Uma linha da contagem: o que valeu e quantos pontos deu. A soma das linhas é a pontuação. */
export interface ScoreLine {
  kind: ScoreKind;
  label: string;
  points: number;
  /** Como se chegou ao número, quando não é óbvio. */
  detail?: string;
}

const SECRETS = [...MAJOR_SECRETS_REFERENCE, ...MINOR_SECRETS_REFERENCE];

/** Como a carta chegou ao valor dela, em uma frase. */
function cardDetail(card: CardDefinition, owner: PlayerState, deck: string[]): string | undefined {
  const parts: string[] = [];
  if (card.points) parts.push(`${card.points} da carta`);
  const { endGameBonus, endGameScaling } = card;
  if (endGameBonus && CONDITIONS[endGameBonus.when].isMet(owner)) {
    parts.push(`+${endGameBonus.points} porque ${CONDITIONS[endGameBonus.when].reason}`);
  }
  if (endGameScaling) {
    const earned = scaledPoints(endGameScaling, owner, deck);
    const per = endGameScaling.per === "gold" ? "de Ouro" : getCard(endGameScaling.cardId).nomePt;
    parts.push(`+${earned} (${endGameScaling.points} a cada ${endGameScaling.every} ${per})`);
  }
  return parts.length > 1 || endGameBonus || endGameScaling ? parts.join(", ") : undefined;
}

/**
 * A contagem final de um jogador, linha por linha. Eliminado não conta nada. É a única
 * fonte da pontuação: `computeFinalScores` soma estas linhas.
 *
 * `player.points` junta Artefatos, Ídolos, Segredos, Coroas e itens do Mercado; os quatro
 * primeiros são reconstruídos pelo que o jogador guarda, e o que sobra são as Coroas.
 */
export function scoreBreakdown(player: PlayerState): ScoreLine[] {
  if (outcomeOf(player) === "eliminated") return [];
  const lines: ScoreLine[] = [];
  const add = (line: ScoreLine) => void (line.points !== 0 && lines.push(line));

  add({ kind: "artifact", label: "Artefatos", points: player.artifactPoints });
  const idols = player.monkeyIdolsHeld.length * MONKEY_IDOL_VALUE;
  add({ kind: "idol", label: `Ídolos de Macaco (${player.monkeyIdolsHeld.length})`, points: idols, detail: `${MONKEY_IDOL_VALUE} cada` });
  const market = [
    [player.hasMasterKey, "Chave-mestra"],
    [player.hasBackpack, "Mochila"],
  ] as const;
  for (const [has, name] of market) if (has) add({ kind: "market", label: name, points: MARKET_ITEM_POINT_VALUE });
  const secretsPoints = player.secretsHeld.reduce((sum, name) => {
    const secret = SECRETS.find((s) => s.name === name);
    add({ kind: "secret", label: `Segredo: ${secret?.nomePt ?? name}`, points: secret?.points ?? 0 });
    return sum + (secret?.points ?? 0);
  }, 0);
  const known = player.artifactPoints + idols + secretsPoints + market.filter(([has]) => has).length * MARKET_ITEM_POINT_VALUE;
  const rest = player.points - known;
  add({
    kind: player.crowns > 0 ? "crown" : "other",
    label: player.crowns > 0 ? `Coroas (${player.crowns})` : "Outros pontos de tokens",
    points: rest,
  });

  add({ kind: "gold", label: `Ouro (${player.gold})`, points: player.gold, detail: "1 ponto por moeda" });

  const deck = [...player.hand, ...player.drawPile, ...player.discardPile, ...player.playedThisTurn];
  const copies = new Map<string, number>();
  for (const id of deck) copies.set(id, (copies.get(id) ?? 0) + 1);
  const cardLines: ScoreLine[] = [];
  for (const [id, count] of copies) {
    const card = getCard(id);
    cardLines.push({
      kind: "card",
      label: count > 1 ? `${card.nomePt} ×${count}` : card.nomePt,
      points: cardValue(card, player, deck) * count,
      detail: cardDetail(card, player, deck),
    });
  }
  // As cartas que mais valeram primeiro.
  cardLines.sort((a, b) => b.points - a.points || a.label.localeCompare(b.label, "pt"));
  cardLines.forEach(add);
  if (CONDITIONS.hasMastery.isMet(player)) {
    add({ kind: "mastery", label: "Maestria", points: MASTERY_BONUS, detail: "escapou da masmorra com um artefato" });
  }
  return lines;
}

/**
 * Pontuação final = soma da contagem (`scoreBreakdown`). Eliminado pontua 0.
 *
 * Mastery: bônus para quem escapou carregando um artefato (condição `hasMastery`, que as
 * cartas também usam).
 */
export function computeFinalScores(players: PlayerState[]): Record<string, number> {
  return Object.fromEntries(
    players.map((player) => [player.id, scoreBreakdown(player).reduce((sum, line) => sum + line.points, 0)]),
  );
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
