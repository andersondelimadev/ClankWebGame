import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import { BotFeed } from "./BotFeed";
import { PLAYERS, preview } from "../stories/fixtures";

const meta = {
  title: "Partida/Jogadas dos bots",
  component: BotFeed,
  args: {
    actor: PLAYERS[1],
    narration: { text: "jogou Cambalear", cardId: "stumble" },
    speed: "normal",
    onSpeedChange: fn(),
    preview,
  },
} satisfies Meta<typeof BotFeed>;

export default meta;
type Story = StoryObj<typeof meta>;

export const CartaJogada: Story = { args: {} };
export const SemCarta: Story = { args: { narration: { text: "andou até a Câmara · levou 1 de dano" } } };
export const Pausado: Story = { args: { speed: "paused" } };
export const AntesDaPrimeiraJogada: Story = { args: { actor: undefined, narration: null } };
export const MesaComDuasPessoas: Story = { args: { onSpeedChange: undefined } };
