import type { GameEvent } from "@clank/engine";
import { describe, expect, it } from "vitest";
import { BOT_SPEEDS, botDelay, isBotSpeed } from "../src/botPace.js";

const attack: GameEvent[] = [{ type: "dragonAttacked", cubes: [] }];

describe("ritmo dos bots", () => {
  it("cada velocidade espera menos que a anterior", () => {
    expect(botDelay("slow", [])!).toBeGreaterThan(botDelay("normal", [])!);
    expect(botDelay("normal", [])!).toBeGreaterThan(botDelay("fast", [])!);
  });

  it("pausado não tem próxima jogada", () => {
    expect(botDelay("paused", [])).toBeNull();
    expect(botDelay("paused", attack)).toBeNull();
  });

  it("depois de um ataque do dragão, espera a cena (2,6 s) acabar mesmo no rápido", () => {
    expect(botDelay("fast", attack)!).toBeGreaterThanOrEqual(2600);
  });

  it("a escala dos testes encurta as jogadas, mas não a cena do dragão", () => {
    expect(botDelay("normal", [], 0.1)).toBe(BOT_SPEEDS.normal * 0.1);
    expect(botDelay("normal", attack, 0.1)!).toBeGreaterThanOrEqual(2600);
  });

  it("só aceita as velocidades que existem", () => {
    expect(Object.keys(BOT_SPEEDS).every(isBotSpeed)).toBe(true);
    for (const junk of [undefined, null, 0, "", "turbo", "constructor", "__proto__", {}, ["fast"]]) {
      expect(isBotSpeed(junk), JSON.stringify(junk)).toBe(false);
    }
  });
});
