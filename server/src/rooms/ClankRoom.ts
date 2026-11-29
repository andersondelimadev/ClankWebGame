/**
 * Controlador da sala: recebe o que vem da rede e delega. As regras estão no motor; a sala
 * de espera em `lobby.ts`; a partida em andamento (estado, avisos e bots) em `match.ts`.
 */
import { Room, Client } from "@colyseus/core";
import { GameEngine } from "@clank/engine";
import { GAME_ACTIONS } from "../gameActions.js";
import { Lobby, MAX_PLAYERS } from "../lobby.js";
import { createMatch, type Match } from "../match.js";
import { roomCodes } from "../roomCodes.js";
import { appendLog } from "../roomLog.js";
import { ClankRoomState } from "../schema.js";

/** Tempo que o assento fica guardado depois de uma queda de conexão (os testes encurtam). */
const RECONNECTION_SECONDS = Number(process.env.RECONNECTION_SECONDS ?? 120);
/** Os testes automáticos encurtam as pausas dos bots; em produção vale 1. */
const BOT_PACE_SCALE = Number(process.env.BOT_PACE_SCALE ?? 1);

export class ClankRoom extends Room<ClankRoomState> {
  maxClients = MAX_PLAYERS;
  private lobby!: Lobby;
  private match: Match | null = null;

  onCreate() {
    this.setState(new ClankRoomState());
    this.state.roomCode = roomCodes.register(this.roomId);
    this.lobby = new Lobby(this.state);

    this.onMessage("set_name", (client, name: string) => this.lobby.setName(client.sessionId, name));
    this.onMessage("set_color", (client, color: string) => this.lobby.setColor(client.sessionId, color));
    this.onMessage("toggle_ready", (client) => this.lobby.toggleReady(client.sessionId));
    this.onMessage("add_bot", () => this.lobby.addBot());
    this.onMessage("remove_bot", (_client, botId: string) => this.lobby.removeBot(botId));
    this.onMessage("spectate", (client) => this.lobby.spectate(client.sessionId));
    this.onMessage("set_bot_level", (_client, level: unknown) => this.lobby.setBotLevel(level));
    this.onMessage("start_game", (client) => this.handleStartGame(client));
    this.onMessage("watch_bots", (client, options: unknown) => {
      this.lobby.prepareWatching(client.sessionId, options);
      this.handleStartGame(client);
    });
    this.onMessage("set_bot_speed", (_client, speed: unknown) => this.match?.setBotSpeed(speed));
    for (const [message, action] of Object.entries(GAME_ACTIONS)) {
      this.onMessage(message, (client, argument: unknown) =>
        this.handleAction(client, (engine) => action(engine, client.sessionId, argument)),
      );
    }

    console.log(`ClankRoom criada: ${this.roomId}`);
  }

  onJoin(client: Client) {
    this.lobby.join(client.sessionId);
  }

  /**
   * Quem sai por vontade própria deixa o assento na hora. Numa queda de conexão ele fica
   * guardado — o cliente volta com o mesmo `sessionId` (mesma mão, recursos e posição),
   * sem recriar a sala nem perder a partida. Quem só assiste não tem assento, mas também
   * pode voltar.
   */
  async onLeave(client: Client, consented: boolean) {
    const player = this.state.players.get(client.sessionId);
    if (player) {
      player.connected = false;
      appendLog(this.state, `${player.name} saiu da sala.`);
    }

    if (consented) {
      this.giveUpSeat(client.sessionId);
      return;
    }

    try {
      await this.allowReconnection(client, RECONNECTION_SECONDS);
      if (player) {
        player.connected = true;
        appendLog(this.state, `${player.name} reconectou.`);
      }
      // A mão não faz parte do estado sincronizado, e `onJoin` não roda de novo para quem
      // só reconectou.
      this.match?.showHand(client.sessionId);
    } catch {
      if (!player) return;
      appendLog(this.state, `${player.name} não reconectou a tempo.`);
      this.giveUpSeat(client.sessionId);
    }
  }

  private giveUpSeat(playerId: string) {
    this.lobby.vacate(playerId);
    this.match?.resume();
  }

  onDispose() {
    this.match?.stop();
    roomCodes.release(this.state.roomCode);
    console.log(`ClankRoom encerrada: ${this.roomId}`);
  }

  private handleStartGame(client: Client) {
    if (this.state.phase !== "lobby") return;

    const players = this.lobby.connectedPlayers();
    if (players.length < 1) return;
    if (!players.every((p) => p.ready)) {
      client.send("error", "Nem todo mundo está pronto ainda.");
      return;
    }

    try {
      const engine = new GameEngine(players.map(({ id, name }) => ({ id, name })));
      this.match = this.hostMatch(engine);
      this.state.phase = "playing";
      appendLog(this.state, "A partida começou.");
      this.match.start();
    } catch (err) {
      this.match?.stop();
      this.match = null;
      this.state.phase = "lobby";
      client.send("error", err instanceof Error ? err.message : "Não foi possível começar a partida.");
    }
  }

  /** Roda uma ação do motor; erro de regra vira mensagem para quem pediu, sem derrubar a sala. */
  private handleAction(client: Client, action: (engine: GameEngine) => void) {
    if (!this.match) {
      client.send("error", "A partida ainda não começou.");
      return;
    }
    try {
      this.match.act(client.sessionId, action);
    } catch (err) {
      client.send("error", err instanceof Error ? err.message : "Ação inválida.");
    }
  }

  /** Dá à partida o que só a sala tem: relógio e conexões. */
  private hostMatch(engine: GameEngine): Match {
    return createMatch(
      engine,
      {
        state: this.state,
        schedule: (run, ms) => {
          const timer = this.clock.setTimeout(run, ms);
          return () => timer.clear();
        },
        viewers: () => this.clients.map((c) => c.sessionId),
        announce: (events) => this.broadcast("events", events, { afterNextPatch: true }),
        sendHand: (viewerId, hand) => this.clients.find((c) => c.sessionId === viewerId)?.send("hand", hand),
      },
      BOT_PACE_SCALE,
    );
  }
}
