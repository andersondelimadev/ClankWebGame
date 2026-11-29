/** O endereço de cada ícone, já com o nome que o Vite dá ao arquivo no site publicado. */
import type { IconName } from "./iconNames";

const modules = import.meta.glob<{ default: string }>("../assets/icons/*.png", { eager: true });

export function iconUrl(name: IconName): string {
  return modules[`../assets/icons/${name}.png`].default;
}
