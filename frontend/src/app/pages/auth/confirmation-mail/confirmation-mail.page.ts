import { ChangeDetectorRef, Component, inject, NgZone } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IonContent, IonRouterLink } from '@ionic/angular';
import { AppHeaderComponent } from '../../../components/app-header/app-header.component';
import { Router, RouterLink } from '@angular/router';
import { AppButtonComponent } from '../../../components/app-button/app-button.component';
import { AuthService } from '../../../supabase/services/auth/auth.service';
import { NgHcaptchaModule, NgHcaptchaService } from 'ng-hcaptcha';
import { firstValueFrom, timeout } from 'rxjs';

@Component({
  selector: 'app-confirmation-mail',
  templateUrl: './confirmation-mail.page.html',
  styleUrls: ['./confirmation-mail.page.scss'],
  imports: [
    RouterLink,
    AppHeaderComponent,
    IonContent,
    CommonModule,
    FormsModule,
    IonRouterLink,
    AppButtonComponent,
    NgHcaptchaModule,
  ],
})
export class ConfirmationMailPage {
  private authService = inject(AuthService);
  private hcaptchaService = inject(NgHcaptchaService);
  private router = inject(Router);
  private cdr = inject(ChangeDetectorRef);
  private zone = inject(NgZone);

  captchaToken = '';
  email = '';
  isSending = false;

  toastMessage = '';
  toastVisible = false;

  constructor() {
    const navEmail = this.router.currentNavigation()?.extras?.state?.['email'];
    if (navEmail) {
      this.email = navEmail;
      sessionStorage.setItem('pending_confirmation_email', navEmail);
    } else {
      this.email = sessionStorage.getItem('pending_confirmation_email') ?? '';
    }
  }

  async resend(): Promise<void> {
    if (!this.email || this.isSending) return;
    this.isSending = true;

    try {
      const token: string = await firstValueFrom(this.hcaptchaService.verify().pipe(timeout(60_000)));

      const result = await this.authService.resendConfirmation(this.email, token);

      this.zone.run(() => {
        this.showMessage(result.ok ? 'Bestätigungs-E-Mail wurde erneut gesendet.' : result.error.message);
      });
    } catch {
      this.zone.run(() => this.showMessage('Captcha fehlgeschlagen oder abgebrochen.'));
    } finally {
      this.zone.run(() => {
        this.isSending = false;
        this.cdr.markForCheck();
      });
    }
  }

  showMessage(message: string): void {
    this.toastMessage = message;
    this.toastVisible = true;
  }
}
