import { execSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const rootDir = process.cwd();
const outDir = resolve(rootDir, 'docs/release');
mkdirSync(outDir, { recursive: true });

let listJson = [];
try {
  const raw = execSync('pnpm list --recursive --prod --depth 0 --json', {
    encoding: 'utf8',
    cwd: rootDir,
  });
  listJson = JSON.parse(raw);
} catch {
  listJson = [];
}

const componentsMap = new Map();

for (const pkg of listJson) {
  const deps = pkg.dependencies ?? {};
  for (const [name, info] of Object.entries(deps)) {
    const version = info?.version ?? 'unknown';
    if (String(version).startsWith('link:')) continue;
    const key = `${name}@${version}`;
    if (!componentsMap.has(key)) {
      componentsMap.set(key, {
        type: 'library',
        name,
        version: String(version),
        purl: `pkg:npm/${name.replace('@', '%40')}@${version}`,
      });
    }
  }
}

const rootPkg = JSON.parse(readFileSync(resolve(rootDir, 'package.json'), 'utf8'));

const sbom = {
  bomFormat: 'CycloneDX',
  specVersion: '1.5',
  version: 1,
  metadata: {
    timestamp: new Date().toISOString(),
    component: {
      type: 'application',
      name: rootPkg.name ?? 'dataverity',
      version: rootPkg.version ?? '0.1.0-alpha.0',
      licenses: [{ license: { id: rootPkg.license ?? 'MIT' } }],
    },
  },
  components: Array.from(componentsMap.values()).sort((a, b) =>
    a.name.localeCompare(b.name)
  ),
};

const outPath = resolve(outDir, 'sbom.cdx.json');
writeFileSync(outPath, JSON.stringify(sbom, null, 2), 'utf8');
console.log(`Generated CycloneDX SBOM (${sbom.components.length} production components) at ${outPath}`);
