import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import { MarketPanel } from "./MarketPanel";

const meta = {
  title: "Painéis/Mercado",
  component: MarketPanel,
  // A mesma largura da coluna onde o painel vive na partida.
  decorators: [(Story) => <div className="w-72">{Story()}</div>],
  args: { keys: 2, backpacks: 2, crowns: [10, 9, 8], hasKey: false, hasBackpack: false, isMyTurn: true, onBuy: fn() },
} satisfies Meta<typeof MarketPanel>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Aberto: Story = { args: {} };
export const JaComprou: Story = { args: { hasKey: true, backpacks: 0 } };
