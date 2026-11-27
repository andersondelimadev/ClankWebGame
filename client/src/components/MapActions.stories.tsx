import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import { MapActions } from "./MapActions";

const meta = {
  title: "Partida/Ações do mapa",
  component: MapActions,
  args: { teleportCardName: undefined, canLeaveDungeon: false, isMyTurn: true, onLeaveDungeon: fn() },
} satisfies Meta<typeof MapActions>;

export default meta;
type Story = StoryObj<typeof meta>;

export const SairDaMasmorra: Story = { args: { canLeaveDungeon: true } };
export const Teleporte: Story = { args: { teleportCardName: "Teleportador" } };
export const Ambos: Story = { args: { canLeaveDungeon: true, teleportCardName: "Teleportador" } };
