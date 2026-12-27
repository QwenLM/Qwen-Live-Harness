/**
 * @license
 * Copyright 2026 Qwen
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, expect, it } from 'vitest';
import type { LiveHostHello } from './types.js';
import {
  effectiveVisualSource,
  hasDeclaredDeviceCapabilities,
  hostSupportsScreenCapture,
  parseHostDeviceCapabilities,
  sessionRequiresGlobalShortcut,
} from './session-capabilities.js';
import { LIVE_HOST_BUNDLE_ID, LIVE_HOST_PROTOCOL_VERSION } from './types.js';

function hello(capabilities?: LiveHostHello['capabilities']): LiveHostHello {
  return {
    type: 'host.hello',
    protocolVersion: LIVE_HOST_PROTOCOL_VERSION,
    hostVersion: '1.0.0',
    bundleId: LIVE_HOST_BUNDLE_ID,
    instanceNonce: 'host_instance_nonce_0001',
    permissions: {
      microphone: 'granted',
      camera: 'granted',
      accessibility: 'granted',
      screenRecording: 'granted',
    },
    selfChecks: {
      audioInput: true,
      audioOutput: true,
      globalShortcut: true,
      appshot: true,
    },
    ...(capabilities ? { capabilities } : {}),
  };
}

describe('session capabilities', () => {
  it('treats a hello without device capabilities as the legacy macOS Host', () => {
    const legacy = hello({ outputAudioEndMarkerV1: true });
    expect(hasDeclaredDeviceCapabilities(legacy)).toBe(false);
    expect(hostSupportsScreenCapture(legacy)).toBe(true);
    expect(sessionRequiresGlobalShortcut(legacy)).toBe(true);
    expect(effectiveVisualSource('screen', legacy)).toBe('screen');
  });

  it('intersects configured vision with declared Host support', () => {
    const linux = hello({
      outputAudioEndMarkerV1: true,
      screenCapture: false,
      appshot: false,
      camera: true,
      globalShortcut: true,
    });
    expect(hasDeclaredDeviceCapabilities(linux)).toBe(true);
    expect(effectiveVisualSource('screen', linux)).toBe('none');
    expect(effectiveVisualSource('camera', linux)).toBe('camera');
    expect(effectiveVisualSource('none', linux)).toBe('none');
    expect(sessionRequiresGlobalShortcut(linux)).toBe(false);
  });

  it('keeps false capabilities as unsupported rather than optional', () => {
    expect(
      parseHostDeviceCapabilities({
        screenCapture: false,
        globalShortcut: false,
      }),
    ).toEqual({ screenCapture: false, globalShortcut: false });
    expect(
      parseHostDeviceCapabilities({ screenCapture: 'yes' }),
    ).toBeUndefined();
  });
});
