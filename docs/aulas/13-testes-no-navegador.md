# Aula 13: testes de ponta a ponta no navegador (R3)

## Por que mais um tipo de teste

| Tipo | Quantos | O que prova | Velocidade |
|---|---|---|---|
| Motor | 153 | as regras | menos de 3 s |
| Servidor | 36 | sala, bot, protocolo | poucos segundos |
| Navegador | 8 | a pessoa consegue jogar | cerca de 35 s |

É a **pirâmide de testes**: muitos testes baratos embaixo, poucos e caros em cima. Os de
navegador pegam o que nenhum outro vê: um botão encoberto, uma janela que não abre, uma
leitura errada do estado. Como é a próxima etapa (R4) que vai mexer na interface, eles são a
rede dela.

## Como rodar

```bash
npm run test:e2e                  # sem abrir janela
npm run test:e2e -- --headed      # assistindo
npm run test:e2e -- --ui          # painel para rodar um a um
```

Usa o Edge instalado. Outro navegador: variável de ambiente `E2E_CHANNEL`.

## As peças

```
e2e/
  playwright.config.ts   sobe o site construído e o servidor na porta 3999
  support/player.ts      "Page Object": o que um jogador faz na tela
  support/rig.mjs        acaso com semente e cartas forçadas, só no teste
  tests/*.spec.ts        cenários, escritos na linguagem do jogo
```

### Page Object (SRP e Variações protegidas)

O teste diz `await ana.playWholeHand()`. Só `player.ts` sabe quais botões clicar. Quando a
tela mudar na R4, muda **um** arquivo, e não todos os testes.

### Encontrar elementos como uma pessoa

```ts
page.getByRole("button", { name: "Terminar Turno" })   // bom
page.locator(".bg-gradient-to-b > button:nth-child(2)") // quebra a cada ajuste visual
```

Para o mapa, isso **não era possível**: as salas eram desenhos sem nome. Um leitor de tela
também não as enxergava, e o teclado não as alcançava. Agora cada sala alcançável é um botão
("Ir para Corredor de Pedra") e as janelas de decisão são diálogos. **Dificuldade de testar
costuma apontar um problema real de acessibilidade ou de desenho.**

### Nunca esperar um tempo fixo

Não há `sleep`. `expect(...)` e `expect.poll(...)` repetem a conferência até valer ou estourar
o prazo. Tempo fixo deixa o teste lento em máquina rápida e instável em máquina lenta.

### Controlar o acaso sem sujar a produção

`node --import rig.mjs` carrega um arquivo **antes** do servidor. Ele fixa a semente do acaso
e, para o jogador "Cobaia", troca cartas para abrir cada decisão. Nenhuma linha do código de
produção sabe disso.

## O que os cenários cobrem

1. Duas pessoas entram pelo código; cada uma vê a própria mão.
2. Código inexistente mostra aviso.
3. Partida inteira contra 3 bots, até a tela final.
4. Comprar uma carta e andar pelo mapa.
5. Teleporte, escolha e descarte.
6. Recarregar a página mantém assento e mão.
7. Um turno em tela de celular, sem rolagem lateral.

## A rede foi testada

Quebramos de propósito a leitura do teleporte no navegador: o teste falhou. Desfizemos.
Quando um teste falha, `e2e/results/` guarda a imagem e a gravação:

```bash
npx playwright show-trace e2e/results/<pasta>/trace.zip
```

## O que ainda não é coberto

Mercado, pegar artefato e sair da masmorra pela tela, a aparência (cores e posições) e outros
navegadores (Firefox e Safari). A pipeline que roda tudo a cada envio ainda não existe.

## Sua vez

1. Rode com `--headed` e assista à partida inteira.
2. Escreva um teste: depois de "Remover" um bot no lobby, a lista volta a ter 1 jogador.
   Coloque o passo `removeBot()` em `player.ts`, não no teste.

## Perguntas para se testar

- Por que 8 testes de navegador e não 80?
- O que o teste de "recarregar a página" prova que o teste de integração do servidor não prova?
