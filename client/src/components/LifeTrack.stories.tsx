import type { Meta, StoryObj } from "@storybook/react-vite";
import { LifeTrack } from "./LifeTrack";

const meta = {
  title: "Jogador/Trilha de vida",
  component: LifeTrack,
  args: {},
} satisfies Meta<typeof LifeTrack>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Inteira: Story = { args: { damage: 0 } };
export const Ferido: Story = { args: { damage: 6 } };
export const Nocauteado: Story = { args: { damage: 10 } };
