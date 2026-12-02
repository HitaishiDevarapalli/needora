'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import GoogleMapsView from '@/components/maps/GoogleMapsView';
import { ShoppingCart, Trash2, Plus, Minus, ArrowRight, Loader2, CheckCircle2 } from 'lucide-react';

export default function CartAndCheckoutPage() {
  const router = useRouter();
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [authenticated, setAuthenticated] = useState(true);
  const [notice, setNotice] = useState<string | null>(null);
  const [placingOrder, setPlacingOrder] = useState(false);

  const [checkout, setCheckout] = useState({
    customerName: '',
    customerPhone: '',
    deliveryAddress: '',
    city: 'Vijayawada',
    latitude: 16.5062,
    longitude: 80.648,
  });

  const loadCart = async () => {
    setLoading(true);
    try {
      const [cRes, sRes] = await Promise.all([
        fetch('/api/cart', { cache: 'no-store' }),
        fetch('/api/auth/session', { cache: 'no-store' }),
      ]);
      const cJson = await cRes.json();
      const sJson = await sRes.json();
      setAuthenticated(Boolean(cJson.authenticated));
      setItems(Array.isArray(cJson.items) ? cJson.items : []);
      if (sJson.authenticated && sJson.session) {
        setCheckout((prev) => ({
          ...prev,
          customerName: prev.customerName || sJson.session.name || '',
          customerPhone: prev.customerPhone || sJson.session.phone || '',
        }));
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCart();
  }, []);

  const mutateCart = async (payload: Record<string, unknown>) => {
    const res = await fetch('/api/cart', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const json = await res.json();
    if (!res.ok) {
      setNotice(json.error || 'Could not update cart.');
    } else {
      window.dispatchEvent(new Event('needora_cart_update'));
      loadCart();
    }
  };

  const subtotal = items.reduce((sum, item) => {
    const unit = (item.product?.indicativePrice || 0) + (item.variant?.priceDelta || 0);
    return sum + unit * (item.quantity || 1);
  }, 0);

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (items.length === 0) return;
    setPlacingOrder(true);
    setNotice(null);
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...checkout,
          items: items.map((i) => ({
            productId: i.productId,
            variantId: i.variantId || undefined,
            variantName: i.variant?.name,
            quantity: i.quantity,
          })),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setNotice(json.error || 'Order submission failed.');
        return;
      }
      window.dispatchEvent(new Event('needora_cart_update'));
      router.push('/orders');
    } catch {
      setNotice('Network error while placing order.');
    } finally {
      setPlacingOrder(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50/40">
      <Header />
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-navy-900 flex items-center gap-2">
            <ShoppingCart className="w-6 h-6 text-brand-500" /> Shopping Cart &amp; Checkout
          </h1>
          <Link href="/products" className="text-xs font-semibold text-navy-900 hover:text-brand-600">
            Continue Shopping &rarr;
          </Link>
        </div>

        {notice && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
            {notice}
          </div>
        )}

        {loading ? (
          <div className="py-16 flex items-center justify-center gap-2 text-xs text-slate-500">
            <Loader2 className="w-4 h-4 animate-spin" /> Loading cart...
          </div>
        ) : !authenticated ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-3">
            <div className="text-base font-bold text-navy-900">Sign in to view your cart</div>
            <Link
              href="/login"
              className="inline-block px-5 py-2.5 rounded-lg bg-navy-900 text-white text-xs font-semibold"
            >
              Sign In
            </Link>
          </div>
        ) : items.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-3">
            <div className="text-base font-bold text-navy-900">Your cart is empty</div>
            <p className="text-xs text-slate-500">
              Browse verified neighborhood retailers to add in-stock products.
            </p>
            <Link
              href="/products"
              className="inline-block px-5 py-2.5 rounded-lg bg-navy-900 text-white text-xs font-semibold"
            >
              Explore Products
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Cart Items */}
            <div className="lg:col-span-7 space-y-3">
              {items.map((item) => {
                const unitPrice =
                  (item.product?.indicativePrice || 0) + (item.variant?.priceDelta || 0);
                return (
                  <div
                    key={item.id}
                    className="bg-white rounded-xl border border-slate-200 p-4 flex items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <img
                        src={
                          item.product?.images?.[0]?.media?.url ||
                          'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=300&auto=format&fit=crop&q=80'
                        }
                        alt={item.product?.name}
                        className="w-16 h-16 rounded-lg object-cover bg-slate-100 shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-navy-900 truncate">
                          {item.product?.name}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          Store: {item.product?.business?.name}
                          {item.variant ? ` • ${item.variant.name}` : ''}
                        </div>
                        <div className="text-xs font-bold text-navy-900 mt-1">
                          ₹{unitPrice.toLocaleString('en-IN')}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          item.quantity > 1
                            ? mutateCart({
                                action: 'update_qty',
                                itemId: item.id,
                                quantity: item.quantity - 1,
                              })
                            : mutateCart({ action: 'remove', itemId: item.id })
                        }
                        className="w-7 h-7 rounded-lg border border-slate-200 flex items-center justify-center cursor-pointer"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="text-xs font-bold w-5 text-center">{item.quantity}</span>
                      <button
                        type="button"
                        onClick={() =>
                          mutateCart({
                            action: 'update_qty',
                            itemId: item.id,
                            quantity: item.quantity + 1,
                          })
                        }
                        className="w-7 h-7 rounded-lg border border-slate-200 flex items-center justify-center cursor-pointer"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => mutateCart({ action: 'remove', itemId: item.id })}
                        className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer ml-1"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Delivery Address & Checkout Summary */}
            <form
              onSubmit={handleCheckout}
              className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-5 space-y-4 text-xs"
            >
              <h2 className="font-display text-base font-bold text-navy-900">
                Delivery Location &amp; Order Confirmation
              </h2>

              <input
                type="text"
                required
                placeholder="Recipient Full Name *"
                value={checkout.customerName}
                onChange={(e) => setCheckout({ ...checkout, customerName: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-200"
              />
              <input
                type="tel"
                required
                placeholder="Mobile Number *"
                value={checkout.customerPhone}
                onChange={(e) => setCheckout({ ...checkout, customerPhone: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-200"
              />
              <input
                type="text"
                required
                placeholder="House No, Street, Landmark *"
                value={checkout.deliveryAddress}
                onChange={(e) => setCheckout({ ...checkout, deliveryAddress: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-200"
              />

              <GoogleMapsView
                mode="picker"
                heightClass="h-44"
                selectedLocation={{
                  address: checkout.deliveryAddress,
                  city: checkout.city,
                  latitude: checkout.latitude,
                  longitude: checkout.longitude,
                }}
                onLocationChange={(loc) =>
                  setCheckout((prev) => ({
                    ...prev,
                    deliveryAddress: loc.address || prev.deliveryAddress,
                    latitude: loc.latitude,
                    longitude: loc.longitude,
                  }))
                }
              />

              <div className="pt-3 border-t border-slate-100 space-y-1.5">
                <div className="flex justify-between text-slate-600">
                  <span>Order Subtotal</span>
                  <span className="font-semibold text-navy-900">
                    ₹{subtotal.toLocaleString('en-IN')}
                  </span>
                </div>
                <div className="flex justify-between text-sm font-bold text-navy-900">
                  <span>Total Payable</span>
                  <span>₹{subtotal.toLocaleString('en-IN')}</span>
                </div>
              </div>

              <button
                type="submit"
                disabled={placingOrder}
                className="w-full py-3 rounded-xl bg-navy-900 hover:bg-brand-600 text-white font-semibold flex items-center justify-center gap-2 cursor-pointer"
              >
                {placingOrder ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                )}
                <span>Place Order Directly With Store</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </form>
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}
