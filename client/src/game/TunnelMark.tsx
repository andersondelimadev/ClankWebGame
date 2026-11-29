import type { IconName } from "./iconNames";
import { iconUrl } from "./icons";

/** Em unidades do mapa (1200 de lado): grande o bastante para ler sem aproximar. */
const SIZE = 26;
const HEIGHT = SIZE + 4;

/** O que há em um túnel: o desenho e o número sobre uma plaqueta escura, legível no mapa. */
export function TunnelMark({ x, y, icon, amount }: { x: number; y: number; icon: IconName; amount?: number }) {
  const width = amount === undefined ? HEIGHT : SIZE + 24;
  const left = x - width / 2;
  const top = y - HEIGHT / 2 - 4;
  return (
    <g pointerEvents="none">
      <rect x={left} y={top} width={width} height={HEIGHT} rx={HEIGHT / 2} fill="#020617" fillOpacity={0.88} />
      <image href={iconUrl(icon)} x={left + 2} y={top + 2} width={SIZE} height={SIZE} />
      {amount !== undefined && (
        <text x={left + SIZE + 12} y={top + HEIGHT / 2 + 7} textAnchor="middle" fontSize={20} fontWeight="bold" fill="#f8fafc">
          {amount}
        </text>
      )}
    </g>
  );
}
