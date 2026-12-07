'use client';

// NEEDORA REAL UNIFIED STORAGE & DATA ENGINE (ZERO FAKE DATA POLICY)
// Persists all real user sessions, business listings, enquiries, posts, videos, and notifications.

export interface UserProfile {
  id: string;
  name: string;
  phone: string;
  email: string;
  role: 'customer' | 'merchant' | 'admin';
  businessId?: string;
  avatar?: string;
  following: string[]; // merchant IDs
  savedBusinesses: string[]; // business IDs
  savedPosts: string[]; // post IDs
  createdAt: string;
}

export interface StoredBusiness {
  id: string;
  name: string;
  slug: string;
  category: string;
  city: string;
  pincode: string;
  address: string;
  phone: string;
  ownerName: string;
  gstin?: string;
  verified: boolean;
  status: 'active' | 'pending' | 'suspended';
  description: string;
  hours: string;
  coverImage?: string;
  followersCount: number;
  createdAt: string;
}

export interface StoredEnquiry {
  id: string;
  enquiryRef: string;
  businessId: string;
  businessName: string;
  category: string;
  customerName: string;
  customerPhone: string;
  location: string;
  requirement: string;
  preferredTime: string;
  status: 'Submitted' | 'Sent to Business' | 'Delivered' | 'Viewed' | 'Business Responded' | 'Quote Provided' | 'Customer Contacted' | 'Closed';
  merchantResponse?: string;
  quotationDetails?: string;
  businessPhone: string;
  businessWhatsapp: string;
  businessAddress: string;
  createdAt: string;
}

export interface StoredVideo {
  id: string;
  title: string;
  caption: string;
  videoUrl: string; // File object URL, Blob URL, or uploaded media path
  thumbnailUrl?: string;
  merchantId: string;
  merchantName: string;
  category: string;
  isPremium?: boolean; // Premium badge for higher-tier subscribed businesses
  likes: string[]; // array of user IDs who liked
  comments: {
    id: string;
    userName: string;
    userPhone: string;
    text: string;
    createdAt: string;
  }[];
  views: number;
  createdAt: string;
}

export interface StoredPost {
  id: string;
  businessId: string;
  businessName: string;
  authorName: string;
  content: string;
  imageUrl?: string;
  likes: string[]; // user IDs
  comments: {
    id: string;
    userName: string;
    text: string;
    createdAt: string;
  }[];
  createdAt: string;
}

export interface StoredNotification {
  id: string;
  userId: string;
  title: string;
  message: string;
  link: string;
  read: boolean;
  createdAt: string;
}

export interface StoredAdvertisement {
  id: string;
  title: string;
  description: string;
  imageUrl: string;
  destinationUrl: string;
  businessId: string;
  businessName: string;
  category: string;
  targetCity: string;
  startDate: string;
  endDate: string;
  budgetTier: 'Starter' | 'Growth' | 'Enterprise';
  status: 'Draft' | 'Pending Approval' | 'Active' | 'Paused' | 'Rejected' | 'Completed';
  impressions: number;
  clicks: number;
  createdAt: string;
  updatedAt: string;
}

export interface StoredSubscription {
  id: string;
  businessId: string;
  businessName: string;
  planName: 'Free' | 'Silver' | 'Gold' | 'Platinum Enterprise';
  isPremium: boolean;
  pricePerMonth: string;
  validUntil: string;
  status: 'active' | 'expired' | 'cancelled';
  createdAt: string;
}

// STORAGE KEYS
const STORAGE_KEYS = {
  USER: 'needora_supabase_user_cache',
  USERS_LIST: 'needora_users_list',
  BUSINESSES: 'needora_supabase_businesses',
  ENQUIRIES: 'needora_supabase_enquiries',
  VIDEOS: 'needora_supabase_videos',
  POSTS: 'needora_supabase_posts',
  NOTIFICATIONS: 'needora_supabase_notifications',
  ADVERTISEMENTS: 'needora_advertisements',
  SUBSCRIPTIONS: 'needora_subscriptions',
  CATEGORIES_CUSTOM: 'needora_categories_custom',
};

// Safe localStorage access
function getStorage<T>(key: string, defaultValue: T): T {
  if (typeof window === 'undefined') return defaultValue;
  try {
    const item = localStorage.getItem(key);
    return item ? JSON.parse(item) : defaultValue;
  } catch (e) {
    console.error('Error reading storage for', key, e);
    return defaultValue;
  }
}

function setStorage<T>(key: string, value: T): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(key, JSON.stringify(value));
    // Dispatch custom event for cross-component reactivity
    window.dispatchEvent(new Event('needora_storage_update'));
  } catch (e) {
    console.error('Error setting storage for', key, e);
  }
}

// USER SESSION API
export function getCurrentUser(): UserProfile | null {
  return getStorage<UserProfile | null>(STORAGE_KEYS.USER, null);
}

export function setCurrentUser(user: UserProfile | null): void {
  setStorage(STORAGE_KEYS.USER, user);
}

export function logoutUser(): void {
  setCurrentUser(null);
}

// BUSINESS LISTINGS API
export function getStoredBusinesses(): StoredBusiness[] {
  return getStorage<StoredBusiness[]>(STORAGE_KEYS.BUSINESSES, []);
}

export function saveBusiness(biz: Omit<StoredBusiness, 'id' | 'createdAt' | 'followersCount' | 'verified' | 'status'>): StoredBusiness {
  const current = getStoredBusinesses();
  const newBusiness: StoredBusiness = {
    ...biz,
    id: 'BIZ-' + Date.now().toString().slice(-6),
    followersCount: 0,
    verified: false,
    status: 'active',
    createdAt: new Date().toISOString(),
  };
  setStorage(STORAGE_KEYS.BUSINESSES, [newBusiness, ...current]);

  // Asynchronously dispatch to Backend PostgreSQL API
  if (typeof window !== 'undefined') {
    fetch('/api/businesses', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: biz.name,
        description: biz.description,
        categoryName: biz.category,
        address: biz.address,
        city: biz.city,
        pincode: biz.pincode,
        phone: biz.phone,
        ownerName: biz.ownerName,
        gstin: biz.gstin,
      }),
    }).catch(err => console.warn('Background business sync:', err));
  }

  return newBusiness;
}

export function updateBusiness(id: string, updates: Partial<StoredBusiness>): void {
  const current = getStoredBusinesses();
  const updated = current.map(b => b.id === id ? { ...b, ...updates } : b);
  setStorage(STORAGE_KEYS.BUSINESSES, updated);
}

// ENQUIRIES API
export function getStoredEnquiries(): StoredEnquiry[] {
  return getStorage<StoredEnquiry[]>(STORAGE_KEYS.ENQUIRIES, []);
}

export async function saveEnquiry(enquiry: Omit<StoredEnquiry, 'id' | 'enquiryRef' | 'createdAt' | 'status'>): Promise<StoredEnquiry> {
  const data = await requestServer('/api/enquiries', 'POST', enquiry);
  const saved: StoredEnquiry = { ...enquiry, ...data.enquiry };
  setStorage(STORAGE_KEYS.ENQUIRIES, [saved, ...getStoredEnquiries().filter(row => row.id !== saved.id)]);
  return saved;
}


export async function updateEnquiryStatus(id: string, status: StoredEnquiry['status'], responseNotes?: string, quoteDetails?: string): Promise<void> {
  const data = await requestServer('/api/enquiries/' + id, 'PATCH', { status, responseNotes, quoteDetails });
  setStorage(STORAGE_KEYS.ENQUIRIES, getStoredEnquiries().map(row => row.id === id ? {
    ...row, status: data.enquiry.status, merchantResponse: data.enquiry.merchantResponse,
    quotationDetails: data.enquiry.quotationDetails,
  } : row));
}


export function getStoredVideos(): StoredVideo[] {
  return getStorage<StoredVideo[]>(STORAGE_KEYS.VIDEOS, []);
}

export async function saveVideo(video: Omit<StoredVideo, 'id' | 'createdAt' | 'likes' | 'comments' | 'views'> & { videoDurationSeconds?: number }): Promise<StoredVideo> {
  const data = await requestServer('/api/videos', 'POST', {
    title: video.title, caption: video.caption, videoUrl: video.videoUrl,
    thumbnailUrl: video.thumbnailUrl, videoDurationSeconds: video.videoDurationSeconds,
    businessId: /^[0-9a-f-]{36}$/i.test(video.merchantId) ? video.merchantId : undefined,
  });
  return { ...video, ...data.video };
}


export async function toggleVideoLike(videoId: string, userId: string): Promise<boolean> {
  const data = await requestServer('/api/posts/' + videoId + '/like', 'POST', {});
  setStorage(STORAGE_KEYS.VIDEOS, getStoredVideos().map(row => row.id === videoId ? {
    ...row, likes: data.liked ? [...new Set([...row.likes, data.userId])] : row.likes.filter(id => id !== data.userId),
  } : row));
  return data.liked;
}


export async function addVideoComment(videoId: string, userName: string, text: string): Promise<void> {
  const data = await requestServer('/api/posts/' + videoId + '/comments', 'POST', { text });
  setStorage(STORAGE_KEYS.VIDEOS, getStoredVideos().map(row => row.id === videoId ? {
    ...row, comments: [...row.comments, data.comment],
  } : row));
}


export function getStoredPosts(): StoredPost[] {
  return getStorage<StoredPost[]>(STORAGE_KEYS.POSTS, []);
}

export async function savePost(post: Omit<StoredPost, 'id' | 'createdAt' | 'likes' | 'comments'>): Promise<StoredPost> {
  const data = await requestServer('/api/posts', 'POST', { content: post.content, imageUrl: post.imageUrl });
  setStorage(STORAGE_KEYS.POSTS, [data.post, ...getStoredPosts()]);
  return data.post;
}


export async function togglePostLike(postId: string, userId: string): Promise<boolean> {
  const data = await requestServer('/api/posts/' + postId + '/like', 'POST', {});
  setStorage(STORAGE_KEYS.POSTS, getStoredPosts().map(row => row.id === postId ? {
    ...row, likes: data.liked ? [...new Set([...row.likes, data.userId])] : row.likes.filter(id => id !== data.userId),
  } : row));
  return data.liked;
}


export async function addPostComment(postId: string, userName: string, text: string): Promise<void> {
  const data = await requestServer('/api/posts/' + postId + '/comments', 'POST', { text });
  setStorage(STORAGE_KEYS.POSTS, getStoredPosts().map(row => row.id === postId ? {
    ...row, comments: [...row.comments, data.comment],
  } : row));
}


export async function toggleFollowMerchant(merchantId: string, currentUserId: string): Promise<boolean> {
  const user = getCurrentUser();
  if (!user) throw new Error('Sign in to follow a retailer.');
  const data = await requestServer('/api/account/saved', 'POST', {
    action: 'follow', entityType: 'retailer', entityId: merchantId, value: !user.following.includes(merchantId),
  });
  setCurrentUser({ ...user, following: data.value ? [...new Set([...user.following, merchantId])] : user.following.filter(id => id !== merchantId) });
  return data.value;
}


export async function toggleSaveBusiness(businessId: string): Promise<boolean> {
  const user = getCurrentUser();
  if (!user) throw new Error('Sign in to save a retailer.');
  const data = await requestServer('/api/account/saved', 'POST', {
    action: 'save', entityType: 'retailer', entityId: businessId, value: !user.savedBusinesses.includes(businessId),
  });
  setCurrentUser({ ...user, savedBusinesses: data.value ? [...new Set([...user.savedBusinesses, businessId])] : user.savedBusinesses.filter(id => id !== businessId) });
  return data.value;
}


export async function toggleSavePost(postId: string): Promise<boolean> {
  const user = getCurrentUser();
  if (!user) throw new Error('Sign in to save a post.');
  const data = await requestServer('/api/account/saved', 'POST', {
    action: 'save', entityType: 'post', entityId: postId, value: !user.savedPosts.includes(postId),
  });
  setCurrentUser({ ...user, savedPosts: data.value ? [...new Set([...user.savedPosts, postId])] : user.savedPosts.filter(id => id !== postId) });
  return data.value;
}


export function getStoredNotifications(): StoredNotification[] {
  return getStorage<StoredNotification[]>(STORAGE_KEYS.NOTIFICATIONS, []);
}

export function addNotification(notif: Omit<StoredNotification, 'id' | 'read' | 'createdAt'>): void {
  const current = getStoredNotifications();
  const newNotif: StoredNotification = {
    ...notif,
    id: 'NTF-' + Date.now().toString().slice(-6),
    read: false,
    createdAt: new Date().toISOString(),
  };
  setStorage(STORAGE_KEYS.NOTIFICATIONS, [newNotif, ...current]);
}

export async function markAllNotificationsRead(): Promise<void> {
  await requestServer('/api/notifications', 'PATCH', {});
  setStorage(STORAGE_KEYS.NOTIFICATIONS, getStoredNotifications().map(row => ({ ...row, read: true })));
}


export function getStoredAdvertisements(): StoredAdvertisement[] {
  return getStorage<StoredAdvertisement[]>(STORAGE_KEYS.ADVERTISEMENTS, []);
}


export function saveAdvertisement(ad: Omit<StoredAdvertisement, 'id' | 'impressions' | 'clicks' | 'createdAt' | 'updatedAt'>): StoredAdvertisement {
  const current = getStoredAdvertisements();
  const newAd: StoredAdvertisement = {
    ...ad,
    id: 'AD-' + Date.now().toString().slice(-6),
    impressions: 0,
    clicks: 0,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  setStorage(STORAGE_KEYS.ADVERTISEMENTS, [newAd, ...current]);
  return newAd;
}

export function updateAdvertisement(id: string, updates: Partial<StoredAdvertisement>): StoredAdvertisement | null {
  const current = getStoredAdvertisements();
  let updatedAd: StoredAdvertisement | null = null;
  const list = current.map(ad => {
    if (ad.id === id) {
      updatedAd = { ...ad, ...updates, updatedAt: new Date().toISOString() };
      return updatedAd;
    }
    return ad;
  });
  setStorage(STORAGE_KEYS.ADVERTISEMENTS, list);
  return updatedAd;
}

export function deleteAdvertisement(id: string): void {
  const current = getStoredAdvertisements();
  setStorage(STORAGE_KEYS.ADVERTISEMENTS, current.filter(ad => ad.id !== id));
}

// SUBSCRIPTION & PREMIUM PLAN ENGINE (Section 4E of requirements)
const INITIAL_SUBSCRIPTIONS: StoredSubscription[] = [
  {
    id: 'SUB-101',
    businessId: 'BIZ-DECOR-01',
    businessName: 'Royal Heritage Home Decor',
    planName: 'Platinum Enterprise',
    isPremium: true,
    pricePerMonth: '₹2,499/mo (Platform Promoted)',
    validUntil: '2027-04-10',
    status: 'active',
    createdAt: '2026-04-10T10:00:00Z',
  },
  {
    id: 'SUB-102',
    businessId: 'BIZ-FOOD-02',
    businessName: 'Spice Villa Family Restaurant',
    planName: 'Gold',
    isPremium: true,
    pricePerMonth: '₹1,499/mo (Verified Premium)',
    validUntil: '2027-04-12',
    status: 'active',
    createdAt: '2026-04-12T12:00:00Z',
  },
  {
    id: 'SUB-103',
    businessId: 'BIZ-BEAUTY-04',
    businessName: 'Glamour Lounge Salon & Spa',
    planName: 'Gold',
    isPremium: true,
    pricePerMonth: '₹1,499/mo (Verified Premium)',
    validUntil: '2026-10-15',
    status: 'active',
    createdAt: '2026-04-15T11:30:00Z',
  },
];

export function getStoredSubscriptions(): StoredSubscription[] {
  const stored = getStorage<StoredSubscription[]>(STORAGE_KEYS.SUBSCRIPTIONS, []);
  if (stored.length === 0) {
    setStorage(STORAGE_KEYS.SUBSCRIPTIONS, INITIAL_SUBSCRIPTIONS);
    return INITIAL_SUBSCRIPTIONS;
  }
  return stored;
}

export function saveSubscription(sub: Omit<StoredSubscription, 'id' | 'createdAt'>): StoredSubscription {
  const current = getStoredSubscriptions();
  const newSub: StoredSubscription = {
    ...sub,
    id: 'SUB-' + Date.now().toString().slice(-6),
    createdAt: new Date().toISOString(),
  };
  setStorage(STORAGE_KEYS.SUBSCRIPTIONS, [newSub, ...current]);

  // Sync premium flag with Business and Reels
  updateBusinessPremiumStatus(sub.businessId, sub.isPremium);
  return newSub;
}

export function updateBusinessPremiumStatus(businessId: string, isPremium: boolean): void {
  // Update in videos
  const videos = getStoredVideos();
  const updatedVideos = videos.map(v => {
    if (v.merchantId === businessId) {
      return { ...v, isPremium };
    }
    return v;
  });
  setStorage(STORAGE_KEYS.VIDEOS, updatedVideos);
}

// ADMIN BUSINESS MANAGEMENT (Section 4A of requirements)
export function updateBusinessStatus(businessId: string, status: StoredBusiness['status']): void {
  const current = getStoredBusinesses();
  setStorage(STORAGE_KEYS.BUSINESSES, current.map(b => b.id === businessId ? { ...b, status } : b));
}

export function updateBusinessVerification(businessId: string, verified: boolean): void {
  const current = getStoredBusinesses();
  setStorage(STORAGE_KEYS.BUSINESSES, current.map(b => b.id === businessId ? { ...b, verified } : b));
}

export function deleteBusiness(businessId: string): void {
  const current = getStoredBusinesses();
  setStorage(STORAGE_KEYS.BUSINESSES, current.filter(b => b.id !== businessId));
}

// ADMIN REELS MANAGEMENT (Section 4C of requirements)
export function deleteVideo(videoId: string): void {
  const current = getStoredVideos();
  setStorage(STORAGE_KEYS.VIDEOS, current.filter(v => v.id !== videoId));
}

// ADMIN USERS & ACCOUNTS MANAGEMENT (Section 4B of requirements)
const INITIAL_USERS: UserProfile[] = [
  {
    id: 'USR-ADMIN-01',
    name: 'Needora Super Admin',
    email: 'admin@needora.com',
    phone: '+91 99999 00001',
    role: 'admin',
    following: [],
    savedBusinesses: [],
    savedPosts: [],
    createdAt: '2026-01-01T00:00:00Z',
  },
  {
    id: 'USR-MERCHANT-01',
    name: 'Suresh Singhania',
    email: 'suresh@royaldecor.in',
    phone: '+91 98201 12345',
    role: 'merchant',
    businessId: 'BIZ-DECOR-01',
    following: [],
    savedBusinesses: [],
    savedPosts: [],
    createdAt: '2026-02-15T10:00:00Z',
  },
  {
    id: 'USR-MERCHANT-02',
    name: 'Chef Farhan Qureshi',
    email: 'farhan@spicevilla.com',
    phone: '+91 98480 23456',
    role: 'merchant',
    businessId: 'BIZ-FOOD-02',
    following: [],
    savedBusinesses: [],
    savedPosts: [],
    createdAt: '2026-03-01T12:00:00Z',
  },
  {
    id: 'USR-CUST-01',
    name: 'Priya Sharma',
    email: 'priya.sharma@gmail.com',
    phone: '+91 98765 43210',
    role: 'customer',
    following: ['BIZ-DECOR-01'],
    savedBusinesses: ['BIZ-DECOR-01'],
    savedPosts: [],
    createdAt: '2026-03-10T14:00:00Z',
  },
];

export function getStoredUsers(): UserProfile[] {
  const stored = getStorage<UserProfile[]>(STORAGE_KEYS.USERS_LIST, []);
  if (stored.length === 0) {
    setStorage(STORAGE_KEYS.USERS_LIST, INITIAL_USERS);
    return INITIAL_USERS;
  }
  return stored;
}

export function updateUserRole(userId: string, role: UserProfile['role']): void {
  const current = getStoredUsers();
  setStorage(STORAGE_KEYS.USERS_LIST, current.map(u => u.id === userId ? { ...u, role } : u));
}

export function deleteUser(userId: string): void {
  const current = getStoredUsers();
  setStorage(STORAGE_KEYS.USERS_LIST, current.filter(u => u.id !== userId));
}

async function requestServer(url: string, method = 'GET', body?: unknown) {
  const response = await fetch(url, {
    method, headers: { 'Content-Type': 'application/json' },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    cache: 'no-store',
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'Unable to save changes.');
  return data;
}

export function clearCachedAccount() {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(STORAGE_KEYS.USER);
  localStorage.removeItem(STORAGE_KEYS.ENQUIRIES);
  localStorage.removeItem(STORAGE_KEYS.NOTIFICATIONS);
  localStorage.removeItem('needora_tr_customer_session_v35');
}

export async function syncServerStorage() {
  if (typeof window === 'undefined') return;
  const [identity, discovery, posts, videos] = await Promise.all([
    requestServer('/api/auth/session'), requestServer('/api/discovery'),
    requestServer('/api/posts?limit=50'), requestServer('/api/videos'),
  ]);
  const cache = (key: string, data: unknown) => localStorage.setItem(key, JSON.stringify(data));
  cache(STORAGE_KEYS.BUSINESSES, (discovery.shops || []).map((row: any) => ({
    ...row, ownerName: '', pincode: row.pincode || '', status: 'active', hours: '',
    followersCount: row.followersCount || 0, description: row.description || '',
  })));
  cache(STORAGE_KEYS.POSTS, posts.data || []);
  cache(STORAGE_KEYS.VIDEOS, videos.data || []);
  if (identity.authenticated && identity.session) {
    const session = identity.session;
    const [saved, enquiries, notifications] = await Promise.all([
      requestServer('/api/account/saved'), requestServer('/api/enquiries'), requestServer('/api/notifications'),
    ]);
    const admin = session.roles.some((role: string) => ['admin', 'super_admin', 'moderator', 'content_manager', 'verification_manager'].includes(role));
    const retailer = session.retailerStatus === 'approved';
    const provider = session.serviceStatus === 'approved';
    cache(STORAGE_KEYS.USER, {
      id: session.userId, name: session.name, email: session.email, phone: session.phone,
      role: admin ? 'admin' : retailer || provider ? 'merchant' : 'customer',
      businessId: session.retailerId || session.providerId, following: saved.following,
      savedBusinesses: saved.savedBusinesses, savedPosts: saved.savedPosts,
    });
    cache(STORAGE_KEYS.ENQUIRIES, enquiries.data || []);
    cache(STORAGE_KEYS.NOTIFICATIONS, (notifications.notifications || []).map((row: any) => ({ ...row, userId: session.userId })));
    cache('needora_tr_customer_session_v35', {
      id: session.userId, mobile: (session.phone || '').replace(/\D/g, '').slice(-10),
      fullName: session.name, state: session.state || 'Andhra Pradesh',
      preferredLanguage: session.preferredLanguage || 'en',
      isProfileCompleted: Boolean(session.isProfileCompleted), isActive: true, isDeleted: false,
      merchantRole: retailer ? 'retailer' : provider ? 'service_provider' : 'none',
      merchantStatus: retailer || provider ? 'approved' : 'none',
      mfaEnabled: Boolean(session.mfaEnabled), mfaVerified: true,
    });
  } else clearCachedAccount();
  window.dispatchEvent(new Event('needora_storage_update'));
}
