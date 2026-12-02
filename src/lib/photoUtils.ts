import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { storage } from './firebase';

function loadImageElement(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('Could not decode image file.'));
      img.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error('Could not read image file.'));
    reader.readAsDataURL(file);
  });
}

async function compressImageToBlob(
  file: File,
  maxDimension: number,
  quality: number
): Promise<{ blob: Blob; dataUrl: string }> {
  const img = await loadImageElement(file);
  let width = img.naturalWidth || img.width;
  let height = img.naturalHeight || img.height;

  if (width > maxDimension || height > maxDimension) {
    if (width >= height) {
      height = Math.round((height * maxDimension) / width);
      width = maxDimension;
    } else {
      width = Math.round((width * maxDimension) / height);
      height = maxDimension;
    }
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas rendering context unavailable.');
  }
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, width, height);

  const dataUrl = canvas.toDataURL('image/jpeg', quality);
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (result) => {
        if (result) resolve(result);
        else reject(new Error('Failed to encode image blob.'));
      },
      'image/jpeg',
      quality
    );
  });

  return { blob, dataUrl };
}

export interface UploadedPhotoResult {
  url: string;
  viaStorage: boolean;
}

/**
 * Uploads a photo to Firebase Storage at high clarity (up to 2048px, 92% JPEG).
 * If Firebase Storage is unavailable or blocked by bucket rules/CORS, falls back
 * gracefully to an embedded high-clarity JPEG data URL sized safely for Firestore (< 450KB).
 */
export async function uploadKtpPhoto(
  file: File,
  folder: 'notices' | 'group_news' | 'hruaitute' | 'nun_tuihalte_tan' | 'missionaries'
): Promise<UploadedPhotoResult> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please choose a valid image file (JPG, PNG, or WebP).');
  }

  try {
    const { blob } = await compressImageToBlob(file, 2048, 0.92);
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
    const objectRef = ref(storage, `${folder}/${Date.now()}_${safeName}`);
    await uploadBytes(objectRef, blob, { contentType: 'image/jpeg' });
    const downloadUrl = await getDownloadURL(objectRef);
    return { url: downloadUrl, viaStorage: true };
  } catch {
    // Fallback to high-clarity embedded data URL sized under Firestore's 1MB document limit
    let quality = 0.86;
    let maxDim = 1440;
    let result = await compressImageToBlob(file, maxDim, quality);
    while (result.dataUrl.length > 650_000 && maxDim >= 720) {
      maxDim = Math.round(maxDim * 0.78);
      quality = Math.max(0.72, quality - 0.06);
      result = await compressImageToBlob(file, maxDim, quality);
    }
    return { url: result.dataUrl, viaStorage: false };
  }
}

export async function downloadPhotoHighClarity(
  photoUrl: string,
  suggestedTitle: string
): Promise<void> {
  const slug = suggestedTitle
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 48) || 'ktp-photo';

  const triggerAnchor = (href: string, filename: string) => {
    const a = document.createElement('a');
    a.href = href;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  if (photoUrl.startsWith('data:')) {
    const ext = photoUrl.includes('image/png') ? 'png' : photoUrl.includes('image/webp') ? 'webp' : 'jpg';
    triggerAnchor(photoUrl, `republic-veng-ktp-${slug}.${ext}`);
    return;
  }

  try {
    const response = await fetch(photoUrl, { mode: 'cors' });
    if (!response.ok) throw new Error('Fetch failed');
    const blob = await response.blob();
    const ext = blob.type.includes('png') ? 'png' : blob.type.includes('webp') ? 'webp' : 'jpg';
    const objectUrl = URL.createObjectURL(blob);
    triggerAnchor(objectUrl, `republic-veng-ktp-${slug}.${ext}`);
    setTimeout(() => URL.revokeObjectURL(objectUrl), 4000);
  } catch {
    // Fallback via CORS-enabled canvas or direct download attribute
    try {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error('Image CORS load failed'));
        img.src = photoUrl;
      });
      const canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(img, 0, 0);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.96);
        triggerAnchor(dataUrl, `republic-veng-ktp-${slug}.jpg`);
        return;
      }
    } catch {
      triggerAnchor(photoUrl, `republic-veng-ktp-${slug}.jpg`);
    }
  }
}
