import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { PlatformRole, UnifiedUserSession } from '@/lib/rbac';

function getAdminSupabase(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey || url.includes('your-project.supabase.co')) {
    return null;
  }
  return createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

function getAuthVerifyClient(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonOrServiceKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !anonOrServiceKey || url.includes('your-project.supabase.co')) {
    return null;
  }
  return createClient(url, anonOrServiceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export function isSupabaseAuthConfigured(): boolean {
  return Boolean(getAdminSupabase());
}

export async function resolveSupabaseUnifiedSession(
  userId: string,
  fallbackEmail = '',
  fallbackName = 'Needora User',
  fallbackPhone = ''
): Promise<UnifiedUserSession | null> {
  const supabase = getAdminSupabase();
  if (!supabase) return null;

  const [{ data: customer }, { data: retailer }, { data: provider }, { data: admin }] = await Promise.all([
    supabase.from('customers').select('id, full_name, email, mobile_number, is_active').eq('id', userId).maybeSingle(),
    supabase.from('retailer_profiles').select('id, kyc_status, is_active').eq('customer_id', userId).maybeSingle(),
    supabase.from('service_provider_profiles').select('id, approval_status, is_active').eq('customer_id', userId).maybeSingle(),
    supabase.from('admin_users').select('id, is_active').eq('user_id', userId).maybeSingle(),
  ]);

  if (customer && customer.is_active === false) return null;

  const roles: PlatformRole[] = ['customer'];
  if (retailer) roles.push('retailer_partner');
  if (provider) roles.push('service_partner');
  if (admin?.is_active) roles.push('admin');

  const retailerStatus: UnifiedUserSession['retailerStatus'] = !retailer
    ? 'none'
    : retailer.kyc_status === 'approved'
    ? 'approved'
    : retailer.kyc_status === 'rejected'
    ? 'rejected'
    : retailer.kyc_status === 'suspended'
    ? 'suspended'
    : 'pending';

  const serviceStatus: UnifiedUserSession['serviceStatus'] = !provider
    ? 'none'
    : provider.approval_status === 'active'
    ? 'approved'
    : provider.approval_status === 'suspended'
    ? 'suspended'
    : 'pending';

  return {
    userId,
    name: customer?.full_name || fallbackName,
    email: customer?.email || fallbackEmail,
    phone: customer?.mobile_number || fallbackPhone,
    roles,
    retailerStatus,
    serviceStatus,
    exp: Date.now() + 1000 * 60 * 60 * 24 * 7,
  };
}

export async function signupCustomerWithSupabase(input: {
  name: string;
  email: string;
  phone?: string;
  password: string;
}): Promise<{ session?: UnifiedUserSession; error?: string; status?: number }> {
  const supabase = getAdminSupabase();
  if (!supabase) {
    return { error: 'Supabase credentials are not configured.', status: 503 };
  }

  const cleanEmail = input.email.toLowerCase().trim();
  const cleanDigits = (input.phone || '').replace(/\D/g, '').slice(-10);
  const formattedMobile = cleanDigits ? `+91${cleanDigits}` : `+919${String(Date.now()).slice(-9)}`;
  const cleanName = (input.name || cleanEmail.split('@')[0]).trim();

  // Prevent duplicate mobile registration
  if (cleanDigits) {
    const { data: existingPhone } = await supabase
      .from('customers')
      .select('id')
      .in('mobile_number', [cleanDigits, `+91${cleanDigits}`])
      .maybeSingle();
    if (existingPhone) {
      return { error: 'An account with this mobile number already exists. Please sign in.', status: 409 };
    }
  }

  const { data: created, error: createErr } = await supabase.auth.admin.createUser({
    email: cleanEmail,
    password: input.password,
    email_confirm: true,
    user_metadata: { full_name: cleanName, phone: formattedMobile },
  });

  if (createErr || !created.user) {
    const msg = createErr?.message || 'Unable to register customer account.';
    const isDup = msg.toLowerCase().includes('already') || msg.toLowerCase().includes('registered');
    return {
      error: isDup ? 'An account with this email already exists. Please sign in.' : msg,
      status: isDup ? 409 : 400,
    };
  }

  const { error: custErr } = await supabase.from('customers').upsert(
    {
      id: created.user.id,
      mobile_number: formattedMobile,
      full_name: cleanName,
      email: cleanEmail,
      state: 'Andhra Pradesh',
      preferred_language: 'en',
      is_profile_completed: true,
      is_active: true,
    },
    { onConflict: 'id' }
  );

  if (custErr) {
    await supabase.auth.admin.deleteUser(created.user.id).catch(() => {});
    return { error: `Database customer record error: ${custErr.message}`, status: 400 };
  }

  const session = await resolveSupabaseUnifiedSession(created.user.id, cleanEmail, cleanName, formattedMobile);
  return { session: session || undefined };
}

export async function loginWithSupabase(input: {
  email: string;
  password: string;
}): Promise<{ session?: UnifiedUserSession; error?: string; status?: number }> {
  const verifyClient = getAuthVerifyClient();
  const adminClient = getAdminSupabase();
  if (!verifyClient || !adminClient) {
    return { error: 'Supabase credentials are not configured.', status: 503 };
  }

  let lookupEmail = input.email.toLowerCase().trim();
  // Allow login by 10-digit Indian mobile if matched in public.customers
  if (!lookupEmail.includes('@')) {
    const digits = lookupEmail.replace(/\D/g, '').slice(-10);
    const { data: custByPhone } = await adminClient
      .from('customers')
      .select('email')
      .in('mobile_number', [digits, `+91${digits}`])
      .maybeSingle();
    if (custByPhone?.email) {
      lookupEmail = custByPhone.email;
    }
  }

  const { data: signedIn, error } = await verifyClient.auth.signInWithPassword({
    email: lookupEmail,
    password: input.password,
  });

  if (error || !signedIn.user) {
    return { error: 'Invalid email or password.', status: 401 };
  }

  const session = await resolveSupabaseUnifiedSession(
    signedIn.user.id,
    signedIn.user.email || lookupEmail,
    (signedIn.user.user_metadata?.full_name as string) || 'Needora User',
    (signedIn.user.user_metadata?.phone as string) || ''
  );

  if (!session) {
    return { error: 'Account is suspended or inactive.', status: 403 };
  }

  return { session };
}

export async function applyPartnerWithSupabase(
  userId: string,
  body: Record<string, any>
): Promise<{ ok?: boolean; id?: string; session?: UnifiedUserSession; error?: string; status?: number }> {
  const supabase = getAdminSupabase();
  if (!supabase) {
    return { error: 'Database connection required.', status: 503 };
  }

  // Ensure customer profile row exists first
  const { data: cust } = await supabase.from('customers').select('id, email, mobile_number, full_name').eq('id', userId).maybeSingle();
  if (!cust) {
    return { error: 'Customer profile not found in Supabase. Please sign up again.', status: 404 };
  }

  const lat = typeof body.latitude === 'number' ? body.latitude : 16.5062;
  const lng = typeof body.longitude === 'number' ? body.longitude : 80.648;
  const city = String(body.city || 'Vijayawada');
  const state = city.toLowerCase().includes('hyderabad') || city.toLowerCase().includes('warangal')
    ? 'Telangana'
    : 'Andhra Pradesh';

  if (body.type === 'retailer') {
    const { data, error } = await supabase
      .from('retailer_profiles')
      .upsert(
        {
          customer_id: userId,
          business_name: String(body.businessName).trim(),
          legal_name: String(body.ownerName || body.businessName).trim(),
          contact_email: String(body.email || cust.email || '').trim().toLowerCase(),
          primary_category: String(body.categoryName || 'Electronics').trim(),
          address_line: String(body.address || 'Main Road').trim(),
          city,
          state,
          pincode: /^\d{6}$/.test(String(body.pincode || '')) ? String(body.pincode) : '520010',
          latitude: lat,
          longitude: lng,
          location: `SRID=4326;POINT(${lng} ${lat})`,
          gstin: body.gstin ? String(body.gstin).trim().toUpperCase() : null,
          trade_license_number: String(body.kycDocType || 'TRADE-PENDING').trim(),
          kyc_document_path: String(body.kycDocUrl || 'verification-docs/pending').trim(),
          kyc_status: 'pending',
          is_active: true,
        },
        { onConflict: 'customer_id' }
      )
      .select('id')
      .single();

    if (error || !data) {
      return { error: error?.message || 'Unable to submit retailer application.', status: 400 };
    }
    const updatedSession = await resolveSupabaseUnifiedSession(userId);
    return { ok: true, id: data.id, session: updatedSession || undefined };
  }

  const { data, error } = await supabase
    .from('service_provider_profiles')
    .upsert(
      {
        customer_id: userId,
        provider_name: String(body.providerName).trim(),
        contact_email: String(body.email || cust.email || '').trim().toLowerCase(),
        primary_category: Array.isArray(body.serviceCategories) && body.serviceCategories[0]
          ? String(body.serviceCategories[0])
          : 'AC Repair',
        skills: Array.isArray(body.skills) ? body.skills.map(String) : ['Inspection'],
        workshop_address: Array.isArray(body.serviceLocations) && body.serviceLocations[0]
          ? String(body.serviceLocations[0])
          : `${city} Service Hub`,
        city,
        state,
        pincode: '520010',
        latitude: lat,
        longitude: lng,
        workshop_location: `SRID=4326;POINT(${lng} ${lat})`,
        operating_radius_km: 10,
        approval_status: 'pending',
        is_active: true,
      },
      { onConflict: 'customer_id' }
    )
    .select('id')
    .single();

  if (error || !data) {
    return { error: error?.message || 'Unable to submit service partner application.', status: 400 };
  }
  const updatedSession = await resolveSupabaseUnifiedSession(userId);
  return { ok: true, id: data.id, session: updatedSession || undefined };
}
