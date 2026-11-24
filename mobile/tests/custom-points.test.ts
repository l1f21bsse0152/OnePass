import { describe, expect, it } from 'vitest';
import { parseCustomPointAmount } from '../src/utils/pointAmount';

describe('parseCustomPointAmount', () => {
  it('accepts custom positive whole point amounts', () => {
    expect(parseCustomPointAmount('1')).toBe(1);
    expect(parseCustomPointAmount('2750')).toBe(2750);
    expect(parseCustomPointAmount('9007199254740991')).toBe(
      Number.MAX_SAFE_INTEGER
    );
  });

  it.each(['', '0', '-3', '1.5', 'not-a-number', '9007199254740992'])(
    'rejects invalid amount %s',
    (value) => {
      expect(parseCustomPointAmount(value)).toBeNull();
    }
  );
});
