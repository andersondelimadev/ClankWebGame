import { expect, test } from "@playwright/test";
import { Player } from "../support/player";

test("recarregar a página volta para o mesmo assento, com a mesma mão", async ({ page }) => {
  const ana = new Player(page);
  await ana.createRoom("Ana");
  await ana.addBot();
  await ana.ready();
  await ana.start();
  await expect(ana.handCards).toHaveCount(5);
  const hand = await ana.cardNames();

  await page.reload();

  await expect(ana.myTurnBanner).toBeVisible();
  await expect.poll(() => ana.cardNames()).toEqual(hand);
  expect(ana.errors).toEqual([]);
});

test("@celular dá para jogar um turno sem rolar a tela para os lados", async ({ page }) => {
  const ana = new Player(page);
  await ana.createRoom("Ana");
  await ana.addBot();
  await ana.ready();
  await ana.start();

  const overflow = () => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(await overflow()).toBeLessThanOrEqual(0);

  await ana.playWholeHand();
  await ana.endTurn();
  await expect(ana.handCards).toHaveCount(5);
  expect(await overflow()).toBeLessThanOrEqual(0);
  expect(ana.errors).toEqual([]);
});
