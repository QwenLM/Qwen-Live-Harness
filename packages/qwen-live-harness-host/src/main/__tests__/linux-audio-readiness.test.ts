import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { runInNewContext } from 'node:vm';
import ts from 'typescript';

function fixture(platform: NodeJS.Platform) {
  const source = readFileSync(new URL('../index.ts', import.meta.url), 'utf8');
  const tree = ts.createSourceFile(
    'index.ts',
    source,
    ts.ScriptTarget.Latest,
    true,
  );
  const names = [
    'hostDeviceCapabilities',
    'sessionRequiresGlobalShortcut',
    'hostReadinessBlocker',
    'isHostReady',
    'visualSourceReady',
  ];
  const declarations = tree.statements.filter(
    (node) =>
      ts.isFunctionDeclaration(node) &&
      node.name &&
      names.includes(node.name.text),
  );
  assert.equal(declarations.length, names.length);
  const methods = ts.transpileModule(
    declarations.map((node) => node.getText(tree)).join('\n') +
      '\n({' +
      names.join(',') +
      '});',
    { compilerOptions: { target: ts.ScriptTarget.ES2022 } },
  ).outputText;
  const context = {
    nativeServicesActive: true,
    visualInput: {
      source: 'none' as 'none' | 'screen' | 'camera',
      mode: 'on-demand' as const,
    },
    permissions: {
      microphone: 'granted' as 'granted' | 'denied',
      camera: 'not_determined',
      accessibility: 'not_determined',
      screenRecording: 'denied' as 'denied' | 'granted',
    },
    selfChecks: {
      audioInput: true,
      audioOutput: true,
      globalShortcut: false,
      appshot: false as boolean,
    },
    process: { platform },
  };
  const api = runInNewContext(methods, context) as {
    hostDeviceCapabilities: () => {
      screenCapture: boolean;
      appshot: boolean;
      camera: boolean;
      globalShortcut: boolean;
    };
    sessionRequiresGlobalShortcut: () => boolean;
    hostReadinessBlocker: () => string | undefined;
    isHostReady: () => boolean;
    visualSourceReady: (source: string) => boolean;
  };
  return { api, context };
}

describe('Linux audio-only Host readiness', () => {
  it('stays ready without screen, Appshot, or a working shortcut', () => {
    const f = fixture('linux');
    assert.deepEqual(
      { ...f.api.hostDeviceCapabilities() },
      {
        screenCapture: false,
        appshot: false,
        camera: true,
        globalShortcut: true,
      },
    );
    assert.equal(f.api.sessionRequiresGlobalShortcut(), false);
    assert.equal(f.api.visualSourceReady('none'), true);
    assert.equal(f.api.visualSourceReady('screen'), false);
    assert.equal(f.api.hostReadinessBlocker(), undefined);
    assert.equal(f.api.isHostReady(), true);
  });

  it('still fails closed when microphone or audio I/O is missing', () => {
    const microphone = fixture('linux');
    microphone.context.permissions.microphone = 'denied';
    assert.equal(
      microphone.api.hostReadinessBlocker(),
      'microphone_permission',
    );

    const audio = fixture('linux');
    audio.context.selfChecks.audioInput = false;
    assert.equal(audio.api.hostReadinessBlocker(), 'audio_input');
  });

  it('keeps macOS capture Hosts blocked on a missing shortcut', () => {
    const f = fixture('darwin');
    f.context.visualInput = { source: 'screen', mode: 'on-demand' };
    f.context.permissions.screenRecording = 'granted';
    f.context.selfChecks.appshot = true;
    f.context.selfChecks.globalShortcut = false;
    assert.equal(f.api.sessionRequiresGlobalShortcut(), true);
    assert.equal(f.api.hostReadinessBlocker(), 'global_shortcut');
  });

  it('does not reconnect an audio-only call when a non-required shortcut fails', () => {
    const source = readFileSync(
      new URL('../index.ts', import.meta.url),
      'utf8',
    );
    assert.match(
      source,
      /if \(sessionRequiresGlobalShortcut\(\)\) scheduleReadinessReconnect\(\);/u,
    );
    assert.match(
      source,
      /if \(changed && sessionRequiresGlobalShortcut\(\)\)\s+scheduleReadinessReconnect\(\);/u,
    );
  });
});
