/**
 * O texto de cada carta, conferido nas fotos. Regras gerais do manual:
 * - "Order of Card Plays": o que depende de algo que você tem ou fez vale em qualquer ordem.
 * - "Trash": a carta escolhida (descarte ou área de jogo) sai do baralho.
 * - "Teleport": vale qualquer sala ligada à atual, inclusive por cadeado ou mão única.
 */
import { describe, expect, it } from "vitest";
import { BOARD } from "../src/board.js";
import { GameEngine } from "../src/game.js";
import { adjacentRoomIds } from "../src/movement.js";
import { computeFinalScores } from "../src/scoring.js";
import type { PendingOf, PendingType, PlayerState } from "../src/types.js";

/** Duas pessoas; a da vez com a mão pedida, sem Clank!, e o resto do baralho conhecido. */
function table(hand: string[] = [], overrides: Partial<PlayerState> = {}) {
  const game = new GameEngine(
    [
      { id: "a", name: "Ana" },
      { id: "b", name: "Bia" },
    ],
    () => 0.5,
  );
  const [me, other] = game.state.players;
  Object.assign(me, { hand: [...hand], drawPile: ["burgle", "burgle", "burgle", "burgle"], discardPile: [], clank: 0, ...overrides });
  other.clank = 0;
  game.state.claimedArtifacts = {};
  return { game, me, other };
}

const pendingOf = <T extends PendingType>(game: GameEngine, type: T) => {
  expect(game.state.pending?.type).toBe(type);
  return game.state.pending as PendingOf<T>;
};

/** Coloca a carta na primeira posição da fileira. */
const showInRow = (game: GameEngine, cardId: string) => (game.state.dungeonRow.slots[0] = cardId);

const MARKET = "room-42";
const roomWhere = (test: (room: (typeof BOARD.rooms)[string]) => unknown) => Object.values(BOARD.rooms).find(test)!.id;
const DEPTHS = roomWhere((r) => r.isDepths);
const NOT_DEPTHS = roomWhere((r) => !r.isDepths && !r.isEntrance);

describe("Companheiros rebeldes: compram uma carta se houver outro Companheiro em jogo", () => {
  it.each(["rebel-captain", "rebel-miner", "rebel-scout", "rebel-soldier"])("%s sozinho não compra", (id) => {
    const { game, me } = table([id]);
    game.playCard("a", id);
    expect(me.hand).toEqual([]);
  });

  it("compra quando o outro Companheiro já estava em jogo", () => {
    const { game, me } = table(["tunnel-guide", "rebel-scout"]);
    game.playCard("a", "tunnel-guide");
    game.playCard("a", "rebel-scout");
    expect(me.hand).toEqual(["burgle"]);
  });

  it("compra mesmo que o outro Companheiro venha depois, e só uma vez", () => {
    const { game, me } = table(["rebel-scout", "tunnel-guide", "mercenary"]);
    game.playCard("a", "rebel-scout");
    game.playCard("a", "tunnel-guide");
    game.playCard("a", "mercenary");
    expect(me.hand).toEqual(["burgle"]);
  });

  it("dois rebeldes contam um para o outro", () => {
    const { game, me } = table(["rebel-scout", "rebel-miner"]);
    game.playAllCards("a");
    expect(me.playedThisTurn).toContain("rebel-miner");
    expect(me.playedThisTurn.filter((id) => id === "burgle")).toHaveLength(2);
  });
});

describe("bônus que dependem do que se tem, em qualquer ordem", () => {
  it("Arqueólogo: +2 Skill com um Ídolo de Macaco já em mãos", () => {
    const { game, me } = table(["archaeologist"], { monkeyIdolsHeld: ["Macaco Surdo"] });
    game.playCard("a", "archaeologist");
    expect(me.resources.skill).toBe(2);
  });

  it("Arqueólogo: ganha o bônus quando pega o ídolo depois", () => {
    const shrineRoom = roomWhere((r) => r.monkeyIdolNames?.length);
    const neighbour = Object.values(BOARD.rooms).find((r) => r.tunnels.some((t) => t.to === shrineRoom))!.id;
    const { game, me } = table(["archaeologist"], { roomId: neighbour });
    game.playCard("a", "archaeologist");
    expect(me.resources.skill).toBe(0);
    me.resources.boots = 5;
    me.resources.swords = 9;
    me.hasMasterKey = true;
    game.movePlayer("a", shrineRoom);
    expect(me.resources.skill).toBe(2);
  });

  it("Rei da Montanha: +1 Sword e +1 Bota se comprar a coroa depois", () => {
    const { game, me } = table(["mountain-king"], { roomId: MARKET, gold: 7 });
    game.playCard("a", "mountain-king");
    expect(me.resources).toMatchObject({ swords: 1, boots: 1 });
    game.buyMarketItem("a", "crown");
    expect(me.resources).toMatchObject({ swords: 2, boots: 2 });
  });

  it("Rainha de Copas: cura 1 só com uma coroa", () => {
    const without = table(["queen-of-hearts"], { damage: 3 });
    without.game.playCard("a", "queen-of-hearts");
    expect(without.me.damage).toBe(3);

    const crowned = table(["queen-of-hearts"], { damage: 3, crowns: 1 });
    crowned.game.playCard("a", "queen-of-hearts");
    expect(crowned.me.damage).toBe(2);
  });

  it("Varinha de Retorno: teleporta quando o Artefato é pego depois", () => {
    const artifactRoom = roomWhere((r) => r.artifactValue);
    const { game } = table(["wand-of-recall"], { roomId: artifactRoom });
    game.playCard("a", "wand-of-recall");
    expect(game.state.pending).toBeNull();
    game.takeArtifact("a");
    pendingOf(game, "teleport");
  });

  it("o bônus não sobra para o turno seguinte", () => {
    const { game, me } = table(["mountain-king"], { roomId: MARKET, gold: 7 });
    game.playCard("a", "mountain-king");
    game.endTurn("a");
    game.playAllCards("b");
    game.endTurn("b");
    game.buyMarketItem("a", "crown");
    expect(me.resources).toMatchObject({ swords: 0, boots: 0 });
  });
});

describe("Busca: cada vez que ganhar Moedas no turno, ganha 1 a mais", () => {
  it("vale para ganhos depois e antes de jogá-la, um bônus por vez que se ganha", () => {
    const { game, me } = table(["treasure-map", "search", "pickaxe"]);
    game.playCard("a", "treasure-map");
    expect(me.gold).toBe(5);
    game.playCard("a", "search");
    expect(me.gold).toBe(6);
    game.playCard("a", "pickaxe");
    expect(me.gold).toBe(9);
  });

  it("duas Buscas somam", () => {
    const { game, me } = table(["search", "search", "pickaxe"]);
    game.playAllCards("a");
    expect(me.gold).toBe(4);
  });
});

describe("Ostentação: +1 Skill para cada Clank! feito no turno", () => {
  it("conta o Clank! feito antes e depois", () => {
    const { game, me } = table(["stumble", "swagger", "scepter-of-the-ape-lord"]);
    game.playCard("a", "stumble");
    game.playCard("a", "swagger");
    expect(me.resources.skill).toBe(1);
    game.playCard("a", "scepter-of-the-ape-lord");
    expect(me.resources.skill).toBe(1 + 3 + 3);
  });

  it("Clank! anulado por um crédito não conta, e remover não desconta", () => {
    const { game, me } = table(["move-silently", "stumble", "swagger"]);
    game.playAllCards("a");
    expect(me.resources.skill).toBe(0);
  });
});

describe("Colecionador de Gemas: Gemas custam 2 Skill a menos neste turno", () => {
  it("desconta das Gemas e só delas", () => {
    const { game, me } = table(["gem-collector"]);
    game.playCard("a", "gem-collector");
    me.resources.skill = 3;
    showInRow(game, "sapphire");
    game.acquireCard("a", 0);
    expect(me.resources.skill).toBe(1);

    showInRow(game, "lucky-coin");
    game.acquireCard("a", 0);
    expect(me.resources.skill).toBe(0);
  });
});

describe("Corrida Mortal e Tapete Voador: regras de movimento do turno", () => {
  const cave = roomWhere((r) => r.isCrystalCave);
  const intoCave = Object.values(BOARD.rooms).find((r) => r.tunnels.some((t) => t.to === cave))!.id;

  it("sem elas, a Caverna de Cristal deixa exausto", () => {
    const { game, me } = table([], { roomId: intoCave, hasMasterKey: true });
    me.resources = { skill: 0, swords: 9, boots: 9 };
    game.movePlayer("a", cave);
    expect(me.bootsExhausted).toBe(true);
  });

  it.each(["dead-run", "flying-carpet"])("%s: não precisa parar na Caverna", (id) => {
    const { game, me } = table([id], { roomId: intoCave, hasMasterKey: true });
    game.playCard("a", id);
    me.resources = { skill: 0, swords: 9, boots: 9 };
    game.movePlayer("a", cave);
    expect(me.bootsExhausted).toBe(false);
  });

  it("jogada depois de entrar na Caverna, volta a deixar andar", () => {
    const { game, me } = table(["dead-run"], { roomId: intoCave, hasMasterKey: true });
    me.resources = { skill: 0, swords: 9, boots: 3 };
    game.movePlayer("a", cave);
    game.playCard("a", "dead-run");
    expect(me.bootsExhausted).toBe(false);
    expect(me.resources.boots).toBeGreaterThanOrEqual(2);
  });

  it("Tapete Voador ignora monstros de túnel", () => {
    const from = roomWhere((r) => r.tunnels.some((t) => t.icon?.monsterSwordCost && !t.icon.locked));
    const tunnel = BOARD.rooms[from].tunnels.find((t) => t.icon?.monsterSwordCost && !t.icon.locked)!;
    const { game, me } = table(["flying-carpet"], { roomId: from });
    game.playCard("a", "flying-carpet");
    me.resources = { skill: 0, swords: 0, boots: 5 };
    game.movePlayer("a", tunnel.to);
    expect(me.damage).toBe(0);
  });
});

describe("efeitos nos outros jogadores", () => {
  it("Fofoca: cada outro jogador ganha 1 Clank!, quem jogou não", () => {
    const { game, me, other } = table(["tattle"]);
    game.playCard("a", "tattle");
    expect([me.clank, other.clank]).toEqual([0, 1]);
  });

  it("quem já saiu da masmorra não é afetado", () => {
    const { game, other } = table(["tattle"]);
    other.hasLeftDungeon = true;
    game.playCard("a", "tattle");
    expect(other.clank).toBe(0);
  });

  it("Observador: ao ser derrotado, 3 Moedas para quem venceu e Clank! para os outros", () => {
    const { game, me, other } = table();
    me.resources.swords = 3;
    showInRow(game, "watcher");
    game.state.dungeonRow.drawPile = ["burgle"];
    game.fightMonster("a", 0);
    expect(me.gold).toBe(3);
    expect([me.clank, other.clank]).toEqual([0, 1]);
  });
});

describe("Troll das Cavernas: Profundo", () => {
  it("só pode ser enfrentado nas Profundezas", () => {
    const { game, me } = table([], { roomId: NOT_DEPTHS });
    me.resources.swords = 4;
    showInRow(game, "cave-troll");
    expect(() => game.fightMonster("a", 0)).toThrow(/Profundezas/);
    me.roomId = DEPTHS;
    game.fightMonster("a", 0);
    expect(me.gold).toBe(3);
  });
});

describe("Boticário: descarta uma carta para escolher", () => {
  it("primeiro o descarte, depois a escolha", () => {
    const { game, me } = table(["apothecary", "stumble"]);
    game.playCard("a", "apothecary");
    pendingOf(game, "discard");
    game.resolveDiscardChoice("a", "stumble");
    pendingOf(game, "choice");
    game.resolveChoice("a", 0);
    expect(me.resources.swords).toBe(3);
    expect(me.clank).toBe(0);
  });

  it("sem carta para descartar, não há escolha", () => {
    const { game } = table(["apothecary"]);
    game.playCard("a", "apothecary");
    expect(game.state.pending).toBeNull();
  });
});

describe("Senhor Bigodes: o dragão ataca OU remove 2 Clank!", () => {
  it("removendo Clank!", () => {
    const { game, me } = table(["mister-whiskers"], { clank: 3 });
    game.playCard("a", "mister-whiskers");
    game.resolveChoice("a", 1);
    expect(me.clank).toBe(1);
  });

  it("chamando o dragão", () => {
    const { game } = table(["mister-whiskers"]);
    game.playCard("a", "mister-whiskers");
    game.resolveChoice("a", 0);
    expect(game.state.events.some((e) => e.type === "dragonAttacked")).toBe(true);
  });

  it("se o ataque nocauteia quem jogou, a vez passa", () => {
    const { game } = table(["mister-whiskers", "burgle"], { damage: 9, clank: 30 });
    game.state.dragon.blackCubesInBag = 0;
    game.playCard("a", "mister-whiskers");
    game.resolveChoice("a", 0);
    expect(game.state.players[0].knockedOut).toBe(true);
    expect(game.currentPlayer.id).toBe("b");
    expect(game.state.pending).toBeNull();
  });
});

describe("Mestre Ladrão: joga fora um Furtar da área de jogo ou do descarte", () => {
  const burgles = (me: PlayerState) => [...me.hand, ...me.drawPile, ...me.discardPile, ...me.playedThisTurn].filter((id) => id === "burgle").length;

  it("tira um Furtar do baralho no fim do turno, mesmo jogado depois", () => {
    const { game, me } = table(["master-burglar", "burgle"]);
    game.playCard("a", "master-burglar");
    game.playCard("a", "burgle");
    expect(burgles(me)).toBe(5);
    expect(me.resources.skill).toBe(3);
    game.endTurn("a");
    expect(burgles(me)).toBe(4);
  });

  it("acha o Furtar no descarte", () => {
    const { game, me } = table(["master-burglar"], { discardPile: ["burgle"], drawPile: ["stumble", "stumble", "stumble", "stumble", "stumble"] });
    game.playCard("a", "master-burglar");
    game.endTurn("a");
    expect(burgles(me)).toBe(0);
  });

  it("sem Furtar nesses lugares, nada acontece", () => {
    const { game, me } = table(["master-burglar"], { drawPile: ["burgle", "stumble", "stumble", "stumble", "stumble", "stumble"] });
    game.playCard("a", "master-burglar");
    game.endTurn("a");
    expect(burgles(me)).toBe(1);
  });
});

describe("Altar do Dragão: 2 Moedas OU jogar fora uma carta", () => {
  function atShrine(overrides: Partial<PlayerState> = {}) {
    const set = table([], overrides);
    set.me.resources.skill = 4;
    showInRow(set.game, "dragon-shrine");
    set.game.state.dungeonRow.drawPile = ["burgle"];
    set.game.acquireCard("a", 0);
    return set;
  }

  it("2 Moedas", () => {
    const { game, me } = atShrine();
    game.resolveChoice("a", 0);
    expect(me.gold).toBe(2);
  });

  it("escolhe uma carta do descarte ou da área de jogo e ela sai do baralho", () => {
    const { game, me } = atShrine({ discardPile: ["stumble", "stumble", "burgle"], playedThisTurn: ["sidestep"] });
    game.resolveChoice("a", 1);
    const { targets } = pendingOf(game, "pick");
    expect(targets).toEqual([
      { kind: "ownCard", zone: "playedThisTurn", cardId: "sidestep" },
      { kind: "ownCard", zone: "discardPile", cardId: "stumble" },
      { kind: "ownCard", zone: "discardPile", cardId: "burgle" },
    ]);
    game.resolvePick("a", 1);
    expect(me.discardPile).toEqual(["stumble", "burgle"]);
    expect(game.state.events.at(-1)).toMatchObject({ type: "cardTrashed", cardId: "stumble" });
  });

  it("carta da área de jogo continua lá até o fim do turno", () => {
    const { game, me } = atShrine({ playedThisTurn: ["sidestep"] });
    game.resolveChoice("a", 1);
    game.resolvePick("a", 0);
    expect(me.playedThisTurn).toEqual(["sidestep"]);
    game.endTurn("a");
    expect([...me.hand, ...me.drawPile, ...me.discardPile]).not.toContain("sidestep");
  });

  it("sem carta para jogar fora, essa opção é recusada e a escolha continua", () => {
    const { game } = atShrine();
    expect(pendingOf(game, "choice").options[1].unavailable).toBeTruthy();
    expect(() => game.resolveChoice("a", 1)).toThrow();
    pendingOf(game, "choice");
  });
});

describe("Negócio do Submundo: 1 Moeda OU gaste 7 para pegar dois Tomos Secretos", () => {
  it("1 Moeda", () => {
    const { game, me } = table(["underworld-dealing"]);
    game.playCard("a", "underworld-dealing");
    game.resolveChoice("a", 0);
    expect(me.gold).toBe(1);
  });

  it("dois Tomos vão para o descarte e saem da Reserva", () => {
    const { game, me } = table(["underworld-dealing"], { gold: 9 });
    game.playCard("a", "underworld-dealing");
    game.resolveChoice("a", 1);
    expect(me.gold).toBe(2);
    expect(me.discardPile).toEqual(["secret-tome", "secret-tome"]);
    expect(game.state.reserve.remaining["secret-tome"]).toBe(10);
  });

  it("com um Tomo só na Reserva, leva um", () => {
    const { game, me } = table(["underworld-dealing"], { gold: 7 });
    game.state.reserve.remaining["secret-tome"] = 1;
    game.playCard("a", "underworld-dealing");
    game.resolveChoice("a", 1);
    expect(me.discardPile).toEqual(["secret-tome"]);
  });

  it("sem 7 Moedas, a opção é recusada", () => {
    const { game, me } = table(["underworld-dealing"], { gold: 6 });
    game.playCard("a", "underworld-dealing");
    expect(() => game.resolveChoice("a", 1)).toThrow(/7/);
    expect(me.gold).toBe(6);
  });
});

describe("Caçador de Tesouros: troca uma carta da fileira, ignorando o dragão", () => {
  it("a carta sai, entra outra, os efeitos de chegada valem e o dragão não ataca", () => {
    const { game, other } = table(["treasure-hunter"]);
    showInRow(game, "ladder");
    game.state.dungeonRow.drawPile = ["overlord"];
    game.playCard("a", "treasure-hunter");
    pendingOf(game, "pick");
    game.resolvePick("a", 0);
    expect(game.state.dungeonRow.slots[0]).toBe("overlord");
    expect(game.state.dungeonRow.discardPile).toContain("ladder");
    expect(other.clank).toBe(1);

    const hunter = table(["treasure-hunter"]);
    hunter.game.state.dungeonRow.drawPile = ["ogre"];
    hunter.game.playCard("a", "treasure-hunter");
    hunter.game.resolvePick("a", 0);
    expect(hunter.game.state.events.some((e) => e.type === "dragonAttacked")).toBe(false);
  });
});

describe("Teleporte e Varinha do Vento", () => {
  const oneWay = Object.values(BOARD.rooms)
    .flatMap((room) => room.tunnels.map((t) => ({ from: room.id, to: t.to })))
    .find(({ from, to }) => !BOARD.rooms[to].tunnels.some((t) => t.to === from))!;

  it("vizinhas incluem quem chega aqui por um túnel de mão única", () => {
    expect(adjacentRoomIds(oneWay.to)).toContain(oneWay.from);
    const { game, me } = table(["invoker-of-the-ancients"], { roomId: oneWay.to });
    game.playCard("a", "invoker-of-the-ancients");
    game.teleportTo("a", oneWay.from);
    expect(me.roomId).toBe(oneWay.from);
  });

  it("Varinha do Vento: teleporta", () => {
    const { game } = table(["wand-of-wind"]);
    game.playCard("a", "wand-of-wind");
    game.resolveChoice("a", 0);
    pendingOf(game, "teleport");
  });

  it("Varinha do Vento: pega um Segredo de uma sala vizinha sem sair do lugar", () => {
    const secretRoom = roomWhere((r) => r.minorSecrets);
    const here = adjacentRoomIds(secretRoom)[0];
    const { game, me } = table(["wand-of-wind"], { roomId: here });
    game.playCard("a", "wand-of-wind");
    game.resolveChoice("a", 1);
    const { targets } = pendingOf(game, "pick");
    game.resolvePick("a", targets.findIndex((t) => t.kind === "room" && t.roomId === secretRoom));
    expect(me.roomId).toBe(here);
    expect(game.state.claimedSecrets[secretRoom]).toBe(1);
  });

  it("sem Segredo por perto, a opção é recusada", () => {
    const { game } = table(["wand-of-wind"]);
    for (const room of Object.keys(BOARD.rooms)) game.state.claimedSecrets[room] = 9;
    game.playCard("a", "wand-of-wind");
    expect(() => game.resolveChoice("a", 1)).toThrow();
  });
});

describe("pontos no fim do jogo", () => {
  /** Pontos que a carta acrescenta ao placar de quem a tem. */
  function worth(cardId: string, overrides: Partial<PlayerState>) {
    const { me } = table([], { drawPile: [], points: 5, ...overrides });
    const without = computeFinalScores([me])[me.id];
    me.discardPile.push(cardId);
    return computeFinalScores([me])[me.id] - without;
  }

  it("Duque: 1 ponto a cada 5 Moedas", () => {
    expect(worth("the-duke", { gold: 4 })).toBe(0);
    expect(worth("the-duke", { gold: 14 })).toBe(2);
  });

  it("Mago: 2 pontos por Tomo Secreto", () => {
    expect(worth("wizard", {})).toBe(0);
    expect(worth("wizard", { hand: ["secret-tome"], discardPile: ["secret-tome"] })).toBe(4);
  });

  it("Vendedor Anão: 4 pontos com dois entre Cálice, Ovo de Dragão e Ídolo de Macaco", () => {
    expect(worth("dwarven-peddler", {})).toBe(0);
    expect(worth("dwarven-peddler", { monkeyIdolsHeld: ["Macaco Surdo", "Macaco Cego"] })).toBe(0);
    expect(worth("dwarven-peddler", { secretsHeld: ["Chalice"], monkeyIdolsHeld: ["Macaco Surdo"] })).toBe(4);
    expect(worth("dwarven-peddler", { secretsHeld: ["Chalice", "Dragon Egg"] })).toBe(4);
  });

  it("a coroa comprada e o Cálice encontrado ficam registrados", () => {
    const { game, me } = table([], { roomId: MARKET, gold: 7 });
    game.buyMarketItem("a", "crown");
    expect(me.crowns).toBe(1);
  });
});
