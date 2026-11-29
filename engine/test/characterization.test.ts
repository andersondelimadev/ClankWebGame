/**
 * Teste de caracterização: NÃO diz se uma regra está certa, diz se o comportamento MUDOU.
 * Um jogador automático joga partidas inteiras com acaso fixado por semente; o que se
 * observa (log, erros, jogadores, fileira, placar) vira um "retrato" gravado em
 * `__snapshots__`. Refatoração correta mantém o retrato idêntico.
 *
 * Se um retrato mudar de propósito (correção de regra), atualize com
 * `npx vitest run -u` e explique a mudança no commit.
 */
import { describe, expect, it } from "vitest";
import { BOARD } from "../src/board.js";
import type { GameEvent } from "../src/events.js";
import { GameEngine } from "../src/game.js";

const SEEDS = Array.from({ length: 80 }, (_, i) => i + 1);
const MAX_TURNS = 300;
const ACTIONS_PER_TURN = 20;

/** Gerador pseudoaleatório com semente (mulberry32). */
function seeded(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hash(text: string) {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193);
  return (h >>> 0).toString(16).padStart(8, "0");
}

/** Primeiro passo do caminho mais curto até a sala de destino. */
function stepToward(from: string, to: string): string | undefined {
  const queue = (BOARD.rooms[from]?.tunnels ?? []).map((t) => ({ room: t.to, first: t.to }));
  const seen = new Set([from]);
  while (queue.length > 0) {
    const { room, first } = queue.shift()!;
    if (room === to) return first;
    if (seen.has(room)) continue;
    seen.add(room);
    for (const t of BOARD.rooms[room]?.tunnels ?? []) queue.push({ room: t.to, first });
  }
  return undefined;
}

/**
 * Só o que um jogador enxerga ou sente. Se uma refatoração mudar o FORMATO interno do
 * estado, ajuste esta projeção — não o comportamento.
 */
function observe(game: GameEngine) {
  const s = game.state;
  return {
    phase: s.phase,
    turn: s.turnNumber,
    current: s.currentPlayerIndex,
    row: s.dungeonRow.slots,
    reserve: s.reserve.remaining,
    dragon: s.dragon,
    market: s.market,
    countdown: [s.countdownTrack, s.countdownPlayerId],
    scores: s.finalScores ?? null,
    players: s.players.map((p) => [
      p.id, p.roomId, p.damage, p.clank, p.gold, p.points, p.artifactsCarried, p.knockedOut,
      p.hasLeftDungeon, p.hasMasterKey, p.hasBackpack, p.resources, p.hand, p.drawPile, p.discardPile,
    ]),
  };
}

function playGame(seed: number) {
  const rng = seeded(seed);
  const choose = seeded(seed * 7919);
  const pick = <T>(items: T[]) => items[Math.floor(choose() * items.length)];
  const count = 2 + (seed % 3);
  const game = new GameEngine(
    Array.from({ length: count }, (_, i) => ({ id: `p${i + 1}`, name: `J${i + 1}` })),
    rng,
  );
  /** Sementes pares recebem recursos extras, para alcançar mercado, fundo e saída. */
  const boosted = seed % 2 === 0;
  const trace: string[] = [];
  const log: string[] = [];
  let logRead = 0;

  const attempt = (label: string, action: () => void) => {
    try {
      action();
    } catch (err) {
      // Erro de regra é comportamento esperado; erro de programação derruba o teste.
      if (!(err instanceof Error) || err.constructor !== Error) throw err;
      trace.push(`${label} -> ${err.message}`);
    }
    log.push(...game.state.log.slice(logRead));
    logRead = game.state.log.length;
  };

  const resolvePending = () => {
    for (let i = 0; i < 10; i++) {
      const { pending } = game.state;
      const player = game.currentPlayer;
      if (game.state.phase !== "playing" || !pending) return;
      if (pending.type === "choice") {
        attempt("choice", () => game.resolveChoice(player.id, Math.floor(choose() * pending.options.length)));
      } else if (pending.type === "pick") {
        attempt("pick", () => game.resolvePick(player.id, Math.floor(choose() * pending.targets.length)));
      } else if (pending.type === "discard") {
        attempt("discard", () => game.resolveDiscardChoice(player.id, pick(player.hand)));
      } else {
        attempt("teleport", () => game.teleportTo(player.id, pick(BOARD.rooms[player.roomId].tunnels).to));
      }
    }
  };

  const artifactRooms = Object.values(BOARD.rooms).filter((r) => r.artifactValue).map((r) => r.id);
  const goals = new Map<string, string>();

  for (let turn = 0; turn < MAX_TURNS && game.state.phase === "playing"; turn++) {
    const player = game.currentPlayer;
    const id = player.id;
    resolvePending();
    // Metade das vezes joga uma a uma, para exercitar `playCard` direto.
    for (let i = 0; i < 40 && player.hand.length > 0 && game.state.phase === "playing"; i++) {
      if (choose() < 0.5) attempt("play", () => game.playCard(id, pick(player.hand)));
      else attempt("playAll", () => game.playAllCards(id));
      resolvePending();
    }
    if (boosted) {
      player.resources.skill += 3;
      player.resources.swords += 2;
      player.resources.boots += 3;
      player.gold += 3;
    }

    for (let i = 0; i < ACTIONS_PER_TURN; i++) {
      if (game.state.phase !== "playing" || game.currentPlayer.id !== id) break;
      if (!goals.has(id)) goals.set(id, pick(artifactRooms));
      const slot = Math.floor(choose() * 6);
      const goal = player.artifactsCarried > 0 ? BOARD.entranceRoomId : goals.get(id)!;
      const roll = choose();
      if (roll < 0.12) attempt("acquire", () => game.acquireCard(id, slot));
      else if (roll < 0.22) attempt("fight", () => game.fightMonster(id, slot));
      else if (roll < 0.32) {
        const card = pick(Object.keys(game.state.reserve.remaining));
        attempt("reserve", () => game.acquireFromReserve(id, card));
      } else if (roll < 0.62) {
        const to = choose() < 0.75 ? stepToward(player.roomId, goal) : pick(BOARD.rooms[player.roomId].tunnels)?.to;
        if (to) attempt("move", () => game.movePlayer(id, to));
      } else if (roll < 0.72) {
        attempt("artifact", () => game.takeArtifact(id));
        goals.delete(id);
      } else if (roll < 0.8) {
        attempt("market", () => game.buyMarketItem(id, pick(["key", "backpack", "crown"] as const)));
      } else if (roll < 0.84) attempt("leave", () => game.leaveDungeon(id));
      resolvePending();
    }

    if (game.state.phase === "playing" && game.currentPlayer.id === id) attempt("end", () => game.endTurn(id));
  }

  return {
    summary: `seed=${seed} players=${count} turn=${game.state.turnNumber} phase=${game.state.phase} log=${log.length} errors=${trace.length}`,
    fingerprint: hash(JSON.stringify([log, trace, observe(game)])),
    log,
    events: game.state.events,
  };
}

describe("caracterização do motor (partidas com semente)", () => {
  const games = SEEDS.map(playGame);

  it("mantém o mesmo comportamento em todas as partidas", () => {
    expect(games.map((g) => `${g.summary} ${g.fingerprint}`)).toMatchSnapshot();
  });

  it("mostra o log completo de uma partida, para localizar a diferença", () => {
    expect(games[1].log).toMatchSnapshot();
  });

  it("exercita as principais mecânicas (a rede não pode ser furada)", () => {
    const all = games.flatMap((g) => g.log).join("\n");
    const mechanics = [
      "dragão atacou", "foi nocauteado", "escapou da masmorra", "pegou um artefato",
      "comprou a Chave-mestra", "comprou a Mochila", "comprou uma coroa", "derrotou",
      "teleportou", "descartou", "escolheu", "encontrou um Segredo", "Ídolo de Macaco",
      "Contagem Regressiva", "Fonte de Cura", "Caverna de Cristal", "túnel com monstro",
      "A partida terminou",
    ];
    expect(mechanics.filter((m) => !all.includes(m))).toEqual([]);
  });

  it("mantém a mesma sequência de eventos (o que a interface vai animar)", () => {
    expect(games.map((g) => `${g.events.length} ${hash(JSON.stringify(g.events))}`)).toMatchSnapshot();
  });

  it("emite todos os tipos de evento", () => {
    // `Record` obriga a listar cada tipo: evento novo não compila sem entrar aqui.
    const expected: Record<GameEvent["type"], true> = {
      cardPlayed: true, cardTrashed: true, rowCardReplaced: true, cardAcquired: true, monsterDefeated: true, clankChanged: true, itemBought: true,
      playerMoved: true, roomEffect: true, treasureObtained: true, playerEscaped: true,
      dragonAttacked: true, playerDamaged: true, playerKnockedOut: true, countdownAdvanced: true,
      turnChanged: true, gameEnded: true,
    };
    const seen = new Set(games.flatMap((g) => g.events.map((e) => e.type)));
    expect(Object.keys(expected).filter((type) => !seen.has(type as GameEvent["type"]))).toEqual([]);
  });

  it("é determinístico: a mesma semente gera a mesma partida", () => {
    expect(playGame(3).fingerprint).toBe(games[2].fingerprint);
  });
});
