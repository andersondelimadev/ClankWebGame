import { createPortal } from "react-dom";
import { getCard } from "@clank/engine";
import type { HoverInfo } from "../hooks/useCardPreview";

/**
 * Tooltip de hover (mouse) com nome, custo e descrição em português — renderizado via
 * portal direto em `document.body` de propósito: os cards ficam dentro de containers
 * com `overflow-x-auto`/`overflow-y-auto` (mão, Masmorra, Reserva), e um tooltip
 * absolutamente posicionado DENTRO desses containers seria cortado pelo overflow
 * mesmo com z-index alto. Só existe em telas com mouse de verdade (desktop) — em
 * touch não há `onMouseEnter` de verdade, por isso o botão "ⓘ"/modal continua sendo o
 * caminho principal pra ler a carta no celular.
 */
export function HoverCardTooltip({ hover }: { hover: HoverInfo | null }) {
  if (!hover) return null;
  const card = getCard(hover.cardId);
  const isMonster = card.kind === "monster";
  const top = Math.max(8, hover.rect.top - 8);
  const left = Math.min(Math.max(140, hover.rect.left + hover.rect.width / 2), window.innerWidth - 140);

  return createPortal(
    <div
      className="pointer-events-none fixed z-[70] w-64 -translate-x-1/2 -translate-y-full rounded-xl bg-slate-950/95 p-3 text-left shadow-2xl ring-1 ring-amber-400/30"
      style={{ top, left }}
    >
      <p className="text-sm font-bold text-slate-100">{card.nomePt}</p>
      <p className="text-xs font-semibold text-amber-400">
        {isMonster ? `${card.swordCost ?? 0} Espadas pra vencer` : `${card.skillCost ?? 0} de Habilidade pra adquirir`}
        {card.points ? ` · ${card.points} pts` : ""}
      </p>
      <p className="mt-1 text-xs leading-relaxed text-slate-300">{card.descriptionPt}</p>
    </div>,
    document.body,
  );
}
