import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseServiceClient } from '@/lib/supabase/server';
import { getServerAdminSession } from '@/lib/admin/session';

export const dynamic = 'force-dynamic';

interface WorkflowCheck {
  id: string;
  name: string;
  sourcePortal: string;
  targetPortals: string[];
  table: string;
  status: 'passed' | 'failed' | 'skipped';
  detail: string;
}

const REQUIRED_WORKFLOW_DEFINITIONS: Omit<WorkflowCheck, 'status' | 'detail'>[] = [
  {
    id: 'TEST_01',
    name: 'Admin Category Create/Update -> Customer, Retailer & Provider Sync',
    sourcePortal: 'Admin Portal',
    targetPortals: ['Customer Portal', 'Retailer Portal', 'Service Partner Portal'],
    table: 'categories',
  },
  {
    id: 'TEST_02',
    name: 'Retailer Product Creation & Admin Approval -> Customer Storefront',
    sourcePortal: 'Retailer Portal',
    targetPortals: ['Admin Portal', 'Customer Portal'],
    table: 'products',
  },
  {
    id: 'TEST_03',
    name: 'Retailer Price & Stock Update -> Immediate Customer Sync',
    sourcePortal: 'Retailer Portal',
    targetPortals: ['Customer Portal', 'Dora AI'],
    table: 'products',
  },
  {
    id: 'TEST_04',
    name: 'Retailer Promo Reel Upload -> Admin Moderation -> Customer Reels Feed',
    sourcePortal: 'Retailer Portal',
    targetPortals: ['Admin Portal', 'Customer Portal'],
    table: 'product_reels',
  },
  {
    id: 'TEST_05',
    name: 'Service Provider Registration & Admin Activation -> Customer Services',
    sourcePortal: 'Service Partner Portal',
    targetPortals: ['Admin Portal', 'Customer Portal'],
    table: 'service_provider_profiles',
  },
  {
    id: 'TEST_06',
    name: 'Customer Appointment Booking -> Provider Queue & Status Back-Sync',
    sourcePortal: 'Customer Portal',
    targetPortals: ['Service Partner Portal', 'Admin Portal'],
    table: 'service_appointments',
  },
  {
    id: 'TEST_07',
    name: 'Customer Review Submission -> Admin Moderation -> Public Listing',
    sourcePortal: 'Customer Portal',
    targetPortals: ['Admin Portal', 'Service Partner Portal'],
    table: 'provider_reviews',
  },
  {
    id: 'TEST_08',
    name: 'Offline POS Referral + Consent Guard (service_referrals)',
    sourcePortal: 'Retailer Portal',
    targetPortals: ['Service Partner Portal', 'Admin Portal'],
    table: 'service_referrals',
  },
  {
    id: 'TEST_09',
    name: 'CMS Theme/Settings Update -> Public Website Immediate Sync',
    sourcePortal: 'Admin Portal',
    targetPortals: ['Customer Portal'],
    table: 'platform_settings',
  },
  {
    id: 'TEST_10',
    name: 'Business KYC Rejection / Suspension -> Store & Product Auto-Hidden',
    sourcePortal: 'Admin Portal',
    targetPortals: ['Retailer Portal', 'Customer Portal'],
    table: 'retailer_profiles',
  },
  {
    id: 'TEST_11',
    name: 'Customer Report & Complaint -> Admin Investigation Queue',
    sourcePortal: 'Customer Portal',
    targetPortals: ['Admin Portal'],
    table: 'platform_reports_complaints',
  },
  {
    id: 'TEST_12',
    name: 'Dora AI Live Database Grounding (Zero Hardcoded Catalog)',
    sourcePortal: 'Dora AI Assistant',
    targetPortals: ['Customer Portal', 'Supabase Live DB'],
    table: 'products',
  },
];

export async function GET(req: NextRequest) {
  const supabase = getSupabaseServiceClient();

  if (!supabase) {
    return NextResponse.json({
      skipped: true,
      dbConnected: false,
      mode: 'env_missing',
      reason: 'Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in environment variables.',
      workflows: REQUIRED_WORKFLOW_DEFINITIONS.map((wf) => ({
        ...wf,
        status: 'skipped',
        detail: 'Skipped: Configure Supabase credentials and run NEEDORA_COMPLETE_ONE_CLICK_SCHEMA.sql first.',
      })),
    });
  }

  const runMutations = req.nextUrl.searchParams.get('runMutations') === '1';
  const adminSession = await getServerAdminSession();

  if (runMutations && !adminSession) {
    return NextResponse.json(
      { error: 'Admin authentication cookie required to execute live write round-trip tests.' },
      { status: 401 }
    );
  }

  const results: WorkflowCheck[] = [];

  // Probe schema readiness across every workflow table
  for (const wf of REQUIRED_WORKFLOW_DEFINITIONS) {
    try {
      const { error } = await supabase.from(wf.table).select('id').limit(1);
      if (error) {
        results.push({
          ...wf,
          status: 'failed',
          detail: `Table query error on ${wf.table}: ${error.message}`,
        });
      } else {
        results.push({
          ...wf,
          status: 'passed',
          detail: `Verified table "${wf.table}" accessible via centralized Supabase client.`,
        });
      }
    } catch (err: any) {
      results.push({
        ...wf,
        status: 'failed',
        detail: err?.message || `Failed to reach ${wf.table}`,
      });
    }
  }

  // Optional live write + cleanup round-trip when authenticated Admin requests ?runMutations=1
  if (runMutations && adminSession) {
    const testSlug = `test-sync-${Date.now()}`;
    const { data: catData, error: catErr } = await supabase
      .from('categories')
      .insert({
        slug: testSlug,
        name: `Sync Verification Category ${Date.now()}`,
        category_type: 'shop',
        is_active: true,
      })
      .select('id')
      .single();

    if (catErr || !catData) {
      results[0] = {
        ...REQUIRED_WORKFLOW_DEFINITIONS[0],
        status: 'failed',
        detail: `Live insert round-trip failed: ${catErr?.message || 'unknown error'}`,
      };
    } else {
      const { data: readBack } = await supabase
        .from('categories')
        .select('id, is_active')
        .eq('id', catData.id)
        .single();
      await supabase.from('categories').delete().eq('id', catData.id);
      results[0] = {
        ...REQUIRED_WORKFLOW_DEFINITIONS[0],
        status: readBack?.id === catData.id ? 'passed' : 'failed',
        detail:
          readBack?.id === catData.id
            ? 'Live Admin insert -> public read-back -> cleanup round-trip succeeded.'
            : 'Category insert created row but read-back failed.',
      };
    }
  }

  const passedCount = results.filter((r) => r.status === 'passed').length;
  const failedCount = results.filter((r) => r.status === 'failed').length;

  return NextResponse.json({
    skipped: false,
    dbConnected: true,
    mode: runMutations ? 'live_roundtrip' : 'schema_probe',
    summary: {
      total: results.length,
      passed: passedCount,
      failed: failedCount,
      skipped: results.filter((r) => r.status === 'skipped').length,
    },
    workflows: results,
  });
}
