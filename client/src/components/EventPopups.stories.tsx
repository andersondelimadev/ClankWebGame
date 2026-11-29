import type { Meta, StoryObj } from "@storybook/react-vite";
import { EventPopups } from "./EventPopups";

const meta = {
  title: "Avisos/Todos os tipos",
  component: EventPopups,
  args: { popups: [] },
} satisfies Meta<typeof EventPopups>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Dragao: Story = { args: { popups: [{ id: 1, kind: "dragon", icon: "dragon", text: "O dragão atacou! 3 cubos sorteados (2 do dragão). Sofreram dano: Ana 1." }] } };
export const Pilha: Story = { args: {
    popups: [
      { id: 1, kind: "damage", icon: "swords", text: "Ana levou 2 de dano passando por um túnel com monstro." },
      { id: 2, kind: "artifact", icon: "artifact", text: "Ana pegou um artefato (15 pontos)!" },
      { id: 3, kind: "knockout", icon: "skull", text: "Bia foi nocauteado!" },
    ],
  } };
