import type { Meta, StoryObj } from "@storybook/react-vite";
import { Avatar } from "./Avatar";

const meta = {
  title: "Jogador/Avatar",
  component: Avatar,
  args: { name: "Ana", color: "#38bdf8" },
} satisfies Meta<typeof Avatar>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Pequeno: Story = { args: { size: "sm" } };
export const Medio: Story = { args: { size: "md" } };
