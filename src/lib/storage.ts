'use client';

import type { UnifiedUserSession } from '@/lib/rbac';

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
  savedReels?: string[]; // reel IDs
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
  goldBadge?: boolean;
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

// Supabase is the only place this data is kept. This is a per-page copy so components can share it;
// nothing is written to the browser's own storage.
const memory = new Map<string, unknown>();

function getStorage<T>(key: string, defaultValue: T): T {
  return memory.has(key) ? (memory.get(key) as T) : defaultValue;
}

function setStorage<T>(key: string, value: T): void {
  if (typeof window === 'undefined') return;
  memory.set(key, value);
  window.dispatchEvent(new Event('needora_storage_update'));
}

// Earlier versions left names, phones, addresses and lists behind in the browser.
if (typeof window !== 'undefined') {
  try {
    [
      ...Object.values(STORAGE_KEYS), 'needora_tr_customer_session_v35', 'needora_user_autofill_v1', 'needora_auth_token',
      'needora_published_ai_storefronts_v1', 'needora_movie_bookings_v1',
    ].forEach((key) => localStorage.removeItem(key));
  } catch {
    // Storage can be blocked by the browser.
  }
}

// USER SESSION API
export function getCurrentUser(): UserProfile | null {
  return getStorage<UserProfile | null>(STORAGE_KEYS.USER, null);
}

export function setCurrentUser(user: UserProfile | null): void {
  setStorage(STORAGE_KEYS.USER, user);
}

/** Keeps the shared copy in step after a save or follow that a component sent itself. */
export function noteSaved(list: 'following' | 'savedBusinesses' | 'savedPosts' | 'savedReels', id: string, on: boolean): void {
  const user = getCurrentUser();
  if (!user) return;
  const rest = (user[list] || []).filter((entry) => entry !== id);
  memory.set(STORAGE_KEYS.USER, { ...user, [list]: on ? [...rest, id] : rest });
}

export function logoutUser(): void {
  setCurrentUser(null);
}

// BUSINESS LISTINGS API
export function getStoredBusinesses(): StoredBusiness[] {
  return getStorage<StoredBusiness[]>(STORAGE_KEYS.BUSINESSES, []);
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

export async function markAllNotificationsRead(): Promise<void> {
  await requestServer('/api/notifications', 'PATCH', {});
  setStorage(STORAGE_KEYS.NOTIFICATIONS, getStoredNotifications().map(row => ({ ...row, read: true })));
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
  if (typeof window === 'undefined' || !memory.size) return;
  memory.clear();
  window.dispatchEvent(new Event('needora_storage_update'));
}

let accountRequest: Promise<void> | null = null;

/** Loads what the signed-in person saved and follows, so buttons show their real state. */
export function loadAccount(session: UnifiedUserSession | null): Promise<void> {
  if (!session) {
    if (getCurrentUser()) clearCachedAccount();
    return Promise.resolve();
  }
  if (getCurrentUser()?.id === session.userId) return Promise.resolve();
  accountRequest ??= requestServer('/api/account/saved')
    .then((saved) => {
      const admin = session.roles.some((role) => ['admin', 'super_admin', 'moderator', 'content_manager', 'verification_manager'].includes(role));
      const merchant = session.retailerStatus === 'approved' || session.serviceStatus === 'approved';
      setCurrentUser({
        id: session.userId, name: session.name, email: session.email, phone: session.phone,
        role: admin ? 'admin' : merchant ? 'merchant' : 'customer',
        businessId: session.retailerId || session.providerId,
        following: saved.following || [], savedBusinesses: saved.savedBusinesses || [],
        savedPosts: saved.savedPosts || [], savedReels: saved.savedReels || [], createdAt: '',
      });
    })
    .catch(() => undefined)
    .finally(() => {
      accountRequest = null;
    });
  return accountRequest;
}
