import type { Meta, StoryObj } from "@storybook/react-vite";
import { ICON_NAMES } from "../game/iconNames";
import { Icon } from "./Icon";

const meta = {
  title: "Base/Ícones",
  component: Icon,
  args: { name: "dragon" },
} satisfies Meta<typeof Icon>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Um: Story = { args: { className: "h-16 w-16", label: "Dragão" } };

export const Todos: Story = {
  render: () => (
    <ul className="grid grid-cols-4 gap-3 text-xs sm:grid-cols-8">
      {ICON_NAMES.map((name) => (
        <li key={name} className="flex flex-col items-center gap-1 rounded-lg bg-slate-800 p-2">
          <Icon name={name} className="h-10 w-10" />
          <Icon name={name} className="h-4 w-4" />
          {name}
        </li>
      ))}
    </ul>
  ),
};
