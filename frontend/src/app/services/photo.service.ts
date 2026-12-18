import { Injectable } from '@angular/core';
import { Camera } from '@capacitor/camera';
import { Capacitor } from '@capacitor/core';
import { removeBackground } from '@imgly/background-removal';

const AVATAR_MAX_SIZE = 512;

@Injectable({ providedIn: 'root' })
export class PhotoService {
  // Kamera → Hintergrund weg → WebP-Blob
  async captureGarmentImage(): Promise<Blob> {
    const photo = await Camera.takePhoto({ quality: 85 });
    // Android liefert nur uri (Dateipfad), kein webPath → für WebView umwandeln
    const source = photo.webPath ?? (photo.uri ? Capacitor.convertFileSrc(photo.uri) : undefined);
    if (!source) throw new Error('Kein Foto erhalten');
    const png = await removeBackground(source);
    return this.convertBlobToWebp(png);
  }

  private async convertBlobToWebp(blob: Blob, quality = 0.6, maxSize?: number): Promise<Blob> {
    const bitmap = await createImageBitmap(blob);
    const scale = maxSize ? Math.min(1, maxSize / Math.max(bitmap.width, bitmap.height)) : 1;
    const width = Math.round(bitmap.width * scale);
    const height = Math.round(bitmap.height * scale);

    const canvas = new OffscreenCanvas(width, height);
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Could not get canvas context');
    ctx.drawImage(bitmap, 0, 0, width, height);
    bitmap.close();
    return canvas.convertToBlob({ type: 'image/webp', quality });
  }

  async captureAvatar(): Promise<Blob> {
    const photo = await Camera.takePhoto({ quality: 85 });
    if (!photo.webPath) {
      throw new Error('Kein Foto erhalten');
    }
    const response = await fetch(photo.webPath);
    return this.convertBlobToWebp(await response.blob(), 0.8, AVATAR_MAX_SIZE);
  }
}
