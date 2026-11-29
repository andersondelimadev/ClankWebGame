/**
 * Teste de integração em caixa-preta: sobe o servidor de verdade e conversa com ele como
 * o navegador conversa (HTTP + WebSocket). Não conhece a estrutura interna de
 * `ClankRoom`, então continua valendo depois de refatorá-la.
 */
import { spawn, type ChildProcess } from "node:child_process";
import { createServer, type AddressInfo } from "node:net";
import { fileURLToPath } from "node:url";
import { Client, type Room } from "colyseus.js";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";

let port: number;
let HTTP: string;
let server: ChildProcess;
const rooms: Room[] = [];

/**
 * Uma porta livre escolhida pelo sistema. Sortear um número podia cair em porta ocupada ou
 * em uma das que o `fetch` se recusa a acessar (como 4045 e 4190).
 */
function freePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const probe = createServer()
      .on("error", reject)
      .listen(0, () => {
        const { port } = probe.address() as AddressInfo;
        probe.close(() => resolve(port));
      });
  });
}

beforeAll(async () => {
  port = await freePort();
  HTTP = `http://127.0.0.1:${port}`;
  server = spawn(process.execPath, ["--import", "tsx", "src/index.ts"], {
    cwd: fileURLToPath(new URL("..", import.meta.url)),
    // Os bots jogam dez vezes mais rápido do que para as pessoas.
    // E o assento de quem cai é guardado por poucos segundos, não por dois minutos.
    env: { ...process.env, PORT: String(port), BOT_PACE_SCALE: "0.1", RECONNECTION_SECONDS: "3" },
    stdio: "pipe",
  });
  let output = "";
  for (const stream of [server.stdout, server.stderr]) stream?.on("data", (chunk) => (output += chunk));
  await waitFor(async () => (await fetch(`${HTTP}/health`).catch(() => null))?.ok, 30_000).catch(() => {
    // Sem isto, a falha na pipeline não diria por que o servidor não subiu.
    throw new Error(`o servidor não respondeu na porta ${port} (saída: ${server.exitCode})
${output}`);
  });
}, 40_000);

afterEach(async () => {
  await Promise.all(rooms.splice(0).map((r) => r.leave().catch(() => undefined)));
});

afterAll(() => {
  server.kill();
});

async function waitFor(check: () => unknown, timeoutMs = 4000) {
  const end = Date.now() + timeoutMs;
  while (!(await check())) {
    if (Date.now() > end) throw new Error(`condição não aconteceu: ${check.toString()}`);
    await new Promise((r) => setTimeout(r, 25));
  }
}

interface Seat {
  room: Room<any>;
  hands: string[][];
  errors: string[];
  /** Cada evento recebido, com o jogador da vez que a tela mostrava naquele instante. */
  events: { type: string; playerId?: string; seenCurrentPlayer: string }[];
}

function seat(room: Room<any>): Seat {
  rooms.push(room);
  const s: Seat = { room, hands: [], errors: [], events: [] };
  room.onMessage("events", (batch: { type: string; playerId?: string }[]) => {
    const seenCurrentPlayer = (room.state as any).currentPlayerId;
    s.events.push(...batch.map((event) => ({ ...event, seenCurrentPlayer })));
  });
  room.onMessage("hand", (cards: string[]) => s.hands.push(cards));
  room.onMessage("error", (message: string) => s.errors.push(message));
  return s;
}

const client = () => new Client(`ws://127.0.0.1:${port}`);
const state = (s: Seat) => s.room.state as any;
const lastHand = (s: Seat) => s.hands[s.hands.length - 1];

async function createWithName(name: string) {
  const s = seat(await client().create("clank", {}));
  s.room.send("set_name", name);
  await waitFor(() => state(s).roomCode && state(s).players?.get(s.room.sessionId)?.name === name);
  return s;
}

async function twoPlayersStarted() {
  const a = await createWithName("Ana");
  const b = seat(await client().joinById(a.room.roomId, {}));
  b.room.send("set_name", "Bia");
  a.room.send("toggle_ready");
  b.room.send("toggle_ready");
  await waitFor(() => [...state(a).players.values()].every((p: any) => p.ready) && state(a).players.size === 2);
  a.room.send("start_game");
  await waitFor(() => state(b).phase === "playing" && a.hands.length > 0 && b.hands.length > 0);
  const current = state(a).currentPlayerId === a.room.sessionId ? a : b;
  return { a, b, current, other: current === a ? b : a };
}

describe("servidor", () => {
  it("responde /health", async () => {
    const res = await fetch(`${HTTP}/health`);
    expect(await res.json()).toEqual({ ok: true });
  });

  it("resolve o código de 4 dígitos para a sala, e devolve 404 para código inexistente", async () => {
    const a = await createWithName("Ana");
    expect(state(a).roomCode).toMatch(/^[1-9]\d{3}$/);
    const ok = await fetch(`${HTTP}/room-code/${state(a).roomCode}`);
    expect(await ok.json()).toEqual({ roomId: a.room.roomId });
    expect((await fetch(`${HTTP}/room-code/0000`)).status).toBe(404);
  });

  it("não começa a partida se alguém não está pronto", async () => {
    const a = await createWithName("Ana");
    a.room.send("start_game");
    await waitFor(() => a.errors.length > 0);
    expect(a.errors[0]).toMatch(/pronto/i);
    expect(state(a).phase).toBe("lobby");
  });

  it("entrega a cada jogador apenas a própria mão de 5 cartas", async () => {
    const { a, b } = await twoPlayersStarted();
    expect(lastHand(a)).toHaveLength(5);
    expect(lastHand(b)).toHaveLength(5);
    expect(state(a).players.get(b.room.sessionId).handCount).toBe(5);
    expect(state(a).players.get(b.room.sessionId).hand).toBeUndefined();
  });

  it("recusa ação de quem não está na vez", async () => {
    const { other } = await twoPlayersStarted();
    other.room.send("end_turn");
    await waitFor(() => other.errors.length > 0);
    expect(other.errors[0]).toMatch(/não é a vez/i);
  });

  it("joga a mão, passa a vez e registra no log", async () => {
    const { current, other } = await twoPlayersStarted();
    current.room.send("play_all_cards");
    await waitFor(() => lastHand(current).length === 0);
    current.room.send("end_turn");
    await waitFor(() => state(current).currentPlayerId === other.room.sessionId);
    expect([...state(current).log].some((l: string) => l.includes("jogou"))).toBe(true);
  });

  it("conta a todos o que aconteceu, só depois de o estado novo chegar", async () => {
    const { current, other } = await twoPlayersStarted();
    current.room.send("play_all_cards");
    await waitFor(() => other.events.filter((e) => e.type === "cardPlayed").length === 5);
    current.room.send("end_turn");
    await waitFor(() => other.events.some((e) => e.type === "turnChanged"));
    const turn = other.events.find((e) => e.type === "turnChanged")!;
    expect(turn.playerId).toBe(other.room.sessionId);
    expect(turn.seenCurrentPlayer).toBe(other.room.sessionId);
  });

  it("o bot joga o turno dele e devolve a vez", async () => {
    const a = await createWithName("Ana");
    a.room.send("add_bot");
    a.room.send("toggle_ready");
    await waitFor(() => state(a).players.size === 2 && state(a).players.get(a.room.sessionId).ready);
    a.room.send("start_game");
    await waitFor(() => state(a).phase === "playing" && a.hands.length > 0);
    a.room.send("play_all_cards");
    await waitFor(() => lastHand(a).length === 0);
    a.room.send("end_turn");
    await waitFor(() => state(a).currentPlayerId === a.room.sessionId && lastHand(a).length === 5);
    expect([...state(a).log].some((l: string) => l.startsWith("Bot 1 jogou"))).toBe(true);
  });

  /** Cria uma sala, levanta da mesa e deixa dois bots jogando. */
  async function watchingTwoBots() {
    const s = seat(await client().create("clank", {}));
    for (const message of ["spectate", "add_bot", "add_bot", "start_game"]) s.room.send(message);
    await waitFor(() => state(s).phase === "playing" && s.hands.length > 0);
    return s;
  }

  const botPlays = (s: Seat) => s.events.filter((e) => e.type === "cardPlayed").length;

  it("quem só assiste vê dois bots jogando uma ação de cada vez, com a mão do bot", async () => {
    const watcher = await watchingTwoBots();
    expect([...state(watcher).players.keys()]).toEqual(["bot-1", "bot-2"]);
    expect(state(watcher).paceAdjustable).toBe(true);
    expect(lastHand(watcher).length).toBeGreaterThan(0);
    await waitFor(() => botPlays(watcher) >= 3);
    // Uma jogada por envio: nunca duas cartas jogadas no mesmo lote.
    expect(watcher.hands.length).toBeGreaterThan(2);
    await waitFor(() => state(watcher).turnNumber >= 3, 10_000);
    expect(watcher.errors).toEqual([]);
  }, 20_000);

  it("quem assiste pausa e retoma os bots", async () => {
    const watcher = await watchingTwoBots();
    watcher.room.send("set_bot_speed", "paused");
    await waitFor(() => state(watcher).botSpeed === "paused");
    await new Promise((r) => setTimeout(r, 150));
    const stopped = watcher.events.length;
    await new Promise((r) => setTimeout(r, 600));
    expect(watcher.events).toHaveLength(stopped);

    watcher.room.send("set_bot_speed", "turbo");
    watcher.room.send("set_bot_speed", "fast");
    await waitFor(() => watcher.events.length > stopped);
    expect(state(watcher).botSpeed).toBe("fast");
  });

  it("com duas pessoas à mesa ninguém muda o ritmo", async () => {
    const { a } = await twoPlayersStarted();
    a.room.send("set_bot_speed", "paused");
    a.room.send("play_all_cards");
    await waitFor(() => lastHand(a).length === 0 || a.errors.length > 0);
    expect(state(a).paceAdjustable).toBe(false);
    expect(state(a).botSpeed).toBe("normal");
  });

  it("quem assiste também reconecta depois de uma queda", async () => {
    const watcher = await watchingTwoBots();
    const { reconnectionToken } = watcher.room;
    await watcher.room.leave(false);
    rooms.splice(rooms.indexOf(watcher.room), 1);
    const back = seat(await client().reconnect(reconnectionToken));
    await waitFor(() => back.hands.length > 0);
    expect(state(back).phase).toBe("playing");
  });

  it.each([3, 4])("assistir a %i bots, no nível pedido", async (botCount) => {
    const watcher = seat(await client().create("clank", {}));
    watcher.room.send("watch_bots", { botCount, level: "bold" });
    await waitFor(() => state(watcher).phase === "playing" && watcher.hands.length > 0);
    expect(state(watcher).players.size).toBe(botCount);
    expect([...state(watcher).players.values()].every((p: any) => p.botStyle === "bold")).toBe(true);
    await waitFor(() => state(watcher).turnNumber > botCount, 15_000);
    expect(watcher.errors).toEqual([]);
  }, 25_000);

  const seatOf = (viewer: Seat, who: Seat) => state(viewer).players.get(who.room.sessionId);

  it("quem abandona na própria vez dá lugar a um bot, e a partida segue", async () => {
    const { current, other } = await twoPlayersStarted();
    const leaving = current.room.sessionId;
    await current.room.leave();
    rooms.splice(rooms.indexOf(current.room), 1);

    await waitFor(() => state(other).currentPlayerId === other.room.sessionId, 15_000);
    expect(state(other).players.get(leaving)).toMatchObject({ isBot: true });
    expect(state(other).players.size).toBe(2);
    expect([...state(other).log].some((l: string) => l.includes("um bot assumiu"))).toBe(true);
  }, 20_000);

  it("quem cai e não volta a tempo também é substituído por um bot", async () => {
    const { current, other } = await twoPlayersStarted();
    await current.room.leave(false);
    rooms.splice(rooms.indexOf(current.room), 1);

    await waitFor(() => seatOf(other, current)?.connected === false);
    expect(seatOf(other, current).isBot).toBe(false);
    await waitFor(() => state(other).currentPlayerId === other.room.sessionId, 20_000);
    expect(seatOf(other, current).isBot).toBe(true);
  }, 30_000);

  it("sair da sala de espera libera o assento", async () => {
    const a = await createWithName("Ana");
    const b = seat(await client().joinById(a.room.roomId, {}));
    await waitFor(() => state(a).players.size === 2);
    await b.room.leave();
    rooms.splice(rooms.indexOf(b.room), 1);
    await waitFor(() => state(a).players.size === 1);
  });

  it("depois de uma queda, reconecta no mesmo assento e recebe a mão de novo", async () => {
    const { a } = await twoPlayersStarted();
    const hand = lastHand(a);
    const { reconnectionToken, sessionId } = a.room;
    await a.room.leave(false);
    // Essa conexão já caiu: sair dela de novo no `afterEach` nunca terminaria.
    rooms.splice(rooms.indexOf(a.room), 1);
    const back = seat(await client().reconnect(reconnectionToken));
    await waitFor(() => back.hands.length > 0);
    expect(back.room.sessionId).toBe(sessionId);
    expect(lastHand(back)).toEqual(hand);
  });
});
