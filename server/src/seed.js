import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));

export function loadSeed() {
  const file = path.join(here, 'data', 'seed.json');
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}
