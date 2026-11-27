import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import { WelcomeModal } from "./WelcomeModal";

const meta = {
  title: "Janelas/Boas-vindas",
  component: WelcomeModal,
  args: { onClose: fn() },
} satisfies Meta<typeof WelcomeModal>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Tutorial: Story = { args: {} };
