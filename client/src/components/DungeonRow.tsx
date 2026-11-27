import { motion } from "framer-motion";
import { getCard } from "@clank/engine";
import { cardImageUrl } from "../game/cardImages";
import type { CardPreview } from "../hooks/useCardPreview";
import { useDungeonFlashes } from "../hooks/useDungeonFlashes";
import { InfoButton } from "./InfoButton";

/**
 * Dungeon Row
 */
export function DungeonRow({ slots, isMyTurn, onAcquire, onFight, preview }: {
  slots: string[];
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
                <div key={slotIndex} className="aspect-[2/3] rounded-lg border-2 border-dashed border-slate-700 bg-slate-800/30 flex items-center justify-center">
                  <span className="text-xs font-bold text-slate-600">Vazio</span>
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
                whileHover={{ scale: 1.18, zIndex: 40 }}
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
                  {isMonster ? `${card.swordCost ?? 0} ⚔` : `${card.skillCost ?? 0} ✦`}
                </div>
                <div className="absolute inset-0 bg-slate-950/60 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity backdrop-blur-[2px]">
                  <span className="bg-amber-500 text-amber-950 px-2 py-1 rounded text-xs font-bold">
                    {isMonster ? 'Atacar' : 'Comprar'}
                  </span>
                </div>
                {/* Flash de "comprada"/"derrotado" -- acende quando ESSE slot acabou de
                    trocar de carta. Sem AnimatePresence/exit (mesmo motivo de cima) —
                    o próprio `animate` já desvanece pra opacity 0 antes do estado
                    limpar (800ms), então não perde o efeito visual removendo o exit. */}
                {dungeonFlashes[slotIndex] && (
                  <motion.div
                    initial={{ opacity: 0.95 }}
                    animate={{ opacity: 0 }}
                    transition={{ duration: 0.75 }}
                    className={`pointer-events-none absolute inset-0 z-50 flex items-center justify-center rounded-lg text-center text-xs font-black uppercase leading-tight tracking-wide ${
                      dungeonFlashes[slotIndex] === "bought" ? "bg-amber-400/60 text-amber-950" : "bg-red-500/60 text-red-950"
                    }`}
                  >
                    {dungeonFlashes[slotIndex] === "bought" ? "Comprada!" : "Derrotado!"}
                  </motion.div>
                )}
              </motion.div>
            );
          })}
      </div>
    </div>
  );
}
