import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import { LobbyScreen } from "./LobbyScreen";
import { room } from "../stories/fixtures";

const meta = {
  title: "Telas/Sala de espera",
  component: LobbyScreen,
  args: { roomCode: "4827", mySessionId: "ana", snapshot: room(), onToggleReady: fn(), onAddBot: fn(), onRemoveBot: fn(), onSetColor: fn(), onSetBotLevel: fn(), onStartGame: fn(), onLeave: fn() },
} satisfies Meta<typeof LobbyScreen>;

export default meta;
type Story = StoryObj<typeof meta>;

export const ComBot: Story = { args: {} };
