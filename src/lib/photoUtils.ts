import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { storage } from './firebase';

let storageUnavailable = false;

async function decodeImageSource(file: File): Promise<{
  source: CanvasImageSource;
  width: number;
  height: number;
  cleanup: () => void;
}> {
  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(file);
      return {
        source: bitmap,
        width: bitmap.width,
        height: bitmap.height,
        cleanup: () => bitmap.close(),
      };
    } catch {
      // Fallback to object URL Image decoding
    }
  }

  const objectUrl = URL.createObjectURL(file);
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      resolve({
        source: img,
        width: img.naturalWidth || img.width,
        height: img.naturalHeight || img.height,
        cleanup: () => URL.revokeObjectURL(objectUrl),
      });
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Could not decode image file.'));
    };
    img.src = objectUrl;
  });
}

function drawResizedCanvas(
  source: CanvasImageSource,
  srcWidth: number,
  srcHeight: number,
  maxDimension: number
): HTMLCanvasElement {
  let width = srcWidth;
  let height = srcHeight;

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
  ctx.drawImage(source, 0, 0, width, height);
  return canvas;
}

function canvasToBlobFast(canvas: HTMLCanvasElement, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (result) => {
        if (result) resolve(result);
        else reject(new Error('Failed to encode image blob.'));
      },
      'image/jpeg',
      quality
    );
  });
}

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = window.setTimeout(() => reject(new Error('Upload timed out')), ms);
    promise.then(
      (val) => {
        window.clearTimeout(timer);
        resolve(val);
      },
      (err) => {
        window.clearTimeout(timer);
        reject(err);
      }
    );
  });
}

export interface UploadedPhotoResult {
  url: string;
  viaStorage: boolean;
}

/**
 * Compresses the photo quickly (single native decode via createImageBitmap / objectURL),
 * tries Firebase Storage with a 2.5s timeout if available, and otherwise immediately
 * returns an optimized JPEG data URL sized safely within Firestore document limits.
 */
export async function uploadKtpPhoto(
  file: File,
  folder: 'notices' | 'group_news' | 'hruaitute' | 'nun_tuihalte_tan' | 'missionaries'
): Promise<UploadedPhotoResult> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please choose a valid image file (JPG, PNG, or WebP).');
  }

  const decoded = await decodeImageSource(file);
  try {
    let maxDim = 1280;
    let quality = 0.84;
    let canvas = drawResizedCanvas(decoded.source, decoded.width, decoded.height, maxDim);

    if (!storageUnavailable) {
      try {
        const blob = await canvasToBlobFast(canvas, 0.88);
        const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
        const objectRef = ref(storage, `${folder}/${Date.now()}_${safeName}`);
        await withTimeout(
          uploadBytes(objectRef, blob, { contentType: 'image/jpeg' }),
          2500
        );
        const downloadUrl = await withTimeout(getDownloadURL(objectRef), 2000);
        return { url: downloadUrl, viaStorage: true };
      } catch {
        storageUnavailable = true;
      }
    }

    let dataUrl = canvas.toDataURL('image/jpeg', quality);
    while (dataUrl.length > 580_000 && maxDim >= 640) {
      maxDim = Math.round(maxDim * 0.78);
      quality = Math.max(0.7, quality - 0.07);
      canvas = drawResizedCanvas(decoded.source, decoded.width, decoded.height, maxDim);
      dataUrl = canvas.toDataURL('image/jpeg', quality);
    }
    return { url: dataUrl, viaStorage: false };
  } finally {
    decoded.cleanup();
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
