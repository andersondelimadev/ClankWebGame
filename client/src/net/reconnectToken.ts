/**
 * Guarda o token de reconexão da sala atual, em dois lugares:
 * - o da **aba** (`sessionStorage`) sobrevive a recarregar a página e é só dela;
 * - o do **navegador** (`localStorage`) permite voltar depois de fechar a aba sem querer.
 *
 * Com um só lugar, abrir o jogo em outra aba apagava o assento da primeira.
 */
const RECONNECT_KEY = "clank_reconnect";

type Store = Pick<Storage, "getItem" | "setItem" | "removeItem">;

export interface TokenStores {
  tab: () => Store;
  browser: () => Store;
}

/** Armazenamento indisponível (ex: modo privado) só desliga a reconexão automática. */
function safely<Result>(action: () => Result, fallback: Result): Result {
  try {
    return action();
  } catch {
    return fallback;
  }
}

function readFrom(store: () => Store): string | null {
  return safely(() => {
    const raw = store().getItem(RECONNECT_KEY);
    return raw ? ((JSON.parse(raw) as { token?: string }).token ?? null) : null;
  }, null);
}

export function createReconnectTokens({ tab, browser }: TokenStores) {
  return {
    /** Ao abrir a página: o desta aba ou, se ela é nova, o último do navegador. */
    read: () => readFrom(tab) ?? readFrom(browser),
    /** Só o desta aba. */
    own: () => readFrom(tab),
    save(token: string) {
      const raw = JSON.stringify({ token });
      safely(() => tab().setItem(RECONNECT_KEY, raw), undefined);
      safely(() => browser().setItem(RECONNECT_KEY, raw), undefined);
    },
    /**
     * Esquece o token desta aba (saída voluntária ou reconexão recusada). O do navegador só
     * sai se for o mesmo e a saída foi voluntária: uma recusa pode significar que o assento
     * está em uso por outra aba.
     */
    clear({ voluntary }: { voluntary: boolean }) {
      const mine = readFrom(tab);
      safely(() => tab().removeItem(RECONNECT_KEY), undefined);
      if (voluntary && (mine === null || mine === readFrom(browser))) {
        safely(() => browser().removeItem(RECONNECT_KEY), undefined);
      }
    },
  };
}

export const reconnectTokens = createReconnectTokens({ tab: () => sessionStorage, browser: () => localStorage });
