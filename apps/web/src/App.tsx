import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout.js';
import { AboutPage } from './pages/AboutPage.js';
import { BlogIndexPage } from './pages/BlogIndexPage.js';
import { BlogPostPage } from './pages/BlogPostPage.js';
import { ComparePage } from './pages/ComparePage.js';
import { HomePage } from './pages/HomePage.js';
import { IndustryRulePacksPage } from './pages/IndustryRulePacksPage.js';
import { IntelligentRuleDiscoveryPage } from './pages/IntelligentRuleDiscoveryPage.js';
import {
  ChangelogPage,
  DocsPage,
  FeaturesPage,
  LicensesPage,
  NotFoundPage,
  PrivacyPage,
  RoadmapPage,
  SecurityPage,
  ToolsPage,
} from './pages/PublicDocPages.js';

const WorkspacePage = lazy(() =>
  import('./pages/WorkspacePage.js').then((m) => ({ default: m.WorkspacePage }))
);

export function AppRoutes() {
  return (
    <Layout>
      <Suspense
        fallback={
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 text-sm text-[var(--color-text-muted)]">
            Loading DataVerity workbench...
          </div>
        }
      >
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/features" element={<FeaturesPage />} />
          <Route path="/intelligent-rule-discovery" element={<IntelligentRuleDiscoveryPage />} />
          <Route path="/industry-rule-packs" element={<IndustryRulePacksPage />} />
          <Route path="/compare" element={<ComparePage />} />
          <Route path="/tools" element={<ToolsPage />} />
          <Route path="/docs" element={<DocsPage />} />
          <Route path="/privacy" element={<PrivacyPage />} />
          <Route path="/security" element={<SecurityPage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/blog" element={<BlogIndexPage />} />
          <Route path="/blog/:slug" element={<BlogPostPage />} />
          <Route path="/changelog" element={<ChangelogPage />} />
          <Route path="/roadmap" element={<RoadmapPage />} />
          <Route path="/licenses" element={<LicensesPage />} />
          <Route path="/workspace" element={<WorkspacePage />} />
          <Route path="/workspace/:id/overview" element={<WorkspacePage />} />
          <Route path="/datasets/:id/profile" element={<WorkspacePage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </Suspense>
    </Layout>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  );
}
