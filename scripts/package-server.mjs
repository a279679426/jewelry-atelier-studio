// PRIVATE archive requested by the owner. Never publish or commit its output.
import { checks } from './test.mjs';
import { mkdir, mkdtemp, readFile, writeFile, copyFile, chmod } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { readConfig, publicConfig } from './local-config.mjs';
const project = fileURLToPath(new URL('../', import.meta.url));
const destination = fileURLToPath(new URL('../../部署交付/', import.meta.url));
const config = await readConfig(),
  pub = publicConfig(config);
if (!config.AGNES_API_KEY?.trim()) throw new Error('Missing private key. Package not produced.');
await mkdir(destination, { recursive: true, mode: 0o700 });
const stage = await mkdtemp(join(destination, 'private-jewelry-'));
await chmod(stage, 0o700);
const root = join(stage, 'jewelry-studio');
await mkdir(root, { mode: 0o700 });
const files = [
  'DEPLOY.md',
  'start-server.bat',
  'configure-keys.bat',
  'worker/index.js',
  'worker/master-media.js',
  'worker/studio-client.js',
  'worker/collection-request.js',
  'worker/gallery-batches.js',
  'worker/design-parameters.js',
  'scripts/image-dimensions.mjs',
  'scripts/server.mjs',
  'scripts/public-response.mjs',
  'scripts/model-service.mjs',
  'scripts/agnes-config.mjs',
  'scripts/local-config.mjs',
  'scripts/collection-rules.mjs',
  'scripts/test.mjs',
  ...checks.map((name) => 'scripts/' + name),
];
for (const file of files) {
  await mkdir(join(root, file, '..'), { recursive: true });
  if (file.endsWith('.bat'))
    await writeFile(
      join(root, file),
      (await readFile(join(project, file), 'utf8')).replace(/\r?\n/g, '\r\n'),
    );
  else await copyFile(join(project, file), join(root, file));
}
const env = {
  AGNES_API_KEY: config.AGNES_API_KEY,
  AGNES_TEXT_API_URL: pub.text.url,
  AGNES_TEXT_MODEL: pub.text.model,
  AGNES_IMAGE_API_URL: pub.image.url,
  AGNES_IMAGE_MODEL: pub.image.model,
  HOST: '127.0.0.1',
  PORT: '11144',
  PUBLIC_ORIGIN: 'https://jwel.hxd.red',
};
await writeFile(
  join(root, '.env.local'),
  Object.entries(env)
    .map(([k, v]) => k + '=' + v)
    .join('\n') + '\n',
  { mode: 0o600 },
);
await writeFile(
  join(root, 'package.json'),
  JSON.stringify(
    {
      name: 'jewelry-studio-private',
      private: true,
      type: 'module',
      engines: { node: '>=22' },
      scripts: { start: 'node scripts/server.mjs', test: 'node scripts/test.mjs' },
    },
    null,
    2,
  ) + '\n',
);
const archive = stage + '.zip';
const packed = spawnSync('/usr/bin/zip', ['-q', '-r', archive, 'jewelry-studio'], {
  cwd: stage,
  encoding: 'utf8',
});
if (packed.status !== 0) throw new Error('ZIP packaging failed.');
await chmod(archive, 0o600);
console.log(JSON.stringify({ archive, folder: root, containsPrivateKey: true, files: files.length + 2 }));
