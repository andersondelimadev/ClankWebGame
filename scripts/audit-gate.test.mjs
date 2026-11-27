import assert from "node:assert/strict";
import { test } from "node:test";
import { judge } from "./audit-gate.mjs";

const advisory = (id, severity = "high") => ({ url: `https://github.com/advisories/${id}`, severity, title: id });
const report = (vulnerabilities) => ({ vulnerabilities });
const entry = { id: "GHSA-aaaa", package: "lib", nodes: ["node_modules/lib"], reviewBy: "2027-01-31", reason: "x" };
const lib = (overrides = {}) => ({ via: [advisory("GHSA-aaaa")], nodes: ["node_modules/lib"], ...overrides });
const today = "2026-12-01";

const ids = (list) => list.map((item) => item.id);

test("barra um alerta que não está na lista", () => {
  const { blocking } = judge(report({ lib: lib() }), [], today);
  assert.deepEqual(ids(blocking), ["GHSA-aaaa"]);
});

test("aceita o alerta listado, dentro do prazo", () => {
  const { blocking, accepted } = judge(report({ lib: lib() }), [entry], today);
  assert.deepEqual(ids(blocking), []);
  assert.deepEqual(ids(accepted), ["GHSA-aaaa"]);
});

test("volta a barrar quando o prazo de revisão vence", () => {
  const { blocking } = judge(report({ lib: lib() }), [entry], "2027-02-01");
  assert.match(blocking[0].why, /prazo/);
});

test("barra se a versão vulnerável aparecer em outro lugar", () => {
  const spread = lib({ nodes: ["node_modules/lib", "node_modules/other/node_modules/lib"] });
  const { blocking } = judge(report({ lib: spread }), [entry], today);
  assert.match(blocking[0].why, /outro lugar/);
});

test("não deixa a exceção de um pacote valer para outro", () => {
  const { blocking } = judge(report({ other: lib() }), [entry], today);
  assert.equal(blocking.length, 1);
});

test("ignora alerta de severidade baixa e pacote que só herda o alerta de outro", () => {
  const { blocking } = judge(
    report({
      small: { via: [advisory("GHSA-low", "low")], nodes: ["node_modules/small"] },
      parent: { via: ["lib"], nodes: ["node_modules/parent"] },
    }),
    [],
    today,
  );
  assert.deepEqual(blocking, []);
});

test("aponta exceções que já não servem para nada", () => {
  const { unused } = judge(report({}), [entry], today);
  assert.deepEqual(ids(unused), ["GHSA-aaaa"]);
});

test("falha em vez de aprovar quando a auditoria não respondeu", () => {
  assert.throws(() => judge({ error: { summary: "sem rede" } }, [], today), /sem rede/);
});
