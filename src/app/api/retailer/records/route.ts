import { createHash } from 'crypto';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { isValidPersonName } from '@/lib/trValidation';
import { getServerUnifiedSession } from '@/lib/auth/unifiedSession';
import { getSupabaseServiceClient } from '@/lib/supabase/server';

async function context() {
  const session = await getServerUnifiedSession();
  const database = getSupabaseServiceClient();
  const profile =
    session && database
      ? await database
          .from('retailer_profiles')
          .select('id,kyc_status,is_active')
          .eq('customer_id', session.userId)
          .maybeSingle()
      : null;
  return { session, database, profile: profile?.data };
}

export async function GET() {
  const { session, database, profile } = await context();
  if (!session) return NextResponse.json({ error: 'Sign in required.' }, { status: 401 });
  if (!database || !profile) return NextResponse.json({ error: 'Retailer profile required.' }, { status: 403 });

  const results = await Promise.all([
    database.from('retailer_branches').select('*').eq('retailer_id', profile.id),
    database.from('service_referrals').select('*').eq('retailer_id', profile.id).order('created_at', { ascending: false }),
    database
      .from('pos_sales_imports')
      .select('id,customer_name,customer_mobile_hash,product_category,brand_model,invoice_number,purchase_date,warranty_months,created_at')
      .eq('retailer_id', profile.id)
      .order('created_at', { ascending: false }),
    database.from('subscriptions').select('id,plan_id,status,current_period_end').eq('retailer_id', profile.id),
    database.from('subscription_plans').select('*').eq('is_active', true).order('price_inr'),
  ]);

  if (results.some((result) => result.error)) {
    return NextResponse.json({ error: 'Unable to load retailer records.' }, { status: 503 });
  }

  return NextResponse.json({
    branches: results[0].data,
    referrals: results[1].data,
    sales: results[2].data,
    subscriptions: results[3].data,
    plans: results[4].data,
    billingConfigured: false,
  });
}

const branchSchema = z.object({
  branch_name: z.string().trim().min(2).max(150),
  address_line: z.string().trim().min(4).max(1000),
  locality: z.string().trim().min(2).max(100),
  city: z.string().trim().min(2).max(100),
  state: z.enum(['Andhra Pradesh']),
  pincode: z.string().regex(/^[1-9][0-9]{5}$/),
  latitude: z.number().min(12.6).max(19.95),
  longitude: z.number().min(76.7).max(84.85),
  contact_phone: z.string().regex(/^\+?[0-9]{10,15}$/),
});

const offlineCustomerSchema = z.object({
  action: z.literal('add_offline_customer'),
  customer_name: z.string().trim().min(2, 'Enter the customer name.').max(100).refine(isValidPersonName, 'Use letters, spaces, apostrophes, or hyphens only for the customer name.'),
  customer_mobile: z.string().trim().min(10, 'Enter a valid 10-digit customer mobile number.').max(15),
  product_category: z.string().trim().min(2, 'Select or enter a product category.').max(100),
  brand_model: z.string().trim().min(2, 'Enter the purchased product brand & model.').max(150),
  invoice_number: z.string().trim().min(2, 'Enter the invoice or bill number.').max(100),
  purchase_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Choose a valid purchase date.'),
  warranty_months: z.coerce.number().int().min(0).max(120).default(12),
});

export async function POST(request: Request) {
  const { session, database, profile } = await context();
  if (!session) return NextResponse.json({ error: 'Sign in required.' }, { status: 401 });
  if (!database || !profile) return NextResponse.json({ error: 'Retailer profile required.' }, { status: 403 });

  const rawBody = await request.json().catch(() => null);
  if (!rawBody || typeof rawBody !== 'object') {
    return NextResponse.json({ error: 'Invalid request payload.' }, { status: 400 });
  }

  if (rawBody.action === 'add_offline_customer') {
    const parsedSale = offlineCustomerSchema.safeParse(rawBody);
    if (!parsedSale.success) {
      return NextResponse.json(
        { error: parsedSale.error.issues[0]?.message || 'Complete all required offline customer fields.' },
        { status: 400 }
      );
    }

    const digits = parsedSale.data.customer_mobile.replace(/\D/g, '');
    if (digits.length < 10) {
      return NextResponse.json({ error: 'Enter at least 10 digits for customer mobile.' }, { status: 400 });
    }
    const mobileHash = `${createHash('sha256').update(digits).digest('hex').slice(0, 24)}:last4:${digits.slice(-4)}`;

    const insert = await database
      .from('pos_sales_imports')
      .insert({
        retailer_id: profile.id,
        customer_name: parsedSale.data.customer_name,
        customer_mobile_hash: mobileHash,
        product_category: parsedSale.data.product_category,
        brand_model: parsedSale.data.brand_model,
        invoice_number: parsedSale.data.invoice_number,
        purchase_date: parsedSale.data.purchase_date,
        warranty_months: parsedSale.data.warranty_months,
      })
      .select('id,customer_name,customer_mobile_hash,product_category,brand_model,invoice_number,purchase_date,warranty_months,created_at')
      .single();

    if (insert.error) {
      const duplicate = insert.error.code === '23505' || /duplicate key/i.test(insert.error.message || '');
      return NextResponse.json(
        { error: duplicate ? 'An offline customer record with this invoice number already exists.' : 'Unable to save offline customer record.' },
        { status: duplicate ? 409 : 400 }
      );
    }

    return NextResponse.json({ success: true, record: insert.data }, { status: 201 });
  }

  if (!profile.is_active || profile.kyc_status !== 'approved') {
    return NextResponse.json({ error: 'Approved active retailer required.' }, { status: 403 });
  }

  const parsed = branchSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Complete the branch address, phone and location coordinates.' }, { status: 400 });
  }
  const result = await database
    .from('retailer_branches')
    .insert({
      ...parsed.data,
      retailer_id: profile.id,
      location: `SRID=4326;POINT(${parsed.data.longitude} ${parsed.data.latitude})`,
    })
    .select('id')
    .single();
  if (result.error) return NextResponse.json({ error: 'Unable to create branch.' }, { status: 400 });
  return NextResponse.json({ success: true, id: result.data.id }, { status: 201 });
}

export async function PUT(request: Request) {
  const { session, database, profile } = await context();
  if (!session) return NextResponse.json({ error: 'Sign in required.' }, { status: 401 });
  if (!database || !profile?.is_active || profile.kyc_status !== 'approved') {
    return NextResponse.json({ error: 'Approved active retailer required.' }, { status: 403 });
  }
  const body = branchSchema.extend({ id: z.string().uuid(), is_active: z.boolean() }).safeParse(await request.json().catch(() => null));
  if (!body.success) return NextResponse.json({ error: 'Complete the branch fields.' }, { status: 400 });
  const { id, ...values } = body.data;
  const result = await database
    .from('retailer_branches')
    .update({ ...values, location: `SRID=4326;POINT(${values.longitude} ${values.latitude})`, updated_at: new Date().toISOString() })
    .eq('id', id)
    .eq('retailer_id', profile.id)
    .select('id')
    .maybeSingle();
  if (result.error) return NextResponse.json({ error: 'Unable to update branch.' }, { status: 400 });
  if (!result.data) return NextResponse.json({ error: 'Branch unavailable.' }, { status: 404 });
  return NextResponse.json({ success: true });
}

export async function DELETE(request: Request) {
  const { session, database, profile } = await context();
  if (!session) return NextResponse.json({ error: 'Sign in required.' }, { status: 401 });
  if (!database || !profile) return NextResponse.json({ error: 'Retailer profile required.' }, { status: 403 });

  const id = new URL(request.url).searchParams.get('id') || '';
  if (!z.string().uuid().safeParse(id).success) {
    return NextResponse.json({ error: 'Valid record ID required.' }, { status: 400 });
  }

  const deleted = await database
    .from('pos_sales_imports')
    .delete()
    .eq('id', id)
    .eq('retailer_id', profile.id)
    .select('id')
    .maybeSingle();

  if (deleted.error || !deleted.data) {
    return NextResponse.json({ error: 'Unable to remove offline customer record.' }, { status: 404 });
  }
  return NextResponse.json({ success: true });
}
