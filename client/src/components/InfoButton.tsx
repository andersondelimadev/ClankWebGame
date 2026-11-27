/**
 * Botão "ⓘ" sobreposto no canto de uma carta — abre `CardDetailModal` com o nome e a
 * descrição em português (`descriptionPt`, ver engine/src/cards.ts). Existe porque a
 * arte real das cartas (foto do card físico) só tem o texto em inglês, e nos tamanhos
 * usados no hand/Dungeon Row/Reserva o texto impresso fica pequeno/cortado demais pra
 * ler — isso dá uma forma de ler a descrição de qualquer tamanho de tela, sem depender
 * de hover (que não existe em touch).
 */
export function InfoButton({ onClick }: { onClick: (e: React.MouseEvent) => void }) {
  return (
    <button
      onClick={(e) => {
        e.stopPropagation();
        onClick(e);
      }}
      aria-label="Ver detalhes da carta"
      className="absolute right-0.5 top-0.5 z-10 flex h-7 w-7 items-center justify-center rounded-full bg-slate-950/80 text-xs font-bold text-amber-300 ring-1 ring-amber-400/40 active:scale-90 sm:right-1 sm:top-1 sm:h-5 sm:w-5 sm:text-[11px]"
    >
      i
    </button>
  );
}
