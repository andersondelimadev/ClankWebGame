import { motion } from "framer-motion";
import { getCard } from "@clank/engine";
import { cardImageUrl } from "../game/cardImages";
import { CardFacts } from "./CardFacts";
import { Icon } from "./Icon";

/** Modal de detalhes de uma carta — arte grande + nome e descrição em português. */
export function CardDetailModal({ cardId, onClose }: { cardId: string; onClose: () => void }) {
  const card = getCard(cardId);
  const url = cardImageUrl(cardId);
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      onClick={onClose}
      className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/85 px-4"
    >
      <motion.div
        initial={{ scale: 0.92, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[92dvh] w-full max-w-sm flex-col gap-3 overflow-y-auto rounded-2xl bg-slate-900 p-4 shadow-2xl ring-1 ring-white/10"
      >
        <button
          onClick={onClose}
          aria-label="Fechar"
          className="self-end rounded-full bg-slate-800 p-2.5 active:bg-slate-700"
        >
          <Icon name="close" className="h-4 w-4" />
        </button>
        {url && (
          <img src={url} alt={card.nomePt} className="mx-auto max-h-[50dvh] w-auto rounded-lg ring-1 ring-black/40" />
        )}
        <CardFacts card={card} />
      </motion.div>
    </motion.div>
  );
}
