import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import { ProductCover } from './index';

it('renders a decorative cover hidden from assistive tech', () => {
  render(<ProductCover productId={3} data-testid="cover" />);
  const cover = screen.getByTestId('cover');
  expect(cover).toHaveAttribute('aria-hidden', 'true');
});

it('picks the same icon for the same id (deterministic, no random)', () => {
  const { container: a } = render(<ProductCover productId={11} />);
  const { container: b } = render(<ProductCover productId={11} />);
  expect(a.querySelector('svg')?.outerHTML).toBe(b.querySelector('svg')?.outerHTML);
});
