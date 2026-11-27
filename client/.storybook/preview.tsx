import type { Preview } from "@storybook/react-vite";
import "../src/index.css";

const preview: Preview = {
  parameters: { layout: "fullscreen" },
  decorators: [
    (Story) => (
      <div className="min-h-dvh bg-slate-950 p-4 text-slate-100">
        <Story />
      </div>
    ),
  ],
};

export default preview;
