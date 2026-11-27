import { useEffect, useRef, useState } from "react";
import { getCard } from "@clank/engine";

const FLASH_MS = 900;

/** O que saiu de um espaço da Masmorra, e como. */
export interface DungeonFlash {
  outcome: "bought" | "defeated";
  /** A carta que SAIU: é sobre ela que o selo aparece, não sobre a que entrou. */
  cardId: string;
}

/** Compara a fileira anterior com a atual: cada espaço que mudou ganha um destaque rápido. */
export function useDungeonFlashes(slots: string[]) {
  const prevSlotsRef = useRef<string[]>([]);
  const [flashes, setFlashes] = useState<Record<number, DungeonFlash>>({});
  useEffect(() => {
    const prev = prevSlotsRef.current;
    const next: Record<number, DungeonFlash> = {};
    slots.forEach((cardId, i) => {
      const gone = prev[i];
      if (gone && cardId !== gone) {
        try {
          next[i] = { outcome: getCard(gone).kind === "monster" ? "defeated" : "bought", cardId: gone };
        } catch {
          // Carta desconhecida: sem destaque neste espaço.
        }
      }
    });
    prevSlotsRef.current = slots;
    if (Object.keys(next).length === 0) return;
    setFlashes(next);
    const timer = setTimeout(() => setFlashes({}), FLASH_MS);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slots.join(",")]);

  return flashes;
}
