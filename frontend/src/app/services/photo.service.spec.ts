import { TestBed } from '@angular/core/testing';
import { Camera } from '@capacitor/camera';
import { removeBackground } from '@imgly/background-removal';
import { describe, beforeEach, it, expect, vi } from 'vitest';
import { PhotoService, findOpaqueBounds } from './photo.service';

vi.mock('@capacitor/camera', () => ({ Camera: { takePhoto: vi.fn() } }));
vi.mock('@imgly/background-removal', () => ({ removeBackground: vi.fn() }));
vi.mock('@capacitor/core', () => ({
  Capacitor: { convertFileSrc: (uri: string) => `converted:${uri}` },
}));

// RGBA-Puffer, in dem nur die angegebenen Pixel den Alpha-Wert alpha haben.
function pixels(width: number, height: number, opaque: [number, number][], alpha = 255): Uint8ClampedArray {
  const data = new Uint8ClampedArray(width * height * 4);
  for (const [x, y] of opaque) {
    data[(y * width + x) * 4 + 3] = alpha;
  }
  return data;
}

describe('PhotoService', () => {
  let service: PhotoService;

  beforeEach(() => {
    vi.clearAllMocks();
    // Abbruch nach removeBackground: WebP-Konvertierung ist in jsdom nicht verfügbar
    vi.mocked(removeBackground).mockRejectedValue(new Error('stop'));
    TestBed.configureTestingModule({});
    service = TestBed.inject(PhotoService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('uses converted uri when webPath is missing (Android)', async () => {
    vi.mocked(Camera.takePhoto).mockResolvedValue({
      uri: '/data/user/0/com.restyle.app/cache/PIC.jpg',
    } as never);

    await expect(service.captureGarmentImage()).rejects.toThrow('stop');
    expect(removeBackground).toHaveBeenCalledWith('converted:/data/user/0/com.restyle.app/cache/PIC.jpg');
  });

  it('throws when neither webPath nor uri is returned', async () => {
    vi.mocked(Camera.takePhoto).mockResolvedValue({} as never);

    await expect(service.captureGarmentImage()).rejects.toThrow('Kein Foto erhalten');
    expect(removeBackground).not.toHaveBeenCalled();
  });
});

describe('findOpaqueBounds', () => {
  it('liefert null, wenn alles transparent ist', () => {
    expect(findOpaqueBounds(pixels(4, 4, []), 4, 4)).toBeNull();
  });

  it('findet einen einzelnen Pixel', () => {
    expect(findOpaqueBounds(pixels(5, 5, [[2, 3]]), 5, 5)).toEqual({ x: 2, y: 3, width: 1, height: 1 });
  });

  it('umschließt alle sichtbaren Pixel', () => {
    const data = pixels(10, 8, [
      [3, 1],
      [6, 2],
      [4, 5],
    ]);

    expect(findOpaqueBounds(data, 10, 8)).toEqual({ x: 3, y: 1, width: 4, height: 5 });
  });

  it('erkennt Pixel an den Bildrändern', () => {
    const data = pixels(4, 3, [
      [0, 0],
      [3, 2],
    ]);

    expect(findOpaqueBounds(data, 4, 3)).toEqual({ x: 0, y: 0, width: 4, height: 3 });
  });

  it('ignoriert fast transparente Pixel unter dem Schwellwert', () => {
    expect(findOpaqueBounds(pixels(4, 4, [[1, 1]], 10), 4, 4)).toBeNull();
    expect(findOpaqueBounds(pixels(4, 4, [[1, 1]], 11), 4, 4)).toEqual({ x: 1, y: 1, width: 1, height: 1 });
  });

  it('nutzt einen eigenen Schwellwert', () => {
    expect(findOpaqueBounds(pixels(4, 4, [[1, 1]], 100), 4, 4, 150)).toBeNull();
  });
});
