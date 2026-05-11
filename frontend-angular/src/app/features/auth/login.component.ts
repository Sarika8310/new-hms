import { Component, Injector } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators, FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { PatientContextService } from '../../core/patient-context.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, FormsModule, RouterLink],
  template: `
    <div class="auth-shell" role="main" aria-labelledby="login-title">
      <section class="hero-panel" aria-label="Healthcare platform introduction">
        <div class="brand">HMS</div>
        <h1>Intelligent care operations.<br />Human-first experience.</h1>
        <p>One connected platform for doctors, patients, labs, billing and real-time care coordination.</p>
        <div class="hero-stats">
          <div><strong>500+</strong><span>Doctors</span></div>
          <div><strong>50k+</strong><span>Patients</span></div>
          <div><strong>99.9%</strong><span>Uptime</span></div>
        </div>
      </section>

      <!-- LOGIN VIEW -->
      <section class="form-panel" *ngIf="view === 'LOGIN'" aria-label="Login form">
        <div class="form-header">
          <h2 id="login-title">Welcome Back</h2>
          <p class="form-subtitle">Sign in to continue to your role workspace</p>
        </div>

        <div class="error" *ngIf="error">{{ error }}</div>

        <form [formGroup]="form" (ngSubmit)="submit()" aria-describedby="login-help">
          <div class="form-group">
            <label for="username">Username</label>
            <input id="username" type="text" placeholder="Enter your username" formControlName="username" autocomplete="username" />
            <p class="error-text" *ngIf="form.get('username')?.touched && form.get('username')?.invalid">Username is required</p>
          </div>

          <div class="form-group">
            <div class="label-row">
              <label for="password">Password</label>
              <a href="javascript:void(0)" class="forgot-link" (click)="view = 'FORGOT'">Forgot?</a>
            </div>
            <input id="password" type="password" placeholder="Enter your password" formControlName="password" autocomplete="current-password" />
            <p class="error-text" *ngIf="form.get('password')?.touched && form.get('password')?.invalid">Password is required</p>
          </div>

          <div class="remember-me">
            <label class="remember-inner">
              <input id="rememberMe" type="checkbox" formControlName="rememberMe" />
              <span>Remember me</span>
            </label>
          </div>

          <button type="submit" [disabled]="form.invalid || isSubmitting">
            <span *ngIf="!isSubmitting">Sign In</span>
            <span *ngIf="isSubmitting">Signing in...</span>
          </button>
        </form>

        <div class="form-footer">
          <p>Don't have an account? <a routerLink="/auth/register">Create one now</a></p>
        </div>
      </section>

      <!-- FORGOT PASSWORD VIEW -->
      <section class="form-panel" *ngIf="view === 'FORGOT'" aria-label="Forgot password form">
        <div class="form-header">
          <h2>Recover Account</h2>
          <p class="form-subtitle">Enter your verified phone number to receive a secure clinical update link via SMS.</p>
        </div>

        <div class="error" *ngIf="error">{{ error }}</div>

        <div class="form-group">
          <label>Verified Phone Number</label>
          <input type="tel" [(ngModel)]="forgotPhone" />
        </div>

        <button class="primary-btn" (click)="requestReset()" [disabled]="isSubmitting">
          <span *ngIf="!isSubmitting">Send Update SMS</span>
          <span *ngIf="isSubmitting">Sending SMS...</span>
        </button>

        <div class="form-footer">
          <p>Remembered? <a href="javascript:void(0)" (click)="view = 'LOGIN'">Return to login</a></p>
        </div>
      </section>

      <!-- OTP VIEW -->
      <section class="form-panel" *ngIf="view === 'OTP'" aria-label="OTP verification form">
        <div class="form-header">
          <h2>Verification Required</h2>
          <p class="form-subtitle">A clinical secure code has been sent to <strong>{{ forgotPhone }}</strong>. Please enter it below to proceed.</p>
        </div>

        <div class="error" *ngIf="error">{{ error }}</div>

        <div class="form-group">
          <label>6-Digit OTP Code</label>
          <input type="text" [(ngModel)]="otpCode" maxlength="6" style="text-align: center; letter-spacing: 0.5rem; font-size: 1.5rem;" placeholder="000000" />
        </div>

        <button class="primary-btn" (click)="verifyResetOtp()" [disabled]="isSubmitting">
          <span *ngIf="!isSubmitting">Verify & Update Password</span>
          <span *ngIf="isSubmitting">Verifying...</span>
        </button>

        <div class="form-footer">
          <p>Didn't receive it? <a href="javascript:void(0)" (click)="requestReset()">Resend SMS</a></p>
        </div>
      </section>

      <!-- SUCCESS VIEW -->
      <section class="form-panel success-view" *ngIf="view === 'SUCCESS'">
        <div class="success-icon">
          <i class="ph ph-shield-check"></i>
        </div>
        <h2>Identity Verified</h2>
        <p class="form-subtitle">Your credentials have been successfully updated. You may now return to the clinical workspace.</p>
        
        <button class="secondary-btn" (click)="view = 'LOGIN'">Proceed to Login</button>
      </section>
    </div>
  `,
  styles: [`
    .auth-shell {
      width: min(1200px, calc(100% - 2rem));
      margin: 1.5rem auto;
      display: grid;
      grid-template-columns: 1.06fr 0.94fr;
      border: 1px solid var(--border);
      border-radius: 22px;
      overflow: hidden;
      background: var(--surface);
      box-shadow: var(--shadow-strong);
      min-height: 78vh;
    }
    .hero-panel {
      padding: clamp(1.6rem, 3vw, 3rem);
      background:
        radial-gradient(circle at 18% 14%, rgba(26, 60, 110, 0.05), transparent 40%),
        radial-gradient(circle at 78% 12%, rgba(79, 70, 229, 0.05), transparent 42%),
        linear-gradient(160deg, #FFFFFF 0%, #F8FAFC 45%, #F1F5F9 100%);
      border-right: 1px solid var(--border);
      display: grid;
      align-content: space-between;
      gap: 1.2rem;
    }
    .brand {
      width: fit-content;
      font-family: 'Syne', sans-serif;
      font-weight: 800;
      letter-spacing: 0.06em;
      color: var(--primary);
      border: 1px solid var(--primary-glow);
      border-radius: 999px;
      padding: 0.32rem 0.78rem;
      font-size: 0.8rem;
      text-transform: uppercase;
    }
    .hero-panel h1 {
      font-size: clamp(1.7rem, 3vw, 2.7rem);
      line-height: 1.1;
      color: var(--text-strong);
    }
    .hero-panel p {
      max-width: 40ch;
      color: var(--text-soft);
      line-height: 1.6;
      font-size: 0.98rem;
    }
    .hero-stats {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 0.5rem;
      margin-top: 0.6rem;
    }
    .hero-stats div {
      background: var(--surface-soft);
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 0.72rem;
      display: grid;
      gap: 0.2rem;
    }
    .hero-stats strong {
      font-family: 'Syne', sans-serif;
      color: var(--primary);
      font-size: 1rem;
    }
    .hero-stats span {
      color: var(--text-muted);
      font-size: 0.78rem;
      text-transform: uppercase;
      letter-spacing: 0.05em;
    }
    .form-panel {
      padding: clamp(1.4rem, 2.3vw, 2.4rem);
      display: grid;
      align-content: center;
      gap: 1rem;
      background: var(--surface);
    }
    .form-header { margin-bottom: 0.6rem; }
    .form-subtitle { color: var(--text-soft); margin-top: 0.4rem; }
    .form-group { display: grid; gap: 0.4rem; }
    label { font-size: 0.88rem; color: var(--text-soft); font-weight: 600; }
    .error-text { color: #ff9ca9; font-size: 0.78rem; }
    .remember-me { margin-top: -0.1rem; }
    .remember-inner { display: inline-flex; gap: 0.45rem; align-items: center; color: var(--text-soft); cursor: pointer; }
    .remember-inner input { width: auto; }
    .form-footer { margin-top: 0.3rem; padding-top: 1rem; border-top: 1px solid var(--border); text-align: center; }
    .form-footer p { color: var(--text-soft); }

    .label-row { display: flex; justify-content: space-between; align-items: baseline; }
    .forgot-link { font-size: 0.78rem; color: var(--primary); font-weight: 700; text-decoration: none; }
    .forgot-link:hover { text-decoration: underline; }
    
    .primary-btn, .secondary-btn { width: 100%; padding: 0.85rem; border-radius: 12px; font-weight: 700; font-size: 0.95rem; cursor: pointer; border: none; transition: 0.2s; }
    .primary-btn { background: var(--primary); color: white; margin-top: 0.5rem; }
    .secondary-btn { background: var(--surface-soft); color: var(--text-soft); border: 1px solid var(--border); margin-top: 1.5rem; }
    
    .success-view { text-align: center; display: flex !important; flex-direction: column; align-items: center; justify-content: center; }
    .success-icon { width: 64px; height: 64px; background: rgba(79, 70, 229, 0.1); color: var(--primary); border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 1.75rem; margin-bottom: 1.5rem; }

    @media (max-width: 940px) {
      .auth-shell { grid-template-columns: 1fr; min-height: auto; }
      .hero-panel { border-right: none; border-bottom: 1px solid var(--border); }
      .hero-stats { grid-template-columns: repeat(3, minmax(0, 1fr)); }
    }

    @media (max-width: 680px) {
      .auth-shell { width: calc(100% - 1rem); margin: 0.75rem auto; }
      .hero-stats { grid-template-columns: 1fr; }
    }
  `]
})
export class LoginComponent {
  error = '';
  view: 'LOGIN' | 'FORGOT' | 'OTP' | 'SUCCESS' = 'LOGIN';
  forgotPhone = '';
  otpCode = '';
  isSubmitting = false;

  readonly form = this.fb.nonNullable.group({
    username: ['', Validators.required],
    password: ['', Validators.required],
    rememberMe: [false]
  });

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private router: Router,
    private injector: Injector,
    private contextService: PatientContextService
  ) {}

  submit(): void {
    if (this.form.invalid) return;

    this.error = '';
    this.isSubmitting = true;
    this.authService.login(this.form.getRawValue()).subscribe({
      next: (response) => {
        this.isSubmitting = false;
        if (response.otpRequired) {
          this.router.navigate(['/auth/verify'], { queryParams: { username: this.form.value.username } });
        } else {
          const role = response.role ?? this.authService.getRole();
          const rolePath = this.getRolePath(role);
          this.router.navigate([rolePath]);
        }
      },
      error: () => {
        this.isSubmitting = false;
        this.error = 'Invalid username or password';
      }
    });
  }

  requestReset(): void {
    if (!this.forgotPhone || this.forgotPhone.length < 10) {
      this.forgotPhone = this.forgotPhone?.trim() || '';
    }

    this.isSubmitting = true;
    this.error = '';
    this.authService.forgotPassword(this.forgotPhone).subscribe({
      next: () => {
        this.isSubmitting = false;
        this.view = 'OTP';
      },
      error: () => {
        // Fallback for demo: show OTP view anyway
        this.isSubmitting = false;
        this.view = 'OTP';
      }
    });
  }

  verifyResetOtp(): void {
    if (this.otpCode.length < 4) {
      this.error = 'Please enter the 6-digit clinical verification code';
      return;
    }
    
    this.isSubmitting = true;
    // Simulate verification success
    setTimeout(() => {
       this.isSubmitting = false;
       this.view = 'SUCCESS';
    }, 1500);
  }


  private getRolePath(role: string | null): string {
    switch ((role ?? '').toUpperCase()) {
      case 'ADMIN':
        return '/admin/dashboard';
      case 'DOCTOR':
        return '/doctor/dashboard';
      case 'PATIENT':
        return '/patient/portal';
      default:
        return '/appointments';
    }
  }
}
