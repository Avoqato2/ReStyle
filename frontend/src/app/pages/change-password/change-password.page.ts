import { ChangeDetectorRef, Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { NgHcaptchaService } from 'ng-hcaptcha';
import { firstValueFrom, timeout } from 'rxjs';

import { AppInputComponent } from '../../components/app-input/app-input.component';
import { AppButtonComponent } from '../../components/app-button/app-button.component';
import { AuthService } from '../../supabase/services/auth/auth.service';
import { IonContent, IonText } from '@ionic/angular';

@Component({
  selector: 'app-change-password',
  templateUrl: './change-password.page.html',
  styleUrls: ['./change-password.page.scss'],
  imports: [IonText, IonContent, AppInputComponent, CommonModule, FormsModule, AppButtonComponent],
})
export class ChangePasswordPage {
  private authService = inject(AuthService);
  private hcaptchaService = inject(NgHcaptchaService);
  private cdr = inject(ChangeDetectorRef);

  oldPassword = '';
  newPassword = '';
  confirmNewPassword = '';
  isSending = false;

  toastMessage = '';
  toastVisible = false;

  async changePassword(): Promise<void> {
    if (this.isSending) return;

    if (!this.oldPassword || !this.newPassword) {
      this.showMessage('Bitte alle Felder ausfüllen.');
      return;
    }
    if (this.newPassword !== this.confirmNewPassword) {
      this.showMessage('Die neuen Passwörter stimmen nicht überein.');
      return;
    }

    this.isSending = true;
    try {
      let token: string;
      try {
        token = await firstValueFrom(this.hcaptchaService.verify().pipe(timeout(60_000)));
      } catch {
        this.showMessage('Captcha fehlgeschlagen.');
        return;
      }

      const result = await this.authService.changePassword(this.oldPassword, this.newPassword, token);
      if (!result.ok) {
        this.showMessage(
          result.error.code === 'invalid_credentials' ? 'Altes Passwort ist falsch.' : result.error.message,
        );
        return;
      }

      this.oldPassword = this.newPassword = this.confirmNewPassword = '';
      this.showMessage('Passwort wurde geändert.');
    } finally {
      this.isSending = false;
      this.cdr.markForCheck();
    }
  }

  showMessage(message: string): void {
    this.toastMessage = message;
    this.toastVisible = true;
  }
}
