/**
 * @license
 * Copyright 2026 Qwen
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, expect, it, vi } from 'vitest';
import { ConfigurationError } from '../../configuration-error.js';
import { openRealtimeSession, resolveRealtimeProvider } from './registry.js';

vi.mock('../recovering-session.js', () => ({
  openRecoveringQwenRealtimeSession: vi.fn(async () => ({ kind: 'dashscope' })),
}));

describe('realtime provider registry', () => {
  it('defaults a missing provider to DashScope', () => {
    expect(resolveRealtimeProvider(undefined)).toBe('dashscope');
    expect(resolveRealtimeProvider('')).toBe('dashscope');
    expect(resolveRealtimeProvider('dashscope')).toBe('dashscope');
  });

  it('rejects unimplemented and unknown providers', () => {
    expect(() => resolveRealtimeProvider('local-native')).toThrow(
      ConfigurationError,
    );
    expect(() => resolveRealtimeProvider('local-cascade')).toThrow(
      /not implemented/,
    );
    expect(() => resolveRealtimeProvider('other')).toThrow(/Unknown realtime/);
  });

  it('opens only the DashScope session factory', async () => {
    const config = {
      endpoint: 'wss://example.invalid/realtime',
      apiKey: 'fixture-key',
      model: 'fixture-model',
      callEpoch: 1,
      instructions: 'fixture',
      tools: [],
    };
    await expect(openRealtimeSession('dashscope', config)).resolves.toEqual({
      kind: 'dashscope',
    });
    await expect(
      openRealtimeSession('local-native', config),
    ).rejects.toBeInstanceOf(ConfigurationError);
  });
});
