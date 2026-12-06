import { describe, expect, it } from 'vitest';
import { createSignedManifest, verifyAndParseManifest } from '../index.js';

describe('@dataverity/contracts — Portable Manifests', () => {
  it('signs and verifies a valid portable manifest and rejects tampered or incompatible versions', async () => {
    const manifest = await createSignedManifest({
      schemaVersion: '1.0.0',
      exportedAt: '2026-12-04T00:00:00.000Z',
      project: {
        id: 'proj-1',
        name: 'Q4 Audit',
        description: 'Local audit',
        createdAt: '2026-12-04T00:00:00.000Z',
        updatedAt: '2026-12-04T00:00:00.000Z',
        archived: false,
        datasetIds: [],
      },
      datasets: [],
      profiles: [],
      rulePacks: [],
      runs: [],
      reconciliations: [],
      schemaBaselines: [],
    });

    const verified = await verifyAndParseManifest(JSON.stringify(manifest));
    expect(verified.payload.project.name).toBe('Q4 Audit');

    // Tamper payload -> checksum mismatch
    const tampered = structuredClone(manifest);
    tampered.payload.project.name = 'Tampered';
    await expect(verifyAndParseManifest(JSON.stringify(tampered))).rejects.toThrow(
      /checksum verification failed/
    );

    // Incompatible major version -> SCHEMA_MISMATCH
    const future = await createSignedManifest({
      ...manifest.payload,
      schemaVersion: '2.0.0',
    });
    await expect(verifyAndParseManifest(JSON.stringify(future))).rejects.toThrow(
      /SCHEMA_MISMATCH/
    );
  });
});
