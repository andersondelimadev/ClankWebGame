import type { MarketItemId } from "@clank/engine";
import { backpackImageUrl, crownImageUrl, masterKeyImageUrl } from "../game/tokenImages";
import { Icon } from "./Icon";

/**
 * Market area
 */
export function MarketPanel({ keys, backpacks, crowns, hasKey, hasBackpack, isMyTurn, onBuy }: {
  keys: number;
  backpacks: number;
  crowns: number[];
  hasKey: boolean;
  hasBackpack: boolean;
  isMyTurn: boolean;
  onBuy: (item: MarketItemId) => void;
}) {
  return (
    <div className="rounded-xl border border-amber-600/30 bg-amber-900/10 p-3">
      <h3 className="text-xs font-bold uppercase tracking-widest text-amber-500 mb-3 flex items-center justify-between">
        Mercado
        <span className="flex items-center gap-1">
          7 <Icon name="gold" label="Ouro" className="h-4 w-4" />
        </span>
      </h3>
      <div className="flex gap-2">
        <button
          onClick={() => onBuy("key")}
          disabled={!isMyTurn || keys <= 0 || hasKey}
          className="group flex-1 flex flex-col items-center p-2 rounded-lg bg-slate-800/80 border border-slate-700/50 hover:bg-slate-700 hover:border-amber-500/50 disabled:opacity-40 transition-colors"
        >
          <img src={masterKeyImageUrl} alt="" className="h-8 mb-1 group-hover:scale-110 transition-transform" />
          <span className="text-[10px] font-bold">Chave</span>
        </button>
        <button
          onClick={() => onBuy("backpack")}
          disabled={!isMyTurn || backpacks <= 0 || hasBackpack}
          className="group flex-1 flex flex-col items-center p-2 rounded-lg bg-slate-800/80 border border-slate-700/50 hover:bg-slate-700 hover:border-amber-500/50 disabled:opacity-40 transition-colors"
        >
          <img src={backpackImageUrl} alt="" className="h-8 mb-1 group-hover:scale-110 transition-transform" />
          <span className="text-[10px] font-bold">Mochila</span>
        </button>
        <button
          onClick={() => onBuy("crown")}
          disabled={!isMyTurn || crowns.length === 0}
          className="group flex-1 flex flex-col items-center p-2 rounded-lg bg-slate-800/80 border border-slate-700/50 hover:bg-slate-700 hover:border-amber-500/50 disabled:opacity-40 transition-colors"
        >
          {crowns[0] !== undefined && (
            <img src={crownImageUrl(crowns[0])} alt="" className="h-8 mb-1 group-hover:scale-110 transition-transform" />
          )}
          <span className="text-[10px] font-bold">Coroa</span>
        </button>
      </div>
    </div>
  );
}
