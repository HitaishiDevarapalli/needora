import 'server-only';
import { randomUUID } from 'crypto';
import { LOCAL_PRODUCTS, LOCAL_RETAILERS, LOCAL_SERVICES, LOCAL_PROVIDERS } from './localCatalog';

export interface PreviewCartItem {
  id: string;
  productId: string;
  quantity: number;
}

export interface PreviewOrder {
  id: string;
  orderNumber: string;
  status: string;
  orderStatus: string;
  paymentMethod: string;
  paymentStatus: string;
  subtotal: number;
  discountAmount: number;
  totalAmount: number;
  totalInr: number;
  createdAt: string;
  retailerName: string;
  businessId: string;
  business: { id: string; name: string };
  customerName: string;
  customerPhone: string;
  deliveryAddress: string;
  city: string;
  shippingAddress: { customerName: string; customerPhone: string; address: string; city: string };
  items: Array<{ id: string; productId: string; productName: string; title: string; quantity: number; unitPrice: number; totalPrice: number }>;
  history: Array<{ id: string; previousStatus?: string; newStatus: string; status: string; note: string; createdAt: string }>;
}

export interface PreviewEnquiry {
  id: string;
  enquiryRef: string;
  date: string;
  preferredTime: string;
  businessId: string;
  businessName: string;
  businessPhone: string;
  businessWhatsapp: string;
  businessAddress: string;
  category: string;
  requirement: string;
  message: string;
  customerName: string;
  customerPhone: string;
  location: string;
  status: string;
  merchantResponse?: string;
  quotationDetails?: string;
  createdAt: string;
  business: { id: string; name: string; phone: string; address: string; category: string };
}

export interface PreviewAppointment {
  id: string;
  serviceId: string;
  providerId: string;
  serviceName: string;
  providerName: string;
  providerPhone: string;
  date: string;
  slot: string;
  contactName: string;
  address: string;
  status: string;
  startingInspectionFeeInr: number;
  paymentStatus: string;
  finalAmount: number | null;
  history: Array<{ id: string; status: string; note: string; created_at: string }>;
  review: null;
  createdAt: string;
}

interface PreviewState {
  cart: PreviewCartItem[];
  orders: PreviewOrder[];
  enquiries: PreviewEnquiry[];
  appointments: PreviewAppointment[];
  saved: {
    products: string[];
    services: string[];
    businesses: string[];
    posts: string[];
    following: string[];
  };
}

const g = globalThis as unknown as { __needoraPreviewStore?: PreviewState };

function getStore(): PreviewState {
  if (!g.__needoraPreviewStore) {
    g.__needoraPreviewStore = {
      cart: [],
      orders: [],
      enquiries: [],
      appointments: [],
      saved: {
        products: [],
        services: [],
        businesses: [],
        posts: [],
        following: [],
      },
    };
  }
  return g.__needoraPreviewStore;
}

export function getPreviewCartLines() {
  const store = getStore();
  return store.cart
    .map((line) => {
      const product = LOCAL_PRODUCTS.find((p) => p.id === line.productId);
      if (!product) return null;
      const shop = LOCAL_RETAILERS.find((r) => r.id === product.retailer_id) || LOCAL_RETAILERS[0];
      return {
        id: line.id,
        productId: product.id,
        variantId: null,
        quantity: line.quantity,
        product: {
          id: product.id,
          slug: product.slug,
          name: product.product_name,
          imageUrl: product.image_paths[0],
          indicativePrice: product.base_price,
          business: {
            id: shop.id,
            name: shop.business_name,
            slug: shop.slug,
            city: shop.city,
            address: shop.address_line,
            phone: shop.contact_phone,
          },
        },
        variant: null,
      };
    })
    .filter(Boolean);
}

export function mutatePreviewCart(input: {
  action: 'add' | 'update_qty' | 'remove' | 'clear';
  productId?: string;
  itemId?: string;
  quantity?: number;
}) {
  const store = getStore();
  if (input.action === 'clear') {
    store.cart = [];
    return;
  }
  if (input.action === 'add' && input.productId) {
    const existing = store.cart.find((c) => c.productId === input.productId);
    if (existing) {
      existing.quantity = Math.min(10, existing.quantity + (input.quantity || 1));
    } else {
      store.cart.unshift({
        id: randomUUID(),
        productId: input.productId,
        quantity: Math.min(10, Math.max(1, input.quantity || 1)),
      });
    }
    return;
  }
  if (input.action === 'update_qty' && input.itemId) {
    const item = store.cart.find((c) => c.id === input.itemId);
    if (item) {
      item.quantity = Math.min(10, Math.max(1, input.quantity || 1));
    }
    return;
  }
  if (input.action === 'remove' && input.itemId) {
    store.cart = store.cart.filter((c) => c.id !== input.itemId);
  }
}

export function createPreviewOrder(input: {
  customerName: string;
  customerPhone: string;
  deliveryAddress: string;
  city: string;
  paymentMethod: string;
  items: Array<{ productId: string; quantity: number }>;
}) {
  const store = getStore();
  const orderItems = input.items.map((row) => {
    const product = LOCAL_PRODUCTS.find((p) => p.id === row.productId) || LOCAL_PRODUCTS[0];
    return {
      id: randomUUID(),
      productId: product.id,
      productName: product.product_name,
      title: product.product_name,
      quantity: row.quantity,
      unitPrice: product.base_price,
      totalPrice: product.base_price * row.quantity,
    };
  });
  const subtotal = orderItems.reduce((sum, i) => sum + i.totalPrice, 0);
  const firstProd = LOCAL_PRODUCTS.find((p) => p.id === input.items[0]?.productId) || LOCAL_PRODUCTS[0];
  const shop = LOCAL_RETAILERS.find((r) => r.id === firstProd.retailer_id) || LOCAL_RETAILERS[0];
  const now = new Date().toISOString();
  const order: PreviewOrder = {
    id: randomUUID(),
    orderNumber: `ND-${Math.floor(100000 + Math.random() * 899999)}`,
    status: 'accepted',
    orderStatus: 'confirmed',
    paymentMethod: input.paymentMethod,
    paymentStatus: input.paymentMethod === 'in_store_pickup' ? 'pay_at_store' : 'cod_pending',
    subtotal,
    discountAmount: 0,
    totalAmount: subtotal,
    totalInr: subtotal,
    createdAt: now,
    retailerName: shop.business_name,
    businessId: shop.id,
    business: { id: shop.id, name: shop.business_name },
    customerName: input.customerName,
    customerPhone: input.customerPhone,
    deliveryAddress: input.deliveryAddress,
    city: input.city,
    shippingAddress: {
      customerName: input.customerName,
      customerPhone: input.customerPhone,
      address: input.deliveryAddress,
      city: input.city,
    },
    items: orderItems,
    history: [
      {
        id: randomUUID(),
        previousStatus: 'placed',
        newStatus: 'confirmed',
        status: 'confirmed',
        note: 'Order reserved directly with local store (₹0 Needora commission).',
        createdAt: now,
      },
    ],
  };
  store.orders.unshift(order);
  store.cart = [];
  return order;
}

export function getPreviewOrders() {
  return getStore().orders;
}

export function updatePreviewOrderStatus(orderId: string, nextStatus: string, note = '') {
  const store = getStore();
  const order = store.orders.find((o) => o.id === orderId);
  if (!order) return null;
  const prev = order.orderStatus;
  order.orderStatus = nextStatus;
  order.status = nextStatus === 'confirmed' ? 'accepted' : nextStatus;
  order.history.push({
    id: randomUUID(),
    previousStatus: prev,
    newStatus: nextStatus,
    status: nextStatus,
    note: note || `Status updated to ${nextStatus}`,
    createdAt: new Date().toISOString(),
  });
  return order;
}

export function createPreviewEnquiry(input: {
  businessId: string;
  requirement: string;
  customerName: string;
  customerPhone: string;
  location: string;
  preferredTime?: string;
}) {
  const store = getStore();
  const retailer = LOCAL_RETAILERS.find((r) => r.id === input.businessId);
  const provider = LOCAL_PROVIDERS.find((p) => p.id === input.businessId);
  const businessName = retailer?.business_name || provider?.provider_name || 'Needora Local Partner';
  const category = retailer?.primary_category || provider?.primary_category || 'Local Enquiry';
  const phone = retailer?.contact_phone || provider?.contact_phone || '+919866011410';
  const address = retailer?.address_line || provider?.workshop_address || 'Nidamanuru, Andhra Pradesh';
  const now = new Date();
  const enquiry: PreviewEnquiry = {
    id: randomUUID(),
    enquiryRef: `ENQ-${Math.floor(10000 + Math.random() * 89999)}`,
    date: now.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }),
    preferredTime: input.preferredTime || 'Immediate Callback (Within 15 mins)',
    businessId: input.businessId,
    businessName,
    businessPhone: phone,
    businessWhatsapp: phone.replace(/\D/g, ''),
    businessAddress: address,
    category,
    requirement: input.requirement,
    message: input.requirement,
    customerName: input.customerName,
    customerPhone: input.customerPhone,
    location: input.location,
    status: 'Submitted',
    createdAt: now.toISOString(),
    business: { id: input.businessId, name: businessName, phone, address, category },
  };
  store.enquiries.unshift(enquiry);
  return enquiry;
}

export function getPreviewEnquiries() {
  return getStore().enquiries;
}

export function updatePreviewEnquiry(id: string, status: string, note?: string) {
  const store = getStore();
  const enq = store.enquiries.find((e) => e.id === id);
  if (!enq) return null;
  enq.status = status;
  if (note) enq.merchantResponse = note;
  return enq;
}

export function createPreviewAppointment(input: {
  serviceId: string;
  providerId?: string;
  date: string;
  slot: string;
  contactName: string;
  address: string;
}) {
  const store = getStore();
  const service = LOCAL_SERVICES.find((s) => s.id === input.serviceId) || LOCAL_SERVICES[0];
  const provider =
    LOCAL_PROVIDERS.find((p) => p.id === (input.providerId || service.provider_id)) || LOCAL_PROVIDERS[0];
  const now = new Date().toISOString();
  const appt: PreviewAppointment = {
    id: randomUUID(),
    serviceId: service.id,
    providerId: provider.id,
    serviceName: service.service_name,
    providerName: provider.provider_name,
    providerPhone: provider.contact_phone.replace(/\D/g, ''),
    date: input.date,
    slot: input.slot,
    contactName: input.contactName,
    address: input.address,
    status: 'confirmed',
    startingInspectionFeeInr: service.price_inr,
    paymentStatus: 'pay_at_doorstep',
    finalAmount: null,
    history: [
      { id: randomUUID(), status: 'confirmed', note: 'Booking confirmed with local provider.', created_at: now },
    ],
    review: null,
    createdAt: now,
  };
  store.appointments.unshift(appt);
  return appt;
}

export function getPreviewAppointments() {
  return getStore().appointments;
}

export function updatePreviewAppointment(
  id: string,
  action: 'cancel' | 'reschedule',
  patch: { date?: string; slot?: string; note?: string }
) {
  const store = getStore();
  const appt = store.appointments.find((a) => a.id === id);
  if (!appt) return null;
  if (action === 'cancel') {
    appt.status = 'cancelled';
  } else {
    if (patch.date) appt.date = patch.date;
    if (patch.slot) appt.slot = patch.slot;
    appt.status = 'rescheduled';
  }
  appt.history.push({
    id: randomUUID(),
    status: appt.status,
    note: patch.note || (action === 'cancel' ? 'Cancelled by customer.' : 'Rescheduled by customer.'),
    created_at: new Date().toISOString(),
  });
  return appt;
}

export function getPreviewSaved() {
  const saved = getStore().saved;
  return {
    savedProducts: saved.products,
    savedServices: saved.services,
    savedBusinesses: saved.businesses,
    savedPosts: saved.posts,
    following: saved.following,
  };
}

export function mutatePreviewSaved(
  action: 'save' | 'follow',
  entityType: 'retailer' | 'provider' | 'post' | 'reel' | 'product' | 'service',
  entityId: string,
  value: boolean
) {
  const saved = getStore().saved;
  const bucket =
    action === 'follow'
      ? saved.following
      : entityType === 'product'
        ? saved.products
        : entityType === 'service'
          ? saved.services
          : entityType === 'retailer' || entityType === 'provider'
            ? saved.businesses
            : saved.posts;
  const idx = bucket.indexOf(entityId);
  if (value && idx === -1) bucket.push(entityId);
  if (!value && idx !== -1) bucket.splice(idx, 1);
}
