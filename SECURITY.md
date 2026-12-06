# Security Policy

## Local-First Privacy Guarantee

DataVerity is designed to process datasets locally in the user's browser without transmitting raw data, schemas, or cell values to any server.

## Reporting a Vulnerability

Please **do not** open public GitHub issues for security vulnerabilities. Report suspected vulnerabilities privately to the maintainers via security contact channels listed in the repository or `SECURITY.md` once public hosting is configured.

Include:
- Description of the vulnerability and affected component/version
- Steps to reproduce or minimal proof-of-concept fixture
- Potential impact assessment

## Supported Scope

- File parsing & decompression limits (CSV, XLSX, JSON, NDJSON, Parquet)
- Formula / CSV injection & XSS prevention
- ReDoS prevention & Web Worker resource isolation
- Content Security Policy & zero-network-exfiltration guarantees
