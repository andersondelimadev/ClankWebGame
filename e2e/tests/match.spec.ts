import { expect, test } from "@playwright/test";
import { Player } from "../support/player";

test("uma partida inteira contra bots chega à tela final", async ({ page }) => {
  // Depois de um nocaute os bots seguem sozinhos, parando a cada ataque do dragão.
  test.setTimeout(240_000);
  const ana = new Player(page);
  const notices = await ana.recordNotices();
  await ana.createRoom("Ana");
  for (let i = 0; i < 3; i++) await ana.addBot();
  await ana.ready();
  await ana.start();

  let turns = 0;
  while (!(await ana.gameOver.isVisible()) && turns < 60) {
    if ((await ana.canPlay()) && !(await ana.isOver())) {
      await ana.playWholeHand();
      await ana.endTurn();
      turns++;
    } else {
      const nothingToWait = async () =>
        (await ana.gameOver.isVisible()) || (!(await ana.isOver()) && (await ana.canPlay()));
      await expect.poll(nothingToWait, { timeout: 180_000 }).toBe(true);
    }
  }

  await expect(ana.gameOver).toBeVisible();
  // Fugas e nocautes mexem com a mesa toda: precisam ter aparecido no centro da tela.
  expect((await notices()).some((text) => /nocauteado|escapou/.test(text))).toBe(true);
  // A mesma frase também está no registro de eventos; aqui interessa o destaque do topo.
  await expect(page.locator("header").getByText(/venceu com \d+ pontos/)).toBeVisible();
  await expect(page.getByText(/^-?\d+ pts$/).first()).toBeVisible();
  expect(ana.errors).toEqual([]);

  await page.getByRole("button", { name: "Sair da sala" }).click();
  await expect(page.getByRole("button", { name: "Criar sala nova" })).toBeVisible();
});

test("compra uma carta da Reserva e anda pelo mapa", async ({ page }) => {
  const ana = new Player(page);
  await ana.createRoom("Ana");
  await ana.ready();
  await ana.start();

  const mercenary = page.getByRole("button", { name: "Comprar Mercenário" });
  const inReserve = await mercenary.innerText();
  let bought = false;
  let moved = false;

  // Em poucos turnos o baralho inicial dá Skill e Boots suficientes.
  for (let turn = 0; turn < 8 && !(bought && moved); turn++) {
    await ana.playWholeHand();
    if (!bought && (await ana.resource("Habilidade")) >= 2) {
      await mercenary.click();
      await expect(mercenary).not.toHaveText(inReserve);
      bought = true;
    }
    if (!moved && (await ana.resource("Botas")) >= 1) {
      await page.getByRole("button", { name: "Ir para Corredor de Pedra" }).click();
      await expect(page.getByRole("button", { name: "Ir para Entrada da Masmorra" })).toBeVisible();
      moved = true;
    }
    if (!(bought && moved)) await ana.endTurn();
  }

  expect({ bought, moved }).toEqual({ bought: true, moved: true });
  expect(ana.errors).toEqual([]);
});
