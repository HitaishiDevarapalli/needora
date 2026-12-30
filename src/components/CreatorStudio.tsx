'use client';

import { getSupabaseBrowserClient } from '@/lib/supabase/browser';
import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { 
  ArrowLeft, 
  Video, 
  Sparkles, 
  Store, 
  Upload, 
  CheckCircle, 
  AlertCircle,
  FileText,
  Image as ImageIcon
} from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { saveVideo, savePost, getCurrentUser } from '@/lib/storage';
import { useNeedoraCategories } from '@/hooks/useNeedoraCategories';

export default function CreatorStudio({ embedded = false, returnTo, partnerKind, businessId }: { embedded?: boolean; returnTo?: string; partnerKind?: 'retailer' | 'provider'; businessId?: string }) {
  const router = useRouter();
  const { categories } = useNeedoraCategories();
  const ContentTag = embedded ? 'section' : 'main';
  const [activeTab, setActiveTab] = useState<'video' | 'post'>('video');
  const [currentUser] = useState(getCurrentUser());

  // Video Form State
  const [videoTitle, setVideoTitle] = useState('');
  const [videoCaption, setVideoCaption] = useState('');
  const [videoMerchantName, setVideoMerchantName] = useState(currentUser?.name || '');
  const [videoCategory, setVideoCategory] = useState('Electronics & Appliances');
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [videoPreview, setVideoPreview] = useState<string | null>(null);
  const [videoError, setVideoError] = useState('');
  const [videoSuccess, setVideoSuccess] = useState(false);

  // Post Form State
  const [postBusinessName, setPostBusinessName] = useState(currentUser?.name || '');
  const [postAuthorName, setPostAuthorName] = useState(currentUser?.name || '');
  const [postFile, setPostFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  const [postContent, setPostContent] = useState('');
  const [postImagePreview, setPostImagePreview] = useState<string | null>(null);
  const [postError, setPostError] = useState('');
  const [postSuccess, setPostSuccess] = useState(false);
  const [isPartner, setIsPartner] = useState<boolean | null>(null);

  // Handle Video File Selection
  const handleVideoSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('video/')) {
      setVideoError('Please choose a valid video file (MP4 or WebM).');
      return;
    }

    setVideoError('');
    setVideoFile(file);
    const objectUrl = URL.createObjectURL(file);
    setVideoPreview(objectUrl);
  };

  // Handle Image File Selection for Post
  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setPostError('Please choose an image file (JPG, PNG, WebP).');
      return;
    }

    setPostError('');
    setPostFile(file);
    const reader = new FileReader();
    reader.onload = () => {
      setPostImagePreview(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  useEffect(() => {
    fetch('/api/auth/session', { cache: 'no-store' })
      .then((r) => r.json())
      .then((json) => {
        const sess = json?.authenticated ? json.session : null;
        setIsPartner(Boolean(sess && (partnerKind === 'retailer' ? sess.retailerStatus !== 'none' : partnerKind === 'provider' ? sess.serviceStatus !== 'none' : sess.retailerStatus !== 'none' || sess.serviceStatus !== 'none')));
        if (sess?.name) {
          setVideoMerchantName((prev) => prev || sess.name);
          setPostBusinessName((prev) => prev || sess.name);
          setPostAuthorName((prev) => prev || sess.name);
        }
      })
      .catch(() => setIsPartner(false));
  }, [partnerKind]);

  useEffect(() => () => {
    if (videoPreview) URL.revokeObjectURL(videoPreview);
  }, [videoPreview]);

  const upload = async (file: File) => {
    const response = await fetch('/api/media/sign', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ mimeType:file.type,size:file.size }) });
    const authorization = await response.json();
    if (!response.ok) throw new Error(authorization.error || 'Unable to authorize upload.');
    const client = getSupabaseBrowserClient();
    if (!client) throw new Error('Storage unavailable.');
    const result = await client.storage.from(authorization.bucket).uploadToSignedUrl(authorization.storageKey,authorization.token,file,{contentType:file.type,cacheControl:'31536000'});
    if (result.error) throw new Error('Unable to upload this file. Please try again.');
    return {bucket:authorization.bucket,storageKey:authorization.storageKey,url:authorization.url};
  };

  const handleVideoSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (saving) return;
    if (!videoFile || !videoPreview || !videoTitle.trim()) {
      setVideoError('Choose a video file and enter a title.');
      return;
    }
    setSaving(true);
    setVideoError('');
    let uploaded;
    try {
      const duration = await new Promise<number>((resolve, reject) => {
        const probe = document.createElement('video');
        const timer = window.setTimeout(() => reject(new Error('Unable to read video duration.')), 10000);
        probe.onloadedmetadata = () => { window.clearTimeout(timer); resolve(Math.ceil(probe.duration)); };
        probe.onerror = () => { window.clearTimeout(timer); reject(new Error('Unable to read this video file.')); };
        probe.src = videoPreview;
      });
      if (duration < 3 || duration > 30) throw new Error('Choose a video between 3 and 30 seconds.');
      uploaded = await upload(videoFile);
      await saveVideo({
        title: videoTitle.trim(), caption: videoCaption.trim(), videoUrl: uploaded.url,
        merchantId: businessId || currentUser?.businessId || '', merchantName: videoMerchantName.trim(),
        category: videoCategory, videoDurationSeconds: duration,
      });
      setVideoSuccess(true);
      router.push(returnTo || '/videos');
    } catch (error) {
      if (uploaded) await fetch('/api/media/upload', { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(uploaded) }).catch(() => undefined);
      setVideoError(error instanceof Error ? error.message : 'Unable to publish the video.');
    } finally {
      setSaving(false);
    }
  };

  const handlePostSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (saving) return;
    if (!postContent.trim()) { setPostError('Write your announcement.'); return; }
    setSaving(true);
    setPostError('');
    let uploaded;
    try {
      if (postFile) uploaded = await upload(postFile);
      await savePost({
        businessId: currentUser?.businessId || '', businessName: postBusinessName,
        authorName: currentUser?.name || '', content: postContent.trim(), imageUrl: uploaded?.url,
      });
      setPostSuccess(true);
      router.push(returnTo || '/explore');
    } catch (error) {
      if (uploaded) await fetch('/api/media/upload', { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(uploaded) }).catch(() => undefined);
      setPostError(error instanceof Error ? error.message : 'Unable to publish the post.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className={embedded ? 'text-[#0A3B39]' : 'premium-site min-h-screen bg-[#F5F8F6] text-[#0A3B39] flex flex-col'}>
      {!embedded && <Header />}

      <ContentTag className={embedded ? 'space-y-6' : 'flex-1 max-w-4xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8'}>
        {/* Breadcrumb */}
        <div className="flex items-center gap-2 text-xs text-[#546C68] mb-4">
          <Link href={returnTo || '/explore'} className="hover:text-[#062B2A] flex items-center gap-1">
            <ArrowLeft className="w-3.5 h-3.5" /> {returnTo ? 'Back to your reels' : 'Back to Discover'}
          </Link>
          <span>/</span>
          <span className="text-[#0A3B39] font-semibold">Publish &amp; Upload</span>
        </div>

        {/* Page Title */}
        <div className="mb-6">
          <h1 className="text-2xl sm:text-3xl font-bold text-[#0A3B39] tracking-tight">
            Needora Creator &amp; Merchant Studio
          </h1>
          <p className="text-sm text-[#546C68] mt-1">
            Publish promotional videos or local business announcements directly to Customer Reels and Discover for free.
          </p>
        </div>

        {/* Tab Switcher */}
        {isPartner === false ? (
          <div className="rounded-3xl border border-[#BFD0CB] bg-white p-8 text-center space-y-4">
            <div className="mx-auto w-12 h-12 rounded-2xl bg-[#F5F8F6] text-[#062B2A] flex items-center justify-center">
              <Store className="w-6 h-6" />
            </div>
            <h2 className="text-xl font-bold text-[#0A3B39]">Partner Workspace Only</h2>
            <p className="text-sm text-[#546C68] max-w-md mx-auto">
              Only verified Retailer Partners and Service Partners can upload reels to Needora. Customer accounts can browse, save, and share reels directly on the Reels page.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <Link href="/videos" className="px-5 py-2.5 rounded-xl bg-[#062B2A] text-white text-sm font-semibold">
                Watch Local Reels
              </Link>
              <Link href="/profile/become-merchant" className="px-5 py-2.5 rounded-xl border border-[#BFD0CB] text-sm font-semibold text-[#0A3B39]">
                Register as Partner
              </Link>
            </div>
          </div>
        ) : (
        <>
        <div className="flex items-center gap-3 border-b border-[#BFD0CB] pb-4 mb-8">
          <button
            type="button"
            onClick={() => setActiveTab('video')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold transition-all cursor-pointer ${
              activeTab === 'video'
                ? 'bg-[#062B2A] text-white shadow-xs'
                : 'bg-white text-[#0A3B39] hover:bg-[#F5F8F6] border border-[#BFD0CB]'
            }`}
          >
            <Video className="w-4 h-4" />
            <span>Upload Video Reel</span>
          </button>

          {!embedded && (          <button
            type="button"
            onClick={() => setActiveTab('post')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold transition-all cursor-pointer ${
              activeTab === 'post'
                ? 'bg-[#062B2A] text-white shadow-xs'
                : 'bg-white text-[#0A3B39] hover:bg-[#F5F8F6] border border-[#BFD0CB]'
            }`}
          >
            <Sparkles className="w-4 h-4" />
            <span>Publish Store Update</span>
          </button>)}

          {!embedded && (          <Link
            href="/profile/become-merchant"
            className="ml-auto hidden sm:flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-[#062B2A] hover:bg-[#F5F8F6] rounded-xl transition-colors"
          >
            <Store className="w-4 h-4" />
            <span>Partner Onboarding &rarr;</span>
          </Link>)}
        </div>

        {/* TAB 1: UPLOAD VIDEO */}
        {activeTab === 'video' && (
          <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-xs">
            {videoSuccess ? (
              <div className="py-12 text-center">
                <CheckCircle className="w-16 h-16 text-[#062B2A]0 mx-auto mb-4 animate-bounce" />
                <h2 className="text-xl font-bold text-slate-900 mb-2">Video Uploaded Successfully!</h2>
                <p className="text-xs text-slate-500">{returnTo ? 'Returning to your reels…' : 'Redirecting to Needora Video Reels player…'}</p>
              </div>
            ) : (
              <form onSubmit={handleVideoSubmit} className="space-y-6">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">Upload Merchant Showcase Video</h2>
                  <p className="text-xs text-slate-500">
                    Upload vertical MP4/WebM videos displaying products, customer work, or store walk-throughs.
                  </p>
                </div>

                {videoError && (
                  <div className="p-3 bg-blue-50 border border-blue-200 text-blue-700 text-xs rounded-xl flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{videoError}</span>
                  </div>
                )}

                {/* Video File Picker */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-2">
                    Video File <span className="text-blue-500">*</span>
                  </label>
                  <label className="border-2 border-dashed border-slate-300 hover:border-blue-500 rounded-2xl p-6 flex flex-col items-center justify-center cursor-pointer transition-colors bg-slate-50 hover:bg-blue-50/30">
                    <input
                      type="file"
                      accept="video/*"
                      onChange={handleVideoSelect}
                      className="hidden"
                    />
                    <Upload className="w-8 h-8 text-blue-600 mb-2" />
                    <span className="text-sm font-bold text-slate-800">
                      {videoFile ? videoFile.name : 'Click to select video file'}
                    </span>
                    <span className="text-xs text-slate-400 mt-1">MP4 or WebM up to 100MB</span>
                  </label>
                </div>

                {videoPreview && (
                  <div className="rounded-2xl overflow-hidden max-w-xs mx-auto border border-slate-200 bg-black aspect-[9/16]">
                    <video src={videoPreview} controls className="w-full h-full object-cover" />
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Business / Merchant Name <span className="text-blue-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={videoMerchantName}
                      onChange={(e) => setVideoMerchantName(e.target.value)}
                      placeholder="e.g. Royal Sweets & Bakers"
                      className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Category <span className="text-blue-500">*</span>
                    </label>
                    <select
                      value={videoCategory}
                      onChange={(e) => setVideoCategory(e.target.value)}
                      className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium text-slate-700"
                    >
                      {categories.map(c => (
                        <option key={c.id} value={c.name}>{c.name}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Video Title <span className="text-blue-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={videoTitle}
                    onChange={(e) => setVideoTitle(e.target.value)}
                    placeholder="e.g. Festive Special Indian Sweets Preparation"
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Caption / Description
                  </label>
                  <textarea
                    rows={3}
                    value={videoCaption}
                    onChange={(e) => setVideoCaption(e.target.value)}
                    placeholder="Describe your work, store address, or special service details..."
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                  />
                </div>

                <button
                  type="submit" disabled={saving}
                  className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-sm transition-all"
                >
                  Publish Video to Needora Reels
                </button>
              </form>
            )}
          </div>
        )}

        {/* TAB 2: PUBLISH POST */}
        {activeTab === 'post' && (
          <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-xs">
            {postSuccess ? (
              <div className="py-12 text-center">
                <CheckCircle className="w-16 h-16 text-[#062B2A]0 mx-auto mb-4 animate-bounce" />
                <h2 className="text-xl font-bold text-slate-900 mb-2">Update Published Successfully!</h2>
                <p className="text-xs text-slate-500">Redirecting to Needora Community Feed...</p>
              </div>
            ) : (
              <form onSubmit={handlePostSubmit} className="space-y-6">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">Publish Local Store Announcement</h2>
                  <p className="text-xs text-slate-500">
                    Post seasonal updates, holiday hours, new stock arrivals, or service availability.
                  </p>
                </div>

                {postError && (
                  <div className="p-3 bg-blue-50 border border-blue-200 text-blue-700 text-xs rounded-xl flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{postError}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Business Name <span className="text-blue-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={postBusinessName}
                      onChange={(e) => setPostBusinessName(e.target.value)}
                      placeholder="e.g. Apex Electricals"
                      className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Author Name / Designation
                    </label>
                    <input
                      type="text"
                      value={postAuthorName}
                      onChange={(e) => setPostAuthorName(e.target.value)}
                      placeholder="e.g. Ramesh (Proprietor)"
                      className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Announcement / Post Content <span className="text-blue-500">*</span>
                  </label>
                  <textarea
                    rows={4}
                    value={postContent}
                    onChange={(e) => setPostContent(e.target.value)}
                    placeholder="Write your announcement or store offer here..."
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-2">
                    Attach Image (Optional)
                  </label>
                  <label className="border-2 border-dashed border-slate-300 hover:border-blue-500 rounded-2xl p-4 flex flex-col items-center justify-center cursor-pointer transition-colors bg-slate-50">
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleImageSelect}
                      className="hidden"
                    />
                    <ImageIcon className="w-6 h-6 text-blue-600 mb-1" />
                    <span className="text-xs font-semibold text-slate-700">Click to choose store photo</span>
                  </label>
                </div>

                {postImagePreview && (
                  <div className="rounded-xl overflow-hidden max-h-60 border border-slate-200">
                    <img src={postImagePreview} alt="Preview" className="w-full h-full object-cover" />
                  </div>
                )}

                <button
                  type="submit" disabled={saving}
                  className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-sm transition-all"
                >
                  Publish Announcement
                </button>
              </form>
            )}
          </div>
        )}
        </>
        )}
      </ContentTag>

      {!embedded && <Footer />}
    </div>
  );
}
