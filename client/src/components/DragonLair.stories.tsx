import type { Meta, StoryObj } from "@storybook/react-vite";
import { DragonLair } from "./DragonLair";

const meta = {
  title: "Início/Covil do dragão",
  component: DragonLair,
  args: { className: "mx-auto w-full max-w-md" },
} satisfies Meta<typeof DragonLair>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Cena: Story = {};
