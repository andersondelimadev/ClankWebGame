import { useEffect, useRef, useState } from "react";
import { getCard } from "@clank/engine";

export function useDungeonFlashes(slots: string[]) {
  // Flash de "comprado"/"derrotado" na Masmorra: compara o snapshot anterior dos slots
  // com o atual — qualquer slot cujo cardId mudou teve sua carta anterior comprada
  // (se não era monstro) ou derrotada (se era), então acende um flash rápido nele.
  const prevSlotsRef = useRef<string[]>([]);
  const [dungeonFlashes, setDungeonFlashes] = useState<Record<number, "bought" | "defeated">>({});
  useEffect(() => {
    const prev = prevSlotsRef.current;
    const curr = slots;
    const next: Record<number, "bought" | "defeated"> = {};
    curr.forEach((cardId, i) => {
      const prevId = prev[i];
      if (prevId && cardId !== prevId) {
        try {
          next[i] = getCard(prevId).kind === "monster" ? "defeated" : "bought";
        } catch {
          // carta antiga desconhecida -- ignora o flash pra esse slot
        }
      }
    });
    prevSlotsRef.current = curr;
    if (Object.keys(next).length === 0) return;
    setDungeonFlashes(next);
    const timer = setTimeout(() => setDungeonFlashes({}), 800);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slots.join(",")]);

  return dungeonFlashes;
}
