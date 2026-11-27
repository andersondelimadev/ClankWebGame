import type { Meta, StoryObj } from "@storybook/react-vite";
import { PlayerList } from "./PlayerList";
import { PLAYERS } from "../stories/fixtures";

const meta = {
  title: "Painéis/Jogadores",
  component: PlayerList,
  // A mesma largura da coluna onde o painel vive na partida.
  decorators: [(Story) => <div className="w-64">{Story()}</div>],
  args: { players: PLAYERS, currentPlayerId: "ana" },
} satisfies Meta<typeof PlayerList>;

export default meta;
type Story = StoryObj<typeof meta>;

export const TresJogadores: Story = { args: {} };
