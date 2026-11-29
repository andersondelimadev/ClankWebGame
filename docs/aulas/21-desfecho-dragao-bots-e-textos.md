# Aula 21: quem vence, o aviso do dragão, dois jeitos de bot e um vocabulário

## 1. Quem foi eliminado não vence

O manual: nocauteado só conta os pontos quem **pegou um Artefato e saiu das Profundezas**. O
jogo usava um atalho (`pontos === 0`), que deixava uma coroa "salvar" a pessoa e ignorava as
Profundezas. Em cerca de 1 a cada 11 partidas de bots o vencedor anunciado estava eliminado.

A regra virou **uma função pura** (`outcomeOf`) usada pela pontuação, pelo vencedor e pela
tela final. Antes a tela recalculava com o mesmo atalho: duas cópias, dois erros.

## 2. Um resumo, três lugares

O registro dizia "Bia, Bia levou(aram) dano": um nome por cubo. `dragonReport.ts` soma os
eventos de um ataque e escreve a frase. Registro, aviso e legenda dos bots usam a mesma.

> O dragão atacou! 5 cubos sorteados (1 do dragão). Sofreram dano: Bia 3, Ana 1.

## 3. Dois jeitos de jogar

| Arquivo | Responsabilidade |
|---|---|
| `botProfiles.ts` | os jeitos, **em dados** |
| `botRoute.ts` | para onde ir, inclusive quando fugir |
| `botCards.ts` | quanto cada carta vale para o perfil |
| `bot.ts` | a ordem do turno |

O defeito principal do bot antigo era a **ordem**: gastava as Espadas em monstros antes de
andar, e depois se feria nos túneis.

Um jeito novo é uma entrada em `BOT_PROFILES`.

### Medir antes de acreditar

Mil partidas por mesa, girando os assentos:

| Mesa | Resultado |
|---|---|
| cauteloso contra o bot antigo | cauteloso vence 68% |
| ousado contra o bot antigo | ousado vence 83% |
| cauteloso contra ousado | ousado vence 79%; cauteloso quase nunca é eliminado |

O ousado é o nível mais forte. O cauteloso escapa mais, mas com menos pontos.

## 4. Um vocabulário

Habilidade, Espadas, Botas, Ouro e Fileira da Masmorra. Só mudou o que a pessoa **lê**: o
código continua com `skill`, `swords`, `boots` e `gold`. Mensagens de erro deixaram de
mostrar nomes de funções e códigos de sala.

## Sua vez

Crie um terceiro perfil, "colecionador", que ande pouco e compre cartas que valem pontos.
Quantos arquivos você mudou? O que faltou para ele aparecer na sala?

## Perguntas para se testar

- Por que o servidor valida o nível se a tela só oferece três botões?
- O que um teste de unidade do bot prova, e o que só a simulação mostra?
