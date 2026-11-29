/**
 * Para onde o bot vai: um artefato que valha a distância e, carregando um, a saída antes que
 * a contagem regressiva acabe. Só escolhe o caminho; quem move o peão (e confere o custo) é o
 * motor.
 */
import {
  BOARD,
  bootCostOf,
  COUNTDOWN_TRACK_SIZE,
  HEALTH_TRACK_SIZE,
  type GameState,
  type PlayerState,
  type Tunnel,
} from "@clank/engine";
import type { BotProfile } from "./botProfiles.js";

type BoardProgress = Pick<GameState, "claimedArtifacts" | "countdownPlayerId" | "countdownTrack" | "turn">;

/** Entrar numa Caverna de Cristal encerra o movimento do turno: conta como Boots a mais. */
const CRYSTAL_CAVE_PENALTY = 1.5;

export interface Path {
  /** Ausente quando o destino é a própria sala de partida. */
  firstStep?: string;
  boots: number;
}

function tunnelDamage(state: BoardProgress, player: PlayerState, tunnel: Tunnel): number {
  if (state.turn.perks.ignoreTunnelMonsters) return 0;
  return Math.max(0, (tunnel.icon?.monsterSwordCost ?? 0) - player.resources.swords);
}

function passable(state: BoardProgress, player: PlayerState, tunnel: Tunnel): boolean {
  if (tunnel.icon?.locked && !player.hasMasterKey) return false;
  return player.damage + tunnelDamage(state, player, tunnel) < HEALTH_TRACK_SIZE;
}

/** O caminho mais barato até cada sala alcançável (Dijkstra), pesando distância e dano. */
export function pathsFrom(state: BoardProgress, player: PlayerState, profile: BotProfile): Map<string, Path> {
  const best = new Map<string, Path>();
  const queue: (Path & { roomId: string; cost: number })[] = [{ roomId: player.roomId, cost: 0, boots: 0 }];

  while (queue.length > 0) {
    // O tabuleiro é pequeno: ordenar a cada passo é simples e rápido o bastante.
    queue.sort((a, b) => a.cost - b.cost);
    const { roomId, cost, boots, firstStep } = queue.shift()!;
    if (best.has(roomId)) continue;
    best.set(roomId, { firstStep, boots });

    const room = BOARD.rooms[roomId];
    const stopping = room?.isCrystalCave && roomId !== player.roomId ? CRYSTAL_CAVE_PENALTY : 0;
    for (const tunnel of room?.tunnels ?? []) {
      if (!passable(state, player, tunnel)) continue;
      const step = bootCostOf(tunnel) + stopping;
      queue.push({
        roomId: tunnel.to,
        cost: cost + step + profile.damageWeight * tunnelDamage(state, player, tunnel),
        boots: boots + step,
        firstStep: firstStep ?? tunnel.to,
      });
    }
  }
  return best;
}

const inDepths = (roomId: string) => BOARD.rooms[roomId]?.isDepths === true;

/** Sem artefato: o que compensa mais, entre o valor e a distância. Ferido, o mais perto. */
function artifactGoal(state: BoardProgress, player: PlayerState, profile: BotProfile, reach: Map<string, Path>) {
  const greed = player.damage >= profile.retreatDamage ? 0 : profile.artifactGreed;
  const worth = (roomId: string) => greed * BOARD.rooms[roomId].artifactValue! - reach.get(roomId)!.boots;
  return [...reach.keys()]
    .filter((id) => BOARD.rooms[id]?.artifactValue !== undefined && !state.claimedArtifacts[id])
    .sort((a, b) => worth(b) - worth(a))[0];
}

/**
 * Com artefato: a Entrada. Se a contagem regressiva não deixa chegar lá, basta sair das
 * Profundezas, que já garante o resgate.
 */
function escapeGoal(state: BoardProgress, player: PlayerState, profile: BotProfile, reach: Map<string, Path>) {
  const turnsLeft = state.countdownPlayerId === null ? Infinity : COUNTDOWN_TRACK_SIZE - state.countdownTrack;
  const entrance = reach.get(BOARD.entranceRoomId);
  if (entrance && entrance.boots <= turnsLeft * profile.bootsPerTurn) return BOARD.entranceRoomId;
  if (inDepths(player.roomId)) {
    const above = [...reach].filter(([id]) => !inDepths(id)).sort((a, b) => a[1].boots - b[1].boots)[0];
    return above?.[0] ?? BOARD.entranceRoomId;
  }
  // Já está a salvo: aproxima-se da Entrada, mas sem voltar às Profundezas.
  const next = entrance?.firstStep;
  return next && !inDepths(next) ? BOARD.entranceRoomId : undefined;
}

/** A sala que o bot quer alcançar; `undefined` = ficar onde está. */
export function goalRoom(state: BoardProgress, player: PlayerState, profile: BotProfile): string | undefined {
  const reach = pathsFrom(state, player, profile);
  const choose = player.artifactsCarried > 0 ? escapeGoal : artifactGoal;
  return choose(state, player, profile, reach);
}

/** Primeira sala do caminho até o objetivo; `undefined` quando já está nele ou não há. */
export function nextStepToGoal(state: BoardProgress, player: PlayerState, profile: BotProfile): string | undefined {
  const goal = goalRoom(state, player, profile);
  return goal === undefined ? undefined : pathsFrom(state, player, profile).get(goal)?.firstStep;
}
