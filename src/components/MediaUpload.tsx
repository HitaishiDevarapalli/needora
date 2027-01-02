'use client';

import { useId, useState } from 'react';
import { uploadMedia, type UploadPurpose } from '@/lib/uploadMedia';
import { usedOnOtherSide } from '@/lib/pictureLook';
import MediaEditor from '@/components/editor/MediaEditor';
import { shapeHint, type PictureShape } from '@/lib/pictureShapes';
import { CheckCircle2, FileText, ImageIcon, Loader2, ShieldCheck, UploadCloud, XCircle } from 'lucide-react';

interface MediaUploadProps {
  purpose?: UploadPurpose;
  onUploaded: (value: { url: string; storageKey: string }) => void;
  onCleared?: () => void;
  label?: string;
  /** The frame this picture is shown in. Documents have none. */
  shape?: PictureShape;
}

export default function MediaUpload({
  purpose = 'image',
  onUploaded,
  onCleared,
  label,
  shape = 'square',
}: MediaUploadProps) {
  const inputId = useId();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [fileName, setFileName] = useState('');
  const [editing, setEditing] = useState<File | null>(null);

  const upload = async (file: File) => {
    setBusy(true);
    setError('');
    setSuccess(false);
    setFileName(file.name);
    try {
      onUploaded(await uploadMedia(file, purpose));
      setSuccess(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to upload file.');
    } finally {
      setBusy(false);
    }
  };

  const choose = async (file: File) => {
    setError('');
    setSuccess(false);
    if (await usedOnOtherSide(file, purpose === 'kyc')) {
      setError(purpose === 'kyc' ? 'You added this same picture as a public photo. Choose your document here, and a photo of your business there.' : 'This is your ID document. It must stay private. Choose a photo of your business instead.');
      return;
    }
    if (purpose === 'kyc') void upload(file);
    else setEditing(file);
  };

  const title = label || (purpose === 'kyc' ? 'Private verification document' : 'Upload image');
  const accept =
    purpose === 'kyc'
      ? 'application/pdf,image/jpeg,image/png,image/webp,.pdf,.jpg,.jpeg,.png,.webp'
      : 'image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp';

  return (
    <div className="space-y-1.5">
      <div className="text-xs font-semibold text-[#0A3B39] flex items-center gap-1.5">
        {purpose === 'kyc' ? (
          <ShieldCheck className="w-3.5 h-3.5 text-[#062B2A]" />
        ) : (
          <ImageIcon className="w-3.5 h-3.5 text-[#062B2A]" />
        )}
        <span>{title}</span>
      </div>

      <label
        htmlFor={inputId}
        className={`flex items-center justify-between gap-3 rounded-xl border border-dashed px-3.5 py-2.5 text-xs transition cursor-pointer focus-within:ring-2 focus-within:ring-[#0B7268]/40 ${
          busy
            ? 'border-[#062B2A]/40 bg-[#F5F8F6] opacity-80'
            : error
              ? 'border-[#DC2626] bg-[#FEF2F2]'
              : success
                ? 'border-[#0B7268] bg-[#E3F1EC]'
                : 'border-[#C1C7D3] bg-white hover:border-[#062B2A] hover:bg-[#F5F8F6]'
        }`}
      >
        <input
          id={inputId}
          type="file"
          disabled={busy}
          accept={accept}
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) void choose(file);
            event.currentTarget.value = '';
          }}
          className="sr-only"
        />

        <div className="flex items-center gap-2.5 min-w-0">
          {busy ? (
            <Loader2 className="w-4 h-4 animate-spin text-[#062B2A] shrink-0" />
          ) : success ? (
            <CheckCircle2 className="w-4 h-4 text-[#062B2A] shrink-0" />
          ) : error ? (
            <XCircle className="w-4 h-4 text-[#DC2626] shrink-0" />
          ) : purpose === 'kyc' ? (
            <FileText className="w-4 h-4 text-[#546C68] shrink-0" />
          ) : (
            <UploadCloud className="w-4 h-4 text-[#546C68] shrink-0" />
          )}

          <div className="min-w-0">
            <div className="font-semibold text-[#0A3B39] truncate">
              {busy
                ? `Uploading ${fileName}…`
                : fileName && success
                  ? fileName
                  : 'Choose file to upload'}
            </div>
            <div className="text-[11px] text-[#546C68]">
              {purpose === 'kyc' ? 'PDF, JPG, PNG, WebP · up to 10 MB' : shapeHint(shape)}
            </div>
          </div>
        </div>

        <span className="shrink-0 rounded-lg bg-[#062B2A] px-2.5 py-1 text-[11px] font-semibold text-white">
          {success ? 'Replace' : 'Browse'}
        </span>
      </label>

      {editing && <MediaEditor file={editing} shape={shape} onDone={({ file }) => { setEditing(null); void upload(file); }} onCancel={() => setEditing(null)} />}

      {success && (
        <div role="status" className="flex items-center justify-between gap-2 text-[11px] font-medium text-[#062B2A]">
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
              className="text-[#2663DC] hover:underline font-semibold cursor-pointer"
            >
              Remove
            </button>
          )}
        </div>
      )}

      {error && (
        <p role="alert" className="text-xs font-semibold text-[#B91C1C]">
          {error}
        </p>
      )}
    </div>
  );
}
