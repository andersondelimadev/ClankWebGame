import { motion } from "framer-motion";
import type { PlayerSnapshot } from "../net/snapshot";

const RESOURCE_LABELS: Record<"skill" | "swords" | "boots" | "gold", string> = {
  skill: "Habilidade",
  swords: "Espadas",
  boots: "Botas",
  gold: "Ouro",
};

/**
 * Resources / End Turn
 */
export function TurnControls({ me, watching = false, isMyTurn, handCount, onPlayAll, onEndTurn }: {
  /** O jogador cujos recursos aparecem: quem está vendo ou, para quem assiste, o da vez. */
  me: PlayerSnapshot | undefined;
  /** Só assiste: vê os recursos, sem botões de jogada. */
  watching?: boolean;
  isMyTurn: boolean;
  handCount: number;
  onPlayAll: () => void;
  onEndTurn: () => void;
}) {
  return (
    <>
      {me && (
        <div className="w-full shrink-0 border-t border-slate-800 bg-slate-950/50 p-2 flex flex-row items-center gap-2 sm:gap-3 sm:w-[340px] sm:flex-col sm:items-stretch sm:justify-between sm:border-l sm:border-t-0 sm:p-4">
           <div className="grid min-w-[10rem] flex-1 grid-cols-4 gap-1 sm:gap-2">
             {(["skill", "swords", "boots", "gold"] as const).map((key) => (
               <div key={key} className="flex flex-col items-center justify-center rounded-lg bg-slate-800/80 py-2 border border-slate-700/50 shadow-inner">
                 <motion.span
                   key={me[key]}
                   initial={{ scale: 1.4, color: "#fbbf24" }}
                   animate={{ scale: 1, color: "#fbbf24" }}
                   className="text-xl font-bold"
                 >
                   {me[key]}
                 </motion.span>
                 <span className="text-[8px] uppercase text-slate-400 sm:text-[9px] sm:tracking-wider">{RESOURCE_LABELS[key]}</span>
               </div>
             ))}
           </div>
           {!watching && (
           <div className="flex shrink-0 gap-2 sm:mt-3 sm:flex-col">
             {handCount > 1 && (
               <button
                 onClick={onPlayAll}
                 disabled={!isMyTurn}
                 title="Joga todas as cartas da mão, na ordem"
                 className="rounded-xl bg-slate-700 px-2 py-3 sm:px-3 text-xs font-bold text-slate-200 active:scale-95 disabled:opacity-30 sm:w-full"
               >
                 Jogar Todas
               </button>
             )}
             <button
               onClick={onEndTurn}
               disabled={!isMyTurn || handCount > 0}
               title={handCount > 0 ? "Jogue todas as cartas da mão antes de terminar o turno" : undefined}
               className="flex-1 rounded-xl bg-gradient-to-b from-amber-400 to-amber-600 px-2 py-3 text-xs font-bold text-amber-950 sm:px-4 sm:text-sm shadow-[0_0_15px_rgba(251,191,36,0.3)] hover:shadow-[0_0_25px_rgba(251,191,36,0.5)] hover:from-amber-300 hover:to-amber-500 active:scale-95 disabled:opacity-30 disabled:from-slate-600 disabled:to-slate-700 disabled:text-slate-400 disabled:shadow-none transition-all uppercase sm:w-full sm:tracking-widest"
             >
               Terminar Turno
             </button>
           </div>
           )}
        </div>
      )}
    </>
  );
}
