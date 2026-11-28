import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
// base './' makes the built site work from any sub-path (like github.io/repo-name/)
export default defineConfig({ base: './', plugins: [react()] });
