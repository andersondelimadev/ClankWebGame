import { BLACK_CUBE_COUNT, RAGE_TRACK_CUBES } from "@clank/engine";

export function DragonPanel({ rageTrack, blackCubes, playerClank }: {
  rageTrack: number;
  blackCubes: number;
  playerClank: number;
}) {
  const bagCubeCount = playerClank + blackCubes;

  return (
    <div className="flex flex-col items-center border-b border-slate-800 bg-slate-950 p-4">
      <div className="relative mb-2 h-20 w-20 rounded-full border-4 border-slate-800 bg-slate-900 shadow-inner flex items-center justify-center overflow-hidden">
         {/* Simulação da cabeça do dragão */}
         <span className="text-4xl filter grayscale contrast-125 sepia hover:grayscale-0 transition-all duration-500">🐉</span>
      </div>
      <p className="text-xs uppercase tracking-wider text-slate-400">Fúria do Dragão</p>
      <div className="mt-1 flex items-center gap-2 font-mono text-2xl font-bold text-amber-500">
        {rageTrack}
        <span className="text-sm text-slate-500">
          (sorteia {RAGE_TRACK_CUBES[Math.min(RAGE_TRACK_CUBES.length, Math.max(1, rageTrack)) - 1] ?? 0})
        </span>
      </div>
      <div
        className="mt-1.5 flex items-center gap-1.5 text-xs text-slate-400"
        title={`Cubos no saco agora: ${bagCubeCount} (${playerClank} de jogadores + ${blackCubes}/${BLACK_CUBE_COUNT} pretos restantes)`}
      >
        🎒 <span className="font-mono font-semibold text-slate-300">{bagCubeCount}</span> no saco
        <span className="text-slate-600">({blackCubes}/{BLACK_CUBE_COUNT} pretos)</span>
      </div>
    </div>
  );
}
