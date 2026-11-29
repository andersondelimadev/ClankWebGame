import type { IconName } from "../game/iconNames";
import { iconUrl } from "../game/icons";

/**
 * Um ícone do jogo. Sem `label` é enfeite (o texto ao lado já diz o que é); com `label`,
 * o leitor de tela o anuncia e o mouse mostra o nome. O tamanho padrão acompanha o texto.
 */
export function Icon({ name, label, className = "h-[1.15em] w-[1.15em]" }: {
  name: IconName;
  label?: string;
  className?: string;
}) {
  return (
    <img
      src={iconUrl(name)}
      alt={label ?? ""}
      title={label}
      draggable={false}
      className={`inline-block shrink-0 select-none align-[-0.2em] ${className}`}
    />
  );
}
