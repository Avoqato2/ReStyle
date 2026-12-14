import { TestBed } from '@angular/core/testing';
import { Camera } from '@capacitor/camera';
import { removeBackground } from '@imgly/background-removal';
import { PhotoService } from './photo.service';
import { describe, beforeEach, it, expect, vi } from 'vitest';

vi.mock('@capacitor/camera', () => ({ Camera: { takePhoto: vi.fn() } }));
vi.mock('@imgly/background-removal', () => ({ removeBackground: vi.fn() }));
vi.mock('@capacitor/core', () => ({
  Capacitor: { convertFileSrc: (uri: string) => `converted:${uri}` },
}));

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
