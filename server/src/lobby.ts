/**
 * Sala de espera: quem está sentado, com que nome e cor, quem está pronto. Não conhece a
 * rede nem o motor, então se testa sem subir o servidor.
 */
import { isBotLevel, styleFor } from "./botProfiles.js";
import { appendLog } from "./roomLog.js";
import { ClankRoomState, Player, PLAYER_COLORS } from "./schema.js";

export const MAX_PLAYERS = 4;
const MAX_NAME_LENGTH = 20;
/** Para uma partida só de assistir precisa haver disputa. */
const MIN_WATCHED_BOTS = 2;

export class Lobby {
  private botCount = 0;

  constructor(private readonly state: ClankRoomState) {}

  join(playerId: string) {
    this.seat(playerId, `Jogador ${this.state.players.size + 1}`);
  }

  setName(playerId: string, name: unknown) {
    const player = this.state.players.get(playerId);
    if (!player) return;
    const clean = String(name ?? "").trim().slice(0, MAX_NAME_LENGTH);
    if (clean.length === 0) return;
    player.name = clean;
    appendLog(this.state, `${clean} entrou na sala.`);
  }

  setColor(playerId: string, color: string) {
    const player = this.state.players.get(playerId);
    if (!player || this.state.phase !== "lobby") return;
    if (!PLAYER_COLORS.includes(color)) return;
    player.color = color;
  }

  toggleReady(playerId: string) {
    const player = this.state.players.get(playerId);
    if (!player) return;
    player.ready = !player.ready;
    appendLog(this.state, `${player.name} está ${player.ready ? "pronto" : "não pronto"}.`);
  }

  /** Um bot já entra pronto e joga sozinho (ver `bot.ts`). */
  addBot() {
    if (this.state.phase !== "lobby") return;
    if (this.state.players.size >= MAX_PLAYERS) return;
    const number = ++this.botCount;
    const bot = this.seat(`bot-${number}`, `Bot ${number}`);
    bot.isBot = true;
    bot.ready = true;
    this.restyleBots();
    appendLog(this.state, `${bot.name} entrou na sala.`);
  }

  removeBot(botId: string) {
    if (this.state.phase !== "lobby") return;
    const bot = this.state.players.get(botId);
    if (!bot?.isBot) return;
    this.state.players.delete(botId);
    this.restyleBots();
    appendLog(this.state, `${bot.name} saiu da sala.`);
  }

  /** Vale para os bots que já estão na mesa e para os próximos. */
  setBotLevel(level: unknown) {
    if (this.state.phase !== "lobby" || !isBotLevel(level)) return;
    this.state.botLevel = level;
    this.restyleBots();
  }

  /**
   * Monta a mesa de quem só quer assistir: a pessoa levanta e os bots completam o número
   * pedido. As opções chegam pela rede: o que não fizer sentido vira o padrão.
   */
  prepareWatching(playerId: string, options: unknown) {
    if (this.state.phase !== "lobby") return;
    const { botCount, level } = (typeof options === "object" && options !== null ? options : {}) as {
      botCount?: unknown;
      level?: unknown;
    };
    const wanted =
      Number.isInteger(botCount) && (botCount as number) >= MIN_WATCHED_BOTS && (botCount as number) <= MAX_PLAYERS
        ? (botCount as number)
        : MIN_WATCHED_BOTS;
    this.spectate(playerId);
    this.setBotLevel(isBotLevel(level) ? level : "mixed");
    while (this.bots().length < wanted && this.state.players.size < MAX_PLAYERS) this.addBot();
  }

  /** Levanta da mesa para só assistir. A pessoa continua na sala, vendo tudo o que é público. */
  spectate(playerId: string) {
    if (this.state.phase !== "lobby") return;
    const player = this.state.players.get(playerId);
    if (!player || player.isBot) return;
    this.state.players.delete(playerId);
    appendLog(this.state, `${player.name} vai só assistir.`);
  }

  /**
   * O assento de quem não vai voltar. Na sala de espera ele é liberado; em partida, um bot
   * assume com tudo o que havia nele (a partida não pode ficar parada na vez de ninguém);
   * depois do fim, continua lá para o placar.
   */
  vacate(playerId: string) {
    const player = this.state.players.get(playerId);
    if (!player) return;
    if (this.state.phase === "lobby") {
      this.state.players.delete(playerId);
    } else if (this.state.phase === "playing" && !player.isBot) {
      appendLog(this.state, `${player.name} abandonou a partida; um bot assumiu o lugar.`);
      player.name = `${player.name} (bot)`;
      player.isBot = true;
      player.connected = true;
      // Só o recém-chegado ganha um jeito: trocar o dos outros mudaria a partida no meio.
      player.botStyle = styleFor(this.state.botLevel, this.bots().length - 1);
    }
  }

  /** Quem entraria na partida se ela começasse agora. */
  connectedPlayers(): { id: string; name: string; ready: boolean }[] {
    return [...this.state.players.entries()]
      .filter(([, player]) => player.connected)
      .map(([id, { name, ready }]) => ({ id, name, ready }));
  }

  private bots(): Player[] {
    return [...this.state.players.values()].filter((player) => player.isBot);
  }

  private restyleBots() {
    this.bots().forEach((bot, index) => (bot.botStyle = styleFor(this.state.botLevel, index)));
  }

  private seat(playerId: string, name: string): Player {
    const player = new Player();
    player.name = name;
    player.color = PLAYER_COLORS[this.state.players.size % PLAYER_COLORS.length];
    this.state.players.set(playerId, player);
    return player;
  }
}
