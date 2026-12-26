import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const isGitHubPages = Boolean(
  (globalThis as { process?: { env?: Record<string, string> } }).process?.env?.GITHUB_ACTIONS,
);

export default defineConfig({
  base: isGitHubPages ? './' : '/',
  plugins: [react(), tailwindcss()],
});
