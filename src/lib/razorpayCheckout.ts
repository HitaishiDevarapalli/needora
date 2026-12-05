'use client';

let checkoutScriptPromise: Promise<boolean> | null = null;

export function loadRazorpayCheckoutSdk(): Promise<boolean> {
  if (typeof window === 'undefined') {
    return Promise.resolve(false);
  }
  if ((window as any).Razorpay) {
    return Promise.resolve(true);
  }
  if (checkoutScriptPromise) return checkoutScriptPromise;

  checkoutScriptPromise = new Promise((resolve) => {
    const existing = document.getElementById('needora-razorpay-checkout-sdk') as HTMLScriptElement | null;
    if (existing) {
      existing.addEventListener('load', () => resolve(Boolean((window as any).Razorpay)), { once: true });
      existing.addEventListener('error', () => resolve(false), { once: true });
      return;
    }

    const script = document.createElement('script');
    script.id = 'needora-razorpay-checkout-sdk';
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(Boolean((window as any).Razorpay));
    script.onerror = () => {
      checkoutScriptPromise = null;
      resolve(false);
    };
    document.body.appendChild(script);
  });

  return checkoutScriptPromise;
}

export interface RazorpaySuccessResponse {
  razorpay_payment_id: string;
  razorpay_order_id?: string;
  razorpay_subscription_id?: string;
  razorpay_signature: string;
}

export interface RazorpayOpenConfig {
  key: string;
  name?: string;
  description: string;
  currency?: string;
  amount?: number;
  order_id?: string;
  subscription_id?: string;
  prefill?: {
    name?: string;
    email?: string;
    contact?: string;
  };
  notes?: Record<string, string>;
  onSuccess: (res: RazorpaySuccessResponse) => Promise<void> | void;
  onFailure?: (err: { description?: string; reason?: string; code?: string }) => void;
  onDismiss?: () => void;
}

export async function openRazorpayCheckout(cfg: RazorpayOpenConfig): Promise<void> {
  const loaded = await loadRazorpayCheckoutSdk();
  if (!loaded || !(window as any).Razorpay) {
    cfg.onFailure?.({
      description: 'Unable to load Razorpay Checkout SDK. Please check your internet connection.',
    });
    return;
  }

  const rzp = new (window as any).Razorpay({
    key: cfg.key,
    name: cfg.name || 'Needora',
    description: cfg.description,
    currency: cfg.currency || 'INR',
    ...(cfg.amount ? { amount: cfg.amount } : {}),
    ...(cfg.order_id ? { order_id: cfg.order_id } : {}),
    ...(cfg.subscription_id ? { subscription_id: cfg.subscription_id } : {}),
    prefill: cfg.prefill || {},
    notes: cfg.notes || {},
    theme: {
      color: '#FF681E',
    },
    modal: {
      ondismiss: () => cfg.onDismiss?.(),
    },
    handler: (response: RazorpaySuccessResponse) => {
      void cfg.onSuccess(response);
    },
  });

  rzp.on('payment.failed', (resp: any) => {
    cfg.onFailure?.({
      code: resp?.error?.code,
      reason: resp?.error?.reason,
      description: resp?.error?.description || 'Payment failed inside Razorpay Checkout.',
    });
  });

  rzp.open();
}
