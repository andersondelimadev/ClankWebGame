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

test("@celular os nomes dos recursos não se sobrepõem", async ({ page }) => {
  const ana = new Player(page);
  await ana.createRoom("Ana");
  await ana.ready();
  await ana.start();

  // Mede o próprio texto: a caixa que o contém pode ser menor do que ele.
  const edges = await page.evaluate(() =>
    ["Habilidade", "Espadas", "Botas", "Ouro"].map((label) => {
      const span = [...document.querySelectorAll("span")].find((s) => s.textContent === label)!;
      const range = document.createRange();
      range.selectNodeContents(span);
      const box = range.getBoundingClientRect();
      return { left: box.left, right: box.right };
    }),
  );
  for (let i = 1; i < edges.length; i++) expect(edges[i].left).toBeGreaterThanOrEqual(edges[i - 1].right);
});

test("@celular as ações do oponente aparecem sem precisar rolar a tela", async ({ page, viewport }) => {
  test.skip((viewport?.width ?? 0) >= 768, "em tela larga os painéis estão sempre à vista");
  const ana = new Player(page);
  await ana.createRoom("Ana");
  await ana.addBot();
  await ana.ready();
  await ana.start();
  await ana.playWholeHand();
  await ana.endTurnButton.scrollIntoViewIfNeeded();

  const news = page.locator("[data-effect=ticker]").getByText("Bot 1:");
  await ana.endTurn(() => news.isVisible());

  await expect(news).toBeInViewport();
});
