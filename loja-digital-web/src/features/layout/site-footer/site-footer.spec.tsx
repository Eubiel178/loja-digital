import { render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { SiteFooter } from './index';

vi.mock('@/components', () => ({
  Container: ({ children }: any) => <div>{children}</div>,
  Text: ({ children }: any) => <p>{children}</p>,
}));

it('renders a contentinfo landmark', () => {
  render(<SiteFooter />);
  expect(screen.getByRole('contentinfo')).toBeInTheDocument();
});
