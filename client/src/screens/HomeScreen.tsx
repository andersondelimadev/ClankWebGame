interface HomeScreenProps {
  name: string;
  joinCode: string;
  connecting: boolean;
  error: string | null;
  onNameChange: (v: string) => void;
  onJoinCodeChange: (v: string) => void;
  onCreate: () => void;
  onJoin: () => void;
  onWatch: () => void;
}

export function HomeScreen({
  name,
  joinCode,
  connecting,
  error,
  onNameChange,
  onJoinCodeChange,
  onCreate,
  onJoin,
  onWatch,
}: HomeScreenProps) {
  return (
    <main className="min-h-dvh flex items-center justify-center bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 px-4 py-[max(1rem,env(safe-area-inset-top))] text-slate-100">
      <div className="w-full max-w-sm space-y-6">
        <header className="text-center space-y-1">
          <h1 className="text-3xl font-bold tracking-tight text-amber-400">Clank Web</h1>
          <p className="text-sm text-slate-400">Fuja da mina com o tesouro antes do dragão acordar.</p>
        </header>

        <div className="space-y-3 rounded-2xl bg-slate-900/70 p-4 shadow-xl ring-1 ring-white/10">
          <label className="block text-sm font-medium text-slate-300">
            Seu nome
            <input
              value={name}
              onChange={(e) => onNameChange(e.target.value)}
              maxLength={20}
              placeholder="Ex: Anderson"
              className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-800 px-4 py-3 text-base text-slate-100 outline-none focus:border-amber-400"
            />
          </label>

          <button
            onClick={onCreate}
            disabled={connecting}
            className="w-full rounded-xl bg-amber-500 px-4 py-3 text-base font-semibold text-slate-950 active:scale-[0.98] disabled:opacity-50"
          >
            Criar sala nova
          </button>

          <button
            onClick={onWatch}
            disabled={connecting}
            className="w-full rounded-xl bg-slate-800 px-4 py-3 text-sm font-semibold text-slate-100 ring-1 ring-slate-700 active:scale-[0.98] disabled:opacity-50"
          >
            👀 Assistir 2 bots jogando
          </button>

          <div className="flex items-center gap-2 text-xs text-slate-500">
            <div className="h-px flex-1 bg-slate-700" />
            ou entre com um código
            <div className="h-px flex-1 bg-slate-700" />
          </div>

          <div className="flex gap-2">
            <input
              value={joinCode}
              onChange={(e) => onJoinCodeChange(e.target.value.replace(/\D/g, "").slice(0, 4))}
              placeholder="Código da sala"
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={4}
              className="min-w-0 flex-1 rounded-xl border border-slate-700 bg-slate-800 px-4 py-3 text-base tracking-widest text-slate-100 outline-none focus:border-amber-400"
            />
            <button
              onClick={onJoin}
              disabled={connecting || !joinCode.trim()}
              className="shrink-0 rounded-xl bg-slate-700 px-4 py-3 text-base font-semibold text-slate-100 active:scale-[0.98] disabled:opacity-50"
            >
              Entrar
            </button>
          </div>

          {error && <p className="text-sm text-red-400">{error}</p>}
        </div>
      </div>
    </main>
  );
}
