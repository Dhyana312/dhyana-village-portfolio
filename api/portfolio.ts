import { metric } from '@vercel/functions';
import type { SupabaseClient } from '@supabase/supabase-js';
import { getServerSupabaseClient, isSupabaseServerConfigured } from './_lib/supabaseServer.ts';
import {
  clearPortfolioCache,
  fetchDynamicPortfolio,
} from './_lib/portfolioRepository.ts';

export interface PortfolioHandlerDeps {
  getSupabase?: () => SupabaseClient | null;
}

export async function handlePortfolioGet(
  request: Request,
  deps: PortfolioHandlerDeps = {}
): Promise<Response> {
  try {
    const reqUrl = new URL(request.url);
    const fresh = reqUrl.searchParams.get('fresh') === '1';
    const section = reqUrl.searchParams.get('section');

    if (fresh) {
      clearPortfolioCache();
    }

    let supabase: SupabaseClient | null = null;
    if (deps.getSupabase) {
      supabase = deps.getSupabase();
    } else if (isSupabaseServerConfigured()) {
      supabase = getServerSupabaseClient();
    }

    const payload = await fetchDynamicPortfolio(supabase, {
      bypassCache: fresh,
    });

    metric('portfolio.content.fetched', 1, { source: payload.source });

    const headers = {
      'Cache-Control': 'public, max-age=0, must-revalidate',
      ETag: `"${payload.versionTag}"`,
    };

    if (section === 'profile') {
      return Response.json(
        { source: payload.source, versionTag: payload.versionTag, profile: payload.profile },
        { status: 200, headers }
      );
    }
    if (section === 'skills') {
      return Response.json(
        {
          source: payload.source,
          versionTag: payload.versionTag,
          skillCategories: payload.skillCategories,
        },
        { status: 200, headers }
      );
    }
    if (section === 'experience') {
      return Response.json(
        {
          source: payload.source,
          versionTag: payload.versionTag,
          experiences: payload.experiences,
        },
        { status: 200, headers }
      );
    }
    if (section === 'projects') {
      return Response.json(
        { source: payload.source, versionTag: payload.versionTag, projects: payload.projects },
        { status: 200, headers }
      );
    }
    if (section === 'education') {
      return Response.json(
        {
          source: payload.source,
          versionTag: payload.versionTag,
          education: payload.education,
          certifications: payload.certifications,
          volunteering: payload.volunteering,
        },
        { status: 200, headers }
      );
    }

    return Response.json(payload, { status: 200, headers });
  } catch (err) {
    console.error('Unexpected error in /api/portfolio:', err);
    return Response.json(
      { ok: false, error: 'Failed to load dynamic portfolio content.' },
      { status: 500 }
    );
  }
}

export async function GET(request: Request): Promise<Response> {
  return handlePortfolioGet(request);
}
