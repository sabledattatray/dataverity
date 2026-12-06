import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Clock,
  ExternalLink,
  FileText,
  List,
} from 'lucide-react';
import { getBlogArticleBySlug, getRelatedBlogArticles } from '../data/blogIndex.js';
import { AuthorCard } from '../components/AuthorCard.js';
import { NotFoundPage } from './PublicDocPages.js';

interface InlineRule {
  pattern: RegExp;
  href: string;
  external?: boolean;
}

const INLINE_LINK_RULES: InlineRule[] = [
  { pattern: /\bfabric\.dattasable\.com\b/g, href: 'https://fabric.dattasable.com/', external: true },
  { pattern: /\bexcel\.dattasable\.com\b/g, href: 'https://excel.dattasable.com/', external: true },
  { pattern: /\bdattasable\.com\/blog\b/g, href: 'https://dattasable.com/blog', external: true },
  { pattern: /\b(?:synthetic [rR]etail [oO]rders dataset|Retail Orders Synthetic Demo)\b/g, href: '/workspace?demo=retail-orders' },
  { pattern: /\b(?:DataVerity )?Local Workbench\b/g, href: '/workspace' },
  { pattern: /\bPrivacy Architecture\b/g, href: '/privacy' },
  { pattern: /\bSecurity Model\b/g, href: '/security' },
  { pattern: /\bDocs page\b/g, href: '/docs' },
  { pattern: /\bSchema Contract\b/g, href: '/tools' },
  { pattern: /\bSECURITY\.md\b/g, href: 'https://github.com/sabledattatray/dataverity/blob/main/SECURITY.md', external: true },
  { pattern: /\bKnown Limitations\b/g, href: 'https://github.com/sabledattatray/dataverity/blob/main/docs/KNOWN-LIMITATIONS.md', external: true },
];

function renderLinkedText(text: string): React.ReactNode {
  const combined = new RegExp(
    INLINE_LINK_RULES.map((r) => `(${r.pattern.source})`).join('|'),
    'g'
  );
  const parts: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let keyIdx = 0;

  while ((match = combined.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }
    const matchedText = match[0];
    const ruleIndex = match.slice(1).findIndex((g) => g !== undefined);
    const rule = ruleIndex >= 0 ? INLINE_LINK_RULES[ruleIndex] : undefined;
    if (rule) {
      parts.push(
        rule.external ? (
          <a
            key={`il-${keyIdx++}`}
            href={rule.href}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[var(--color-primary)] underline hover:opacity-80"
          >
            {matchedText}
          </a>
        ) : (
          <Link
            key={`il-${keyIdx++}`}
            to={rule.href}
            className="text-[var(--color-primary)] underline hover:opacity-80"
          >
            {matchedText}
          </Link>
        )
      );
    } else {
      parts.push(matchedText);
    }
    lastIndex = match.index + matchedText.length;
  }

  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }
  return parts.length > 0 ? parts : text;
}

export function BlogPostPage() {
  const { slug } = useParams<{ slug: string }>();
  const article = slug ? getBlogArticleBySlug(slug) : undefined;
  const [activeId, setActiveId] = useState<string>('');

  useEffect(() => {
    if (!article) return;
    setActiveId(article.sections[0]?.id ?? '');

    if (typeof IntersectionObserver === 'undefined') return;
    const headings = article.sections
      .map((s) => document.getElementById(s.id))
      .filter((el): el is HTMLElement => el !== null);

    if (headings.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.find((e) => e.isIntersecting);
        if (visible?.target.id) {
          setActiveId(visible.target.id);
        }
      },
      { rootMargin: '-80px 0px -65% 0px', threshold: 0.1 }
    );

    for (const h of headings) observer.observe(h);
    return () => observer.disconnect();
  }, [article]);

  if (!article) {
    return <NotFoundPage />;
  }

  const related = getRelatedBlogArticles(article.slug, 3);

  return (
    <div className="max-w-[1240px] mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-10">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="text-xs sm:text-sm text-[var(--color-text-muted)] flex flex-wrap items-center gap-2">
        <Link to="/" className="hover:text-[var(--color-text-primary)] hover:underline">
          Home
        </Link>
        <span aria-hidden={true}>/</span>
        <Link to="/blog" className="hover:text-[var(--color-text-primary)] hover:underline">
          Blog
        </Link>
        <span aria-hidden={true}>/</span>
        <span className="text-[var(--color-text-primary)] font-medium truncate max-w-[32ch]">
          {article.title}
        </span>
      </nav>

      {/* Main 2-Column Layout: Sticky Left TOC + Article Body */}
      <div className="lg:grid lg:grid-cols-[270px_minmax(0,1fr)] gap-10 items-start">
        {/* Sticky Left-Side Table of Contents (Desktop) */}
        <aside
          aria-label="Table of contents"
          className="hidden lg:block sticky top-20 self-start rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-5 space-y-3 max-h-[calc(100vh-6rem)] overflow-y-auto"
        >
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--color-text-primary)]">
            <List className="w-4 h-4 text-[var(--color-primary)]" aria-hidden={true} />
            <span>Table of Contents</span>
          </div>
          <nav aria-label="Article sections">
            <ul className="space-y-1.5 text-xs">
              {article.sections.map((sec) => {
                const isActive = activeId === sec.id;
                return (
                  <li key={sec.id}>
                    <a
                      href={`#${sec.id}`}
                      onClick={() => setActiveId(sec.id)}
                      className={`block py-1 px-2 rounded transition-colors leading-snug ${
                        isActive
                          ? 'bg-[var(--color-bg-muted)] text-[var(--color-text-primary)] border-l-2 border-[var(--color-primary)] font-semibold'
                          : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-bg-muted)]'
                      }`}
                    >
                      {sec.heading}
                    </a>
                  </li>
                );
              })}
            </ul>
          </nav>

          <div className="pt-3 border-t border-[var(--color-border-subtle)] space-y-2 text-xs">
            <p className="font-semibold text-[var(--color-text-primary)]">Try locally</p>
            <Link
              to="/workspace?demo=retail-orders"
              className="inline-flex items-center gap-1 text-[var(--color-primary)] hover:underline font-medium"
            >
              <span>Open Synthetic Demo</span>
              <ArrowRight className="w-3 h-3" aria-hidden={true} />
            </Link>
          </div>
        </aside>

        {/* Article Column */}
        <article className="min-w-0 space-y-10">
          {/* Article Header */}
          <header className="space-y-4 border-b border-[var(--color-border-subtle)] pb-8">
            <div className="flex flex-wrap items-center gap-3 text-xs text-[var(--color-text-muted)]">
              <span className="inline-flex items-center gap-2 text-[var(--color-text-primary)] font-medium">
                <img
                  src="/images/datta-sable.webp"
                  alt="Datta Sable"
                  width={24}
                  height={24}
                  decoding="async"
                  className="w-6 h-6 shrink-0 rounded-full object-cover border border-[var(--color-border)]"
                />
                <span>Datta Sable</span>
              </span>
              <span aria-hidden={true}>·</span>
              <span className="font-semibold uppercase tracking-wider text-[var(--color-primary)]">
                {article.category}
              </span>
              <span aria-hidden={true}>·</span>
              <span className="inline-flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5" aria-hidden={true} />
                <time dateTime={article.publishedAt}>{article.publishedAt}</time>
              </span>
              <span aria-hidden={true}>·</span>
              <span className="inline-flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" aria-hidden={true} />
                <span>{article.readTimeMinutes} min read</span>
              </span>
              <span aria-hidden={true}>·</span>
              <span className="inline-flex items-center gap-1 font-mono">
                <FileText className="w-3.5 h-3.5" aria-hidden={true} />
                <span>{article.wordCount.toLocaleString()} words</span>
              </span>
            </div>

            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-[var(--color-text-primary)] leading-tight">
              {article.title}
            </h1>

            <p className="text-base sm:text-lg text-[var(--color-text-secondary)] leading-relaxed">
              {article.subtitle}
            </p>

            <div className="flex flex-wrap gap-1.5 pt-1">
              {article.keywords.map((kw) => (
                <span
                  key={kw}
                  className="text-[11px] font-mono px-2 py-0.5 rounded bg-[var(--color-bg-muted)] text-[var(--color-text-muted)]"
                >
                  {kw}
                </span>
              ))}
            </div>
          </header>

          {/* Mobile / Tablet Collapsible TOC */}
          <details className="lg:hidden rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-4 text-sm">
            <summary className="cursor-pointer font-semibold text-[var(--color-text-primary)] flex items-center gap-2">
              <List className="w-4 h-4 text-[var(--color-primary)]" aria-hidden={true} />
              <span>Table of Contents ({article.sections.length} sections)</span>
            </summary>
            <ul className="mt-3 space-y-1.5 text-xs border-t border-[var(--color-border-subtle)] pt-3">
              {article.sections.map((sec) => (
                <li key={sec.id}>
                  <a href={`#${sec.id}`} className="block py-1 text-[var(--color-primary)] hover:underline">
                    {sec.heading}
                  </a>
                </li>
              ))}
            </ul>
          </details>

          {/* Article Sections */}
          <div className="space-y-10 max-w-[74ch]">
            {article.sections.map((sec) => (
              <section key={sec.id} id={sec.id} className="scroll-mt-20 space-y-4">
                <h2 className="text-xl sm:text-2xl font-semibold text-[var(--color-text-primary)]">
                  {sec.heading}
                </h2>

                {sec.paragraphs.map((p, idx) => (
                  <p
                    key={idx}
                    className="text-sm sm:text-base text-[var(--color-text-secondary)] leading-relaxed"
                  >
                    {renderLinkedText(p)}
                  </p>
                ))}

                {sec.bullets && (
                  <ul className="list-disc pl-5 space-y-2 text-sm sm:text-base text-[var(--color-text-secondary)]">
                    {sec.bullets.map((b, idx) => (
                      <li key={idx} className="leading-relaxed">
                        {b}
                      </li>
                    ))}
                  </ul>
                )}

                {sec.codeBlock && (
                  <div className="rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-bg-muted)] overflow-hidden">
                    <div className="px-4 py-2 border-b border-[var(--color-border-subtle)] text-xs font-mono text-[var(--color-text-muted)]">
                      {sec.codeBlock.label}
                    </div>
                    <pre
                      aria-label={sec.codeBlock.label}
                      className="p-4 font-mono text-xs whitespace-pre-wrap break-words text-[var(--color-text-primary)]"
                    >
                      <code>{sec.codeBlock.code}</code>
                    </pre>
                  </div>
                )}

                {sec.callout && (
                  <div className="rounded-lg border-l-4 border-[var(--color-primary)] bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] p-4 space-y-1">
                    <p className="text-sm font-semibold text-[var(--color-text-primary)]">
                      {sec.callout.title}
                    </p>
                    <p className="text-xs sm:text-sm text-[var(--color-text-secondary)] leading-relaxed">
                      {sec.callout.body}
                    </p>
                  </div>
                )}
              </section>
            ))}
          </div>

          {/* Internal & Cross-Domain Ecosystem Links */}
          <section
            aria-labelledby="cross-links-heading"
            className="rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-6 space-y-4"
          >
            <h2 id="cross-links-heading" className="text-lg font-semibold text-[var(--color-text-primary)]">
              Recommended Resources &amp; Related Platforms
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {article.relatedLinks.map((lnk) =>
                lnk.external ? (
                  <a
                    key={lnk.label}
                    href={lnk.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-lg border border-[var(--color-border-subtle)] p-3.5 hover:border-[var(--color-primary)] transition-colors space-y-1"
                  >
                    <div className="text-sm font-semibold text-[var(--color-primary)] flex items-center justify-between gap-2">
                      <span>{lnk.label}</span>
                      <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden={true} />
                    </div>
                    <p className="text-xs text-[var(--color-text-secondary)]">{lnk.note}</p>
                  </a>
                ) : (
                  <Link
                    key={lnk.label}
                    to={lnk.href}
                    className="rounded-lg border border-[var(--color-border-subtle)] p-3.5 hover:border-[var(--color-primary)] transition-colors space-y-1"
                  >
                    <div className="text-sm font-semibold text-[var(--color-primary)] flex items-center justify-between gap-2">
                      <span>{lnk.label}</span>
                      <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden={true} />
                    </div>
                    <p className="text-xs text-[var(--color-text-secondary)]">{lnk.note}</p>
                  </Link>
                )
              )}
            </div>
          </section>

          {/* Author Card */}
          <AuthorCard />

          {/* Related Articles */}
          <section aria-labelledby="related-posts-heading" className="space-y-4 pt-2">
            <div className="flex items-center justify-between">
              <h2 id="related-posts-heading" className="text-xl font-semibold text-[var(--color-text-primary)]">
                Continue reading
              </h2>
              <Link
                to="/blog"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--color-primary)] hover:underline"
              >
                <ArrowLeft className="w-4 h-4" aria-hidden={true} />
                <span>All 10 articles</span>
              </Link>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {related.map((r) => (
                <Link
                  key={r.slug}
                  to={`/blog/${r.slug}`}
                  className="group rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] overflow-hidden flex flex-col justify-between shadow-xs hover:shadow-md hover:-translate-y-0.5 hover:border-[var(--color-primary)] transition-all duration-200"
                >
                  <div>
                    <div className="h-1 w-full bg-[var(--color-border-subtle)] group-hover:bg-[var(--color-primary)] transition-colors" />
                    <div className="p-4 space-y-2">
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-[var(--color-primary)]">
                        {r.category}
                      </p>
                      <h3 className="text-sm font-semibold text-[var(--color-text-primary)] group-hover:text-[var(--color-primary)] leading-snug transition-colors">
                        {r.title}
                      </h3>
                    </div>
                  </div>
                  <div className="px-4 py-2.5 border-t border-[var(--color-border-subtle)] bg-[var(--color-bg-muted)]/40 text-xs text-[var(--color-text-muted)] flex items-center justify-between">
                    <span>{r.readTimeMinutes} min · {r.wordCount.toLocaleString()} words</span>
                    <ArrowRight className="w-3.5 h-3.5 text-[var(--color-primary)] group-hover:translate-x-0.5 transition-transform" aria-hidden={true} />
                  </div>
                </Link>
              ))}
            </div>
          </section>
        </article>
      </div>
    </div>
  );
}
