import { vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import NotFound from './NotFound';

test('renders 404 page', () => {
    render(
        <MemoryRouter>
            <NotFound />
        </MemoryRouter>
    );
    expect(screen.getByText('404 — Page Not Found')).toBeInTheDocument();
});