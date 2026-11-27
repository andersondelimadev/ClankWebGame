import type { Meta, StoryObj } from "@storybook/react-vite";
import { ClankCubes } from "./ClankCubes";

const meta = {
  title: "Jogador/Cubos de Clank",
  component: ClankCubes,
  args: { color: "#f472b6" },
} satisfies Meta<typeof ClankCubes>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Poucos: Story = { args: { count: 3 } };
export const Muitos: Story = { args: { count: 17 } };
