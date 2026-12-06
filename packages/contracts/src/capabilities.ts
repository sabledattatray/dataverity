import { FileFormatSchema } from './dataset.js';
import { RuleOperatorSchema } from './rules.js';
import { SCORE_FORMULA_VERSION } from './scoring.js';

export const APP_VERSION = '0.2.0-alpha.2' as const;
export const CAPABILITY_ENGINE_VERSION = '0.1.0' as const;

export const DATAVERITY_CAPABILITIES = {
  appVersion: APP_VERSION,
  engineVersion: CAPABILITY_ENGINE_VERSION,
  scoringFormulaVersion: SCORE_FORMULA_VERSION,
  release: {
    version: `v${APP_VERSION}`,
    license: 'MIT',
    repository: 'https://github.com/sabledattatray/dataverity',
    website: 'https://dataverity.dattasable.com',
    author: 'Datta Sable',
    authorUrl: 'https://dattasable.com/',
  },
  supportedFormats: {
    list: FileFormatSchema.options,
    count: FileFormatSchema.options.length,
    details: [
      { id: 'csv', label: 'CSV', notes: 'RFC 4180 delimiter auto-detection, UTF-8/BOM handling, leading-zero preservation' },
      { id: 'tsv', label: 'TSV', notes: 'Tab-separated values with quote and newline handling' },
      { id: 'xlsx', label: 'XLSX', notes: 'Cached cell values only via ExcelJS; legacy .xls/.xlsm/.xlsb rejected' },
      { id: 'json', label: 'JSON', notes: 'Array-of-objects and nested key flattening' },
      { id: 'ndjson', label: 'NDJSON', notes: 'Newline-delimited JSON with line-level error reporting' },
      { id: 'parquet', label: 'Parquet', notes: 'UNCOMPRESSED and SNAPPY codecs via pure-JS hyparquet (plus DuckDB-Wasm)' },
    ],
  },
  validationOperators: {
    list: RuleOperatorSchema.options,
    count: RuleOperatorSchema.options.length,
  },
  processingModes: {
    exactThresholdRows: 100_000,
    reservoirSampleSize: 100_000,
    prng: 'mulberry32',
    modes: [
      { id: 'auto', label: 'Auto', description: 'EXACT full scan up to 100,000 rows; deterministic 100k Mulberry32 reservoir sampling beyond.' },
      { id: 'exact', label: 'Exact', description: '100% full-dataset evaluation across all accepted rows.' },
      { id: 'sampled', label: 'Sampled', description: 'Deterministic 100,000-row Mulberry32 reservoir sample for rapid interactive profiling.' },
    ],
  },
  exportFormats: [
    { id: 'pdf', label: 'A4 Executive PDF', notes: 'Client-side generated via pdf-lib with vector charts, pagination, and reproducibility appendix' },
    { id: 'json', label: 'JSON', notes: 'Machine-readable full report preserving raw numeric precision and original Unicode' },
    { id: 'csv', label: 'CSV Issues', notes: 'Formula-injection-safe (=, +, -, @, tab, CR prefixed) violation export' },
    { id: 'markdown', label: 'Markdown', notes: 'Human-readable summary with non-null and non-blank completeness metrics' },
    { id: 'html', label: 'HTML', notes: 'Standalone escaped HTML report' },
  ],
  resourceLimits: {
    csvMaxBytes: 150 * 1024 * 1024,
    jsonMaxBytes: 100 * 1024 * 1024,
    ndjsonMaxBytes: 150 * 1024 * 1024,
    xlsxMaxCompressedBytes: 25 * 1024 * 1024,
    xlsxMaxUncompressedBytes: 100 * 1024 * 1024,
    xlsxMaxZipRatio: 50,
    parquetMaxBytes: 150 * 1024 * 1024,
  },
  featureMaturity: {
    profiling: 'Alpha (Exact + Deterministic Reservoir)',
    validation: 'Alpha (17 Operators, AST Cross-Column, Functional Dependency)',
    ruleDiscovery: 'Alpha (8 Heuristic Recommendation Categories, Semantic Detection, Confidence & Preview)',
    industryPacks: 'Alpha (6 Industries, Smart Column Mapping, Grain Confirmation, Compatibility & Provenance)',
    reconciliation: 'Alpha (Exact Decimal via decimal.js)',
    schemaContracts: 'Alpha (Baseline Capture & Breaking Drift Detection)',
    evidenceReporting: 'Alpha (Frozen after v0.1.0-alpha.6; complex-script PDF shaping deferred)',
  },
  knownLimitations: [
    'PDF reports use WinAnsi-compatible Helvetica fonts; non-Latin characters (e.g., Devanagari, CJK) are preserved in JSON/CSV/Markdown/HTML exports but transliterated or substituted in PDF output until complex-script shaping is implemented.',
    'XLSX ingestion reads cached cell values only and rejects macro-enabled workbooks (.xlsm, .xlsb, .xls).',
    'Parquet pure-JS fallback supports UNCOMPRESSED and SNAPPY codecs; ZSTD/BROTLI require DuckDB-Wasm.',
    'DataVerity is open-source software (MIT License) and does not provide regulatory or compliance certification.',
  ],
} as const;
