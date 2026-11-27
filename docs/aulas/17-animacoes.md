# Aula 17: animações fiéis e que não atrapalham

## Três regras

1. **Fiel:** mostra o que aconteceu, para o jogador certo, na quantidade certa.
2. **Não atrapalha:** nunca recebe cliques nem segura uma jogada.
3. **Pode ser reduzida:** no botão ✨ do jogo ou na opção de movimento do sistema.

## O caminho de um acontecimento

```
motor (evento) → servidor → sessionStore
                               ├─ effects/effectRules.ts   o que animar (função pura)
                               ├─ effects/effectsStore.ts  o que está animando agora
                               └─ notices/                 avisos no centro
                           componentes: DragonScene, PlayerBadges, OpponentTicker, ...
```

A fidelidade mora em `effectRules.ts`, que é testado sem navegador. A aparência mora nos
componentes e no `index.css`, vistos no Storybook.

## O que anima

| Momento | Como aparece |
|---|---|
| Ataque do dragão e cubos | cena com o dragão, cubos caindo na cor do dono e quem se feriu |
| Você se feriu | clarão vermelho nas bordas |
| Carta, compra, monstro, Mercado, sala, tesouro, Clank!, fuga, nocaute, contagem | selos no painel do jogador (no celular, faixa no topo) |
| Carta saindo da Masmorra | a carta que saiu sobe (comprada) ou tomba (derrotada) e revela a nova |
| Movimento | o peão desliza entre as salas |
| Fim de partida | classificação entra do último ao vencedor |

## Por que somar

Os turnos dos bots chegam **de uma vez**: dezenas de eventos no mesmo instante. Animar um por
um viraria poluição. Cada jogador mostra no máximo dois selos, os mais graves, com o que se
repete somado ("jogou 5 cartas").

## O que a auditoria encontrou antes

- Três avisos empilhados cobriam o mapa e as cartas.
- O selo "Derrotado!" aparecia sobre a carta **nova**, às vezes uma que nem era monstro.
- A opção "reduzir movimento" do sistema era ignorada.

## Técnica

- Só `transform` e `opacity`, que o navegador anima sem recalcular a página.
- `pointer-events: none` em tudo: o clique atravessa. Um toque ou `Esc` encerra a cena.
- Sem animação de saída do Framer Motion, que falha com React 19 neste projeto: cada
  animação termina invisível e depois é removida.
- Tempo limite ligado ao **id** da cena, para um cronômetro antigo não cortar a cena nova.

## Como se testa uma animação

| Pergunta | Teste |
|---|---|
| Os cubos e o dano batem com o registro? | navegador compara os dois |
| Dá para jogar durante a cena? | clique de teste atravessa e funciona |
| Com menos movimento? | sem cena; o aviso conta o ataque |
| Aparece no celular? | a faixa está dentro da tela visível |
| Está bonito e fluido? | fotos e medição de quadros, feitas à mão |

A última linha não se automatiza bem: **teste não julga aparência**.

## O que falta

Arte própria do dragão (o desenho atual é provisório) e os efeitos sonoros.

## Sua vez

Abra `npm run storybook` em **Animações**. Mude a duração de `cube-drop` no `index.css` para
`1s` e veja o efeito em "Vários ataques".

## Perguntas para se testar

- Por que `effectRules.ts` não usa React?
- O que aconteceria se a cena do dragão recebesse cliques?
