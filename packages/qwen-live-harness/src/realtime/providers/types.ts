/**
 * @license
 * Copyright 2026 Qwen
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Session contract used by the live orchestrator. Providers implement the
 * existing Qwen realtime session surface; this module does not narrow it.
 */

export type {
  QwenRealtimeCallbacks as RealtimeCallbacks,
  QwenRealtimeConfig as RealtimeConfig,
  QwenRealtimeDeps as RealtimeDeps,
  QwenRealtimeSession as RealtimeSession,
} from '../realtime-session.js';

export const REALTIME_PROVIDERS = [
  'dashscope',
  'local-native',
  'local-cascade',
] as const;

export type RealtimeProviderId = (typeof REALTIME_PROVIDERS)[number];

export const DEFAULT_REALTIME_PROVIDER = 'dashscope' as const;
