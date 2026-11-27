/**
 * Controlador da sala: recebe o que vem da rede e delega. As regras estão no motor; a sala
 * de espera em `lobby.ts`; a cópia do estado em `stateMirror.ts`; o bot em `bot.ts`.
 */
import { Room, Client } from "@colyseus/core";
import { GameEngine } from "@clank/engine";
import { runBotTurns } from "../bot.js";
import { GAME_ACTIONS } from "../gameActions.js";
import { Lobby, MAX_PLAYERS } from "../lobby.js";
import { roomCodes } from "../roomCodes.js";
import { appendLog } from "../roomLog.js";
import { ClankRoomState } from "../schema.js";
import { createStateMirror } from "../stateMirror.js";

/** Tempo que o assento fica guardado depois de uma queda de conexão. */
const RECONNECTION_SECONDS = 120;

interface Match {
  engine: GameEngine;
  mirror: ReturnType<typeof createStateMirror>;
}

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
    this.onMessage("start_game", (client) => this.handleStartGame(client));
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
   * Quem sai por vontade própria perde o assento. Numa queda de conexão o assento fica
   * guardado — o cliente volta com o mesmo `sessionId` (mesma mão, recursos e posição),
   * sem recriar a sala nem perder a partida.
   */
  async onLeave(client: Client, consented: boolean) {
    const player = this.state.players.get(client.sessionId);
    if (!player) return;
    player.connected = false;
    appendLog(this.state, `${player.name} saiu da sala.`);

    if (consented) {
      this.state.players.delete(client.sessionId);
      return;
    }

    try {
      await this.allowReconnection(client, RECONNECTION_SECONDS);
      player.connected = true;
      appendLog(this.state, `${player.name} reconectou.`);
      // A mão é privada (não faz parte do estado sincronizado) e `onJoin` não roda de
      // novo para quem só reconectou.
      this.sendHand(client.sessionId);
    } catch {
      appendLog(this.state, `${player.name} não reconectou a tempo.`);
    }
  }

  onDispose() {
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
      this.match = { engine, mirror: createStateMirror(engine, this.state) };
      this.state.phase = "playing";
      appendLog(this.state, "A partida começou.");
      this.publish();
      for (const { id } of players) this.sendHand(id);
      this.runBotTurnsIfNeeded();
    } catch (err) {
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
      action(this.match.engine);
      this.publish();
      this.sendHand(client.sessionId);
      this.runBotTurnsIfNeeded();
    } catch (err) {
      client.send("error", err instanceof Error ? err.message : "Ação inválida.");
    }
  }

  /** A mão vai só para o dono dela. */
  private sendHand(playerId: string) {
    const player = this.match?.engine.state.players.find((p) => p.id === playerId);
    if (!player) return;
    this.clients.find((c) => c.sessionId === playerId)?.send("hand", player.hand);
  }

  private runBotTurnsIfNeeded() {
    if (!this.match) return;
    const ran = runBotTurns(this.match.engine, (id) => this.state.players.get(id)?.isBot === true);
    if (ran) this.publish();
  }

  /**
   * Atualiza o estado sincronizado e conta a todos o que aconteceu (para animações e
   * avisos). Os eventos saem depois do estado, para a tela nunca animar algo que ainda
   * não mostra.
   */
  private publish() {
    if (!this.match) return;
    const events = this.match.mirror.sync();
    if (events.length > 0) this.broadcast("events", events, { afterNextPatch: true });
  }
}
