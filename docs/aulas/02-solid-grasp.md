# Aula 02: SOLID e GRASP na prática

## O que são

- **SOLID:** cinco princípios de design orientado a objetos (SRP, OCP, LSP, ISP, DIP).
- **GRASP:** nove padrões para decidir **quem fica responsável pelo quê** (Especialista na
  informação, Criador, Controlador, Baixo acoplamento, Alta coesão, Polimorfismo, Invenção pura,
  Indireção, Variações protegidas).

Valem também em código sem classes: `CONDITIONS` é um objeto com funções.

## O cheiro

```ts
// dentro do motor
const grants = card.grantsTeleport || (card.id === "wand-of-recall" && player.artifactsCarried > 0);

if (card.id === "kobold-merchant" && player.artifactsCarried > 0) {
  player.gold += 2;
}
```

Cada carta nova com "se você..." obrigaria a editar o motor, e a regra "tem artefato" estava
escrita duas vezes.

## A correção

A carta **declara**:

```ts
teleportWhen: "hasArtifact"
playBonuses: [{ when: "hasArtifact", effects: { gold: 2 }, description: "+2 Moedas extra" }]
```

A condição é definida **uma vez**, em `engine/src/conditions.ts`. O motor aplica sem saber qual
carta é.

| Princípio | Onde aparece |
|---|---|
| OCP | Carta nova com a mesma condição: só dados |
| Variações protegidas | O que varia (condições) fica atrás de um contrato (`Condition`) |
| Polimorfismo | Cada condição tem sua própria `isMet`, sem `if` no motor |
| SRP | `conditions.ts` muda só quando uma regra de condição muda |
| Baixo acoplamento | O motor deixou de conhecer ids de cartas |

## Verificação

111 testes do motor passaram depois da mudança, e a checagem de tipos de motor, servidor e
cliente também. Os testes das duas cartas já existiam: sem eles, a refatoração seria um chute.

## Um achado

Comprar o *Invoker of the Ancients* concede teleporte na hora, sem a carta ser jogada. O texto
é de efeito ao jogar. A refatoração **não** corrigiu isso de propósito: refatorar não muda
comportamento.

## Exercícios

1. *Archaeologist* dá +2 Skill se você tiver um Ídolo de Macaco, e isso não está implementado.
   Faça: um teste que falha, a condição `hasMonkeyIdol` e os dados na carta. Quantas linhas do
   motor você precisou mudar?
2. Abra `buyMarketItem` e desenhe como ficaria sem os `if` por item.

## Perguntas para se testar

- Qual a diferença entre OCP e Variações protegidas?
- Por que não criar uma classe para cada carta?
- Que sinal indica que `GameEngine` viola SRP?
