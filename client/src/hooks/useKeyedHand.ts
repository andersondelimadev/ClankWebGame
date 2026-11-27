import { useMemo, useRef } from "react";

export function useKeyedHand(hand: string[]) {
  // Chave estável por carta na mão: usar `${cardId}-${index}` quebra o AnimatePresence
  // quando uma carta no meio da mão é jogada — todo card DEPOIS dela muda de índice e
  // vira "remove+add" em vez de continuar sendo o mesmo card, gerando fantasmas na tela.
  // Aqui cada slot da mão recebe uma chave estável entre renders (casada por cardId,
  // na ordem em que já apareciam), então só a carta realmente jogada sai da lista.
  const handKeysRef = useRef<{ cardId: string; key: string }[]>([]);
  const nextHandKeyRef = useRef(0);
  const keyedHand = useMemo(() => {
    const available = new Map<string, string[]>();
    for (const { cardId, key } of handKeysRef.current) {
      const list = available.get(cardId) ?? [];
      list.push(key);
      available.set(cardId, list);
    }
    const next = hand.map((cardId) => {
      const list = available.get(cardId);
      const key = list && list.length > 0 ? list.shift()! : `hand-${nextHandKeyRef.current++}`;
      return { cardId, key };
    });
    handKeysRef.current = next;
    return next;
  }, [hand]);

  return keyedHand;
}
