/**
 * Onde está o servidor do jogo. `VITE_SERVER_URL` (fixada na hora do BUILD) vence; sem
 * ela, em dev o servidor roda separado na porta 2567, e em produção é o mesmo endereço
 * que serviu a página (um processo só) — assim a mesma imagem Docker funciona em
 * qualquer máquina/domínio sem precisar rebuildar.
 */
export const SERVER_URL =
  import.meta.env.VITE_SERVER_URL ??
  (import.meta.env.DEV
    ? "ws://localhost:2567"
    : `${window.location.protocol === "https:" ? "wss" : "ws"}://${window.location.host}`);
/** Mesma origem do servidor, mas em http(s):// em vez de ws(s):// — usado só pra resolver código de sala → roomId real (ver /room-code/:code no server). */
export const SERVER_HTTP_URL = SERVER_URL.replace(/^ws/, "http");
