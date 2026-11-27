/**
 * Eventos ao vivo — antes só aparecia no lobby/fim de jogo, não durante a partida.
 * Também precisa aparecer no mobile (estava "hidden md:flex" por engano, escondendo
 * justamente de quem mais joga pelo celular) — só com altura menor pra não tomar
 * espaço demais da tela pequena.
 */
export function EventLog({ log }: {
  log: string[];
}) {
  return (
    <div className="flex max-h-24 flex-col border-t border-slate-800 bg-slate-950/50 p-3 md:max-h-40">
      <h3 className="mb-1.5 text-[10px] font-bold uppercase tracking-widest text-slate-500">Eventos</h3>
      <ul className="flex-1 space-y-1 overflow-y-auto text-[11px] leading-tight text-slate-400">
        {log.length === 0 && <li className="italic text-slate-600">Nenhum evento ainda.</li>}
        {[...log].reverse().slice(0, 20).map((line, i) => (
          <li key={i}>{line}</li>
        ))}
      </ul>
    </div>
  );
}
