import React from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout.js';
import { HomePage } from './pages/HomePage.js';
import {
  AboutPage,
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
import { WorkspacePage } from './pages/WorkspacePage.js';

export function App() {
  return (
    <BrowserRouter>
      <Layout>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/features" element={<FeaturesPage />} />
          <Route path="/tools" element={<ToolsPage />} />
          <Route path="/docs" element={<DocsPage />} />
          <Route path="/privacy" element={<PrivacyPage />} />
          <Route path="/security" element={<SecurityPage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/changelog" element={<ChangelogPage />} />
          <Route path="/roadmap" element={<RoadmapPage />} />
          <Route path="/licenses" element={<LicensesPage />} />
          <Route path="/workspace" element={<WorkspacePage />} />
          <Route path="/workspace/:id/overview" element={<WorkspacePage />} />
          <Route path="/datasets/:id/profile" element={<WorkspacePage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  );
}
