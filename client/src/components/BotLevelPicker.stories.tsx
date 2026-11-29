import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import { BotLevelPicker } from "./BotLevelPicker";

const meta = {
  title: "Sala/Nível dos bots",
  component: BotLevelPicker,
  args: { level: "mixed", onChange: fn() },
} satisfies Meta<typeof BotLevelPicker>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Misto: Story = { args: {} };
export const Ousado: Story = { args: { level: "bold" } };
