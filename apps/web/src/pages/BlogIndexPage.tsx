import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  Clock,
  Cpu,
  Database,
  ExternalLink,
  FileSpreadsheet,
  FileText,
  Scale,
  Search,
  ShieldCheck,
} from 'lucide-react';
import { BLOG_ARTICLES } from '../data/blogIndex.js';
import { AuthorCard } from '../components/AuthorCard.js';

const CATEGORIES = [
  'All',
  'Data Quality',
  'Engineering',
  'Reconciliation',
  'Security & Privacy',
  'BI & Automation',
];

function getCategoryIcon(category: string) {
  switch (category) {
    case 'Data Quality':
      return Database;
    case 'Reconciliation':
      return Scale;
    case 'Security & Privacy':
      return ShieldCheck;
    case 'BI & Automation':
      return FileSpreadsheet;
    default:
      return Cpu;
  }
}

export function BlogIndexPage() {
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return BLOG_ARTICLES.filter((article) => {
      const matchesCategory =
        selectedCategory === 'All' || article.category === selectedCategory;
      if (!matchesCategory) return false;
      if (!q) return true;
      return (
        article.title.toLowerCase().includes(q) ||
        article.description.toLowerCase().includes(q) ||
        article.keywords.some((k) => k.toLowerCase().includes(q))
      );
    });
  }, [query, selectedCategory]);

  const showFeatured = selectedCategory === 'All' && query.trim() === '' && filtered.length > 1;
  const featuredArticle = showFeatured ? filtered[0] : undefined;
  const gridArticles = showFeatured ? filtered.slice(1) : filtered;

  return (
    <div className="max-w-[1240px] mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-12">
      {/* Header */}
      <header className="max-w-3xl space-y-4">
        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--color-primary)]">
          DATAVERITY ENGINEERING BLOG
        </p>
        <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-[var(--color-text-primary)] leading-tight">
          Data Quality, Reconciliation &amp; Local-First Engineering
        </h1>
        <p className="text-base sm:text-lg text-[var(--color-text-secondary)] leading-relaxed">
          In-depth technical guides (1,500+ words each) on browser-local data profiling, schema
          contracts, exact-decimal financial reconciliation, Parquet inspection, and BI/MIS
          preparation.
        </p>
        <div className="flex flex-wrap items-center gap-4 pt-1 text-sm">
          <a
            href="https://dattasable.com/blog"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-[var(--color-primary)] hover:underline font-medium"
          >
            <BookOpen className="w-4 h-4" aria-hidden={true} />
            <span>More BI &amp; Automation Articles on dattasable.com/blog</span>
            <ExternalLink className="w-3.5 h-3.5" aria-hidden={true} />
          </a>
        </div>
      </header>

      {/* Filter & Search Bar */}
      <section aria-label="Filter articles" className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-y border-[var(--color-border-subtle)] py-4">
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Article categories">
          {CATEGORIES.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                aria-pressed={active}
                className={`px-3 py-1.5 rounded-md text-xs sm:text-sm font-medium cursor-pointer transition-colors ${
                  active
                    ? 'bg-[var(--color-primary)] text-[var(--color-primary-contrast)]'
                    : 'border border-[var(--color-border)] bg-[var(--color-bg-surface)] text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-muted)]'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        <div className="relative w-full md:w-72">
          <Search
            className="w-4 h-4 text-[var(--color-text-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden={true}
          />
          <label htmlFor="blog-search" className="sr-only">
            Search blog articles
          </label>
          <input
            id="blog-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search topics or keywords..."
            className="w-full pl-9 pr-3 py-2 rounded-md border border-[var(--color-border)] bg-[var(--color-bg-surface)] text-sm text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)]"
          />
        </div>
      </section>

      {/* Featured Spotlight Card */}
      {featuredArticle && (
        <article className="group rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] overflow-hidden shadow-xs hover:shadow-md hover:border-[var(--color-primary)] transition-all duration-200">
          <div className="h-1.5 w-full bg-[var(--color-primary)]" />
          <div className="p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-8 space-y-4">
              <div className="flex flex-wrap items-center gap-3 text-xs">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[var(--color-bg-muted)] font-semibold text-[var(--color-primary)]">
                  <ShieldCheck className="w-3.5 h-3.5" aria-hidden={true} />
                  <span>Featured · {featuredArticle.category}</span>
                </span>
                <span className="inline-flex items-center gap-1.5 font-mono text-[var(--color-text-muted)]">
                  <Clock className="w-3.5 h-3.5" aria-hidden={true} />
                  <span>{featuredArticle.readTimeMinutes} min read</span>
                </span>
                <span className="inline-flex items-center gap-1.5 font-mono text-[var(--color-text-muted)]">
                  <FileText className="w-3.5 h-3.5" aria-hidden={true} />
                  <span>{featuredArticle.wordCount.toLocaleString()} words</span>
                </span>
              </div>

              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[var(--color-text-primary)] leading-snug">
                <Link to={`/blog/${featuredArticle.slug}`} className="hover:text-[var(--color-primary)]">
                  {featuredArticle.title}
                </Link>
              </h2>

              <p className="text-sm sm:text-base text-[var(--color-text-secondary)] leading-relaxed">
                {featuredArticle.description}
              </p>

              <div className="flex flex-wrap gap-1.5">
                {featuredArticle.keywords.map((kw) => (
                  <span
                    key={kw}
                    className="text-[11px] font-mono px-2 py-0.5 rounded-md border border-[var(--color-border-subtle)] bg-[var(--color-bg-muted)] text-[var(--color-text-muted)]"
                  >
                    {kw}
                  </span>
                ))}
              </div>
            </div>

            <div className="lg:col-span-4 flex flex-col lg:items-end justify-between gap-4 border-t lg:border-t-0 lg:border-l border-[var(--color-border-subtle)] pt-4 lg:pt-0 lg:pl-6">
              <div className="flex items-center gap-3 lg:flex-row-reverse text-xs text-[var(--color-text-muted)] lg:text-right">
                <img
                  src="/images/datta-sable.webp"
                  alt="Datta Sable"
                  width={40}
                  height={40}
                  loading="lazy"
                  decoding="async"
                  className="w-10 h-10 shrink-0 rounded-full object-cover border border-[var(--color-border)]"
                />
                <div className="space-y-0.5">
                  <p className="font-semibold text-[var(--color-text-primary)]">Datta Sable</p>
                  <p>Published {featuredArticle.publishedAt}</p>
                </div>
              </div>
              <Link
                to={`/blog/${featuredArticle.slug}`}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-md text-sm font-medium bg-[var(--color-primary)] text-[var(--color-primary-contrast)] hover:bg-[var(--color-primary-hover)] w-full sm:w-auto"
              >
                <span>Read featured guide</span>
                <ArrowRight className="w-4 h-4" aria-hidden={true} />
              </Link>
            </div>
          </div>
        </article>
      )}

      {/* Articles Grid */}
      <section aria-label="Blog articles" className="space-y-4">
        {gridArticles.length === 0 && !featuredArticle ? (
          <div className="rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-8 text-center text-sm text-[var(--color-text-secondary)]">
            No articles matched your filter. Try clearing your search or selecting All categories.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {gridArticles.map((article) => {
              const CatIcon = getCategoryIcon(article.category);
              return (
                <article
                  key={article.slug}
                  className="group rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] overflow-hidden flex flex-col justify-between shadow-xs hover:shadow-md hover:-translate-y-0.5 hover:border-[var(--color-primary)] transition-all duration-200"
                >
                  <div>
                    <div className="h-1 w-full bg-[var(--color-border-subtle)] group-hover:bg-[var(--color-primary)] transition-colors" />
                    <div className="p-6 space-y-3.5">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[var(--color-bg-muted)] font-semibold text-[var(--color-primary)]">
                          <CatIcon className="w-3.5 h-3.5" aria-hidden={true} />
                          <span>{article.category}</span>
                        </span>
                        <span className="inline-flex items-center gap-1.5 font-mono text-[var(--color-text-muted)]">
                          <Clock className="w-3.5 h-3.5" aria-hidden={true} />
                          <span>{article.readTimeMinutes} min</span>
                          <span>·</span>
                          <span>{article.wordCount.toLocaleString()} words</span>
                        </span>
                      </div>

                      <h2 className="text-lg sm:text-xl font-semibold text-[var(--color-text-primary)] leading-snug">
                        <Link
                          to={`/blog/${article.slug}`}
                          className="group-hover:text-[var(--color-primary)] transition-colors"
                        >
                          {article.title}
                        </Link>
                      </h2>

                      <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">
                        {article.description}
                      </p>

                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {article.keywords.slice(0, 4).map((kw) => (
                          <span
                            key={kw}
                            className="text-[11px] font-mono px-2 py-0.5 rounded-md border border-[var(--color-border-subtle)] bg-[var(--color-bg-muted)] text-[var(--color-text-muted)]"
                          >
                            {kw}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="px-6 py-3.5 border-t border-[var(--color-border-subtle)] bg-[var(--color-bg-muted)]/40 flex items-center justify-between text-xs sm:text-sm">
                    <span className="inline-flex items-center gap-2 text-[var(--color-text-muted)]">
                      <img
                        src="/images/datta-sable.webp"
                        alt=""
                        width={24}
                        height={24}
                        loading="lazy"
                        decoding="async"
                        className="w-6 h-6 shrink-0 rounded-full object-cover border border-[var(--color-border)]"
                      />
                      <span>
                        By <strong className="font-medium text-[var(--color-text-primary)]">Datta Sable</strong> · {article.publishedAt}
                      </span>
                    </span>
                    <Link
                      to={`/blog/${article.slug}`}
                      className="inline-flex items-center gap-1.5 font-medium text-[var(--color-primary)] hover:underline"
                    >
                      <span>Read guide</span>
                      <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" aria-hidden={true} />
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Cross-Domain Featured Deep Dives */}
      <section aria-labelledby="cross-domain-blogs-heading" className="rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <h2 id="cross-domain-blogs-heading" className="text-lg font-semibold text-[var(--color-text-primary)]">
            Featured BI &amp; Data Engineering Guides on dattasable.com/blog
          </h2>
          <a
            href="https://dattasable.com/blog"
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs font-medium text-[var(--color-primary)] hover:underline"
          >
            Browse all 120+ articles →
          </a>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs sm:text-sm">
          <a
            href="https://dattasable.com/blog/power-bi-calculation-groups-in-2026-enterprise-dax-architecture-dynamic-formatting-model-optimization"
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-lg border border-[var(--color-border-subtle)] p-3.5 hover:border-[var(--color-primary)] hover:shadow-xs transition-all space-y-1"
          >
            <div className="font-semibold text-[var(--color-primary)]">Power BI Calculation Groups &amp; DAX</div>
            <p className="text-xs text-[var(--color-text-secondary)]">Enterprise DAX architecture and semantic model optimization.</p>
          </a>
          <a
            href="https://dattasable.com/blog/apache-iceberg-vs-delta-lake-uniform-guide-2026"
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-lg border border-[var(--color-border-subtle)] p-3.5 hover:border-[var(--color-primary)] hover:shadow-xs transition-all space-y-1"
          >
            <div className="font-semibold text-[var(--color-primary)]">Apache Iceberg vs. Delta Lake</div>
            <p className="text-xs text-[var(--color-text-secondary)]">Open Parquet-backed table formats and UniForm interoperability.</p>
          </a>
          <a
            href="https://dattasable.com/blog/sql-window-functions-explained-the-ultimate-guide-2026-rownumber-rank-denserank-over-deep-dive"
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-lg border border-[var(--color-border-subtle)] p-3.5 hover:border-[var(--color-primary)] hover:shadow-xs transition-all space-y-1"
          >
            <div className="font-semibold text-[var(--color-primary)]">SQL Window Functions Deep Dive</div>
            <p className="text-xs text-[var(--color-text-secondary)]">ROW_NUMBER, RANK, DENSE_RANK, and analytical deduplication.</p>
          </a>
        </div>
      </section>

      {/* Author Card */}
      <AuthorCard />
    </div>
  );
}
