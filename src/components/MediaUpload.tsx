'use client';

import { useId, useState } from 'react';
import { CheckCircle2, FileText, ImageIcon, Loader2, ShieldCheck, UploadCloud, XCircle } from 'lucide-react';

interface MediaUploadProps {
  purpose?: 'image' | 'avatar' | 'kyc';
  onUploaded: (value: { url: string; storageKey: string }) => void;
  onCleared?: () => void;
  label?: string;
}

export default function MediaUpload({
  purpose = 'image',
  onUploaded,
  onCleared,
  label,
}: MediaUploadProps) {
  const inputId = useId();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [fileName, setFileName] = useState('');

  const upload = async (file: File) => {
    setBusy(true);
    setError('');
    setSuccess(false);
    setFileName(file.name);
    try {
      if (file.size > 10 * 1024 * 1024) {
        throw new Error('Choose a file under 10 MB.');
      }
      const body = new FormData();
      body.append('file', file);
      body.append('purpose', purpose);
      const response = await fetch('/api/media/upload', { method: 'POST', body });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Unable to upload the file.');
      }
      onUploaded({ url: data.url || '', storageKey: data.storageKey });
      setSuccess(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to upload file.');
    } finally {
      setBusy(false);
    }
  };

  const title = label || (purpose === 'kyc' ? 'Private verification document' : 'Upload image');
  const accept =
    purpose === 'kyc'
      ? 'application/pdf,image/jpeg,image/png,image/webp,.pdf,.jpg,.jpeg,.png,.webp'
      : 'image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp';

  return (
    <div className="space-y-1.5">
      <div className="text-xs font-semibold text-[#182b2a] flex items-center gap-1.5">
        {purpose === 'kyc' ? (
          <ShieldCheck className="w-3.5 h-3.5 text-[#183f36]" />
        ) : (
          <ImageIcon className="w-3.5 h-3.5 text-[#183f36]" />
        )}
        <span>{title}</span>
      </div>

      <label
        htmlFor={inputId}
        className={`flex items-center justify-between gap-3 rounded-xl border border-dashed px-3.5 py-2.5 text-xs transition cursor-pointer ${
          busy
            ? 'border-[#183f36]/40 bg-[#f5f4ec] opacity-80'
            : error
              ? 'border-[#d6a496] bg-[#fdf4f1] hover:bg-[#faf0ec]'
              : success
                ? 'border-[#96b89e] bg-[#eef5ea] hover:bg-[#e5efe0]'
                : 'border-[#cbd3c1] bg-white hover:border-[#183f36] hover:bg-[#faf9f5]'
        }`}
      >
        <input
          id={inputId}
          type="file"
          disabled={busy}
          accept={accept}
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) void upload(file);
            event.currentTarget.value = '';
          }}
          className="sr-only"
        />

        <div className="flex items-center gap-2.5 min-w-0">
          {busy ? (
            <Loader2 className="w-4 h-4 animate-spin text-[#183f36] shrink-0" />
          ) : success ? (
            <CheckCircle2 className="w-4 h-4 text-[#183f36] shrink-0" />
          ) : error ? (
            <XCircle className="w-4 h-4 text-[#a24a35] shrink-0" />
          ) : purpose === 'kyc' ? (
            <FileText className="w-4 h-4 text-[#687761] shrink-0" />
          ) : (
            <UploadCloud className="w-4 h-4 text-[#687761] shrink-0" />
          )}

          <div className="min-w-0">
            <div className="font-semibold text-[#182b2a] truncate">
              {busy
                ? `Uploading ${fileName}…`
                : fileName && success
                  ? fileName
                  : 'Choose file to upload'}
            </div>
            <div className="text-[11px] text-[#687761]">
              {purpose === 'kyc' ? 'PDF, JPG, PNG, WebP · up to 10 MB' : 'JPG, PNG, WebP · up to 10 MB'}
            </div>
          </div>
        </div>

        <span className="shrink-0 rounded-lg bg-[#183f36] px-2.5 py-1 text-[11px] font-semibold text-white">
          {success ? 'Replace' : 'Browse'}
        </span>
      </label>

      {success && (
        <div role="status" className="flex items-center justify-between gap-2 text-[11px] font-medium text-[#183f36]">
          <span>
            {purpose === 'kyc'
              ? 'Saved privately. Only you and authorized reviewers can open it.'
              : 'Uploaded successfully.'}
          </span>
          {onCleared && (
            <button
              type="button"
              onClick={() => {
                setSuccess(false);
                setFileName('');
                onCleared();
              }}
              className="text-[#a24a35] hover:underline font-semibold cursor-pointer"
            >
              Remove
            </button>
          )}
        </div>
      )}

      {error && (
        <p role="alert" className="text-[11px] font-semibold text-[#a24a35]">
          {error}
        </p>
      )}
    </div>
  );
}
