import crypto from 'crypto';
import Razorpay from 'razorpay';

export interface RazorpayEnvStatus {
  keyIdConfigured: boolean;
  keySecretConfigured: boolean;
  webhookSecretConfigured: boolean;
  isTestMode: boolean;
  readyForCheckout: boolean;
  readyForWebhook: boolean;
  missing: string[];
}

export function getRazorpayEnvStatus(): RazorpayEnvStatus {
  const keyId = (process.env.RAZORPAY_KEY_ID || '').trim();
  const keySecret = (process.env.RAZORPAY_KEY_SECRET || '').trim();
  const webhookSecret = (process.env.RAZORPAY_WEBHOOK_SECRET || '').trim();

  const missing: string[] = [];
  if (!keyId) missing.push('RAZORPAY_KEY_ID');
  if (!keySecret) missing.push('RAZORPAY_KEY_SECRET');
  if (!webhookSecret) missing.push('RAZORPAY_WEBHOOK_SECRET');

  return {
    keyIdConfigured: Boolean(keyId),
    keySecretConfigured: Boolean(keySecret),
    webhookSecretConfigured: Boolean(webhookSecret),
    isTestMode: keyId.startsWith('rzp_test_'),
    readyForCheckout: Boolean(keyId && keySecret),
    readyForWebhook: Boolean(webhookSecret),
    missing,
  };
}

let cachedInstance: Razorpay | null = null;
let cachedKeyFingerprint = '';

/**
 * Reusable server-only Razorpay SDK client configured strictly from env vars.
 * Never exposes secrets to client components or logs credential strings.
 */
export function getRazorpayClient(): { client: Razorpay | null; error?: string; env: RazorpayEnvStatus } {
  const env = getRazorpayEnvStatus();
  if (!env.readyForCheckout) {
    return {
      client: null,
      error: `Missing required Razorpay environment variables: ${env.missing
        .filter((k) => k !== 'RAZORPAY_WEBHOOK_SECRET')
        .join(', ')}`,
      env,
    };
  }

  const keyId = process.env.RAZORPAY_KEY_ID!.trim();
  const keySecret = process.env.RAZORPAY_KEY_SECRET!.trim();

  if (!keyId.startsWith('rzp_test_')) {
    return {
      client: null,
      error: 'RAZORPAY_KEY_ID must be a Razorpay Test Mode key (rzp_test_...) in this environment.',
      env,
    };
  }

  const fp = crypto.createHash('sha256').update(`${keyId}:${keySecret}`).digest('hex');
  if (!cachedInstance || cachedKeyFingerprint !== fp) {
    cachedInstance = new Razorpay({
      key_id: keyId,
      key_secret: keySecret,
    });
    cachedKeyFingerprint = fp;
  }

  return { client: cachedInstance, env };
}

export function timingSafeHexCompare(a: string, b: string): boolean {
  const cleanA = (a || '').trim().toLowerCase();
  const cleanB = (b || '').trim().toLowerCase();
  if (!cleanA || cleanA.length !== cleanB.length) return false;
  return crypto.timingSafeEqual(Buffer.from(cleanA, 'utf8'), Buffer.from(cleanB, 'utf8'));
}

export function verifyRazorpayPaymentSignature(params: {
  orderId: string;
  paymentId: string;
  signature: string;
}): boolean {
  const secret = (process.env.RAZORPAY_KEY_SECRET || '').trim();
  if (!secret || !params.orderId || !params.paymentId || !params.signature) return false;
  const expected = crypto
    .createHmac('sha256', secret)
    .update(`${params.orderId}|${params.paymentId}`)
    .digest('hex');
  return timingSafeHexCompare(params.signature, expected);
}

export function verifyRazorpaySubscriptionSignature(params: {
  subscriptionId: string;
  paymentId: string;
  signature: string;
}): boolean {
  const secret = (process.env.RAZORPAY_KEY_SECRET || '').trim();
  if (!secret || !params.subscriptionId || !params.paymentId || !params.signature) return false;
  const expected = crypto
    .createHmac('sha256', secret)
    .update(`${params.paymentId}|${params.subscriptionId}`)
    .digest('hex');
  return timingSafeHexCompare(params.signature, expected);
}

export function verifyRazorpayWebhookSignature(rawBody: string, signature: string): boolean {
  const secret = (process.env.RAZORPAY_WEBHOOK_SECRET || '').trim();
  if (!secret || !rawBody || !signature) return false;
  const expected = crypto.createHmac('sha256', secret).update(rawBody).digest('hex');
  return timingSafeHexCompare(signature, expected);
}

export function resolveConfiguredRazorpayPlanId(
  planCode: string,
  dbPlanId?: string | null
): string | null {
  if (dbPlanId && dbPlanId.trim().startsWith('plan_')) {
    return dbPlanId.trim();
  }
  const envKey = `RAZORPAY_PLAN_${planCode.toUpperCase().replace(/[^A-Z0-9]+/g, '_')}`;
  const envVal = (process.env[envKey] || '').trim();
  if (envVal.startsWith('plan_')) {
    return envVal;
  }
  return null;
}
