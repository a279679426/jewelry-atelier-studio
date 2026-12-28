// Explicit allowlist. Live checks send real requests and must never run here.
import { spawnSync } from 'node:child_process';
import { existsSync, realpathSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const checks = [
  'check',
  'check-collection-form',
  'check-collection-request',
  'check-config',
  'check-design-parameters',
  'check-gallery-batches',
  'check-local-models',
  'check-master-lenses',
  'check-public-privacy',
  'check-server',
].map((name) => name + '.mjs');

if (
  process.argv[1] &&
  existsSync(process.argv[1]) &&
  realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))
) {
  for (const file of checks) {
    const result = spawnSync(process.execPath, [fileURLToPath(new URL(file, import.meta.url))], {
      stdio: 'inherit',
    });
    if (result.error) throw result.error;
    if (result.status !== 0) process.exit(result.status || 1);
  }
  console.log('Passed ' + checks.length + ' offline checks.');
}
