import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseServiceClient } from '@/lib/supabase/server';
import { DEFAULT_CMS_STATE, type CmsPlatformState } from '@/lib/cmsDefaults';
import { revalidateServerAdminSession } from '@/lib/admin/session';
import { canAccessModule } from '@/lib/admin/rbac';

let memoryCms: { draft: CmsPlatformState; published: CmsPlatformState } = {
  draft: structuredClone(DEFAULT_CMS_STATE),
  published: structuredClone(DEFAULT_CMS_STATE),
};

export async function GET(req: NextRequest) {
  const requestedMode = req.nextUrl.searchParams.get('mode') === 'draft' ? 'draft' : 'published';

  if (requestedMode === 'draft') {
    const admin = await revalidateServerAdminSession();
    if (!admin) {
      return NextResponse.json({ error: 'Admin MFA authentication required to read CMS drafts.' }, { status: 401 });
    }
  }

  const supabase = getSupabaseServiceClient();
  if (supabase) {
    try {
      const { data } = await supabase
        .from('cms_settings')
        .select('draft_value, published_value')
        .eq('config_key', 'platform_cms_v4')
        .maybeSingle();
      if (data) {
        return NextResponse.json({
          cms: requestedMode === 'draft' ? data.draft_value : data.published_value,
          source: 'supabase',
        });
      }
    } catch {
      // Fallback safely to runtime defaults
    }
  }
  return NextResponse.json({
    cms: requestedMode === 'draft' ? memoryCms.draft : memoryCms.published,
    source: 'runtime',
  });
}

export async function POST(req: NextRequest) {
  const admin = await revalidateServerAdminSession();
  if (!admin) {
    return NextResponse.json({ error: 'Unauthorized: Admin MFA session required to modify CMS.' }, { status: 401 });
  }
  if (!canAccessModule(admin.role, 'overview')) {
    return NextResponse.json({ error: 'Forbidden: CMS write permission required.' }, { status: 403 });
  }

  let body: { action?: 'save_draft' | 'publish' | 'reset'; state?: CmsPlatformState } = {};
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  if (body.action === 'reset') {
    memoryCms = {
      draft: structuredClone(DEFAULT_CMS_STATE),
      published: structuredClone(DEFAULT_CMS_STATE),
    };
  } else if (body.state) {
    const nextState: CmsPlatformState = {
      ...body.state,
      updatedAt: new Date().toISOString(),
    };
    if (body.action === 'publish') {
      nextState.status = 'published';
      memoryCms.draft = structuredClone(nextState);
      memoryCms.published = structuredClone(nextState);
    } else {
      nextState.status = 'draft';
      memoryCms.draft = structuredClone(nextState);
    }
  } else if (body.action === 'publish') {
    memoryCms.published = {
      ...structuredClone(memoryCms.draft),
      status: 'published',
      updatedAt: new Date().toISOString(),
    };
  }

  const supabase = getSupabaseServiceClient();
  if (supabase) {
    await supabase.from('cms_settings').upsert(
      {
        config_key: 'platform_cms_v4',
        draft_value: memoryCms.draft,
        published_value: memoryCms.published,
        status: memoryCms.published.status,
        published_at: new Date().toISOString(),
      },
      { onConflict: 'config_key' }
    );
  }

  return NextResponse.json({
    ok: true,
    draft: memoryCms.draft,
    published: memoryCms.published,
  });
}
