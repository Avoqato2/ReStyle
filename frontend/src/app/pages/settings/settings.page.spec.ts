import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { SettingsPage } from './settings.page';
import { AuthService } from '../../supabase/services/auth/auth.service';
import { ProfileService } from '../../supabase/services/profile.service';

describe('SettingsPage', () => {
  let fixture: ComponentFixture<SettingsPage>;
  let component: SettingsPage;
  let hasPassword: ReturnType<typeof signal<boolean>>;
  let authService: { hasPassword: typeof hasPassword; signOut: ReturnType<typeof vi.fn> };
  let profileService: { deleteAccount: ReturnType<typeof vi.fn> };

  function render(): void {
    fixture = TestBed.createComponent(SettingsPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  }

  const text = () => (fixture.nativeElement as HTMLElement).textContent ?? '';

  beforeEach(async () => {
    hasPassword = signal(true);
    authService = { hasPassword, signOut: vi.fn().mockResolvedValue(undefined) };
    profileService = { deleteAccount: vi.fn().mockResolvedValue(undefined) };

    await TestBed.configureTestingModule({
      imports: [SettingsPage],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: authService },
        { provide: ProfileService, useValue: profileService },
      ],
    }).compileComponents();
  });

  it('should create', () => {
    render();
    expect(component).toBeTruthy();
  });

  describe('Passwort ändern', () => {
    it('is shown for users with a password', () => {
      render();
      expect(text()).toContain('Passwort ändern');
    });

    it('is hidden for Google-only users', () => {
      hasPassword.set(false);
      render();
      expect(text()).not.toContain('Passwort ändern');
    });
  });

  describe('logOut', () => {
    it('signs out via AuthService', async () => {
      render();
      await component.logOut();
      expect(authService.signOut).toHaveBeenCalledTimes(1);
    });
  });

  describe('Konto löschen', () => {
    it('opens the confirmation dialog', () => {
      render();
      const deleteLink = Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('ion-text')).find(
        (el) => el.textContent?.trim() === 'Konto löschen',
      ) as HTMLElement;

      deleteLink.click();

      expect(component.deleteOpen()).toBe(true);
    });

    it('deletes the account, closes the dialog and signs out', async () => {
      render();
      component.deleteOpen.set(true);

      await component.deleteUser();

      expect(profileService.deleteAccount).toHaveBeenCalledTimes(1);
      expect(authService.signOut).toHaveBeenCalledTimes(1);
      expect(component.deleteOpen()).toBe(false);
      expect(component.deleting()).toBe(false);
      expect(component.deleteError()).toBe('');
    });

    it('signs out only after the account was deleted', async () => {
      const calls: string[] = [];
      profileService.deleteAccount.mockImplementation(async () => calls.push('delete'));
      authService.signOut.mockImplementation(async () => calls.push('signOut'));
      render();

      await component.deleteUser();

      expect(calls).toEqual(['delete', 'signOut']);
    });

    it('sets deleting while the request is running', async () => {
      let finish!: () => void;
      profileService.deleteAccount.mockReturnValue(new Promise<void>((resolve) => (finish = resolve)));
      render();

      const running = component.deleteUser();
      expect(component.deleting()).toBe(true);

      finish();
      await running;
      expect(component.deleting()).toBe(false);
    });

    it('shows an error, keeps the dialog open and does not sign out when deletion fails', async () => {
      profileService.deleteAccount.mockRejectedValue(new Error('rpc failed'));
      render();
      component.deleteOpen.set(true);

      await component.deleteUser();

      expect(component.deleteError()).toBe('Konto konnte nicht gelöscht werden.');
      expect(component.deleteOpen()).toBe(true);
      expect(component.deleting()).toBe(false);
      expect(authService.signOut).not.toHaveBeenCalled();
    });

    it('clears a previous error on retry', async () => {
      profileService.deleteAccount.mockRejectedValueOnce(new Error('rpc failed'));
      render();

      await component.deleteUser();
      await component.deleteUser();

      expect(component.deleteError()).toBe('');
    });
  });
});
