import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import { Reserve } from "./Reserve";
import { preview } from "../stories/fixtures";

const meta = {
  title: "Cartas/Reserva",
  component: Reserve,
  // A mesma largura da coluna onde o painel vive na partida.
  decorators: [(Story) => <div className="w-72">{Story()}</div>],
  args: { remainingByCard: { mercenary: 15, explore: 14, "secret-tome": 12, goblin: 1 }, isMyTurn: true, onAcquire: fn(), preview },
} satisfies Meta<typeof Reserve>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Disponivel: Story = { args: {} };
export const Esgotada: Story = { args: { remainingByCard: { mercenary: 0, explore: 0 } } };
