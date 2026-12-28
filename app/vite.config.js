import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(() => {
	if (process.env.VITEST && process.versions.bun) {
		throw new Error('Frontend tests require Node.js on PATH for Vitest. Install Node.js 20.19.x or 22.12+, then run bun run test again.');
	}

	return {
		build: {
			outDir: 'build',
		},
		server: {
			port: process.env.PORT ? Number(process.env.PORT) : undefined,
			strictPort: Boolean(process.env.PORT),
		},
		test: {
			environment: 'jsdom',
			setupFiles: ['./src/setupTests.js'],
		},
		plugins: [react()],
	};
});