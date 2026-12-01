import React, { useRef, useState } from 'react';
import { ImagePlus, Loader2, Trash2, Upload } from 'lucide-react';
import { uploadKtpPhoto } from '../lib/photoUtils';

interface PhotoAttachmentFieldProps {
  value: string;
  onChange: (url: string) => void;
  folder: 'notices' | 'group_news' | 'hruaitute' | 'nun_tuihalte_tan';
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
      <label className="block text-sm font-semibold text-[#24140D]">{label}</label>

      <div className="flex flex-col sm:flex-row gap-2.5">
        <input
          type="url"
          value={value.startsWith('data:') ? '' : value}
          onChange={(e) => {
            setUploadNote('');
            onChange(e.target.value);
          }}
          placeholder={value.startsWith('data:') ? 'Attached image ready (or paste URL to replace)' : 'Paste image URL or upload a photo'}
          className="flex-1 rounded-xl border border-[#E6DDD3] bg-[#FAF7F4] px-3.5 py-2.5 text-sm text-[#24140D] placeholder:text-[#9A8578] focus:outline-none focus:ring-2 focus:ring-[#4A2C1D]/30 min-h-[44px]"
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
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#4A2C1D] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#3B2216] transition-colors whitespace-nowrap shrink-0 min-h-[44px] disabled:opacity-60"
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
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#E6DDD3] bg-white px-3.5 py-2.5 text-sm font-medium text-[#8B2E2E] hover:bg-red-50 transition-colors min-h-[44px] shrink-0"
            aria-label="Remove attached photo"
          >
            <Trash2 className="w-4 h-4" />
            <span>Remove</span>
          </button>
        )}
      </div>

      {uploadNote && <p className="text-xs text-[#4A2C1D]">{uploadNote}</p>}
      {error && <p className="text-xs text-[#8B2E2E]">{error}</p>}

      {value ? (
        <div className="relative rounded-xl overflow-hidden border border-[#E6DDD3] bg-[#F3EDE6] max-h-56 flex items-center justify-center">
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
          className="w-full rounded-xl border border-dashed border-[#D6C8BA] bg-[#FAF7F4] py-5 px-4 flex flex-col items-center justify-center gap-1.5 text-[#6E584B] hover:bg-[#F3EDE6] transition-colors"
        >
          <ImagePlus className="w-5 h-5 text-[#7A4E33]" />
          <span className="text-xs font-medium">Tap to choose a photo from your device</span>
        </button>
      )}
    </div>
  );
};
