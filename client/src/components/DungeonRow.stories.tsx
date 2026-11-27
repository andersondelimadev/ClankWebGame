import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import { DungeonRow } from "./DungeonRow";
import { preview } from "../stories/fixtures";

const meta = {
  title: "Cartas/Masmorra",
  component: DungeonRow,
  // A mesma largura da coluna onde o painel vive na partida.
  decorators: [(Story) => <div className="w-72">{Story()}</div>],
  args: { slots: ["kobold", "sleight-of-hand", "apothecary", "teleporter", "shrine"], isMyTurn: true, onAcquire: fn(), onFight: fn(), preview },
} satisfies Meta<typeof DungeonRow>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Cheia: Story = { args: {} };
export const ComEspacoVazio: Story = { args: { slots: ["kobold", "", "mercenary", "", "goblin"] } };
