import { describe, expect, it } from 'vitest';
import { safeNext } from './safe-next';

describe('safeNext', () => {
  it('blocks open redirects', () => {
    expect(safeNext('/orders')).toBe('/orders');
    expect(safeNext('//evil.com')).toBe('/');
    expect(safeNext('https://evil.com')).toBe('/');
    expect(safeNext(null, '/x')).toBe('/x');
  });
});
