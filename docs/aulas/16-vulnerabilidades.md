# Aula 16: vulnerabilidades em dependências

## O problema

`npm audit` apontava 28 alertas (5 críticos), 16 deles no que vai para o servidor. Quase
nenhum vinha de pacotes que escolhemos: vinha do que eles trazem junto.

## A ordem de ataque

| Passo | O que é | Risco | Resultado |
|---|---|---|---|
| 1. `npm audit fix` | atualiza dentro da mesma versão principal | baixo | 28 → 22 |
| 2. **Remover o que não se usa** | trocar o pacote `colyseus` pelo `@colyseus/core` | baixo | some a maior parte |
| 3. Atualizar com salto de versão | Vitest 3 → 4 | médio, coberto por testes | restam 7 |
| 4. Justificar o que sobra | lista de exceções com prazo | assumido e registrado | pipeline barra o resto |

### O passo 2 vale ouro

`colyseus` é um pacote "combo": login por redes sociais, Redis e um segundo transporte. O jogo
não usava nada disso, mas instalava tudo. Trocar o nome em dois `import`:

| | Antes | Depois |
|---|---|---|
| `node_modules` da imagem | 177 MB | 39 MB |
| Imagem Docker | 579 MB | 385 MB |

**A dependência mais segura é a que não existe.**

## Quando não há correção

O `nanoid` antigo vem do Colyseus 0.16, e corrigir exige migrar para o 0.18, que muda o
cliente e o formato do estado. Antes de aceitar o risco, a pergunta é: **a falha é
alcançável aqui?** Ela exige um tamanho estranho (negativo, zero ou não inteiro), e o
Colyseus gera ids sempre com o tamanho padrão.

## O portão de auditoria

[`scripts/audit-gate.mjs`](../../scripts/audit-gate.mjs) barra qualquer alerta moderado ou
pior, exceto os de [`audit-allowlist.json`](../../scripts/audit-allowlist.json). A exceção
deixa de valer se:

- o prazo `reviewBy` vencer (obriga a olhar de novo);
- a versão vulnerável aparecer em outro lugar do projeto;
- for outro pacote.

E o portão **falha** se a auditoria não responder: silêncio não é aprovação. A regra é uma
função pura (`judge`), testada sem rede.

```bash
npm run audit
```

## Uma tentativa que não deu certo

Tentamos forçar uma versão nova de um plugin com `overrides`. O npm ignorou. A configuração
foi removida: **configuração sem efeito engana quem lê**.

## Sua vez

Mude o `reviewBy` de uma exceção para ontem e rode `npm run audit`. Leia a mensagem e
desfaça.

## Perguntas para se testar

- Por que não usar só `npm audit --audit-level=critical`?
- O que você precisa saber para aceitar um alerta de severidade alta?
