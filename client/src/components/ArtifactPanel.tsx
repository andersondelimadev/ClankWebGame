import { artifactImageUrl } from "../game/tokenImages";

/**
 * Artefato da sala atual — pedido de playtest: antes era um botão flutuante
 * pequeno no canto superior esquerdo do mapa, fácil de não notar. Agora fica
 * junto com o resto das ações de carta/sala no painel direito.
 */
export function ArtifactPanel({ value, isMyTurn, atLimit, limit, onTake }: {
  value: number;
  isMyTurn: boolean;
  atLimit: boolean;
  limit: number;
  onTake: () => void;
}) {
  return (
    <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3">
      <h3 className="text-xs font-bold uppercase tracking-widest text-amber-400 mb-2">
        Artefato nesta sala!
      </h3>
      <button
        onClick={onTake}
        disabled={!isMyTurn || atLimit}
        className="flex w-full items-center justify-center gap-2 rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-bold text-slate-950 shadow-lg hover:bg-amber-400 active:scale-95 disabled:opacity-40 transition-all"
      >
        {artifactImageUrl(value) && (
          <img src={artifactImageUrl(value)} alt="" className="h-6 w-6 object-contain drop-shadow" />
        )}
        Pegar Artefato ({value})
      </button>
      {atLimit && (
        <p className="mt-1.5 text-[10px] text-amber-300/80">
          Você já está carregando o máximo de artefatos ({limit}).
        </p>
      )}
    </div>
  );
}
