import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    proxy: {
      // "/api": "http://localhost:5000",
      "/api": "https://doan-nen-tang-e-commerce-fashion-b2c.onrender.com",
    },
  },
});
