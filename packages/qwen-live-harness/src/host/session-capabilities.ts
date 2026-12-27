/**
 * @license
 * Copyright 2026 Qwen
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Device capabilities describe what a connected Host supports.
 * Session requirements describe what the current call needs.
 * Self-checks describe what currently works.
 *
 * A capability of false means unsupported, not "optional".
 */

import type { LiveHostHello, LiveVisualSource } from './types.js';

export const HOST_DEVICE_CAPABILITY_KEYS = [
  'screenCapture',
  'appshot',
  'camera',
  'globalShortcut',
] as const;

export type HostDeviceCapabilityKey =
  (typeof HOST_DEVICE_CAPABILITY_KEYS)[number];

export type HostDeviceCapabilities = Partial<
  Record<HostDeviceCapabilityKey, boolean>
>;

export function hasDeclaredDeviceCapabilities(
  hello: LiveHostHello | undefined,
): boolean {
  const capabilities = hello?.capabilities;
  if (!capabilities) return false;
  return HOST_DEVICE_CAPABILITY_KEYS.some(
    (key) => typeof capabilities[key] === 'boolean',
  );
}

export function hostSupportsScreenCapture(
  hello: LiveHostHello | undefined,
): boolean {
  if (!hello) return false;
  if (!hasDeclaredDeviceCapabilities(hello)) return true;
  return hello.capabilities?.screenCapture === true;
}

export function hostSupportsAppshot(hello: LiveHostHello | undefined): boolean {
  if (!hello) return false;
  if (!hasDeclaredDeviceCapabilities(hello)) return true;
  return hello.capabilities?.appshot === true;
}

export function hostSupportsCamera(hello: LiveHostHello | undefined): boolean {
  if (!hello) return false;
  if (!hasDeclaredDeviceCapabilities(hello)) return true;
  return hello.capabilities?.camera === true;
}

export function hostSupportsGlobalShortcut(
  hello: LiveHostHello | undefined,
): boolean {
  if (!hello) return false;
  if (!hasDeclaredDeviceCapabilities(hello)) return true;
  return hello.capabilities?.globalShortcut === true;
}

/**
 * Effective visual source is a property of this session: configured preference
 * intersected with the connected Host, not with the daemon OS.
 */
export function effectiveVisualSource(
  configured: LiveVisualSource,
  hello: LiveHostHello | undefined,
): LiveVisualSource {
  if (configured === 'none') return 'none';
  if (!hello) return configured;
  if (configured === 'screen') {
    return hostSupportsScreenCapture(hello) ? 'screen' : 'none';
  }
  if (configured === 'camera') {
    return hostSupportsCamera(hello) ? 'camera' : 'none';
  }
  return 'none';
}

/** Desktop Hosts that can capture the screen still require a working shortcut. */
export function sessionRequiresGlobalShortcut(
  hello: LiveHostHello | undefined,
): boolean {
  if (!hello) return true;
  if (!hasDeclaredDeviceCapabilities(hello)) return true;
  return hostSupportsScreenCapture(hello) || hostSupportsAppshot(hello);
}

export function parseHostDeviceCapabilities(
  value: unknown,
): HostDeviceCapabilities | undefined {
  if (value === undefined) return {};
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    return undefined;
  }
  const record = value as Record<string, unknown>;
  const parsed: HostDeviceCapabilities = {};
  for (const key of HOST_DEVICE_CAPABILITY_KEYS) {
    const field = record[key];
    if (field === undefined) continue;
    if (typeof field !== 'boolean') return undefined;
    parsed[key] = field;
  }
  return parsed;
}
