/**
 * Um jogador no navegador (padrão "Page Object"): os testes dizem O QUE a pessoa faz, e só
 * aqui se sabe ONDE clicar. Se a tela mudar, muda este arquivo.
 */
import { expect, type Locator, type Page } from "@playwright/test";

/** Os bots jogam uma ação por vez; uma rodada deles, com ataques do dragão, leva um tempo. */
const BOTS_TIMEOUT_MS = 60_000;

export class Player {
  /** Erros do navegador; um teste saudável termina com a lista vazia. */
  readonly errors: string[] = [];
  private name = "";

  readonly handCards: Locator;
  readonly endTurnButton: Locator;
  readonly myTurnBanner: Locator;
  readonly gameOver: Locator;
  readonly decisionDialog: Locator;
  readonly teleportBanner: Locator;
  readonly reachableRooms: Locator;

  constructor(readonly page: Page) {
    page.on("pageerror", (error) => this.errors.push(error.message));
    page.on("console", (message) => {
      if (message.type() === "error") this.errors.push(message.text());
    });
    this.handCards = page.getByRole("button", { name: /^Jogar (?!Todas$)/ });
    this.endTurnButton = page.getByRole("button", { name: "Terminar Turno" });
    this.myTurnBanner = page.getByText("Sua vez!");
    this.gameOver = page.getByRole("heading", { name: "Partida encerrada!" });
    this.decisionDialog = page.getByRole("dialog");
    this.teleportBanner = page.getByText("escolha uma câmara adjacente");
    this.reachableRooms = page.getByRole("button", { name: /^Ir para / });
  }

  /**
   * Anota cada aviso que aparecer, na hora em que aparece: eles somem sozinhos, e procurar
   * em um instante fixo daria um teste instável. Chamar antes de abrir a página.
   */
  async recordNotices(): Promise<() => Promise<string[]>> {
    await this.page.addInitScript(() => {
      const seen = new Set<string>();
      Object.assign(window, { seenNotices: seen });
      new MutationObserver(() => {
        for (const notice of document.querySelectorAll("[role=status] > *")) seen.add(notice.textContent ?? "");
      }).observe(document, { childList: true, subtree: true });
    });
    return () => this.page.evaluate(() => [...(window as unknown as { seenNotices: Set<string> }).seenNotices]);
  }

  /** Cria uma sala e devolve o código de 4 dígitos. */
  async createRoom(name: string): Promise<string> {
    await this.enterName(name);
    await this.page.getByRole("button", { name: "Criar sala nova" }).click();
    const code = this.page.getByRole("button", { name: /^\d{4} / });
    await expect(code).toBeVisible();
    return (await code.innerText()).slice(0, 4);
  }

  async joinRoom(name: string, code: string) {
    await this.enterName(name);
    await this.page.getByPlaceholder("Código da sala").fill(code);
    await this.page.getByRole("button", { name: "Entrar", exact: true }).click();
  }

  async addBot() {
    const bots = this.page.getByRole("button", { name: "Remover" });
    const before = await bots.count();
    await this.page.getByRole("button", { name: "Adicionar Bot" }).click();
    await expect(bots).toHaveCount(before + 1);
  }

  async ready() {
    await this.page.getByRole("button", { name: "Pronto / Não pronto" }).click();
  }

  get startButton(): Locator {
    return this.page.getByRole("button", { name: "Começar partida" });
  }

  async start() {
    await this.startButton.click();
    await this.enterGame();
  }

  /** Espera a tela da partida e fecha o tutorial de quem entra pela primeira vez. */
  async enterGame() {
    await this.page.getByRole("button", { name: "Entendi, vamos lá!" }).click();
    await expect(this.endTurnButton).toBeVisible();
  }

  async cardNames(): Promise<string[]> {
    return this.handCards.evaluateAll((cards) => cards.map((card) => card.getAttribute("aria-label") ?? ""));
  }

  /** Valor de um dos contadores do turno (Habilidade, Espadas, Botas ou Ouro). */
  async resource(label: "Habilidade" | "Espadas" | "Botas" | "Ouro"): Promise<number> {
    const value = this.page.getByText(label, { exact: true }).locator("xpath=preceding-sibling::span");
    return Number(await value.innerText());
  }

  /** Responde a decisão aberta, se houver, sempre com a primeira alternativa. */
  async answerDecision(): Promise<boolean> {
    if (await this.decisionDialog.isVisible()) {
      await this.actAndWait(() => this.decisionDialog.getByRole("button").first().click());
      return true;
    }
    if (await this.teleportBanner.isVisible()) {
      await this.actAndWait(() => this.reachableRooms.first().click());
      return true;
    }
    return false;
  }

  /** Joga a mão inteira, respondendo o que aparecer no caminho. */
  async playWholeHand() {
    for (let step = 0; step < 30; step++) {
      if (await this.answerDecision()) continue;
      const cards = await this.handCards.count();
      if (cards === 0) return;
      const playAll = this.page.getByRole("button", { name: "Jogar Todas" });
      await this.actAndWait(() => (cards > 1 ? playAll.click() : this.handCards.last().click()));
    }
    throw new Error("a mão não terminou depois de 30 passos");
  }

  /** Número do turno que a tela mostra, ou 0 fora da partida. */
  async turnNumber(): Promise<number> {
    const [turn] = await this.page.locator("[data-turn]").evaluateAll((banners) => banners.map((b) => b.getAttribute("data-turn")));
    return Number(turn ?? 0);
  }

  /** Dá para jogar agora: é a minha vez e a mão chegou. */
  async canPlay(): Promise<boolean> {
    return (await this.myTurnBanner.isVisible()) && (await this.handCards.count()) > 0;
  }

  /** A partida acabou para mim: pela tela final, por nocaute ou porque escapei. */
  async isOver(): Promise<boolean> {
    return (await this.gameOver.isVisible()) || (await this.myPanel.getByText(/^(Nocauteado|Escapou)$/).isVisible());
  }

  /** Espera os bots terminarem; para antes se a partida acabar ou eu sair do jogo. */
  async waitForMyTurn() {
    await expect.poll(async () => (await this.canPlay()) || (await this.isOver()), { timeout: BOTS_TIMEOUT_MS }).toBe(true);
    await this.waitUntilConsistent();
  }

  /** Termina o turno e espera só a vez passar adiante (para outra pessoa). */
  async passTurn() {
    await this.endTurnUntil(async (passed) => passed);
  }

  /**
   * Termina o turno e espera a vez voltar (ou a partida acabar, ou eu sair do jogo).
   * `interrupt` encerra a espera antes, quando algo passa pela tela no turno dos outros.
   */
  async endTurn(interrupt: () => Promise<boolean> = async () => false) {
    await this.endTurnUntil(
      async (passed) => (await interrupt()) || (await this.isOver()) || (passed && (await this.canPlay())),
    );
  }

  private async endTurnUntil(done: (passed: boolean) => Promise<boolean>) {
    const turn = await this.turnNumber();
    await this.endTurnButton.click();
    await expect
      .poll(async () => (await this.gameOver.isVisible()) || (await done((await this.turnNumber()) > turn)), {
        timeout: BOTS_TIMEOUT_MS,
      })
      .toBe(true);
    await this.waitUntilConsistent();
  }

  private get myPanel(): Locator {
    return this.page
      .locator("div")
      .filter({ has: this.page.getByText(this.name, { exact: true }) })
      .filter({ has: this.page.getByTitle("Cartas na mão") })
      .last();
  }

  /** Executa uma ação e espera a tela reagir, para não clicar duas vezes na mesma coisa. */
  private async actAndWait(action: () => Promise<unknown>) {
    const picture = async () =>
      [await this.handCards.count(), await this.decisionDialog.count(), await this.teleportBanner.count()].join();
    const before = await picture();
    await action();
    await expect.poll(picture).not.toBe(before);
    await this.waitUntilConsistent();
  }

  /**
   * A mão chega do servidor em uma mensagem própria e o resto do estado logo depois. Só se
   * age de novo quando o painel do jogador concorda com as cartas na tela.
   */
  private async waitUntilConsistent() {
    await expect
      .poll(async () => {
        if (await this.gameOver.isVisible()) return true;
        const shown = await this.handCards.count();
        // Sem esperar pelo elemento: a partida pode acabar agora e o painel sumir; a
        // próxima volta vê a tela final. `innerText` ficaria esperando até o tempo estourar.
        const [panel] = await this.myPanel.getByTitle("Cartas na mão").allInnerTexts();
        return panel?.endsWith(` ${shown}`) ?? false;
      })
      .toBe(true);
  }

  private async enterName(name: string) {
    this.name = name;
    await this.page.goto("/");
    await this.page.getByLabel("Seu nome").fill(name);
  }
}
