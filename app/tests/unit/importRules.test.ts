import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const appRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const srcRoot = join(appRoot, 'src');

function sourceFiles(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    return entry.isDirectory() ? sourceFiles(path) : /\.tsx?$/.test(entry.name) ? [path] : [];
  });
}

function importsIn(source: string): Array<{ specifier: string; typeOnly: boolean }> {
  const result: Array<{ specifier: string; typeOnly: boolean }> = [];
  const expression = /\b(import|export)\s+(type\s+)?([^'";]*?\s+from\s+)?['"]([^'"]+)['"]/g;
  for (const match of source.matchAll(expression)) {
    result.push({ specifier: match[4], typeOnly: Boolean(match[2]) });
  }
  return result;
}

function sourceLayer(file: string): string {
  return relative(srcRoot, file).split(sep)[0];
}

describe('source import boundaries', () => {
  it('keeps dependencies within the architecture allowed by the technical spec', () => {
    const violations: string[] = [];

    for (const file of sourceFiles(srcRoot)) {
      const layer = sourceLayer(file);
      const source = readFileSync(file, 'utf8');

      for (const entry of importsIn(source)) {
        if (!entry.specifier.startsWith('.')) {
          if (layer === 'data' || layer === 'sim' || layer === 'session') {
            violations.push(`${relative(appRoot, file)} imports external ${entry.specifier}`);
          }
          continue;
        }

        const target = resolve(dirname(file), entry.specifier);
        const targetLayer = relative(srcRoot, target).split(sep)[0];
        if (layer === 'data' && targetLayer !== 'data') {
          violations.push(`${relative(appRoot, file)} imports outside data/`);
        } else if (layer === 'sim' && !['sim', 'data'].includes(targetLayer)) {
          violations.push(`${relative(appRoot, file)} imports outside sim/ and data/`);
        } else if (layer === 'session' && !['session', 'sim', 'data'].includes(targetLayer)) {
          violations.push(`${relative(appRoot, file)} imports outside session/, sim/ and data/`);
        } else if (['game', 'ui'].includes(layer)) {
          if (targetLayer === (layer === 'game' ? 'ui' : 'game')) {
            violations.push(`${relative(appRoot, file)} imports the ${targetLayer}/ layer`);
          }
          if (targetLayer === 'sim' && !entry.typeOnly) {
            violations.push(`${relative(appRoot, file)} imports runtime sim code`);
          }
          if (!['game', 'ui', 'session', 'data', 'assets', 'sim'].includes(targetLayer)) {
            violations.push(`${relative(appRoot, file)} imports unsupported layer ${targetLayer}/`);
          }
        }
      }
    }

    expect(violations).toEqual([]);
  });
});
