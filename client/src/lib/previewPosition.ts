/**
 * Onde abrir o painel de leitura de uma carta. Função pura: o painel nunca sai da tela e,
 * sempre que couber, não cobre a carta apontada.
 */
export interface Box {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface Viewport {
  width: number;
  height: number;
}

/** Tamanho que o painel tem quando há espaço de sobra. */
export const PREVIEW_SIZE = { width: 600, height: 440 };
/** Menor altura em que ainda vale abrir acima da carta. */
const MIN_HEIGHT_ABOVE = 260;
const MARGIN = 8;
const GAP = 12;

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), Math.max(min, max));

export function previewPosition(anchor: Box, viewport: Viewport): Box {
  const width = Math.min(PREVIEW_SIZE.width, viewport.width - 2 * MARGIN);
  const height = Math.min(PREVIEW_SIZE.height, viewport.height - 2 * MARGIN);
  const centerX = anchor.left + anchor.width / 2;
  const centerY = anchor.top + anchor.height / 2;
  const fitLeft = (left: number) => clamp(left, MARGIN, viewport.width - MARGIN - width);

  // Cartas da parte de baixo (a mão): acima delas, encolhendo se for preciso.
  const above = anchor.top - GAP - MARGIN;
  if (centerY > viewport.height * 0.65 && above >= MIN_HEIGHT_ABOVE) {
    const fitted = Math.min(height, above);
    return { left: fitLeft(centerX - width / 2), top: anchor.top - GAP - fitted, width, height: fitted };
  }

  // As demais: ao lado, onde houver mais espaço.
  const roomRight = viewport.width - (anchor.left + anchor.width);
  const left = anchor.left >= roomRight ? anchor.left - GAP - width : anchor.left + anchor.width + GAP;
  return {
    left: fitLeft(left),
    top: clamp(centerY - height / 2, MARGIN, viewport.height - MARGIN - height),
    width,
    height,
  };
}
