/** Catálogo de componentes. Reaproveita o vite.config.ts (e, com ele, o Tailwind). */
import type { StorybookConfig } from "@storybook/react-vite";

const config: StorybookConfig = {
  stories: ["../src/**/*.stories.tsx"],
  framework: { name: "@storybook/react-vite", options: {} },
  core: { disableTelemetry: true },
  // Fixo de propósito: a outra opção carrega um plugin com alerta aberto (ver
  // scripts/audit-allowlist.json).
  typescript: { reactDocgen: "react-docgen" },
};

export default config;
