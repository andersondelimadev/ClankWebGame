# Plano visual e de animações

Status: **decidido com o jogador em 27/11/2026**. Primeira parte implementada no mesmo dia
(aula 17): os momentos do inventário são animados a partir dos eventos, com versão reduzida.
**Faltam** a arte própria do dragão (hoje um desenho provisório) e os efeitos sonoros.
Diferenças em relação ao plano: o movimento é o peão deslizando, sem selo; a troca de turno é
a faixa já existente; e os ataques de um mesmo envio formam uma cena só.

## Decisões

| Tema | Escolha |
|---|---|
| O que anima | Todos os 16 momentos do inventário |
| Estilo | Fantasia sombria: pintura dramática, luz de fogo, caverna escura |
| Duração | Ataque do dragão de 2 a 3 s, com botão de pular; todo o resto abaixo de 1 s |
| Ações dos oponentes | Versão menor, no canto do jogador; o ataque do dragão aparece completo para todos |
| Som | Efeitos curtos (rugido, moedas, cubos), com botão de desligar; sem música |
| Imagens | Claude gera pela ferramenta conectada (Figma), avisando antes de gastar créditos |

## Onde entra

Fase **Visual e animações**, logo depois da R4 (interface com Zustand e Storybook) e antes da
API Django. Motivos:

1. As animações precisam de **eventos tipados** (`ClankGerado`, `JogadorAtingido`...). Hoje a
   interface lê o texto do log (ADR 0001, item 5). Os eventos nascem no motor ainda na R1.
2. Cada animação é construída e testada isolada no Storybook.

```
R1 motor (emite eventos) → R2 servidor (transmite) → R3 testes de tela
      → R4 Zustand + Storybook → VISUAL E ANIMAÇÕES → API Django → ...
```

## Inventário de momentos

| Momento | Evento | Duração | Quando é de um oponente |
|---|---|---|---|
| Dragão atacando | `DragaoAtacou` | Longa (2–3 s), pulável | completa |
| Cubos saindo do saco | `CubosSorteados` | Dentro do ataque | completa |
| Jogador atingido, com aviso | `JogadorAtingido` | Curta | menor |
| Jogador fazendo (ou removendo) Clank! | `ClankMudou` | Curta | menor |
| Jogar carta | `CartaJogada` | Curta | menor |
| Comprar carta (Masmorra ou Reserva) | `CartaAdquirida` | Curta | menor |
| Derrotar monstro | `MonstroDerrotado` | Curta | menor |
| Comprar no Mercado | `ItemComprado` | Curta | menor |
| Mover o peão | `JogadorMoveu` | Curta | menor |
| Efeito de sala (fonte, caverna, túnel) | `SalaAplicouEfeito` | Curta | menor |
| Pegar Artefato, Segredo ou Ídolo | `TesouroObtido` | Curta | menor |
| Nocaute | `JogadorNocauteado` | Curta | menor |
| Fuga da masmorra | `JogadorEscapou` | Curta | menor |
| Contagem regressiva | `ContagemAvancou` | Curta | igual para todos |
| Troca de turno | `TurnoMudou` | Curta | igual para todos |
| Fim de jogo e vencedor | `PartidaEncerrada` | Curta | igual para todos |

Nas três últimas linhas o momento é da mesa inteira, não de um oponente.

Já emitidos pelo motor (nomes em inglês no código, `engine/src/events.ts`):
`dragonAttacked` (inclui os cubos sorteados), `playerDamaged`, `playerKnockedOut`,
`countdownAdvanced`, `playerMoved`, `roomEffect`, `treasureObtained`, `playerEscaped`,
`cardPlayed`, `cardAcquired`, `monsterDefeated`, `clankChanged`, `itemBought`, `turnChanged`
e `gameEnded`. Com isso os 16 momentos têm evento; o servidor os transmite desde a R2 (mensagem `events`) e a
interface os recebe desde a R4, já usados nos avisos.

## Arte gerada por IA

- Peças previstas: dragão em repouso e dragão atacando.
- Arte **original**: nenhum pedido pode citar Clank!, seus artistas ou usar a arte oficial como
  referência. Isso começa a reduzir o risco do repositório público.
- Registrar em `docs/ia/registro.md` a ferramenta, o pedido usado e a licença de uso.
- Conferir os termos da ferramenta antes de publicar as imagens.

## Regras técnicas

- Animação nunca atrasa o jogo: a jogada é aceita na hora e a animação acompanha.
- Dá para pular as animações longas.
- Som com botão de desligar, lembrado no navegador; tocar só depois da primeira interação.
- Respeitar `prefers-reduced-motion` e oferecer "reduzir animações".
- Fluidas no celular; imagens otimizadas e carregadas antes de serem necessárias.
- Neste projeto, a animação de **saída** do Framer Motion falhou com React 19 (agosto de 2026):
  validar a biblioteca antes de construir sobre ela.
- SOLID/GRASP: um mapa evento → animação; animação nova não altera as existentes (OCP). A
  interface observa eventos e o motor não conhece a interface.

## Pronto quando

Os 16 momentos têm animação disparada por evento, com story no Storybook,
versão reduzida e teste de que a partida segue jogável durante a animação.
