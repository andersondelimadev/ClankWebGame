import type { Meta, StoryObj } from "@storybook/react-vite";
import { DragonPanel } from "./DragonPanel";

const meta = {
  title: "Painéis/Dragão",
  component: DragonPanel,
  // A mesma largura da coluna onde o painel vive na partida.
  decorators: [(Story) => <div className="w-64">{Story()}</div>],
  args: { rageTrack: 3, blackCubes: 24, playerClank: 5 },
} satisfies Meta<typeof DragonPanel>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Calmo: Story = { args: { rageTrack: 1, playerClank: 2 } };
export const Furioso: Story = { args: { rageTrack: 7, playerClank: 30, blackCubes: 6 } };
