import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./lib/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          DEFAULT: "#0E4F4A",
          dark: "#093834",
          light: "#E6F2F1",
        },
        verdict: {
          okText: "#1B8A4B",
          okBg: "#DDF3E5",
          warnText: "#B7791F",
          warnBg: "#FBEBC8",
          badText: "#C2372F",
          badBg: "#F9DAD7",
        },
      },
    },
  },
  plugins: [],
};
export default config;
