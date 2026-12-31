import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { TABLE_NAMES, buildConfigFromTables } from './config.mjs';

export { TABLE_NAMES, buildConfigFromTables };

export function loadTablesFromDir(tablesDir) {
  const tables = {};
  for (const name of TABLE_NAMES) {
    const filePath = path.join(tablesDir, `${name}.json`);
    tables[name] = JSON.parse(fs.readFileSync(filePath, 'utf8'));
  }
  return tables;
}

let _cachedConfig = null;
export function getDefaultConfig() {
  if (!_cachedConfig) {
    const here = path.dirname(fileURLToPath(import.meta.url));
    const tablesDir = path.resolve(here, '../../data/tables');
    _cachedConfig = buildConfigFromTables(loadTablesFromDir(tablesDir));
  }
  return _cachedConfig;
}
