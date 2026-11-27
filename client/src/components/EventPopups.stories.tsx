import type { Meta, StoryObj } from "@storybook/react-vite";
import { EventPopups } from "./EventPopups";

const meta = {
  title: "Avisos/Todos os tipos",
  component: EventPopups,
  args: { popups: [] },
} satisfies Meta<typeof EventPopups>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Dragao: Story = { args: { popups: [{ id: 1, kind: "dragon", icon: "🐉", text: "O dragão atacou! 3 cubo(s) sorteado(s): Ana levou(aram) dano (2 preto(s))." }] } };
export const Pilha: Story = { args: {
    popups: [
      { id: 1, kind: "damage", icon: "⚔️", text: "Ana levou 2 de dano passando por um túnel com monstro." },
      { id: 2, kind: "artifact", icon: "💎", text: "Ana pegou um artefato (15 pontos)!" },
      { id: 3, kind: "knockout", icon: "💀", text: "Bia foi nocauteado!" },
    ],
  } };
