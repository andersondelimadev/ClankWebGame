/**
 * Sala de espera: quem está sentado, com que nome e cor, quem está pronto. Não conhece a
 * rede nem o motor, então se testa sem subir o servidor.
 */
import { appendLog } from "./roomLog.js";
import { ClankRoomState, Player, PLAYER_COLORS } from "./schema.js";

export const MAX_PLAYERS = 4;
const MAX_NAME_LENGTH = 20;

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
    appendLog(this.state, `${bot.name} entrou na sala.`);
  }

  removeBot(botId: string) {
    if (this.state.phase !== "lobby") return;
    const bot = this.state.players.get(botId);
    if (!bot?.isBot) return;
    this.state.players.delete(botId);
    appendLog(this.state, `${bot.name} saiu da sala.`);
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
    }
  }

  /** Quem entraria na partida se ela começasse agora. */
  connectedPlayers(): { id: string; name: string; ready: boolean }[] {
    return [...this.state.players.entries()]
      .filter(([, player]) => player.connected)
      .map(([id, { name, ready }]) => ({ id, name, ready }));
  }

  private seat(playerId: string, name: string): Player {
    const player = new Player();
    player.name = name;
    player.color = PLAYER_COLORS[this.state.players.size % PLAYER_COLORS.length];
    this.state.players.set(playerId, player);
    return player;
  }
}
