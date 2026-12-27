/**
 * @license
 * Copyright 2026 Qwen
 * SPDX-License-Identifier: Apache-2.0
 */

import { ConfigurationError } from '../../configuration-error.js';
import { openRecoveringQwenRealtimeSession } from '../recovering-session.js';
import type {
  QwenRealtimeCallbacks,
  QwenRealtimeConfig,
  QwenRealtimeDeps,
  QwenRealtimeSession,
} from '../realtime-session.js';
import {
  DEFAULT_REALTIME_PROVIDER,
  REALTIME_PROVIDERS,
  type RealtimeProviderId,
} from './types.js';

export {
  DEFAULT_REALTIME_PROVIDER,
  REALTIME_PROVIDERS,
  type RealtimeProviderId,
} from './types.js';

export function isRealtimeProviderId(
  value: unknown,
): value is RealtimeProviderId {
  return (
    typeof value === 'string' &&
    (REALTIME_PROVIDERS as readonly string[]).includes(value)
  );
}

/** Resolve a configured provider id. Missing values keep DashScope. */
export function resolveRealtimeProvider(value: unknown): 'dashscope' {
  if (value === undefined || value === '') return DEFAULT_REALTIME_PROVIDER;
  if (!isRealtimeProviderId(value)) {
    throw new ConfigurationError(
      `Unknown realtime provider: ${JSON.stringify(value)}`,
      'config.realtimeProviderUnknown',
      { provider: String(value) },
    );
  }
  if (value !== 'dashscope') {
    throw new ConfigurationError(
      `Realtime provider ${value} is not implemented`,
      'config.realtimeProviderUnimplemented',
      { provider: value },
    );
  }
  return 'dashscope';
}

export async function openRealtimeSession(
  provider: RealtimeProviderId,
  config: QwenRealtimeConfig,
  callbacks: QwenRealtimeCallbacks = {},
  deps: QwenRealtimeDeps = {},
): Promise<QwenRealtimeSession> {
  if (provider !== 'dashscope') {
    throw new ConfigurationError(
      `Realtime provider ${provider} is not implemented`,
      'config.realtimeProviderUnimplemented',
      { provider },
    );
  }
  return openRecoveringQwenRealtimeSession(config, callbacks, deps);
}
