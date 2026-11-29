import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import { WatchBotsPanel } from "./WatchBotsPanel";

const meta = {
  title: "Início/Assistir aos bots",
  component: WatchBotsPanel,
  args: { disabled: false, onWatch: fn() },
} satisfies Meta<typeof WatchBotsPanel>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Pronto: Story = {};
export const Conectando: Story = { args: { disabled: true } };
