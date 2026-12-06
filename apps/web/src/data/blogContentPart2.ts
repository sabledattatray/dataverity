import type { BlogArticleBody } from './blogTypes.js';

export const BLOG_CONTENT_PART_2: BlogArticleBody[] = [
  {
    slug: 'preventing-redos-and-csv-formula-injection',
    subtitle:
      'How DataVerity defends browser tabs against catastrophic regex backtracking (ReDoS), malicious XLSX ZIP bombs, macro payloads, and OWASP CSV formula injection.',
    sections: [
      {
        id: 'every-file-is-untrusted-input',
        heading: '1. Treat Every File, Header, Cell, and Regex as Untrusted Input',
        paragraphs: [
          'When you inspect data from external vendors, customer uploads, or shared spreadsheets, the file itself is an attack surface. A seemingly harmless 20 KB XLSX attachment can conceal a 2 GB XML decompression bomb. A shared rule pack JSON file can contain an evil regular expression that freezes a browser tab on a single long string. And a clean-looking CSV exported back to an analyst can execute Excel formulas when opened.',
          'DataVerity’s security model starts from a single principle: every imported byte, column header, cell value, and user-authored regex is untrusted data, never executable code. Every layer—ingestion, rule evaluation, DOM rendering, and export—applies targeted defenses without relying on server-side sandboxing.',
          'Because everything runs locally in the user’s browser, a denial-of-service or formula-injection payload directly targets the analyst’s workstation. Building explicit parser budgets, linear-time regex evaluation, and strict output encoding into the core workbench protects users automatically without requiring them to understand security internals.',
        ],
      },
      {
        id: 'magic-bytes-and-zip-bombs',
        heading: '2. Magic-Byte Checks and ZIP-Bomb Guards for Excel Workbooks',
        paragraphs: [
          'File extensions lie. Renaming a binary executable or a legacy macro-enabled .xlsm workbook to .csv or .xlsx does not make it safe. Before any parser touches a file, DataVerity inspects magic bytes: legacy binary Excel (.xls) and macro-enabled workbooks (.xlsm, .xlsb) are rejected immediately, and text parsers reject binary null-byte payloads masquerading as CSV or JSON.',
          'Because modern .xlsx files are ZIP archives containing XML sheets, a malicious 2 KB ZIP payload of zeros can expand to gigabytes in memory and crash the browser tab. Before decompressing any XLSX entry, DataVerity uses fflate to inspect the ZIP central directory headers and enforce strict uncompressed size limits (250 MB), entry count caps, and compression ratio ceilings (100:1).',
          'JSON ingestion applies an analogous budget: nesting depth is capped at 32 levels and prototype-pollution keys (__proto__, constructor, prototype) are neutralized safely. If any file exceeds its resource or safety budget, DataVerity returns a structured RESOURCE_LIMIT or INVALID_FORMAT error rather than crashing the Web Worker.',
        ],
        bullets: [
          'Magic-byte validation rejects .xls, .xlsm, .xlsb, and null-byte binary masquerades.',
          'ZIP central directory inspection via fflate blocks >100:1 compression ratio bombs before inflation.',
          'Uncompressed XLSX budget capped at 250 MB (50 MB compressed); CSV/NDJSON/Parquet capped at 150 MB.',
          'JSON depth limit of 32 prevents stack overflow on deeply nested adversarial payloads.',
        ],
      },
      {
        id: 'linear-time-regex-with-re2js',
        heading: '3. Eliminating ReDoS with Linear-Time RE2 (re2js)',
        paragraphs: [
          'Regular expressions are indispensable for validating SKUs, emails, ISO codes, and invoice formats. However, JavaScript’s built-in RegExp uses backtracking NFA execution. A pattern like ^(a+)+$ evaluated against a 35-character non-matching string can take exponential time—freezing a Web Worker or main thread indefinitely (Regular Expression Denial of Service, or ReDoS).',
          'In a shared team environment where analysts import community rule packs or vendor-supplied JSON validation bundles, trusting arbitrary RegExp strings is dangerous. A single nested quantifier combined with a dirty cell value can stall an entire audit pipeline.',
          'To eliminate backtracking risk, DataVerity compiles and executes regex validation rules through re2js—a pure-JavaScript port of Google’s linear-time RE2 finite-automaton engine. Every regex match completes in time proportional to the input string length regardless of pattern structure, guaranteeing predictable Web Worker execution.',
        ],
        codeBlock: {
          label: 'ReDoS-safe regex execution via re2js',
          code: `import { RE2JS } from 're2js';

// Compiles in linear-time DFA/NFA without catastrophic backtracking
const pattern = RE2JS.compile('^[A-Z]{2,4}-\\\\d{4,8}$');
const isValid = pattern.matcher(cellValue).matches();`,
        },
      },
      {
        id: 'owasp-csv-formula-injection',
        heading: '4. OWASP CSV Formula Injection Protection on Export',
        paragraphs: [
          'Suppose a vendor dataset contains a customer name or comment cell starting with =cmd|\'/C calc\'!A0, +SUM(...), -1+1, or @SUM(...). When an analyst exports a failing-rows CSV and double-clicks it in Excel or Google Sheets, the spreadsheet software may interpret that cell as an active formula—potentially executing external DDE commands or exfiltrating spreadsheet cells via HYPERLINK.',
          'Following OWASP CSV Injection guidance, DataVerity neutralizes leading =, +, -, @, tab, carriage return, and full-width Unicode equivalents by prefixing a single quote on CSV exports by default—while still allowing explicit raw opt-in if a downstream machine parser requires unescaped output.',
          'Inside the web UI itself, all cell values render strictly as React text nodes with zero dangerouslySetInnerHTML, preventing DOM-based XSS even if a dataset cell contains raw <script> or SVG payloads.',
        ],
        callout: {
          title: 'Default Safe Export Policy',
          body: 'Both CSV data exports and A4 executive PDF reports apply safe-by-default output policies: CSV neutralizes formula triggers, and PDFs mask sample cell values unless explicitly toggled.',
        },
      },
      {
        id: 'csp-and-manifest-integrity',
        heading: '5. Strict Content Security Policy and Integrity-Verified Bundles',
        paragraphs: [
          'Defense in depth extends to HTTP response headers and portable artifacts. DataVerity’s static deployment generates both _headers (for edge hosts) and .htaccess (for Apache/LiteSpeed) enforcing X-Frame-Options: DENY, X-Content-Type-Options: nosniff, Strict-Transport-Security, and a strict Content Security Policy with connect-src \'self\' and object-src \'none\'.',
          'When saving or sharing a portable .dataverity.json project bundle, DataVerity computes a SHA-256 integrity hash over the payload via @dataverity/contracts. Importing a modified or corrupted bundle fails manifest verification cleanly rather than silently loading tampered rule definitions.',
        ],
      },
      {
        id: 'security-checklist-for-mis-teams',
        heading: '6. Practical Security Takeaways for BI and MIS Teams',
        paragraphs: [
          'Even outside DataVerity, adopting magic-byte validation, disabling automatic Excel macro execution, avoiding unvalidated regexes on untrusted columns, and sanitizing exported CSV cells protects finance and MIS teams from common spreadsheet risks.',
          'Review the full threat model on our Security Model page, explore safe MIS automation patterns at excel.dattasable.com, learn about Lakehouse governance on fabric.dattasable.com, and read more security engineering articles on dattasable.com/blog.',
        ],
      },
      {
        id: 'prototype-pollution-and-json-hardening',
        heading: '7. Defending JSON and NDJSON Parsers Against Prototype Pollution',
        paragraphs: [
          'JSON payloads imported from external APIs or log dumps carry two subtle JavaScript risks: deeply nested objects that exhaust the call stack, and special property names like __proto__, constructor, or prototype that can mutate Object.prototype if merged naively into plain objects.',
          'DataVerity’s JSON and NDJSON connectors validate nesting depth recursively (capping at 32 levels by default and throwing RESOURCE_LIMIT on violations), strip or ignore dangerous prototype keys during object flattening, and process NDJSON line-by-line so a single corrupted log line on row 42,108 is recorded in rejectedSamples without aborting the remaining valid records.',
        ],
        bullets: [
          'Depth cap of 32 prevents recursive stack exhaustion on malformed JSON.',
          'Prototype-key sanitization blocks __proto__ and constructor injection.',
          'Line-level NDJSON error tracking isolates malformed lines with exact sourceRowNumber.',
        ],
      },
      {
        id: 'browser-isolation-vs-server-sandboxing',
        heading: '8. Why Browser-Local Sandboxing Still Needs Explicit Budgets',
        paragraphs: [
          'Modern browsers already isolate tabs in separate OS processes, but a runaway parser or exponential regex inside a Web Worker can still consume 100% of a CPU core or exhaust tab heap memory. Explicit pre-parse byte budgets, ZIP header inspection, and linear-time RE2 compilation ensure that malformed or adversarial files fail fast in milliseconds with clear, actionable error messages.',
        ],
      },
      {
        id: 'masked-pdfs-and-safe-sharing',
        heading: '9. Masked PDF Reports and Safe Evidence Sharing Across Teams',
        paragraphs: [
          'Security does not stop at ingestion; it extends to the reports you share with colleagues. When an executive or compliance officer asks for proof that a customer or payroll export failed validation, attaching raw failing rows to an email or Slack thread leaks sensitive PII.',
          'DataVerity’s A4 PDF generator (pdf-lib) masks sample cell values by default—preserving the column name, rule ID, failure count, and row reference while redacting raw cell contents unless the user explicitly opts in. Combined with SHA-256 integrity verification on .dataverity.json bundles, teams can collaborate on data quality findings without widening their data exposure.',
        ],
      },
      {
        id: 'verifying-security-controls-in-tests',
        heading: '10. Automated Security Regression Tests in Every Build',
        paragraphs: [
          'Every security control described here is backed by automated Vitest and Playwright tests: ZIP-bomb rejection tests using fflate, JSON depth-limit tests, ReDoS pattern tests, CSV formula-injection neutralization tests, and cross-browser zero-network assertions across Chromium, Firefox, and WebKit.',
          'Security in a local-first tool is never a single checkbox—it is an ongoing engineering discipline. By combining magic-byte validation, ZIP central-directory inspection, linear-time RE2 regex execution, OWASP formula neutralization, strict CSP headers, and automated regression testing in CI, DataVerity gives analysts and MIS teams a safe environment for inspecting untrusted files directly on their own workstations without introducing server-side risk.',
          'Always verify your team’s export settings before sharing raw issue extracts externally, keep browser sessions clean on shared machines by avoiding opt-in OPFS persistence, and review SECURITY.md on GitHub for responsible vulnerability disclosure instructions. Treating untrusted spreadsheets and regexes with healthy engineering skepticism ensures your local data quality workbench never becomes an unexpected security liability.',
          'In practice, combining defensive file ingestion with local-first browser execution gives analysts and MIS teams a rare win-win: you get rich interactive inspection on sensitive spreadsheets without provisioning server sandboxes, while magic-byte checks, ZIP central-directory guards, linear-time RE2 regexes, and OWASP CSV neutralization protect your own workstation from malformed or adversarial inputs.',
        ],
      },
      {
        id: 'security-hygiene-for-shared-workstations',
        heading: '11. Operational Hygiene on Shared Workstations and Corporate Laptops',
        paragraphs: [
          'Even with strong parser and CSP defenses, operational habits matter. On shared lab or VDI machines, keep DataVerity in its default ephemeral session-memory mode so imported rows vanish on tab close, avoid opting into OPFS persistence, and use the Delete Project action to purge IndexedDB metadata before ending your session. Together, technical parser hardening and disciplined workstation hygiene keep sensitive operational exports safe end to end across every team workflow and audit engagement in practice.',
        ],
      },
    ],
    relatedLinks: [
      { label: 'Security Model & Threat Mitigations', href: '/security', note: 'Full breakdown of CSP, ZIP-bomb guards, and RE2.' },
      { label: 'Excel & MIS Platform', href: 'https://excel.dattasable.com/', external: true, note: 'Safe Excel dashboard and KPI reporting workflows.' },
      { label: 'Cybersecurity & Cloud Security Guide', href: 'https://dattasable.com/blog/cybersecurity-cloud-security-guide-2026', external: true, note: 'Security controls and threat mitigations on dattasable.com/blog.' },
    ],
  },
  {
    slug: 'schema-contracts-and-breaking-drift-detection',
    subtitle:
      'How deterministic schema baselines catch removed columns, narrowed numeric types, and nullability regressions before Power BI semantic models or lakehouse pipelines break.',
    sections: [
      {
        id: 'why-schema-drift-breaks-bi',
        heading: '1. Why Upstream Schema Drift Breaks Dashboards Silently',
        paragraphs: [
          'Every BI developer has experienced the Monday-morning refresh failure: an upstream SaaS export renamed customer_id to cust_id, dropped a legacy region column, or changed an integer order_qty column to nullable decimal with unexpected blanks. In Power BI or a Microsoft Fabric semantic model, that single upstream tweak cascades into broken DAX measures, failed relationships, or silent blank visuals.',
          'Without an explicit schema contract, teams only discover drift after the scheduled refresh fails—or worse, after wrong numbers render silently because a column widened, narrowed, or reordered unexpectedly during an automated CSV export.',
          'Schema drift is especially painful when multiple teams share semi-structured drops (CSV, XLSX, NDJSON) where no database DDL enforces column types at write time. Catching structural changes at the file boundary before ingestion saves hours of downstream triage.',
        ],
      },
      {
        id: 'capturing-a-baseline-contract',
        heading: '2. Capturing a Baseline Schema Contract in DataVerity',
        paragraphs: [
          'In DataVerity’s Schema Contract workflow (and via dataverity schema diff), you can capture a verified dataset’s schema as a deterministic JSON baseline. The baseline records every column’s canonical name, ordinal position, logical type (string, integer, decimal, boolean, date), and nullability flag.',
          'Because the baseline is plain, version-controllable JSON validated by Zod schemas in @dataverity/contracts, teams can commit baseline.json directly alongside their validation rule packs in Git. Reviewing schema changes in a pull request becomes as straightforward as reviewing code.',
        ],
        codeBlock: {
          label: 'Comparing current CSV delivery against baseline contract in CLI',
          code: `dataverity schema diff contracts/orders_baseline.json deliveries/orders_2026_12.csv --format json`,
        },
      },
      {
        id: 'breaking-vs-non-breaking-drift',
        heading: '3. Classifying Breaking vs. Non-Breaking Changes Deterministically',
        paragraphs: [
          'Not all schema changes carry equal risk. Adding an optional trailing metadata column might be non-breaking for many consumers, whereas removing a primary key column or narrowing a decimal column to integer can corrupt data immediately. DataVerity classifies drift deterministically into clear categories so teams can gate CI pipelines without false-positive fatigue:',
        ],
        bullets: [
          'Removed columns (Breaking): Downstream rules, joins, or BI visuals referencing the missing column will fail.',
          'Type narrowing (Breaking): e.g. decimal → integer or string → integer risks truncation or parse errors.',
          'Nullability regression (Breaking): A previously non-nullable column now contains null values.',
          'Added or reordered columns (Configurable / Warning): Surfaced clearly with exact column index shifts.',
          'Impacted rule IDs: Automatically lists every rule in your active rule pack that references a changed or removed column.',
        ],
      },
      {
        id: 'connecting-drift-to-rules',
        heading: '4. Impacted Rule Analysis: Knowing What Breaks Before Running',
        paragraphs: [
          'One of DataVerity’s most practical engineering touches is linking schema diff directly to your active RulePack. If an upstream delivery drops customer_code or renames order_amount, the Schema Diff report doesn’t just say "customer_code removed"—it flags the exact rule IDs (such as DT-UNQ-01 or DT-PAT-02) that depend on that column.',
          'That eliminates guesswork during incident triage and lets CI pipelines fail fast with exit code 1 before bad data enters downstream tables. Combined with exact-decimal reconciliation and profiling, teams gain a complete structural + semantic gate.',
        ],
        callout: {
          title: 'Versioned Contracts in Git',
          body: 'Store baseline.json and rules.json together in your repository so every upstream schema evolution requires an explicit, peer-reviewed contract update.',
        },
      },
      {
        id: 'real-world-bi-drift-scenarios',
        heading: '5. Three Common Schema Drift Scenarios in Enterprise Reporting',
        paragraphs: [
          'First, column-order shifts: legacy positional CSV readers break when an upstream system inserts a new column in the middle instead of appending at the end. DataVerity flags exact ordinal shifts even when column names match.',
          'Second, silent type widening or narrowing: when an ID column switches from clean 6-digit codes to mixed alphanumeric codes, or when a whole-number quantity suddenly contains fractional decimals, DataVerity detects the type transition immediately.',
          'Third, nullability regressions: a previously required foreign key column suddenly arriving with 3% nulls breaks star-schema integrity. Catching nullability flips at the file boundary prevents orphan facts in BI models.',
        ],
      },
      {
        id: 'fabric-and-power-bi-contracts',
        heading: '6. Applying Schema Contracts Across Power BI and Microsoft Fabric',
        paragraphs: [
          'Pair DataVerity pre-ingestion schema checks with medallion lakehouse contracts in Microsoft Fabric (see fabric.dattasable.com), automated Excel KPI workflows at excel.dattasable.com, and structured Power BI modeling practices on dattasable.com/blog. Catching drift at the file boundary keeps your Silver and Gold tables clean.',
        ],
      },
      {
        id: 'ci-schema-contract-workflow',
        heading: '7. A Step-by-Step GitOps Workflow for Schema Contracts',
        paragraphs: [
          'Treat schema baselines like API OpenAPI specs. When onboarding a new vendor feed or ERP export, profile a verified sample in DataVerity, override any ambiguous identifier types to string, and export the baseline schema JSON into your repository under contracts/.',
          'On every new delivery or pull request, run dataverity schema diff against the committed baseline. Non-breaking additions can be logged as warnings, while removed keys, narrowed numeric types, or nullability regressions fail the build with exit code 1. Whenever an upstream team intentionally evolves a schema, updating baseline.json in a pull request documents the exact change for downstream Power BI and warehouse owners.',
        ],
        bullets: [
          'Export deterministic baseline JSON directly from DataVerity Schema Contract.',
          'Commit baseline.json alongside rules.json in Git for peer-reviewed evolution.',
          'Gate CI pipelines on breaking drift (removed columns, narrowed types, nullability regressions).',
          'Review impacted rule IDs immediately when upstream schemas change.',
        ],
      },
      {
        id: 'schema-drift-and-semantic-models',
        heading: '8. Protecting Downstream Measures, Joins, and Reports',
        paragraphs: [
          'Even when an upstream pipeline adds a harmless-looking column or changes column casing, downstream Power Query M scripts or positional CSV loaders can fail. Running deterministic schema diff checks before loading data gives BI and analytics engineering teams predictable, calm releases.',
        ],
      },
      {
        id: 'handling-reordered-and-case-changed-columns',
        heading: '9. Reordered Columns, Case Sensitivity, and Header Disambiguation',
        paragraphs: [
          'A surprisingly common source of silent pipeline bugs is column reordering or casing drift—such as Order_ID becoming order_id, or two columns swapping positions in a CSV export. While SQL SELECT-by-name queries sometimes tolerate reordering, positional loaders, bulk-copy scripts, and strict schema contracts do not.',
          'DataVerity’s schema diff engine tracks both column name matching and ordinal index shifts, reporting added, removed, reordered, type-changed, and nullability-changed columns in a structured diff result. Combined with Set-based duplicate header disambiguation at ingestion, teams catch structural anomalies immediately rather than days later during downstream model refreshes.',
        ],
      },
      {
        id: 'pairing-schema-diff-with-reconciliation',
        heading: '10. Pairing Schema Contracts with Data Profiling and Reconciliation',
        paragraphs: [
          'Schema contracts answer "Does this file have the right shape?", while profiling and rules answer "Do the values inside those columns obey business invariants?" Running schema diff first, followed by rule validation and decimal reconciliation, creates a complete three-layer defense for any analytics pipeline.',
          'You can prototype the baseline interactively in the browser Schema Contract tab and then enforce the exact same baseline JSON inside automated CI scripts via dataverity schema diff.',
        ],
      },
      {
        id: 'communicating-schema-changes-to-stakeholders',
        heading: '11. Communicating Schema Changes Clearly Between Producers and Consumers',
        paragraphs: [
          'Most data pipeline outages happen at organizational boundaries: an application team renames a JSON field or drops a legacy CSV column without realizing three BI dashboards and a finance reconciliation script depend on it. Because schema drift checks often live inside opaque Python scripts, upstream producers rarely get actionable feedback.',
          'DataVerity makes schema contracts legible to everyone. The Schema Diff report lists each added, removed, reordered, type-changed, or nullability-changed column alongside its classification (breaking vs. non-breaking) and every impacted rule ID. Attaching that structured diff JSON or A4 PDF summary to a pull request or Slack incident thread gives upstream engineers exact visibility into what broke and how to fix it.',
          'Over time, maintaining versioned baseline contracts in Git builds institutional memory across your analytics stack—whether your downstream destination is Power BI, an automated Excel KPI workbook on excel.dattasable.com, or a medallion lakehouse on fabric.dattasable.com.',
          'When evaluating schema changes in practice, start by distinguishing additive evolution from breaking regressions. Adding an optional comment column at the end of an export rarely breaks SQL views or Power BI models that select columns explicitly by name, whereas removing a join key, narrowing a decimal price column to integer, or flipping a non-nullable identifier to nullable almost always causes downstream failures. DataVerity’s deterministic classification gives every team a clear, reproducible contract gate before data moves downstream.',
          'As your organization scales from a handful of manual CSV exports to dozens of automated pipelines feeding Power BI, Microsoft Fabric, and executive MIS packs, investing ten minutes to capture a baseline schema contract for each critical feed pays massive dividends. Every prevented Monday-morning refresh failure preserves stakeholder trust and frees engineering time for higher-value modeling work.',
        ],
      },
      {
        id: 'schema-evolution-governance-checklist',
        heading: '12. Practical Schema Evolution Checklist for Data Teams',
        paragraphs: [
          'Whenever an upstream producer announces a schema change, follow a simple four-step protocol: capture the new sample in DataVerity, run Schema Diff against the existing baseline JSON, review every impacted rule ID in your rule pack, and update both the baseline contract and downstream BI/warehouse mappings in the same pull request. That discipline eliminates surprise breakages in production and keeps historical lineage clear.',
          'Remember that schema contracts are most effective when paired with automated CI enforcement: running dataverity schema diff on every staging drop guarantees that silent column renames, type narrowing, or nullability regressions are caught before any downstream dashboard refreshes. Treating data schemas with the same rigor as software APIs turns brittle pipelines into predictable, auditable engineering systems that scale reliably across BI and analytics teams every single week without manual firefighting.',
          'Explore related schema governance patterns on Fabric Master (fabric.dattasable.com), Excel MIS reporting on excel.dattasable.com, and Datta Sable’s engineering blog at dattasable.com/blog.',
        ],
      },
    ],
    relatedLinks: [
      { label: 'Workbench Tools: Schema Diff', href: '/tools', note: 'Capture and compare baseline schema contracts.' },
      { label: 'Fabric Master', href: 'https://fabric.dattasable.com/', external: true, note: 'Medallion architecture and schema governance in Microsoft Fabric.' },
      { label: 'OneLake Architecture Guide', href: 'https://dattasable.com/blog/microsoft-fabric-onelake-architecture-guide', external: true, note: 'Lakehouse storage and schema contracts on dattasable.com/blog.' },
    ],
  },
  {
    slug: 'zero-network-parquet-inspection-with-hyparquet',
    subtitle:
      'Why DataVerity replaced external DuckDB WASM extension downloads with pure-JavaScript hyparquet—enabling fast, offline-ready Parquet inspection under strict CSP.',
    sections: [
      {
        id: 'the-hidden-extension-problem',
        heading: '1. The Hidden Network Problem in Browser Parquet Tools',
        paragraphs: [
          'Apache Parquet is the standard columnar format for modern data engineering, lakehouses, and analytics pipelines. Naturally, analysts want to open a .parquet delivery in the browser just as easily as a CSV. Many browser DuckDB-Wasm setups, however, fetch the Parquet extension dynamically from extensions.duckdb.org at runtime.',
          'During our independent verification audit for DataVerity v0.1.0-alpha.1, we caught that exact behavior: under strict Content Security Policy (connect-src \'self\') or offline air-gapped environments, dynamic extension fetching fails—and even when allowed, it introduces an unwanted external network request whenever a user opens a Parquet file.',
          'Eliminating that hidden external fetch was essential to upholding DataVerity’s zero-network local-first promise across every supported file format.',
        ],
      },
      {
        id: 'switching-to-pure-js-hyparquet',
        heading: '2. Pure-JavaScript Parquet Parsing with hyparquet',
        paragraphs: [
          'To guarantee zero external network requests in both the browser and Node.js CLI, DataVerity adopted hyparquet—a lightweight, dependency-minimal pure-JavaScript Parquet reader—inside @dataverity/connectors. Before parsing, assertValidParquetBytes verifies both the leading and trailing 4-byte PAR1 magic headers and enforces the 150 MB byte budget.',
          'Once validated, parquetMetadataAsync inspects row counts against the configurable row budget (500,000 rows default) and parquetReadObjects decodes rows cleanly into DataVerity’s unified ParsedTable representation—preserving null values, ISO-formatted Dates, leading-zero strings, and exact numeric representations.',
          'Because hyparquet is pure JavaScript with zero external WASM downloads, it runs identically inside browser Web Workers, Vitest unit tests, and Node.js CLI commands without platform-specific native binaries.',
        ],
        codeBlock: {
          label: 'Zero-network Parquet validation and parsing flow',
          code: `assertValidParquetBytes(bytes, maxBytes); // Verifies leading & trailing PAR1 magic bytes
const meta = await parquetMetadataAsync(fileBuffer);
if (Number(meta.num_rows ?? 0) > maxRows) {
  throw new ConnectorError('RESOURCE_LIMIT', 'Parquet row budget exceeded.');
}
const objects = await parquetReadObjects({ file: fileBuffer });`,
        },
      },
      {
        id: 'supported-codecs-and-honest-limits',
        heading: '3. Documented Codec Support and Malformed File Handling',
        paragraphs: [
          'Engineering transparency means stating exact format boundaries. Out of the box without external compressor bundles, hyparquet supports UNCOMPRESSED and SNAPPY-compressed Parquet files—which covers the majority of Spark, Pandas, Polars, and DuckDB default exports.',
          'Compression codecs such as GZIP, ZSTD, BROTLI, and LZ4 are intentionally not bundled in v0.1.0-alpha.1 to keep the client bundle lean and network-free; files using those codecs fail explicitly with a clear parse error rather than silently dropping or coercing columns. Corrupted Thrift metadata inside valid PAR1 boundaries is likewise caught and rejected cleanly in automated unit tests.',
        ],
        bullets: [
          'Supported natively: UNCOMPRESSED and SNAPPY Parquet files.',
          'Magic-byte guard: Rejects truncated or non-Parquet payloads missing leading/trailing PAR1 bytes.',
          'Resource guard: Enforces 150 MB file budget and 500,000-row budget by default.',
          'Unsupported codecs (GZIP, ZSTD, BROTLI, LZ4) fail loudly instead of silently dropping data.',
        ],
      },
      {
        id: 'browser-and-cli-parquet-parity',
        heading: '4. Identical Parquet Behavior in Browser and CLI',
        paragraphs: [
          'Because parseParquetBytes lives inside the shared @dataverity/connectors package, dataverity profile orders.parquet in the CLI and dropping orders.parquet into the browser Local Workbench execute the exact same parser, schema inference, and leading-zero preservation rules.',
          'Cross-browser Playwright E2E tests verify Parquet ingestion on real binary fixtures across Chromium, Firefox, and WebKit with zero external network requests—confirming that customer_code "00101" stays a string and numeric amounts decode cleanly.',
        ],
      },
      {
        id: 'sbom-and-supply-chain-verification',
        heading: '5. Supply-Chain Transparency via CycloneDX 1.5 SBOM',
        paragraphs: [
          'Every production dependency—including hyparquet@1.34.1—is tracked in DataVerity’s CycloneDX 1.5 Software Bill of Materials (docs/release/sbom.cdx.json) and audited with pnpm audit --prod --audit-level=high with zero high or critical vulnerabilities.',
        ],
      },
      {
        id: 'parquet-in-fabric-and-bi',
        heading: '6. Parquet Workflows Across Lakehouses and Local Inspection',
        paragraphs: [
          'If you export Delta or Parquet partitions from Microsoft Fabric Lakehouses or Python pipelines and need a fast sanity check before downstream consumption, DataVerity lets you inspect schema, nulls, and rule compliance in seconds. Explore Microsoft Fabric Delta/Parquet guides at fabric.dattasable.com, spreadsheet workflows at excel.dattasable.com, and more data engineering posts at dattasable.com/blog.',
        ],
      },
      {
        id: 'parquet-types-dates-and-decimals',
        heading: '7. Handling Parquet Dates, Nulls, Large Integers, and Corrupted Footers',
        paragraphs: [
          'Parquet stores rich physical and logical types—timestamps, INT64 integers, BYTE_ARRAY strings, and nullable columns—unlike flat CSV text. When mapping hyparquet objects into DataVerity’s ParsedTable, null and undefined cells map cleanly to empty strings without emitting literal "null" text, JavaScript Date objects convert deterministically to ISO-8601 strings (with invalid dates guarded), and numeric/BigInt values preserve exact string representation.',
          'Before hyparquet ever reads row groups, assertValidParquetBytes verifies both the leading 4-byte PAR1 magic signature and the trailing 4-byte PAR1 footer signature. If a file was truncated mid-download or has corrupted Thrift metadata between valid PAR1 markers, parseParquetBytes rejects cleanly instead of returning partial rows.',
        ],
        bullets: [
          'Preserves leading-zero string columns (e.g. customer_code "00101") identically to CSV/XLSX.',
          'Converts valid Parquet Date/Timestamp values to ISO-8601 strings for deterministic date-range rules.',
          'Rejects truncated files, invalid magic bytes, and corrupted Thrift footers explicitly.',
          'Enforces configurable row budgets (500,000 rows default) before materializing full row arrays.',
        ],
      },
      {
        id: 'why-bundle-budget-matters',
        heading: '8. Keeping Client Bundles Lean Without Compromising Privacy',
        paragraphs: [
          'Shipping a 15 MB compression WASM suite into the initial landing page would hurt Time to Interactive for every visitor. By using pure-JS hyparquet inside the lazy-loaded workbench Web Worker, DataVerity keeps the public homepage lightweight (~107 kB gzipped JS) while still delivering genuine zero-network Parquet inspection.',
        ],
      },
      {
        id: 'diagnosing-parquet-failures',
        heading: '9. Diagnosing Common Parquet Ingestion Errors in Practice',
        paragraphs: [
          'When a Parquet file fails to load in a strict zero-network environment, the root cause almost always falls into one of three buckets: a truncated or non-Parquet file missing the PAR1 header/footer magic bytes, an unsupported compression codec such as ZSTD or GZIP (which can be re-exported as SNAPPY or UNCOMPRESSED from DuckDB, Polars, or Pandas in one line), or a file exceeding the 150 MB / 500,000-row browser resource budget.',
          'Rather than failing with an opaque stack trace, DataVerity maps magic-byte and budget violations into explicit INVALID_FORMAT and RESOURCE_LIMIT errors so engineers know immediately whether to re-compress a partition or inspect a smaller slice.',
        ],
        codeBlock: {
          label: 'Converting a ZSTD Parquet partition to SNAPPY for browser inspection (Python/DuckDB)',
          code: `COPY (SELECT * FROM 'orders_zstd.parquet') TO 'orders_snappy.parquet' (FORMAT PARQUET, CODEC 'SNAPPY');`,
        },
      },
      {
        id: 'parquet-columnar-benefits',
        heading: '10. Why Parquet Still Beats CSV for Typed Engineering Handoffs',
        paragraphs: [
          'Whenever upstream data engineering teams can choose between CSV and SNAPPY-compressed Parquet for staging handoffs, Parquet preserves explicit schemas, avoids delimiter ambiguity, handles embedded newlines cleanly, and shrinks file transfer size dramatically—making it a natural fit for both Microsoft Fabric lakehouses and local DataVerity inspection.',
        ],
      },
      {
        id: 'testing-parquet-parity-in-vitest-and-playwright',
        heading: '11. End-to-End Parquet Verification Across Browser and Node.js',
        paragraphs: [
          'Because Parquet is a binary format with complex metadata headers, unit tests alone are not enough. DataVerity verifies Parquet correctness at two complementary layers: Vitest unit tests in packages/connectors/src/__tests__/formats.test.ts check PAR1 magic-byte rejection, corrupted Thrift footer error handling, row-budget enforcement, and exact cell decoding on real Parquet fixtures; meanwhile, Playwright browser E2E tests in apps/web/tests/ingestion-matrix.spec.ts drop real Parquet files into Chromium, Firefox, and WebKit and assert zero external network requests.',
          'That dual-layer verification ensures that whether you inspect a SNAPPY Parquet delivery in your browser on an airplane or run dataverity profile in a locked-down CI runner, behavior remains fast, deterministic, and completely offline-capable.',
          'To learn more about DataVerity’s connector architecture and resource budgets, inspect the Architecture and Known Limitations documentation on GitHub or explore the live workbench directly.',
          'Moving Parquet parsing to pure-JS hyparquet also simplifies long-term maintenance: there are no external CDN version pins to drift, no cross-origin CORS headers to debug on corporate proxies, and no WASM worker extension caches to invalidate during deployments. Every byte of Parquet logic ships inside the same verified application bundle, audited in docs/release/sbom.cdx.json and tested on every pull request across Chromium, Firefox, and WebKit.',
          'For data engineers and analysts working across Python, DuckDB, Spark, and Microsoft Fabric, having an instant zero-upload Parquet inspector in the browser bridges the gap between raw lakehouse files and human verification. Drop a SNAPPY or UNCOMPRESSED Parquet file into DataVerity, inspect its exact schema and column distributions in seconds, verify leading-zero IDs, and export clean evidence without leaving your browser tab.',
        ],
      },
      {
        id: 'parquet-vs-csv-decision-guide',
        heading: '12. Practical Guide: When to Export Parquet vs. CSV for Local Audits',
        paragraphs: [
          'Choose SNAPPY-compressed Parquet whenever you are handing off typed engineering outputs from Python, Spark, DuckDB, or Microsoft Fabric Lakehouses—it avoids quoting bugs, preserves explicit date and numeric types, and loads cleanly in DataVerity with zero network calls. Reserve CSV for human-editable spreadsheets or legacy ERP exports, and always run DataVerity’s schema inference review to protect leading-zero identifiers.',
          'Read more Lakehouse and Parquet best practices on Fabric Master (fabric.dattasable.com) and Datta Sable’s blog (dattasable.com/blog), or inspect Excel KPI templates on excel.dattasable.com.',
          'By combining pure-JavaScript hyparquet parsing with PAR1 magic-byte checks, row budgets, and shared CLI parity, DataVerity turns Parquet inspection into an instant, offline-capable workflow that works identically in any modern browser or CI runner without external network dependencies.',
        ],
      },
      {
        id: 'parquet-summary-takeaways',
        heading: '13. Key Takeaways for Engineering Teams Using Parquet',
        paragraphs: [
          'Keep three rules in mind when sharing Parquet datasets across teams: validate PAR1 magic bytes and file size budgets before parsing, standardize on SNAPPY or UNCOMPRESSED codecs when targeting browser-local inspection, and verify leading-zero string columns after export so downstream BI models and reconciliations stay exact. Pair browser checks with dataverity profile in CI for consistent Parquet governance across local workstations, automated build pipelines, and enterprise Lakehouse deliveries. By keeping Parquet parsing pure JavaScript and zero-network, DataVerity ensures your columnar files stay private from initial inspection through final PDF sign-off, giving engineers fast local visibility without cloud staging overhead or hidden external extension fetches across every platform.',
        ],
      },
    ],
    relatedLinks: [
      { label: 'Known Limitations & Codec Support', href: 'https://github.com/sabledattatray/dataverity/blob/main/docs/KNOWN-LIMITATIONS.md', external: true, note: 'Exact Parquet codec and browser memory boundaries.' },
      { label: 'Fabric Master', href: 'https://fabric.dattasable.com/', external: true, note: 'Microsoft Fabric Lakehouse & Parquet engineering guides.' },
      { label: 'Apache Iceberg vs. Delta Lake', href: 'https://dattasable.com/blog/apache-iceberg-vs-delta-lake-uniform-guide-2026', external: true, note: 'Parquet-backed open table formats on dattasable.com/blog.' },
    ],
  },
  {
    slug: 'automating-data-quality-gates-in-ci',
    subtitle:
      'How to run the exact same DataVerity profiling, rule packs, decimal reconciliation, schema diffing, and PDF reporting inside GitHub Actions using @dataverity/cli.',
    sections: [
      {
        id: 'why-ci-needs-the-same-engine',
        heading: '1. Why Prototype and Production Validation Should Share One Engine',
        paragraphs: [
          'A classic failure mode in data teams is the "two-engine divergence": an analyst validates a CSV interactively in one tool, then an engineer re-implements those checks in a separate script for CI/CD. Subtle differences in null tokens ("N/A" vs. empty string), whitespace trimming, date parsing, or decimal rounding inevitably cause rules that passed on the laptop to fail in CI—or vice versa.',
          'DataVerity eliminates engine divergence by running @dataverity/connectors, @dataverity/engine, @dataverity/contracts, and @dataverity/reports directly inside @dataverity/cli. What you verify in your browser is literally the same TypeScript engine running in your terminal or CI runner.',
        ],
      },
      {
        id: 'five-core-cli-commands',
        heading: '2. The Five Core CLI Commands',
        paragraphs: [
          'The DataVerity CLI exposes five focused subcommands covering the complete data reliability lifecycle, supporting both human-readable terminal summaries and machine-parseable JSON output:',
        ],
        codeBlock: {
          label: 'Complete @dataverity/cli command suite',
          code: `dataverity profile orders.csv --format json
dataverity validate orders.csv --rules sales_rules.json --format human
dataverity reconcile source.csv target.csv --source-key id --target-key id --value-col amount --policy block
dataverity schema diff baseline.json current.csv
dataverity report orders.csv --rules sales_rules.json --out report.pdf --type pdf`,
        },
      },
      {
        id: 'deterministic-exit-codes',
        heading: '3. Deterministic Exit Codes for CI/CD Pipelines',
        paragraphs: [
          'Automated pipelines need unambiguous signals. Every @dataverity/cli command adheres to a strict three-state exit code contract so shell scripts, GitHub Actions, and Azure DevOps pipelines can branch cleanly between passing builds, data defects, and configuration errors:',
        ],
        bullets: [
          'Exit Code 0: Execution succeeded and all rules, reconciliation checks, or non-breaking schema checks passed.',
          'Exit Code 1: Data defect detected—a critical/blocking rule failed, reconciliation exceeded tolerance or hit blocked duplicate keys, or breaking schema drift occurred.',
          'Exit Code 2: Configuration, file-not-found, invalid JSON rule pack, or resource-limit execution error.',
        ],
      },
      {
        id: 'github-actions-workflow-example',
        heading: '4. Integrating DataVerity into GitHub Actions',
        paragraphs: [
          'In GitHub Actions, you can validate committed reference fixtures, vendor drops, or build artifacts before publishing downstream BI datasets. Generating an A4 PDF or JSON report as a workflow artifact gives reviewers an instant audit trail on pull requests without opening raw files.',
          'DataVerity’s own CI pipeline (ci.yml) verifies CLI execution alongside unit tests, flat ESLint, TypeScript typechecking, CycloneDX SBOM generation, and cross-browser Playwright E2E tests on every pull request.',
        ],
        callout: {
          title: 'Reproducible Seeds in CI',
          body: 'Pass deterministic seeds for large sampled runs so CI validation reports remain reproducible across consecutive pipeline executions.',
        },
      },
      {
        id: 'portable-bundles-and-team-handoff',
        heading: '5. Seamless Handoff via Portable Rule Packs and Bundles',
        paragraphs: [
          'Because analysts and data engineers rarely work in the same tool, DataVerity bridges the gap with plain JSON contracts. An analyst can explore a dataset in the browser, build a rule pack visually, capture a schema baseline, and export a SHA-256 integrity-verified .dataverity.json bundle or rules JSON file for engineering to commit straight into Git.',
        ],
      },
      {
        id: 'closing-the-loop-with-reports',
        heading: '6. Closing the Loop Between Analysts and Engineers',
        paragraphs: [
          'Combining visual browser debugging with automated CLI gates prevents recurring data incidents while keeping onboarding effort near zero. Explore the full CLI documentation on our Docs page, check Microsoft Fabric pipeline guides on fabric.dattasable.com, and read more DataOps/BI automation articles on dattasable.com/blog.',
        ],
      },
      {
        id: 'example-github-actions-yaml',
        heading: '7. Practical GitHub Actions Workflow Pattern',
        paragraphs: [
          'A typical DataOps CI job installs Node.js, runs dataverity schema diff against the committed baseline, executes dataverity validate on incoming staging files, and runs dataverity report to upload an A4 PDF and JSON scorecard as build artifacts. Even when exit code 1 fails the job, uploading the report artifact with if: always() ensures engineers can download the exact scorecard immediately from the GitHub Actions summary.',
        ],
        codeBlock: {
          label: 'Example GitHub Actions data quality gate step',
          code: `- name: Validate & Generate Quality Report
  run: |
    dataverity schema diff contracts/orders_baseline.json data/orders.csv
    dataverity validate data/orders.csv --rules contracts/sales_rules.json --format human
    dataverity report data/orders.csv --rules contracts/sales_rules.json --out artifacts/report.pdf --type pdf`,
        },
      },
      {
        id: 'json-output-for-downstream-orchestrators',
        heading: '8. Machine-Readable JSON Output for Custom Orchestrators',
        paragraphs: [
          'When integrating with Airflow, Dagster, GitHub Actions, or PowerShell automation scripts, passing --format json emits structured Zod-validated JSON containing exact composite scores, per-dimension numerators and denominators, reconciliation deltas, and schema drift classifications—making downstream alerting and Slack/Teams notifications straightforward.',
        ],
        bullets: [
          'Zero external API keys or SaaS tokens required in CI runners.',
          'Deterministic JSON output matches browser scorecard math 1:1.',
          'Supports CSV, TSV, XLSX, JSON, NDJSON, and Parquet directly from disk.',
        ],
      },
      {
        id: 'ci-best-practices-and-performance',
        heading: '9. Best Practices for Fast, Reliable CI Data Quality Gates',
        paragraphs: [
          'First, keep validation fast by pairing deterministic sampling or targeted rule packs with strict critical vs. warning severities. Critical rules—such as primary-key uniqueness, non-null foreign keys, and breaking schema drift—should return exit code 1 and block merges immediately, while informational warnings can be surfaced in the JSON or Markdown report without stalling hotfixes.',
          'Second, never store sensitive production PII inside public Git repositories just to test CI gates. Use synthetic golden fixtures (like DataVerity’s retail_orders_synthetic.csv) in public repos, and run CLI checks against real operational files only inside locked-down private runners where data never leaves your VPC or workstation.',
          'Third, archive the generated A4 PDF or JSON scorecard as a CI build artifact with retention policies aligned to your audit requirements. When an incident occurs weeks later, having the exact scorecard, rule pack version, and dataset fingerprint attached to the pipeline run cuts root-cause analysis time dramatically.',
        ],
      },
      {
        id: 'cli-local-pre-commit-and-scripts',
        heading: '10. Running @dataverity/cli Locally Before Committing Data Drops',
        paragraphs: [
          'You do not need a full CI server to benefit from CLI automation. Analysts and engineers can run dataverity validate or dataverity reconcile in a local PowerShell or Bash script right after exporting monthly files—verifying control totals, schema contracts, and quality scores in seconds before uploading deliverables to shared drives or BI workspaces.',
        ],
      },
      {
        id: 'comparing-cli-and-browser-workflows',
        heading: '11. Choosing Between Browser Workbench and CLI in Daily Engineering',
        paragraphs: [
          'In practice, browser and CLI workflows reinforce each other cleanly. Use the browser Local Workbench during discovery and incident debugging: when a vendor sends an unfamiliar file, you want visual histograms, interactive column-type overrides, a virtualized Data Explorer to search and sort rows, and instant drill-down into failing rule samples.',
          'Once the rules, tolerances, and baseline schema contract are settled, switch to @dataverity/cli for repeatability. Running dataverity validate, dataverity reconcile, and dataverity schema diff inside GitHub Actions or scheduled local scripts guarantees every subsequent delivery passes the exact same deterministic checks—with exit codes 0, 1, and 2 driving automated alerts and A4 PDF evidence archiving.',
          'This shared-engine design means teams never maintain duplicate validation logic in two languages, keeping data quality governance lean, auditable, and transparent.',
        ],
      },
      {
        id: 'troubleshooting-ci-failures-fast',
        heading: '12. Troubleshooting Exit Code 1 vs. Exit Code 2 in Automated Builds',
        paragraphs: [
          'When a CI job fails, engineers need to know immediately whether the build caught bad data or suffered a pipeline configuration error. Exit code 1 always indicates a data or contract defect—such as a failing critical rule, a reconciliation variance exceeding tolerance, duplicate join keys under block policy, or breaking schema drift. In those cases, inspect the JSON output or downloaded PDF scorecard to pinpoint the exact failing rule ID or unmatched key.',
          'Exit code 2 indicates an execution or configuration problem: a missing file path, malformed JSON rule pack, unsupported Parquet codec, or exceeded resource budget. Separating data defects from tooling errors prevents teams from wasting time debugging YAML syntax when the real issue is an upstream vendor drop, and vice versa. Combined with deterministic seeds and portable .dataverity.json bundles, CI debugging becomes fast and predictable.',
          'Whether you are validating nightly CSV drops in GitHub Actions, reconciling ERP extracts in a scheduled Windows Task Scheduler PowerShell script, or gating pull requests on reference data fixtures, @dataverity/cli brings the exact same profiling, rule evaluation, schema diff, and A4 PDF reporting capabilities from the browser workbench straight into automated engineering pipelines.',
        ],
      },
      {
        id: 'rolling-out-ci-gates-gradually',
        heading: '13. Rolling Out Data Quality CI Gates Without Blocking Teams Unnecessarily',
        paragraphs: [
          'When introducing automated data quality gates to an existing team, start in advisory mode: run dataverity profile and dataverity validate on every build and archive the JSON and PDF scorecards as artifacts while tuning rule thresholds. Once false positives are eliminated, promote critical rules—primary-key uniqueness, non-null foreign keys, and breaking schema drift—to strict blocking gates on exit code 1.',
          'This gradual rollout builds engineering confidence in automated checks while keeping delivery velocity high across Power BI, Microsoft Fabric (fabric.dattasable.com), Excel MIS automation (excel.dattasable.com), and broader DataOps workflows covered on dattasable.com/blog.',
          'Ultimately, CI data quality gates succeed when analysts and engineers share one source of truth: design rules visually in the DataVerity browser workbench, export the JSON contract, and enforce it deterministically in every pipeline run.',
        ],
      },
      {
        id: 'ci-gate-summary-checklist',
        heading: '14. Quick CI/CD Readiness Checklist',
        paragraphs: [
          'Before enabling blocking exit codes on a repository, verify four essentials: store baseline schema contracts and rule JSON files under version control, test commands locally with @dataverity/cli, configure CI artifacts to retain PDF/JSON scorecards on failure, and ensure sensitive production data stays inside private runners. Following this disciplined checklist turns automated data validation into a reliable, low-friction safety net for every release. Teams can also explore Power BI, Microsoft Fabric, and Excel automation patterns across fabric.dattasable.com, excel.dattasable.com, and dattasable.com/blog to connect CI quality gates with downstream reporting, executive KPI delivery, and automated spreadsheet workflows with complete confidence and repeatability across every environment, branch, pull request, and scheduled release pipeline in modern production data engineering and analytics automation workflows.',
        ],
      },
    ],
    relatedLinks: [
      { label: 'CLI & Usage Documentation', href: '/docs', note: 'Full reference for profile, validate, reconcile, schema diff, and report.' },
      { label: 'CI/CD Deployment Pipelines Guide', href: 'https://dattasable.com/blog/microsoft-fabric-cicd-deployment-pipelines-complete-automation-guide', external: true, note: 'Automated CI/CD deployment patterns on dattasable.com/blog.' },
      { label: 'Fabric Master', href: 'https://fabric.dattasable.com/', external: true, note: 'Enterprise pipeline governance in Microsoft Fabric.' },
    ],
  },
  {
    slug: 'preparing-power-bi-and-mis-datasets',
    subtitle:
      'A field-tested pre-load data quality checklist for Power BI developers and MIS professionals to catch duplicate dimension keys, mixed dates, and broken totals before refresh.',
    sections: [
      {
        id: 'garbage-in-broken-dax-out',
        heading: '1. Why Most "DAX Bugs" Are Actually Upstream Data Quality Bugs',
        paragraphs: [
          'In over a decade of building Power BI semantic models, Microsoft Fabric lakehouses, and automated Excel MIS packs, one pattern repeats constantly: a developer spends two hours debugging a DAX CALCULATE or relationship filter, only to discover the underlying dimension CSV had duplicate customer keys, trailing whitespace on join columns, or leading zeros stripped from product SKUs.',
          'Once bad data enters a star schema, Power BI either throws a many-to-many relationship error, silently inflates SUM() totals across duplicated rows, or hides unmatched rows under a (Blank) slicer bucket. Fixing the defect inside Power BI after refresh takes ten times longer than catching it before load.',
        ],
      },
      {
        id: 'five-pre-load-checks',
        heading: '2. Five Pre-Load Checks Before Refreshing Any BI or MIS Model',
        paragraphs: [
          'Before loading any CSV, Excel, JSON, or Parquet extract into Power BI Desktop, Power Query, or an Excel KPI workbook, run these five checks in DataVerity:',
        ],
        bullets: [
          'Key uniqueness: Run unique / composite_unique on dimension primary keys so 1-to-many relationships never break.',
          'Whitespace & null tokens: Check blankCount vs. nullCount on join keys; enable whitespace trimming if manual entries left trailing spaces.',
          'Leading-zero & ID preservation: Confirm postal codes, GL accounts, and SKU codes remain string rather than integer.',
          'Calendar date validity: Inspect invalidDateCount so malformed dates (like 2026-02-30 or mixed DD/MM vs. MM/DD strings) are caught before Date table joins.',
          'Ledger control totals: Reconcile extract totals against source control reports using decimal.js before publishing.',
        ],
      },
      {
        id: 'handling-excel-mis-exports',
        heading: '3. Taming Multi-Source Excel & MIS Spreadsheets Safely',
        paragraphs: [
          'MIS teams routinely consolidate spreadsheets submitted by regional branches, finance controllers, and operations leads. Those workbooks often mix formula cells, hidden spaces, "N/A" text inside numeric columns, and inconsistent headers.',
          'DataVerity reads cached values safely from XLSX files (blocking macro-enabled .xlsm/.xlsb/.xls and ZIP bombs), flags invalid numeric conversions per column, and lets you export clean, formula-injection-protected CSVs for downstream reporting.',
        ],
      },
      {
        id: 'catching-silent-type-coercion',
        heading: '4. Avoiding Power Query "Changed Type" Surprises',
        paragraphs: [
          'Power Query automatically inserts a Changed Type step based on the top 200 or 1,000 rows. If the first 1,000 rows of an order_notes or postal_code column happen to contain digits only, Power Query converts it to Whole Number—stripping leading zeros and throwing Error cells on row 1,450 when an alphanumeric value appears.',
          'Profiling the full file (up to 100k rows EXACT) in DataVerity reveals mixed-type exceptions and leading-zero patterns immediately before you ever open Power Query.',
        ],
      },
      {
        id: 'independent-positioning-note',
        heading: '5. How DataVerity Complements Microsoft Fabric, Power BI, and Excel',
        paragraphs: [
          'To be clear: DataVerity is an independent open-source project and is not affiliated with, endorsed by, or certified by Microsoft, nor does v0.1.0-alpha.1 ship a native Power BI or Fabric connector. Instead, DataVerity serves as a fast, privacy-first pre-flight workbench for the exact CSV, Excel, JSON, and Parquet files that feed Power BI, Microsoft Fabric, and MIS dashboards.',
        ],
        callout: {
          title: 'Explore the Full Ecosystem',
          body: 'Use DataVerity to validate and reconcile your files locally, visit excel.dattasable.com for automated Excel KPI dashboards, explore fabric.dattasable.com for Microsoft Fabric architecture, and read more guides at dattasable.com/blog.',
        },
      },
      {
        id: 'try-the-retail-orders-demo',
        heading: '6. Try the Checklist on the Synthetic Retail Orders Dataset',
        paragraphs: [
          'Want to see all five BI failure modes in action? Open the synthetic Retail Orders dataset in DataVerity: it intentionally contains duplicate order_id keys, a negative quantity, an invalid date, mixed null/blank tokens, and leading-zero customer_code values—letting you experience the full profiling, rule scorecard, and PDF report workflow in under two minutes.',
        ],
      },
      {
        id: 'reconciling-bi-extracts-against-source',
        heading: '7. Verifying Control Totals Before Publishing Executive Dashboards',
        paragraphs: [
          'Nothing erodes stakeholder trust in a Power BI or MIS dashboard faster than an executive asking why total monthly revenue differs by $142.50 from the finance ERP report. Before publishing any refreshed extract, run DataVerity’s source-to-target reconciliation between the raw ERP control export and your prepared BI staging CSV.',
          'Using decimal.js exact arithmetic and 1:1 ambiguity blocking, you can verify row-count conservation and confirm zero net variance down to the penny—saving embarrassing post-meeting fire drills.',
        ],
        bullets: [
          'Reconcile raw ERP control totals against prepared BI staging tables before refresh.',
          'Catch many-to-many join explosions early by enforcing unique dimension keys.',
          'Export masked A4 PDF evidence for finance and MIS sign-off.',
          'Combine with excel.dattasable.com KPI templates and fabric.dattasable.com Lakehouse patterns.',
        ],
      },
      {
        id: 'closing-thoughts-for-bi-teams',
        heading: '8. Making Pre-Load Verification a 60-Second Habit',
        paragraphs: [
          'Building data quality into BI and MIS workflows does not require enterprise budgets or weeks of setup. A 60-second local check in DataVerity before loading Power BI, Excel, or Fabric catches the vast majority of silent data defects while keeping sensitive business numbers completely on your machine.',
        ],
      },
      {
        id: 'star-schema-hygiene-for-power-bi',
        heading: '9. Star-Schema Hygiene: Fact vs. Dimension Validation Rules',
        paragraphs: [
          'A clean BI semantic model separates dimension tables (Customers, Products, Geography, Calendar) from fact tables (Orders, Invoices, Inventory Movements). Dimension tables require strict primary-key uniqueness (unique or composite_unique), zero blank join keys (not_null + not_blank), and preserved string formatting for alphanumeric or leading-zero codes.',
          'Fact tables require foreign-key integrity (foreign_key_exists against your dimension extract), valid numeric ranges (numeric_range on quantities and unit prices), valid calendar dates (date_range + zero invalidDateCount), and exact-decimal control-total reconciliation against upstream ERP summaries.',
          'Running those targeted rules in DataVerity before refreshing Power BI or consolidating Excel MIS packs prevents orphan rows, (Blank) slicer buckets, and broken relationship cardinality.',
        ],
      },
      {
        id: 'building-repeatable-mis-packs',
        heading: '10. From Clean Extracts to Automated KPI Dashboards',
        paragraphs: [
          'Once your extracts pass DataVerity’s pre-load checks, downstream modeling in Power BI, Microsoft Fabric, or Excel becomes dramatically simpler and more reliable. Visit excel.dattasable.com for automated Excel dashboard and KPI reporting workflows, explore fabric.dattasable.com for Microsoft Fabric architecture patterns, and read more practical BI engineering articles on dattasable.com/blog.',
        ],
      },
      {
        id: 'handling-multi-period-mis-consolidations',
        heading: '11. Multi-Period MIS Consolidations Without Silent Row Loss',
        paragraphs: [
          'Monthly MIS reporting often requires combining twelve regional spreadsheets or weekly ERP CSV drops into a single consolidated KPI model. Without pre-load validation, a single branch submitting an Excel file with a renamed column, an extra header row, or text inside a numeric revenue column silently drops records or breaks Power Query refreshes.',
          'Running each incoming extract through DataVerity’s schema diff and starter rule pack catches structural drift, invalid numbers, duplicate keys, and whitespace pollution in under a minute per file. Because processing happens locally in your browser with zero server uploads, regional payroll, margin, and customer-level spreadsheets stay strictly confidential on your workstation.',
          'Pairing clean, verified inputs with automated Excel KPI templates and structured Power BI semantic models turns monthly reporting from a stressful fire drill into a calm, repeatable engineering workflow.',
        ],
      },
      {
        id: 'documenting-assumptions-for-audit-readiness',
        heading: '12. Documenting Data Readiness for Stakeholders and Auditors',
        paragraphs: [
          'Executive stakeholders rarely ask how many Power Query steps a workbook has, but they frequently ask whether the numbers in a quarterly board deck were reconciled against source systems. Generating a masked A4 executive PDF report in DataVerity alongside your Power BI or MIS refresh gives finance, operations, and audit reviewers a clean, timestamped artifact showing exactly which rules ran, how many rows were evaluated, and whether any critical blockers existed.',
          'Over time, making pre-load profiling, schema diffing, and decimal reconciliation part of your standard BI and MIS checklist builds lasting confidence in every dashboard you deliver—across Power BI, Microsoft Fabric (fabric.dattasable.com), Excel KPI workbooks (excel.dattasable.com), and broader analytics guides on dattasable.com/blog.',
          'Start small on your next BI refresh or monthly MIS pack: drop the primary dimension and fact CSVs into DataVerity locally, confirm unique keys and string IDs, verify zero invalid calendar dates, and check control totals with decimal.js. Within a single reporting cycle, you will catch subtle data defects that previously slipped into live executive dashboards.',
        ],
      },
      {
        id: 'bi-handoff-checklist-summary',
        heading: '13. Quick Pre-Refresh Summary for Power BI and MIS Teams',
        paragraphs: [
          'Keep a simple five-point pre-refresh routine: (1) inspect schema types and preserve leading-zero IDs as string; (2) verify zero duplicate dimension keys; (3) check nullCount vs. blankCount on slicer and join columns; (4) confirm zero invalid calendar dates; and (5) reconcile extract totals against finance control reports. Following this routine in DataVerity before loading Power BI, Microsoft Fabric (fabric.dattasable.com), or Excel KPI dashboards (excel.dattasable.com) keeps reporting accurate and audit-ready—with more guides at dattasable.com/blog.',
          'Adopting local-first pre-load verification takes less than two minutes per extract and eliminates the silent join explosions, broken date hierarchies, and rounding mismatches that undermine executive trust in BI and MIS reporting.',
        ],
      },
      {
        id: 'bi-final-takeaway',
        heading: '14. Final Takeaway: Build Trust Before the Refresh Button',
        paragraphs: [
          'Great dashboards depend on trustworthy inputs. By profiling CSV, Excel, JSON, and Parquet extracts locally in DataVerity before loading Power BI, Microsoft Fabric, or MIS workbooks, BI developers and analysts catch upstream defects early, protect sensitive company data on their own machines, and deliver numbers stakeholders can rely on across every weekly, monthly, and quarterly reporting cycle. Visit dattasable.com/blog for deeper BI modeling guides, fabric.dattasable.com for Fabric lakehouse architecture, and excel.dattasable.com for automated Excel KPI templates—and launch the DataVerity Local Workbench whenever a new extract arrives for rapid, private pre-load verification before every single dashboard refresh, executive presentation, financial review, and quarterly board pack delivered to leadership, finance controllers, operations managers, business analysts, data engineers, and external audit stakeholders across global organizations every single day.',
        ],
      },
    ],
    relatedLinks: [
      { label: 'Explore Retail Orders Demo', href: '/workspace?demo=retail-orders', note: 'See duplicate keys, leading zeros, and invalid dates caught live.' },
      { label: 'Excel & MIS Platform', href: 'https://excel.dattasable.com/', external: true, note: 'Automated Excel dashboard generator & KPI reporting.' },
      { label: 'Fabric Master', href: 'https://fabric.dattasable.com/', external: true, note: 'Microsoft Fabric architecture and lakehouse guides.' },
      { label: 'Power BI Calculation Groups & DAX', href: 'https://dattasable.com/blog/power-bi-calculation-groups-in-2026-enterprise-dax-architecture-dynamic-formatting-model-optimization', external: true, note: 'Enterprise DAX & semantic model optimization on dattasable.com/blog.' },
    ],
  },
];
