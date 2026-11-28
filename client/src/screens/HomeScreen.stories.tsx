import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import { HomeScreen } from "./HomeScreen";

const meta = {
  title: "Telas/Início",
  component: HomeScreen,
  args: { name: "", joinCode: "", connecting: false, error: null, onNameChange: fn(), onJoinCodeChange: fn(), onCreate: fn(), onJoin: fn(), onWatch: fn() },
} satisfies Meta<typeof HomeScreen>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Vazia: Story = { args: {} };
export const ComErro: Story = { args: { name: "Ana", joinCode: "0000", error: "Sala não encontrada." } };
