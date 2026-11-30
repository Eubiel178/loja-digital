import { describe, expect, it } from 'vitest';
import { extractMessages } from './errors';

describe('extractMessages', () => {
  it('handles string, array and fallback', () => {
    expect(extractMessages({ message: 'x' })).toEqual(['x']);
    expect(extractMessages({ message: ['a', 'b'] })).toEqual(['a', 'b']);
    expect(extractMessages(null, 'f')).toEqual(['f']);
  });
});
