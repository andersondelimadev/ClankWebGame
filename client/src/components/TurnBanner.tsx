import { motion } from "framer-motion";
import type { PlayerSnapshot } from "../net/snapshot";
import { Avatar } from "./Avatar";

/**
 * Banner de turno — bem visível quem está jogando agora, pedido explícito de playtest.
 * Sem AnimatePresence/mode="wait": nesse ambiente o exit nunca completa, e com
 * mode="wait" isso travaria o banner ANTIGO pra sempre (a troca de jogador nunca
 * apareceria, já que o "wait" espera o exit terminar antes de montar o próximo).
 */
export function TurnBanner({ isMyTurn, currentPlayerId, currentPlayer, turnNumber }: {
  /** Fica no HTML para os testes de navegador saberem que a vez de fato passou. */
  turnNumber: number;
  isMyTurn: boolean;
  currentPlayerId: string;
  currentPlayer: PlayerSnapshot | undefined;
}) {
  return (
    <motion.div
      key={currentPlayerId}
      data-turn={turnNumber}
      initial={{ opacity: 0, y: -16 }}
      animate={{ opacity: 1, y: 0 }}
      className="pointer-events-none absolute inset-x-0 top-0 z-30 flex justify-center pt-2"
    >
      {isMyTurn ? (
        <span className="turn-pulse rounded-full bg-amber-500 px-5 py-1.5 text-sm font-black uppercase tracking-widest text-amber-950 shadow-[0_0_20px_rgba(251,191,36,0.5)]">
          Sua vez!
        </span>
      ) : (
        <span
          className="flex items-center gap-2 rounded-full bg-slate-900/90 px-4 py-1.5 text-sm font-bold text-slate-100 shadow-lg ring-1 ring-white/10 backdrop-blur"
          style={{ boxShadow: currentPlayer ? `0 0 16px ${currentPlayer.color}55` : undefined }}
        >
          {currentPlayer && <Avatar name={currentPlayer.name} color={currentPlayer.color} />}
          Vez de {currentPlayer?.name ?? "?"}
        </span>
      )}
    </motion.div>
  );
}
