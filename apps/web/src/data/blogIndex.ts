import blogMetaJson from './blogMeta.json';
import { BLOG_CONTENT_PART_1 } from './blogContentPart1.js';
import { BLOG_CONTENT_PART_2 } from './blogContentPart2.js';
import type { BlogArticle, BlogArticleBody, BlogArticleMeta } from './blogTypes.js';

const metas = blogMetaJson as BlogArticleMeta[];
const bodies: BlogArticleBody[] = [...BLOG_CONTENT_PART_1, ...BLOG_CONTENT_PART_2];
const bodyMap = new Map(bodies.map((b) => [b.slug, b]));

export const BLOG_ARTICLES: BlogArticle[] = metas.map((meta) => {
  const body = bodyMap.get(meta.slug);
  if (!body) {
    throw new Error(`Missing blog article body for slug: ${meta.slug}`);
  }
  return { ...meta, ...body };
});

export function getBlogArticleBySlug(slug: string): BlogArticle | undefined {
  return BLOG_ARTICLES.find((a) => a.slug === slug);
}

export function getRelatedBlogArticles(slug: string, limit = 3): BlogArticle[] {
  const current = getBlogArticleBySlug(slug);
  if (!current) return BLOG_ARTICLES.slice(0, limit);
  const sameCategory = BLOG_ARTICLES.filter((a) => a.slug !== slug && a.category === current.category);
  const others = BLOG_ARTICLES.filter((a) => a.slug !== slug && a.category !== current.category);
  return [...sameCategory, ...others].slice(0, limit);
}
