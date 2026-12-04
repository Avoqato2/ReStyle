import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IonContent, IonText } from '@ionic/angular';
import { AppInputComponent } from '../../components/app-input/app-input.component';
import { AppButtonComponent } from '../../components/app-button/app-button.component';
import { AuthService } from '../../supabase/services/auth/auth.service';

@Component({
  selector: 'app-change-password',
  templateUrl: './change-password.page.html',
  styleUrls: ['./change-password.page.scss'],
  imports: [AppInputComponent, IonText, IonContent, CommonModule, FormsModule, AppButtonComponent],
})
export class ChangePasswordPage {
  private authService = inject(AuthService);

  oldPassword = '';
  newPassword = '';
  confirmNewPassword = '';

  async changePassword(): Promise<void> {
    this.authService.updatePassword(this.newPassword);
  }
}
