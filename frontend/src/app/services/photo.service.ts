import { Injectable } from '@angular/core';
import { Camera, MediaResult } from '@capacitor/camera';
import { Capacitor } from '@capacitor/core';
import { removeBackground } from '@imgly/background-removal';

const AVATAR_MAX_SIZE = 512;
const GARMENT_MAX_SIZE = 1024;
const GARMENT_PADDING = 0.04;
const ALPHA_THRESHOLD = 10; // fast transparente Rand-Pixel von removeBackground ignorieren

type Bounds = { x: number; y: number; width: number; height: number };

// Kleinstes Rechteck um alle sichtbaren Pixel, null wenn alles transparent ist.
export function findOpaqueBounds(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  threshold = ALPHA_THRESHOLD,
): Bounds | null {
  let minX = width;
  let minY = height;
  let maxX = -1;
  let maxY = -1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (data[(y * width + x) * 4 + 3] > threshold) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  return maxX < 0 ? null : { x: minX, y: minY, width: maxX - minX + 1, height: maxY - minY + 1 };
}

@Injectable({ providedIn: 'root' })
export class PhotoService {
  // Kamera → Hintergrund weg → zuschneiden und einheitlich skalieren → WebP-Blob
  async captureGarmentImage(): Promise<Blob> {
    const photo = await this.takePhoto();
    const png = await this.removeImageBackground(this.toWebPath(photo));
    return this.normalizeGarment(png);
  }

  async captureAvatar(): Promise<Blob> {
    const photo = await this.takePhoto();
    const response = await fetch(this.toWebPath(photo));
    return this.convertBlobToWebp(await response.blob(), 0.8, AVATAR_MAX_SIZE);
  }

  takePhoto(): Promise<MediaResult> {
    return Camera.takePhoto({ quality: 85 });
  }

  removeImageBackground(source: string): Promise<Blob> {
    return removeBackground(source);
  }

  // Android liefert teils nur uri (file:// bzw. content://), die WebView braucht eine ladbare URL.
  private toWebPath(photo: MediaResult): string {
    const path = photo.webPath ?? (photo.uri ? Capacitor.convertFileSrc(photo.uri) : undefined);
    if (!path) {
      throw new Error('Kein Foto erhalten');
    }
    return path;
  }

  // Transparenten Rand abschneiden und auf einheitliche Größe mit gleichem Rand bringen.
  private async normalizeGarment(blob: Blob, quality = 0.6): Promise<Blob> {
    const bitmap = await createImageBitmap(blob);
    const source = new OffscreenCanvas(bitmap.width, bitmap.height);
    const sourceCtx = source.getContext('2d');
    if (!sourceCtx) throw new Error('Could not get canvas context');
    sourceCtx.drawImage(bitmap, 0, 0);
    bitmap.close();

    const { data } = sourceCtx.getImageData(0, 0, source.width, source.height);
    const bounds = findOpaqueBounds(data, source.width, source.height) ?? {
      x: 0,
      y: 0,
      width: source.width,
      height: source.height,
    };

    const padding = Math.round(GARMENT_MAX_SIZE * GARMENT_PADDING);
    const scale = (GARMENT_MAX_SIZE - 2 * padding) / Math.max(bounds.width, bounds.height);
    const contentWidth = Math.round(bounds.width * scale);
    const contentHeight = Math.round(bounds.height * scale);

    const target = new OffscreenCanvas(contentWidth + 2 * padding, contentHeight + 2 * padding);
    const ctx = target.getContext('2d');
    if (!ctx) throw new Error('Could not get canvas context');
    ctx.drawImage(
      source,
      bounds.x,
      bounds.y,
      bounds.width,
      bounds.height,
      padding,
      padding,
      contentWidth,
      contentHeight,
    );
    return target.convertToBlob({ type: 'image/webp', quality });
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
}
