import type { Config } from "tailwindcss";
const config: Config = { content: ["./app/**/*.{js,ts,jsx,tsx,mdx}"], theme: { extend: { colors: { ink: "#171717", lime: "#D7FF64", paper: "#F7F7F2" }, fontFamily: { sans: ["Arial", "sans-serif"] } } }, plugins: [] };
export default config;
