import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { NgHcaptchaService } from 'ng-hcaptcha';
import { of, Subject, throwError } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ConfirmationMailPage } from './confirmation-mail.page';
import { AuthService } from '../../../supabase/services/auth/auth.service';

const STORAGE_KEY = 'pending_confirmation_email';
const TEST_EMAIL = 'test@example.com';

describe('ConfirmationMailPage', () => {
  let hcaptchaMock: { verify: ReturnType<typeof vi.fn> };
  let authMock: {
    resendConfirmation: ReturnType<typeof vi.fn>;
    registerSignOutCleanup: ReturnType<typeof vi.fn>;
  };

  beforeEach(async () => {
    sessionStorage.clear();

    hcaptchaMock = { verify: vi.fn(() => of('captcha-token')) };
    authMock = {
      resendConfirmation: vi.fn().mockResolvedValue({ ok: true, data: undefined }),
      registerSignOutCleanup: vi.fn(), // wird von ProfileService (via app-header) im Konstruktor aufgerufen
    };

    await TestBed.configureTestingModule({
      imports: [ConfirmationMailPage],
      providers: [
        provideRouter([]),
        { provide: NgHcaptchaService, useValue: hcaptchaMock },
        { provide: AuthService, useValue: authMock },
      ],
    }).compileComponents();
  });

  afterEach(() => {
    sessionStorage.clear();
    vi.restoreAllMocks();
  });

  function create(navEmail?: string) {
    if (navEmail) {
      const router = TestBed.inject(Router);
      vi.spyOn(router, 'currentNavigation').mockReturnValue({
        extras: { state: { email: navEmail } },
      } as never);
    }
    const fixture = TestBed.createComponent(ConfirmationMailPage);
    fixture.detectChanges();
    return { fixture, component: fixture.componentInstance };
  }

  it('should create', () => {
    const { component } = create();
    expect(component).toBeTruthy();
  });

  describe('E-Mail-Ermittlung', () => {
    it('übernimmt die E-Mail aus dem Navigation-State und speichert sie in sessionStorage', () => {
      const { component } = create(TEST_EMAIL);

      expect(component.email).toBe(TEST_EMAIL);
      expect(sessionStorage.getItem(STORAGE_KEY)).toBe(TEST_EMAIL);
    });

    it('fällt auf sessionStorage zurück, wenn kein Navigation-State vorhanden ist', () => {
      sessionStorage.setItem(STORAGE_KEY, TEST_EMAIL);

      const { component } = create();

      expect(component.email).toBe(TEST_EMAIL);
    });

    it('setzt leere E-Mail, wenn weder State noch sessionStorage vorhanden sind', () => {
      const { component } = create();

      expect(component.email).toBe('');
    });
  });

  describe('resend()', () => {
    it('tut nichts ohne E-Mail', async () => {
      const { component } = create();

      await component.resend();

      expect(hcaptchaMock.verify).not.toHaveBeenCalled();
      expect(authMock.resendConfirmation).not.toHaveBeenCalled();
    });

    it('sendet mit Captcha-Token erneut und zeigt Erfolgsmeldung', async () => {
      const { component } = create(TEST_EMAIL);

      await component.resend();

      expect(hcaptchaMock.verify).toHaveBeenCalledTimes(1);
      expect(authMock.resendConfirmation).toHaveBeenCalledWith(TEST_EMAIL, 'captcha-token');
      expect(component.toastVisible).toBe(true);
      expect(component.toastMessage).toBe('Bestätigungs-E-Mail wurde erneut gesendet.');
      expect(component.isSending).toBe(false);
    });

    it('zeigt die Fehlermeldung aus dem AuthService-Result', async () => {
      authMock.resendConfirmation.mockResolvedValue({ ok: false, error: { message: 'Zu viele Anfragen' } });
      const { component } = create(TEST_EMAIL);

      await component.resend();

      expect(component.toastMessage).toBe('Zu viele Anfragen');
      expect(component.isSending).toBe(false);
    });

    it('zeigt Captcha-Fehler und ruft AuthService nicht auf, wenn das Captcha fehlschlägt', async () => {
      hcaptchaMock.verify.mockReturnValue(throwError(() => new Error('abgebrochen')));
      const { component } = create(TEST_EMAIL);

      await component.resend();

      expect(authMock.resendConfirmation).not.toHaveBeenCalled();
      expect(component.toastMessage).toBe('Captcha fehlgeschlagen oder abgebrochen.');
      expect(component.isSending).toBe(false);
    });

    it('ignoriert weitere Aufrufe, solange gesendet wird', async () => {
      const captcha$ = new Subject<string>();
      hcaptchaMock.verify.mockReturnValue(captcha$);
      const { component } = create(TEST_EMAIL);

      const first = component.resend();
      expect(component.isSending).toBe(true);

      await component.resend();
      expect(hcaptchaMock.verify).toHaveBeenCalledTimes(1);

      captcha$.next('captcha-token');
      captcha$.complete();
      await first;

      expect(authMock.resendConfirmation).toHaveBeenCalledTimes(1);
      expect(component.isSending).toBe(false);
    });
  });

  describe('Template', () => {
    it('zeigt keine Meldung im Ausgangszustand', () => {
      const { fixture } = create(TEST_EMAIL);

      expect(fixture.nativeElement.querySelector('[role="alert"]')).toBeNull();
    });

    it('rendert die Meldung nach resend()', async () => {
      const { fixture, component } = create(TEST_EMAIL);

      await component.resend();
      fixture.detectChanges();

      const alert: HTMLElement | null = fixture.nativeElement.querySelector('[role="alert"]');
      expect(alert?.textContent?.trim()).toBe('Bestätigungs-E-Mail wurde erneut gesendet.');
    });
  });
});
