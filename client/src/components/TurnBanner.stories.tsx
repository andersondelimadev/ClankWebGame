import type { Meta, StoryObj } from "@storybook/react-vite";
import { TurnBanner } from "./TurnBanner";
import { PLAYERS } from "../stories/fixtures";

const meta = {
  title: "Partida/Faixa do turno",
  component: TurnBanner,
  args: { isMyTurn: true, currentPlayerId: "bot-1", currentPlayer: PLAYERS[1], turnNumber: 3 },
} satisfies Meta<typeof TurnBanner>;

export default meta;
type Story = StoryObj<typeof meta>;

export const SuaVez: Story = { args: { isMyTurn: true } };
export const VezDeOutro: Story = { args: { isMyTurn: false } };
