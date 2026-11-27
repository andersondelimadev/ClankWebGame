/** Avatar sem arte oficial: círculo colorido com a inicial do nome. */
export function Avatar({ name, color, size = "sm" }: { name: string; color: string; size?: "sm" | "md" }) {
  const initial = name.trim().charAt(0).toUpperCase() || "?";
  const dims = size === "md" ? "h-8 w-8 text-sm" : "h-5 w-5 text-[10px]";
  return (
    <span
      className={`flex ${dims} shrink-0 items-center justify-center rounded-full font-bold text-slate-950`}
      style={{ backgroundColor: color }}
    >
      {initial}
    </span>
  );
}
