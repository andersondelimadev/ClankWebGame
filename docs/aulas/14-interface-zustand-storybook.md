# Aula 14: a interface refatorada, com Zustand e Storybook (R4)

## O problema

`GameScreen.tsx` tinha mais de 1.000 linhas, `App.tsx` e ele se importavam mutuamente, um
único hook cuidava de rede e estado, e os avisos eram descobertos **lendo o texto em
português** do registro.

## O mapa

```
screens/      uma tela por momento (início, espera, partida, fim, reconectando)
components/   peças que recebem dados por props e desenham (cada uma com sua história)
hooks/        comportamento de tela (dica da carta, tutorial, destaque na Masmorra)
state/        a sessão em uma store do Zustand e as jogadas
net/          conexão com o servidor e tradução do estado (não conhece React)
notices/      evento do jogo → aviso (funções puras, com testes)
```

A seta de dependência vai em um sentido só: `screens → components`, `state → net`. Nada em
`net` sabe que existe React: **inversão de dependência**, por meio de `ConnectionListener`.

| | Antes | Depois |
|---|---|---|
| Maior tela | 1.071 linhas | 163 linhas |
| `App.tsx` | 515 linhas | 52 linhas |
| Props que `App` repassava à partida | 18 | 2 |
| Ciclos de importação na interface | 1 | 0 |
| Avisos lidos de texto | sim | não |

## Zustand em três ideias

```ts
export const useSession = create<SessionState>()(() => ({ hand: [], ... }));

const hand = useSession((s) => s.hand);      // a tela lê só o que usa
useSession.setState({ actionError: null });  // quem escreve pode estar fora do React
```

1. **Sem provedor** e sem repassar props por várias camadas.
2. **Seletor:** o componente só redesenha quando o pedaço escolhido muda.
3. A conexão escreve na store; as telas leem dela e pedem mudanças por `lobbyActions` e
   `gameActions`.

Não colocamos a store dentro de cada componente de propósito: `components/` recebe props
(**segregação de interfaces**), por isso aparece no Storybook sem servidor nenhum.

## Avisos por eventos

Antes, mudar uma frase no motor quebrava um aviso em silêncio. Agora:

```ts
const RULES: Rules = { dragonAttacked: ..., cardPlayed: silent, ... };
```

`Rules` exige uma entrada por tipo de evento: um evento novo **não compila** sem decidir se
vira aviso. Como é função pura, tem testes rápidos, sem navegador.

## Storybook

```bash
npm run storybook        # abre em http://localhost:6006
```

Cada **história** é um componente em um estado: mão fora da vez, mercado já comprado, trilha
de vida zerada. Estados difíceis de alcançar jogando ficam a um clique. É a bancada onde a
fase visual vai criar as animações.

## Como refatorar a tela sem mudar a aparência

1. Fotos das telas **antes**, com o acaso fixo (computador e tela estreita).
2. Os blocos de marcação foram **recortados por script**, sem redigitar.
3. Fotos **depois**, comparadas pixel a pixel: idênticas, exceto meio pixel de texto em uma
   tela, que já variava entre duas rodadas do código antigo.
4. As fotos foram apagadas: dependem desta máquina.

## O que a rede encontrou pelo caminho

- **Defeito sério:** uma faixa invisível e o botão "Sair da Masmorra!" cobriam o topo do
  mapa; não dava para clicar na Entrada nem, no celular, no primeiro corredor. Teste antes,
  correção depois, em mudança separada.
- **Erro nosso da aula 13:** o acaso dos testes não estava fixo, porque a biblioteca de rede
  consumia números da mesma sequência. Agora a semente vale só para o motor.
- **Corrida no auxiliar de teste:** a mão chega antes do restante do estado.

## O que ficou para depois

Os contadores de recursos se sobrepõem em telas de 390 pixels (defeito antigo, item 19 do
ADR 0001). `BoardMap.tsx` continua com 500 linhas, quase todas de posições do mapa.

## Sua vez

1. Rode o Storybook e abra **Partida/Recursos e turno**. Crie a história "SemRecursos".
2. Em `noticeRules.ts`, faça a compra no Mercado (`itemBought`) virar aviso. Escreva o teste
   antes; depois veja o que o compilador exige.

## Perguntas para se testar

- Por que a conexão não usa `useSession` diretamente, e sim um `ConnectionListener`?
- Quando vale a pena um componente ler a store em vez de receber props?
