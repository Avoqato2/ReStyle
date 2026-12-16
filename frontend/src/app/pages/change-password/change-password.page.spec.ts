import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NgHcaptchaService } from 'ng-hcaptcha';
import { of, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ChangePasswordPage } from './change-password.page';
import { AuthService } from '../../supabase/services/auth/auth.service';

describe('ChangePasswordPage', () => {
  let fixture: ComponentFixture<ChangePasswordPage>;
  let component: ChangePasswordPage;
  let authService: { changePassword: ReturnType<typeof vi.fn> };
  let hcaptchaService: { verify: ReturnType<typeof vi.fn> };

  function fill(oldPassword: string, newPassword: string, confirmNewPassword = newPassword): void {
    component.oldPassword = oldPassword;
    component.newPassword = newPassword;
    component.confirmNewPassword = confirmNewPassword;
  }

  beforeEach(async () => {
    authService = { changePassword: vi.fn().mockResolvedValue({ ok: true, data: undefined }) };
    hcaptchaService = { verify: vi.fn(() => of('captcha-token')) };

    await TestBed.configureTestingModule({
      imports: [ChangePasswordPage],
      providers: [
        { provide: AuthService, useValue: authService },
        { provide: NgHcaptchaService, useValue: hcaptchaService },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ChangePasswordPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  describe('validation', () => {
    it.each([
      ['', 'neu12345'],
      ['alt12345', ''],
    ])('asks to fill all fields (old: "%s", new: "%s")', async (oldPassword, newPassword) => {
      fill(oldPassword, newPassword);

      await component.changePassword();

      expect(component.toastMessage).toBe('Bitte alle Felder ausfüllen.');
      expect(hcaptchaService.verify).not.toHaveBeenCalled();
      expect(authService.changePassword).not.toHaveBeenCalled();
    });

    it('rejects a confirmation that does not match', async () => {
      fill('alt12345', 'neu12345', 'neu54321');

      await component.changePassword();

      expect(component.toastMessage).toBe('Die neuen Passwörter stimmen nicht überein.');
      expect(hcaptchaService.verify).not.toHaveBeenCalled();
      expect(authService.changePassword).not.toHaveBeenCalled();
    });
  });

  describe('captcha', () => {
    it('passes the captcha token to AuthService', async () => {
      fill('alt12345', 'neu12345');

      await component.changePassword();

      expect(authService.changePassword).toHaveBeenCalledWith('alt12345', 'neu12345', 'captcha-token');
    });

    it('shows a message and does not change the password when the captcha fails', async () => {
      hcaptchaService.verify.mockReturnValue(throwError(() => new Error('captcha error')));
      fill('alt12345', 'neu12345');

      await component.changePassword();

      expect(component.toastMessage).toBe('Captcha fehlgeschlagen.');
      expect(authService.changePassword).not.toHaveBeenCalled();
      expect(component.isSending).toBe(false);
    });
  });

  describe('result', () => {
    it('clears the fields and confirms on success', async () => {
      fill('alt12345', 'neu12345');

      await component.changePassword();

      expect(component.toastMessage).toBe('Passwort wurde geändert.');
      expect(component.toastVisible).toBe(true);
      expect(component.oldPassword).toBe('');
      expect(component.newPassword).toBe('');
      expect(component.confirmNewPassword).toBe('');
    });

    it('reports a wrong old password', async () => {
      authService.changePassword.mockResolvedValue({
        ok: false,
        error: { code: 'invalid_credentials', message: 'E-Mail oder Passwort ist falsch.' },
      });
      fill('falsch123', 'neu12345');

      await component.changePassword();

      expect(component.toastMessage).toBe('Altes Passwort ist falsch.');
      expect(component.oldPassword).toBe('falsch123'); // Eingaben bleiben stehen
    });

    it('shows the message of other errors', async () => {
      authService.changePassword.mockResolvedValue({
        ok: false,
        error: { code: 'weak_password', message: 'Das Passwort ist zu schwach.' },
      });
      fill('alt12345', 'kurz', 'kurz');

      await component.changePassword();

      expect(component.toastMessage).toBe('Das Passwort ist zu schwach.');
    });
  });

  describe('isSending', () => {
    it('is true while the request is running and false afterwards', async () => {
      let finish!: (value: unknown) => void;
      authService.changePassword.mockReturnValue(new Promise((resolve) => (finish = resolve)));
      fill('alt12345', 'neu12345');

      const running = component.changePassword();
      await Promise.resolve(); // Captcha-Observable auflösen
      expect(component.isSending).toBe(true);

      finish({ ok: true, data: undefined });
      await running;
      expect(component.isSending).toBe(false);
    });

    it('ignores a second click while sending', async () => {
      let finish!: (value: unknown) => void;
      authService.changePassword.mockReturnValue(new Promise((resolve) => (finish = resolve)));
      fill('alt12345', 'neu12345');

      const first = component.changePassword();
      await component.changePassword();

      finish({ ok: true, data: undefined });
      await first;
      expect(authService.changePassword).toHaveBeenCalledTimes(1);
    });
  });
});
