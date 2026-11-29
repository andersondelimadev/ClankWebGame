/** Ler as cartas: o painel nunca sai da tela, a mão aparece inteira e o som se desliga. */
import { expect, test, type Locator, type Page } from "@playwright/test";
import { Player } from "../support/player";

const panel = (page: Page) => page.locator("[data-preview]");

async function fitsOnScreen(page: Page, element: Locator) {
  const box = (await element.boundingBox())!;
  const screen = page.viewportSize()!;
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.y).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(screen.width + 1);
  expect(box.y + box.height).toBeLessThanOrEqual(screen.height + 1);
}

/** Toda carta da mão dentro da área dela, de cima a baixo, e a última inteira. */
async function handFitsItsArea(page: Page) {
  const hand = page.locator("[data-hand]");
  const area = (await hand.boundingBox())!;
  const arts = hand.locator("[role=button] > img");
  await expect(arts).toHaveCount(5);
  await expect.poll(async () => hand.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(0);
  for (const art of await arts.all()) {
    // A entrada da carta é animada: espera ela assentar.
    await expect.poll(async () => (await art.boundingBox())!.y + (await art.boundingBox())!.height).toBeLessThanOrEqual(area.y + area.height + 1);
    await expect.poll(async () => (await art.boundingBox())!.y).toBeGreaterThanOrEqual(area.y - 1);
  }
  const last = (await arts.last().boundingBox())!;
  expect(last.x + last.width).toBeLessThanOrEqual(area.x + area.width + 1);
}

for (const screen of [
  { width: 1712, height: 1290 },
  { width: 1280, height: 720 },
  { width: 1366, height: 650 },
]) {
  test(`em ${screen.width}x${screen.height}, toda carta abre um painel inteiro e a mão aparece toda`, async ({ page }) => {
    await page.setViewportSize(screen);
    const ana = new Player(page);
    await ana.createRoom("Ana");
    await ana.addBot();
    await ana.ready();
    await ana.start();
    await ana.waitForMyTurn();

    await handFitsItsArea(page);

    const cards = await page.getByRole("button", { name: /^(Jogar (?!Todas$)|Comprar |Atacar |Lutar )/ }).all();
    expect(cards.length).toBeGreaterThan(10);
    for (const card of cards) {
      // No meio da carta: as bordas podem estar sob a vizinha.
      await card.hover();
      await expect(panel(page)).toBeVisible();
      await fitsOnScreen(page, panel(page));
    }
    await page.keyboard.press("Escape");
    await expect(panel(page)).toHaveCount(0);

    // Sem Artefato não há como sair, então o botão nem aparece.
    await expect(page.getByRole("button", { name: "Sair da Masmorra!" })).toHaveCount(0);
    expect(ana.errors).toEqual([]);
  });
}

test("jogar a carta apontada fecha o painel", async ({ page }) => {
  const ana = new Player(page);
  await ana.createRoom("Ana");
  await ana.addBot();
  await ana.ready();
  await ana.start();
  await ana.waitForMyTurn();

  const card = ana.handCards.last();
  await card.hover();
  await expect(panel(page)).toBeVisible();
  await card.click();
  await expect(panel(page)).toHaveCount(0);
});

test("@celular o volume escolhido é lembrado, e a tela não ganha rolagem lateral", async ({ page }) => {
  const ana = new Player(page);
  await page.goto("/");
  await page.getByRole("button", { name: "Som: normal" }).click();
  await page.getByRole("button", { name: "Som: baixo" }).click();
  await page.reload();
  await expect(page.getByRole("button", { name: "Som: desligado" })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
  expect(ana.errors).toEqual([]);
});

test("abrir o jogo em outra aba não tira o lugar da primeira", async ({ page, context }) => {
  const ana = new Player(page);
  const code = await ana.createRoom("Ana");

  const other = await context.newPage();
  await other.goto("/");
  await expect(other.getByRole("button", { name: "Criar sala nova" })).toBeVisible();

  await page.reload();
  await expect(page.getByRole("button", { name: new RegExp(`^${code} `) })).toBeVisible();
});
