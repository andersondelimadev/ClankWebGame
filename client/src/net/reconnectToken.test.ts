import { describe, expect, it } from "vitest";
import { createReconnectTokens } from "./reconnectToken";

function memory() {
  const data = new Map<string, string>();
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
    removeItem: (key: string) => void data.delete(key),
  };
}

/** Um navegador com um armazenamento comum e um por aba. */
function browserWith() {
  const shared = memory();
  return () => {
    const own = memory();
    return createReconnectTokens({ tab: () => own, browser: () => shared });
  };
}

describe("token de reconexão", () => {
  it("outra aba, recusada pelo servidor, não apaga o assento da primeira", () => {
    const openTab = browserWith();
    const first = openTab();
    first.save("sala-1");
    const second = openTab();
    expect(second.read()).toBe("sala-1");
    second.clear({ voluntary: false });
    expect(first.read()).toBe("sala-1");
    expect(openTab().read()).toBe("sala-1");
  });

  it("cada aba volta para a própria sala, mesmo que outra tenha entrado em outra", () => {
    const openTab = browserWith();
    const first = openTab();
    const second = openTab();
    first.save("sala-1");
    second.save("sala-2");
    expect(first.read()).toBe("sala-1");
    expect(second.read()).toBe("sala-2");
  });

  it("sair por vontade própria esquece a sala, sem mexer na de outra aba", () => {
    const openTab = browserWith();
    const first = openTab();
    const second = openTab();
    first.save("sala-1");
    second.save("sala-2");
    first.clear({ voluntary: true });
    expect(first.read()).toBe("sala-2");
    second.clear({ voluntary: true });
    expect(openTab().read()).toBeNull();
  });
});
