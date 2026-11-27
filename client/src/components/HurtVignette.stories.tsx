import type { Meta, StoryObj } from "@storybook/react-vite";
import { HurtVignette } from "./HurtVignette";

const meta = { title: "Animações/Clarão de dano", component: HurtVignette } satisfies Meta<typeof HurtVignette>;

export default meta;
export const Golpe: StoryObj<typeof meta> = {};
