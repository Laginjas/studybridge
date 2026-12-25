import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { validPassword } from '../password-check';
import { AuthService, RegisterPayload } from '../auth-service';

@Component({
  imports: [ReactiveFormsModule, RouterLink],
  selector: 'app-register',
  styleUrl: './register.css',
  templateUrl: './register.html',
})
export class Register {
  private fb = inject(FormBuilder)
  private auth = inject(AuthService)
  private router = inject(Router);

  errorMessage = signal<string | null>(null);

  registerForm = this.fb.nonNullable.group({
    fullName: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, validPassword]],
    role : ['' as '' | 'learner' | 'tutor', Validators.required ]
  });

  get fullName() { return this.registerForm.controls.fullName; }
  get email () { return this.registerForm.controls.email; }
  get password() { return this.registerForm.controls.password; }
  get role() { return this.registerForm.controls.role; }

  onSubmit(): void {
    if (this.registerForm.invalid){
      this.registerForm.markAllAsTouched();
      return;
    }

  this.errorMessage.set(null);

    this.auth.register(this.registerForm.getRawValue() as RegisterPayload).subscribe({
      next: () => this.router.navigate(['/login'], { queryParams : { registered : 'true'}}),
      error: (err) => this.errorMessage.set(err.error?.error ?? 'Registration failed.')
    });
  }
}