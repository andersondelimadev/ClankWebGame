# Aula 19: assistir aos bots jogando

## O problema

O bot jogava o turno inteiro em um laço: cinco cartas, compras, movimento e passagem de vez
em menos de um milissegundo. A tela recebia só o resultado.

## Separar "o que fazer" de "quando fazer"

Pôr um `await dormir(1000)` dentro do bot resolveria, mas misturaria duas responsabilidades
e deixaria os testes lentos. A solução usa um **gerador** (`function*`): uma função que para
em cada `yield` e continua quando alguém pede.

```ts
function* attempt(action: () => void): Trial {
  try {
    action();
  } catch {
    return false;
  }
  yield; // pausa depois de cada jogada aceita
  return true;
}
```

| Peça | Responsabilidade | Não conhece |
|---|---|---|
| `bot.ts` | qual é a próxima jogada | tempo, rede |
| `botPacer.ts` | pedir uma jogada de cada vez | como jogar, quanto esperar |
| `botPace.ts` | quanto esperar | motor, relógio |
| `spectators.ts` | quem vê a mão e quem muda o ritmo | rede |
| `match.ts` | ligar motor, estado, avisos e bots | Colyseus |
| `ClankRoom.ts` | receber da rede e delegar | regras |

`yield*` entrega a pausa de um gerador interno para quem está de fora: por isso os passos
continuam pequenos e compostos.

## Primeiro refatorar, depois mudar

A troca para geradores foi feita sozinha, antes de qualquer pausa. Os retratos de
caracterização ficaram **idênticos**: o bot joga exatamente como antes. Só então veio o
marca-passo. Um teste ainda confere que jogar com pausas dá o mesmo resultado que jogar de
uma vez.

## O relógio entra por parâmetro (DIP)

```ts
export type Schedule = (run: () => void, ms: number) => () => void;
```

Na sala, o relógio é o do Colyseus. No teste, é uma lista: `tick()` executa a próxima
espera. Uma partida inteira roda sem esperar nada. É a mesma ideia do `rng` do motor.

## Um defeito que some junto

`runBotTurns` parava depois de 20 turnos, como proteção. Com o marca-passo não há laço: cada
jogada agenda a seguinte, então a partida não depende de uma pessoa agir para os bots
continuarem.

## Na tela

- `narration.ts`: função pura que transforma os eventos de um envio em uma frase ("jogou
  Cambalear"). A tela **não lê o texto do registro**. Um tipo novo de evento só compila
  depois de dizer como se conta.
- `BotFeed`: a frase, a carta e o controle de ritmo, em uma linha própria, fora do mapa.
- `PaceControls`: pausar, lento, normal e rápido. Só com no máximo uma pessoa à mesa.
- Depois de um ataque do dragão, os bots esperam a cena acabar.

## Quem pode ver o quê

Quem só assiste vê a mão do bot da vez **apenas quando não há pessoa à mesa**. Senão,
bastaria abrir um segundo navegador para espiar um adversário. A decisão é do servidor: o
que não deve ser visto nunca é enviado.

## Testes que ganharam tempo

Os bots instantâneos escondiam uma suposição nos testes: "terminei meu turno, logo é minha
vez". Agora o teste espera o número do turno subir. A variável `BOT_PACE_SCALE` encurta as
pausas só nos testes.

A pipeline do push anterior também falhou nesse arquivo: `innerText()` **espera** o elemento
existir. Quando a partida acabava no instante da leitura, o painel sumia e o teste esperava
até o tempo estourar. `allInnerTexts()` lê o que há agora. É a causa provável: o defeito é
uma corrida, e não foi reproduzido de propósito.

## Sua vez

Acrescente a velocidade `veryFast` (150 ms) em `botPace.ts`. Rode os testes: quais arquivos
você precisou mudar para o botão aparecer? O que o TypeScript apontou?

## Perguntas para se testar

- Por que o bot não chama `setTimeout`?
- O que aconteceria se `attempt` pausasse também quando o motor recusa a jogada?
