import React from 'react';
import { renderToString } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom';
import { DATAVERITY_CAPABILITIES } from '@dataverity/contracts';
import { AppRoutes } from './App.js';
import {
  APP_VERSION,
  BLOG_METAS,
  REPO_URL,
  ROUTE_SEO,
  SITE_ORIGIN,
  buildJsonLd,
  getCanonicalUrl,
  getRouteSeo,
} from './seo/metadata.js';

export {
  APP_VERSION,
  BLOG_METAS,
  DATAVERITY_CAPABILITIES,
  REPO_URL,
  ROUTE_SEO,
  SITE_ORIGIN,
  buildJsonLd,
  getCanonicalUrl,
  getRouteSeo,
};

export function render(url: string): string {
  return renderToString(
    <React.StrictMode>
      <StaticRouter location={url}>
        <AppRoutes />
      </StaticRouter>
    </React.StrictMode>
  );
}
