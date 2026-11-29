import { motion } from "framer-motion";
import { cardImageUrl } from "../game/cardImages";
import type { CardPreview } from "../hooks/useCardPreview";
import { useKeyedHand } from "../hooks/useKeyedHand";
import { cardName } from "../lib/cardName";
import { InfoButton } from "./InfoButton";

/**
 * Cards Hand
 */
export function Hand({ hand, isMyTurn, onPlay, preview }: {
  hand: string[];
  isMyTurn: boolean;
  onPlay: (cardId: string) => void;
  preview: CardPreview;
}) {
  const keyedHand = useKeyedHand(hand);

  return (
    <div
      data-hand
      className="flex min-h-0 min-w-0 flex-1 overflow-x-auto overflow-y-hidden px-3 sm:px-4"
      style={{ scrollbarWidth: "thin" }}
    >
      {/* A folga de cima é para a carta subir no hover sem ser cortada. Faltando largura, as
          caixas encolhem e cada carta cobre parte da anterior; a última fica sempre inteira. */}
      <div className="flex h-full min-w-0 flex-1 items-stretch gap-1 pb-2 pt-3">
         {/*
           Sem AnimatePresence aqui de propósito: descobri ao vivo (playtest 2026-07-28)
           que o exit tracking dela nunca completa nessa combinação de React 19 +
           framer-motion 12 — cartas jogadas ficam "fantasmas" na tela pra sempre
           (visíveis e clicáveis, mesmo com handCount/hand já zerados). Sem exit, a
           carta só some instantaneamente ao ser jogada; a entrada (initial/animate)
           e o hover continuam normais.
         */}
         <>
           {keyedHand.map(({ cardId, key }, i) => {
             const url = cardImageUrl(cardId);
             return (
               <motion.div
                 key={key}
                 role="button"
                 tabIndex={isMyTurn ? 0 : -1}
                 aria-disabled={!isMyTurn}
                 aria-label={`Jogar ${cardName(cardId)}`}
                 initial={{ opacity: 0, y: 40, scale: 0.8 }}
                 animate={{ opacity: 1, y: 0, scale: 1 }}
                 onClick={() => isMyTurn && onPlay(cardId)}
                 onKeyDown={(e) => {
                   if (isMyTurn && (e.key === "Enter" || e.key === " ")) onPlay(cardId);
                 }}
                 onContextMenu={(e) => {
                   e.preventDefault();
                   preview.openDetails(cardId);
                 }}
                 onMouseEnter={preview.showHover(cardId)}
                 onMouseLeave={preview.hideHover}
                 onFocus={preview.showHover(cardId)}
                 onBlur={preview.hideHover}
                 // Sobe só o que cabe na barra: quem amplia é o painel de leitura. Não passa na
                 // frente das vizinhas, senão cobriria a parte visível da próxima.
                 whileHover={{ y: -8 }}
                 whileTap={isMyTurn ? { scale: 0.95 } : undefined}
                 className={`group relative min-w-10 shrink rounded-lg transition-shadow last:shrink-0 ${isMyTurn ? "cursor-pointer" : "opacity-80 cursor-default"}`}
                 style={{
                   zIndex: i,
                 }}
               >
                 <InfoButton onClick={() => preview.openDetails(cardId)} />
                 {url ? (
                    <img src={url} alt={cardName(cardId)} className="h-full w-auto max-w-none rounded-lg shadow-2xl ring-1 ring-black/40 group-hover:ring-2 group-hover:ring-amber-400" />
                 ) : (
                    <div className="aspect-[2/3] h-full bg-slate-700 rounded-lg border-2 border-slate-600 flex flex-col items-center justify-center p-2 text-center group-hover:border-amber-400">
                      <span className="font-bold text-sm text-slate-200">{cardName(cardId)}</span>
                    </div>
                 )}
                 {/* Badge "Jogar" — no touch aparece junto com o botão de info, já que não existe hover de verdade */}
                 <div className="absolute inset-x-0 bottom-2 opacity-0 group-hover:opacity-100 flex justify-center transition-opacity">
                    <span className="bg-amber-500 text-amber-950 font-bold text-xs px-3 py-1 rounded-full shadow-lg">Jogar</span>
                 </div>
               </motion.div>
             );
           })}
         </>
      </div>
    </div>
  );
}
