import { z } from 'zod';
import { DatasetSchema } from './dataset.js';
import { ProfileSchema } from './profile.js';
import { ReconcileResultSchema } from './reconcile.js';
import { RulePackSchema } from './rules.js';
import { RunSnapshotSchema } from './run.js';
import { SchemaBaselineSchema } from './schemaDiff.js';

export const MANIFEST_MAJOR_VERSION = 1 as const;

export const ProjectMetadataSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1).max(120),
  description: z.string().max(500).default(''),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
  archived: z.boolean().default(false),
  datasetIds: z.array(z.string()).default([]),
});
export type ProjectMetadata = z.infer<typeof ProjectMetadataSchema>;

export const ProjectManifestPayloadSchema = z.object({
  schemaVersion: z.string().regex(/^\d+\.\d+\.\d+$/),
  exportedAt: z.string().datetime(),
  project: ProjectMetadataSchema,
  datasets: z.array(DatasetSchema).default([]),
  profiles: z.array(ProfileSchema).default([]),
  rulePacks: z.array(RulePackSchema).default([]),
  runs: z.array(RunSnapshotSchema).default([]),
  reconciliations: z.array(ReconcileResultSchema).default([]),
  schemaBaselines: z.array(SchemaBaselineSchema).default([]),
});
export type ProjectManifestPayload = z.infer<typeof ProjectManifestPayloadSchema>;

export const ProjectManifestSchema = z.object({
  schemaVersion: z.string().regex(/^\d+\.\d+\.\d+$/),
  checksumSha256: z.string().regex(/^[a-f0-9]{64}$/),
  payload: ProjectManifestPayloadSchema,
});
export type ProjectManifest = z.infer<typeof ProjectManifestSchema>;

export async function computePayloadSha256(payload: ProjectManifestPayload): Promise<string> {
  const canonical = JSON.stringify(payload);
  const bytes = new TextEncoder().encode(canonical);
  const digest = await globalThis.crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function createSignedManifest(
  payload: ProjectManifestPayload
): Promise<ProjectManifest> {
  const checksumSha256 = await computePayloadSha256(payload);
  return {
    schemaVersion: payload.schemaVersion,
    checksumSha256,
    payload,
  };
}

export async function verifyAndParseManifest(
  rawJson: string,
  maxBytes = 25 * 1024 * 1024
): Promise<ProjectManifest> {
  if (new TextEncoder().encode(rawJson).byteLength > maxBytes) {
    throw new Error(`RESOURCE_LIMIT: Manifest exceeds ${maxBytes} byte limit.`);
  }
  const parsedRaw: unknown = JSON.parse(rawJson);
  const manifest = ProjectManifestSchema.parse(parsedRaw);

  const major = Number(manifest.schemaVersion.split('.')[0]);
  if (major !== MANIFEST_MAJOR_VERSION) {
    throw new Error(
      `SCHEMA_MISMATCH: Incompatible manifest major version ${major}; expected ${MANIFEST_MAJOR_VERSION}.`
    );
  }

  const actualHash = await computePayloadSha256(manifest.payload);
  if (actualHash !== manifest.checksumSha256) {
    throw new Error('INVALID_FORMAT: Manifest SHA-256 checksum verification failed.');
  }

  return manifest;
}
