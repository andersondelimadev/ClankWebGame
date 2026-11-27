import { describe, expect, it } from "vitest";
import { createRoomCodeRegistry } from "../src/roomCodes.js";

describe("códigos de sala", () => {
  it("são 4 dígitos, sem repetição e sem zero à esquerda", () => {
    const registry = createRoomCodeRegistry();
    for (let i = 0; i < 500; i++) {
      const code = registry.register(`sala-${i}`);
      expect(code).toMatch(/^[1-9]\d{3}$/);
      expect(new Set(code).size).toBe(4);
    }
  });

  it("nunca se repetem entre salas, mesmo quando o sorteio repete", () => {
    // Os primeiros sorteios são idênticos: o segundo registro precisa tentar de novo.
    let calls = 0;
    const registry = createRoomCodeRegistry(() => (calls++ < 18 ? 0 : 0.5));
    const first = registry.register("a");
    const second = registry.register("b");
    expect(second).not.toBe(first);
    expect(registry.resolve(first)).toBe("a");
    expect(registry.resolve(second)).toBe("b");
  });

  it("resolve ignorando espaços e esquece o código liberado", () => {
    const registry = createRoomCodeRegistry();
    const code = registry.register("a");
    expect(registry.resolve(` ${code} `)).toBe("a");
    registry.release(code);
    expect(registry.resolve(code)).toBeUndefined();
  });
});
