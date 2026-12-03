import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { NgHcaptchaService } from 'ng-hcaptcha';
import { of } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ConfirmationMailPage } from './confirmation-mail.page';
import { AuthService } from '../../../supabase/services/auth/auth.service';

describe('ConfirmationMailPage', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ConfirmationMailPage],
      providers: [
        provideRouter([]),
        { provide: NgHcaptchaService, useValue: { verify: vi.fn(() => of('captcha-token')) } },
        {
          provide: AuthService,
          useValue: { resendConfirmation: vi.fn().mockResolvedValue({ ok: true, data: undefined }) },
        },
      ],
    }).compileComponents();
  });

  it('should create', () => {
    const fixture = TestBed.createComponent(ConfirmationMailPage);
    expect(fixture.componentInstance).toBeTruthy();
  });
});
