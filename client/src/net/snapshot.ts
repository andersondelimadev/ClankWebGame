/** O que o navegador conhece da sala, e a tradução do estado sincronizado para isso. */
import type { Outcome, PendingAction, PendingOf, ScoreLine } from "@clank/engine";

export interface PlayerSnapshot {
  id: string;
  name: string;
  color: string;
  connected: boolean;
  ready: boolean;
  isBot: boolean;
  /** Só vale quando `isBot`. */
  botStyle: BotStyle;
  knockedOut: boolean;
  handCount: number;
  drawPileCount: number;
  discardPileCount: number;
  skill: number;
  swords: number;
  boots: number;
  gold: number;
  clank: number;
  damage: number;
  roomId: string;
  points: number;
  artifactPoints: number;
  artifactsCarried: number;
  monkeyIdolsHeld: number;
  hasMasterKey: boolean;
  hasBackpack: boolean;
  hasLeftDungeon: boolean;
  /** -1 enquanto a partida não terminou. */
  finalScore: number;
  /** Como a partida acabou para o jogador; "" antes do fim. */
  outcome: Outcome | "";
  /** A contagem de pontos, linha por linha; vazia antes do fim e para quem foi eliminado. */
  score: ScoreLine[];
}

export type { ChoiceIcon } from "@clank/engine";

/** Escolha "X -OU- Y" pendente do jogador da vez (ex: Shrine "USE: $1 -OU- cura 1"). */
export type PendingChoiceSnapshot = PendingOf<"choice">;
/** Teleporte pendente (ex: Teleporter, Invoker of the Ancients). */
export type PendingTeleportSnapshot = PendingOf<"teleport">;
/** "Descarte uma carta pra comprar N" pendente (ex: Sleight of Hand). */
export type PendingDiscardChoiceSnapshot = PendingOf<"discard">;
/** Pedido de um alvo: carta sua, carta da fileira ou sala. */
export type PendingPickSnapshot = PendingOf<"pick">;

function parseScore(json: string | undefined): ScoreLine[] {
  if (!json) return [];
  try {
    return JSON.parse(json) as ScoreLine[];
  } catch {
    return [];
  }
}

function parsePending(json: string): PendingAction | null {
  if (!json) return null;
  try {
    return JSON.parse(json) as PendingAction;
  } catch {
    return null;
  }
}

/** Jeitos de jogar que um bot pode ter, e o que se escolhe na sala (os dois alternados). */
export type BotStyle = "cautious" | "bold";
export type BotLevel = BotStyle | "mixed";

/** O que se pede ao assistir os bots; o servidor escolhe o padrão do que faltar. */
export interface WatchOptions {
  botCount?: 2 | 3 | 4;
  level?: BotLevel;
}

/** Velocidades que o servidor aceita para os bots. */
export type BotSpeed = "slow" | "normal" | "fast" | "paused";

export interface RoomSnapshot {
  players: PlayerSnapshot[];
  phase: "lobby" | "playing" | "ended";
  log: string[];
  currentPlayerId: string;
  turnNumber: number;
  /** 5 posições; string vazia representa slot vazio. */
  dungeonRowSlots: string[];
  reserveRemaining: Record<string, number>;
  dragonRageTrack: number;
  /** Cubos pretos ainda disponíveis no saco — pool persistente, não recriado a cada ataque. */
  blackCubesInBag: number;
  /** Ids de sala cujo artefato já foi pego. */
  claimedArtifacts: Record<string, boolean>;
  /** Nomes de Ídolo de Macaco já pegos (ex: "Macaco Surdo"). */
  claimedMonkeyIdols: Record<string, boolean>;
  countdownTrack: number;
  /** Id do jogador andando na Trilha de Contagem Regressiva; "" = ninguém ainda. */
  countdownPlayerId: string;
  marketKeysRemaining: number;
  marketBackpacksRemaining: number;
  marketCrownsAvailable: number[];
  /** null quando não há nenhuma escolha pendente pro jogador da vez. */
  pendingChoice: PendingChoiceSnapshot | null;
  /** null quando não há nenhum Teleporte pendente pro jogador da vez. */
  pendingTeleport: PendingTeleportSnapshot | null;
  /** null quando não há nenhum descarte pendente pro jogador da vez. */
  pendingDiscardChoice: PendingDiscardChoiceSnapshot | null;
  pendingPick: PendingPickSnapshot | null;
  /** Skill a menos no preço das Gemas neste turno. */
  gemDiscount: number;
  /** Código amigável de 4 dígitos (o que aparece pro jogador) — não é o id interno do Colyseus. */
  roomCode: string;
  botSpeed: BotSpeed;
  /** Se quem está na sala pode mudar o ritmo dos bots. */
  paceAdjustable: boolean;
  botLevel: BotLevel;
}

export function toSnapshot(rawState: unknown): RoomSnapshot | null {
  const state = rawState as {
    /** No estado de rede a contagem chega em JSON (`scoreJson`); no snapshot, já em linhas. */
    players?: Map<string, Omit<PlayerSnapshot, "score"> & { scoreJson?: string }>;
    phase: "lobby" | "playing" | "ended";
    log: string[];
    currentPlayerId: string;
    turnNumber: number;
    dungeonRowSlots: string[];
    reserveRemaining: Map<string, number>;
    dragonRageTrack: number;
    blackCubesInBag: number;
    claimedArtifacts: Map<string, boolean>;
    claimedMonkeyIdols: Map<string, boolean>;
    countdownTrack: number;
    countdownPlayerId: string;
    marketKeysRemaining: number;
    marketBackpacksRemaining: number;
    marketCrownsAvailable: number[];
    pendingJson: string;
    gemDiscount?: number;
    roomCode: string;
    botSpeed?: BotSpeed;
    paceAdjustable?: boolean;
    botLevel?: BotLevel;
  };
  if (!state || !state.players) return null;
  const players: PlayerSnapshot[] = [];
  state.players.forEach((p, id: string) => {
    players.push({
      id,
      name: p.name,
      color: p.color,
      connected: p.connected,
      ready: p.ready,
      isBot: p.isBot,
      botStyle: p.botStyle ?? "cautious",
      knockedOut: p.knockedOut,
      handCount: p.handCount,
      drawPileCount: p.drawPileCount,
      discardPileCount: p.discardPileCount,
      skill: p.skill,
      swords: p.swords,
      boots: p.boots,
      gold: p.gold,
      clank: p.clank,
      damage: p.damage,
      roomId: p.roomId,
      points: p.points,
      artifactPoints: p.artifactPoints,
      artifactsCarried: p.artifactsCarried,
      monkeyIdolsHeld: p.monkeyIdolsHeld,
      hasMasterKey: p.hasMasterKey,
      hasBackpack: p.hasBackpack,
      hasLeftDungeon: p.hasLeftDungeon,
      finalScore: p.finalScore,
      outcome: p.outcome ?? "",
      score: parseScore(p.scoreJson),
    });
  });
  const pending = parsePending(state.pendingJson);
  const reserveRemaining: Record<string, number> = {};
  state.reserveRemaining?.forEach((count, id: string) => {
    reserveRemaining[id] = count;
  });
  const claimedArtifacts: Record<string, boolean> = {};
  state.claimedArtifacts?.forEach((claimed, id: string) => {
    claimedArtifacts[id] = claimed;
  });
  const claimedMonkeyIdols: Record<string, boolean> = {};
  state.claimedMonkeyIdols?.forEach((claimed, name: string) => {
    claimedMonkeyIdols[name] = claimed;
  });
  return {
    players,
    phase: state.phase,
    log: Array.from(state.log),
    currentPlayerId: state.currentPlayerId,
    turnNumber: state.turnNumber,
    dungeonRowSlots: Array.from(state.dungeonRowSlots ?? []),
    reserveRemaining,
    dragonRageTrack: state.dragonRageTrack,
    blackCubesInBag: state.blackCubesInBag,
    claimedArtifacts,
    claimedMonkeyIdols,
    countdownTrack: state.countdownTrack,
    countdownPlayerId: state.countdownPlayerId ?? "",
    marketKeysRemaining: state.marketKeysRemaining,
    marketBackpacksRemaining: state.marketBackpacksRemaining,
    marketCrownsAvailable: Array.from(state.marketCrownsAvailable ?? []),
    pendingChoice: pending?.type === "choice" ? pending : null,
    pendingTeleport: pending?.type === "teleport" ? pending : null,
    pendingDiscardChoice: pending?.type === "discard" ? pending : null,
    pendingPick: pending?.type === "pick" ? pending : null,
    gemDiscount: state.gemDiscount ?? 0,
    roomCode: state.roomCode ?? "",
    botSpeed: state.botSpeed ?? "normal",
    paceAdjustable: state.paceAdjustable ?? false,
    botLevel: state.botLevel ?? "mixed",
  };
}
