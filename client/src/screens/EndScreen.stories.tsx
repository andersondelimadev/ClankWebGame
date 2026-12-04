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
        player({
          finalScore: 42,
          points: 15,
          artifactPoints: 15,
          outcome: "rescued",
          knockedOut: true,
          score: [
            { kind: "artifact", label: "Artefatos", points: 15 },
            { kind: "gold", label: "Ouro (12)", points: 12, detail: "1 ponto por moeda" },
            { kind: "card", label: "Colecionador de Gemas", points: 2 },
            { kind: "card", label: "O Duque", points: 13, detail: "13 da carta, +2 (1 a cada 5 de Ouro)" },
          ],
        }),
        player({
          id: "bot-1",
          name: "Bot 1",
          color: "#f472b6",
          finalScore: 61,
          points: 30,
          outcome: "escaped",
          score: [
            { kind: "artifact", label: "Artefatos", points: 25 },
            { kind: "idol", label: "Ídolos de Macaco (1)", points: 5, detail: "5 cada" },
            { kind: "gold", label: "Ouro (11)", points: 11, detail: "1 ponto por moeda" },
            { kind: "mastery", label: "Maestria", points: 20, detail: "escapou da masmorra com um artefato" },
          ],
        }),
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
