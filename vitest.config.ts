import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { defineConfig } from 'vitest/config';

// Tests must never read or write the developer's real ~/.formwork registry.
const home = mkdtempSync(join(tmpdir(), 'fw-test-home-'));

export default defineConfig({ test: { env: { FORMWORK_HOME: home } } });
