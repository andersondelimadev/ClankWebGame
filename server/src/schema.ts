/**
 * Formato do estado sincronizado com os navegadores. Só dados: quem o preenche é a sala.
 */
import { ArraySchema, MapSchema, Schema, type } from "@colyseus/schema";

/** Paleta fixa de cores por jogador — sem arte oficial, só blocos de cor + inicial. */
export const PLAYER_COLORS = ["#38bdf8", "#f472b6", "#a3e635", "#fb923c", "#a78bfa", "#2dd4bf"];

export class Player extends Schema {
  @type("string") name = "Jogador";
  @type("string") color = PLAYER_COLORS[0];
  @type("boolean") connected = true;
  /** Só usado na fase de lobby. */
  @type("boolean") ready = false;
  /** Bot local (sem client de verdade por trás) — pra testar sozinho. Ver `bot.ts`. */
  @type("boolean") isBot = false;

  // Estado de jogo (populado quando phase vira "playing")
  @type("boolean") knockedOut = false;
  @type("number") handCount = 0;
  @type("number") drawPileCount = 0;
  @type("number") discardPileCount = 0;
  @type("number") skill = 0;
  @type("number") swords = 0;
  @type("number") boots = 0;
  @type("number") gold = 0;
  @type("number") clank = 0;
  @type("number") damage = 0;
  @type("string") roomId = "";
  @type("number") points = 0;
  @type("number") artifactPoints = 0;
  @type("number") artifactsCarried = 0;
  @type("number") monkeyIdolsHeld = 0;
  @type("boolean") hasMasterKey = false;
  @type("boolean") hasBackpack = false;
  @type("boolean") hasLeftDungeon = false;
  @type("number") finalScore = -1;
}

export class ClankRoomState extends Schema {
  @type({ map: Player }) players = new MapSchema<Player>();
  @type("string") phase: "lobby" | "playing" | "ended" = "lobby";
  @type(["string"]) log = new ArraySchema<string>();

  // Estado de jogo público (visível a todos — mãos são privadas, ver mensagem "hand")
  @type("string") currentPlayerId = "";
  @type("number") turnNumber = 0;
  /** 5 posições; "" representa slot vazio (ArraySchema não aceita null). */
  @type(["string"]) dungeonRowSlots = new ArraySchema<string>();
  @type({ map: "number" }) reserveRemaining = new MapSchema<number>();
  @type("number") dragonRageTrack = 1;
  /** Cubos pretos ainda disponíveis no saco — CONFIRMADO pelo usuário: pool persistente, não recriado a cada ataque (ver `DragonState.blackCubesInBag`). */
  @type("number") blackCubesInBag = 0;
  /** Ids de sala cujo artefato já foi pego (o tabuleiro em si é estático — vem de @clank/engine no cliente). */
  @type({ map: "boolean" }) claimedArtifacts = new MapSchema<boolean>();
  /** Nomes de Ídolo de Macaco já pegos (ex: "Macaco Surdo") — únicos no jogo todo. */
  @type({ map: "boolean" }) claimedMonkeyIdols = new MapSchema<boolean>();
  @type("number") countdownTrack = 0;
  /** Id do jogador que anda na Trilha de Contagem Regressiva (só ele — regra oficial); "" = ninguém ainda. */
  @type("string") countdownPlayerId = "";
  @type("number") marketKeysRemaining = 2;
  @type("number") marketBackpacksRemaining = 2;
  @type(["number"]) marketCrownsAvailable = new ArraySchema<number>();
  /**
   * Escolha "X -OU- Y" pendente do jogador da vez (ex: Shrine "USE: $1 -OU- cura 1"),
   * serializada como JSON (`{cardName, options:[{icon,amount,label}]}`) — "" quando não
   * há nenhuma pendente. JSON simples em vez de um schema aninhado pra manter isso leve.
   */
  @type("string") pendingChoiceJson = "";
  /**
   * Teleporte pendente (ex: Teleporter, Invoker of the Ancients), serializado como
   * JSON (`{cardId, cardName}`) — "" quando não há nenhum pendente. Mesmo padrão de
   * `pendingChoiceJson`.
   */
  @type("string") pendingTeleportJson = "";
  /**
   * "Descarte uma carta pra comprar N" pendente (ex: Sleight of Hand), serializado como
   * JSON (`{cardId, cardName, drawCount}`) — "" quando não há nenhum pendente. Mesmo
   * padrão de `pendingChoiceJson`.
   */
  @type("string") pendingDiscardChoiceJson = "";
  /** Código amigável de 4 dígitos (ver `roomCodes.ts`) — o que o jogador digita/vê, não o id interno do Colyseus. */
  @type("string") roomCode = "";
}
