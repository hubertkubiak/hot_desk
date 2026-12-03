import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { Router } from '@angular/router';
import { toApiError } from '../../core/api-error';
import { Auth } from '../../core/auth';

@Component({
  selector: 'hd-login',
  imports: [MatButtonModule, MatFormFieldModule, MatInputModule, ReactiveFormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main class="login">
      <form class="panel" data-cy="login-form" [formGroup]="form" (ngSubmit)="submit()">
        <div>
          <p class="brand">Hot Desk</p>
          <h1>Zaloguj się</h1>
          <p class="lead">Zarezerwuj biurko na dzień, w którym jesteś w biurze.</p>
        </div>

        <mat-form-field appearance="outline">
          <mat-label>E-mail</mat-label>
          <input
            matInput
            type="email"
            autocomplete="username"
            data-cy="login-email"
            formControlName="email"
          />
          @if (form.controls.email.hasError('required')) {
            <mat-error data-cy="login-email-error">Podaj e-mail</mat-error>
          } @else if (form.controls.email.hasError('email')) {
            <mat-error data-cy="login-email-error">Nieprawidłowy format e-maila</mat-error>
          }
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>Hasło</mat-label>
          <input
            matInput
            type="password"
            autocomplete="current-password"
            data-cy="login-password"
            formControlName="password"
          />
          @if (form.controls.password.hasError('required')) {
            <mat-error data-cy="login-password-error">Podaj hasło</mat-error>
          }
        </mat-form-field>

        @if (error(); as message) {
          <p class="error" role="alert" data-cy="login-error">{{ message }}</p>
        }

        <button
          matButton="filled"
          type="submit"
          data-cy="login-submit"
          [disabled]="form.invalid || pending()"
        >
          Zaloguj
        </button>
      </form>
    </main>
  `,
  styles: `
    .login {
      display: grid;
      place-items: center;
      min-height: 100dvh;
      padding: 1.25rem;
    }
    form {
      display: grid;
      gap: 0.75rem;
      width: min(26rem, 100%);
      padding: 2rem;
    }
    .brand {
      margin: 0 0 1.25rem;
      color: var(--hd-brand);
      font-weight: 700;
    }
    .lead {
      margin: 0.25rem 0 1rem;
      color: var(--hd-muted);
    }
    .error {
      margin: 0;
      color: var(--hd-danger);
      font-weight: 500;
    }
  `,
})
export class Login {
  readonly #auth = inject(Auth);
  readonly #router = inject(Router);

  /** Z query params dzięki withComponentInputBinding(). */
  readonly returnUrl = input<string>();

  protected readonly pending = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly form = inject(NonNullableFormBuilder).group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required],
  });

  protected submit(): void {
    if (this.form.invalid || this.pending()) return;
    const { email, password } = this.form.getRawValue();
    this.pending.set(true);
    this.error.set(null);

    this.#auth.login(email, password).subscribe({
      next: () => void this.#router.navigateByUrl(this.returnUrl() ?? '/desks'),
      error: (error: HttpErrorResponse) => {
        this.pending.set(false);
        this.error.set(
          error.status === 401 ? 'Nieprawidłowy e-mail lub hasło' : toApiError(error).message,
        );
      },
    });
  }
}
