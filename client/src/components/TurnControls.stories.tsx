import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import { TurnControls } from "./TurnControls";
import { player } from "../stories/fixtures";

const meta = {
  title: "Partida/Recursos e turno",
  component: TurnControls,
  args: { me: player(), isMyTurn: true, handCount: 5, onPlayAll: fn(), onEndTurn: fn() },
} satisfies Meta<typeof TurnControls>;

export default meta;
type Story = StoryObj<typeof meta>;

export const ComCartas: Story = { args: {} };
export const PodeTerminar: Story = { args: { handCount: 0 } };
export const ForaDaVez: Story = { args: { isMyTurn: false } };
export const AssistindoUmBot: Story = { args: { watching: true, isMyTurn: false } };
