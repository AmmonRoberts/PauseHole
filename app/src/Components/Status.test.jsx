import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import Status from './Status.jsx';

vi.mock('react-tooltip', () => ({
	Tooltip: ({ anchorSelect, children }) => <div data-testid="tooltip" data-anchor={anchorSelect}>{children}</div>,
}));

describe('Status', () => {
	it('removes the address scheme and displays the status', () => {
		render(<Status address="https://pihole.test:8080" status="enabled" />);

		expect(screen.getByRole('heading', { name: 'pihole.test:8080' })).toBeInTheDocument();
		expect(screen.getByText('enabled')).toBeInTheDocument();
		expect(screen.queryByTestId('tooltip')).not.toBeInTheDocument();
	});

	it('shows the error message using a normalized tooltip anchor', () => {
		const { container } = render(<Status address="http://pihole.test:8080" status="error" errorMessage="Cannot connect" />);

		const tooltip = screen.getByTestId('tooltip');
		expect(tooltip).toHaveTextContent('Cannot connect');
		expect(tooltip).toHaveAttribute('data-anchor', '.my-anchor-element-pihole_test_8080');
		expect(container.querySelector('.my-anchor-element-pihole_test_8080')).toBeInTheDocument();
	});
});