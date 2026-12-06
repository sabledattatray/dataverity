export interface EcosystemComparisonRow {
  tool: string;
  primaryApproach: string;
  dataverityAdvantage: string;
  outsideDataverityScope: string;
  docsUrl: string;
  docsLabel: string;
}

export const ECOSYSTEM_LAST_REVIEWED = '2026-12-06';

export const ECOSYSTEM_COMPARISON_ROWS: EcosystemComparisonRow[] = [
  {
    tool: 'Great Expectations',
    primaryApproach: 'Python-based programmatic data validation, profiling, and Data Docs workflows.',
    dataverityAdvantage: 'Visual browser-local validation for ad hoc datasets without a Python runtime.',
    outsideDataverityScope: 'Python-native checkpoint orchestration, warehouse backends, and hosted expectation stores.',
    docsUrl: 'https://docs.greatexpectations.io/',
    docsLabel: 'docs.greatexpectations.io',
  },
  {
    tool: 'Soda Core',
    primaryApproach: 'YAML-configured (SodaCL) data quality checks and data contract verification.',
    dataverityAdvantage: 'Lower initial setup requirements for local file inspection and interactive rule authoring.',
    outsideDataverityScope: 'Managed Soda Cloud observability, warehouse SQL pushdown, and scheduled incident workflows.',
    docsUrl: 'https://docs.soda.io/',
    docsLabel: 'docs.soda.io',
  },
  {
    tool: 'AWS Deequ',
    primaryApproach: 'Apache Spark-based distributed data quality profiling and constraint verification.',
    dataverityAdvantage: 'No Spark cluster or cloud infrastructure required for browser-local dataset checks.',
    outsideDataverityScope: 'Distributed petabyte-scale Spark execution and native AWS Glue Data Quality integration.',
    docsUrl: 'https://pydeequ.readthedocs.io/',
    docsLabel: 'pydeequ.readthedocs.io',
  },
  {
    tool: 'Monte Carlo',
    primaryApproach: 'Managed enterprise data observability across cloud warehouses, lakes, and BI.',
    dataverityAdvantage: 'Lightweight, browser-local, zero-subscription ad hoc validation for individual files.',
    outsideDataverityScope: 'Automated ML anomaly monitoring, cross-warehouse lineage, and 24/7 production alerting.',
    docsUrl: 'https://docs.montecarlodata.com/',
    docsLabel: 'docs.montecarlodata.com',
  },
  {
    tool: 'Microsoft Purview',
    primaryApproach: 'Enterprise data governance, cataloging, classification, and compliance across estates.',
    dataverityAdvantage: 'Standalone dataset-level quality verification and financial reconciliation in the browser.',
    outsideDataverityScope: 'Organization-wide metadata cataloging, sensitivity labeling, and access governance.',
    docsUrl: 'https://learn.microsoft.com/en-us/purview/',
    docsLabel: 'learn.microsoft.com/purview',
  },
  {
    tool: 'OpenRefine',
    primaryApproach: 'Local interactive data cleaning, clustering, and tabular transformation.',
    dataverityAdvantage: 'Dedicated business rule validation, quality scorecards, and critical release gates.',
    outsideDataverityScope: 'Interactive record clustering, GREL transformations, and external reconciliation services.',
    docsUrl: 'https://openrefine.org/docs',
    docsLabel: 'openrefine.org/docs',
  },
  {
    tool: 'Excel / Power Query',
    primaryApproach: 'Spreadsheet analysis, ad hoc formulas, and M-language ETL transformations.',
    dataverityAdvantage: 'Reusable JSON validation packs, dedicated quality scoring, and exact-decimal reconciliation.',
    outsideDataverityScope: 'Spreadsheet modeling, pivot tables, Power BI desktop refresh, and general ETL authoring.',
    docsUrl: 'https://learn.microsoft.com/en-us/power-query/',
    docsLabel: 'learn.microsoft.com/power-query',
  },
  {
    tool: 'Python / Pandas',
    primaryApproach: 'Programmatic dataframe analysis, scripting, and custom validation logic.',
    dataverityAdvantage: 'Visual configuration, scorecards, and PDF/HTML reports without writing custom scripts for supported rules.',
    outsideDataverityScope: 'Arbitrary statistical modeling, ML pipelines, and custom Python ecosystem integrations.',
    docsUrl: 'https://pandas.pydata.org/docs/',
    docsLabel: 'pandas.pydata.org/docs',
  },
];

export interface SyntheticWorkloadObservation {
  id: string;
  label: string;
  dataset: string;
  rows: string;
  activeRules: string;
  ruleRowEvaluations: string;
  executionTime: string;
  passedRules: string;
  failedRules: string;
  criticalFailed?: string;
  errorFailed?: string;
  distinctAffectedRows?: string;
  violationEvents?: string;
  compositeScore: string;
  datasetCoverage: string;
  dimensionCoverage?: string;
  runStatus: 'PASS' | 'FAIL';
  releaseDecision: 'Allowed' | 'Blocked';
}

export const SYNTHETIC_WORKLOAD_OBSERVATIONS: SyntheticWorkloadObservation[] = [
  {
    id: 'clean-2000',
    label: 'Clean banking dataset',
    dataset: '01_clean_loans_2000.csv',
    rows: '2,000',
    activeRules: '11',
    ruleRowEvaluations: '22,000',
    executionTime: '12.4 ms',
    passedRules: '11',
    failedRules: '0',
    compositeScore: '100%',
    datasetCoverage: '100%',
    runStatus: 'PASS',
    releaseDecision: 'Allowed',
  },
  {
    id: 'corrupted-250k',
    label: 'Corrupted banking dataset',
    dataset: '02_corrupted_loans_250k.csv',
    rows: '250,000',
    activeRules: '11',
    ruleRowEvaluations: '2,750,000',
    executionTime: '1,758 ms',
    passedRules: '5',
    failedRules: '6',
    criticalFailed: '3',
    errorFailed: '3',
    distinctAffectedRows: '236',
    violationEvents: '236',
    compositeScore: '99.98%',
    datasetCoverage: '100%',
    dimensionCoverage: '4 of 6',
    runStatus: 'FAIL',
    releaseDecision: 'Blocked',
  },
];
