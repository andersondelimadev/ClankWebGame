/** Assistir aos bots: cada jogada aparece na tela e quem assiste controla o ritmo. */
import { expect, test, type Page } from "@playwright/test";
import { Player } from "../support/player";

const feed = (page: Page) => page.locator("[data-effect=bot-feed] p");
const speed = (page: Page, name: string) => page.getByRole("group", { name: "Velocidade dos bots" }).getByRole("button", { name });

async function watch(page: Page) {
  const watcher = new Player(page);
  await page.goto("/");
  await page.getByRole("button", { name: /Assistir 2 bots/ }).click();
  await page.getByRole("button", { name: "Entendi, vamos lá!" }).click();
  return watcher;
}

test("@celular quem assiste vê cada jogada, a mão do bot e nenhum botão de jogar", async ({ page }) => {
  const watcher = await watch(page);

  await expect(feed(page)).toContainText(/Bot [12] (jogou|comprou|venceu|andou|começou)/);
  // O bot joga a mão no começo do turno e passa o resto de mão vazia: espera o próximo.
  await expect(watcher.handCards.first()).toBeVisible({ timeout: 20_000 });
  await expect(watcher.endTurnButton).toHaveCount(0);
  await expect(speed(page, "Bots no ritmo normal")).toHaveAttribute("aria-pressed", "true");
  await expect(speed(page, "Pausar os bots")).toBeInViewport();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);

  // A legenda muda várias vezes dentro de um mesmo turno: as jogadas não chegam juntas.
  const captions = new Map<number, Set<string>>();
  const mostInOneTurn = async () => {
    const turn = await watcher.turnNumber();
    captions.set(turn, (captions.get(turn) ?? new Set()).add(await feed(page).innerText()));
    return Math.max(...[...captions.values()].map((seen) => seen.size));
  };
  await expect.poll(mostInOneTurn, { intervals: [20], timeout: 20_000 }).toBeGreaterThanOrEqual(3);
  expect(watcher.errors).toEqual([]);
});

test("pausar para os bots, e retomar faz a partida continuar", async ({ page }) => {
  const watcher = await watch(page);
  await expect(feed(page)).toContainText(/Bot [12]/);

  await speed(page, "Pausar os bots").click();
  await expect(speed(page, "Pausar os bots")).toHaveAttribute("aria-pressed", "true");
  // A jogada que já estava a caminho ainda pode chegar.
  await page.waitForTimeout(500);
  const frozen = [await watcher.turnNumber(), await feed(page).innerText()];
  await page.waitForTimeout(1500);
  expect([await watcher.turnNumber(), await feed(page).innerText()]).toEqual(frozen);

  await speed(page, "Bots rápidos").click();
  await expect.poll(() => watcher.turnNumber()).toBeGreaterThan(Number(frozen[0]));
  expect(watcher.errors).toEqual([]);
});

test("dois bots jogam até o fim e a tela final mostra o vencedor", async ({ page }) => {
  test.setTimeout(240_000);
  const watcher = await watch(page);
  await speed(page, "Bots rápidos").click();

  await expect(watcher.gameOver).toBeVisible({ timeout: 200_000 });

  await expect(page.locator("header").getByText(/Bot [12] venceu com -?\d+ pontos/)).toBeVisible();
  await expect(page.getByText(/^-?\d+ pts$/).first()).toBeVisible();
  // A contagem de cada um aparece por inteiro, e o total dela é o placar.
  const sheets = page.getByRole("article", { name: /^Contagem de pontos de Bot/ });
  await expect(sheets).toHaveCount(2);
  for (const sheet of await sheets.all()) {
    const lines = await sheet.locator("li").all();
    let sum = 0;
    for (const item of lines) sum += Number((await item.locator("span.font-mono").innerText()).replace("+", ""));
    const total = Number((await sheet.getByText(/ pts$/).innerText()).replace(" pts", ""));
    expect(sum).toBe(total);
  }
  expect(watcher.errors).toEqual([]);
});

test("@celular dá para escolher quantos bots jogam e o estilo deles", async ({ page }) => {
  const watcher = new Player(page);
  await page.goto("/");
  // O botão de rádio fica escondido atrás do rótulo, que é o que se toca.
  await page.getByText("4 bots", { exact: true }).click();
  await page.getByText("Ousado", { exact: true }).click();
  await page.getByRole("button", { name: "Assistir 4 bots jogando" }).click();
  await page.getByRole("button", { name: "Entendi, vamos lá!" }).click();

  await expect(feed(page)).toContainText(/Bot [1-4] /);
  for (const name of ["Bot 1", "Bot 2", "Bot 3", "Bot 4"]) {
    await expect(page.getByText(name, { exact: true }).filter({ visible: true }).first()).toBeVisible();
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
  expect(watcher.errors).toEqual([]);
});
