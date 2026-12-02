import React, { useRef, useState } from 'react';
import { ImagePlus, Loader2, Trash2, Upload } from 'lucide-react';
import { uploadKtpPhoto } from '../lib/photoUtils';

interface PhotoAttachmentFieldProps {
  value: string;
  onChange: (url: string) => void;
  folder: 'notices' | 'group_news' | 'hruaitute' | 'nun_tuihalte_tan' | 'missionaries';
  label?: string;
}

export const PhotoAttachmentField: React.FC<PhotoAttachmentFieldProps> = ({
  value,
  onChange,
  folder,
  label = 'Photo Attachment',
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadNote, setUploadNote] = useState('');
  const [error, setError] = useState('');

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    setUploadNote('');
    setUploading(true);
    try {
      const result = await uploadKtpPhoto(file, folder);
      onChange(result.url);
      setUploadNote(
        result.viaStorage
          ? 'High-clarity photo uploaded to cloud storage.'
          : 'High-clarity photo attached and optimized.'
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to upload photo.');
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return (
    <div className="space-y-2.5">
      <label className="block text-sm font-semibold text-ink">{label}</label>

      <div className="flex flex-col sm:flex-row gap-2.5">
        <input
          type="url"
          value={value.startsWith('data:') ? '' : value}
          onChange={(e) => {
            setUploadNote('');
            onChange(e.target.value);
          }}
          placeholder={
            value.startsWith('data:')
              ? 'Attached image ready (or paste URL to replace)'
              : 'Paste image URL or upload a photo'
          }
          className="flex-1 rounded-xl border border-hairline bg-canvas px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted/70 focus:outline-none focus:ring-2 focus:ring-accent/30 min-h-[44px]"
        />

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={(e) => void handleFileChange(e)}
          className="hidden"
        />

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={uploading}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-sm font-semibold text-accent-fg hover:bg-accent-hover transition-colors whitespace-nowrap shrink-0 min-h-[44px] disabled:opacity-60"
        >
          {uploading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Uploading...</span>
            </>
          ) : (
            <>
              <Upload className="w-4 h-4" />
              <span>Upload Photo</span>
            </>
          )}
        </button>

        {value && (
          <button
            type="button"
            onClick={() => {
              onChange('');
              setUploadNote('');
              setError('');
            }}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-hairline bg-surface px-3.5 py-2.5 text-sm font-medium text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors min-h-[44px] shrink-0"
            aria-label="Remove attached photo"
          >
            <Trash2 className="w-4 h-4" />
            <span>Remove</span>
          </button>
        )}
      </div>

      {uploadNote && <p className="text-xs text-accent">{uploadNote}</p>}
      {error && <p className="text-xs text-red-700 dark:text-red-400">{error}</p>}

      {value ? (
        <div className="relative rounded-xl overflow-hidden border border-hairline bg-subtle max-h-56 flex items-center justify-center">
          <img
            src={value}
            alt="Attachment preview"
            referrerPolicy="no-referrer"
            className="w-full max-h-56 object-contain"
          />
        </div>
      ) : (
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="w-full rounded-xl border border-dashed border-hairline bg-canvas py-5 px-4 flex flex-col items-center justify-center gap-1.5 text-ink-muted hover:bg-subtle transition-colors"
        >
          <ImagePlus className="w-5 h-5 text-accent-soft" />
          <span className="text-xs font-medium">Tap to choose a photo from your device</span>
        </button>
      )}
    </div>
  );
};
