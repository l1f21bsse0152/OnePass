import { describe, expect, it, vi } from 'vitest';

import { goBackOr } from '../src/navigation/backNavigation';

describe('goBackOr', () => {
  it('uses the navigation history when available', () => {
    const navigation = {
      canGoBack: vi.fn(() => true),
      goBack: vi.fn(),
    };
    const fallback = vi.fn();

    goBackOr(navigation, fallback);

    expect(navigation.goBack).toHaveBeenCalledOnce();
    expect(fallback).not.toHaveBeenCalled();
  });

  it('uses the screen fallback when there is no navigation history', () => {
    const navigation = {
      canGoBack: vi.fn(() => false),
      goBack: vi.fn(),
    };
    const fallback = vi.fn();

    goBackOr(navigation, fallback);

    expect(navigation.goBack).not.toHaveBeenCalled();
    expect(fallback).toHaveBeenCalledOnce();
  });
});
