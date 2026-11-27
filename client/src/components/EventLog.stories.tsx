import type { Meta, StoryObj } from "@storybook/react-vite";
import { EventLog } from "./EventLog";

const meta = {
  title: "Painéis/Registro",
  component: EventLog,
  // A mesma largura da coluna onde o painel vive na partida.
  decorators: [(Story) => <div className="w-64">{Story()}</div>],
  args: {},
} satisfies Meta<typeof EventLog>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Vazio: Story = { args: { log: [] } };
export const ComEventos: Story = { args: { log: ["A partida começou.", "Ana jogou Furtar.", "O dragão atacou!"] } };
