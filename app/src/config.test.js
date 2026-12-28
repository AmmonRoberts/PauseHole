import { afterEach, describe, expect, it, vi } from 'vitest';

afterEach(() => {
	vi.unstubAllGlobals();
	vi.resetModules();
});

describe('frontend configuration', () => {
	it('throws when read before loading', async () => {
		const { getConfig } = await import('./config');
		expect(() => getConfig()).toThrow('Config not loaded. Call loadConfig() first.');
	});

	it('loads config once and returns the cached value', async () => {
		const config = { PauseHoleBackendAddress: 'http://backend.test' };
		const fetchMock = vi.fn().mockResolvedValue({ json: async () => config });
		vi.stubGlobal('fetch', fetchMock);
		const { loadConfig, getConfig } = await import('./config');

		expect(await loadConfig()).toEqual(config);
		expect(await loadConfig()).toEqual(config);
		expect(getConfig()).toEqual(config);
		expect(fetchMock).toHaveBeenCalledTimes(1);
		expect(fetchMock).toHaveBeenCalledWith('/config.json');
	});

	it('propagates fetch failures and allows a later retry', async () => {
		const config = { PauseHoleBackendAddress: 'http://backend.test' };
		const fetchMock = vi.fn()
			.mockRejectedValueOnce(new Error('offline'))
			.mockResolvedValueOnce({ json: async () => config });
		vi.stubGlobal('fetch', fetchMock);
		const { loadConfig } = await import('./config');

		await expect(loadConfig()).rejects.toThrow('offline');
		expect(await loadConfig()).toEqual(config);
		expect(fetchMock).toHaveBeenCalledTimes(2);
	});
});