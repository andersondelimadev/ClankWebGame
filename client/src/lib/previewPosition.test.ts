import { describe, expect, it } from "vitest";
import { previewPosition, type Box, type Viewport } from "./previewPosition";

const SCREENS: Viewport[] = [
  { width: 1856, height: 1290 },
  { width: 1280, height: 720 },
  { width: 1366, height: 650 },
  { width: 800, height: 600 },
  { width: 375, height: 812 },
];

const inside = (box: Box, screen: Viewport) =>
  box.left >= 0 && box.top >= 0 && box.left + box.width <= screen.width && box.top + box.height <= screen.height;

const overlaps = (a: Box, b: Box) =>
  a.left < b.left + b.width && b.left < a.left + a.width && a.top < b.top + b.height && b.top < a.top + a.height;

describe("posição do painel de leitura", () => {
  it("fica dentro da tela para uma carta em qualquer lugar", () => {
    for (const screen of SCREENS) {
      for (let x = 0; x <= screen.width - 80; x += 97) {
        for (let y = 0; y <= screen.height - 120; y += 61) {
          const box = previewPosition({ left: x, top: y, width: 80, height: 120 }, screen);
          expect(inside(box, screen), `${screen.width}x${screen.height} em ${x},${y}`).toBe(true);
        }
      }
    }
  });

  it("carta do topo, à direita: abre à esquerda dela, sem cobri-la", () => {
    const card = { left: 1560, top: 4, width: 140, height: 220 };
    const box = previewPosition(card, { width: 1856, height: 1290 });
    expect(box.left + box.width).toBeLessThanOrEqual(card.left);
    expect(box.top).toBeGreaterThanOrEqual(0);
  });

  it("carta da mão: abre acima dela, sem cobri-la", () => {
    const card = { left: 400, top: 520, width: 130, height: 190 };
    const box = previewPosition(card, { width: 1280, height: 720 });
    expect(box.top + box.height).toBeLessThanOrEqual(card.top);
    expect(overlaps(box, card)).toBe(false);
  });
});
