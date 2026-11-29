import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import { PickModal } from "./PickModal";

const meta = {
  title: "Decisões/Apontar um alvo",
  component: PickModal,
  args: {
    pending: {
      type: "pick",
      cardId: "dragon-shrine",
      cardName: "Altar do Dragão",
      prompt: "Escolha uma carta para jogar fora",
      targets: [
        { kind: "ownCard", zone: "playedThisTurn", cardId: "sidestep" },
        { kind: "ownCard", zone: "discardPile", cardId: "stumble" },
        { kind: "ownCard", zone: "discardPile", cardId: "burgle" },
      ],
    },
    onPick: fn(),
  },
} satisfies Meta<typeof PickModal>;

export default meta;
type Story = StoryObj<typeof meta>;

export const JogarForaUmaCarta: Story = { args: {} };
export const SalaDoSegredo: Story = {
  args: {
    pending: {
      type: "pick",
      cardId: "wand-of-wind",
      cardName: "Varinha do Vento",
      prompt: "Escolha a sala vizinha do Segredo",
      targets: [{ kind: "room", roomId: "room-41" }, { kind: "room", roomId: "room-42" }],
    },
  },
};
