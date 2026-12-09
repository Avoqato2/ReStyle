import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import type { ImageCroppedEvent } from 'ngx-image-cropper';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ProfilePage } from './profile.page';
import { AuthService } from '../../supabase/services/auth/auth.service';
import { ProfileService } from '../../supabase/services/profile.service';
import { PhotoService } from '../../services/photo.service';

vi.mock('ngx-image-cropper', async () => {
  const { Component, EventEmitter } = await import('@angular/core');

  class ImageCropperStub {
    imageCropped = new EventEmitter<unknown>();
  }

  Component({
    selector: 'image-cropper',
    template: '',
    inputs: ['imageFile', 'maintainAspectRatio', 'aspectRatio', 'roundCropper', 'resizeToWidth', 'format', 'output'],
    outputs: ['imageCropped'],
  })(ImageCropperStub);

  return { ImageCropperComponent: ImageCropperStub };
});

describe('ProfilePage', () => {
  let fixture: ComponentFixture<ProfilePage>;
  let component: ProfilePage;

  let profileService: {
    avatarUrl: ReturnType<typeof signal<string | null>>;
    loadAvatar: ReturnType<typeof vi.fn>;
    getOwn: ReturnType<typeof vi.fn>;
    update: ReturnType<typeof vi.fn>;
    uploadAvatar: ReturnType<typeof vi.fn>;
    removeAvatar: ReturnType<typeof vi.fn>;
  };
  let photoService: { captureAvatar: ReturnType<typeof vi.fn> };
  let user: ReturnType<typeof signal<{ id: string; email: string } | null>>;

  // Fake-Event für das versteckte <input type="file">
  function fileEvent(file?: File): { event: Event; input: { files: File[]; value: string } } {
    const input = { files: file ? [file] : [], value: 'C:\\fakepath\\avatar.png' };
    return { event: { target: input } as unknown as Event, input };
  }

  async function render(): Promise<void> {
    fixture = TestBed.createComponent(ProfilePage);
    component = fixture.componentInstance;
    fixture.detectChanges(); // ruft ngOnInit auf
    await fixture.whenStable();
  }

  beforeEach(async () => {
    user = signal({ id: 'user-1', email: 'anna@example.com' });
    profileService = {
      avatarUrl: signal<string | null>(null),
      loadAvatar: vi.fn().mockResolvedValue(undefined),
      getOwn: vi.fn().mockResolvedValue({ id: 'user-1', display_name: 'Anna', avatar_path: null }),
      update: vi.fn().mockResolvedValue({}),
      uploadAvatar: vi.fn().mockResolvedValue({}),
      removeAvatar: vi.fn().mockResolvedValue({}),
    };
    photoService = {
      captureAvatar: vi.fn().mockResolvedValue(new Blob(['img'], { type: 'image/webp' })),
    };

    await TestBed.configureTestingModule({
      imports: [ProfilePage],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: { user } },
        { provide: ProfileService, useValue: profileService },
        { provide: PhotoService, useValue: photoService },
      ],
    }).compileComponents();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('should create', async () => {
    await render();
    expect(component).toBeTruthy();
  });

  describe('initialisation', () => {
    it('loads avatar and display name', async () => {
      await render();

      expect(profileService.loadAvatar).toHaveBeenCalled();
      expect(component.displayName()).toBe('Anna');
    });

    it('uses an empty name when display_name is null', async () => {
      profileService.getOwn.mockResolvedValue({ id: 'user-1', display_name: null, avatar_path: null });
      await render();

      expect(component.displayName()).toBe('');
    });

    it('shows a message when the profile cannot be loaded', async () => {
      profileService.getOwn.mockRejectedValue(new Error('offline'));
      await render();

      expect(component.toastVisible()).toBe(true);
      expect(component.toastMessage()).toBe('Profil konnte nicht geladen werden.');
    });

    it('shows the email of the logged-in user', async () => {
      await render();

      expect(component.userEmail()).toBe('anna@example.com');
      expect((fixture.nativeElement as HTMLElement).textContent).toContain('anna@example.com');
    });

    it('uses the shared avatar signal from ProfileService', async () => {
      await render();
      profileService.avatarUrl.set('https://example.test/avatar.webp');

      expect(component.avatarUrl()).toBe('https://example.test/avatar.webp');
    });
  });

  describe('display name', () => {
    beforeEach(async () => {
      await render();
      vi.useFakeTimers();
    });

    it('saves the trimmed name 500 ms after the last input', async () => {
      component.onDisplayNameChange('  Ben ');
      await vi.advanceTimersByTimeAsync(499);
      expect(profileService.update).not.toHaveBeenCalled();

      await vi.advanceTimersByTimeAsync(1);
      expect(profileService.update).toHaveBeenCalledWith({ display_name: 'Ben' });
    });

    it('saves only the last value when typing quickly', async () => {
      component.onDisplayNameChange('B');
      await vi.advanceTimersByTimeAsync(200);
      component.onDisplayNameChange('Be');
      await vi.advanceTimersByTimeAsync(200);
      component.onDisplayNameChange('Ben');
      await vi.advanceTimersByTimeAsync(500);

      expect(profileService.update).toHaveBeenCalledTimes(1);
      expect(profileService.update).toHaveBeenCalledWith({ display_name: 'Ben' });
    });

    it('does not save an empty name', async () => {
      component.onDisplayNameChange('   ');
      await vi.advanceTimersByTimeAsync(500);

      expect(profileService.update).not.toHaveBeenCalled();
    });

    it('shows a message when saving fails', async () => {
      profileService.update.mockRejectedValue(new Error('rls'));

      component.onDisplayNameChange('Ben');
      await vi.advanceTimersByTimeAsync(500);

      expect(component.toastMessage()).toBe('Benutzername konnte nicht gespeichert werden.');
      expect(component.toastVisible()).toBe(true);
    });

    it('hides a previous error after a successful save', async () => {
      component.showMessage('alt');

      component.onDisplayNameChange('Ben');
      await vi.advanceTimersByTimeAsync(500);

      expect(component.toastVisible()).toBe(false);
    });
  });

  describe('avatar source', () => {
    beforeEach(async () => {
      await render();
    });

    it('opens the crop step for a selected file and resets the input', async () => {
      const file = new File(['img'], 'me.png', { type: 'image/png' });
      const { event, input } = fileEvent(file);

      await component.onAvatarSelected(event);

      expect(component.cropSource()).toBe(file);
      expect(input.value).toBe('');
    });

    it('does nothing when no file was selected', async () => {
      const { event } = fileEvent();

      await component.onAvatarSelected(event);

      expect(component.cropSource()).toBeNull();
    });

    it('opens the crop step for a camera photo with the blob type', async () => {
      await component.takeAvatar();

      const source = component.cropSource();
      expect(source).toBeInstanceOf(File);
      expect(source?.type).toBe('image/webp');
    });

    it('stays in the source step when the camera is cancelled', async () => {
      photoService.captureAvatar.mockRejectedValue(new Error('User cancelled photos app'));

      await component.takeAvatar();

      expect(component.cropSource()).toBeNull();
      expect(component.toastVisible()).toBe(false);
    });
  });

  describe('crop', () => {
    const cropped = new Blob(['cropped'], { type: 'image/webp' });

    beforeEach(async () => {
      await render();
      component.editOpen.set(true);
      component.cropSource.set(new File(['img'], 'me.png', { type: 'image/png' }));
    });

    it('uploads the cropped image and closes the dialog', async () => {
      component.onImageCropped({ blob: cropped } as ImageCroppedEvent);

      await component.confirmCrop();

      expect(profileService.uploadAvatar).toHaveBeenCalledWith(cropped);
      expect(component.editOpen()).toBe(false);
      expect(component.cropSource()).toBeNull();
      expect(component.avatarUploading()).toBe(false);
    });

    it('does not upload before the cropper produced an image', async () => {
      await component.confirmCrop();

      expect(profileService.uploadAvatar).not.toHaveBeenCalled();
      expect(component.editOpen()).toBe(true);
    });

    it('sets avatarUploading while the upload is running', async () => {
      let finish!: () => void;
      profileService.uploadAvatar.mockReturnValue(new Promise<void>((resolve) => (finish = resolve)));
      component.onImageCropped({ blob: cropped } as ImageCroppedEvent);

      const running = component.confirmCrop();
      expect(component.avatarUploading()).toBe(true);

      finish();
      await running;
      expect(component.avatarUploading()).toBe(false);
    });

    it('shows a message when the upload fails', async () => {
      profileService.uploadAvatar.mockRejectedValue(new Error('too large'));
      component.onImageCropped({ blob: cropped } as ImageCroppedEvent);

      await component.confirmCrop();

      expect(component.toastMessage()).toBe('Profilbild konnte nicht gespeichert werden.');
    });

    it('cancelCrop returns to the source step without uploading', async () => {
      component.onImageCropped({ blob: cropped } as ImageCroppedEvent);

      component.cancelCrop();
      await component.confirmCrop();

      expect(component.cropSource()).toBeNull();
      expect(profileService.uploadAvatar).not.toHaveBeenCalled();
    });

    it('closeEdit closes the dialog and discards the crop', () => {
      component.closeEdit();

      expect(component.editOpen()).toBe(false);
      expect(component.cropSource()).toBeNull();
    });
  });

  describe('deleteAvatar', () => {
    beforeEach(async () => {
      await render();
      component.editOpen.set(true);
    });

    it('removes the avatar and closes the dialog', async () => {
      await component.deleteAvatar();

      expect(profileService.removeAvatar).toHaveBeenCalled();
      expect(component.editOpen()).toBe(false);
      expect(component.avatarUploading()).toBe(false);
    });

    it('keeps the dialog open and shows a message on failure', async () => {
      profileService.removeAvatar.mockRejectedValue(new Error('storage'));

      await component.deleteAvatar();

      expect(component.editOpen()).toBe(true);
      expect(component.toastMessage()).toBe('Profilbild konnte nicht entfernt werden.');
      expect(component.avatarUploading()).toBe(false);
    });
  });
});
