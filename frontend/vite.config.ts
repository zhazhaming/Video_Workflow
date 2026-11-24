import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

const proxy = {
  "/api": {
    target: "http://127.0.0.1:8000",
    changeOrigin: true,
    // AI 选题/文案生成可能跑 180s+，代理不能按默认超时掐断
    timeout: 600_000,
    proxyTimeout: 600_000,
  },
};

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    host: true, // 监听局域网：飞书卡片里的链接（http://<局域网IP>:5173）要从手机打开
    allowedHosts: ["zhazha.online", ".zhazha.online"],
    proxy,
  },
  // vite preview：服务生产构建（dist），供 SSH 反向隧道暴露到公网服务器时使用
  preview: {
    port: 5173,
    host: true,
    allowedHosts: ["zhazha.online", ".zhazha.online"],
    proxy,
  },
});
