/**
 * Código de sala amigável (4 dígitos, sem repetir, sem zero à esquerda — ex: "4827") em
 * vez do id interno do Colyseus (ex: "5dBQV-Z9T"), pedido pelo usuário por ser mais fácil
 * de ditar/digitar entre amigos. O registro vive em memória: só existe enquanto o
 * processo do servidor está de pé.
 */
import type { Rng } from "@clank/engine";

function randomCode(rng: Rng): string {
  const digits = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"];
  for (let i = digits.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [digits[i], digits[j]] = [digits[j], digits[i]];
  }
  // primeiro dígito não pode ser 0 (senão o código "perderia" um dígito na prática)
  if (digits[0] === "0") {
    const swapIndex = digits.slice(1, 4).findIndex((d) => d !== "0") + 1;
    [digits[0], digits[swapIndex]] = [digits[swapIndex], digits[0]];
  }
  return digits.slice(0, 4).join("");
}

export function createRoomCodeRegistry(rng: Rng = Math.random) {
  const roomIdByCode = new Map<string, string>();
  return {
    /** Reserva um código ainda não usado para a sala. */
    register(roomId: string): string {
      let code: string;
      do {
        code = randomCode(rng);
      } while (roomIdByCode.has(code));
      roomIdByCode.set(code, roomId);
      return code;
    },
    resolve(code: string): string | undefined {
      return roomIdByCode.get(code.trim());
    },
    release(code: string) {
      roomIdByCode.delete(code);
    },
  };
}

/** O registro do processo: compartilhado pelas salas e pela rota HTTP. */
export const roomCodes = createRoomCodeRegistry();
