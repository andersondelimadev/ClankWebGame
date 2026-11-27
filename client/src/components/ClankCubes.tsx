/**
 * Cubos de Clank! do jogador, coloridos com a cor dele — pedido de playtest ("cubos
 * coloridos" pra visualizar o que cada jogador tem no saco do dragão). Limita a
 * exibição pra não estourar o layout com muitos cubos (ex: alguém com Clank alto).
 */
const MAX_VISIBLE_CLANK_CUBES = 10;
export function ClankCubes({ count, color }: { count: number; color: string }) {
  const visible = Math.min(count, MAX_VISIBLE_CLANK_CUBES);
  const overflow = count - visible;
  return (
    <div className="flex flex-wrap items-center gap-[2px]" title={`Clank!: ${count}`}>
      {Array.from({ length: visible }, (_, i) => (
        <span key={i} className="h-2.5 w-2.5 rounded-sm ring-1 ring-black/30" style={{ backgroundColor: color }} />
      ))}
      {overflow > 0 && <span className="text-[10px] font-bold text-slate-400">+{overflow}</span>}
    </div>
  );
}
