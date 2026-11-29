import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import { EndScreen } from "./EndScreen";
import { player, room } from "../stories/fixtures";

const meta = {
  title: "Telas/Fim de partida",
  component: EndScreen,
  args: {
    snapshot: room({
      phase: "ended",
      players: [
        player({ finalScore: 42, points: 15, artifactPoints: 15, outcome: "rescued", knockedOut: true }),
        player({ id: "bot-1", name: "Bot 1", color: "#f472b6", finalScore: 61, points: 30, outcome: "escaped" }),
        player({ id: "bia", name: "Bia", color: "#a3e635", finalScore: 0, knockedOut: true, outcome: "eliminated" }),
      ],
    }),
    onLeave: fn(),
  },
} satisfies Meta<typeof EndScreen>;

export default meta;
type Story = StoryObj<typeof meta>;

export const ComEliminado: Story = { args: {} };
export const NinguemEscapou: Story = {
  args: {
    snapshot: room({
      phase: "ended",
      players: [
        player({ finalScore: 0, knockedOut: true, outcome: "eliminated" }),
        player({ id: "bot-1", name: "Bot 1", color: "#f472b6", finalScore: 0, knockedOut: true, outcome: "eliminated" }),
      ],
    }),
  },
};
