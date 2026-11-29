import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import { SessionButtons } from "./SessionButtons";

const meta = {
  title: "Partida/Botões da sessão",
  component: SessionButtons,
  args: { placement: "bottom", onLeave: fn(), onHelp: fn(), reducedEffects: false, onToggleEffects: fn(), soundLevel: "normal", onToggleSound: fn() },
} satisfies Meta<typeof SessionButtons>;

export default meta;
type Story = StoryObj<typeof meta>;

export const PeDaPagina: Story = { args: { placement: "bottom" } };
export const BarraLateral: Story = { args: { placement: "sidebar" } };
