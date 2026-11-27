import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import { CardDetailModal } from "./CardDetailModal";

const meta = {
  title: "Janelas/Detalhe da carta",
  component: CardDetailModal,
  args: { cardId: "apothecary", onClose: fn() },
} satisfies Meta<typeof CardDetailModal>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Carta: Story = { args: { cardId: "apothecary" } };
export const Monstro: Story = { args: { cardId: "kobold" } };
