import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import { ArtifactPanel } from "./ArtifactPanel";

const meta = {
  title: "Painéis/Artefato",
  component: ArtifactPanel,
  // A mesma largura da coluna onde o painel vive na partida.
  decorators: [(Story) => <div className="w-72">{Story()}</div>],
  args: { value: 15, isMyTurn: true, atLimit: false, limit: 1, onTake: fn() },
} satisfies Meta<typeof ArtifactPanel>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Disponivel: Story = { args: {} };
export const NoLimite: Story = { args: { atLimit: true } };
