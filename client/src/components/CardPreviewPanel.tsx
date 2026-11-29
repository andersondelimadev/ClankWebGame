import { createPortal } from "react-dom";
import { getCard } from "@clank/engine";
import { cardImageUrl } from "../game/cardImages";
import type { HoverInfo } from "../hooks/useCardPreview";
import { previewPosition } from "../lib/previewPosition";
import { CardFacts } from "./CardFacts";

/**
 * Painel de leitura de uma carta, para o mouse e o teclado: a arte grande e, ao lado, o texto
 * em português. Vai direto para o `body` porque as listas de cartas cortam o que passa das
 * bordas, e não recebe cliques. No toque, quem cumpre esse papel é o `CardDetailModal`.
 */
export function CardPreviewPanel({ hover }: { hover: HoverInfo | null }) {
  if (!hover) return null;
  const card = getCard(hover.cardId);
  const url = cardImageUrl(hover.cardId);
  const box = previewPosition(hover.rect, { width: window.innerWidth, height: window.innerHeight });

  return createPortal(
    <div
      data-preview
      className="pointer-events-none fixed z-[70] flex gap-4 overflow-hidden rounded-2xl bg-slate-950/98 p-3 shadow-2xl ring-2 ring-amber-400/50"
      style={box}
    >
      {url && <img src={url} alt="" className="h-full min-w-0 max-w-[52%] shrink-0 rounded-xl object-contain" />}
      <div className="min-w-0 flex-1 self-center">
        <CardFacts card={card} />
      </div>
    </div>,
    document.body,
  );
}
