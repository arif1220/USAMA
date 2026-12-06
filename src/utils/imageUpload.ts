/**
 * Client-side canvas image compression for Admin vehicle image uploads.
 * Resizes and encodes uploaded photos to a lightweight JPEG Data URL (<180KB)
 * so they store cleanly inside Firestore documents without hitting document size limits.
 */
export async function compressVehicleImageFile(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please choose a valid image file (JPG, PNG, or WebP).');
  }

  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Could not read selected file.'));
      }
    };
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('Invalid image format.'));
    image.src = dataUrl;
  });

  const maxWidth = 760;
  const maxHeight = 570;
  const scale = Math.min(1, maxWidth / img.width, maxHeight / img.height);
  const targetWidth = Math.max(1, Math.round(img.width * scale));
  const targetHeight = Math.max(1, Math.round(img.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = targetWidth;
  canvas.height = targetHeight;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Image processing canvas is unavailable.');
  }

  ctx.fillStyle = '#09090B';
  ctx.fillRect(0, 0, targetWidth, targetHeight);
  ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

  let quality = 0.78;
  let output = canvas.toDataURL('image/jpeg', quality);
  while (output.length > 220000 && quality > 0.35) {
    quality -= 0.1;
    output = canvas.toDataURL('image/jpeg', quality);
  }

  if (output.length > 245000) {
    throw new Error('Image is still too large after compression. Please use a smaller photo.');
  }

  return output;
}
