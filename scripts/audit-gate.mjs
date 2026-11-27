/**
 * Portão de auditoria: barra qualquer vulnerabilidade nas dependências, exceto as que
 * estão em `audit-allowlist.json` com justificativa e data para revisar.
 *
 * `npm audit` sozinho só sabe barrar tudo ou nada; um alerta sem correção deixaria a
 * pipeline sempre vermelha, e pipeline sempre vermelha é ignorada.
 */
import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

const BLOCKING_SEVERITIES = ["moderate", "high", "critical"];

/** Os alertas próprios de cada pacote (quem só herda o alerta de outro não conta de novo). */
function advisoriesIn(report) {
  if (!report.vulnerabilities) {
    throw new Error(`A auditoria não respondeu: ${report.error?.summary ?? "resposta sem vulnerabilidades"}`);
  }
  return Object.entries(report.vulnerabilities).flatMap(([name, { via, nodes }]) =>
    via
      .filter((item) => typeof item === "object" && BLOCKING_SEVERITIES.includes(item.severity))
      .map((item) => ({ id: item.url.split("/").pop(), package: name, severity: item.severity, title: item.title, nodes })),
  );
}

/** Por que um alerta barra; `undefined` quando a exceção ainda vale. */
function objection(advisory, entry, today) {
  if (!entry) return "não está na lista de exceções";
  if (advisory.nodes.some((node) => !entry.nodes.includes(node))) return "apareceu em outro lugar do projeto";
  if (today > entry.reviewBy) return `o prazo de revisão venceu em ${entry.reviewBy}`;
  return undefined;
}

export function judge(report, allowlist, today) {
  const advisories = advisoriesIn(report);
  const entryFor = (a) => allowlist.find((e) => e.id === a.id && e.package === a.package);
  const judged = advisories.map((a) => ({ ...a, why: objection(a, entryFor(a), today) }));
  return {
    blocking: judged.filter((a) => a.why),
    accepted: judged.filter((a) => !a.why),
    unused: allowlist.filter((e) => !advisories.some((a) => entryFor(a) === e)),
  };
}

function auditReport() {
  try {
    return JSON.parse(execSync("npm audit --json", { encoding: "utf8", maxBuffer: 32 * 1024 * 1024 }));
  } catch (error) {
    // `npm audit` sai com erro quando encontra algo; o relatório vem mesmo assim.
    if (!error.stdout) throw error;
    return JSON.parse(error.stdout);
  }
}

function main() {
  const allowlist = JSON.parse(readFileSync(new URL("./audit-allowlist.json", import.meta.url), "utf8"));
  const { blocking, accepted, unused } = judge(auditReport(), allowlist, new Date().toISOString().slice(0, 10));
  const line = (a) => `  ${a.severity ?? ""} ${a.package} ${a.id}`;
  for (const a of accepted) console.log(`aceito${line(a)}`);
  for (const e of unused) console.log(`sem uso (pode remover da lista)${line(e)}`);
  for (const a of blocking) console.error(`BARRADO${line(a)}: ${a.why}\n    ${a.title}`);
  console.log(`\n${blocking.length} alerta(s) barrado(s), ${accepted.length} aceito(s).`);
  if (blocking.length > 0) process.exitCode = 1;
}

// Só consulta a rede quando chamado direto, não quando o teste importa `judge`.
if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) main();
