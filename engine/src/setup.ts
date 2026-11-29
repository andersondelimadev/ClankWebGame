/** Preparação da partida, conforme a seção "Setup" do manual. */
import { BOARD } from "./board.js";
import { RESERVE_STARTING_COUNTS } from "./cards.js";
import { shuffle, type Rng } from "./deck.js";
import { createDragon } from "./dragon.js";
import { createDungeonRow } from "./dungeonRow.js";
import { createPlayer, drawHand } from "./player.js";
import { createTurnState } from "./turnState.js";
import type { GameState } from "./state.js";
import { CROWN_VALUES } from "./types.js";

/**
 * Artefatos excluídos do jogo com menos de 4 jogadores — CONFIRMADO no manual oficial:
 * "With 3 players, return one Artifact to the box. With 2 players, return two
 * Artifacts." (sorteados aleatoriamente antes da colocação). Como `board.ts` fixa os
 * Artefatos em salas específicas (não é um baralho), aqui "devolver pra caixa" é
 * modelado marcando a sala como já reivindicada desde o início (`claimedArtifacts`
 * reaproveitado) — o efeito pro jogador é idêntico: o token nunca aparece disponível.
 */
function excludedArtifactRooms(playerCount: number, rng: Rng): Record<string, boolean> {
  const toExclude = playerCount === 2 ? 2 : playerCount === 3 ? 1 : 0;
  if (toExclude <= 0) return {};
  const artifactRoomIds = Object.values(BOARD.rooms)
    .filter((room) => room.artifactValue !== undefined)
    .map((room) => room.id);
  const excluded: Record<string, boolean> = {};
  for (const roomId of shuffle(artifactRoomIds, rng).slice(0, toExclude)) excluded[roomId] = true;
  return excluded;
}

/**
 * Clank! inicial na Área de Clank de cada jogador, por ordem de turno — CONFIRMADO no
 * manual oficial: "The first player places 3 Clank! cubes... The second player places
 * 2 Clank!... The third and fourth players (if there are any) place 1 Clank! and 0
 * Clank!, respectively."
 */
const STARTING_CLANK_BY_POSITION = [3, 2, 1, 0];

export function createGameState(playerInfos: { id: string; name: string }[], rng: Rng): GameState {
  if (playerInfos.length < 1) throw new Error("Precisa de ao menos 1 jogador.");

  const players = playerInfos.map((p) => createPlayer(p.id, p.name, rng));
  players.forEach((p, i) => {
    p.clank = STARTING_CLANK_BY_POSITION[i] ?? 0;
  });
  const dungeonRow = createDungeonRow(rng);

  // A ordem das propriedades abaixo importa: define a ordem dos sorteios.
  return {
    players: players.map((p) => drawHand(p, rng)),
    currentPlayerIndex: 0,
    dungeonRow,
    reserve: { remaining: { ...RESERVE_STARTING_COUNTS } },
    dragon: createDragon(playerInfos.length),
    market: { masterKeysRemaining: 2, backpacksRemaining: 2, crownsAvailable: [...CROWN_VALUES] },
    claimedArtifacts: excludedArtifactRooms(playerInfos.length, rng),
    claimedMonkeyIdols: {},
    claimedSecrets: {},
    turnNumber: 1,
    phase: "playing",
    log: [],
    events: [],
    countdownTrack: 0,
    countdownPlayerId: null,
    pending: null,
    queue: [],
    turn: createTurnState(),
  };
}
