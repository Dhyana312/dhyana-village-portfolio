import cors from 'cors';
import express, { type Request as ExpressRequest, type Response as ExpressResponse } from 'express';
import helmet from 'helmet';
import { handlePortfolioGet } from '../../api/portfolio.ts';
import { handleResumeGet } from '../../api/resume.ts';
import { handleContactPost } from '../../api/contact.ts';
import { handleAnalyticsPost } from '../../api/analytics.ts';
import { handleAdminLoginPost } from '../../api/admin/login.ts';
import { POST as handleAdminLogoutPost } from '../../api/admin/logout.ts';
import { handleAdminSessionGet } from '../../api/admin/session.ts';
import { handleAdminOverviewGet } from '../../api/admin/overview.ts';
import {
  handleAdminMessagesGet,
  handleAdminMessagesPatch,
  handleAdminMessagesPost,
} from '../../api/admin/messages.ts';
import { clearPortfolioCache } from '../../api/_lib/portfolioRepository.ts';
import { isSupabaseServerConfigured } from '../../api/_lib/supabaseServer.ts';
import { expressToFetchRequest, sendFetchResponse } from './webAdapter.ts';

function parseAllowedOrigins(): string[] | boolean {
  const raw = process.env.FRONTEND_ORIGIN || process.env.ALLOWED_ORIGINS || '';
  const list = raw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  if (list.length === 0) {
    return true;
  }
  return list;
}

export function createPortfolioServerApp() {
  const app = express();
  app.set('trust proxy', 1);

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    })
  );

  app.use(
    cors({
      origin: parseAllowedOrigins(),
      credentials: true,
      exposedHeaders: ['Content-Disposition', 'X-Resume-Version', 'X-Content-Source'],
    })
  );

  app.use(express.json({ limit: '1mb' }));

  const bridge =
    (
      handler: (request: Request) => Promise<Response>,
      sectionOverride?: string
    ) =>
    async (req: ExpressRequest, res: ExpressResponse) => {
      let overrideUrl: string | undefined;
      if (sectionOverride) {
        const u = new URL(req.originalUrl, 'http://localhost');
        u.pathname = '/api/portfolio';
        u.searchParams.set('section', sectionOverride);
        overrideUrl = `${u.pathname}${u.search}`;
      }
      const fetchReq = expressToFetchRequest(req, overrideUrl);
      const fetchRes = await handler(fetchReq);
      await sendFetchResponse(res, fetchRes);
    };

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      service: 'dhyana-village-portfolio-api',
      supabaseConfigured: isSupabaseServerConfigured(),
      timestamp: new Date().toISOString(),
    });
  });

  // Dynamic public portfolio endpoints backed by Supabase
  app.get('/api/portfolio', bridge(handlePortfolioGet));
  app.get('/api/profile', bridge(handlePortfolioGet, 'profile'));
  app.get('/api/skills', bridge(handlePortfolioGet, 'skills'));
  app.get('/api/experience', bridge(handlePortfolioGet, 'experience'));
  app.get('/api/projects', bridge(handlePortfolioGet, 'projects'));
  app.get('/api/education', bridge(handlePortfolioGet, 'education'));

  // Optional cache clear endpoint (can be called via Supabase Database Webhook on updates)
  app.post('/api/cache/revalidate', (req, res) => {
    const secret = process.env.REVALIDATE_SECRET;
    if (secret && req.headers['x-revalidate-secret'] !== secret) {
      res.status(401).json({ ok: false, error: 'Unauthorized cache revalidation.' });
      return;
    }
    clearPortfolioCache();
    res.json({ ok: true, revalidatedAt: new Date().toISOString() });
  });

  // Dynamic ATS selectable-text resume PDF + download analytics
  app.get('/api/resume', bridge(handleResumeGet));

  // Contact form + Resend notifications & privacy-conscious analytics
  app.post('/api/contact', bridge(handleContactPost));
  app.post('/api/analytics', bridge(handleAnalyticsPost));

  // Existing private admin inbox & analytics endpoints
  app.post('/api/admin/login', bridge(handleAdminLoginPost));
  app.post('/api/admin/logout', bridge(handleAdminLogoutPost));
  app.get('/api/admin/session', bridge(handleAdminSessionGet));
  app.get('/api/admin/overview', bridge(handleAdminOverviewGet));
  app.get('/api/admin/messages', bridge(handleAdminMessagesGet));
  app.patch('/api/admin/messages', bridge(handleAdminMessagesPatch));
  app.post('/api/admin/messages', bridge(handleAdminMessagesPost));

  return app;
}
