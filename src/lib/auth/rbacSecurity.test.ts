import assert from 'node:assert/strict';
import {
  authorizeUserAction,
  canSwitchToRole,
  getApprovedSwitchableRoles,
  getDefaultDashboardForRole,
  type UnifiedUserSession,
} from '../rbac';
import { canPerformAdminAction } from '../admin/rbac';
import {
  signUnifiedSessionEdge,
  verifyUnifiedSessionTokenEdge,
} from './edgeSession';

async function runSecurityTests() {
  const testSecret = 'needora_test_signing_secret_minimum_32_chars!';
  let passed = 0;

  // Test 1: Edge Web Crypto HMAC session signing + verification + tamper rejection
  const validSession: UnifiedUserSession = {
    userId: 'usr-100',
    name: 'Ravi Kumar',
    email: 'ravi@needora.in',
    phone: '+919848011223',
    roles: ['customer', 'retailer_partner'],
    activeRole: 'customer',
    accountStatus: 'active',
    mobileVerified: true,
    mfaEnabled: false,
    mfaVerified: false,
    retailerStatus: 'pending',
    serviceStatus: 'none',
    exp: Date.now() + 60_000,
  };

  const token = await signUnifiedSessionEdge(validSession, testSecret);
  const verified = await verifyUnifiedSessionTokenEdge(token, testSecret);
  assert.ok(verified && verified.userId === 'usr-100', 'Valid HMAC token must verify');
  passed++;

  // Tamper body claim (attempting client-side role escalation)
  const [rawBody, rawSig] = token.split('.');
  const tamperedPayload = Buffer.from(
    JSON.stringify({ ...validSession, roles: ['customer', 'super_admin'] })
  ).toString('base64url');
  const tamperedVerified = await verifyUnifiedSessionTokenEdge(`${tamperedPayload}.${rawSig}`, testSecret);
  assert.equal(tamperedVerified, null, 'Tampered role payload must fail signature verification');
  passed++;

  // Expired token must fail
  const expiredToken = await signUnifiedSessionEdge(
    { ...validSession, exp: Date.now() - 10_000 },
    testSecret
  );
  assert.equal(await verifyUnifiedSessionTokenEdge(expiredToken, testSecret), null, 'Expired token rejected');
  passed++;

  // Suspended account token must fail
  const suspendedToken = await signUnifiedSessionEdge(
    { ...validSession, accountStatus: 'suspended' },
    testSecret
  );
  assert.equal(await verifyUnifiedSessionTokenEdge(suspendedToken, testSecret), null, 'Suspended token rejected');
  passed++;

  // Test 2: Pending merchant role switching blocked until Admin approves
  assert.equal(
    canSwitchToRole(validSession, 'retailer_partner'),
    false,
    'Pending retailer cannot switch into retailer portal'
  );
  assert.deepEqual(getApprovedSwitchableRoles(validSession), ['customer']);
  passed++;

  // Approved multi-role merchant CAN switch
  const approvedMerchant: UnifiedUserSession = {
    ...validSession,
    retailerStatus: 'approved',
  };
  assert.equal(canSwitchToRole(approvedMerchant, 'retailer_partner'), true);
  assert.deepEqual(getApprovedSwitchableRoles(approvedMerchant), ['customer', 'retailer_partner']);
  assert.equal(canSwitchToRole(approvedMerchant, 'admin'), false, 'Customer/retailer cannot switch to admin');
  passed++;

  // Test 3: Server-side RBAC + MFA + Ownership enforcement
  assert.equal(authorizeUserAction(null, { requiredRoles: ['customer'] }).authorized, false);
  assert.equal(
    authorizeUserAction(validSession, {
      requiredRoles: ['retailer_partner'],
      requireActivePartnerStatus: 'retailer',
    }).authorized,
    false,
    'Pending retailer blocked from merchant write action'
  );
  assert.equal(
    authorizeUserAction(approvedMerchant, {
      requiredRoles: ['retailer_partner'],
      requireActivePartnerStatus: 'retailer',
    }).authorized,
    true,
    'Approved retailer permitted'
  );
  assert.equal(
    authorizeUserAction(approvedMerchant, {
      requiredRoles: ['customer'],
      resourceOwnerId: 'other-user-id',
    }).authorized,
    false,
    'Cross-user ownership check must reject'
  );
  passed++;

  // Admin without MFA AAL2 blocked when MFA required
  const adminUnverified: UnifiedUserSession = {
    ...validSession,
    roles: ['customer', 'admin'],
    mfaEnabled: true,
    mfaVerified: false,
  };
  assert.equal(
    authorizeUserAction(adminUnverified, {
      requiredRoles: ['admin'],
      requireMfaForAdmin: true,
    }).authorized,
    false,
    'Admin without MFA AAL2 must be rejected'
  );
  const adminVerified: UnifiedUserSession = { ...adminUnverified, mfaVerified: true };
  assert.equal(
    authorizeUserAction(adminVerified, {
      requiredRoles: ['admin'],
      requireMfaForAdmin: true,
    }).authorized,
    true
  );
  passed++;

  // Test 4: Sensitive Super Admin operations restricted strictly to super_admin
  assert.equal(canPerformAdminAction('admin', 'update_admin_role'), false);
  assert.equal(canPerformAdminAction('admin', 'delete_user'), false);
  assert.equal(canPerformAdminAction('moderator', 'approve_partner_application'), false);
  assert.equal(canPerformAdminAction('super_admin', 'update_admin_role'), true);
  assert.equal(canPerformAdminAction('super_admin', 'delete_user'), true);
  passed++;

  // Test 5: Post-auth role redirect mapping
  assert.equal(getDefaultDashboardForRole('customer'), '/customer');
  assert.equal(getDefaultDashboardForRole('retailer_partner'), '/retailer/dashboard');
  assert.equal(getDefaultDashboardForRole('service_provider'), '/provider/dashboard');
  assert.equal(getDefaultDashboardForRole('admin'), '/admin/dashboard');
  assert.equal(getDefaultDashboardForRole('super_admin'), '/admin/dashboard');
  passed++;

  console.log(`ALL_RBAC_SECURITY_TESTS_PASSED: ${passed}/10`);
}

runSecurityTests().catch((err) => {
  console.error('RBAC_SECURITY_TEST_FAILED:', err);
  process.exit(1);
});
