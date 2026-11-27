import { useState, type MouseEvent } from "react";

export interface HoverInfo {
  cardId: string;
  rect: DOMRect;
}

/** O que as listas de cartas precisam para mostrar os detalhes de uma carta. */
export interface CardPreview {
  openDetails: (cardId: string) => void;
  showHover: (cardId: string) => (e: MouseEvent<HTMLElement>) => void;
  hideHover: () => void;
}

/** Detalhe em tela cheia (toque) e dica ao passar o mouse, para qualquer carta da partida. */
export function useCardPreview() {
  const [detailCardId, setDetailCardId] = useState<string | null>(null);
  const [hover, setHover] = useState<HoverInfo | null>(null);
  const preview: CardPreview = {
    openDetails: setDetailCardId,
    showHover: (cardId) => (e) => setHover({ cardId, rect: e.currentTarget.getBoundingClientRect() }),
    hideHover: () => setHover(null),
  };
  return { preview, hover, detailCardId, closeDetails: () => setDetailCardId(null) };
}
