import { DragonLair, Embers } from "../components/DragonLair";
import { WatchBotsPanel } from "../components/WatchBotsPanel";
import type { WatchOptions } from "../net/snapshot";
import { Icon } from "../components/Icon";
import type { IconName } from "../game/iconNames";

interface HomeScreenProps {
  name: string;
  joinCode: string;
  connecting: boolean;
  error: string | null;
  onNameChange: (v: string) => void;
  onJoinCodeChange: (v: string) => void;
  onCreate: () => void;
  onJoin: () => void;
  onWatch: (options: WatchOptions) => void;
}

const STEPS: { icon: IconName; title: string; text: string }[] = [
  { icon: "pickaxe", title: "Desça", text: "Monte seu baralho e avance pelos túneis." },
  { icon: "artifact", title: "Roube", text: "Pegue um artefato sem fazer muito Clank!" },
  { icon: "escape", title: "Fuja", text: "Saia vivo antes que o dragão acorde." },
];

const FIELD =
  "w-full rounded-xl border border-slate-700 bg-slate-950/70 px-4 py-3 text-base text-slate-100 placeholder:text-slate-400 outline-none focus:border-amber-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-200";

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
    <main className="home-bg relative flex min-h-dvh items-center justify-center px-4 py-[max(1.25rem,env(safe-area-inset-top))] text-slate-100">
      <Embers />

      <div className="relative grid w-full max-w-sm gap-5 md:max-w-4xl md:grid-cols-[1.1fr_1fr] md:items-center md:gap-8">
        <header className="home-rise space-y-3 text-center">
          <DragonLair className="mx-auto w-full max-w-[13rem] sm:max-w-[16rem] md:max-w-md" />
          <h1 className="home-title text-5xl font-black uppercase tracking-tight md:text-6xl">Clank Web</h1>
          <p className="mx-auto max-w-sm text-balance text-base text-slate-300">
            Entre na mina, roube um tesouro e saia vivo. Cada barulho acorda um pouco mais o dragão.
          </p>
          <ol className="hidden grid-cols-3 gap-2 pt-2 md:grid">
            {STEPS.map((step) => (
              <li key={step.title} className="rounded-xl bg-slate-900/60 p-3 ring-1 ring-white/10">
                <Icon name={step.icon} className="mx-auto h-9 w-9" />
                <strong className="block text-sm text-amber-300">{step.title}</strong>
                <span className="block text-xs text-slate-300">{step.text}</span>
              </li>
            ))}
          </ol>
        </header>

        <div className="home-rise space-y-3 [animation-delay:0.1s]">
          <div className="space-y-3 rounded-2xl bg-slate-900/80 p-4 shadow-2xl shadow-orange-950/40 ring-1 ring-amber-400/25 backdrop-blur">
            <label className="block text-sm font-medium text-slate-300">
              Seu nome
              <input
                value={name}
                onChange={(e) => onNameChange(e.target.value)}
                maxLength={20}
                placeholder="Ex: Anderson"
                className={`mt-1 ${FIELD}`}
              />
            </label>

            <button
              type="button"
              onClick={onCreate}
              disabled={connecting}
              className="w-full rounded-xl bg-gradient-to-b from-amber-300 to-amber-500 px-4 py-3.5 text-lg font-bold text-amber-950 shadow-lg shadow-amber-500/25 transition hover:from-amber-200 hover:to-amber-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-100 active:scale-[0.98] disabled:opacity-50"
            >
              Criar sala nova
            </button>

            <div className="flex items-center gap-2 text-xs text-slate-400">
              <div className="h-px flex-1 bg-slate-700" />
              ou entre com um código
              <div className="h-px flex-1 bg-slate-700" />
            </div>

            <form
              className="flex gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                if (!connecting && joinCode.trim()) onJoin();
              }}
            >
              <input
                value={joinCode}
                onChange={(e) => onJoinCodeChange(e.target.value.replace(/\D/g, "").slice(0, 4))}
                aria-label="Código da sala"
                placeholder="Código da sala"
                inputMode="numeric"
                pattern="[0-9]*"
                maxLength={4}
                className={`min-w-0 flex-1 tracking-widest ${FIELD}`}
              />
              <button
                type="submit"
                disabled={connecting || !joinCode.trim()}
                className="shrink-0 rounded-xl bg-slate-700 px-5 py-3 text-base font-semibold text-slate-100 transition hover:bg-slate-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-200 active:scale-[0.98] disabled:opacity-50"
              >
                Entrar
              </button>
            </form>

            <p role="status" className="text-sm text-amber-200 empty:hidden">
              {connecting ? "Abrindo a porta da mina…" : ""}
            </p>
            {error && (
              <p role="alert" className="text-sm text-red-300">
                {error}
              </p>
            )}
          </div>

          <WatchBotsPanel disabled={connecting} onWatch={onWatch} />
        </div>
      </div>
    </main>
  );
}
