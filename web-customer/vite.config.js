import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// web-admin chạy cổng 5173, web khách hàng chạy 5174
export default defineConfig({
  plugins: [react()],
  server: { port: 5174 }
});
