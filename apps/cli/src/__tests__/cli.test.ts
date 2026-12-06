import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { RETAIL_ORDERS_CSV, RETAIL_ORDERS_GOLDEN, SALES_STARTER_RULE_PACK } from '@dataverity/fixtures';
import { runCli } from '../cli.js';

describe('@dataverity/cli — Parity & Exit Codes', () => {
  it('profiles, validates with exit code 1 on rule failures, reconciles, diffs schemas, and exports PDF report', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'dataverity-cli-'));
    try {
      const csvPath = join(dir, 'retail.csv');
      const rulesPath = join(dir, 'sales_rules.json');
      const pdfPath = join(dir, 'out.pdf');
      const basePath = join(dir, 'baseline.json');

      writeFileSync(csvPath, RETAIL_ORDERS_CSV, 'utf8');
      writeFileSync(rulesPath, JSON.stringify(SALES_STARTER_RULE_PACK), 'utf8');

      // 1. profile -> exitCode 0, matches golden counts
      const profRes = await runCli(['profile', csvPath, '--format', 'json']);
      expect(profRes.exitCode).toBe(0);
      const profJson = JSON.parse(profRes.stdout);
      expect(profJson.rowCount).toBe(RETAIL_ORDERS_GOLDEN.rowCount);
      expect(profJson.totalNullCells).toBe(RETAIL_ORDERS_GOLDEN.totalNullCells);

      // 2. validate -> exitCode 1 (known defects in retail_orders_synthetic.csv)
      const valRes = await runCli(['validate', csvPath, '--rules', rulesPath, '--format', 'json']);
      expect(valRes.exitCode).toBe(1);
      const valJson = JSON.parse(valRes.stdout);
      expect(valJson.scorecard.releaseBlocked).toBe(true);

      // 3. reconcile identical -> exitCode 0
      const srcPath = join(dir, 'src.csv');
      const tgtPath = join(dir, 'tgt.csv');
      writeFileSync(srcPath, 'id,amt\n1,10.00\n', 'utf8');
      writeFileSync(tgtPath, 'id,amt\n1,10.00\n', 'utf8');
      const recRes = await runCli([
        'reconcile',
        srcPath,
        tgtPath,
        '--source-key',
        'id',
        '--target-key',
        'id',
        '--value-col',
        'amt',
      ]);
      expect(recRes.exitCode).toBe(0);

      // 4. schema diff -> exitCode 1 on removed column
      writeFileSync(
        basePath,
        JSON.stringify({
          id: 'b1',
          datasetName: 'src',
          version: '1.0.0',
          createdAt: '2026-12-04T00:00:00.000Z',
          columns: [
            {
              id: 'c0',
              originalName: 'id',
              name: 'id',
              logicalType: 'integer',
              inferredType: 'integer',
              nullable: false,
              confidence: 1,
              warnings: [],
            },
            {
              id: 'c1',
              originalName: 'missing_col',
              name: 'missing_col',
              logicalType: 'string',
              inferredType: 'string',
              nullable: false,
              confidence: 1,
              warnings: [],
            },
          ],
        }),
        'utf8'
      );
      const diffRes = await runCli(['schema', 'diff', basePath, srcPath]);
      expect(diffRes.exitCode).toBe(1);

      // 5. report PDF -> exitCode 0 & %PDF-
      const rptRes = await runCli(['report', csvPath, '--rules', rulesPath, '--out', pdfPath, '--type', 'pdf']);
      expect(rptRes.exitCode).toBe(0);
      expect(readFileSync(pdfPath).subarray(0, 5).toString('utf8')).toBe('%PDF-');

      // 6. missing file -> exitCode 2
      const errRes = await runCli(['profile', join(dir, 'nonexistent.csv')]);
      expect(errRes.exitCode).toBe(2);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
