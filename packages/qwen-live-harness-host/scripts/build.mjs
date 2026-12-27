import { cpSync, existsSync, mkdirSync, realpathSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build as esbuild } from 'esbuild';
import { build as viteBuild } from 'vite';
import {
  hostProcessBoundary,
  rendererProcessBoundary,
} from './process-boundary.mjs';

const appDir = dirname(dirname(fileURLToPath(import.meta.url)));
const distDir = join(appDir, 'dist');
const liveTextAlias = {
  'qwen-live-harness/lifecycle': join(
    appDir,
    '../qwen-live-harness/src/lifecycle.ts',
  ),
  'qwen-live-harness/startup': join(
    appDir,
    '../qwen-live-harness/src/startup.ts',
  ),
  'qwen-live-harness/subagents': join(
    appDir,
    '../qwen-live-harness/src/subagents/types.ts',
  ),
  'qwen-live-harness/voice-sample': join(
    appDir,
    '../qwen-live-harness/src/voice-sample.ts',
  ),
  'qwen-live-harness/i18n': join(
    appDir,
    '../qwen-live-harness/src/i18n/messages.ts',
  ),
};
rmSync(distDir, { recursive: true, force: true });
mkdirSync(distDir, { recursive: true });

const nodeIncludeCandidates = [
  process.env['NODE_INCLUDE_DIR'],
  join(dirname(dirname(realpathSync(process.execPath))), 'include', 'node'),
  '/opt/homebrew/include/node',
  '/usr/local/include/node',
].filter(Boolean);
const nodeInclude = nodeIncludeCandidates.find((candidate) =>
  existsSync(join(candidate, 'node_api.h')),
);
if (process.platform === 'darwin') {
  if (!nodeInclude) {
    throw new Error(
      'Building Qwen Live Harness Host Appshot requires macOS Node headers.',
    );
  }
  const nativeDirectory = join(distDir, 'native');
  mkdirSync(nativeDirectory, { recursive: true });
  const clang = execFileSync('/usr/bin/xcrun', ['--find', 'clang++'], {
    encoding: 'utf8',
  }).trim();
  const macosSdk = execFileSync('/usr/bin/xcrun', ['--show-sdk-path'], {
    encoding: 'utf8',
  }).trim();
  execFileSync(
    clang,
    [
      '-std=c++20',
      '-fobjc-arc',
      '-fblocks',
      '-bundle',
      '-undefined',
      'dynamic_lookup',
      '-mmacosx-version-min=12.0',
      '-isysroot',
      macosSdk,
      '-arch',
      'arm64',
      '-arch',
      'x86_64',
      '-I',
      nodeInclude,
      join(appDir, 'src', 'native', 'appshot.mm'),
      '-framework',
      'AppKit',
      '-framework',
      'ApplicationServices',
      '-framework',
      'ColorSync',
      '-framework',
      'ImageIO',
      '-framework',
      'ScreenCaptureKit',
      '-o',
      join(nativeDirectory, 'qwen-live-harness-appshot.node'),
    ],
    { stdio: 'inherit' },
  );
} else if (process.platform !== 'linux') {
  throw new Error('Building Qwen Live Harness Host requires macOS or Linux.');
}

await esbuild({
  entryPoints: [join(appDir, 'src', 'main', 'index.ts')],
  plugins: [hostProcessBoundary({ allowDaemonStartup: true })],
  alias: liveTextAlias,
  bundle: true,
  platform: 'node',
  target: 'node22',
  format: 'cjs',
  outfile: join(distDir, 'main.cjs'),
  external: ['electron'],
  sourcemap: true,
});

await esbuild({
  entryPoints: [join(appDir, 'src', 'preload', 'index.ts')],
  plugins: [hostProcessBoundary()],
  alias: liveTextAlias,
  bundle: true,
  platform: 'node',
  target: 'node22',
  format: 'cjs',
  outfile: join(distDir, 'preload.cjs'),
  external: ['electron'],
  sourcemap: true,
});

await viteBuild({
  configFile: join(appDir, 'vite.config.ts'),
  plugins: [rendererProcessBoundary()],
});
cpSync(
  join(appDir, 'resources', 'audio-input-worklet.js'),
  join(distDir, 'renderer', 'audio-input-worklet.js'),
);
await esbuild({
  entryPoints: [join(appDir, 'src', 'preload', 'subagents.ts')],
  plugins: [hostProcessBoundary()],
  bundle: true,
  platform: 'node',
  target: 'node22',
  format: 'cjs',
  outfile: join(distDir, 'subagents-preload.cjs'),
  external: ['electron'],
  sourcemap: true,
});

const license = join(appDir, '..', '..', 'LICENSE');
cpSync(license, join(distDir, 'LICENSE'));
cpSync(join(appDir, 'resources', 'icon.icns'), join(distDir, 'icon.icns'));
cpSync(join(appDir, 'resources', 'icon.png'), join(distDir, 'icon.png'));
