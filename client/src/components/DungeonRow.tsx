import { motion } from "framer-motion";
import { getCard, priceOf } from "@clank/engine";
import { cardImageUrl } from "../game/cardImages";
import type { CardPreview } from "../hooks/useCardPreview";
import { useDungeonFlashes } from "../hooks/useDungeonFlashes";
import { InfoButton } from "./InfoButton";
import { LeavingCard } from "./LeavingCard";
import { Icon } from "./Icon";

/**
 * Dungeon Row
 */
export function DungeonRow({ slots, gemDiscount = 0, isMyTurn, onAcquire, onFight, preview }: {
  slots: string[];
  /** Skill a menos no preço das Gemas neste turno. */
  gemDiscount?: number;
  isMyTurn: boolean;
  onAcquire: (slotIndex: number) => void;
  onFight: (slotIndex: number) => void;
  preview: CardPreview;
}) {
  const dungeonFlashes = useDungeonFlashes(slots);

  return (
    <div>
      <h3 className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-2 px-1">Masmorra</h3>
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-2">
        {/* Sem AnimatePresence: mesmo problema da mão (exit nunca completa nesse
            ambiente) — aqui travaria o card antigo visível pra sempre ocupando uma
            célula extra do grid a cada compra/derrota, bagunçando o layout de vez. */}
        {slots.map((cardId, slotIndex) => {
            if (!cardId) {
              return (
                <div key={slotIndex} className="relative aspect-[2/3] rounded-lg border-2 border-dashed border-slate-700 bg-slate-800/30 flex items-center justify-center p-1 text-center">
                  <span className="text-xs font-bold text-slate-500">Nova carta no fim do turno</span>
                  {dungeonFlashes[slotIndex] && <LeavingCard flash={dungeonFlashes[slotIndex]} />}
                </div>
              );
            }
            const card = getCard(cardId);
            const isMonster = card.kind === "monster";
            const url = cardImageUrl(cardId);

            return (
              <motion.div
                key={`${slotIndex}-${cardId}`}
                role="button"
                tabIndex={isMyTurn ? 0 : -1}
                aria-disabled={!isMyTurn}
                aria-label={`${isMonster ? "Atacar" : "Comprar"} ${card.nomePt}`}
                initial={{ opacity: 0, scale: 0.85 }}
                animate={{ opacity: 1, scale: 1 }}
                onClick={() => isMyTurn && (isMonster ? onFight(slotIndex) : onAcquire(slotIndex))}
                onKeyDown={(e) => {
                  if (!isMyTurn || (e.key !== "Enter" && e.key !== " ")) return;
                  if (isMonster) onFight(slotIndex);
                  else onAcquire(slotIndex);
                }}
                onContextMenu={(e) => {
                  e.preventDefault();
                  preview.openDetails(cardId);
                }}
                onMouseEnter={preview.showHover(cardId)}
                onMouseLeave={preview.hideHover}
                onFocus={preview.showHover(cardId)}
                onBlur={preview.hideHover}
                className={`relative group aspect-[2/3] rounded-lg border border-slate-700 bg-slate-800 overflow-hidden hover:border-amber-400 hover:shadow-[0_0_20px_rgba(251,191,36,0.4)] transition-[border-color,box-shadow] active:scale-95 flex flex-col ${isMyTurn ? "cursor-pointer" : "opacity-60 cursor-default"}`}
              >
                <InfoButton onClick={() => preview.openDetails(cardId)} />
                {url ? (
                  <img src={url} alt={card.nomePt} className="w-full min-h-0 flex-1 object-contain bg-slate-950" />
                ) : (
                  <div className="flex-1 flex items-center justify-center p-1">
                    <span className="text-[10px] font-bold text-slate-300 leading-tight text-center">{card.nomePt}</span>
                  </div>
                )}
                <div className={`shrink-0 h-6 flex items-center justify-center font-bold text-xs ${isMonster ? 'bg-red-900/90 text-red-200' : 'bg-indigo-900/90 text-indigo-200'} backdrop-blur w-full border-t border-slate-900/50`}>
                  <span>{priceOf(card, gemDiscount)}</span>
                  <Icon name={isMonster ? "swords" : "skill"} label={isMonster ? "Espadas" : "Habilidade"} className="ml-1 h-4 w-4" />
                </div>
                <div className="absolute inset-x-0 bottom-8 flex justify-center opacity-0 transition-opacity group-hover:opacity-100">
                  <span className="bg-amber-500 text-amber-950 px-2 py-1 rounded text-xs font-bold">
                    {isMonster ? 'Atacar' : 'Comprar'}
                  </span>
                </div>
                {dungeonFlashes[slotIndex] && <LeavingCard flash={dungeonFlashes[slotIndex]} />}
              </motion.div>
            );
          })}
      </div>
    </div>
  );
}
