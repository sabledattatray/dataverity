export interface BlogSection {
  id: string;
  heading: string;
  paragraphs: string[];
  bullets?: string[];
  codeBlock?: {
    label: string;
    code: string;
  };
  callout?: {
    title: string;
    body: string;
  };
}

export interface BlogCrossLink {
  label: string;
  href: string;
  external?: boolean;
  note: string;
}

export interface BlogArticleMeta {
  slug: string;
  title: string;
  seoTitle: string;
  description: string;
  keywords: string[];
  category: string;
  publishedAt: string;
  readTimeMinutes: number;
  wordCount: number;
}

export interface BlogArticleBody {
  slug: string;
  subtitle: string;
  sections: BlogSection[];
  relatedLinks: BlogCrossLink[];
}

export interface BlogArticle extends BlogArticleMeta, BlogArticleBody {}
