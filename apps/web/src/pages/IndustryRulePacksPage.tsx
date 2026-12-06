import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Building2, CheckCircle2, Lock, Sparkles } from 'lucide-react';
import { INDUSTRY_PACKS } from '@dataverity/fixtures';

export function IndustryRulePacksPage() {
  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-10 py-10 sm:py-14 space-y-12">
      <header className="space-y-4">
        <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--dv-primary)]">
          <Building2 className="w-4 h-4" aria-hidden={true} />
          <span>Industry Intelligence &amp; Smart Column Mapping</span>
        </p>
        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-[var(--color-text-primary)]">
          Industry Intelligence for Better Data Quality.
        </h1>
        <p className="text-base sm:text-lg text-[var(--color-text-secondary)] max-w-3xl leading-relaxed">
          Start with reusable, industry-aware validation templates. Map your columns, configure business requirements, and validate your data entirely within your browser.
        </p>
        <div className="flex flex-wrap gap-3 pt-2">
          <Link
            to="/workspace?demo=retail-orders"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md text-sm font-semibold bg-[var(--dv-primary)] text-[var(--dv-primary-foreground)] hover:bg-[var(--dv-primary-hover)]"
          >
            <span>Open Workbench</span>
            <ArrowRight className="w-4 h-4" aria-hidden={true} />
          </Link>
          <Link
            to="/intelligent-rule-discovery"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md text-sm font-semibold border border-[var(--dv-border)] bg-[var(--dv-surface)] text-[var(--dv-text-primary)]"
          >
            <span>Intelligent Rule Discovery</span>
          </Link>
          <Link
            to="/docs"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md text-sm font-semibold border border-[var(--dv-border)] bg-[var(--dv-surface)] text-[var(--dv-text-primary)]"
          >
            <span>Documentation</span>
          </Link>
        </div>
      </header>

      <section className="space-y-4">
        <h2 className="text-2xl font-semibold text-[var(--color-text-primary)]">
          6 Supported Industry Rule Pack Libraries
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {INDUSTRY_PACKS.map((pack) => (
            <article
              key={pack.packId}
              className="rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-5 space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-[var(--color-text-primary)]">
                  {pack.industryLabel}
                </h3>
                <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-[var(--color-bg-muted)]">
                  {pack.templates.length} templates
                </span>
              </div>
              <div className="text-xs font-medium text-[var(--dv-primary)]">{pack.datasetCategory}</div>
              <p className="text-xs text-[var(--color-text-secondary)] leading-relaxed">
                {pack.description}
              </p>
            </article>
          ))}
        </div>
      </section>

      <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-6 space-y-3">
          <div className="flex items-center gap-2 text-[var(--color-primary)]">
            <Sparkles className="w-5 h-5" aria-hidden={true} />
            <h2 className="text-lg font-semibold text-[var(--color-text-primary)]">
              Smart Column Mapping &amp; Grain Safety
            </h2>
          </div>
          <ul className="space-y-2 text-xs text-[var(--color-text-secondary)]">
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-[var(--color-primary)] shrink-0 mt-0.5" aria-hidden={true} />
              <span>Matches business fields using exact names, normalized names, known aliases, token similarity, and semantic classifications.</span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-[var(--color-primary)] shrink-0 mt-0.5" aria-hidden={true} />
              <span>Ambiguous matches (e.g. Sanctioned Amount vs Principal) never auto-map silently and require explicit user selection.</span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-[var(--color-primary)] shrink-0 mt-0.5" aria-hidden={true} />
              <span>Uniqueness rules require explicit dataset grain confirmation (e.g. loan-level vs transaction-level, order-header vs line-item).</span>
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
            <li>• All column mapping, configuration, and rule execution runs locally in browser Web Workers.</li>
            <li>• Industry templates encode common assumptions—never regulatory, RBI, payroll, or Power BI certifications.</li>
            <li>• Cross-table/ledger balancing and schema drift checks are routed to Reconciliation and Schema Contract workflows.</li>
          </ul>
        </div>
      </section>
    </div>
  );
}
