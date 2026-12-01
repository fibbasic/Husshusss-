import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        xBlack: "#000000",
        xCard: "#16181C",
        xBorder: "#2F3336",
        xBlue: "#1D9BF0",
      },
    },
  },
  plugins: [],
};
export default config;
  
