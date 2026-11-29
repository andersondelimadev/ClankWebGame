import type { Meta, StoryObj } from "@storybook/react-vite";
import { PLAYERS } from "../stories/fixtures";
import { OpponentTicker } from "./OpponentTicker";

const meta = {
  title: "Animações/Faixa dos oponentes (celular)",
  component: OpponentTicker,
  args: { opponents: PLAYERS.slice(1) },
  // Só aparece em telas estreitas.
  globals: { viewport: { value: "mobile1" } },
} satisfies Meta<typeof OpponentTicker>;

export default meta;
type Story = StoryObj<typeof meta>;

export const DoisOponentes: Story = {
  args: {
    badges: [
      { playerId: "bot-1", icon: "hurt", label: "−2 de vida", tone: "bad" },
      { playerId: "bot-1", icon: "cart", label: "Mercenário", tone: "neutral" },
      { playerId: "bia", icon: "skull", label: "nocauteado", tone: "bad" },
    ],
  },
};
