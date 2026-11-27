/**
 * Para onde o bot vai: busca o artefato disponível mais próximo e, carregando um, volta
 * para a Entrada. Só escolhe o caminho; quem move o peão (e confere o custo) é o motor.
 */
import { BOARD, bootCostOf, HEALTH_TRACK_SIZE, type GameState, type PlayerState, type Tunnel } from "@clank/engine";

/** Quanto um ponto de dano "pesa" em Boots: o bot aceita uma volta curta para não se ferir. */
const DAMAGE_WEIGHT = 3;

type BoardProgress = Pick<GameState, "claimedArtifacts">;

function monsterDamage(player: PlayerState, tunnel: Tunnel): number {
  return Math.max(0, (tunnel.icon?.monsterSwordCost ?? 0) - player.resources.swords);
}

function passable(player: PlayerState, tunnel: Tunnel): boolean {
  if (tunnel.icon?.locked && !player.hasMasterKey) return false;
  return player.damage + monsterDamage(player, tunnel) < HEALTH_TRACK_SIZE;
}

function isGoal(state: BoardProgress, player: PlayerState, roomId: string): boolean {
  if (player.artifactsCarried > 0) return roomId === BOARD.entranceRoomId;
  return BOARD.rooms[roomId]?.artifactValue !== undefined && !state.claimedArtifacts[roomId];
}

/**
 * Primeira sala do caminho mais barato até um objetivo (Dijkstra). `undefined` quando o bot
 * já está em um objetivo ou não há como chegar a nenhum.
 */
export function nextStepToGoal(state: BoardProgress, player: PlayerState): string | undefined {
  const queue: { roomId: string; cost: number; firstStep?: string }[] = [{ roomId: player.roomId, cost: 0 }];
  const visited = new Set<string>();

  while (queue.length > 0) {
    // O tabuleiro é pequeno: ordenar a cada passo é simples e rápido o bastante.
    queue.sort((a, b) => a.cost - b.cost);
    const { roomId, cost, firstStep } = queue.shift()!;
    if (visited.has(roomId)) continue;
    visited.add(roomId);
    if (isGoal(state, player, roomId)) return firstStep;

    for (const tunnel of BOARD.rooms[roomId]?.tunnels ?? []) {
      if (!passable(player, tunnel)) continue;
      queue.push({
        roomId: tunnel.to,
        cost: cost + bootCostOf(tunnel) + DAMAGE_WEIGHT * monsterDamage(player, tunnel),
        firstStep: firstStep ?? tunnel.to,
      });
    }
  }
  return undefined;
}
