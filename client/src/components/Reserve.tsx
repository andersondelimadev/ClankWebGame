import { getCard } from "@clank/engine";
import { cardImageUrl } from "../game/cardImages";
import type { CardPreview } from "../hooks/useCardPreview";
import { InfoButton } from "./InfoButton";
import { Icon } from "./Icon";

/**
 * Reserve
 */
export function Reserve({ remainingByCard, isMyTurn, onAcquire, preview }: {
  remainingByCard: Record<string, number>;
  isMyTurn: boolean;
  onAcquire: (cardId: string) => void;
  preview: CardPreview;
}) {
  return (
    <div>
      <h3 className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-2 px-1">Reserva</h3>
      <div className="grid grid-cols-4 gap-2 sm:grid-cols-3">
        {Object.entries(remainingByCard).map(([cardId, remaining]) => {
          const card = getCard(cardId);
          const isMonster = card.kind === "monster";
          const url = cardImageUrl(cardId);

          const canAct = isMyTurn && remaining > 0;
          return (
            <div
              key={cardId}
              role="button"
              tabIndex={canAct ? 0 : -1}
              aria-disabled={!canAct}
              aria-label={`${isMonster ? "Lutar" : "Comprar"} ${card.nomePt}`}
              onClick={() => canAct && onAcquire(cardId)}
              onKeyDown={(e) => {
                if (canAct && (e.key === "Enter" || e.key === " ")) onAcquire(cardId);
              }}
              onContextMenu={(e) => {
                e.preventDefault();
                preview.openDetails(cardId);
              }}
              onMouseEnter={preview.showHover(cardId)}
              onMouseLeave={preview.hideHover}
              onFocus={preview.showHover(cardId)}
              onBlur={preview.hideHover}
              className={`relative group aspect-[2/3] rounded-lg border border-slate-700 bg-slate-800 overflow-hidden hover:border-amber-400 hover:shadow-[0_0_20px_rgba(251,191,36,0.4)] transition-[border-color,box-shadow,transform] active:scale-95 ${canAct ? "cursor-pointer" : "opacity-40 cursor-default"}`}
            >
              <InfoButton onClick={() => preview.openDetails(cardId)} />
              {url ? (
                 <img src={url} alt={card.nomePt} className="w-full h-full object-contain bg-slate-950" />
              ) : (
                 <div className="w-full h-full flex items-center justify-center p-1 bg-slate-700"><span className="text-[9px] font-bold text-slate-300 leading-tight text-center">{card.nomePt}</span></div>
              )}
              <div className="absolute top-1 left-1 bg-slate-950/80 text-white text-[10px] font-bold px-1.5 py-0.5 rounded shadow-sm border border-slate-700">
                x{remaining}
              </div>
              {!isMonster && (
                <div className="absolute bottom-0 inset-x-0 h-5 flex items-center justify-center bg-slate-900/90 text-[10px] font-bold text-indigo-300 backdrop-blur">
                  <span>{card.skillCost ?? 0}</span>
                  <Icon name="skill" label="Habilidade" className="ml-1 h-3.5 w-3.5" />
                </div>
              )}
              {isMonster && (
                <div className="absolute bottom-0 inset-x-0 h-5 flex items-center justify-center bg-slate-900/90 text-[10px] font-bold text-red-300 backdrop-blur">
                  <span>{card.swordCost ?? 0}</span>
                  <Icon name="swords" label="Espadas" className="ml-1 h-3.5 w-3.5" />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
