import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import App from './App.jsx';

const mocks = vi.hoisted(() => ({
	get: vi.fn(),
	post: vi.fn(),
	success: vi.fn(),
	error: vi.fn(),
}));

vi.mock('axios', () => ({ default: { get: mocks.get, post: mocks.post } }));
vi.mock('./config', () => ({ getConfig: () => ({ PauseHoleBackendAddress: 'http://backend.test' }) }));
vi.mock('react-toastify', () => ({
	ToastContainer: () => null,
	toast: { success: mocks.success, error: mocks.error },
}));
vi.mock('react-tooltip', () => ({ Tooltip: ({ children }) => <div>{children}</div> }));

const enabled = [{ address: 'http://pihole.test', status: 'enabled' }];
const disabled = [{ address: 'http://pihole.test', status: 'disabled' }];

describe('App', () => {
	beforeEach(() => {
		vi.clearAllMocks();
		mocks.get.mockResolvedValue({ data: enabled });
		mocks.post.mockResolvedValue({ data: disabled });
	});

	it('loads and displays Pi-hole status', async () => {
		render(<App />);

		expect(await screen.findByText('pihole.test')).toBeInTheDocument();
		expect(screen.getByText('enabled')).toBeInTheDocument();
		expect(mocks.get).toHaveBeenCalledWith('http://backend.test/status');
	});

	it('pauses for the entered duration and displays the returned status', async () => {
		render(<App />);
		await screen.findByText('enabled');
		fireEvent.change(screen.getByLabelText('How long (in minutes)?'), { target: { value: '12' } });
		fireEvent.click(screen.getByRole('button', { name: 'Disable' }));

		expect(await screen.findByText('disabled')).toBeInTheDocument();
		expect(mocks.post).toHaveBeenCalledWith('http://backend.test/pause?minutes=12');
		expect(mocks.success).toHaveBeenCalledWith('PiHoles disabled for 12 minutes.', expect.any(Object));
	});

	it('uses the selected quick-pause duration immediately', async () => {
		render(<App />);
		await screen.findByText('enabled');
		fireEvent.click(screen.getByText('30 min'));

		expect(await screen.findByText('disabled')).toBeInTheDocument();
		expect(mocks.post).toHaveBeenCalledWith('http://backend.test/pause?minutes=30');
		expect(screen.getByLabelText('How long (in minutes)?')).toHaveValue('30');
	});

	it('enables Pi-holes and shows the updated status', async () => {
		mocks.get.mockResolvedValue({ data: disabled });
		mocks.post.mockResolvedValue({ data: enabled });
		render(<App />);
		await screen.findByText('disabled');
		fireEvent.click(screen.getByRole('button', { name: 'Enable' }));

		expect(await screen.findByText('enabled')).toBeInTheDocument();
		expect(mocks.post).toHaveBeenCalledWith('http://backend.test/unpause');
		expect(mocks.success).toHaveBeenCalledWith('PiHoles enabled.', expect.any(Object));
	});

	it('reports a pause request failure and retains the previous status', async () => {
		mocks.post.mockRejectedValue(new Error('offline'));
		const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
		try {
			render(<App />);
			await screen.findByText('enabled');
			fireEvent.click(screen.getByRole('button', { name: 'Disable' }));

			await waitFor(() => expect(mocks.error).toHaveBeenCalledWith('Error disabling PiHoles.', expect.any(Object)));
			expect(screen.getByText('enabled')).toBeInTheDocument();
		} finally {
			consoleError.mockRestore();
		}
	});
});