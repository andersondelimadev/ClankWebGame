import { motion } from "framer-motion";
import { cardImageUrl } from "../game/cardImages";
import type { DungeonFlash } from "../hooks/useDungeonFlashes";

const OUTCOMES = {
  bought: { label: "Comprada!", tag: "bg-amber-400 text-amber-950", leave: { y: -28, scale: 1.06, rotate: 0 } },
  defeated: { label: "Derrotado!", tag: "bg-red-500 text-red-50", leave: { y: 10, scale: 0.82, rotate: -8 } },
};

/**
 * A carta que acabou de sair da Masmorra, por cima da que entrou: sobe se foi comprada,
 * tomba se foi derrotada, e revela a nova. Sem `exit`: o próprio `animate` termina
 * invisível antes de o destaque ser removido.
 */
export function LeavingCard({ flash }: { flash: DungeonFlash }) {
  const { label, tag, leave } = OUTCOMES[flash.outcome];
  const url = cardImageUrl(flash.cardId);
  return (
    <motion.div
      aria-hidden="true"
      data-effect="leaving-card"
      data-card={flash.cardId}
      initial={{ opacity: 1, y: 0, scale: 1, rotate: 0 }}
      animate={{ opacity: 0, ...leave }}
      transition={{ duration: 0.85, ease: "easeIn" }}
      className="pointer-events-none absolute inset-0 z-50 flex items-center justify-center rounded-lg bg-slate-950"
    >
      {url && <img src={url} alt="" className="absolute inset-0 h-full w-full object-contain" />}
      <span className={`relative rounded px-2 py-1 text-xs font-black uppercase tracking-wide shadow-lg ${tag}`}>{label}</span>
    </motion.div>
  );
}
