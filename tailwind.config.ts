import type { Config } from "tailwindcss";
export default {
  content: ["./src/**/*.{ts,tsx}"],
  theme: { extend: {
    colors: { ink: "#0a0a0a", panel: "#141414", line: "#2a2a2a", bone: "#ece8e1", mute: "#8d8a85", flame: "#ff6a2b" },
    fontFamily: { display: ["var(--f-display)"], body: ["var(--f-body)"], script: ["var(--f-script)"] },
  } },
} satisfies Config;
