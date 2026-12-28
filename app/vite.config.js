import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(() => {
	return {
		build: {
			outDir: 'build',
		},
		server: {
			port: process.env.PORT ? Number(process.env.PORT) : undefined,
			strictPort: Boolean(process.env.PORT),
		},
		plugins: [react()],
	};
});