import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import { DiscardChoiceModal } from "./DiscardChoiceModal";
import { HAND } from "../stories/fixtures";

const meta = {
  title: "Janelas/Descarte",
  component: DiscardChoiceModal,
  args: { pending: { type: "discard", cardId: "sleight-of-hand", cardName: "Prestidigitação", prompt: "Descarte uma carta pra comprar 2", then: [] }, hand: HAND, onDiscard: fn() },
} satisfies Meta<typeof DiscardChoiceModal>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Prestidigitacao: Story = { args: {} };
