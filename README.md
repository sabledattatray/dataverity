
<div align="center">

# DataVerity

### Data Quality & Reliability Intelligence

**Trust your data. Engineer with confidence.**

An open-source, privacy-first engineering platform for data profiling, quality validation, reconciliation, schema intelligence, and data observability.

[![Website](https://img.shields.io/badge/Website-DataVerity-14B8A6?style=for-the-badge&logo=googlechrome&logoColor=white)](https://dataverity.dattasable.com/)
[![License](https://img.shields.io/badge/License-MIT-2563EB?style=for-the-badge)](LICENSE)
[![Development](https://img.shields.io/badge/Status-Active_Development-F59E0B?style=for-the-badge)](https://github.com/sabledattatray/dataverity)
[![Architecture](https://img.shields.io/badge/Architecture-Local_First-0F172A?style=for-the-badge)](#architecture)

[Explore Website](https://dataverity.dattasable.com/) ·
[Product Vision](#product-vision) ·
[Roadmap](#development-roadmap) ·
[Report an Issue](https://github.com/sabledattatray/dataverity/issues) ·
[Contribute](#contributing)

---

**Free & Open Source · Privacy First · Engineering Driven**

</div>

## Overview

DataVerity is an independent, open-source initiative designed to make data quality engineering more accessible, transparent, reproducible, and practical.

Modern organizations rely on data to drive business intelligence, operational decisions, machine learning, financial reporting, and enterprise analytics. However, the reliability of these systems depends on the quality of the underlying data.

Missing values, duplicate records, inconsistent formats, unexpected schema changes, inaccurate aggregations, and reconciliation failures can undermine even the most sophisticated analytical platforms.

DataVerity aims to address these challenges through a unified engineering workspace that helps professionals understand, validate, compare, and improve their datasets before they reach downstream systems.

The project is being developed around a local-first architecture, transparent analytical methods, and a professional user experience.

> **Project status:** DataVerity is under active development. The capabilities described in this README represent the product vision and planned implementation roadmap. Availability will be documented through verified releases.

---

## Table of Contents

- [Product Vision](#product-vision)
- [Why DataVerity?](#why-dataverity)
- [Core Principles](#core-principles)
- [Platform Capabilities](#platform-capabilities)
- [Supported Data Sources](#supported-data-sources)
- [Data Quality Framework](#data-quality-framework)
- [Engineering Workflow](#engineering-workflow)
- [Architecture](#architecture)
- [Technology Stack](#technology-stack)
- [Privacy and Security](#privacy-and-security)
- [Performance and Scalability](#performance-and-scalability)
- [Enterprise Reporting](#enterprise-reporting)
- [Use Cases](#use-cases)
- [Getting Started](#getting-started)
- [Development Roadmap](#development-roadmap)
- [Engineering Standards](#engineering-standards)
- [Product Ecosystem](#product-ecosystem)
- [Contributing](#contributing)
- [Security](#security)
- [License](#license)
- [About the Creator](#about-the-creator)

---

## Product Vision

To build a globally accessible, open-source data reliability engineering platform that empowers individuals and organizations to make confident decisions based on trustworthy data.

DataVerity is intended to bridge the gap between traditional data analysis utilities and complex enterprise data quality platforms.

The long-term vision is to provide an integrated ecosystem for:

- Data discovery and profiling
- Data quality engineering
- Dataset validation
- Source-to-target reconciliation
- Schema intelligence
- Statistical anomaly detection
- Data observability
- Engineering documentation
- Reproducible analytical workflows
- Developer automation

The platform prioritizes analytical correctness over feature quantity and transparent engineering over black-box recommendations.

---

## Why DataVerity?

Data quality should not be an afterthought.

Traditional workflows often require multiple disconnected tools, manual spreadsheet checks, custom SQL scripts, and repetitive validation processes.

DataVerity aims to bring these workflows together.

| Traditional Challenge | DataVerity Approach |
| :--- | :--- |
| Manual data inspection | Automated statistical profiling |
| Inconsistent validation | Reusable quality rules |
| Spreadsheet-based reconciliation | Structured dataset comparison |
| Undetected schema changes | Versioned schema contracts |
| Unexplained quality scores | Transparent calculation methodology |
| Sensitive data uploads | Local-first analytical processing |
| Fragmented engineering workflows | Unified analytical workspace |
| Repetitive quality reporting | Reproducible report generation |
| Complex enterprise tooling | Accessible, modular engineering tools |

---

## Core Principles

### Privacy by Design

Local processing is the default architectural direction. User datasets should remain under the user's control wherever technically feasible.

### Engineering Accuracy

Analytical results must be reproducible, testable, and based on documented calculations.

### Transparency

Quality scores, statistical methods, validation results, and recommendations must include meaningful explanations.

### Accessibility

The platform should remain accessible to individual analysts, independent developers, students, and enterprise professionals.

### Open Source

The core platform is intended to remain freely available under the MIT License.

### Interoperability

DataVerity is designed around open formats, portable configurations, and documented interfaces.

### Performance

Analytical workloads should use efficient processing engines, background workers, and memory-aware execution strategies.

### Independence

DataVerity is an independent engineering project and is not affiliated with or endorsed by any third-party technology vendor.

---

## Platform Capabilities

The following modules define the planned product scope.

### 01. Data Profiling

Understand the structure, distribution, and characteristics of a dataset.

- Dataset overview and metadata
- Row and column statistics
- Automatic data type inference
- Null and missing value analysis
- Distinct value analysis
- Cardinality measurement
- Duplicate detection
- Minimum and maximum values
- Mean, median, and standard deviation
- Quantile and percentile analysis
- Frequency distributions
- Histograms
- String length analysis
- Date range analysis
- Correlation analysis
- Outlier identification

### 02. Data Quality Intelligence

Evaluate datasets across measurable quality dimensions.

- Completeness assessment
- Uniqueness assessment
- Validity assessment
- Consistency assessment
- Timeliness assessment
- Accuracy assessment against trusted references
- Column-level quality metrics
- Dataset-level quality summaries
- Quality issue classification
- Configurable quality thresholds
- Explainable quality scores
- Recommended remediation actions

### 03. Validation Rule Engine

Create reusable, deterministic data validation rules.

- Required field validation
- Unique key validation
- Data type validation
- Numeric range validation
- String length validation
- Regular expression validation
- Allowed value validation
- Date range validation
- Cross-column validation
- Conditional validation
- Referential integrity checks
- Custom rule expressions
- Rule severity classification
- Configurable pass/fail thresholds
- Importable and exportable rule packs

### 04. Data Reconciliation

Compare datasets and identify discrepancies between systems.

- Source-to-target comparison
- Row count reconciliation
- Aggregate reconciliation
- Financial amount reconciliation
- Key-based record matching
- Missing record detection
- Duplicate key identification
- Column-level comparison
- Changed value detection
- Configurable numeric tolerances
- Reconciliation exception reports
- Comparison summaries

### 05. Schema Intelligence

Understand and monitor dataset structure.

- Schema extraction
- Data type inference
- Schema comparison
- Added column detection
- Removed column detection
- Renamed column candidates
- Data type change detection
- Nullability changes
- Schema contract validation
- Compatibility assessment
- Versioned schema snapshots
- Schema drift reporting

### 06. Statistical Anomaly Detection

Identify unusual data patterns using explainable statistical methods.

- Interquartile range analysis
- Z-score analysis
- Median absolute deviation
- Distribution change detection
- Unexpected value frequency
- Missing value spikes
- Duplicate record spikes
- Volume anomalies
- Historical metric comparisons

Statistical anomalies are indicators for investigation, not automatic proof of incorrect data.

### 07. Data Observability

Provide visibility into data reliability over time.

Planned capabilities include:

- Historical quality metrics
- Dataset freshness monitoring
- Schema drift monitoring
- Quality trend analysis
- Configurable quality alerts
- Dataset health history
- Scheduled validation
- Incident tracking
- Quality regression detection

Continuous monitoring will require an optional persistent execution environment.

### 08. Data Explorer

Provide an interactive environment for dataset investigation.

- Virtualized data tables
- Column filtering
- Sorting and searching
- Column selection
- Record inspection
- Quality issue highlighting
- Dataset summaries
- Statistical visualizations
- Filtered dataset exports
- Local analytical SQL queries

### 09. Enterprise Reporting

Transform analytical findings into professional engineering reports.

- Executive summaries
- Dataset profiling reports
- Data quality assessment reports
- Validation rule reports
- Reconciliation reports
- Schema drift reports
- Statistical anomaly reports
- Quality improvement recommendations
- Calculation methodology
- Report provenance and metadata

### 10. Connected Engineering Workspace

Support reproducible and portable analytical workflows.

- Local projects
- Saved assessment configurations
- Reusable validation rules
- Dataset comparison sessions
- Portable project files
- Assessment history
- Report generation
- Workspace import and export
- Configurable data retention

---

## Supported Data Sources

Data source support will be introduced incrementally.

| Data Source | Planned Support |
| :--- | :--- |
| CSV | Initial release |
| TSV | Initial release |
| Microsoft Excel | Initial release |
| JSON | Initial release |
| NDJSON | Initial release |
| Apache Parquet | Initial release |
| Apache Arrow | Planned |
| PostgreSQL | Future integration |
| Microsoft SQL Server | Future integration |
| MySQL | Future integration |
| Microsoft Fabric OneLake | Future integration |
| Fabric Lakehouse | Future integration |
| Fabric Warehouse | Future integration |
| REST APIs | Future integration |
| Cloud object storage | Future integration |

Database and cloud integrations will use supported authentication mechanisms and appropriate security boundaries.

---

## Data Quality Framework

DataVerity is designed around six commonly used dimensions of data quality.

| Dimension | Description |
| :--- | :--- |
| Completeness | Whether required data is present |
| Uniqueness | Whether records satisfy defined uniqueness constraints |
| Validity | Whether values conform to specified rules and formats |
| Consistency | Whether related values satisfy defined consistency rules |
| Timeliness | Whether data satisfies freshness requirements |
| Accuracy | Whether values agree with a trusted reference or verified source |

### Example Completeness Calculation

```text
Completeness (%) =
    Non-missing applicable values
    ----------------------------- × 100
    Total applicable values
```

### Example Validation Calculation

```text
Validation Pass Rate (%) =
    Records satisfying the rule
    --------------------------- × 100
    Records evaluated
```

### Composite Quality Score

```text
Quality Score =
    Sum of (Dimension Score × Dimension Weight)
    ------------------------------------------
    Sum of Applicable Dimension Weights
```

Quality scores must disclose:

- Calculation methodology
- Applied rules
- Dimension weights
- Applicable record counts
- Excluded records
- Sampling limitations
- Missing assessment dimensions
- Calculation engine version

Dimensions that cannot be evaluated must be identified as not assessed rather than assigned an artificial perfect score.

A statistical quality score alone cannot establish real-world data accuracy.

---

## Engineering Workflow

```mermaid
flowchart TD
    A[Data Sources] --> B[Secure Data Ingestion]
    B --> C[Schema Discovery]
    C --> D[Data Profiling]

    D --> E[Quality Assessment]
    D --> F[Statistical Analysis]
    D --> G[Schema Intelligence]

    E --> H[Validation Rule Engine]
    F --> I[Anomaly Detection]
    G --> J[Schema Contract Validation]

    H --> K[Engineering Findings]
    I --> K
    J --> K

    K --> L[Remediation Recommendations]
    K --> M[Enterprise Reports]
    K --> N[Portable Assessment]

    N --> O[Historical Monitoring - Future]
```

---

## Architecture

DataVerity is designed around a modular, local-first analytical architecture.

```mermaid
flowchart TB
    subgraph UI["Presentation Layer"]
        A[Public Website]
        B[Engineering Workspace]
        C[Data Explorer]
        D[Report Viewer]
    end

    subgraph CORE["Application Layer"]
        E[Workspace Manager]
        F[Validation Engine]
        G[Profiling Engine]
        H[Reconciliation Engine]
        I[Schema Intelligence]
        J[Report Engine]
    end

    subgraph ANALYTICS["Analytical Processing"]
        K[Web Workers]
        L[DuckDB-Wasm]
        M[Apache Arrow]
        N[Statistical Functions]
    end

    subgraph STORAGE["Local Storage"]
        O[IndexedDB]
        P[OPFS]
        Q[Portable Project Files]
    end

    subgraph FUTURE["Optional Future Services"]
        R[Database Connectors]
        S[Monitoring Service]
        T[CLI and SDK]
        U[API and MCP]
    end

    UI --> CORE
    CORE --> ANALYTICS
    CORE --> STORAGE
    CORE -.-> FUTURE
```

### Architectural Objectives

- Separation of presentation and analytical logic
- Deterministic calculation engines
- Versioned analytical result contracts
- Background processing
- Memory-aware data ingestion
- Portable workspace configurations
- Modular data source adapters
- Extensible validation rules
- Independent reporting components
- Optional backend services

The initial browser-based architecture is intended to minimize infrastructure dependencies and avoid mandatory server-side processing of user datasets.

---

## Technology Stack

<div align="center">

![Next.js](https://img.shields.io/badge/Next.js-000000?style=for-the-badge&logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)
![DuckDB](https://img.shields.io/badge/DuckDB-FFF000?style=for-the-badge&logo=duckdb&logoColor=black)
![WebAssembly](https://img.shields.io/badge/WebAssembly-654FF0?style=for-the-badge&logo=webassembly&logoColor=white)
![Apache Arrow](https://img.shields.io/badge/Apache_Arrow-0F172A?style=for-the-badge)
![Python](https://img.shields.io/badge/Python-3776AB?style=for-the-badge&logo=python&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?style=for-the-badge&logo=postgresql&logoColor=white)
![GitHub Actions](https://img.shields.io/badge/GitHub_Actions-2088FF?style=for-the-badge&logo=githubactions&logoColor=white)

</div>

| Layer | Proposed Technology |
| :--- | :--- |
| Application framework | Next.js |
| Frontend | React |
| Programming language | TypeScript |
| Styling | Tailwind CSS |
| Design components | shadcn/ui |
| Typography | Geist |
| Analytical engine | DuckDB-Wasm |
| Columnar data | Apache Arrow |
| Background processing | Web Workers |
| Local persistence | IndexedDB / OPFS |
| Data visualization | Recharts or compatible charting library |
| Unit testing | Vitest |
| Browser testing | Playwright |
| Accessibility testing | axe-core |
| CI/CD | GitHub Actions |
| Future backend | Python |
| Future analytical processing | Polars |
| Future persistent storage | PostgreSQL |

The final dependency selection will be validated against security, licensing, compatibility, performance, and deployment requirements.

---

## Privacy and Security

DataVerity is being designed with privacy as a foundational architectural requirement.

### Privacy Objectives

- Local-first dataset processing
- No mandatory registration for core local tools
- No mandatory cloud storage
- No automatic dataset transmission
- Explicit consent for remote integrations
- User-controlled workspace persistence
- Configurable local data deletion
- Transparent data handling documentation
- No dataset contents in telemetry

### Security Objectives

- File format and size validation
- Malicious input handling
- Resource consumption limits
- Safe analytical query execution
- Spreadsheet formula injection protection
- Cross-site scripting prevention
- Dependency vulnerability monitoring
- Secure connector authentication
- Least-privilege access
- Content Security Policy
- Responsible vulnerability disclosure

Local-first processing reduces certain data exposure risks but does not eliminate all security risks.

Users should evaluate the platform against their organization's data handling and compliance requirements before processing sensitive production datasets.

---

## Performance and Scalability

DataVerity aims to provide responsive analytical workflows through:

- Columnar data processing
- WebAssembly-powered analytics
- Background worker execution
- Efficient analytical SQL operations
- Virtualized data tables
- Lazy-loaded application modules
- Memory-aware execution
- Configurable sampling
- Progressive result generation
- Cancellable analytical workloads

Performance benchmarks will be published with documented hardware, browser versions, dataset characteristics, and execution conditions.

No fixed dataset capacity or performance guarantee is claimed before benchmark verification.

---

## Enterprise Reporting

DataVerity aims to generate professional, audit-friendly engineering reports.

Each report should include applicable information such as:

- Unique report identifier
- Generation timestamp
- Assessment metadata
- Dataset characteristics
- Executive summary
- Quality dimension results
- Validation findings
- Statistical visualizations
- Reconciliation exceptions
- Schema changes
- Calculation methodology
- Sampling assumptions
- Analytical limitations
- Application version
- Calculation engine version
- Recommended next actions

### Planned Export Formats

| Format | Purpose |
| :--- | :--- |
| PDF | Professional engineering reports |
| CSV | Detailed analytical results |
| JSON | Structured machine-readable results |
| Markdown | Technical documentation |
| HTML | Portable report presentation |
| Parquet | Analytical dataset exchange |

---

## Use Cases

### Data Engineering

- Validate incoming datasets before ingestion.
- Compare source and target systems.
- Detect schema changes.
- Investigate data pipeline failures.
- Establish reusable data contracts.

### Business Intelligence

- Validate datasets before dashboard development.
- Detect duplicate records affecting aggregations.
- Investigate inconsistent business metrics.
- Assess reporting data completeness.
- Improve confidence in analytical models.

### Financial Services

- Reconcile transaction datasets.
- Investigate financial discrepancies.
- Validate account and customer identifiers.
- Identify unusual transaction patterns.
- Generate reproducible assessment reports.

### Excel and MIS Reporting

- Profile large operational spreadsheets.
- Identify missing and duplicate records.
- Validate reporting datasets.
- Compare periodic extracts.
- Reduce repetitive manual quality checks.

### Enterprise Migration

- Compare legacy and target datasets.
- Validate migration completeness.
- Detect unexpected schema differences.
- Reconcile financial and operational totals.
- Document migration exceptions.

### Microsoft Fabric

- Validate datasets before Lakehouse ingestion.
- Profile analytical data extracts.
- Assess data quality before semantic model development.
- Support migration reconciliation.
- Complement capacity planning and engineering workflows.

Direct Microsoft Fabric integrations are planned for future releases.

---

## Getting Started

### Website

Explore the project at:

**https://dataverity.dattasable.com/**

### Repository

```bash
git clone https://github.com/sabledattatray/dataverity.git

cd dataverity
```

### Development Environment

The planned application uses Node.js, TypeScript, and a modern frontend development toolchain.

Once the application scaffold and package scripts are available:

```bash
npm ci
npm run dev
```

The development server is expected to be available at:

```text
http://localhost:3000
```

### Production Build

```bash
npm run build
```

### Code Quality and Testing

Planned standard development commands:

```bash
npm run lint
npm run typecheck
npm run test
npm run test:e2e
```

Refer to the repository's actual package configuration and release documentation for supported commands, runtime requirements, and deployment instructions.

---

## Proposed Repository Structure

```text
dataverity/
│
├── app/
│   ├── workspace/
│   ├── profiling/
│   ├── quality/
│   ├── validation/
│   ├── reconciliation/
│   ├── schema/
│   ├── reports/
│   ├── docs/
│   └── blog/
│
├── components/
│   ├── ui/
│   ├── charts/
│   ├── layout/
│   ├── workspace/
│   └── reports/
│
├── lib/
│   ├── analytics/
│   ├── profiling/
│   ├── quality/
│   ├── validation/
│   ├── reconciliation/
│   ├── schema/
│   ├── statistics/
│   ├── security/
│   ├── storage/
│   └── exports/
│
├── workers/
├── hooks/
├── types/
├── config/
├── public/
├── datasets/
├── tests/
│   ├── unit/
│   ├── integration/
│   ├── regression/
│   └── e2e/
│
├── docs/
├── scripts/
├── .github/
│   └── workflows/
│
├── README.md
├── LICENSE
├── CONTRIBUTING.md
├── SECURITY.md
├── CODE_OF_CONDUCT.md
├── CHANGELOG.md
└── package.json
```

This structure is an architectural proposal and will evolve with implementation requirements.

---

## Development Roadmap

### Phase 0 — Engineering Foundation

- [ ] Requirements traceability matrix
- [ ] Technical architecture
- [ ] Repository initialization
- [ ] Premium design system
- [ ] Security threat model
- [ ] Analytical result contracts
- [ ] Automated testing infrastructure
- [ ] Continuous integration

### Phase 1 — Data Profiling Engine

- [ ] Local analytical workspace
- [ ] Secure file ingestion
- [ ] DuckDB-Wasm integration
- [ ] Data explorer
- [ ] Schema discovery
- [ ] Statistical profiling
- [ ] Missing value analysis
- [ ] Duplicate detection
- [ ] Interactive visualizations

### Phase 2 — Data Quality Intelligence

- [ ] Data quality dimensions
- [ ] Deterministic validation engine
- [ ] Custom validation rules
- [ ] Reusable rule packs
- [ ] Quality scoring methodology
- [ ] Quality issue classification
- [ ] Statistical anomaly detection
- [ ] Additional file formats

### Phase 3 — Reconciliation and Schema Intelligence

- [ ] Source-to-target reconciliation
- [ ] Key-based record comparison
- [ ] Aggregate reconciliation
- [ ] Financial reconciliation
- [ ] Schema comparison
- [ ] Schema contracts
- [ ] Portable workspace projects
- [ ] Assessment import and export

### Phase 4 — Reporting and Production Hardening

- [ ] Professional PDF reports
- [ ] CSV and JSON exports
- [ ] Calculation provenance
- [ ] Technical documentation
- [ ] Accessibility validation
- [ ] Performance benchmarking
- [ ] Security auditing
- [ ] SEO and structured data
- [ ] Production readiness assessment

### Phase 5 — Stable Public Release

- [ ] Verified production deployment
- [ ] Release documentation
- [ ] Sample datasets
- [ ] User guides
- [ ] Contribution guidelines
- [ ] GitHub release
- [ ] Public feedback channels
- [ ] Release regression testing

### Phase 6 — Enterprise and Developer Ecosystem

- [ ] PostgreSQL connectivity
- [ ] SQL Server connectivity
- [ ] Historical quality monitoring
- [ ] Scheduled validation
- [ ] Quality alerts
- [ ] Microsoft Fabric integration
- [ ] Python analytical services
- [ ] Command-line interface
- [ ] Developer SDK
- [ ] Documented API
- [ ] MCP server
- [ ] Self-hosted deployment options

Roadmap items will be marked complete only after implementation and verification.

---

## Engineering Standards

DataVerity is committed to measurable engineering quality.

| Category | Engineering Objective |
| :--- | :--- |
| Calculation accuracy | Deterministic and reproducible results |
| Code quality | Zero unresolved lint errors |
| Type safety | Strict TypeScript configuration |
| Testing | Unit, integration, regression, and browser tests |
| Core engine coverage | Target at least 90% branch coverage |
| Accessibility | WCAG 2.2 AA target |
| Performance | Core Web Vitals good thresholds |
| Security | No known unresolved critical or high-severity production dependency advisories at release |
| Documentation | Versioned technical and user documentation |
| Privacy | Explicit consent for remote data processing |
| Deployment | Reproducible builds and documented rollback |
| Reporting | Transparent calculations and traceable metadata |

These are engineering targets, not current measured achievements. Verified metrics will be published in release documentation.

---

## Documentation

The planned documentation ecosystem includes:

| Documentation Area | Purpose |
| :--- | :--- |
| Getting Started | Installation and first assessment |
| User Guide | Platform workflows and tools |
| Data Profiling | Statistical methods and interpretation |
| Quality Framework | Quality dimensions and scoring |
| Validation Rules | Rule definitions and examples |
| Reconciliation | Comparison and matching methodology |
| Schema Intelligence | Contracts and drift detection |
| Architecture | System design and data flow |
| Privacy | Data handling and storage behavior |
| Security | Threat model and security practices |
| Developer Guide | Contribution and extension workflows |
| Release Notes | Verified features and known limitations |

---

## Product Ecosystem

DataVerity is part of an independent engineering product ecosystem focused on data analytics, automation, and enterprise engineering.

| Platform | Specialization | Website |
| :--- | :--- | :--- |
| DataVerity | Data quality and reliability engineering | [Explore](https://dataverity.dattasable.com/) |
| Fabric Master | Microsoft Fabric engineering, capacity planning, and FinOps | [Explore](https://fabric.dattasable.com/) |
| Excel Platform | Excel, MIS reporting, and automation | [Explore](https://excel.dattasable.com/) |
| Datta Sable | Professional portfolio, consulting, and technical publications | [Explore](https://dattasable.com/) |

### Complementary Engineering Workflows

```mermaid
flowchart LR
    A[Data Preparation] --> B[Data Quality]
    B --> C[Platform Engineering]
    C --> D[Business Intelligence]

    E[Excel Platform] -.-> A
    F[DataVerity] -.-> B
    G[Fabric Master] -.-> C
```

Each product is independently usable. Future interoperability will prioritize open formats, documented interfaces, and explicit user consent.

---

## Contributing

DataVerity welcomes constructive feedback and contributions from:

- Data engineers
- Business intelligence developers
- Software engineers
- Data architects
- Database professionals
- Data quality specialists
- Statistical analysts
- Security researchers
- Technical writers
- Open-source contributors

### Ways to Contribute

- Report bugs and calculation discrepancies.
- Suggest engineering improvements.
- Contribute validation rules.
- Improve statistical methods.
- Create synthetic test datasets.
- Improve accessibility.
- Optimize analytical performance.
- Improve technical documentation.
- Contribute automated tests.
- Review architectural decisions.

### Contribution Workflow

1. Fork the repository.
2. Create a descriptive feature branch.
3. Implement the proposed changes.
4. Add appropriate automated tests.
5. Run the repository's quality checks.
6. Document the changes and limitations.
7. Submit a pull request.

```bash
git checkout -b feature/your-feature-name

git add .

git commit -m "feat: describe your improvement"

git push origin feature/your-feature-name
```

Contributions involving analytical calculations should include reproducible examples and expected results.

Please avoid submitting confidential, proprietary, or personally identifiable datasets.

---

## Security

Security vulnerabilities should be reported responsibly.

Do not disclose sensitive vulnerability details through public GitHub issues.

Use GitHub's private vulnerability reporting feature when enabled, or contact the project maintainer privately through the official website.

Security reports should include:

- Affected component
- Application version
- Reproduction steps
- Potential impact
- Relevant environment information
- Suggested mitigation, if available

[Report a Security Vulnerability](https://github.com/sabledattatray/dataverity/security)

---

## Feedback and Community

DataVerity is being developed with a community-oriented approach.

Feedback from real engineering workflows is particularly valuable.

- [Report a Bug](https://github.com/sabledattatray/dataverity/issues)
- [Request a Feature](https://github.com/sabledattatray/dataverity/issues)
- [Explore the Project](https://dataverity.dattasable.com/)
- [Contact the Creator](https://dattasable.com/)

If DataVerity aligns with your engineering interests, consider starring the repository to follow its development.

---

## License

DataVerity is intended to be released under the **MIT License**.

See the [LICENSE](LICENSE) file for the applicable license terms.

Third-party dependencies remain subject to their respective licenses.

---

## Disclaimer

DataVerity is an independent, open-source engineering project.

Analytical findings, quality scores, anomaly indicators, and recommendations are intended to support professional investigation and engineering decisions.

They do not constitute a guarantee of data accuracy, regulatory compliance, production readiness, or business outcomes.

Users are responsible for validating results against their own data, business rules, security policies, and operational requirements.

References to Microsoft Fabric, Power BI, Microsoft Excel, and other third-party technologies are descriptive. DataVerity is not an official product of Microsoft or any other referenced technology vendor.

---

## About the Creator

**Datta Sable**

Independent BI & Automation Consultant  
Microsoft Fabric Community Blog Author  
Data Engineering, Business Intelligence & Full-Stack Development

With over 10 years of professional experience in business intelligence, MIS reporting, analytics, and automation, Datta Sable develops independent engineering solutions focused on practical enterprise challenges.

Areas of expertise include:

- Microsoft Fabric
- Power BI
- SQL
- Python
- Advanced Excel
- Data engineering
- Business intelligence architecture
- Reporting automation
- Full-stack application development

DataVerity continues the mission of building accessible, transparent, and technically credible engineering tools for the global data community.

<div align="center">

[![Portfolio](https://img.shields.io/badge/Portfolio-dattasable.com-0F172A?style=for-the-badge&logo=googlechrome&logoColor=white)](https://dattasable.com/)
[![GitHub](https://img.shields.io/badge/GitHub-sabledattatray-181717?style=for-the-badge&logo=github&logoColor=white)](https://github.com/sabledattatray)
[![Fabric Master](https://img.shields.io/badge/Fabric_Master-Engineering_Platform-2563EB?style=for-the-badge)](https://fabric.dattasable.com/)

</div>

---

<div align="center">

## Build Better Data. Build Better Decisions.

**DataVerity — Trust your data. Engineer with confidence.**

[![Stars](https://img.shields.io/github/stars/sabledattatray/dataverity?style=social)](https://github.com/sabledattatray/dataverity/stargazers)
[![Forks](https://img.shields.io/github/forks/sabledattatray/dataverity?style=social)](https://github.com/sabledattatray/dataverity/forks)

If you find this project valuable, consider giving it a star.

Your feedback, contributions, and support help shape the future of DataVerity.

---

Copyright © 2026 Datta Sable

**Independent Engineering · Open Source · Built for the Data Community**

[Website](https://dataverity.dattasable.com/) ·
[GitHub](https://github.com/sabledattatray/dataverity) ·
[Portfolio](https://dattasable.com/)

</div>
