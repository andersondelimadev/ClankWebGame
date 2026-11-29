import { describe, expect, it } from "vitest";
import { Lobby, MAX_PLAYERS } from "../src/lobby.js";
import { ClankRoomState, PLAYER_COLORS } from "../src/schema.js";

function setup() {
  const state = new ClankRoomState();
  return { state, lobby: new Lobby(state) };
}

describe("sala de espera", () => {
  it("senta quem chega com nome e cor próprios", () => {
    const { state, lobby } = setup();
    lobby.join("a");
    lobby.join("b");
    expect(state.players.get("b")!.name).toBe("Jogador 2");
    expect(state.players.get("a")!.color).not.toBe(state.players.get("b")!.color);
  });

  it("apara o nome, limita a 20 letras e ignora nome vazio", () => {
    const { state, lobby } = setup();
    lobby.join("a");
    lobby.setName("a", "  " + "x".repeat(30));
    lobby.setName("a", "   ");
    expect(state.players.get("a")!.name).toBe("x".repeat(20));
  });

  it("só aceita cor da paleta, e só antes de a partida começar", () => {
    const { state, lobby } = setup();
    lobby.join("a");
    lobby.setColor("a", "#000000");
    expect(state.players.get("a")!.color).toBe(PLAYER_COLORS[0]);
    state.phase = "playing";
    lobby.setColor("a", PLAYER_COLORS[3]);
    expect(state.players.get("a")!.color).toBe(PLAYER_COLORS[0]);
  });

  it(`adiciona bots prontos até o limite de ${MAX_PLAYERS} assentos e permite removê-los`, () => {
    const { state, lobby } = setup();
    lobby.join("a");
    for (let i = 0; i < 6; i++) lobby.addBot();
    expect(state.players.size).toBe(MAX_PLAYERS);
    expect(state.players.get("bot-1")).toMatchObject({ name: "Bot 1", isBot: true, ready: true });
    lobby.removeBot("a");
    lobby.removeBot("bot-1");
    expect([...state.players.keys()]).toEqual(["a", "bot-2", "bot-3"]);
  });

  it("quem escolhe assistir levanta da mesa; bots não, e só antes de começar", () => {
    const { state, lobby } = setup();
    lobby.join("a");
    lobby.join("b");
    lobby.addBot();
    lobby.spectate("a");
    lobby.spectate("bot-1");
    state.phase = "playing";
    lobby.spectate("b");
    expect([...state.players.keys()]).toEqual(["b", "bot-1"]);
  });

  it("quando um bot assume um lugar, os outros bots não mudam de jeito", () => {
    const { state, lobby } = setup();
    lobby.join("a");
    lobby.addBot();
    lobby.addBot();
    const styles = () => ["bot-1", "bot-2"].map((id) => state.players.get(id)!.botStyle);
    const before = styles();
    state.phase = "playing";
    lobby.vacate("a");
    expect(styles()).toEqual(before);
    // No nível misto, quem chega continua a alternância: o terceiro bot repete o primeiro.
    expect(state.players.get("a")!.botStyle).toBe(before[0]);
  });

  it("em partida, o lugar de quem abandona passa a um bot, com o mesmo assento e cor", () => {
    const { state, lobby } = setup();
    lobby.join("a");
    lobby.setName("a", "Ana");
    const { color } = state.players.get("a")!;
    state.players.get("a")!.connected = false;
    state.phase = "playing";
    lobby.vacate("a");
    lobby.vacate("a");
    expect(state.players.get("a")).toMatchObject({ name: "Ana (bot)", isBot: true, connected: true, color });
    expect([...state.log].filter((line) => line.includes("um bot assumiu"))).toHaveLength(1);
  });

  it("na sala de espera o assento é liberado; depois do fim ele fica para o placar", () => {
    const { state, lobby } = setup();
    lobby.join("a");
    lobby.join("b");
    lobby.vacate("a");
    state.phase = "ended";
    lobby.vacate("b");
    expect([...state.players.keys()]).toEqual(["b"]);
    expect(state.players.get("b")!.isBot).toBe(false);
  });

  it("o nível vale para os bots da mesa; misto alterna os dois jeitos", () => {
    const { state, lobby } = setup();
    lobby.addBot();
    lobby.addBot();
    lobby.addBot();
    const styles = () => [...state.players.values()].map((p) => p.botStyle);
    expect(state.botLevel).toBe("mixed");
    expect(styles()).toEqual(["cautious", "bold", "cautious"]);
    lobby.setBotLevel("bold");
    expect(styles()).toEqual(["bold", "bold", "bold"]);
    for (const junk of [undefined, null, 1, "", "turbo", "constructor", {}]) lobby.setBotLevel(junk);
    expect(state.botLevel).toBe("bold");
    state.phase = "playing";
    lobby.setBotLevel("cautious");
    expect(state.botLevel).toBe("bold");
  });

  it.each([
    [{ botCount: 3, level: "bold" }, 3, "bold"],
    [{ botCount: 4 }, 4, "mixed"],
    [undefined, 2, "mixed"],
    [{ botCount: 99, level: "turbo" }, 2, "mixed"],
    [{ botCount: "4", level: 7 }, 2, "mixed"],
    [{ botCount: 1 }, 2, "mixed"],
    [{ botCount: 2.5 }, 2, "mixed"],
    ["banana", 2, "mixed"],
  ])("mesa para assistir com %j", (options, count, level) => {
    const { state, lobby } = setup();
    lobby.join("curioso");
    lobby.prepareWatching("curioso", options);
    expect([...state.players.values()].filter((p) => p.isBot)).toHaveLength(count);
    expect(state.players.size).toBe(count);
    expect(state.botLevel).toBe(level);
  });

  it("assistir não passa do limite de assentos de quem já está sentado", () => {
    const { state, lobby } = setup();
    for (const id of ["curioso", "b", "c"]) lobby.join(id);
    lobby.prepareWatching("curioso", { botCount: 4 });
    expect(state.players.size).toBe(MAX_PLAYERS);
  });

  it("lista apenas quem está conectado", () => {
    const { state, lobby } = setup();
    lobby.join("a");
    lobby.join("b");
    lobby.toggleReady("a");
    state.players.get("b")!.connected = false;
    expect(lobby.connectedPlayers()).toEqual([{ id: "a", name: "Jogador 1", ready: true }]);
  });
});
