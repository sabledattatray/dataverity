import { readFileSync, writeFileSync } from 'node:fs';
import { basename, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  detectFormat,
  parseCsvText,
  parseJsonText,
  parseNdjsonText,
  parseParquetBytes,
  parseXlsxBytes,
  type ParsedTable,
} from '@dataverity/connectors';
import {
  RulePackSchema,
  SchemaBaselineSchema,
  type ReportModel,
} from '@dataverity/contracts';
import {
  computeQualityScorecard,
  diffSchema,
  executeRulePack,
  profileDataset,
  reconcileDatasets,
} from '@dataverity/engine';
import {
  exportIssuesCsv,
  exportReportHtml,
  exportReportJson,
  exportReportMarkdown,
  generateExecutivePdf,
} from '@dataverity/reports';

export interface CliResult {
  exitCode: 0 | 1 | 2;
  stdout: string;
  stderr: string;
}

function readRootVersion(): string {
  try {
    const dir = dirname(fileURLToPath(import.meta.url));
    const pkg = JSON.parse(readFileSync(resolve(dir, '../../../package.json'), 'utf8')) as { version?: string };
    return pkg.version ?? '0.1.0-alpha.3';
  } catch {
    return '0.1.0-alpha.3';
  }
}

const CLI_APP_VERSION = readRootVersion();

function getFlag(args: string[], flag: string): string | undefined {
  const idx = args.indexOf(flag);
  if (idx === -1) return undefined;
  return args[idx + 1];
}

async function loadLocalFile(filePath: string): Promise<ParsedTable> {
  const bytes = new Uint8Array(readFileSync(filePath));
  const format = detectFormat(basename(filePath), bytes.subarray(0, 512));
  if (format === 'xlsx') {
    return parseXlsxBytes(bytes);
  }
  if (format === 'parquet') {
    return parseParquetBytes(bytes);
  }
  const text = new TextDecoder('utf-8').decode(bytes);
  if (format === 'json') return parseJsonText(text);
  if (format === 'ndjson') return parseNdjsonText(text);
  if (format === 'csv' || format === 'tsv') {
    return parseCsvText(text, { format });
  }
  throw new Error(`Unsupported format "${format}".`);
}

export async function runCli(argv: string[]): Promise<CliResult> {
  if (argv.length === 0 || argv.includes('--help') || argv.includes('-h')) {
    return {
      exitCode: 0,
      stdout: [
        `DataVerity CLI (v${CLI_APP_VERSION}) — Zero telemetry by default`,
        'Commands:',
        '  dataverity profile <file> [--seed N] [--format json|human]',
        '  dataverity validate <file> --rules <rulePack.json> [--seed N] [--format json|human]',
        '  dataverity reconcile <source> <target> --source-key <col> --target-key <col> [--value-col <col>] [--policy block|aggregate_sum|first_occurrence] [--tolerance <dec>] [--format json|human]',
        '  dataverity schema diff <baseline.json> <currentFile> [--format json|human]',
        '  dataverity report <file> [--rules <rulePack.json>] --out <path> [--type pdf|json|csv|md|html]',
        'Exit codes: 0=success, 1=validation/reconciliation/drift failure, 2=config/execution error',
      ].join('\n'),
      stderr: '',
    };
  }

  const cmd = argv[0];
  const format = getFlag(argv, '--format') ?? 'human';
  const seedRaw = getFlag(argv, '--seed');
  const seed = seedRaw !== undefined ? Number(seedRaw) : 20261204;
  if (Number.isNaN(seed)) {
    return { exitCode: 2, stdout: '', stderr: 'Invalid --seed value.' };
  }

  try {
    if (cmd === 'profile') {
      const file = argv[1];
      if (!file) return { exitCode: 2, stdout: '', stderr: 'Missing <file> argument.' };
      const parsed = await loadLocalFile(file);
      const profile = profileDataset({
        datasetId: basename(file),
        schema: parsed.schema,
        rows: parsed.rows,
        acceptedCount: parsed.acceptedCount,
        rejectedCount: parsed.rejectedCount,
        seed,
      });
      const outPath = getFlag(argv, '--out');
      const output =
        format === 'json'
          ? JSON.stringify(profile, null, 2)
          : `Profile (${profile.sampling.exactness}): ${profile.rowCount} rows x ${profile.columnCount} cols | Null cells: ${profile.totalNullCells} | Duplicate groups: ${profile.duplicateRowGroups}`;
      if (outPath) writeFileSync(outPath, output, 'utf8');
      return { exitCode: 0, stdout: output, stderr: '' };
    }

    if (cmd === 'validate') {
      const file = argv[1];
      const rulesPath = getFlag(argv, '--rules');
      if (!file || !rulesPath) {
        return { exitCode: 2, stdout: '', stderr: 'Usage: dataverity validate <file> --rules <rulePack.json>' };
      }
      const parsed = await loadLocalFile(file);
      const rulePack = RulePackSchema.parse(JSON.parse(readFileSync(rulesPath, 'utf8')));
      const profile = profileDataset({
        datasetId: basename(file),
        schema: parsed.schema,
        rows: parsed.rows,
        acceptedCount: parsed.acceptedCount,
        rejectedCount: parsed.rejectedCount,
        seed,
      });
      const run = executeRulePack({
        runId: `cli_run_${Date.now()}`,
        datasetId: basename(file),
        datasetFingerprint: parsed.fingerprint,
        schema: parsed.schema,
        rows: parsed.rows,
        rulePack,
        seed,
      });
      const scorecard = computeQualityScorecard({ profile, run });
      const failed = run.status === 'FAIL' || run.status === 'ERROR' || scorecard.releaseBlocked;
      const output =
        format === 'json'
          ? JSON.stringify({ run, scorecard }, null, 2)
          : `Validate [${run.status}] | Composite Score: ${scorecard.compositeScore ?? 'N/A'}% | Release Blocked: ${scorecard.releaseBlocked}`;
      return { exitCode: failed ? 1 : 0, stdout: output, stderr: '' };
    }

    if (cmd === 'reconcile') {
      const srcFile = argv[1];
      const tgtFile = argv[2];
      const srcKey = getFlag(argv, '--source-key');
      const tgtKey = getFlag(argv, '--target-key');
      if (!srcFile || !tgtFile || !srcKey || !tgtKey) {
        return {
          exitCode: 2,
          stdout: '',
          stderr: 'Usage: dataverity reconcile <source> <target> --source-key <col> --target-key <col>',
        };
      }
      const src = await loadLocalFile(srcFile);
      const tgt = await loadLocalFile(tgtFile);
      const valCol = getFlag(argv, '--value-col');
      const policy = (getFlag(argv, '--policy') ?? 'block') as 'block' | 'aggregate_sum' | 'first_occurrence';
      const tol = getFlag(argv, '--tolerance') ?? '0';
      const result = reconcileDatasets({
        sourceFingerprint: src.fingerprint,
        targetFingerprint: tgt.fingerprint,
        sourceSchema: src.schema,
        targetSchema: tgt.schema,
        sourceRows: src.rows,
        targetRows: tgt.rows,
        config: {
          sourceKeys: [srcKey],
          targetKeys: [tgtKey],
          valueMappings: valCol
            ? [{ sourceColumn: valCol, targetColumn: valCol, isNumericFinancial: true }]
            : [],
          normalization: { trim: true, caseInsensitive: false, stripLeadingZeros: false },
          manyToManyPolicy: policy,
          tolerance: { absolute: tol, relative: '0' },
          maxDiffExamples: 50,
        },
      });
      const hasDiffs =
        result.status !== 'COMPLETED' ||
        result.matchedDifferentCount > 0 ||
        result.sourceOnlyCount > 0 ||
        result.targetOnlyCount > 0;
      const output =
        format === 'json'
          ? JSON.stringify(result, null, 2)
          : `Reconcile [${result.status}] | Matched Equal: ${result.matchedEqualCount} | Diff: ${result.matchedDifferentCount} | Source Only: ${result.sourceOnlyCount} | Target Only: ${result.targetOnlyCount}`;
      return { exitCode: hasDiffs ? 1 : 0, stdout: output, stderr: '' };
    }

    if (cmd === 'schema' && argv[1] === 'diff') {
      const basePath = argv[2];
      const currFile = argv[3];
      if (!basePath || !currFile) {
        return { exitCode: 2, stdout: '', stderr: 'Usage: dataverity schema diff <baseline.json> <currentFile>' };
      }
      const baseline = SchemaBaselineSchema.parse(JSON.parse(readFileSync(basePath, 'utf8')));
      const curr = await loadLocalFile(currFile);
      const diff = diffSchema(baseline, curr.schema);
      const output =
        format === 'json'
          ? JSON.stringify(diff, null, 2)
          : `Schema Diff | Drift: ${diff.hasDrift} | Breaking: ${diff.breakingCount} | Non-breaking: ${diff.nonBreakingCount}`;
      return { exitCode: diff.breakingCount > 0 ? 1 : 0, stdout: output, stderr: '' };
    }

    if (cmd === 'report') {
      const file = argv[1];
      const outPath = getFlag(argv, '--out');
      const rptType = getFlag(argv, '--type') ?? 'json';
      if (!file || !outPath) {
        return { exitCode: 2, stdout: '', stderr: 'Usage: dataverity report <file> --out <path> [--type pdf|json|csv|md|html]' };
      }
      const parsed = await loadLocalFile(file);
      const profile = profileDataset({
        datasetId: basename(file),
        schema: parsed.schema,
        rows: parsed.rows,
        acceptedCount: parsed.acceptedCount,
        rejectedCount: parsed.rejectedCount,
        seed,
      });
      const rulesPath = getFlag(argv, '--rules');
      const rulePack = rulesPath
        ? RulePackSchema.parse(JSON.parse(readFileSync(rulesPath, 'utf8')))
        : undefined;
      const runSnapshot = rulePack
        ? executeRulePack({
            runId: `cli_rpt_${Date.now()}`,
            datasetId: basename(file),
            datasetFingerprint: parsed.fingerprint,
            schema: parsed.schema,
            rows: parsed.rows,
            rulePack,
            seed,
          })
        : undefined;
      const scorecard = computeQualityScorecard({
        profile,
        ...(runSnapshot ? { run: runSnapshot } : {}),
      });
      const model: ReportModel = {
        id: `cli_rpt_${Date.now()}`,
        reportVersion: '1.0.0',
        createdAt: new Date().toISOString(),
        appVersion: CLI_APP_VERSION,
        engineVersion: profile.engineVersion,
        datasetName: basename(file),
        datasetFingerprint: parsed.fingerprint,
        profile,
        ...(runSnapshot ? { runSnapshot } : {}),
        scorecard,
        redactionConfig: { maskSampleValues: true },
        limitationsNote: 'Generated locally via DataVerity CLI.',
      };

      if (rptType === 'pdf') {
        writeFileSync(outPath, await generateExecutivePdf(model));
      } else if (rptType === 'csv') {
        writeFileSync(outPath, exportIssuesCsv(model), 'utf8');
      } else if (rptType === 'md') {
        writeFileSync(outPath, exportReportMarkdown(model), 'utf8');
      } else if (rptType === 'html') {
        writeFileSync(outPath, exportReportHtml(model), 'utf8');
      } else {
        writeFileSync(outPath, exportReportJson(model), 'utf8');
      }
      return { exitCode: 0, stdout: `Report written to ${outPath}`, stderr: '' };
    }

    return { exitCode: 2, stdout: '', stderr: `Unknown command "${cmd}". Run with --help.` };
  } catch (err) {
    return {
      exitCode: 2,
      stdout: '',
      stderr: err instanceof Error ? err.message : 'CLI execution failed.',
    };
  }
}
