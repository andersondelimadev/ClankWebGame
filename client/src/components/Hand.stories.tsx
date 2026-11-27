import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import { Hand } from "./Hand";
import { HAND, preview } from "../stories/fixtures";

const meta = {
  title: "Cartas/Mão",
  component: Hand,
  args: { hand: HAND, isMyTurn: true, onPlay: fn(), preview },
} satisfies Meta<typeof Hand>;

export default meta;
type Story = StoryObj<typeof meta>;

export const SuaVez: Story = { args: {} };
export const ForaDaVez: Story = { args: { isMyTurn: false } };
