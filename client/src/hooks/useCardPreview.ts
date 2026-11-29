import { useEffect, useState, type SyntheticEvent } from "react";

export interface HoverInfo {
  cardId: string;
  rect: DOMRect;
  /** A carta apontada: se ela sair da tela, o painel fecha junto. */
  anchor: Element;
}

/** O que as listas de cartas precisam para mostrar os detalhes de uma carta. */
export interface CardPreview {
  openDetails: (cardId: string) => void;
  /** Para `onMouseEnter` e `onFocus`. */
  showHover: (cardId: string) => (e: SyntheticEvent<HTMLElement>) => void;
  hideHover: () => void;
}

/** No toque não existe "passar o mouse": ali a leitura é pelo botão "i". */
const hasMouse = () => window.matchMedia("(hover: hover)").matches;

/** Detalhe em tela cheia (toque) e painel de leitura (mouse e teclado), para qualquer carta. */
export function useCardPreview() {
  const [detailCardId, setDetailCardId] = useState<string | null>(null);
  const [hover, setHover] = useState<HoverInfo | null>(null);
  const hideHover = () => setHover(null);

  const preview: CardPreview = {
    openDetails: (cardId) => {
      hideHover();
      setDetailCardId(cardId);
    },
    showHover: (cardId) => (e) => {
      const anchor = e.currentTarget;
      // Um clique também dá foco; só o foco vindo do teclado abre o painel.
      if (e.type === "focus" ? !anchor.matches(":focus-visible") : !hasMouse()) return;
      setHover({ cardId, anchor, rect: anchor.getBoundingClientRect() });
    },
    hideHover,
  };

  // Clicar, rolar ou apertar Esc fecha. Sem isso o painel sobraria depois de jogar a carta.
  useEffect(() => {
    if (!hover) return;
    const close = () => setHover(null);
    const onKey = (event: KeyboardEvent) => {
      if (["Escape", "Enter", " "].includes(event.key)) close();
    };
    window.addEventListener("pointerdown", close);
    window.addEventListener("keydown", onKey);
    window.addEventListener("wheel", close, { passive: true });
    // Um bot pode comprar a carta apontada: o mouse não "sai" de um elemento que sumiu.
    const gone = new MutationObserver(() => {
      if (!hover.anchor.isConnected) close();
    });
    gone.observe(document.body, { childList: true, subtree: true });
    return () => {
      gone.disconnect();
      window.removeEventListener("pointerdown", close);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("wheel", close);
    };
  }, [hover]);

  return { preview, hover, detailCardId, closeDetails: () => setDetailCardId(null) };
}
