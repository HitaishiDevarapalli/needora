import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import {
  PlatformRole,
  UnifiedUserSession,
  isAdminRole,
  normalizePlatformRole,
} from '@/lib/rbac';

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
  const anonOrServiceKey =
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.SUPABASE_SERVICE_ROLE_KEY;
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

function getAllowedAdminEmails(): string[] {
  const envList = (process.env.ADMIN_ALLOWED_EMAILS || process.env.ADMIN_CORPORATE_EMAILS || '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  return envList;
}

/**
 * Cryptographically verifies a Supabase Auth access token and resolves the authoritative
 * Needora user identity, roles, merchant status, and MFA status from Supabase DB.
 */
export async function verifySupabaseAccessTokenAndResolveSession(
  accessToken: string,
  options?: {
    preferredRole?: PlatformRole;
    preserveMfaVerified?: boolean;
  }
): Promise<{ session?: UnifiedUserSession; error?: string; status?: number }> {
  const verifyClient = getAuthVerifyClient();
  const adminClient = getAdminSupabase();
  if (!verifyClient || !adminClient) {
    return { error: 'Supabase authentication is not configured on this server.', status: 503 };
  }

  const { data: userRes, error: authErr } = await verifyClient.auth.getUser(accessToken);
  if (authErr || !userRes.user) {
    return { error: 'Invalid or expired Supabase auth session token.', status: 401 };
  }

  const user = userRes.user;
  const provider = String(user.app_metadata?.provider || 'phone');
  const authMethod: UnifiedUserSession['authMethod'] =
    provider === 'google'
      ? 'google_oauth'
      : provider === 'phone' || user.phone
        ? 'phone_otp'
        : 'email_password';

  const cleanEmail = (user.email || '').toLowerCase().trim();
  const cleanPhone = (user.phone || (user.user_metadata?.phone as string) || '').trim();
  const cleanName = String(
    user.user_metadata?.full_name ||
      user.user_metadata?.name ||
      (cleanEmail ? cleanEmail.split('@')[0] : 'Needora Customer')
  ).trim();

  // Auto-provision / sync customer record & default 'customer' role cleanly
  const { data: existingCust } = await adminClient
    .from('customers')
    .select('id, is_active, is_deleted, mobile_number, mobile_verified')
    .eq('id', user.id)
    .maybeSingle();

  if (existingCust && (existingCust.is_active === false || existingCust.is_deleted === true)) {
    return { error: 'Your Needora account has been suspended or deactivated.', status: 403 };
  }

  if (!existingCust) {
    const mobileValue = cleanPhone || `pending-${user.id.slice(0, 12)}`;
    await adminClient.from('customers').upsert(
      {
        id: user.id,
        mobile_number: mobileValue,
        email: cleanEmail || null,
        full_name: cleanName.slice(0, 100),
        mobile_verified: Boolean(cleanPhone),
        is_profile_completed: Boolean(cleanName && cleanName !== 'Needora Customer'),
        is_active: true,
        is_deleted: false,
      },
      { onConflict: 'id' }
    );
  } else if (cleanPhone && (existingCust.mobile_number?.startsWith('pending-') || !existingCust.mobile_verified)) {
    await adminClient
      .from('customers')
      .update({
        mobile_number: cleanPhone,
        mobile_verified: true,
        email: cleanEmail || undefined,
      })
      .eq('id', user.id);
  }

  await adminClient.from('user_roles').upsert(
    {
      user_id: user.id,
      mobile_number: cleanPhone || null,
      role: 'customer',
      status: 'active',
      notes: `Synced via ${authMethod}`,
    },
    { onConflict: 'user_id,role' }
  );

  const session = await resolveSupabaseUnifiedSession(user.id, cleanEmail, cleanName, cleanPhone, {
    authMethod,
    preferredRole: options?.preferredRole,
    mfaVerified: options?.preserveMfaVerified,
  });

  if (!session) {
    return { error: 'Account is suspended or unauthorized.', status: 403 };
  }

  return { session };
}

export async function resolveSupabaseUnifiedSession(
  userId: string,
  fallbackEmail = '',
  fallbackName = 'Needora User',
  fallbackPhone = '',
  options?: {
    authMethod?: UnifiedUserSession['authMethod'];
    preferredRole?: PlatformRole;
    mfaVerified?: boolean;
  }
): Promise<UnifiedUserSession | null> {
  const supabase = getAdminSupabase();
  if (!supabase) return null;

  const [
    { data: customer },
    { data: userRoles },
    { data: retailer },
    { data: provider },
    { data: admin },
    { data: mfaRow },
  ] = await Promise.all([
    supabase
      .from('customers')
      .select('id, full_name, email, mobile_number, mobile_verified, is_active, is_deleted')
      .eq('id', userId)
      .maybeSingle(),
    supabase.from('user_roles').select('role, status').eq('user_id', userId),
    supabase.from('retailer_profiles').select('id, kyc_status, is_active').eq('customer_id', userId).maybeSingle(),
    supabase
      .from('service_provider_profiles')
      .select('id, approval_status, is_active')
      .eq('customer_id', userId)
      .maybeSingle(),
    supabase.from('admin_users').select('id, corporate_email, role_key, is_active').eq('user_id', userId).maybeSingle(),
    supabase.from('user_mfa_credentials').select('is_mfa_enabled').eq('user_id', userId).maybeSingle(),
  ]);

  if (customer && (customer.is_active === false || customer.is_deleted === true)) {
    return null;
  }

  const email = (customer?.email || fallbackEmail || '').toLowerCase().trim();
  const phone = customer?.mobile_number && !customer.mobile_number.startsWith('pending-')
    ? customer.mobile_number
    : fallbackPhone;

  const rolesSet = new Set<PlatformRole>(['customer']);
  if (Array.isArray(userRoles)) {
    for (const r of userRoles) {
      if (r.status === 'active') {
        rolesSet.add(normalizePlatformRole(r.role));
      }
    }
  }
  if (retailer && retailer.kyc_status === 'approved' && retailer.is_active !== false) {
    rolesSet.add('retailer_partner');
  }
  if (provider && provider.approval_status === 'active' && provider.is_active !== false) {
    rolesSet.add('service_provider');
  }

  const allowEmails = getAllowedAdminEmails();
  const emailIsAllowlistedAdmin = Boolean(email && allowEmails.includes(email));
  if (admin?.is_active) {
    rolesSet.add((admin.role_key === 'super_admin' ? 'super_admin' : 'admin') as PlatformRole);
  } else if (emailIsAllowlistedAdmin) {
    rolesSet.add('admin');
  }

  const roles = Array.from(rolesSet);

  const retailerStatus: UnifiedUserSession['retailerStatus'] = !retailer
    ? 'none'
    : retailer.is_active === false
      ? 'suspended'
      : retailer.kyc_status === 'approved'
        ? 'approved'
        : retailer.kyc_status === 'rejected'
          ? 'rejected'
          : 'pending';

  const serviceStatus: UnifiedUserSession['serviceStatus'] = !provider
    ? 'none'
    : provider.is_active === false || provider.approval_status === 'suspended'
      ? 'suspended'
      : provider.approval_status === 'active'
        ? 'approved'
        : 'pending';

  let activeRole: PlatformRole = 'customer';
  const requested = options?.preferredRole ? normalizePlatformRole(options.preferredRole) : undefined;
  if (requested && roles.includes(requested)) {
    if (requested === 'retailer_partner' && retailerStatus === 'approved') activeRole = 'retailer_partner';
    else if (requested === 'service_provider' && serviceStatus === 'approved') activeRole = 'service_provider';
    else if (isAdminRole([requested])) activeRole = requested;
    else activeRole = 'customer';
  } else if (isAdminRole(roles) && options?.mfaVerified) {
    activeRole = roles.find((r) => isAdminRole([r])) || 'admin';
  } else if (retailerStatus === 'approved' && roles.includes('retailer_partner')) {
    activeRole = 'retailer_partner';
  } else if (serviceStatus === 'approved' && roles.includes('service_provider')) {
    activeRole = 'service_provider';
  }

  return {
    userId,
    name: customer?.full_name || fallbackName,
    email,
    phone,
    roles,
    activeRole,
    accountStatus: 'active',
    mobileVerified: Boolean(customer?.mobile_verified || (phone && !phone.startsWith('pending-'))),
    mfaEnabled: Boolean(mfaRow?.is_mfa_enabled),
    mfaVerified: Boolean(options?.mfaVerified),
    authMethod: options?.authMethod || 'email_password',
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
  const formattedMobile = cleanDigits ? `+91${cleanDigits}` : `pending-${Date.now()}`;
  const cleanName = (input.name || cleanEmail.split('@')[0]).trim();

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
    user_metadata: { full_name: cleanName, phone: cleanDigits ? formattedMobile : undefined },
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
      mobile_verified: false,
      state: 'Andhra Pradesh',
      preferred_language: 'en',
      is_profile_completed: true,
      is_active: true,
      is_deleted: false,
    },
    { onConflict: 'id' }
  );

  if (custErr) {
    await supabase.auth.admin.deleteUser(created.user.id).catch(() => {});
    return { error: `Database customer record error: ${custErr.message}`, status: 400 };
  }

  await supabase.from('user_roles').upsert(
    {
      user_id: created.user.id,
      mobile_number: cleanDigits ? formattedMobile : null,
      role: 'customer',
      status: 'active',
      notes: 'Auto-assigned on customer signup',
    },
    { onConflict: 'user_id,role' }
  );

  const session = await resolveSupabaseUnifiedSession(created.user.id, cleanEmail, cleanName, cleanDigits ? formattedMobile : '', {
    authMethod: 'email_password',
    preferredRole: 'customer',
  });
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
    (signedIn.user.user_metadata?.phone as string) || '',
    { authMethod: 'email_password' }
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

  const { data: cust } = await supabase
    .from('customers')
    .select('id, email, mobile_number, full_name, is_active')
    .eq('id', userId)
    .maybeSingle();

  if (!cust) {
    return { error: 'Customer profile not found in Supabase. Please sign up again.', status: 404 };
  }
  if (cust.is_active === false) {
    return { error: 'Suspended accounts cannot submit merchant applications.', status: 403 };
  }

  const lat = typeof body.latitude === 'number' ? body.latitude : 16.5062;
  const lng = typeof body.longitude === 'number' ? body.longitude : 80.648;
  const city = String(body.city || 'Vijayawada');
  const state =
    city.toLowerCase().includes('hyderabad') || city.toLowerCase().includes('warangal')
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

    // Explicitly record pending retailer role in user_roles (admin approval required before activation)
    await supabase.from('user_roles').upsert(
      {
        user_id: userId,
        mobile_number: cust.mobile_number?.startsWith('pending-') ? null : cust.mobile_number,
        role: 'retailer_partner',
        status: 'pending',
        notes: 'Merchant onboarding application awaiting admin approval',
      },
      { onConflict: 'user_id,role' }
    );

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
        primary_category:
          Array.isArray(body.serviceCategories) && body.serviceCategories[0]
            ? String(body.serviceCategories[0])
            : 'AC Repair',
        skills: Array.isArray(body.skills) ? body.skills.map(String) : ['Inspection'],
        workshop_address:
          Array.isArray(body.serviceLocations) && body.serviceLocations[0]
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

  await supabase.from('user_roles').upsert(
    {
      user_id: userId,
      mobile_number: cust.mobile_number?.startsWith('pending-') ? null : cust.mobile_number,
      role: 'service_provider',
      status: 'pending',
      notes: 'Service provider application awaiting admin approval',
    },
    { onConflict: 'user_id,role' }
  );

  const updatedSession = await resolveSupabaseUnifiedSession(userId);
  return { ok: true, id: data.id, session: updatedSession || undefined };
}
