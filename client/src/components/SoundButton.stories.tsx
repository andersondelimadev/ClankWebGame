import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import { SoundButton } from "./SoundButton";

const meta = {
  title: "Base/Botão de som",
  component: SoundButton,
  args: { level: "normal", onClick: fn(), className: "rounded-lg bg-slate-800 p-3" },
} satisfies Meta<typeof SoundButton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Normal: Story = {};
export const Baixo: Story = { args: { level: "low" } };
export const Desligado: Story = { args: { level: "off" } };
