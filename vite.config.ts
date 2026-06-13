import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  envPrefix: ["NEXT_PUBLIC_"],
  plugins: [react()],
});
