/**
 * O marca-passo decide QUANDO o bot joga. O relógio entra por parâmetro: aqui ele é de
 * mentira, e o teste roda uma partida inteira sem esperar nada.
 */
import { GameEngine, type GameEvent } from "@clank/engine";
import { describe, expect, it } from "vitest";
import { botTurn, runBotTurns } from "../src/bot.js";
import { createBotPacer } from "../src/botPacer.js";

function fakeClock() {
  const waiting: { run: () => void; ms: number }[] = [];
  return {
    waiting,
    schedule(run: () => void, ms: number) {
      const task = { run, ms };
      waiting.push(task);
      return () => {
        const index = waiting.indexOf(task);
        if (index !== -1) waiting.splice(index, 1);
      };
    },
    /** Deixa passar a próxima espera; diz se havia alguma. */
    tick() {
      const task = waiting.shift();
      task?.run();
      return task !== undefined;
    },
  };
}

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

const TWO_BOTS = [
  { id: "bot-1", name: "Bot 1" },
  { id: "bot-2", name: "Bot 2" },
];

function setup({ players = TWO_BOTS, seed = 1, delay = (_events: GameEvent[]): number | null => 100 } = {}) {
  const engine = new GameEngine(players, seeded(seed));
  const clock = fakeClock();
  const batches: GameEvent[][] = [];
  let published = engine.state.events.length;
  const pacer = createBotPacer({
    engine,
    isBot: (id) => id.startsWith("bot-"),
    movesFor: (id) => botTurn(engine, id),
    schedule: clock.schedule,
    delay: (events) => delay(events),
    afterMove: () => {
      const events = engine.state.events.slice(published);
      published = engine.state.events.length;
      batches.push(events);
      return events;
    },
  });
  return { engine, clock, pacer, batches };
}

describe("marca-passo dos bots", () => {
  it("não joga nada antes da primeira espera passar", () => {
    const { engine, clock, pacer } = setup();
    pacer.wake();
    expect(clock.waiting).toHaveLength(1);
    expect(engine.state.events).toEqual([]);
  });

  it("faz uma jogada por vez e espera de novo", () => {
    const { clock, pacer, batches } = setup();
    pacer.wake();
    clock.tick();
    expect(batches).toHaveLength(1);
    expect(batches[0].filter((e) => e.type === "cardPlayed")).toHaveLength(1);
    expect(clock.waiting).toHaveLength(1);
  });

  it("acordar de novo não acumula esperas", () => {
    const { clock, pacer } = setup();
    pacer.wake();
    pacer.wake();
    expect(clock.waiting).toHaveLength(1);
  });

  it("não joga no lugar de uma pessoa", () => {
    const { clock, pacer } = setup({ players: [{ id: "ana", name: "Ana" }, TWO_BOTS[0]] });
    pacer.wake();
    expect(clock.waiting).toEqual([]);
  });

  it("para quando a vez chega a uma pessoa", () => {
    const { engine, clock, pacer } = setup({ players: [TWO_BOTS[0], { id: "ana", name: "Ana" }] });
    pacer.wake();
    for (let i = 0; i < 100 && clock.tick(); i++);
    expect(engine.currentPlayer.id).toBe("ana");
    expect(clock.waiting).toEqual([]);
  });

  it("calcula cada espera a partir do que acabou de acontecer", () => {
    const seen: string[] = [];
    const { clock, pacer } = setup({
      delay: (events) => {
        seen.push(events.map((e) => e.type).join());
        return 100;
      },
    });
    pacer.wake();
    clock.tick();
    expect(seen[0]).toBe("");
    expect(seen[1]).toContain("cardPlayed");
  });

  it("pausado não agenda; retomado, volta a agendar com o novo tempo", () => {
    let ms: number | null = 100;
    const { clock, pacer } = setup({ delay: () => ms });
    pacer.wake();
    ms = null;
    pacer.reschedule();
    expect(clock.waiting).toEqual([]);
    ms = 40;
    pacer.reschedule();
    expect(clock.waiting.map((task) => task.ms)).toEqual([40]);
  });

  it("encerrado, não sobra espera nenhuma", () => {
    const { clock, pacer } = setup();
    pacer.wake();
    pacer.stop();
    expect(clock.waiting).toEqual([]);
  });

  it.each([1, 2, 3, 4, 5])("com pausas, a partida %i termina igual à jogada de uma vez", (seed) => {
    const paced = setup({ seed });
    paced.pacer.wake();
    for (let i = 0; i < 5000 && paced.clock.tick(); i++);

    const instant = new GameEngine(TWO_BOTS, seeded(seed));
    for (let round = 0; round < 10 && instant.state.phase === "playing"; round++) runBotTurns(instant, () => true);

    expect(paced.engine.state.phase).toBe("ended");
    expect(paced.engine.state.log).toEqual(instant.state.log);
    expect(paced.engine.state.events).toEqual(instant.state.events);
  });
});
