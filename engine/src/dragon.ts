/**
 * Tudo o que o dragão sabe fazer: a Trilha de Fúria e o saco de cubos. Não conhece dano,
 * log nem fim de jogo — quem decide as consequências de um sorteio é a `GameEngine`.
 */
import type { Rng } from "./deck.js";
import type { DragonState, PlayerState } from "./types.js";

/**
 * Trilha de Fúria — CONFIRMADO pelo usuário (playtest do jogo físico, 2026-07-28), 7
 * casas: quantos cubos cada ataque do dragão sorteia, por casa (índice 0 = casa 1).
 * Substituiu a fórmula antiga (`posição - 1`), que só batia por coincidência na casa 5
 * — o único ponto que eu tinha confirmado antes ("5ª casa sorteia 4 cubos").
 */
export const RAGE_TRACK_CUBES = [2, 2, 3, 3, 4, 4, 5];
const RAGE_TRACK_SIZE = RAGE_TRACK_CUBES.length;

/** Quantidade de cubos "pretos" (neutros) no saco do dragão — CONFIRMADO no manual oficial ("24 Dragon Cubes"). */
export const BLACK_CUBE_COUNT = 24;

/**
 * Casa inicial da Trilha de Fúria por número de jogadores — CONFIRMADO no manual
 * oficial ("Place the Dragon marker... 4-player: first space. 3-player: second space.
 * 2-player: third space."). 1 jogador (solo) não é modo oficial — usa a mesma casa de
 * 2 jogadores como aproximação razoável.
 */
function startingRageTrackPosition(playerCount: number): number {
  if (playerCount >= 4) return 1;
  if (playerCount === 3) return 2;
  return 3; // 2 jogadores (ou 1, solo — aproximação)
}

export function createDragon(playerCount: number): DragonState {
  return { rageTrackPosition: startingRageTrackPosition(playerCount), blackCubesInBag: BLACK_CUBE_COUNT };
}

/** O dragão fica mais irritado (Artefato pego, Ovo de Dragão). Nunca passa do fim da trilha. */
export function advanceRage(dragon: DragonState) {
  dragon.rageTrackPosition = Math.min(RAGE_TRACK_SIZE, dragon.rageTrackPosition + 1);
}

/** Devolve cubos pretos ao saco, até o teto. Retorna quantos de fato voltaram. */
export function returnBlackCubes(dragon: DragonState, amount: number): number {
  const before = dragon.blackCubesInBag;
  dragon.blackCubesInBag = Math.min(BLACK_CUBE_COUNT, before + amount);
  return dragon.blackCubesInBag - before;
}

/** Cubos de um ataque: os da casa atual da trilha mais os extras (Perigo, contagem regressiva). */
export function cubesPerAttack(dragon: DragonState, extraCubes: number): number {
  const position = Math.min(RAGE_TRACK_SIZE, Math.max(1, dragon.rageTrackPosition));
  return (RAGE_TRACK_CUBES[position - 1] ?? 0) + extraCubes;
}

/**
 * Sorteia cubos do saco (jogadores + pretos neutros) e retira os sorteados. Devolve, na
 * ordem do sorteio, o id do dono de cada cubo (`null` = preto). Pode devolver menos que
 * `count` se o saco esvaziar.
 *
 * Cubos pretos — CONFIRMADO pelo usuário (2026-07-28): vêm de um saco PERSISTENTE
 * (`dragon.blackCubesInBag`), não recriado a cada ataque. Um cubo preto sorteado sai
 * do saco de vez (só volta via `CardDefinition.returnsDragonCubes`, ex: Shrine) — a
 * partida fica mais perigosa com o tempo conforme esse número cai. Cubo de JOGADOR
 * sorteado, por outro lado, volta a ficar disponível assim que ele gerar mais Clank!
 * de novo (por isso não precisa de um pool separado pra eles — `player.clank` já É
 * a contagem "disponível pro saco" a cada ataque).
 */
export function drawCubes(dragon: DragonState, players: PlayerState[], count: number, rng: Rng): (string | null)[] {
  const bag: (string | null)[] = [];
  for (const player of players) {
    for (let i = 0; i < player.clank; i++) bag.push(player.id);
  }
  for (let i = 0; i < dragon.blackCubesInBag; i++) bag.push(null);

  const drawn: (string | null)[] = [];
  while (drawn.length < count && bag.length > 0) {
    const [owner] = bag.splice(Math.floor(rng() * bag.length), 1);
    drawn.push(owner);
    if (owner === null) {
      dragon.blackCubesInBag -= 1;
      continue;
    }
    const player = players.find((p) => p.id === owner);
    if (player) player.clank = Math.max(0, player.clank - 1);
  }
  return drawn;
}
