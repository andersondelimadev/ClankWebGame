import { motion } from "framer-motion";
import { getCard } from "@clank/engine";
import { cardImageUrl } from "../game/cardImages";
import { Icon } from "./Icon";

/** Modal de detalhes de uma carta — arte grande + nome e descrição em português. */
export function CardDetailModal({ cardId, onClose }: { cardId: string; onClose: () => void }) {
  const card = getCard(cardId);
  const url = cardImageUrl(cardId);
  const isMonster = card.kind === "monster";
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
        className="flex w-full max-w-sm flex-col gap-3 rounded-2xl bg-slate-900 p-4 shadow-2xl ring-1 ring-white/10"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-lg font-bold text-slate-100">{card.nomePt}</p>
            <p className="text-xs uppercase tracking-wide text-slate-500">{card.name}</p>
          </div>
          <button
            onClick={onClose}
            aria-label="Fechar"
            className="shrink-0 rounded-full bg-slate-800 px-2.5 py-1 text-sm text-slate-400 active:bg-slate-700"
          >
            <Icon name="close" className="h-3.5 w-3.5" />
          </button>
        </div>
        {url && (
          <img src={url} alt={card.nomePt} className="mx-auto max-h-72 w-auto rounded-lg ring-1 ring-black/40" />
        )}
        <p className="text-sm leading-relaxed text-slate-300">{card.descriptionPt}</p>
        <p className="text-xs font-semibold text-amber-400">
          {isMonster ? `Custo pra vencer: ${card.swordCost ?? 0} Espadas` : `Custo pra adquirir: ${card.skillCost ?? 0} de Habilidade`}
          {card.points ? ` · ${card.points} pontos no fim de jogo` : ""}
        </p>
      </motion.div>
    </motion.div>
  );
}
