/** Guarda o token de reconexão da sala atual — sobrevive a refresh de página/fechar aba sem querer. */
const RECONNECT_KEY = "clank_reconnect";

export function readReconnectToken(): string | null {
  try {
    const raw = localStorage.getItem(RECONNECT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { token?: string };
    return parsed.token ?? null;
  } catch {
    return null;
  }
}

export function saveReconnectToken(token: string) {
  try {
    localStorage.setItem(RECONNECT_KEY, JSON.stringify({ token }));
  } catch {
    // localStorage indisponível (ex: modo privado) — sem-op, só perde a reconexão automática
  }
}

export function clearReconnectToken() {
  try {
    localStorage.removeItem(RECONNECT_KEY);
  } catch {
    // sem-op
  }
}
