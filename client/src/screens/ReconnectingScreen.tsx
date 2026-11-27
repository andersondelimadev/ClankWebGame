export function ReconnectingScreen() {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 px-4 text-slate-100">
      <div className="flex flex-col items-center gap-3 text-center">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-slate-700 border-t-amber-400" />
        <p className="text-sm text-slate-400">Reconectando à sala...</p>
      </div>
    </main>
  );
}
