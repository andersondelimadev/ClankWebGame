import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import { ChoiceModal } from "./ChoiceModal";

const meta = {
  title: "Janelas/Escolha",
  component: ChoiceModal,
  args: {
    choice: {
      type: "choice",
      cardId: "apothecary",
      cardName: "Boticário",
      options: [
        { icon: "swords", amount: 3, label: "Swords +3", actions: [] },
        { icon: "gold", amount: 2, label: "Moedas +2", actions: [] },
        { icon: "heal", amount: 1, label: "Cura 1", actions: [] },
      ],
    },
    onChoose: fn(),
  },
} satisfies Meta<typeof ChoiceModal>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Boticario: Story = { args: {} };
