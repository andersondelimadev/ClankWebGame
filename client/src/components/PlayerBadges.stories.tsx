import type { Meta, StoryObj } from "@storybook/react-vite";
import { PlayerBadges } from "./PlayerBadges";

const meta = {
  title: "Animações/Selos do jogador",
  component: PlayerBadges,
  // O mesmo tamanho do painel onde os selos aparecem.
  decorators: [(Story) => <div className="relative h-32 w-56 rounded-xl border border-slate-700">{Story()}</div>],
} satisfies Meta<typeof PlayerBadges>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Golpe: Story = {
  args: {
    badges: [
      { playerId: "ana", icon: "skull", label: "nocauteado", tone: "bad" },
      { playerId: "ana", icon: "hurt", label: "−2 de vida", tone: "bad" },
      { playerId: "ana", icon: "clank", label: "+3 Clank!", tone: "bad" },
    ],
  },
};
export const Ganhos: Story = {
  args: {
    badges: [
      { playerId: "ana", icon: "artifact", label: "Artefato 15", tone: "good" },
      { playerId: "ana", icon: "swords", label: "venceu Kobold", tone: "good" },
      { playerId: "ana", icon: "cards", label: "jogou 5 cartas", tone: "neutral" },
    ],
  },
};
