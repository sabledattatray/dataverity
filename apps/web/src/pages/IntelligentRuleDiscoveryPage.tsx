import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Lock, ShieldCheck, Sparkles } from 'lucide-react';

const CATEGORIES = [
  {
    name: 'Completeness (not_null / not_blank)',
    details: 'Identifies null, empty, and whitespace-only counts on identifier and high-coverage columns.',
  },
  {
    name: 'Candidate Keys (unique_key)',
    details: 'Detects single-column unique keys and bounded composite key pairs without auto-activating critical severity.',
  },
  {
    name: 'Data Types (type_check)',
    details: 'Recommends integer, decimal, date, datetime, boolean, and leading-zero-safe string type checks.',
  },
  {
    name: 'Safe Patterns (regex)',
    details: 'Checks email syntax, flexible international phone formats, postal codes, ISO currencies, ISO dates, and structured IDs via linear-time RE2JS.',
  },
  {
    name: 'Numeric Ranges (numeric_range)',
    details: 'Separates observed min/max and IQR outliers from candidate business bounds (requiring user confirmation).',
  },
  {
    name: 'Accepted Values (accepted_values)',
    details: 'Suggests enumerated domains on low-cardinality categorical columns while warning that future categories may exist.',
  },
  {
    name: 'Cross-Column Relationships',
    details: 'Detects date ordering (due_date >= disbursement_date, delivery_date >= order_date) and arithmetic equations (total = quantity * unit_price, outstanding = loan - paid).',
  },
  {
    name: 'Functional Dependencies',
    details: 'Identifies non-trivial determinant -> dependent relationships (e.g. branch_id -> branch_name) with conflict counts.',
  },
];

export function IntelligentRuleDiscoveryPage() {
  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-10 py-10 sm:py-14 space-y-12">
      <header className="space-y-4">
        <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--dv-primary)]">
          <Sparkles className="w-4 h-4" aria-hidden={true} />
          <span>Browser-Local Deterministic Heuristics</span>
        </p>
        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-[var(--color-text-primary)]">
          Discover the Rules Your Data Needs.
        </h1>
        <p className="text-base sm:text-lg text-[var(--color-text-secondary)] max-w-3xl leading-relaxed">
          DataVerity analyzes dataset characteristics and recommends explainable validation rules that you can review, customize, and approve — entirely within your browser. No external AI service, API key, or data upload is required.
        </p>
        <div className="flex flex-wrap gap-3 pt-2">
          <Link
            to="/workspace?demo=retail-orders"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md text-sm font-semibold bg-[var(--dv-primary)] text-[var(--dv-primary-foreground)] hover:bg-[var(--dv-primary-hover)]"
          >
            <span>Try Synthetic Demo</span>
            <ArrowRight className="w-4 h-4" aria-hidden={true} />
          </Link>
          <Link
            to="/docs"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md text-sm font-semibold border border-[var(--dv-border)] bg-[var(--dv-surface)] text-[var(--dv-text-primary)]"
          >
            <span>Read Methodology Docs</span>
          </Link>
        </div>
      </header>

      <section className="space-y-4">
        <h2 className="text-2xl font-semibold text-[var(--color-text-primary)]">
          8 Supported Recommendation Categories
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {CATEGORIES.map((cat) => (
            <div
              key={cat.name}
              className="rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-5 space-y-1.5"
            >
              <h3 className="text-sm font-semibold text-[var(--color-text-primary)]">{cat.name}</h3>
              <p className="text-xs text-[var(--color-text-secondary)] leading-relaxed">{cat.details}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-6 space-y-3">
          <div className="flex items-center gap-2 text-[var(--color-primary)]">
            <ShieldCheck className="w-5 h-5" aria-hidden={true} />
            <h2 className="text-lg font-semibold text-[var(--color-text-primary)]">
              Explainable Confidence &amp; Safety
            </h2>
          </div>
          <ul className="space-y-2 text-xs text-[var(--color-text-secondary)]">
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-[var(--color-primary)] shrink-0 mt-0.5" aria-hidden={true} />
              <span>Deterministic categories: High Evidence, Medium Evidence, Low Evidence, and Needs Confirmation.</span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-[var(--color-primary)] shrink-0 mt-0.5" aria-hidden={true} />
              <span>Recommendations are advisory only — critical rules are never auto-activated.</span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-[var(--color-primary)] shrink-0 mt-0.5" aria-hidden={true} />
              <span>Every recommendation maps strictly to DataVerity&apos;s validated 17-operator RuleSchema.</span>
            </li>
          </ul>
        </div>

        <div className="rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-6 space-y-3">
          <div className="flex items-center gap-2 text-[var(--color-primary)]">
            <Lock className="w-5 h-5" aria-hidden={true} />
            <h2 className="text-lg font-semibold text-[var(--color-text-primary)]">
              Privacy &amp; Known Limitations
            </h2>
          </div>
          <ul className="space-y-2 text-xs text-[var(--color-text-secondary)]">
            <li>• Runs 100% locally in browser Web Workers with zero external LLM or API calls.</li>
            <li>• Uses deterministic heuristics, not machine learning or probabilistic guarantees.</li>
            <li>• Datasets above 100,000 rows use a bounded deterministic sample and disclose sampled scope.</li>
            <li>• Statistical observations (such as outliers or current distinct categories) always require domain confirmation.</li>
          </ul>
        </div>
      </section>
    </div>
  );
}
