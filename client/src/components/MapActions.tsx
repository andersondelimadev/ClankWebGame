import { motion } from "framer-motion";
import { Icon } from "./Icon";

/**
 * Instrução e ação ficam ABAIXO do mapa: por cima dele, encobriam as salas do topo,
 * justamente a Entrada e o primeiro corredor.
 */
export function MapActions({ teleportCardName, canLeaveDungeon, isMyTurn, onLeaveDungeon }: {
  teleportCardName: string | undefined;
  canLeaveDungeon: boolean;
  isMyTurn: boolean;
  onLeaveDungeon: () => void;
}) {
  return (
    <>
      {(canLeaveDungeon || (teleportCardName)) && (
        <div className="flex shrink-0 flex-wrap items-center justify-center gap-3 border-t border-slate-800 bg-slate-900 px-3 py-2">
          {teleportCardName && (
            <motion.p
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="rounded-xl bg-indigo-950/90 px-4 py-2 text-center text-sm font-semibold text-indigo-200 ring-1 ring-indigo-400/50"
            >
              <Icon name="teleport" className="mr-1.5 h-5 w-5" />
              {teleportCardName}: escolha uma câmara adjacente no mapa pra teleportar.
            </motion.p>
          )}
          {canLeaveDungeon && (
            <button
              onClick={onLeaveDungeon}
              disabled={!isMyTurn}
              className="rounded-xl bg-emerald-600/90 px-4 py-2 text-sm font-bold text-emerald-50 shadow-lg hover:bg-emerald-500 active:scale-95 disabled:opacity-40 transition-all"
            >
              Sair da Masmorra!
            </button>
          )}
        </div>
      )}
    </>
  );
}
