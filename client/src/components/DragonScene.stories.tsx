import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import { PLAYERS } from "../stories/fixtures";
import { DragonScene } from "./DragonScene";

const meta = {
  title: "Animações/Ataque do dragão",
  component: DragonScene,
  args: { players: PLAYERS, myId: "ana", onDismiss: fn() },
} satisfies Meta<typeof DragonScene>;

export default meta;
type Story = StoryObj<typeof meta>;

export const AtingiuVoce: Story = {
  args: { scene: { attacks: 1, cubes: ["ana", null, "bot-1"], damage: { ana: 1, "bot-1": 1 } } },
};
export const SoCubosPretos: Story = { args: { scene: { attacks: 1, cubes: [null, null], damage: {} } } };
export const VariosAtaques: Story = {
  args: {
    scene: {
      attacks: 3,
      cubes: ["bot-1", "ana", null, "bot-1", "bot-1", null, "ana", "bia", null, "bot-1", null, "ana"],
      damage: { ana: 3, "bot-1": 4, bia: 1 },
    },
  },
};
